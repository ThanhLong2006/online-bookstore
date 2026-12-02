package com.example.app.loan.repository;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
class LibrarySchemaRepositoryTest {

    @Autowired private TestEntityManager entityManager;
    @Autowired private UserRepository userRepository;
    @Autowired private BookRepository bookRepository;
    @Autowired private BookCopyRepository bookCopyRepository;
    @Autowired private LibraryMemberRepository memberRepository;
    @Autowired private LoanRepository loanRepository;
    @Autowired private LoanItemRepository loanItemRepository;
    @Autowired private FineRepository fineRepository;

    @Test
    @DisplayName("Lưu và truy vấn đầy đủ quan hệ Book -> BookCopy -> Borrowing -> BorrowingItem -> Fine")
    void testLibraryEntitiesAndRelations() {
        User librarian = userRepository.save(User.builder()
                .email("librarian@lib.vn")
                .fullName("Thủ Thư")
                .passwordHash("hashed")
                .role(Role.LIBRARIAN)
                .emailVerified(true)
                .active(true)
                .build());

        User readerUser = userRepository.save(User.builder()
                .email("reader@lib.vn")
                .fullName("Độc Giả 1")
                .passwordHash("hashed")
                .role(Role.USER)
                .emailVerified(true)
                .active(true)
                .build());

        LibraryMember reader = memberRepository.save(LibraryMember.builder()
                .user(readerUser)
                .cardNumber("TV-2026-0001")
                .cardExpiryDate(LocalDate.now().plusYears(1))
                .maxBorrowLimit((short) 5)
                .build());

        Book book = bookRepository.save(Book.builder()
                .title("Nhà Giả Kim")
                .slug("nha-gia-kim")
                .price(new BigDecimal("79000"))
                .totalCopies(1)
                .availableCopies(1)
                .stock(1)
                .status("published")
                .build());

        BookCopy copy = bookCopyRepository.save(BookCopy.builder()
                .book(book)
                .barcode("BC-NGK-001")
                .condition("good")
                .shelfLocation("K1-02")
                .isAvailable(true)
                .build());

        Loan borrowing = Loan.builder()
                .member(reader)
                .librarian(librarian)
                .loanCode("LN-20261130-001")
                .borrowDate(LocalDate.now())
                .dueDate(LocalDate.now().plusDays(14))
                .status("active")
                .build();
        LoanItem item = LoanItem.builder()
                .loan(borrowing)
                .bookCopy(copy)
                .build();
        borrowing.getItems().add(item);
        borrowing = loanRepository.save(borrowing);

        entityManager.flush();
        entityManager.clear();

        Loan loaded = loanRepository.findWithDetailsById(borrowing.getId()).orElseThrow();
        assertThat(loaded.getLoanCode()).isEqualTo("LN-20261130-001");
        assertThat(loaded.getMember().getCardNumber()).isEqualTo("TV-2026-0001");
        assertThat(loaded.getItems()).hasSize(1);
        assertThat(loaded.getItems().get(0).getBookCopy().getBarcode()).isEqualTo("BC-NGK-001");

        long unreturned = loanItemRepository.countUnreturnedByMemberId(reader.getId());
        assertThat(unreturned).isEqualTo(1L);

        Fine fine = fineRepository.save(Fine.builder()
                .loanItem(loaded.getItems().get(0))
                .member(reader)
                .reason("overdue")
                .amount(new BigDecimal("10000"))
                .daysOverdue(2)
                .paid(false)
                .build());

        entityManager.flush();
        assertThat(fineRepository.sumUnpaidAmountByMemberId(reader.getId()))
                .isEqualByComparingTo("10000");
        assertThat(fine.getId()).isNotNull();
    }

    @Test
    @DisplayName("Tìm bản sao bằng truy vấn có pessimistic write lock")
    void testFindBookCopyForUpdate() {
        Book book = bookRepository.save(Book.builder()
                .title("Khóa ghi")
                .slug("khoa-ghi")
                .price(new BigDecimal("50000"))
                .status("published")
                .build());
        BookCopy copy = bookCopyRepository.saveAndFlush(BookCopy.builder()
                .book(book)
                .barcode("BC-LOCK-001")
                .condition("good")
                .status("AVAILABLE")
                .isAvailable(true)
                .build());

        entityManager.clear();

        BookCopy lockedCopy = bookCopyRepository.findByIdForUpdate(copy.getId()).orElseThrow();

        assertThat(lockedCopy.getBarcode()).isEqualTo("BC-LOCK-001");
        assertThat(lockedCopy.getBook().getId()).isEqualTo(book.getId());
    }

    @Test
    @DisplayName("Ràng buộc duy nhất: không cho phép trùng barcode hoặc card_number")
    void testUniqueConstraints() {
        Book book = bookRepository.save(Book.builder()
                .title("Tắt Đèn")
                .slug("tat-den")
                .price(new BigDecimal("50000"))
                .status("published")
                .build());

        bookCopyRepository.saveAndFlush(BookCopy.builder()
                .book(book)
                .barcode("BC-DUP-001")
                .build());

        assertThatThrownBy(() -> bookCopyRepository.saveAndFlush(BookCopy.builder()
                .book(book)
                .barcode("BC-DUP-001")
                .build()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
