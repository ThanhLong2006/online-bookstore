package com.example.app.author.service;

import com.example.app.author.dto.AuthorDtos;
import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.common.exception.AppException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthorServiceTest {

    @Mock
    private AuthorRepository authorRepository;

    @InjectMocks
    private AuthorService authorService;

    @Test
    @DisplayName("getById() - Thành công và thất bại 404")
    void testGetById() {
        Author author = Author.builder().id(10L).fullName("Dale Carnegie").slug("dale-carnegie").build();
        when(authorRepository.findById(10L)).thenReturn(Optional.of(author));
        when(authorRepository.findById(999L)).thenReturn(Optional.empty());

        AuthorDtos.AuthorResponse found = authorService.getById(10L, false);
        assertThat(found.fullName()).isEqualTo("Dale Carnegie");

        assertThatThrownBy(() -> authorService.getById(999L, false))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("create() - Tạo tác giả thành công")
    void testCreateAuthor() {
        AuthorDtos.AuthorRequest req = new AuthorDtos.AuthorRequest(
                "Tô Hoài", null, null, "Tác giả Dế Mèn", (short) 1920, (short) 2014, "Việt Nam", null, true
        );

        when(authorRepository.existsBySlugIgnoreCase("to-hoai")).thenReturn(false);
        when(authorRepository.save(any(Author.class))).thenAnswer(inv -> {
            Author a = inv.getArgument(0);
            a.setId(1L);
            return a;
        });

        AuthorDtos.AuthorResponse res = authorService.create(req);
        assertThat(res.id()).isEqualTo(1L);
        assertThat(res.slug()).isEqualTo("to-hoai");
    }
}
