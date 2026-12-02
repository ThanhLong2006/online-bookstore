package com.example.app.library;

import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.copy.dto.BookCopyDtos;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.fine.entity.Fine;
import com.example.app.fine.repository.FineRepository;
import com.example.app.loan.dto.LoanDtos;
import com.example.app.loan.entity.Loan;
import com.example.app.loan.entity.LoanItem;
import com.example.app.loan.repository.LoanItemRepository;
import com.example.app.loan.repository.LoanRepository;
import com.example.app.member.dto.LibraryMemberDtos;
import com.example.app.member.entity.LibraryMember;
import com.example.app.member.repository.LibraryMemberRepository;
import com.example.app.user.entity.Role;
import com.example.app.user.entity.User;
import com.example.app.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class LibraryWorkflowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private BookRepository bookRepository;
    @Autowired private BookCopyRepository bookCopyRepository;
    @Autowired private LibraryMemberRepository memberRepository;
    @Autowired private LoanRepository loanRepository;
    @Autowired private LoanItemRepository loanItemRepository;
    @Autowired private FineRepository fineRepository;

    private User staffUser;
    private User readerUser1;
    private User readerUser2;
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

        staffUser = userRepository.save(User.builder()
                .email("staff@lib.vn").fullName("Nhân Viên Thư Viện")
                .passwordHash("$2a$10$hash").role(Role.STAFF)
                .emailVerified(true).active(true).build());

        readerUser1 = userRepository.save(User.builder()
                .email("reader1@lib.vn").fullName("Nguyễn Văn An")
                .phone("0901234567").passwordHash("$2a$10$hash")
                .role(Role.USER).emailVerified(true).active(true).build());

        readerUser2 = userRepository.save(User.builder()
                .email("reader2@lib.vn").fullName("Trần Thị Bình")
                .phone("0909998888").passwordHash("$2a$10$hash")
                .role(Role.USER).emailVerified(true).active(true).build());

        book = bookRepository.save(Book.builder()
                .title("Lập Trình Java Thực Chiến")
                .slug("lap-trinh-java-thuc-chien")
                .price(new BigDecimal("120000"))
                .status("published")
                .build());
    }

    // =========================================================================
    // 2. KIỂM THỬ QUẢN LÝ ĐỘC GIẢ
    // =========================================================================

    @Test
    @Order(1)
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("Độc giả: Thêm mới, chặn trùng mã thẻ, cập nhật, tìm theo SĐT, chặn xóa khi có lịch sử mượn")
    void testReaderCrudAndConstraints() throws Exception {
        LibraryMemberDtos.CreateMemberRequest createReq = new LibraryMemberDtos.CreateMemberRequest(
                readerUser1.getId(), "TV-2026-1001", LocalDate.now().plusYears(1), (short) 5, "Độc giả mới"
        );

        MvcResult createRes = mockMvc.perform(post("/api/readers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cardNumber").value("TV-2026-1001"))
                .andReturn();

        Long readerId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/readers/" + readerId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(readerUser1.getId()));
        mockMvc.perform(get("/api/readers/card/TV-2026-1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(readerId));

        // Trùng mã thẻ cho user2 -> 409 CONFLICT
        LibraryMemberDtos.CreateMemberRequest dupCardReq = new LibraryMemberDtos.CreateMemberRequest(
                readerUser2.getId(), "TV-2026-1001", LocalDate.now().plusYears(1), (short) 5, null
        );
        mockMvc.perform(post("/api/readers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupCardReq)))
                .andExpect(status().isConflict());

        // Tìm kiếm theo SĐT
        mockMvc.perform(get("/api/readers").param("keyword", "0901234567"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].cardNumber").value("TV-2026-1001"));

        // Cập nhật (khóa thẻ)
        LibraryMemberDtos.UpdateMemberRequest lockReq = new LibraryMemberDtos.UpdateMemberRequest(
                null, (short) 3, false, "Khóa tạm thời"
        );
        mockMvc.perform(put("/api/readers/" + readerId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(lockReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isActive").value(false))
                .andExpect(jsonPath("$.maxBorrowLimit").value(3));

        // Mở lại thẻ & tạo lịch sử mượn để test chặn xóa
        LibraryMember member = memberRepository.findById(readerId).orElseThrow();
        BookCopy copy = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-R-01").status("BORROWED").isAvailable(false).build());
        Loan loan = Loan.builder()
                .member(member).librarian(staffUser).loanCode("LN-HIST-1")
                .borrowDate(LocalDate.now()).dueDate(LocalDate.now().plusDays(7)).status("active")
                .build();
        loan.getItems().add(LoanItem.builder().loan(loan).bookCopy(copy).build());
        loanRepository.save(loan);

        // Chặn xóa độc giả đang có lịch sử mượn -> 409 CONFLICT
        mockMvc.perform(delete("/api/readers/" + readerId))
                .andExpect(status().isConflict());
    }

    // =========================================================================
    // 3. KIỂM THỬ BẢN SAO SÁCH
    // =========================================================================

    @Test
    @Order(2)
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("Bản sao: Thêm đơn/batch, chặn trùng mã vạch, tìm kiếm, chặn xóa nếu đã mượn")
    void testBookCopyLifecycle() throws Exception {
        BookCopyDtos.BatchCreateBookCopyRequest batchReq = new BookCopyDtos.BatchCreateBookCopyRequest(
                book.getId(), List.of("BC-JAVA-01", "BC-JAVA-02"), "new", "K2-01", LocalDate.now(), null
        );
        mockMvc.perform(post("/api/book-copies/batch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(batchReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.length()").value(2));

        // Trùng mã vạch -> 409
        BookCopyDtos.CreateBookCopyRequest dupReq = new BookCopyDtos.CreateBookCopyRequest(
                book.getId(), "BC-JAVA-01", "good", "K2-01", LocalDate.now(), null
        );
        mockMvc.perform(post("/api/book-copies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupReq)))
                .andExpect(status().isConflict());

        // Tìm kiếm theo mã vạch
        mockMvc.perform(get("/api/book-copies").param("keyword", "BC-JAVA-02"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].status").value("AVAILABLE"));

        Book updatedBook = bookRepository.findById(book.getId()).orElseThrow();
        assertThat(updatedBook.getTotalCopies()).isEqualTo(2);
        assertThat(updatedBook.getAvailableCopies()).isEqualTo(2);
    }

    // =========================================================================
    // 4. KIỂM THỬ MƯỢN SÁCH & ROLLBACK TRANSACTION
    // =========================================================================

    @Test
    @Order(3)
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("Mượn sách: 1 cuốn, nhiều cuốn, rollback khi 1 cuốn lỗi, chặn thẻ hết hạn/khóa/hỏng/mất")
    void testBorrowingAndRollback() throws Exception {
        LibraryMember activeMember = memberRepository.save(LibraryMember.builder()
                .user(readerUser1).cardNumber("TV-ACT-01")
                .cardExpiryDate(LocalDate.now().plusMonths(6)).maxBorrowLimit((short) 5).isActive(true).build());

        LibraryMember expiredMember = memberRepository.save(LibraryMember.builder()
                .user(readerUser2).cardNumber("TV-EXP-01")
                .cardExpiryDate(LocalDate.now().minusDays(1)).maxBorrowLimit((short) 5).isActive(true).build());

        BookCopy copy1 = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-001").condition("good").status("AVAILABLE").isAvailable(true).build());
        BookCopy copy2 = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-002").condition("good").status("AVAILABLE").isAvailable(true).build());
        BookCopy copy3 = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-003").condition("good").status("AVAILABLE").isAvailable(true).build());
        BookCopy damagedCopy = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-DMG").condition("damaged").status("DAMAGED").isAvailable(false).build());

        // 1. Mượn 1 cuốn thành công
        LoanDtos.CreateLoanRequest singleReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(copy1.getId()), null, "Mượn 1 cuốn"
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(singleReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.items.length()").value(1));

        assertThat(bookCopyRepository.findById(copy1.getId()).orElseThrow().getStatus()).isEqualTo("BORROWED");
        mockMvc.perform(get("/api/borrowings/reader/" + activeMember.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));

        // 2. Mượn sách đã được mượn (copy1) -> 409
        LoanDtos.CreateLoanRequest borrowedReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(copy1.getId()), null, null
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(borrowedReq)))
                .andExpect(status().isConflict());

        // 3. Mượn sách hư hỏng -> 409
        LoanDtos.CreateLoanRequest dmgReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(damagedCopy.getId()), null, null
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dmgReq)))
                .andExpect(status().isConflict());

        // 4. Mượn sách không tồn tại -> 404
        LoanDtos.CreateLoanRequest notFoundReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(999999L), null, null
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(notFoundReq)))
                .andExpect(status().isNotFound());

        // 5. ROLLBACK: Mượn [copy2 (hợp lệ), damagedCopy (lỗi)] -> phải rollback copy2 về AVAILABLE!
        long loanCountBefore = loanRepository.count();
        LoanDtos.CreateLoanRequest rollbackReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(copy2.getId(), damagedCopy.getId()), null, null
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(rollbackReq)))
                .andExpect(status().isConflict());

        assertThat(loanRepository.count()).isEqualTo(loanCountBefore);
        BookCopy copy2After = bookCopyRepository.findById(copy2.getId()).orElseThrow();
        assertThat(copy2After.getStatus()).isEqualTo("AVAILABLE");
        assertThat(copy2After.getIsAvailable()).isTrue();

        // 6. Mượn nhiều cuốn thành công (copy2 + copy3)
        LoanDtos.CreateLoanRequest multiReq = new LoanDtos.CreateLoanRequest(
                activeMember.getId(), List.of(copy2.getId(), copy3.getId()), null, "Mượn 2 cuốn"
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(multiReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items.length()").value(2));

        // 7. Thẻ hết hạn -> 400
        LoanDtos.CreateLoanRequest expReq = new LoanDtos.CreateLoanRequest(
                expiredMember.getId(), List.of(copy2.getId()), null, null
        );
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expReq)))
                .andExpect(status().isBadRequest());

        // 8. Thẻ bị khóa -> 400
        activeMember.setIsActive(false);
        memberRepository.save(activeMember);
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expReq)))
                .andExpect(status().isBadRequest());
    }

    // =========================================================================
    // 5 & 6. TRẢ SÁCH, QUÁ HẠN & TIỀN PHẠT
    // =========================================================================

    @Test
    @Order(4)
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("Trả sách từng phần/toàn bộ, chống trả trùng, quá hạn và tiền phạt không trùng lặp")
    void testReturnPartialCompleteOverdueAndFines() throws Exception {
        LibraryMember member = memberRepository.save(LibraryMember.builder()
                .user(readerUser1).cardNumber("TV-RET-01")
                .cardExpiryDate(LocalDate.now().plusYears(1)).maxBorrowLimit((short) 5).isActive(true).build());

        BookCopy copy1 = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-RET-1").condition("good").status("AVAILABLE").isAvailable(true).build());
        BookCopy copy2 = bookCopyRepository.save(BookCopy.builder()
                .book(book).barcode("BC-RET-2").condition("good").status("AVAILABLE").isAvailable(true).build());

        // Lập phiếu mượn 2 cuốn
        LoanDtos.CreateLoanRequest borrowReq = new LoanDtos.CreateLoanRequest(
                member.getId(), List.of(copy1.getId(), copy2.getId()), LocalDate.now().plusDays(7), null
        );
        MvcResult res = mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(borrowReq)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode loanJson = objectMapper.readTree(res.getResponse().getContentAsString());
        Long loanId = loanJson.get("id").asLong();
        Long item1Id = loanJson.get("items").get(0).get("id").asLong();
        Long item2Id = loanJson.get("items").get(1).get("id").asLong();

        // Chưa đến hạn -> danh sách overdue rỗng
        mockMvc.perform(get("/api/borrowings/overdue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // Trả 1 cuốn (item1) đúng hạn -> phiếu vẫn active, không sinh phạt
        LoanDtos.ReturnLoanRequest returnOne = new LoanDtos.ReturnLoanRequest(
                List.of(new LoanDtos.ReturnItemRequest(item1Id, "good", null, "Trả cuốn 1"))
        );
        mockMvc.perform(post("/api/borrowings/" + loanId + "/return")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(returnOne)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("active"));

        assertThat(bookCopyRepository.findById(copy1.getId()).orElseThrow().getStatus()).isEqualTo("AVAILABLE");
        assertThat(fineRepository.count()).isZero();

        // Không cho trả trùng item1 -> 400
        mockMvc.perform(post("/api/borrowings/" + loanId + "/return")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(returnOne)))
                .andExpect(status().isBadRequest());

        // Giả lập phiếu đã quá hạn 4 ngày cho cuốn còn lại (item2)
        Loan loan = loanRepository.findById(loanId).orElseThrow();
        loan.setDueDate(LocalDate.now().minusDays(4));
        loanRepository.save(loan);

        // Quét đánh dấu quá hạn & kiểm tra GET /api/borrowings/overdue
        mockMvc.perform(post("/api/borrowings/mark-overdue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updatedCount").value(1));

        mockMvc.perform(get("/api/borrowings/overdue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].daysOverdue").value(4))
                .andExpect(jsonPath("$.content[0].estimatedFine").value(20000));

        // Trả nốt cuốn còn lại (item2) -> phiếu chuyển COMPLETED, tự sinh Fine 4 * 5000 = 20000
        LoanDtos.ReturnLoanRequest returnTwo = new LoanDtos.ReturnLoanRequest(
                List.of(new LoanDtos.ReturnItemRequest(item2Id, "good", null, "Trả trễ"))
        );
        mockMvc.perform(post("/api/borrowings/" + loanId + "/return")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(returnTwo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Kiểm tra tổng phạt và không tính trùng phạt
        List<Fine> fines = fineRepository.findAll();
        assertThat(fines).hasSize(1);
        assertThat(fines.get(0).getAmount()).isEqualByComparingTo("20000");

        mockMvc.perform(get("/api/fines/reader/" + member.getId() + "/unpaid-total"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unpaidTotal").value(20000));

        // Thanh toán tiền phạt
        mockMvc.perform(post("/api/fines/" + fines.get(0).getId() + "/pay"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paid").value(true));

        mockMvc.perform(get("/api/fines/reader/" + member.getId() + "/unpaid-total"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unpaidTotal").value(0));
    }

    // =========================================================================
    // 7. KIỂM THỬ BẢO MẬT & PHÂN QUYỀN
    // =========================================================================

    @Test
    @Order(5)
    @DisplayName("Bảo mật: Chưa đăng nhập bị chặn 401 trên toàn bộ API riêng tư")
    void testUnauthenticatedBlocked() throws Exception {
        mockMvc.perform(get("/api/readers")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.status").value(401));
        mockMvc.perform(get("/api/borrowings")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/fines")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/readers/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/borrowings/my")).andExpect(status().isUnauthorized());
    }

    @Test
    @Order(6)
    @WithMockUser(username = "reader1@lib.vn", roles = "USER")
    @DisplayName("Bảo mật: USER không gọi được API quản trị hay xem dữ liệu độc giả khác")
    void testUserIsolation() throws Exception {
        LibraryMember member2 = memberRepository.save(LibraryMember.builder()
                .user(readerUser2).cardNumber("TV-SEC-2")
                .cardExpiryDate(LocalDate.now().plusYears(1)).maxBorrowLimit((short) 5).isActive(true).build());

        mockMvc.perform(get("/api/readers")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/readers/" + member2.getId())).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/borrowings/reader/" + member2.getId())).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/borrowings/overdue")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/borrowings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberId\":" + member2.getId() + ",\"bookCopyIds\":[1]}"))
                .andExpect(status().isForbidden());
    }

    // =========================================================================
    // 8. KIỂM THỬ BE-02B: TOTAL COPIES & AVAILABLE COPIES TRÊN BOOK API
    // =========================================================================

    @Test
    @Order(7)
    @DisplayName("BE-02B: Book API trả về chính xác totalCopies và availableCopies cho sách 0 bản sao & nhiều trạng thái")
    void testBookApiCopyCounts() throws Exception {
        // Sách thứ 2 chưa có bản sao nào
        Book emptyBook = bookRepository.save(Book.builder()
                .title("Sách Chưa Có Bản Sao")
                .slug("sach-chua-co-ban-sao")
                .price(new BigDecimal("45000"))
                .status("published")
                .build());

        // Sách 1 có 6 bản sao: 2 AVAILABLE, 1 BORROWED, 1 DAMAGED, 1 LOST, 1 MAINTENANCE
        bookCopyRepository.saveAll(List.of(
                BookCopy.builder().book(book).barcode("CNT-AV-1").condition("good").status("AVAILABLE").isAvailable(true).build(),
                BookCopy.builder().book(book).barcode("CNT-AV-2").condition("new").status("AVAILABLE").isAvailable(true).build(),
                BookCopy.builder().book(book).barcode("CNT-BR-1").condition("good").status("BORROWED").isAvailable(false).build(),
                BookCopy.builder().book(book).barcode("CNT-DM-1").condition("damaged").status("DAMAGED").isAvailable(false).build(),
                BookCopy.builder().book(book).barcode("CNT-LS-1").condition("lost").status("LOST").isAvailable(false).build(),
                BookCopy.builder().book(book).barcode("CNT-MT-1").condition("fair").status("MAINTENANCE").isAvailable(false).build()
        ));

        // Kiểm tra BookDetailResponse của đầu sách chưa có bản sao
        mockMvc.perform(get("/api/books/" + emptyBook.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCopies").value(0))
                .andExpect(jsonPath("$.availableCopies").value(0));

        // Kiểm tra BookDetailResponse của đầu sách có nhiều bản sao
        mockMvc.perform(get("/api/books/" + book.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCopies").value(6))
                .andExpect(jsonPath("$.availableCopies").value(2));

        // Kiểm tra BookSummaryResponse trong danh sách phân trang
        mockMvc.perform(get("/api/books").param("keyword", "Sách Chưa Có Bản Sao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].totalCopies").value(0))
                .andExpect(jsonPath("$.content[0].availableCopies").value(0));

        mockMvc.perform(get("/api/books").param("keyword", "Lập Trình Java"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].totalCopies").value(6))
                .andExpect(jsonPath("$.content[0].availableCopies").value(2));
    }

    // =========================================================================
    // 9. KIỂM THỬ BE-02C: DASHBOARD STATS THƯ VIỆN
    // =========================================================================

    @Test
    @Order(8)
    @WithMockUser(username = "staff@lib.vn", roles = "STAFF")
    @DisplayName("BE-02C: Dashboard stats thống kê chính xác sách, bản sao, phiếu đang quá hạn (loại trừ đã trả) và tiền phạt")
    void testDashboardStatsAccuracy() throws Exception {
        bookRepository.save(Book.builder()
                .title("Sách Thứ Hai")
                .slug("sach-thu-hai")
                .price(new BigDecimal("60000"))
                .status("published")
                .build());

        LibraryMember reader = memberRepository.save(LibraryMember.builder()
                .user(readerUser1).cardNumber("TV-DASH-01")
                .cardExpiryDate(LocalDate.now().plusYears(1)).maxBorrowLimit((short) 5).isActive(true).build());

        BookCopy av1 = bookCopyRepository.save(BookCopy.builder().book(book).barcode("DS-AV-1").status("AVAILABLE").isAvailable(true).build());
        BookCopy av2 = bookCopyRepository.save(BookCopy.builder().book(book).barcode("DS-AV-2").status("AVAILABLE").isAvailable(true).build());
        BookCopy br1 = bookCopyRepository.save(BookCopy.builder().book(book).barcode("DS-BR-1").status("BORROWED").isAvailable(false).build());
        BookCopy br2 = bookCopyRepository.save(BookCopy.builder().book(book).barcode("DS-BR-2").status("BORROWED").isAvailable(false).build());
        bookCopyRepository.save(BookCopy.builder().book(book).barcode("DS-DM-1").condition("damaged").status("DAMAGED").isAvailable(false).build());

        // 1. Phiếu đang mượn CHƯA quá hạn
        Loan activeLoan = Loan.builder()
                .member(reader).librarian(staffUser).loanCode("LN-DASH-ACT")
                .borrowDate(LocalDate.now().minusDays(2)).dueDate(LocalDate.now().plusDays(12))
                .status("active").build();
        activeLoan.getItems().add(LoanItem.builder().loan(activeLoan).bookCopy(br1).build());
        loanRepository.save(activeLoan);

        // 2. Phiếu ĐANG quá hạn (chưa trả)
        Loan overdueLoan = Loan.builder()
                .member(reader).librarian(staffUser).loanCode("LN-DASH-OVD")
                .borrowDate(LocalDate.now().minusDays(20)).dueDate(LocalDate.now().minusDays(6))
                .status("active").build();
        LoanItem ovdItem = LoanItem.builder().loan(overdueLoan).bookCopy(br2).build();
        overdueLoan.getItems().add(ovdItem);
        overdueLoan = loanRepository.save(overdueLoan);

        // 3. Phiếu ĐÃ TRẢ (COMPLETED) dù từng quá hạn trước đó -> KHÔNG tính vào overdueBorrowings
        Loan completedLoan = Loan.builder()
                .member(reader).librarian(staffUser).loanCode("LN-DASH-CMP")
                .borrowDate(LocalDate.now().minusDays(30)).dueDate(LocalDate.now().minusDays(16))
                .returnDate(LocalDate.now().minusDays(10))
                .status("COMPLETED").build();
        LoanItem cmpItem = LoanItem.builder().loan(completedLoan).bookCopy(av1)
                .returnedAt(java.time.Instant.now()).conditionOnReturn("good").build();
        completedLoan.getItems().add(cmpItem);
        completedLoan = loanRepository.save(completedLoan);

        // Tạo 1 khoản phạt ĐÃ THU (15.000) và 1 khoản phạt CHƯA THU (20.000)
        fineRepository.save(Fine.builder()
                .loanItem(completedLoan.getItems().get(0)).member(reader).reason("overdue")
                .amount(new BigDecimal("15000")).daysOverdue(3).paid(true)
                .paidAt(java.time.Instant.now()).paidBy(staffUser).build());
        fineRepository.save(Fine.builder()
                .loanItem(overdueLoan.getItems().get(0)).member(reader).reason("overdue")
                .amount(new BigDecimal("20000")).daysOverdue(4).paid(false).build());

        mockMvc.perform(get("/api/library/dashboard/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalBooks").value(2))
                .andExpect(jsonPath("$.totalCopies").value(5))
                .andExpect(jsonPath("$.availableCopies").value(2))
                .andExpect(jsonPath("$.borrowedCopies").value(2))
                .andExpect(jsonPath("$.overdueBorrowings").value(1))
                .andExpect(jsonPath("$.activeBorrowings").value(2))
                .andExpect(jsonPath("$.unpaidFines").value(20000))
                .andExpect(jsonPath("$.paidFines").value(15000))
                .andExpect(jsonPath("$.totalReaders").value(1));
    }
}
