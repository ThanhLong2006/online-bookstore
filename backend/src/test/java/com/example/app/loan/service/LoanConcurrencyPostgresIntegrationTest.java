package com.example.app.loan.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.common.exception.AppException;
import com.example.app.config.LibraryProperties;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.dto.FineDtos;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.fine.service.FineService;
import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.dto.LibraryMemberDtos;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.member.service.LibraryMemberService;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@EnabledIfEnvironmentVariable(named = "LIBRARY_TEST_JDBC_URL", matches = "jdbc:postgresql:.*")
@SpringBootTest(properties = "app.library.overdue-job.enabled=false")
class LoanConcurrencyPostgresIntegrationTest {

    @DynamicPropertySource
    static void configureDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("LIBRARY_TEST_JDBC_URL"));
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.datasource.username", () -> System.getenv("LIBRARY_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("LIBRARY_TEST_DB_PASSWORD"));
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "update");
    }

    @Autowired private LoanService loanService;
    @Autowired private UserRepository userRepository;
    @Autowired private BookRepository bookRepository;
    @Autowired private BookCopyRepository bookCopyRepository;
    @Autowired private LibraryMemberRepository memberRepository;
    @Autowired private LibraryMemberService memberService;
    @Autowired private LoanRepository loanRepository;
    @Autowired private LoanItemRepository loanItemRepository;
    @Autowired private FineRepository fineRepository;
    @Autowired private FineService fineService;
    @Autowired private LibraryProperties libraryProperties;
    @Autowired private PlatformTransactionManager transactionManager;

    @BeforeEach
    void cleanDatabase() {
        fineRepository.deleteAll();
        loanItemRepository.deleteAll();
        loanRepository.deleteAll();
        bookCopyRepository.deleteAll();
        memberRepository.deleteAll();
        bookRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: hai nhân viên cùng độc giả không vượt giới hạn mượn")
    void concurrentLoansForOneReaderRespectBorrowLimit() throws Exception {
        User firstStaff = createUser("staff1@test.local", Role.STAFF);
        User secondStaff = createUser("staff2@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-ONE", 5);
        Book book = createBook("shared-book", 6);
        List<BookCopy> copies = createCopies(book, 6);
        seedBorrowedCopies(reader, firstStaff, copies.subList(0, 4));

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<AppException> first = executor.submit(() ->
                    attemptLoan(ready, start, reader, copies.get(4), firstStaff));
            Future<AppException> second = executor.submit(() ->
                    attemptLoan(ready, start, reader, copies.get(5), secondStaff));

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            AppException firstFailure = first.get(20, TimeUnit.SECONDS);
            AppException secondFailure = second.get(20, TimeUnit.SECONDS);
            assertThat((firstFailure == null ? 1 : 0) + (secondFailure == null ? 1 : 0)).isEqualTo(1);
            AppException rejected = firstFailure == null ? secondFailure : firstFailure;
            assertThat(rejected).isNotNull();
            assertThat(rejected.getStatus()).isEqualTo(org.springframework.http.HttpStatus.BAD_REQUEST);
            assertThat(loanItemRepository.countUnreturnedByMemberId(reader.getId())).isEqualTo(5);
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: khóa độc giả khác không chặn giao dịch mượn")
    void loanForAnotherReaderDoesNotWaitOnLockedReader() throws Exception {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember lockedReader = createMember("locked@test.local", "CARD-LOCKED", 5);
        LibraryMember otherReader = createMember("other@test.local", "CARD-OTHER", 5);
        Book lockedBook = createBook("locked-book", 1);
        Book otherBook = createBook("other-book", 1);
        BookCopy lockedCopy = createCopies(lockedBook, 1).get(0);
        BookCopy otherCopy = createCopies(otherBook, 1).get(0);

        CountDownLatch lockAcquired = new CountDownLatch(1);
        CountDownLatch releaseLock = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        try {
            Future<?> lockHolder = executor.submit(() -> transaction.execute(status -> {
                memberRepository.findByIdForUpdate(lockedReader.getId()).orElseThrow();
                lockAcquired.countDown();
                try {
                    if (!releaseLock.await(15, TimeUnit.SECONDS)) {
                        throw new IllegalStateException("Timed out waiting to release reader lock");
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException("Interrupted while holding reader lock", e);
                }
                return null;
            }));

            assertThat(lockAcquired.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> unrelatedLoan = executor.submit(() ->
                    loanService.createLoan(
                            new LoanDtos.CreateLoanRequest(otherReader.getId(), List.of(otherCopy.getId()), null, null),
                            staff.getEmail()));

            assertThatCode(() -> unrelatedLoan.get(5, TimeUnit.SECONDS))
                    .doesNotThrowAnyException();
            assertThat(loanItemRepository.countUnreturnedByMemberId(otherReader.getId())).isEqualTo(1);
            releaseLock.countDown();
            lockHolder.get(10, TimeUnit.SECONDS);
        } finally {
            releaseLock.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: cập nhật thẻ không ghi đè bộ đếm khi giao dịch mượn đang chạy")
    void concurrentMemberUpdatePreservesLoanCounter() throws Exception {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-MEMBER-UPDATE", 5);
        Book book = createBook("member-update-book", 1);
        BookCopy copy = createCopies(book, 1).get(0);

        CountDownLatch loanWritten = new CountDownLatch(1);
        CountDownLatch finishLoanTransaction = new CountDownLatch(1);
        CountDownLatch updateStarted = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        try {
            Future<?> loanTransaction = executor.submit(() -> transaction.execute(status -> {
                loanService.createLoan(
                        new LoanDtos.CreateLoanRequest(reader.getId(), List.of(copy.getId()), null, null),
                        staff.getEmail());
                loanWritten.countDown();
                try {
                    if (!finishLoanTransaction.await(15, TimeUnit.SECONDS)) {
                        throw new IllegalStateException("Timed out waiting to commit loan transaction");
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException("Interrupted while holding loan transaction", e);
                }
                return null;
            }));

            assertThat(loanWritten.await(10, TimeUnit.SECONDS)).isTrue();
            Future<?> update = executor.submit(() -> {
                updateStarted.countDown();
                return memberService.update(
                        reader.getId(),
                        new LibraryMemberDtos.UpdateMemberRequest(null, null, false, "Tạm khóa"));
            });
            assertThat(updateStarted.await(10, TimeUnit.SECONDS)).isTrue();
            assertThatThrownBy(() -> update.get(250, TimeUnit.MILLISECONDS))
                    .isInstanceOf(java.util.concurrent.TimeoutException.class);

            finishLoanTransaction.countDown();
            loanTransaction.get(10, TimeUnit.SECONDS);
            update.get(10, TimeUnit.SECONDS);

            LibraryMember updatedReader = memberRepository.findById(reader.getId()).orElseThrow();
            assertThat(updatedReader.getTotalBorrowed()).isEqualTo(1);
            assertThat(updatedReader.getIsActive()).isFalse();
        } finally {
            finishLoanTransaction.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: hai nhân viên trả đồng thời cùng một bản sao chỉ cập nhật một lần")
    void concurrentReturnsForSameLoanAreAppliedOnce() throws Exception {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-RETURN", 5);
        Book book = createBook("return-book", 1);
        BookCopy copy = createCopies(book, 1).get(0);
        Loan loan = createActiveLoan(reader, staff, "RETURN-ONE", LocalDate.now().plusDays(7), List.of(copy));
        Long itemId = loan.getItems().get(0).getId();

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<AppException> first = executor.submit(() ->
                    attemptReturn(ready, start, loan.getId(), itemId));
            Future<AppException> second = executor.submit(() ->
                    attemptReturn(ready, start, loan.getId(), itemId));

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            AppException firstFailure = first.get(20, TimeUnit.SECONDS);
            AppException secondFailure = second.get(20, TimeUnit.SECONDS);
            assertThat((firstFailure == null ? 1 : 0) + (secondFailure == null ? 1 : 0)).isEqualTo(1);
            AppException rejected = firstFailure == null ? secondFailure : firstFailure;
            assertThat(rejected).isNotNull();
            assertThat(rejected.getStatus()).isEqualTo(org.springframework.http.HttpStatus.BAD_REQUEST);
            assertThat(loanItemRepository.findById(itemId).orElseThrow().getReturnedAt()).isNotNull();
            assertThat(bookCopyRepository.findById(copy.getId()).orElseThrow().getStatus()).isEqualTo("AVAILABLE");
            assertThat(bookRepository.findById(book.getId()).orElseThrow().getAvailableCopies()).isEqualTo(1);
            assertThat(fineRepository.count()).isZero();
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @DisplayName("PostgreSQL: mất/hỏng giữ bản sao không khả dụng và tạo đúng tiền phạt")
    void lostAndDamagedCopiesRemainUnavailableAndCreateFines() {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-CONDITION", 5);
        Book book = createBook("condition-book", 2);
        List<BookCopy> copies = createCopies(book, 2);
        Loan loan = createActiveLoan(reader, staff, "CONDITION-ONE", LocalDate.now().plusDays(7), copies);
        List<LoanDtos.ReturnItemRequest> returnedItems = loan.getItems().stream()
                .map(item -> new LoanDtos.ReturnItemRequest(
                        item.getId(),
                        item.getBookCopy().getId().equals(copies.get(0).getId()) ? "lost" : "damaged",
                        item.getBookCopy().getId().equals(copies.get(0).getId()) ? BigDecimal.valueOf(25000) : null,
                        null))
                .toList();

        LoanDtos.LoanResponse response = loanService.returnLoan(
                loan.getId(), new LoanDtos.ReturnLoanRequest(returnedItems));

        assertThat(response.status()).isEqualTo("COMPLETED");
        BookCopy lostCopy = bookCopyRepository.findById(copies.get(0).getId()).orElseThrow();
        BookCopy damagedCopy = bookCopyRepository.findById(copies.get(1).getId()).orElseThrow();
        assertThat(lostCopy.getCondition()).isEqualTo("lost");
        assertThat(lostCopy.getStatus()).isEqualTo("LOST");
        assertThat(lostCopy.getIsAvailable()).isFalse();
        assertThat(damagedCopy.getCondition()).isEqualTo("damaged");
        assertThat(damagedCopy.getStatus()).isEqualTo("DAMAGED");
        assertThat(damagedCopy.getIsAvailable()).isFalse();
        Book updatedBook = bookRepository.findById(book.getId()).orElseThrow();
        assertThat(updatedBook.getTotalCopies()).isEqualTo(2);
        assertThat(updatedBook.getAvailableCopies()).isZero();
        assertThat(updatedBook.getStock()).isZero();

        List<Fine> fines = fineRepository.findAll();
        assertThat(fines).hasSize(2);
        assertThat(fines).filteredOn(fine -> "lost".equals(fine.getReason()))
                .singleElement().extracting(Fine::getAmount).isEqualTo(BigDecimal.valueOf(25000));
        assertThat(fines).filteredOn(fine -> "damaged".equals(fine.getReason()))
                .singleElement().extracting(Fine::getAmount).isEqualTo(book.getPrice());
    }

    @Test
    @DisplayName("PostgreSQL: lỗi khi tạo phạt rollback cả trạng thái trả và tồn kho")
    void fineCreationFailureRollsBackReturnAndInventoryChanges() {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-ROLLBACK", 5);
        Book book = bookRepository.saveAndFlush(Book.builder()
                .title("zero-price-book")
                .slug("zero-price-book")
                .price(BigDecimal.ZERO)
                .totalCopies(1)
                .availableCopies(1)
                .stock(1)
                .status("published")
                .build());
        BookCopy copy = createCopies(book, 1).get(0);
        Loan loan = createActiveLoan(reader, staff, "ROLLBACK-ONE", LocalDate.now().plusDays(7), List.of(copy));
        Long itemId = loan.getItems().get(0).getId();
        BigDecimal originalCompensation = libraryProperties.getDefaultCompensationFee();
        libraryProperties.setDefaultCompensationFee(null);
        try {
            assertThatThrownBy(() -> loanService.returnLoan(
                    loan.getId(),
                    new LoanDtos.ReturnLoanRequest(List.of(
                            new LoanDtos.ReturnItemRequest(itemId, "lost", null, null)))))
                    .isInstanceOf(DataIntegrityViolationException.class);
        } finally {
            libraryProperties.setDefaultCompensationFee(originalCompensation);
        }

        assertThat(loanItemRepository.findById(itemId).orElseThrow().getReturnedAt()).isNull();
        assertThat(loanRepository.findById(loan.getId()).orElseThrow().getStatus()).isEqualTo("active");
        BookCopy unchangedCopy = bookCopyRepository.findById(copy.getId()).orElseThrow();
        assertThat(unchangedCopy.getStatus()).isEqualTo("BORROWED");
        assertThat(unchangedCopy.getIsAvailable()).isFalse();
        Book unchangedBook = bookRepository.findById(book.getId()).orElseThrow();
        assertThat(unchangedBook.getAvailableCopies()).isZero();
        assertThat(fineRepository.count()).isZero();
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: tạo phạt đồng thời cùng chi tiết mượn không sinh bản ghi trùng")
    void concurrentFineCreationForSameLoanItemIsSerialized() throws Exception {
        User staff = createUser("staff@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-FINE", 5);
        Book book = createBook("fine-book", 1);
        BookCopy copy = createCopies(book, 1).get(0);
        Loan loan = createActiveLoan(reader, staff, "FINE-ONE", LocalDate.now().plusDays(7), List.of(copy));
        FineDtos.CreateFineRequest request = new FineDtos.CreateFineRequest(
                loan.getItems().get(0).getId(), "lost", BigDecimal.valueOf(10000), 0, null);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<AppException> first = executor.submit(() -> attemptFine(ready, start, request));
            Future<AppException> second = executor.submit(() -> attemptFine(ready, start, request));

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            AppException firstFailure = first.get(20, TimeUnit.SECONDS);
            AppException secondFailure = second.get(20, TimeUnit.SECONDS);
            assertThat((firstFailure == null ? 1 : 0) + (secondFailure == null ? 1 : 0)).isEqualTo(1);
            AppException rejected = firstFailure == null ? secondFailure : firstFailure;
            assertThat(rejected).isNotNull();
            assertThat(rejected.getStatus()).isEqualTo(org.springframework.http.HttpStatus.CONFLICT);
            assertThat(fineRepository.count()).isEqualTo(1);
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @Timeout(60)
    @DisplayName("PostgreSQL: hai yêu cầu thanh toán cùng khoản phạt chỉ ghi nhận một lần")
    void concurrentPaymentsForSameFineAreSerialized() throws Exception {
        User firstStaff = createUser("pay1@test.local", Role.STAFF);
        User secondStaff = createUser("pay2@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-PAY", 5);
        Book book = createBook("payment-book", 1);
        BookCopy copy = createCopies(book, 1).get(0);
        Loan loan = createActiveLoan(reader, firstStaff, "PAYMENT-ONE", LocalDate.now().plusDays(7), List.of(copy));
        Fine fine = fineRepository.saveAndFlush(Fine.builder()
                .loanItem(loan.getItems().get(0))
                .member(reader)
                .reason("overdue")
                .amount(BigDecimal.valueOf(15000))
                .daysOverdue(3)
                .paid(false)
                .build());

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<AppException> first = executor.submit(() ->
                    attemptFinePayment(ready, start, fine.getId(), firstStaff));
            Future<AppException> second = executor.submit(() ->
                    attemptFinePayment(ready, start, fine.getId(), secondStaff));

            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();

            AppException firstFailure = first.get(20, TimeUnit.SECONDS);
            AppException secondFailure = second.get(20, TimeUnit.SECONDS);
            assertThat((firstFailure == null ? 1 : 0) + (secondFailure == null ? 1 : 0)).isEqualTo(1);
            AppException rejected = firstFailure == null ? secondFailure : firstFailure;
            assertThat(rejected).isNotNull();
            assertThat(rejected.getStatus()).isEqualTo(org.springframework.http.HttpStatus.BAD_REQUEST);

            Fine paidFine = fineRepository.findById(fine.getId()).orElseThrow();
            assertThat(paidFine.getPaid()).isTrue();
            assertThat(paidFine.getPaidAt()).isNotNull();
            assertThat(paidFine.getPaidBy().getId()).isIn(firstStaff.getId(), secondStaff.getId());
            assertThat(fineRepository.sumAllPaidAmount()).isEqualByComparingTo("15000");
            assertThat(fineRepository.sumAllUnpaidAmount()).isZero();
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    @DisplayName("PostgreSQL: lỗi cuối transaction rollback thanh toán và tổng tiền")
    void paymentFailureRollsBackPaidStateAndTotals() {
        User staff = createUser("pay@test.local", Role.STAFF);
        LibraryMember reader = createMember("reader@test.local", "CARD-PAY-ROLLBACK", 5);
        Book book = createBook("payment-rollback-book", 1);
        BookCopy copy = createCopies(book, 1).get(0);
        Loan loan = createActiveLoan(reader, staff, "PAYMENT-ROLLBACK", LocalDate.now().plusDays(7), List.of(copy));
        Fine fine = fineRepository.saveAndFlush(Fine.builder()
                .loanItem(loan.getItems().get(0))
                .member(reader)
                .reason("overdue")
                .amount(BigDecimal.valueOf(12000))
                .daysOverdue(2)
                .paid(false)
                .build());

        assertThatThrownBy(() -> new TransactionTemplate(transactionManager).execute(status -> {
            fineService.payFine(fine.getId(), null, staff.getEmail());
            throw new IllegalStateException("Rollback after payment update");
        })).isInstanceOf(IllegalStateException.class)
                .hasMessage("Rollback after payment update");

        Fine rolledBackFine = fineRepository.findById(fine.getId()).orElseThrow();
        assertThat(rolledBackFine.getPaid()).isFalse();
        assertThat(rolledBackFine.getPaidAt()).isNull();
        assertThat(rolledBackFine.getPaidBy()).isNull();
        assertThat(fineRepository.sumAllPaidAmount()).isZero();
        assertThat(fineRepository.sumAllUnpaidAmount()).isEqualByComparingTo("12000");
    }

    private AppException attemptLoan(
            CountDownLatch ready,
            CountDownLatch start,
            LibraryMember reader,
            BookCopy copy,
            User staff) throws InterruptedException {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent loan");
        }
        try {
            loanService.createLoan(
                    new LoanDtos.CreateLoanRequest(reader.getId(), List.of(copy.getId()), null, null),
                    staff.getEmail());
            return null;
        } catch (AppException e) {
            return e;
        }
    }

    private AppException attemptReturn(
            CountDownLatch ready,
            CountDownLatch start,
            Long loanId,
            Long itemId) throws InterruptedException {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent return");
        }
        try {
            loanService.returnLoan(
                    loanId,
                    new LoanDtos.ReturnLoanRequest(List.of(
                            new LoanDtos.ReturnItemRequest(itemId, "good", null, null))));
            return null;
        } catch (AppException e) {
            return e;
        }
    }

    private AppException attemptFine(
            CountDownLatch ready,
            CountDownLatch start,
            FineDtos.CreateFineRequest request) throws InterruptedException {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent fine creation");
        }
        try {
            fineService.create(request);
            return null;
        } catch (AppException e) {
            return e;
        }
    }

    private AppException attemptFinePayment(
            CountDownLatch ready,
            CountDownLatch start,
            Long fineId,
            User staff) throws InterruptedException {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent payment");
        }
        try {
            fineService.payFine(fineId, null, staff.getEmail());
            return null;
        } catch (AppException e) {
            return e;
        }
    }

    private User createUser(String email, Role role) {
        return userRepository.saveAndFlush(User.builder()
                .email(email)
                .fullName(email)
                .passwordHash("test")
                .role(role)
                .emailVerified(true)
                .active(true)
                .build());
    }

    private LibraryMember createMember(String email, String card, int limit) {
        User user = createUser(email, Role.USER);
        return memberRepository.saveAndFlush(LibraryMember.builder()
                .user(user)
                .cardNumber(card)
                .cardExpiryDate(LocalDate.now().plusYears(1))
                .maxBorrowLimit((short) limit)
                .totalBorrowed(0)
                .isActive(true)
                .build());
    }

    private Book createBook(String slug, int copies) {
        return bookRepository.saveAndFlush(Book.builder()
                .title(slug)
                .slug(slug)
                .price(BigDecimal.valueOf(10000))
                .totalCopies(copies)
                .availableCopies(copies)
                .stock(copies)
                .status("published")
                .build());
    }

    private List<BookCopy> createCopies(Book book, int count) {
        List<BookCopy> copies = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            copies.add(BookCopy.builder()
                    .book(book)
                    .barcode(book.getSlug() + "-" + i)
                    .condition("good")
                    .status("AVAILABLE")
                    .isAvailable(true)
                    .build());
        }
        return bookCopyRepository.saveAllAndFlush(copies);
    }

    private void seedBorrowedCopies(LibraryMember reader, User staff, List<BookCopy> copies) {
        for (int i = 0; i < copies.size(); i++) {
            BookCopy copy = copies.get(i);
            copy.setStatus("BORROWED");
            copy.setIsAvailable(false);
            Loan loan = loanRepository.saveAndFlush(Loan.builder()
                    .member(reader)
                    .librarian(staff)
                    .loanCode("SEED-" + i)
                    .borrowDate(LocalDate.now())
                    .dueDate(LocalDate.now().plusDays(14))
                    .status("active")
                    .build());
            loanItemRepository.saveAndFlush(LoanItem.builder()
                    .loan(loan)
                    .bookCopy(copy)
                    .build());
        }
        reader.setTotalBorrowed(copies.size());
        memberRepository.saveAndFlush(reader);
    }

    private Loan createActiveLoan(
            LibraryMember reader,
            User staff,
            String loanCode,
            LocalDate dueDate,
            List<BookCopy> copies) {
        Loan loan = loanRepository.saveAndFlush(Loan.builder()
                .member(reader)
                .librarian(staff)
                .loanCode(loanCode)
                .borrowDate(LocalDate.now())
                .dueDate(dueDate)
                .status("active")
                .build());
        for (BookCopy copy : copies) {
            copy.setStatus("BORROWED");
            copy.setIsAvailable(false);
            bookCopyRepository.saveAndFlush(copy);
            LoanItem item = loanItemRepository.saveAndFlush(LoanItem.builder()
                    .loan(loan)
                    .bookCopy(copy)
                    .build());
            loan.getItems().add(item);
        }
        Book book = copies.get(0).getBook();
        book.setTotalCopies(bookCopyRepository.countByBookId(book.getId()));
        book.setAvailableCopies(bookCopyRepository.countByBookIdAndIsAvailableTrue(book.getId()));
        book.setStock(book.getAvailableCopies());
        bookRepository.saveAndFlush(book);
        return loan;
    }
}
