-- ============================================================================
-- LIBRARY MANAGEMENT SYSTEM DATABASE SCHEMA (PostgreSQL 15+)
-- Chuyển đổi từ Online Bookstore sang Library Management System
-- Optimized for High Concurrency, Fast Full-Text Search & Data Integrity
-- ============================================================================

-- 0. Kích hoạt Extension hỗ trợ tìm kiếm Tiếng Việt tốc độ cao (Trigram Search)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. Nhà xuất bản (Publishers)
CREATE TABLE IF NOT EXISTS publishers (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    description TEXT,
    logo_url VARCHAR(255),
    website VARCHAR(255),
    founded_year SMALLINT,
    country VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tác giả (Authors)
CREATE TABLE IF NOT EXISTS authors (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) UNIQUE NOT NULL,
    pen_name VARCHAR(100),
    biography TEXT,
    birth_year SMALLINT,
    death_year SMALLINT,
    nationality VARCHAR(80),
    photo_url VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Thể loại / Danh mục (Categories - Hỗ trợ cây phân cấp đa tầng)
CREATE TABLE IF NOT EXISTS categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(130) UNIQUE NOT NULL,
    parent_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    description TEXT,
    image_url VARCHAR(255),
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Sách (Books) — Catalog sách thư viện; giữ lại các trường E-commerce để tương thích
CREATE TABLE IF NOT EXISTS books (
    id BIGSERIAL PRIMARY KEY,
    isbn VARCHAR(20) UNIQUE,
    isbn13 VARCHAR(20) UNIQUE,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(300) UNIQUE NOT NULL,
    subtitle VARCHAR(255),
    description TEXT,
    short_description VARCHAR(500),
    price DECIMAL(12,0) NOT NULL DEFAULT 0 CHECK (price >= 0),
    sale_price DECIMAL(12,0) DEFAULT NULL CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price <= price)),
    discount_percent SMALLINT DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),          -- Tổng số bản sao vật lý
    total_copies INT NOT NULL DEFAULT 0 CHECK (total_copies >= 0),    -- Tổng bản sao nhập kho
    available_copies INT NOT NULL DEFAULT 0 CHECK (available_copies >= 0 AND available_copies <= total_copies), -- Bản sao đang có thể mượn
    page_count SMALLINT CHECK (page_count IS NULL OR page_count > 0),
    publish_date DATE,
    language VARCHAR(50) NOT NULL DEFAULT 'Tiếng Việt',
    format VARCHAR(50) NOT NULL DEFAULT 'Bìa mềm',
    weight DECIMAL(6,2) CHECK (weight IS NULL OR weight >= 0),
    dimensions VARCHAR(50),
    publisher_id BIGINT REFERENCES publishers(id) ON DELETE SET NULL,
    cover_image VARCHAR(255),
    images JSONB NOT NULL DEFAULT '[]'::jsonb,
    rating_avg DECIMAL(3,1) NOT NULL DEFAULT 0.0 CHECK (rating_avg >= 0.0 AND rating_avg <= 5.0),
    rating_count INT NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
    view_count INT NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    sold_count INT NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_new BOOLEAN NOT NULL DEFAULT FALSE,
    is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Bảng liên kết sách – tác giả (nhiều-nhiều)
CREATE TABLE IF NOT EXISTS book_authors (
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, author_id)
);

-- 6. Bảng liên kết sách – thể loại (nhiều-nhiều)
CREATE TABLE IF NOT EXISTS book_categories (
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, category_id)
);

-- 7. Người dùng (Users) — USER (độc giả), ADMIN, LIBRARIAN (nhân viên thư viện)
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'USER' CHECK (role IN ('USER','ADMIN','LIBRARIAN','STAFF')),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    phone VARCHAR(20),
    gender VARCHAR(10),
    birth_date DATE,
    avatar_url VARCHAR(255),
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Refresh Tokens — Khớp chính xác với JPA RefreshToken.java
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    token VARCHAR(200) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE
);

