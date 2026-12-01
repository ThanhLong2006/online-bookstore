package com.example.app.loan.service;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.common.exception.AppException;
import com.example.app.config.LibraryProperties;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LoanServiceTest {

    @Mock private LoanRepository loanRepository;
    @Mock private LoanItemRepository loanItemRepository;
    @Mock private LibraryMemberRepository memberRepository;
    @Mock private BookCopyRepository bookCopyRepository;
    @Mock private BookRepository bookRepository;
    @Mock private UserRepository userRepository;
    @Mock private FineRepository fineRepository;
    @org.mockito.Spy private LibraryProperties libraryProperties = new LibraryProperties();

    @InjectMocks
    private LoanService loanService;

    @Test
    @DisplayName("createLoan() - Mượn sách thành công, cập nhật isAvailable = false")
    void testCreateLoanSuccess() {
        User librarian = User.builder().id(1L).email("lib@test.com").fullName("Thủ Thư").role(Role.LIBRARIAN).build();
        User reader = User.builder().id(2L).email("reader@test.com").fullName("Độc Giả").role(Role.USER).build();
        LibraryMember member = LibraryMember.builder()
                .id(10L).user(reader).cardNumber("TV-001")
                .cardExpiryDate(LocalDate.now().plusMonths(6)).maxBorrowLimit((short) 5).totalBorrowed(0).isActive(true)
                .build();
        Book book = Book.builder().id(100L).title("Số Đỏ").slug("so-do").price(BigDecimal.valueOf(80000)).build();
        BookCopy copy = BookCopy.builder().id(50L).book(book).barcode("BC-050").condition("good").isAvailable(true).build();

        when(userRepository.findByEmailIgnoreCase("lib@test.com")).thenReturn(Optional.of(librarian));
        when(memberRepository.findById(10L)).thenReturn(Optional.of(member));
        when(fineRepository.existsByMemberIdAndPaidFalse(10L)).thenReturn(false);
        when(loanItemRepository.countUnreturnedByMemberId(10L)).thenReturn(0L);
        when(loanRepository.existsByLoanCode(any())).thenReturn(false);
        when(bookCopyRepository.findById(50L)).thenReturn(Optional.of(copy));
        when(bookRepository.findById(100L)).thenReturn(Optional.of(book));
        when(bookCopyRepository.countByBookId(100L)).thenReturn(1);
        when(bookCopyRepository.countByBookIdAndIsAvailableTrue(100L)).thenReturn(0);
        when(loanRepository.save(any(Loan.class))).thenAnswer(inv -> {
            Loan l = inv.getArgument(0);
            l.setId(99L);
            return l;
        });
        when(loanRepository.findWithDetailsById(99L)).thenAnswer(inv -> Optional.of(
                Loan.builder()
                        .id(99L).loanCode("LN-TEST").member(member).librarian(librarian)
                        .borrowDate(LocalDate.now()).dueDate(LocalDate.now().plusDays(14)).status("active")
                        .items(List.of(LoanItem.builder().id(1L).bookCopy(copy).build()))
                        .build()
        ));

        LoanDtos.CreateLoanRequest req = new LoanDtos.CreateLoanRequest(10L, List.of(50L), null, "Mượn đọc");
        LoanDtos.LoanResponse res = loanService.createLoan(req, "lib@test.com");

        assertThat(res.id()).isEqualTo(99L);
        assertThat(res.status()).isEqualTo("active");
        assertThat(copy.getIsAvailable()).isFalse();
        assertThat(member.getTotalBorrowed()).isEqualTo(1);
    }

    @Test
    @DisplayName("createLoan() - Độc giả đang có tiền phạt chưa đóng bị từ chối 400")
    void testCreateLoanBlockedByUnpaidFine() {
        User librarian = User.builder().id(1L).email("lib@test.com").role(Role.LIBRARIAN).build();
        LibraryMember member = LibraryMember.builder()
                .id(10L).cardExpiryDate(LocalDate.now().plusMonths(6)).isActive(true).build();

        when(userRepository.findByEmailIgnoreCase("lib@test.com")).thenReturn(Optional.of(librarian));
        when(memberRepository.findById(10L)).thenReturn(Optional.of(member));
        when(fineRepository.existsByMemberIdAndPaidFalse(10L)).thenReturn(true);

        LoanDtos.CreateLoanRequest req = new LoanDtos.CreateLoanRequest(10L, List.of(50L), null, null);

        assertThatThrownBy(() -> loanService.createLoan(req, "lib@test.com"))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST);
    }

    @Test
    @DisplayName("returnLoan() - Trả sách quá hạn 3 ngày tự động sinh Fine 15,000đ")
    void testReturnLoanOverdueGeneratesFine() {
        User librarian = User.builder().id(1L).email("lib@test.com").fullName("Thủ Thư").build();
        User reader = User.builder().id(2L).fullName("Độc Giả").build();
        LibraryMember member = LibraryMember.builder().id(10L).user(reader).cardNumber("TV-001").build();
        Book book = Book.builder().id(100L).title("Số Đỏ").build();
        BookCopy copy = BookCopy.builder().id(50L).book(book).barcode("BC-050").condition("good").isAvailable(false).build();

        Loan loan = Loan.builder()
                .id(99L).loanCode("LN-099").member(member).librarian(librarian)
                .borrowDate(LocalDate.now().minusDays(17))
                .dueDate(LocalDate.now().minusDays(3))
                .status("active")
                .items(new ArrayList<>())
                .build();
        LoanItem item = LoanItem.builder().id(500L).loan(loan).bookCopy(copy).build();
        loan.getItems().add(item);

        when(loanRepository.findWithDetailsById(99L)).thenReturn(Optional.of(loan));
        when(bookRepository.findById(100L)).thenReturn(Optional.of(book));
        when(bookCopyRepository.countByBookId(100L)).thenReturn(1);
        when(bookCopyRepository.countByBookIdAndIsAvailableTrue(100L)).thenReturn(1);

        LoanDtos.LoanResponse res = loanService.returnLoan(99L, null);

        assertThat(res.status()).isEqualTo("COMPLETED");
        assertThat(copy.getIsAvailable()).isTrue();
        assertThat(copy.getStatus()).isEqualTo("AVAILABLE");
        verify(fineRepository).save(argThat((Fine f) ->
                "overdue".equals(f.getReason())
                && f.getDaysOverdue() == 3
                && f.getAmount().compareTo(BigDecimal.valueOf(15_000L)) == 0
        ));
    }
}
