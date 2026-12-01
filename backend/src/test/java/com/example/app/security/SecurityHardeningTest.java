package com.example.app.security;

import com.example.app.author.dto.AuthorDtos;
import com.example.app.author.service.AuthorService;
import com.example.app.book.dto.BookDtos;
import com.example.app.book.service.BookService;
import com.example.app.category.dto.CategoryDtos;
import com.example.app.category.service.CategoryService;
import com.example.app.publisher.dto.PublisherDtos;
import com.example.app.publisher.service.PublisherService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityHardeningTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private BookService bookService;
    @MockBean private CategoryService categoryService;
    @MockBean private AuthorService authorService;
    @MockBean private PublisherService publisherService;

    @Test
    @DisplayName("401 Unauthorized: Chưa đăng nhập hoặc JWT không hợp lệ trả về JSON chuẩn 401")
    void testUnauthorizedReturnsStandardJson401() throws Exception {
        mockMvc.perform(get("/api/readers"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").exists())
                .andExpect(jsonPath("$.timestamp").exists());

        mockMvc.perform(get("/api/borrowings")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        mockMvc.perform(get("/api/library/dashboard/stats"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    @WithMockUser(username = "user@test.com", roles = "USER")
    @DisplayName("403 Forbidden: USER thêm sách/thể loại/tác giả/NXB bị từ chối 403 JSON chuẩn")
    void testUserForbiddenOnCatalogMutations() throws Exception {
        CategoryDtos.CategoryRequest catReq = new CategoryDtos.CategoryRequest("Văn học", null, null, null, null, 0, true);
        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(catReq)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"));

        AuthorDtos.AuthorRequest authReq = new AuthorDtos.AuthorRequest("Tô Hoài", null, null, null, null, null, null, null, true);
        mockMvc.perform(post("/api/authors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(authReq)))
                .andExpect(status().isForbidden());

        PublisherDtos.PublisherRequest pubReq = new PublisherDtos.PublisherRequest("NXB Trẻ", null, null, null, null, null, null, true);
        mockMvc.perform(post("/api/publishers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pubReq)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/library/dashboard/stats"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "staff@test.com", roles = "STAFF")
    @DisplayName("STAFF được POST/PUT Catalog (Book, Category, Author, Publisher), bị 403 khi DELETE")
    void testStaffCatalogPermissions() throws Exception {
        BookDtos.BookRequest bookReq = new BookDtos.BookRequest(
                "Sách Thư Viện", null, null, null, null, "Mô tả", null,
                new BigDecimal("50000"), null, 5, null, null, null, null, null, null,
                null, null, null, null, null, null, "published", null, null
        );
        BookDtos.BookDetailResponse bookRes = new BookDtos.BookDetailResponse(
                1L, null, null, "Sách Thư Viện", "sach-thu-vien", null, "Mô tả", null,
                new BigDecimal("50000"), null, (short) 0, 5, 0, 0, null, null,
                "Tiếng Việt", "Bìa mềm", null, null, null, null, List.of(),
                BigDecimal.ZERO, 0, 0, 0, false, false, false, "published",
                List.of(), List.of(), Instant.now(), Instant.now()
        );
        when(bookService.create(any())).thenReturn(bookRes);

        mockMvc.perform(post("/api/books")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookReq)))
                .andExpect(status().isCreated());

        when(categoryService.update(eq(1L), any())).thenReturn(
                new CategoryDtos.CategoryResponse(1L, "Khoa học", "khoa-hoc", null, null, null, null, 0, true, Instant.now(), Instant.now())
        );
        CategoryDtos.CategoryRequest catReq = new CategoryDtos.CategoryRequest("Khoa học", null, null, null, null, 0, true);
        mockMvc.perform(put("/api/categories/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(catReq)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/books/1")).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/categories/1")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(username = "librarian@test.com", roles = "LIBRARIAN")
    @DisplayName("LIBRARIAN được POST/PUT Author & Publisher, bị 403 khi DELETE")
    void testLibrarianCatalogPermissions() throws Exception {
        AuthorDtos.AuthorRequest authReq = new AuthorDtos.AuthorRequest("Nam Cao", null, null, null, null, null, null, null, true);
        when(authorService.create(any())).thenReturn(
                new AuthorDtos.AuthorResponse(1L, "Nam Cao", "nam-cao", null, null, null, null, null, null, true, Instant.now(), Instant.now())
        );
        mockMvc.perform(post("/api/authors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(authReq)))
                .andExpect(status().isCreated());

        PublisherDtos.PublisherRequest pubReq = new PublisherDtos.PublisherRequest("Kim Đồng", null, null, null, null, null, null, true);
        when(publisherService.update(eq(1L), any())).thenReturn(
                new PublisherDtos.PublisherResponse(1L, "Kim Đồng", "kim-dong", null, null, null, null, null, true, Instant.now(), Instant.now())
        );
        mockMvc.perform(put("/api/publishers/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pubReq)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/authors/1")).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("CORS: Preflight OPTIONS cho phép method PATCH từ frontendUrl")
    void testCorsAllowsPatchMethod() throws Exception {
        mockMvc.perform(options("/api/books/1")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, containsString("PATCH")));
    }
}
