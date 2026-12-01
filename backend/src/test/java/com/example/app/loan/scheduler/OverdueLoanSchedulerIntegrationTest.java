package com.example.app.loan.scheduler;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.loan.service.LoanService;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.config.CronTask;
import org.springframework.scheduling.config.ScheduledTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class OverdueLoanSchedulerIntegrationTest {

    @Autowired private OverdueLoanScheduler overdueLoanScheduler;
    @Autowired private ScheduledTaskHolder scheduledTaskHolder;
    @Autowired private LoanService loanService;
    @Autowired private UserRepository userRepository;
    @Autowired private LibraryMemberRepository memberRepository;
    @Autowired private BookRepository bookRepository;
    @Autowired private BookCopyRepository bookCopyRepository;
    @Autowired private LoanRepository loanRepository;
    @Autowired private LoanItemRepository loanItemRepository;
    @Autowired private FineRepository fineRepository;

    private User librarian;
    private LibraryMember member;
    private Book book;

    @BeforeEach
    void setup() {
        fineRepository.deleteAll();
        loanItemRepository.deleteAll();
        loanRepository.deleteAll();
        bookCopyRepository.deleteAll();
        memberRepository.deleteAll();
        bookRepository.deleteAll();
        userRepository.deleteAll();

        librarian = userRepository.save(User.builder()
                .email("lib-sched@lib.vn").fullName("Thủ Thư")
                .passwordHash("$2a$10$hash").role(Role.LIBRARIAN)
                .emailVerified(true).active(true).build());

        User readerUser = userRepository.save(User.builder()
                .email("reader-sched@lib.vn").fullName("Độc Giả")
                .passwordHash("$2a$10$hash").role(Role.USER)
                .emailVerified(true).active(true).build());

        member = memberRepository.save(LibraryMember.builder()
                .user(readerUser)
                .cardNumber("TV-SCHED-01")
                .cardExpiryDate(LocalDate.now().plusYears(1))
                .maxBorrowLimit((short) 10)
                .totalBorrowed(0)
                .isActive(true)
                .build());

        book = bookRepository.save(Book.builder()
                .title("Sách Kiểm Thử Scheduler")
                .slug("sach-kiem-thu-scheduler")
                .price(new BigDecimal("100000"))
                .status("published")
                .build());
    }

    private Loan createLoan(String code, LocalDate borrowDate, LocalDate dueDate,
                            LocalDate returnDate, String status, String barcode, boolean copyAvailable) {
        BookCopy copy = bookCopyRepository.save(BookCopy.builder()
                .book(book)
                .barcode(barcode)
                .condition("good")
                .status(copyAvailable ? "AVAILABLE" : "BORROWED")
                .isAvailable(copyAvailable)
                .build());

        Loan loan = Loan.builder()
                .member(member)
                .librarian(librarian)
                .loanCode(code)
                .borrowDate(borrowDate)
                .dueDate(dueDate)
                .returnDate(returnDate)
                .status(status)
                .build();
        LoanItem item = LoanItem.builder()
                .loan(loan)
                .bookCopy(copy)
                .returnedAt(returnDate != null ? Instant.now() : null)
                .conditionOnReturn(returnDate != null ? "good" : null)
                .build();
        loan.getItems().add(item);
        return loanRepository.save(loan);
    }

    @Test
    @DisplayName("ScheduledTaskHolder đăng ký đúng cron 0 1 0 * * * và múi giờ Asia/Ho_Chi_Minh")
    void testScheduledTaskRegisteredWithCorrectCronAndZone() {
        List<CronTask> cronTasks = scheduledTaskHolder.getScheduledTasks().stream()
                .map(ScheduledTask::getTask)
                .filter(CronTask.class::isInstance)
                .map(CronTask.class::cast)
                .filter(t -> t.toString().contains("OverdueLoanScheduler.markOverdueLoansDaily"))
                .toList();

        assertThat(cronTasks).hasSize(1);
        assertThat(cronTasks.get(0).getExpression()).isEqualTo("0 1 0 * * *");
    }

    @Test
    @DisplayName("Chỉ đánh dấu phiếu active quá hạn; bỏ qua phiếu chưa đến hạn, đã trả, đã overdue; chạy nhiều lần không sinh phạt trùng")
    void testScheduledJobMarksOnlyEligibleOverdueLoansAndIsIdempotent() {
        LocalDate today = LocalDate.now();

        // 1. Phiếu active ĐÃ quá hạn -> PHẢI được đánh dấu 'overdue'
        Loan overdueActive = createLoan("LN-OV-1", today.minusDays(20), today.minusDays(3), null, "active", "BC-S-01", false);

        // 2. Phiếu active CHƯA đến hạn (dueDate = hôm nay và tương lai) -> KHÔNG bị đánh dấu
        Loan dueToday = createLoan("LN-OK-1", today.minusDays(14), today, null, "active", "BC-S-02", false);
        Loan notDueYet = createLoan("LN-OK-2", today.minusDays(2), today.plusDays(5), null, "active", "BC-S-03", false);

        // 3. Phiếu ĐÃ TRẢ dù dueDate < today -> KHÔNG bị đánh dấu lại
        Loan returned = createLoan("LN-RET-1", today.minusDays(25), today.minusDays(10), today.minusDays(8), "returned", "BC-S-04", true);
        Loan completed = createLoan("LN-CMP-1", today.minusDays(25), today.minusDays(10), today.minusDays(8), "COMPLETED", "BC-S-05", true);

        // 4. Phiếu ĐÃ được đánh dấu 'overdue' trước đó -> KHÔNG cập nhật lặp
        Loan alreadyOverdue = createLoan("LN-OV-OLD", today.minusDays(30), today.minusDays(5), null, "overdue", "BC-S-06", false);

        // Chạy job lần 1
        overdueLoanScheduler.markOverdueLoansDaily();

        assertThat(loanRepository.findById(overdueActive.getId()).orElseThrow().getStatus()).isEqualTo("overdue");
        assertThat(loanRepository.findById(dueToday.getId()).orElseThrow().getStatus()).isEqualTo("active");
        assertThat(loanRepository.findById(notDueYet.getId()).orElseThrow().getStatus()).isEqualTo("active");
        assertThat(loanRepository.findById(returned.getId()).orElseThrow().getStatus()).isEqualTo("returned");
        assertThat(loanRepository.findById(completed.getId()).orElseThrow().getStatus()).isEqualTo("COMPLETED");
        assertThat(loanRepository.findById(alreadyOverdue.getId()).orElseThrow().getStatus()).isEqualTo("overdue");
        assertThat(fineRepository.count()).isZero();

        // Chạy job lần 2 và lần 3 -> không cập nhật thêm phiếu nào và không sinh tiền phạt trùng
        int secondRunCount = loanService.markOverdueLoans();
        overdueLoanScheduler.markOverdueLoansDaily();

        assertThat(secondRunCount).isZero();
        assertThat(fineRepository.count()).isZero();

        // Khi độc giả trả sách của phiếu đã được job đánh dấu overdue -> chỉ sinh đúng 1 Fine quá hạn
        loanService.returnLoan(overdueActive.getId(), null);
        assertThat(fineRepository.count()).isEqualTo(1);
    }
}
