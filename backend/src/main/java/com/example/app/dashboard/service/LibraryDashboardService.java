package com.example.app.dashboard.service;

import com.example.app.book.repository.BookRepository;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.dashboard.dto.LibraryDashboardDtos;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.repository.LibraryMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class LibraryDashboardService {

    private final BookRepository bookRepository;
    private final BookCopyRepository bookCopyRepository;
    private final LoanRepository loanRepository;
    private final FineRepository fineRepository;
    private final LibraryMemberRepository memberRepository;

    @Transactional(readOnly = true)
    public LibraryDashboardDtos.DashboardStatsResponse getStats() {
        LocalDate today = LocalDate.now();

        long totalBooks = bookRepository.count();
        long totalCopies = bookCopyRepository.count();
        long availableCopies = bookCopyRepository.countAllAvailableCopies();
        long borrowedCopies = bookCopyRepository.countAllBorrowedCopies();
        long overdueBorrowings = loanRepository.countCurrentlyOverdue(today);
        BigDecimal unpaidFines = fineRepository.sumAllUnpaidAmount();
        BigDecimal paidFines = fineRepository.sumAllPaidAmount();
        long totalReaders = memberRepository.count();
        long activeBorrowings = loanRepository.countActiveBorrowings();

        return new LibraryDashboardDtos.DashboardStatsResponse(
                totalBooks,
                totalCopies,
                availableCopies,
                borrowedCopies,
                overdueBorrowings,
                unpaidFines != null ? unpaidFines : BigDecimal.ZERO,
                paidFines != null ? paidFines : BigDecimal.ZERO,
                totalReaders,
                activeBorrowings
        );
    }
}
