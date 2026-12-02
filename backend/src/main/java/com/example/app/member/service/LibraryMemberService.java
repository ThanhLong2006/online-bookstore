package com.example.app.member.service;

import com.example.app.common.exception.AppException;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.dto.LibraryMemberDtos;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LibraryMemberService {

    private final LibraryMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final LoanRepository loanRepository;

    // -------------------------------------------------------------------------
    // QUERIES
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<LibraryMemberDtos.MemberSummary> getAll(String keyword, Pageable pageable) {
        Page<LibraryMember> page = (keyword != null && !keyword.isBlank())
                ? memberRepository.search(keyword.trim(), pageable)
                : memberRepository.findAll(pageable);
        return page.map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public LibraryMemberDtos.MemberResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public LibraryMemberDtos.MemberResponse getByUserId(Long userId) {
        LibraryMember member = memberRepository.findByUserId(userId)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "User chưa có thẻ thư viện"));
        return toResponse(member);
    }

    @Transactional(readOnly = true)
    public LibraryMemberDtos.MemberResponse getByCardNumber(String cardNumber) {
        LibraryMember member = memberRepository.findByCardNumber(cardNumber)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy thẻ: " + cardNumber));
        return toResponse(member);
    }

    // -------------------------------------------------------------------------
    // COMMANDS
    // -------------------------------------------------------------------------

    @Transactional
    public LibraryMemberDtos.MemberResponse create(LibraryMemberDtos.CreateMemberRequest req) {
        if (memberRepository.existsByUserId(req.userId())) {
            throw new AppException(HttpStatus.CONFLICT, "User này đã có thẻ thư viện");
        }
        if (memberRepository.existsByCardNumber(req.cardNumber())) {
            throw new AppException(HttpStatus.CONFLICT, "Mã thẻ '" + req.cardNumber() + "' đã tồn tại");
        }

        User user = userRepository.findById(req.userId())
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy user với id: " + req.userId()));

        LibraryMember member = LibraryMember.builder()
                .user(user)
                .cardNumber(req.cardNumber())
                .cardExpiryDate(req.cardExpiryDate())
                .maxBorrowLimit(req.maxBorrowLimit() != null ? req.maxBorrowLimit() : 5)
                .notes(req.notes())
                .build();

        try {
            return toResponse(memberRepository.saveAndFlush(member));
        } catch (DataIntegrityViolationException ex) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    "Mã thẻ hoặc tài khoản đã được gán cho hồ sơ độc giả"
            );
        }
    }

    @Transactional
    public LibraryMemberDtos.MemberResponse update(Long id, LibraryMemberDtos.UpdateMemberRequest req) {
        LibraryMember member = findForUpdateOrThrow(id);

        if (req.cardExpiryDate() != null) member.setCardExpiryDate(req.cardExpiryDate());
        if (req.maxBorrowLimit() != null) member.setMaxBorrowLimit(req.maxBorrowLimit());
        if (req.isActive() != null) member.setIsActive(req.isActive());
        if (req.notes() != null) member.setNotes(req.notes());

        return toResponse(memberRepository.save(member));
    }

    @Transactional
    public void delete(Long id) {
        LibraryMember member = findForUpdateOrThrow(id);
        if (loanRepository.existsByMemberId(id)) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    "Không thể xóa độc giả đang có lịch sử mượn sách; vui lòng khóa thẻ thay thế"
            );
        }
        memberRepository.delete(member);
    }

    // -------------------------------------------------------------------------
    // HELPERS
    // -------------------------------------------------------------------------

    private LibraryMember findOrThrow(Long id) {
        return memberRepository.findById(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy độc giả với id: " + id));
    }

    private LibraryMember findForUpdateOrThrow(Long id) {
        return memberRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Không tìm thấy độc giả với id: " + id));
    }

    private LibraryMemberDtos.MemberResponse toResponse(LibraryMember m) {
        User u = m.getUser();
        return new LibraryMemberDtos.MemberResponse(
                m.getId(),
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                u.getPhone(),
                m.getCardNumber(),
                m.getCardExpiryDate(),
                m.getMaxBorrowLimit(),
                m.getTotalBorrowed(),
                m.getIsActive(),
                m.getNotes(),
                m.getCreatedAt(),
                m.getUpdatedAt()
        );
    }

    private LibraryMemberDtos.MemberSummary toSummary(LibraryMember m) {
        return new LibraryMemberDtos.MemberSummary(
                m.getId(),
                m.getCardNumber(),
                m.getUser().getFullName(),
                m.getUser().getEmail(),
                m.getIsActive(),
                m.getCardExpiryDate()
        );
    }
}
