package com.example.app.catalog;

import com.example.app.author.entity.Author;
import com.example.app.author.repository.AuthorRepository;
import com.example.app.book.entity.Book;
import com.example.app.book.repository.BookRepository;
import com.example.app.category.entity.Category;
import com.example.app.category.repository.CategoryRepository;
import com.example.app.copy.entity.BookCopy;
import com.example.app.copy.repository.BookCopyRepository;
import com.example.app.publisher.entity.Publisher;
import com.example.app.publisher.repository.PublisherRepository;
import org.junit.jupiter.api.Test;
import org.hamcrest.Matchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:catalog-visibility-tests;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=update",
        "app.library.overdue-job.enabled=false"
})
@AutoConfigureMockMvc
@Transactional
class PublicCatalogVisibilityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private AuthorRepository authorRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PublisherRepository publisherRepository;

    @Autowired
    private BookCopyRepository bookCopyRepository;

    @Test
    void publicAndUserBookListsIgnoreRequestedInternalStatus() throws Exception {
        createBook("Published Catalog Book", "published-catalog-book", "published");
        createBook("Draft Catalog Book", "draft-catalog-book", "draft");
        createBook("Discontinued Catalog Book", "discontinued-catalog-book", "discontinued");

        mockMvc.perform(get("/api/books").param("status", "draft"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Published Catalog Book"))
                .andExpect(jsonPath("$.content[0].status").value("published"));

        mockMvc.perform(get("/api/books").param("status", "discontinued")
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].status").value("published"));
    }

    @Test
    void publicCannotResolveUnpublishedBooksByIdOrSlugButManagementRolesCan() throws Exception {
        Book draft = createBook("Private Draft Book", "private-draft-book", "draft");
        Book published = createBook("Public Book", "public-book", "published");

        mockMvc.perform(get("/api/books/{id}", draft.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/books/slug/{slug}", draft.getSlug()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/books/{id}", published.getId()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/books/slug/{slug}", published.getSlug()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/books/{id}", draft.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isNotFound());

        for (String role : Set.of("ADMIN", "STAFF", "LIBRARIAN")) {
            mockMvc.perform(get("/api/books/{id}", draft.getId())
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("draft"));
            mockMvc.perform(get("/api/books/slug/{slug}", draft.getSlug())
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("draft"));
            mockMvc.perform(get("/api/books").param("status", "draft")
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[0].status").value("draft"));
        }
    }

    @Test
    void publicCatalogListsAndDetailsHideInactiveEntitiesEvenWhenOverrideIsFalse() throws Exception {
        Category activeCategory = createCategory("Active Category", "active-category", true);
        Category validChild = createCategory("Valid Child", "valid-child", true, activeCategory);
        Category inactiveCategory = createCategory("Hidden Category", "hidden-category", false);
        Category activeChild = createCategory("Visible Child", "visible-child", true, inactiveCategory);
        Category activeGrandchild = createCategory("Hidden Grandchild", "hidden-grandchild", true, activeChild);
        Author activeAuthor = createAuthor("Active Author", "active-author", true);
        Author inactiveAuthor = createAuthor("Hidden Author", "hidden-author", false);
        Publisher activePublisher = createPublisher("Active Publisher", "active-publisher", true);
        Publisher inactivePublisher = createPublisher("Hidden Publisher", "hidden-publisher", false);

        mockMvc.perform(get("/api/categories").param("activeOnly", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name=='Active Category')]").exists())
                .andExpect(jsonPath("$[?(@.name=='Hidden Category')]").doesNotExist())
                .andExpect(jsonPath("$[?(@.name=='Visible Child')]").doesNotExist())
                .andExpect(jsonPath("$[?(@.name=='Hidden Grandchild')]").doesNotExist())
                .andExpect(content().string(Matchers.not(Matchers.containsString("\"parentName\":\"Hidden Category\""))));
        mockMvc.perform(get("/api/categories/{id}", validChild.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parentId").value(activeCategory.getId()))
                .andExpect(jsonPath("$.parentName").value("Active Category"));
        mockMvc.perform(get("/api/categories/{id}/children", activeCategory.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Valid Child"));
        mockMvc.perform(get("/api/categories/{id}/children", activeCategory.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Valid Child"));
        mockMvc.perform(get("/api/categories/{id}", activeChild.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/{id}", activeGrandchild.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/{id}", inactiveCategory.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/{id}/children", inactiveCategory.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/{id}/children", activeChild.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/tree"))
                .andExpect(status().isOk())
                .andExpect(content().string(Matchers.containsString("Valid Child")))
                .andExpect(content().string(Matchers.not(Matchers.containsString("Visible Child"))))
                .andExpect(content().string(Matchers.not(Matchers.containsString("Hidden Grandchild"))));
        mockMvc.perform(get("/api/categories").param("activeOnly", "false")
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name=='Hidden Category')]").doesNotExist())
                .andExpect(jsonPath("$[?(@.name=='Visible Child')]").doesNotExist())
                .andExpect(jsonPath("$[?(@.name=='Hidden Grandchild')]").doesNotExist());
        mockMvc.perform(get("/api/categories/{id}", inactiveCategory.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/categories/{id}", activeGrandchild.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/authors").param("activeOnly", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.fullName=='Active Author')]").exists())
                .andExpect(jsonPath("$.content[?(@.fullName=='Hidden Author')]").doesNotExist());
        mockMvc.perform(get("/api/authors/{id}", inactiveAuthor.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/authors/slug/{slug}", inactiveAuthor.getSlug()))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/publishers").param("activeOnly", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.name=='Active Publisher')]").exists())
                .andExpect(jsonPath("$.content[?(@.name=='Hidden Publisher')]").doesNotExist());
        mockMvc.perform(get("/api/publishers/{id}", inactivePublisher.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/publishers/slug/{slug}", inactivePublisher.getSlug()))
                .andExpect(status().isNotFound());

        for (String role : Set.of("ADMIN", "STAFF", "LIBRARIAN")) {
            var manager = SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role);
            mockMvc.perform(get("/api/categories").param("activeOnly", "false").with(manager))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[?(@.name=='Hidden Category')]").exists())
                    .andExpect(jsonPath("$[?(@.name=='Visible Child')]").exists())
                    .andExpect(jsonPath("$[?(@.name=='Hidden Grandchild')]").exists());
            mockMvc.perform(get("/api/categories/{id}", activeChild.getId())
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.parentId").value(inactiveCategory.getId()))
                    .andExpect(jsonPath("$.parentName").value("Hidden Category"));
            mockMvc.perform(get("/api/categories/{id}/children", inactiveCategory.getId())
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].name").value("Visible Child"));
            mockMvc.perform(get("/api/authors").param("activeOnly", "false")
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[?(@.fullName=='Hidden Author')]").exists());
            mockMvc.perform(get("/api/publishers").param("activeOnly", "false")
                            .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[?(@.name=='Hidden Publisher')]").exists());
        }

        mockMvc.perform(get("/api/categories/{id}", activeCategory.getId()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/authors/{id}", activeAuthor.getId()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/publishers/{id}", activePublisher.getId()))
                .andExpect(status().isOk());
    }

    @Test
    void publicBookResponsesDoNotExposeInactiveRelatedCatalogRecords() throws Exception {
        Author hiddenAuthor = createAuthor("Related Hidden Author", "related-hidden-author", false);
        Category hiddenCategory = createCategory("Related Hidden Category", "related-hidden-category", false);
        Category activeBranch = createCategory("Related Active Branch", "related-active-branch", true, hiddenCategory);
        Category activeLeaf = createCategory("Related Active Leaf", "related-active-leaf", true, activeBranch);
        Publisher hiddenPublisher = createPublisher("Related Hidden Publisher", "related-hidden-publisher", false);
        Book published = createBook(
                "Published With Inactive Relations",
                "published-with-inactive-relations",
                "published",
                hiddenPublisher,
                Set.of(hiddenAuthor),
                Set.of(hiddenCategory, activeLeaf)
        );

        mockMvc.perform(get("/api/books/{id}", published.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publisher").value(Matchers.nullValue()))
                .andExpect(jsonPath("$.authors").isEmpty())
                .andExpect(jsonPath("$.categories").isEmpty());
        mockMvc.perform(get("/api/books/{id}", published.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories").isEmpty());

        mockMvc.perform(get("/api/books").param("status", "published"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].publisherId").value(Matchers.nullValue()))
                .andExpect(jsonPath("$.content[0].publisherName").value(Matchers.nullValue()))
                .andExpect(jsonPath("$.content[0].authors").isEmpty())
                .andExpect(jsonPath("$.content[0].categories").isEmpty());

        mockMvc.perform(get("/api/books/{id}", published.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("catalog-manager").roles("LIBRARIAN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publisher.name").value("Related Hidden Publisher"))
                .andExpect(jsonPath("$.authors[0].fullName").value("Related Hidden Author"))
                .andExpect(jsonPath("$.categories[?(@.name=='Related Hidden Category')]").exists())
                .andExpect(jsonPath("$.categories[?(@.name=='Related Active Leaf')]").exists());

        Author activeAuthor = createAuthor("Visible Book Author", "visible-book-author", true);
        Category activeCategory = createCategory("Visible Book Category", "visible-book-category", true);
        Publisher activePublisher = createPublisher("Visible Book Publisher", "visible-book-publisher", true);
        Book visibleBook = createBook(
                "Published With Visible Relations",
                "published-with-visible-relations",
                "published",
                activePublisher,
                Set.of(activeAuthor),
                Set.of(activeCategory)
        );
        mockMvc.perform(get("/api/books/{id}", visibleBook.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publisher.name").value("Visible Book Publisher"))
                .andExpect(jsonPath("$.authors[0].fullName").value("Visible Book Author"))
                .andExpect(jsonPath("$.categories[0].name").value("Visible Book Category"));
        mockMvc.perform(get("/api/books/{id}", visibleBook.getId())
                        .with(SecurityMockMvcRequestPostProcessors.user("reader").roles("USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publisher.name").value("Visible Book Publisher"))
                .andExpect(jsonPath("$.authors[0].fullName").value("Visible Book Author"))
                .andExpect(jsonPath("$.categories[0].name").value("Visible Book Category"));
        mockMvc.perform(get("/api/books").param("keyword", "Published With Visible Relations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].publisherName").value("Visible Book Publisher"))
                .andExpect(jsonPath("$.content[0].authors[0].fullName").value("Visible Book Author"))
                .andExpect(jsonPath("$.content[0].categories[0].name").value("Visible Book Category"));
    }

    @Test
    void publicAvailabilityOnlyReturnsCopiesForPublishedBooks() throws Exception {
        Book draft = createBook("Unavailable Draft", "unavailable-draft", "draft");
        Book published = createBook("Available Published", "available-published", "published");
        bookCopyRepository.saveAndFlush(BookCopy.builder()
                .book(published)
                .barcode("catalog-visibility-copy")
                .condition("good")
                .status("AVAILABLE")
                .isAvailable(true)
                .build());

        mockMvc.perform(get("/api/book-copies/book/{bookId}/available", draft.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/book-copies/book/{bookId}/available", published.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].barcode").value("catalog-visibility-copy"));
    }

    private Book createBook(String title, String slug, String status) {
        return createBook(title, slug, status, null, Set.of(), Set.of());
    }

    private Book createBook(
            String title,
            String slug,
            String status,
            Publisher publisher,
            Set<Author> authors,
            Set<Category> categories) {
        return bookRepository.saveAndFlush(Book.builder()
                .title(title)
                .slug(slug)
                .price(BigDecimal.valueOf(100))
                .stock(0)
                .status(status)
                .publisher(publisher)
                .authors(authors)
                .categories(categories)
                .build());
    }

    private Author createAuthor(String name, String slug, boolean active) {
        return authorRepository.saveAndFlush(Author.builder()
                .fullName(name)
                .slug(slug)
                .active(active)
                .build());
    }

    private Category createCategory(String name, String slug, boolean active) {
        return createCategory(name, slug, active, null);
    }

    private Category createCategory(String name, String slug, boolean active, Category parent) {
        return categoryRepository.saveAndFlush(Category.builder()
                .name(name)
                .slug(slug)
                .active(active)
                .parent(parent)
                .build());
    }

    private Publisher createPublisher(String name, String slug, boolean active) {
        return publisherRepository.saveAndFlush(Publisher.builder()
                .name(name)
                .slug(slug)
                .active(active)
                .build());
    }
}