-- 9. User Tokens (Email Verification, Password Reset) — Khớp chính xác với JPA UserToken.java
CREATE TABLE IF NOT EXISTS user_tokens (
    id BIGSERIAL PRIMARY KEY,
    token VARCHAR(200) NOT NULL UNIQUE,
    purpose VARCHAR(40) NOT NULL,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE
);

-- 10. Sổ địa chỉ giao hàng của user (User Addresses)
CREATE TABLE IF NOT EXISTS user_addresses (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address_line VARCHAR(255) NOT NULL,
    ward VARCHAR(100),
    district VARCHAR(100),
    province VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 11. Mã giảm giá (Coupons / Vouchers)
CREATE TABLE IF NOT EXISTS coupons (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage', -- 'percentage' hoặc 'fixed'
    discount_value DECIMAL(12,0) NOT NULL CHECK (discount_value > 0),
    min_order_amount DECIMAL(14,0) DEFAULT 0 CHECK (min_order_amount >= 0),
    max_discount_amount DECIMAL(12,0) DEFAULT NULL,
    usage_limit INT DEFAULT NULL CHECK (usage_limit IS NULL OR usage_limit > 0),
    used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 12. Đơn hàng (Orders)
CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    guest_email VARCHAR(120),
    order_code VARCHAR(30) NOT NULL UNIQUE,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    total_amount DECIMAL(14,0) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    discount_amount DECIMAL(12,0) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    shipping_fee DECIMAL(10,0) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    final_amount DECIMAL(14,0) NOT NULL DEFAULT 0 CHECK (final_amount >= 0),
    payment_method VARCHAR(30) NOT NULL DEFAULT 'cod',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    shipping_address JSONB,
    note TEXT,
    cancelled_reason TEXT,
    delivered_at TIMESTAMPTZ,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 13. Chi tiết đơn hàng (Order Items)
CREATE TABLE IF NOT EXISTS order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
    title_snapshot VARCHAR(255) NOT NULL,
    price_snapshot DECIMAL(12,0) NOT NULL CHECK (price_snapshot >= 0),
    quantity SMALLINT NOT NULL CHECK (quantity > 0),
    subtotal DECIMAL(14,0) NOT NULL CHECK (subtotal >= 0)
);

-- 14. Giỏ hàng (Cart Items - Hỗ trợ cả User & Guest Session)
CREATE TABLE IF NOT EXISTS cart_items (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    session_id VARCHAR(100),
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    quantity SMALLINT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. Đánh giá & Nhận xét sách (Reviews)
CREATE TABLE IF NOT EXISTS reviews (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(150),
    comment TEXT,
    is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'approved', -- 'pending', 'approved', 'rejected'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reviews_user_book UNIQUE (user_id, book_id)
);

-- ============================================================================
-- INDEXING STRATEGY
-- ============================================================================

-- 1. Foreign Key B-Tree Indexes (Tối ưu JOIN & CASCADE)
CREATE INDEX IF NOT EXISTS idx_categories_parent_id    ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_books_publisher_id      ON books(publisher_id);
CREATE INDEX IF NOT EXISTS idx_book_authors_author_id  ON book_authors(author_id);
CREATE INDEX IF NOT EXISTS idx_book_categories_cat_id  ON book_categories(category_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id  ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tokens_user_id     ON user_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id  ON user_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id          ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id    ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_book_id     ON order_items(book_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_book_id      ON cart_items(book_id);
CREATE INDEX IF NOT EXISTS idx_reviews_book_id         ON reviews(book_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id         ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order_id        ON reviews(order_id);

-- 2. Partial Unique Indexes (Chống Race Condition trùng lặp giỏ hàng)
CREATE UNIQUE INDEX IF NOT EXISTS uq_cart_user_book 
    ON cart_items(user_id, book_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_cart_session_book 
    ON cart_items(session_id, book_id) WHERE session_id IS NOT NULL AND user_id IS NULL;

-- 3. Composite & Partial Indexes cho E-commerce Query
CREATE INDEX IF NOT EXISTS idx_books_status_published  ON books(status) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_books_bestseller        ON books(sold_count DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_books_featured          ON books(is_featured) WHERE is_featured = TRUE AND status = 'published';
CREATE INDEX IF NOT EXISTS idx_books_new               ON books(created_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_books_price_filter      ON books(price, sale_price);
CREATE INDEX IF NOT EXISTS idx_orders_user_created     ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status           ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_code       ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_cart_user_created       ON cart_items(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cart_session_created    ON cart_items(session_id, created_at DESC);

-- 4. Full-Text Search & Trigram Indexes (Tìm kiếm Tiếng Việt siêu nhanh)
CREATE INDEX IF NOT EXISTS idx_books_title_trgm        ON books USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_authors_name_trgm       ON authors USING gin (full_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_categories_name_trgm    ON categories USING gin (name gin_trgm_ops);

-- ============================================================================
-- LIBRARY MANAGEMENT SYSTEM — CÁC BẢNG NGHIỆP VỤ THƯ VIỆN
-- ============================================================================

-- 16. Độc giả / Thẻ thư viện (Readers)
--     Mỗi user có thể có 1 hồ sơ độc giả, lưu thông tin thẻ mượn sách
CREATE TABLE IF NOT EXISTS readers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    card_number VARCHAR(20) NOT NULL UNIQUE,     -- Mã số thẻ thư viện duy nhất (vd: TV-2026-0001)
    card_expiry_date DATE NOT NULL,              -- Ngày hết hạn thẻ
    max_borrow_limit SMALLINT NOT NULL DEFAULT 5 CHECK (max_borrow_limit > 0), -- Số sách mượn tối đa
    total_borrowed INT NOT NULL DEFAULT 0 CHECK (total_borrowed >= 0),         -- Tổng số lần mượn
    notes TEXT,                                  -- Ghi chú thêm
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 17. Bản sao/Cuốn sách vật lý (Book Copies)
--     Mỗi bản sao là 1 cuốn sách thực tế trong kho thư viện
CREATE TABLE IF NOT EXISTS book_copies (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
    barcode VARCHAR(50) NOT NULL UNIQUE,         -- Mã bản sao duy nhất (mã vạch dán trên sách)
    condition VARCHAR(20) NOT NULL DEFAULT 'good'
        CHECK (condition IN ('new','good','fair','poor','damaged','lost')),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
        CHECK (status IN ('AVAILABLE','BORROWED','LOST','DAMAGED','MAINTENANCE')),
    shelf_location VARCHAR(50),                  -- Vị trí kệ sách (vd: A1-05)
    is_available BOOLEAN NOT NULL DEFAULT TRUE,  -- TRUE = sẵn sàng cho mượn
    acquired_date DATE,                          -- Ngày nhập kho
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 18. Phiếu mượn (Borrowings)
--     1 phiếu mượn có thể chứa nhiều bản sao sách mượn cùng lúc
CREATE TABLE IF NOT EXISTS borrowings (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES readers(id) ON DELETE RESTRICT,
    librarian_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT, -- Nhân viên xử lý
    loan_code VARCHAR(30) NOT NULL UNIQUE,       -- Mã phiếu mượn duy nhất (vd: LN-20261130-001)
    borrow_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,                      -- Hạn trả sách
    return_date DATE,                            -- Ngày thực tế trả (NULL = chưa trả)
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','returned','COMPLETED','overdue','lost')),
    notes TEXT,                                  -- Ghi chú nhân viên
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_borrowings_due_after_borrow CHECK (due_date >= borrow_date),
    CONSTRAINT chk_borrowings_return_after_borrow CHECK (return_date IS NULL OR return_date >= borrow_date)
);

-- 19. Chi tiết mượn và trả sách (Borrowing Items)
--     Mỗi dòng là 1 bản sao cụ thể được mượn trong phiếu
CREATE TABLE IF NOT EXISTS borrowing_items (
    id BIGSERIAL PRIMARY KEY,
    loan_id BIGINT NOT NULL REFERENCES borrowings(id) ON DELETE RESTRICT,
    book_copy_id BIGINT NOT NULL REFERENCES book_copies(id) ON DELETE RESTRICT,
    returned_at TIMESTAMPTZ,                     -- Thời điểm trả bản sao này (NULL = chưa trả)
    condition_on_return VARCHAR(20)              -- Tình trạng sách khi trả
        CHECK (condition_on_return IS NULL OR condition_on_return IN ('good','fair','poor','damaged','lost')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_borrowing_copy UNIQUE (loan_id, book_copy_id)
);

-- Ràng buộc cứng: 1 bản sao KHÔNG được có nhiều lượt mượn đang hoạt động cùng lúc
CREATE UNIQUE INDEX IF NOT EXISTS uq_borrowing_items_active_copy
    ON borrowing_items(book_copy_id) WHERE returned_at IS NULL;

-- 20. Tiền phạt (Fines)
--     Phát sinh khi trả sách quá hạn hoặc sách bị mất/hỏng (không cho tiền phạt âm)
CREATE TABLE IF NOT EXISTS fines (
    id BIGSERIAL PRIMARY KEY,
    loan_item_id BIGINT NOT NULL REFERENCES borrowing_items(id) ON DELETE RESTRICT,
    member_id BIGINT NOT NULL REFERENCES readers(id) ON DELETE RESTRICT,
    reason VARCHAR(50) NOT NULL DEFAULT 'overdue'
        CHECK (reason IN ('overdue','damaged','lost')),
    amount DECIMAL(12,0) NOT NULL CHECK (amount > 0),
    days_overdue INT DEFAULT 0 CHECK (days_overdue >= 0),
    paid BOOLEAN NOT NULL DEFAULT FALSE,
    paid_at TIMESTAMPTZ,
    paid_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_fines_paid_at CHECK (paid = FALSE OR paid_at IS NOT NULL)
);

-- ============================================================================
-- LIBRARY INDEXES — Tối ưu truy vấn nghiệp vụ thư viện
-- ============================================================================

-- Readers indexes
CREATE INDEX IF NOT EXISTS idx_readers_user_id          ON readers(user_id);
CREATE INDEX IF NOT EXISTS idx_readers_card_number      ON readers(card_number);
CREATE INDEX IF NOT EXISTS idx_readers_active           ON readers(is_active) WHERE is_active = TRUE;

-- Book Copies indexes
CREATE INDEX IF NOT EXISTS idx_book_copies_book_id      ON book_copies(book_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_available    ON book_copies(book_id) WHERE is_available = TRUE;
CREATE INDEX IF NOT EXISTS idx_book_copies_status       ON book_copies(status);
CREATE INDEX IF NOT EXISTS idx_book_copies_barcode      ON book_copies(barcode);

-- Borrowings indexes
CREATE INDEX IF NOT EXISTS idx_borrowings_member_id     ON borrowings(member_id);
CREATE INDEX IF NOT EXISTS idx_borrowings_librarian_id  ON borrowings(librarian_id);
CREATE INDEX IF NOT EXISTS idx_borrowings_status        ON borrowings(status);
CREATE INDEX IF NOT EXISTS idx_borrowings_loan_code     ON borrowings(loan_code);
CREATE INDEX IF NOT EXISTS idx_borrowings_due_date      ON borrowings(due_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_borrowings_member_date   ON borrowings(member_id, created_at DESC);

-- Borrowing Items indexes
CREATE INDEX IF NOT EXISTS idx_borrowing_items_loan_id  ON borrowing_items(loan_id);
CREATE INDEX IF NOT EXISTS idx_borrowing_items_copy_id  ON borrowing_items(book_copy_id);

-- Fines indexes
CREATE INDEX IF NOT EXISTS idx_fines_loan_item_id       ON fines(loan_item_id);
CREATE INDEX IF NOT EXISTS idx_fines_member_id          ON fines(member_id);
CREATE INDEX IF NOT EXISTS idx_fines_unpaid             ON fines(member_id) WHERE paid = FALSE;