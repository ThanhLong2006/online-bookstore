package com.example.app.member.service;

import com.example.app.common.exception.AppException;
import com.example.app.member.dto.LibraryMemberDtos;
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

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LibraryMemberServiceTest {

    @Mock
    private LibraryMemberRepository memberRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private LibraryMemberService memberService;

    @Test
    @DisplayName("create() - Tạo thẻ thư viện thành công")
    void testCreateSuccess() {
        User user = User.builder().id(5L).email("reader@test.com").fullName("Nguyễn Văn A").role(Role.USER).build();
        LibraryMemberDtos.CreateMemberRequest req = new LibraryMemberDtos.CreateMemberRequest(
                5L, "TV-2026-0001", LocalDate.now().plusYears(1), (short) 5, null
        );

        when(memberRepository.existsByUserId(5L)).thenReturn(false);
        when(memberRepository.existsByCardNumber("TV-2026-0001")).thenReturn(false);
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(memberRepository.save(any(LibraryMember.class))).thenAnswer(inv -> {
            LibraryMember m = inv.getArgument(0);
            m.setId(1L);
            return m;
        });

        LibraryMemberDtos.MemberResponse res = memberService.create(req);
        assertThat(res.id()).isEqualTo(1L);
        assertThat(res.cardNumber()).isEqualTo("TV-2026-0001");
        assertThat(res.userFullName()).isEqualTo("Nguyễn Văn A");
    }

    @Test
    @DisplayName("create() - User đã có thẻ ném 409 CONFLICT")
    void testCreateDuplicateUser() {
        LibraryMemberDtos.CreateMemberRequest req = new LibraryMemberDtos.CreateMemberRequest(
                5L, "TV-2026-0001", LocalDate.now().plusYears(1), (short) 5, null
        );
        when(memberRepository.existsByUserId(5L)).thenReturn(true);

        assertThatThrownBy(() -> memberService.create(req))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.CONFLICT);
    }
}
