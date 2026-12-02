package com.example.app.publisher.service;

import com.example.app.common.exception.AppException;
import com.example.app.publisher.dto.PublisherDtos;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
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
class PublisherServiceTest {

    @Mock
    private PublisherRepository publisherRepository;

    @InjectMocks
    private PublisherService publisherService;

    @Test
    @DisplayName("getById() - Thành công và thất bại 404")
    void testGetById() {
        Publisher pub = Publisher.builder().id(5L).name("NXB Kim Đồng").slug("nxb-kim-dong").build();
        when(publisherRepository.findById(5L)).thenReturn(Optional.of(pub));
        when(publisherRepository.findById(999L)).thenReturn(Optional.empty());

        PublisherDtos.PublisherResponse found = publisherService.getById(5L, false);
        assertThat(found.name()).isEqualTo("NXB Kim Đồng");

        assertThatThrownBy(() -> publisherService.getById(999L, false))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("create() - Tạo nhà xuất bản thành công")
    void testCreatePublisher() {
        PublisherDtos.PublisherRequest req = new PublisherDtos.PublisherRequest(
                "NXB Phụ Nữ", null, "Mô tả", null, "https://nxbphunu.com.vn", (short) 1957, "Việt Nam", true
        );

        when(publisherRepository.existsBySlugIgnoreCase("nxb-phu-nu")).thenReturn(false);
        when(publisherRepository.save(any(Publisher.class))).thenAnswer(inv -> {
            Publisher p = inv.getArgument(0);
            p.setId(1L);
            return p;
        });

        PublisherDtos.PublisherResponse res = publisherService.create(req);
        assertThat(res.id()).isEqualTo(1L);
        assertThat(res.slug()).isEqualTo("nxb-phu-nu");
    }
}
