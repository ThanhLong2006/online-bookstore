package com.example.app.fine.service;

import com.example.app.common.exception.AppException;
import com.example.app.copy.entity.BookCopy;
import com.example.app.book.entity.Book;
import com.example.app.fine.dto.FineDtos;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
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
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FineServiceTest {

    @Mock private FineRepository fineRepository;
    @Mock private LoanItemRepository loanItemRepository;
    @Mock private LibraryMemberRepository memberRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private FineService fineService;

    @Test
    @DisplayName("payFine() - Thanh toán tiền phạt thành công")
    void testPayFineSuccess() {
        User staff = User.builder().id(1L).email("lib@test.com").fullName("Thủ Thư").role(Role.LIBRARIAN).build();
        User reader = User.builder().id(2L).fullName("Độc Giả").build();
        LibraryMember member = LibraryMember.builder().id(10L).user(reader).cardNumber("TV-001").build();
        Book book = Book.builder().id(100L).title("Lão Hạc").build();
        BookCopy copy = BookCopy.builder().id(50L).book(book).barcode("BC-050").build();
        Loan loan = Loan.builder().id(99L).loanCode("LN-099").member(member).build();
        LoanItem item = LoanItem.builder().id(500L).loan(loan).bookCopy(copy).build();

        Fine fine = Fine.builder()
                .id(77L).loanItem(item).member(member).reason("overdue")
                .amount(BigDecimal.valueOf(15000)).daysOverdue(3).paid(false)
                .build();

        when(fineRepository.findByIdForUpdate(77L)).thenReturn(Optional.of(fine));
        when(fineRepository.findWithDetailsById(77L)).thenReturn(Optional.of(fine));
        when(userRepository.findByEmailIgnoreCase("lib@test.com")).thenReturn(Optional.of(staff));

        FineDtos.FineResponse res = fineService.payFine(77L, new FineDtos.PayFineRequest("Đã thu tiền mặt"), "lib@test.com");

        assertThat(res.paid()).isTrue();
        assertThat(res.paidByName()).isEqualTo("Thủ Thư");
        assertThat(res.paidAt()).isNotNull();
    }

    @Test
    @DisplayName("payFine() - Khoản phạt đã thanh toán trước đó ném 400 BAD_REQUEST")
    void testPayFineAlreadyPaid() {
        Fine fine = Fine.builder().id(77L).paid(true).build();
        when(fineRepository.findByIdForUpdate(77L)).thenReturn(Optional.of(fine));

        assertThatThrownBy(() -> fineService.payFine(77L, null, "lib@test.com"))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST);
    }

    @Test
    @DisplayName("create() - Không tạo trùng khoản phạt cùng loại cho chi tiết mượn")
    void testCreateFineDuplicate() {
        LibraryMember member = LibraryMember.builder().id(10L).build();
        Loan loan = Loan.builder().id(99L).member(member).build();
        LoanItem item = LoanItem.builder().id(500L).loan(loan).build();

        when(loanItemRepository.findByIdForUpdate(500L)).thenReturn(Optional.of(item));
        when(fineRepository.existsByLoanItemIdAndReason(500L, "overdue")).thenReturn(true);

        FineDtos.CreateFineRequest request = new FineDtos.CreateFineRequest(
                500L, "overdue", BigDecimal.valueOf(15000), 3, null);

        assertThatThrownBy(() -> fineService.create(request))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.CONFLICT);
    }
}
