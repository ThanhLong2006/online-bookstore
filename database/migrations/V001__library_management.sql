-- ============================================================================
-- MIGRATION V001: LIBRARY MANAGEMENT SYSTEM (PostgreSQL 15+)
-- Idempotent migration: an toàn khi chạy trên database bookstore đã tồn tại
-- Không xóa dữ liệu cũ, không xóa các bảng bán hàng hiện có
-- ============================================================================

-- 1. Cập nhật bảng users: cho phép vai trò LIBRARIAN bên cạnh USER và ADMIN
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
        ALTER TABLE users DROP CONSTRAINT users_role_check;
    END IF;
    ALTER TABLE users
        ADD CONSTRAINT users_role_check CHECK (role IN ('USER', 'ADMIN', 'LIBRARIAN', 'STAFF'));
END $$;

-- 2. Cập nhật bảng books: bổ sung số lượng bản sao thư viện
ALTER TABLE books
    ADD COLUMN IF NOT EXISTS total_copies INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS available_copies INT NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_books_total_copies') THEN
        ALTER TABLE books ADD CONSTRAINT chk_books_total_copies CHECK (total_copies >= 0);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_books_available_copies') THEN
        ALTER TABLE books ADD CONSTRAINT chk_books_available_copies
            CHECK (available_copies >= 0 AND available_copies <= total_copies);
    END IF;
END $$;

-- 3. Bảng readers (Hồ sơ độc giả / Thẻ thư viện)
CREATE TABLE IF NOT EXISTS readers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    card_number VARCHAR(20) NOT NULL UNIQUE,
    card_expiry_date DATE NOT NULL,
    max_borrow_limit SMALLINT NOT NULL DEFAULT 5 CHECK (max_borrow_limit > 0),
    total_borrowed INT NOT NULL DEFAULT 0 CHECK (total_borrowed >= 0),
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bảng book_copies (Từng cuốn sách vật lý)
CREATE TABLE IF NOT EXISTS book_copies (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
    barcode VARCHAR(50) NOT NULL UNIQUE,
    condition VARCHAR(20) NOT NULL DEFAULT 'good'
        CHECK (condition IN ('new', 'good', 'fair', 'poor', 'damaged', 'lost')),
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE'
        CHECK (status IN ('AVAILABLE', 'BORROWED', 'LOST', 'DAMAGED', 'MAINTENANCE')),
    shelf_location VARCHAR(50),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    acquired_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Bảng borrowings (Phiếu mượn)
CREATE TABLE IF NOT EXISTS borrowings (
    id BIGSERIAL PRIMARY KEY,
    member_id BIGINT NOT NULL REFERENCES readers(id) ON DELETE RESTRICT,
    librarian_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    loan_code VARCHAR(30) NOT NULL UNIQUE,
    borrow_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'returned', 'COMPLETED', 'overdue', 'lost')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_borrowings_due_after_borrow CHECK (due_date >= borrow_date),
    CONSTRAINT chk_borrowings_return_after_borrow CHECK (return_date IS NULL OR return_date >= borrow_date)
);

-- 6. Bảng borrowing_items (Chi tiết mượn và trả sách)
CREATE TABLE IF NOT EXISTS borrowing_items (
    id BIGSERIAL PRIMARY KEY,
    loan_id BIGINT NOT NULL REFERENCES borrowings(id) ON DELETE RESTRICT,
    book_copy_id BIGINT NOT NULL REFERENCES book_copies(id) ON DELETE RESTRICT,
    returned_at TIMESTAMPTZ,
    condition_on_return VARCHAR(20)
        CHECK (condition_on_return IS NULL OR condition_on_return IN ('good', 'fair', 'poor', 'damaged', 'lost')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_borrowing_copy UNIQUE (loan_id, book_copy_id)
);

-- Ràng buộc cứng: 1 bản sao KHÔNG được có nhiều lượt mượn đang hoạt động cùng lúc
CREATE UNIQUE INDEX IF NOT EXISTS uq_borrowing_items_active_copy
    ON borrowing_items(book_copy_id) WHERE returned_at IS NULL;

-- 7. Bảng fines (Tiền phạt — không cho phép số tiền âm)
CREATE TABLE IF NOT EXISTS fines (
    id BIGSERIAL PRIMARY KEY,
    loan_item_id BIGINT NOT NULL REFERENCES borrowing_items(id) ON DELETE RESTRICT,
    member_id BIGINT NOT NULL REFERENCES readers(id) ON DELETE RESTRICT,
    reason VARCHAR(50) NOT NULL DEFAULT 'overdue'
        CHECK (reason IN ('overdue', 'damaged', 'lost')),
    amount DECIMAL(12, 0) NOT NULL CHECK (amount > 0),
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
-- INDEXES TỐI ƯU TRUY VẤN THƯ VIỆN
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_readers_user_id          ON readers(user_id);
CREATE INDEX IF NOT EXISTS idx_readers_card_number      ON readers(card_number);
CREATE INDEX IF NOT EXISTS idx_readers_active           ON readers(is_active) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_book_copies_book_id      ON book_copies(book_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_available    ON book_copies(book_id) WHERE is_available = TRUE;
CREATE INDEX IF NOT EXISTS idx_book_copies_status       ON book_copies(status);
CREATE INDEX IF NOT EXISTS idx_book_copies_barcode      ON book_copies(barcode);

CREATE INDEX IF NOT EXISTS idx_borrowings_member_id     ON borrowings(member_id);
CREATE INDEX IF NOT EXISTS idx_borrowings_librarian_id  ON borrowings(librarian_id);
CREATE INDEX IF NOT EXISTS idx_borrowings_status        ON borrowings(status);
CREATE INDEX IF NOT EXISTS idx_borrowings_loan_code     ON borrowings(loan_code);
CREATE INDEX IF NOT EXISTS idx_borrowings_due_date      ON borrowings(due_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_borrowings_member_date   ON borrowings(member_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_borrowing_items_loan_id  ON borrowing_items(loan_id);
CREATE INDEX IF NOT EXISTS idx_borrowing_items_copy_id  ON borrowing_items(book_copy_id);

CREATE INDEX IF NOT EXISTS idx_fines_loan_item_id       ON fines(loan_item_id);
CREATE INDEX IF NOT EXISTS idx_fines_member_id          ON fines(member_id);
CREATE INDEX IF NOT EXISTS idx_fines_unpaid             ON fines(member_id) WHERE paid = FALSE;
