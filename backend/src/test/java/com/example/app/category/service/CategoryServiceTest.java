package com.example.app.category.service;

import com.example.app.category.dto.CategoryDtos;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.common.exception.AppException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    private Category parentCategory;
    private Category childCategory;

    @BeforeEach
    void setUp() {
        parentCategory = Category.builder()
                .id(1L)
                .name("Sách Kinh Tế")
                .slug("sach-kinh-te")
                .active(true)
                .displayOrder(1)
                .build();

        childCategory = Category.builder()
                .id(2L)
                .name("Khởi Nghiệp")
                .slug("khoi-nghiep")
                .parent(parentCategory)
                .active(true)
                .displayOrder(1)
                .build();
    }

    @Test
    @DisplayName("getAllCategories() - Lấy toàn bộ danh mục hoạt động")
    void testGetAllActive() {
        when(categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc())
                .thenReturn(List.of(parentCategory, childCategory));

        List<CategoryDtos.CategoryResponse> list = categoryService.getAllCategories(true, false);

        assertThat(list).hasSize(2);
        assertThat(list.get(0).name()).isEqualTo("Sách Kinh Tế");
        assertThat(list.get(1).parentName()).isEqualTo("Sách Kinh Tế");
    }

    @Test
    @DisplayName("getCategoryTree() - Xây dựng cây phân cấp danh mục")
    void testGetCategoryTree() {
        when(categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc())
                .thenReturn(List.of(parentCategory, childCategory));

        List<CategoryDtos.CategoryTreeResponse> tree = categoryService.getCategoryTree();

        assertThat(tree).hasSize(1);
        assertThat(tree.get(0).name()).isEqualTo("Sách Kinh Tế");
        assertThat(tree.get(0).children()).hasSize(1);
        assertThat(tree.get(0).children().get(0).name()).isEqualTo("Khởi Nghiệp");
    }

    @Test
    @DisplayName("getById() - Không tìm thấy danh mục ném 404 NOT_FOUND")
    void testGetByIdNotFound() {
        when(categoryRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> categoryService.getById(999L, false))
                .isInstanceOf(AppException.class)
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("create() - Tạo danh mục con thành công")
    void testCreateWithParent() {
        CategoryDtos.CategoryRequest req = new CategoryDtos.CategoryRequest(
                "Đầu Tư", null, 1L, "Mô tả đầu tư", null, 2, true
        );

        when(categoryRepository.existsBySlugIgnoreCase(anyString())).thenReturn(false);
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(parentCategory));
        when(categoryRepository.save(any(Category.class))).thenAnswer(invocation -> {
            Category saved = invocation.getArgument(0);
            saved.setId(3L);
            return saved;
        });

        CategoryDtos.CategoryResponse res = categoryService.create(req);

        assertThat(res).isNotNull();
        assertThat(res.id()).isEqualTo(3L);
        assertThat(res.slug()).isEqualTo("dau-tu");
        assertThat(res.parentId()).isEqualTo(1L);
    }
}
