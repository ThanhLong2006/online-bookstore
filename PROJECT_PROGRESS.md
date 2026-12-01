# Tiến Độ Dự Án: Hệ Thống Quản Lý Thư Viện (Library Management System)

Cập nhật lần cuối: `2026-11-30`

## Tổng Quan Kiến Trúc
- **Database**: PostgreSQL 16 (giữ nguyên cấu hình kết nối hiện tại, không xóa dữ liệu hay bảng bán hàng cũ).
- **Backend**: Spring Boot 3.3.8, Spring Data JPA, Hibernate (`spring.jpa.hibernate.ddl-auto=validate`), Spring Security + JWT.
- **Frontend**: Giữ nguyên cấu trúc React (chưa chỉnh sửa ở giai đoạn này).

---

## Prompt 1 & Prompt 2: Hoàn Thiện Database & Đồng Bộ JPA Entities ✅

### 1. Migration & Schema
- Đã tạo script migration idempotent: `database/migrations/V001__library_management.sql`
- Đã đồng bộ hoàn chỉnh: `database/schema.sql`
- Các bảng được rà soát & hoàn thiện:
  - **Giữ nguyên & mở rộng**: `users` (bổ sung role `LIBRARIAN`), `books` (bổ sung `total_copies`, `available_copies`), `authors`, `categories`, `publishers`.
  - **Các bảng nghiệp vụ thư viện**:
    - `readers`: hồ sơ độc giả, mã thẻ duy nhất (`card_number`), hạn thẻ (`card_expiry_date`), giới hạn mượn (`max_borrow_limit`).
    - `book_copies`: từng cuốn sách vật lý, mã bản sao duy nhất (`barcode`), tình trạng (`condition`), vị trí kệ (`shelf_location`), trạng thái sẵn sàng (`is_available`).
    - `borrowings`: phiếu mượn, mã phiếu duy nhất (`loan_code`), hạn trả (`due_date`), trạng thái (`active`, `returned`, `overdue`, `lost`).
    - `borrowing_items`: chi tiết mượn/trả từng bản sao, trạng thái trả (`returned_at`, `condition_on_return`).
    - `fines`: tiền phạt quá hạn/hỏng/mất sách (`amount > 0`, `days_overdue >= 0`).
- **Ràng buộc & Index nổi bật**:
  - Partial Unique Index `uq_borrowing_items_active_copy` trên `borrowing_items(book_copy_id) WHERE returned_at IS NULL` — đảm bảo 1 bản sao không thể có nhiều lượt mượn đang hoạt động cùng lúc.
  - Đầy đủ FK indexes, partial indexes cho sách khả dụng (`is_available = TRUE`), phiếu mượn quá hạn (`status = 'active'`), tiền phạt chưa đóng (`paid = FALSE`).

### 2. Đồng Bộ Backend & JPA Entities
- `Role` enum: `USER`, `LIBRARIAN`, `ADMIN`.
- `Book`: đồng bộ `total_copies`, `available_copies`.
- `LibraryMember` (`@Table(name = "readers")`), `BookCopy` (`@Table(name = "book_copies")`), `Loan` (`@Table(name = "borrowings")`), `LoanItem` (`@Table(name = "borrowing_items")`), `Fine` (`@Table(name = "fines")`).
- Đã hoàn thiện các module `copy`, `member`, `loan`, `fine` (Repository, DTO, Service, Controller) và phân quyền trong `SecurityConfig`.

### 3. Kiểm Thử
- `mvn clean package -o` (`backend/pom.xml`): **74 tests run, 0 failures, 0 errors, 0 skipped** — `BUILD SUCCESS`, đóng gói `target/backend-1.0.0.jar`.
- Bao gồm `LibrarySchemaRepositoryTest` (`@DataJpaTest` với H2 PostgreSQL mode) kiểm tra quan hệ `Book -> BookCopy -> Borrowing -> BorrowingItem -> Fine` và ràng buộc unique.
- *Lưu ý môi trường*: Docker Desktop đang tắt và `psql` chưa có trong PATH nên chưa chạy trực tiếp `V001__library_management.sql` lên PostgreSQL container thật.

---

## Bước Tiếp Theo (Chờ Xác Nhận)
- Chạy `V001__library_management.sql` trên PostgreSQL kiểm thử khi Docker/PostgreSQL sẵn sàng.
- Triển khai Frontend giao diện Quản lý Thư viện (khi có yêu cầu).

---

## Prompt 3: Hoàn Thiện Nghiệp Vụ Backend ✅

### 1. Cấu Hình & Phân Quyền
- `Role`: bổ sung `STAFF` (`USER`, `STAFF`, `LIBRARIAN`, `ADMIN`), đồng bộ với `V001__library_management.sql` và `schema.sql`.
- `LibraryProperties` (`app.library.*` trong `application.yml`): cấu hình tập trung `default-borrow-days` (14), `overdue-fine-per-day` (5000), `default-compensation-fee` (100000).

### 2. API Đã Hoàn Thành & Quyền Truy Cập
- **Độc giả (`/api/readers`, `/api/library-members`)**:
  - `GET /api/readers`, `GET /api/readers/{id}`, `GET /api/readers/card/{cardNumber}`, `POST /api/readers`, `PUT /api/readers/{id}`, `DELETE /api/readers/{id}` → `ADMIN`, `STAFF`, `LIBRARIAN`.
  - `GET /api/readers/me` → `isAuthenticated()` (tự lấy theo tài khoản JWT, không nhận `readerId` từ client).
- **Bản sao sách (`/api/book-copies`)**:
  - `GET /api/book-copies/book/{bookId}/available` → `PUBLIC`.
  - `GET /api/book-copies`, `GET /api/book-copies/book/{bookId}`, `GET /api/book-copies/{id}`, `GET /api/book-copies/barcode/{barcode}`, `POST /api/book-copies`, `POST /api/book-copies/batch`, `PUT /api/book-copies/{id}` → `ADMIN`, `STAFF`, `LIBRARIAN`.
  - `DELETE /api/book-copies/{id}` → `ADMIN` (chặn xóa nếu đang mượn hoặc có lịch sử mượn).
- **Phiếu mượn & Trả sách (`/api/borrowings`, `/api/loans`)**:
  - `GET /api/borrowings`, `GET /api/borrowings/{id}`, `GET /api/borrowings/code/{loanCode}`, `GET /api/borrowings/reader/{readerId}`, `GET /api/borrowings/overdue`, `POST /api/borrowings`, `POST /api/borrowings/{id}/return`, `PUT /api/borrowings/{id}/extend`, `POST /api/borrowings/mark-overdue` → `ADMIN`, `STAFF`, `LIBRARIAN`.
  - `GET /api/borrowings/my` → `isAuthenticated()`.
- **Tiền phạt (`/api/fines`)**:
  - `GET /api/fines`, `GET /api/fines/{id}`, `GET /api/fines/reader/{readerId}/unpaid-total`, `POST /api/fines`, `POST /api/fines/{id}/pay` → `ADMIN`, `STAFF`, `LIBRARIAN`.
  - `GET /api/fines/my`, `GET /api/fines/my/unpaid-total` → `isAuthenticated()`.

### 3. Kết Quả Kiểm Thử
- `mvn clean package -o` (`backend/pom.xml`): **80 tests run, 0 failures, 0 errors, 0 skipped** — `BUILD SUCCESS`.
- Đã đóng gói `backend/target/backend-1.0.0.jar`.

---

## Prompt 4: Kiểm Thử Toàn Bộ Backend ✅ (H2 PostgreSQL Mode) / ⚠️ (PostgreSQL Thật Chưa Bật)

### 1. Tổng Kết Chạy `mvn clean verify -o`
- **86 tests run, 0 failures, 0 errors, 0 skipped** (`BUILD SUCCESS` trong 55.7s).
- Đã thêm `LibraryWorkflowIntegrationTest` kiểm thử end-to-end không mock qua HTTP/MockMvc + Transaction + H2 PostgreSQL mode cho:
  - Độc giả (tạo, chống trùng mã thẻ, tìm SĐT, khóa thẻ, chống xóa khi có lịch sử mượn).
  - Bản sao sách (tạo batch, chống trùng barcode, tìm kiếm, đồng bộ `totalCopies`/`availableCopies`).
  - Mượn sách (1 cuốn, nhiều cuốn, chặn sách đang mượn/hư hỏng/không tồn tại, chặn thẻ hết hạn/bị khóa, **rollback transaction** khi có 1 cuốn lỗi).
  - Trả sách (trả từng phần -> vẫn `active`, trả hết -> `COMPLETED`, chống trả trùng, cập nhật trạng thái bản sao).
  - Quá hạn & Tiền phạt (chưa đến hạn, đánh dấu quá hạn, ước tính phạt, trả trễ sinh phạt từ `LibraryProperties`, thanh toán phạt, chống tính phạt trùng).
  - Bảo mật & phân quyền (`USER` bị chặn 403 trên API quản trị/độc giả khác; chưa đăng nhập bị chặn 403).

### 2. Lỗi / Hạn Chế Còn Tồn Tại
- **PostgreSQL thật (`localhost:5432`) & Docker Desktop**: chưa chạy trên máy kiểm thử (`Test-NetConnection localhost -Port 5432` trả `False`, `docker ps` lỗi không kết nối được daemon), do đó chưa thực thi trực tiếp `V001__library_management.sql` và `ddl-auto=validate` lên PostgreSQL instance thật.


---

## TASK BE-01: Rà Soát Toàn Bộ Backend (Chuẩn Bị Tích Hợp Frontend & Triển Khai Online) ✅

Ngày rà soát: `2026-11-30` (chỉ rà soát, không chỉnh sửa code)

### 1. Kết Quả Rà Soát Tổng Thể
- **Cấu trúc Backend**: Đầy đủ các lớp Controller, Service, Repository, Entity, DTO, Security, GlobalExceptionHandler, Configuration cho cả catalog (`book`, `author`, `category`, `publisher`), auth/user (`auth`, `user`, `token`, `mail`) và thư viện (`member`, `copy`, `loan`, `fine`).
- **Database & Entity**: Bảng `readers`, `book_copies`, `borrowings`, `borrowing_items`, `fines` khớp kiểu dữ liệu và khóa ngoại với JPA Entities (`ddl-auto=validate`). Migration `V001__library_management.sql` đã có nhưng **chưa chạy thực tế trên PostgreSQL server thật** do dịch vụ PostgreSQL/Docker trên máy đang tắt.
- **Kiểm thử gần nhất (`mvn clean verify -o`)**: **86 tests run, 0 failures, 0 errors, 0 skipped** (`BUILD SUCCESS`) trên H2 PostgreSQL compatibility mode.

### 2. Các Điểm Cần Lưu Ý / Bổ Sung Trước Khi Tích Hợp Frontend & Lên Online
1. **Phân quyền Catalog (`BookController`, `CategoryController`, `AuthorController`, `PublisherController`)**: Hiện các API `POST`/`PUT`/`DELETE` chỉ cho phép `ADMIN`, chưa mở cho `STAFF`/`LIBRARIAN`.
2. **DTO Sách (`BookDtos`)**: Đã có `stock` (được đồng bộ bằng `availableCopies`), nhưng chưa trả tách biệt `totalCopies` và `availableCopies`.
3. **API chưa có cho Frontend Admin/Staff**:
   - API thống kê Dashboard thư viện (tổng sách, bản sao, đang mượn, quá hạn, tổng phạt chưa thu).
   - API quản trị tài khoản (`GET /api/admin/users`, tạo tài khoản `STAFF`, khóa/mở tài khoản).
   - `@Scheduled` job tự động đánh dấu quá hạn hàng ngày (hiện chạy qua endpoint thủ công `POST /api/borrowings/mark-overdue`).
4. **Rủi ro triển khai Online**:
   - Bắt buộc đổi `JWT_SECRET`, thông tin DB, `COOKIE_SECURE=true`, `FRONTEND_URL` domain thật trước khi deploy.
   - Chưa cấu hình `AuthenticationEntryPoint` trả `401 Unauthorized` (hiện trả `403` khi chưa có token); CORS chưa mở `PATCH`.
   - Module E-commerce cũ (`cart`, `address`) vẫn đang active trên `/api/cart/**` và `/api/addresses/**`.


---

## TASK BE-02A: Khắc Phục & Chuẩn Hóa Bảo Mật Backend ✅

Ngày hoàn thành: `2026-11-30`

### 1. Các File Đã Sửa & Tạo Mới
- `BookController.java`, `CategoryController.java`, `AuthorController.java`, `PublisherController.java`: mở quyền `POST`/`PUT` cho `ADMIN`, `STAFF`, `LIBRARIAN`; giữ `DELETE` chỉ cho `ADMIN`.
- `SecurityConfig.java`:
  - Cấu hình `exceptionHandling`: `AuthenticationEntryPoint` trả JSON **401 Unauthorized**; `AccessDeniedHandler` trả JSON **403 Forbidden** (thống nhất với `GlobalExceptionHandler`).
  - Bổ sung `PATCH` vào `corsConfigurationSource()` (`GET, POST, PUT, PATCH, DELETE, OPTIONS`), giữ `allowedOrigins = [frontendUrl]` và `allowCredentials = true`.
- Tests: cập nhật 5 test unauthenticated sang `401` và thêm `SecurityHardeningTest.java`.

### 2. Kết Quả Kiểm Thử Thực Tế (`mvn clean verify -o`)
- **91 tests run, 0 failures, 0 errors, 0 skipped** (`BUILD SUCCESS`, đóng gói `target/backend-1.0.0.jar`).
- Đã xác nhận `401`, `403`, quyền `ADMIN`/`STAFF`/`LIBRARIAN`/`USER` trên Catalog, và preflight CORS `PATCH`.

### 3. Vấn Đề Còn Tồn Tại & Đề Xuất
- **PostgreSQL thật (`localhost:5432`)**: vẫn chưa bật trên máy nên chưa chạy trực tiếp migration lên PostgreSQL server thật.
- **API `/api/cart/**` cũ**: Frontend hiện vẫn còn `CartContext.tsx`, `CartPage.tsx`, `CheckoutPage.tsx` sử dụng khái niệm giỏ hàng. Chưa xóa/khóa vội; đề xuất tắt/gỡ `permitAll()` cho `/api/cart/**` sau khi Frontend chuyển hoàn toàn sang giao diện Thư viện.


---

## TASK BE-02B: Bổ Sung `totalCopies` và `availableCopies` Vào Book API ✅

Ngày hoàn thành: `2026-11-30`

### 1. Thay Đổi Đã Thực Hiện
- `BookCopyRepository.java`: thêm `BookCopyStats` projection và query `countCopyStatsByBookIds(List<Long> bookIds)` dùng `GROUP BY bc.book.id` (chỉ 1 query cho toàn bộ danh sách sách, tránh N+1).
  - `totalCopies`: tổng số bản sao thuộc đầu sách (`COUNT(bc.id)`).
  - `availableCopies`: chỉ đếm bản sao thỏa `bc.isAvailable = TRUE AND bc.status = 'AVAILABLE'` (loại trừ `BORROWED`, `DAMAGED`, `LOST`, `MAINTENANCE`).
- `BookDtos.java`: thêm `totalCopies` và `availableCopies` vào `BookSummaryResponse` và `BookDetailResponse`.
- `BookService.java`: cập nhật `list()`, `toSummaryResponse()`, `toDetailResponse()` sử dụng `fetchCopyStatsMap(...)`.
- Tests: cập nhật `BookControllerSecurityTest.java`, `SecurityHardeningTest.java`, `BookServiceTest.java` và thêm `testBookApiCopyCounts()` trong `LibraryWorkflowIntegrationTest.java`.

### 2. Kết Quả Kiểm Thử (`mvn clean verify -o`)
- **92 tests run, 0 failures, 0 errors, 0 skipped** (`BUILD SUCCESS`, đóng gói `target/backend-1.0.0.jar`).


---

## BE-02D: Admin User Management API — COMPLETED ✅
**Ngày:** 2026-11-30
**Tests trước:** 93/93 PASS
**Tests sau:** 117/117 PASS (+24 tests)

### Mục tiêu
Xây dựng API quản trị người dùng hệ thống (ADMIN only):
- Danh sách, chi tiết người dùng
- Tạo tài khoản nhân viên (STAFF / LIBRARIAN)
- Thay đổi vai trò
- Khoá / Mở khoá tài khoản
- Đặt lại mật khẩu

### Các file được tạo mới
| File | Mô tả |
|------|-------|
| `backend/src/main/java/.../admin/dto/AdminUserDtos.java` | DTO: CreateStaffRequest, UpdateRoleRequest, SetActiveRequest, ResetPasswordRequest, UserResponse |
| `backend/src/main/java/.../admin/service/AdminUserService.java` | Business logic: listUsers, getUser, createStaff, updateRole, setActive, resetPassword |
| `backend/src/main/java/.../admin/controller/AdminUserController.java` | REST Controller: 6 endpoints |
| `backend/src/test/.../admin/controller/AdminUserControllerSecurityTest.java` | 12 security tests |
| `backend/src/test/.../admin/service/AdminUserServiceTest.java` | 12 unit tests |

### Các file được chỉnh sửa
| File | Thay đổi |
|------|---------|
| `UserRepository.java` | Thêm `findWithFilters()` với JPQL filter: email, role, active |
| `SecurityConfig.java` | Thêm rule `"/api/admin/**" → hasRole("ADMIN")` |

### API Endpoints
| Method | Endpoint | Chức năng | Quyền |
|--------|----------|-----------|-------|
| GET | `/api/admin/users` | Danh sách users (page, filter email/role/active) | ADMIN |
| GET | `/api/admin/users/{id}` | Chi tiết user | ADMIN |
| POST | `/api/admin/users` | Tạo tài khoản STAFF/LIBRARIAN | ADMIN |
| PATCH | `/api/admin/users/{id}/role` | Thay đổi vai trò | ADMIN |
| PATCH | `/api/admin/users/{id}/active` | Khoá / Mở khoá | ADMIN |
| PATCH | `/api/admin/users/{id}/reset-password` | Đặt lại mật khẩu | ADMIN |

### Nghiệp vụ bảo vệ
- Không bao giờ trả về `passwordHash` trong response
- Không cho tạo thêm ADMIN qua API (chỉ STAFF, LIBRARIAN)
- Không cho khoá ADMIN duy nhất đang hoạt động
- Không cho thay đổi vai trò của ADMIN duy nhất
- Email verified = true tự động cho nhân viên do ADMIN tạo
- Unauthenticated → 401, Non-ADMIN → 403

### Kết quả kiểm thử
```
Tests run: 117, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```


---

## BE-02E: Tự động đánh dấu phiếu mượn quá hạn bằng @Scheduled — COMPLETED ✅
**Ngày:** 2026-11-30
**Tests trước:** 117/117 PASS
**Tests sau:** 123/123 PASS (+6 tests)

### Mục tiêu
Tự động hóa nghiệp vụ đánh dấu phiếu mượn quá hạn mỗi ngày lúc **00:01** theo múi giờ **Asia/Ho_Chi_Minh**, tái sử dụng hoàn toàn `LoanService.markOverdueLoans()`.

### Các file được tạo mới
| File | Mô tả |
|------|-------|
| `backend/src/main/java/com/example/app/config/SchedulingConfig.java` | Bật `@EnableScheduling` có điều kiện theo `app.library.overdue-job.enabled` |
| `backend/src/main/java/com/example/app/loan/scheduler/OverdueLoanScheduler.java` | Scheduled job chạy lúc 00:01 (`0 1 0 * * *`, `Asia/Ho_Chi_Minh`), log bắt đầu/kết thúc/số phiếu cập nhật/lỗi, chống chạy chồng lấn bằng `AtomicBoolean` |
| `backend/src/test/java/com/example/app/loan/scheduler/OverdueLoanSchedulerTest.java` | 4 unit tests: gọi service, xử lý exception, kiểm tra annotation cron/zone, kiểm tra bật/tắt bằng property |
| `backend/src/test/java/com/example/app/loan/scheduler/OverdueLoanSchedulerIntegrationTest.java` | 2 integration tests: xác nhận `ScheduledTaskHolder` đăng ký đúng cron, kiểm tra chỉ cập nhật phiếu `active` quá hạn, không trùng lặp và không tạo phạt trùng |

### Các file được chỉnh sửa
| File | Thay đổi |
|------|---------|
| `backend/src/main/resources/application.yml` | Thêm `app.library.overdue-job.enabled` (`true`), `cron` (`0 1 0 * * *`), `zone` (`Asia/Ho_Chi_Minh`) |

### Cấu hình & Cách bật/tắt
- **Cron mặc định:** `0 1 0 * * *` (00:01 mỗi ngày)
- **Múi giờ mặc định:** `Asia/Ho_Chi_Minh`
- **Biến môi trường điều khiển:**
  - `LIBRARY_OVERDUE_JOB_ENABLED=true|false` (mặc định `true`)
  - `LIBRARY_OVERDUE_JOB_CRON` (mặc định `0 1 0 * * *`)
  - `LIBRARY_OVERDUE_JOB_ZONE` (mặc định `Asia/Ho_Chi_Minh`)

### Cách job gọi nghiệp vụ hiện tại
- `OverdueLoanScheduler.markOverdueLoansDaily()` gọi trực tiếp `loanService.markOverdueLoans()`.
- `LoanService.markOverdueLoans()` truy vấn `loanRepository.findOverdueActiveLoans(LocalDate.now())` (`status = 'active' AND dueDate < :today`), chuyển `status = "overdue"` và không tự tạo bản ghi `Fine` (tiền phạt quá hạn chỉ sinh 1 lần khi trả sách với kiểm tra `existsByLoanItemIdAndReason`).
- Nếu gặp exception, job log lỗi chi tiết và không ném ngoại lệ ra ngoài.

### Các vấn đề còn tồn tại / Lưu ý
- PostgreSQL local chưa chạy trong môi trường hiện tại; toàn bộ 123 tests chạy trên H2 PostgreSQL compatibility mode.
- Nếu triển khai ứng dụng trên server/container chạy múi giờ hệ thống khác `Asia/Ho_Chi_Minh` (ví dụ UTC), cần đặt `TZ=Asia/Ho_Chi_Minh` cho JVM/container vì `LoanService.markOverdueLoans()` sử dụng `LocalDate.now()`.

### Kết quả kiểm thử
```
Tests run: 123, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```


---

## BE-03A: Kiểm tra và khởi động PostgreSQL bằng Docker — COMPLETED ✅
**Ngày:** 2026-11-30

### Mục tiêu
Kiểm tra cấu hình Docker/Docker Compose, khởi động Docker Desktop và riêng dịch vụ PostgreSQL 16, xác nhận khả năng kết nối từ host. Không chạy migration hay thay đổi dữ liệu.

### Kết quả kiểm tra môi trường & cấu hình
- **Docker CLI / Engine:** `29.2.1`
- **Docker Compose:** `v5.1.0`
- **Container:** `bookstore-postgres` (`postgres:16-alpine`) — trạng thái `Up ... (healthy)`
- **Phiên bản PostgreSQL thực tế:** `PostgreSQL 16.16 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit`
- **Database:** `quanlysach`
- **User:** `postgres`
- **Port mapping:** `0.0.0.0:5432->5432/tcp` (`localhost:5432` TCP test = `True`)
- **Volume lưu dữ liệu:** `online-bookstore_pgdata` (`driver: local`, tạo mới sạch sẽ sau khi xác nhận không có volume/container PostgreSQL cũ)
- **Init script:** `./database/schema.sql` được mount read-only vào `/docker-entrypoint-initdb.d/01-schema.sql`, đã khởi tạo 20 bảng ban đầu.

### Tính nhất quán giữa Docker Compose, `.env` và `application.yml`
- `docker-compose.yml` dùng biến `DB_NAME=quanlysach`, `DB_USERNAME=postgres`, `DB_PORT=5432` — khớp với `.env`, `.env.example` và `application.yml`.
- Lưu ý: `.env` đặt `DB_URL=jdbc:postgresql://postgres:5432/quanlysach` (dành cho service `backend` chạy trong Docker network `appnet`), còn `application.yml` mặc định `jdbc:postgresql://localhost:5432/quanlysach` (dành cho chạy Backend trực tiếp trên host).
- `JPA_DDL_AUTO=validate` được giữ nguyên.

### Lưu ý vận hành / Vấn đề còn tồn tại
- Windows service `com.docker.service` đang ở trạng thái `Manual` (không tự chạy nếu không mở Docker Desktop), nên trong phiên hiện tại Docker Desktop được giữ chạy qua background task.
- Chưa chạy `V001__library_management.sql` hay khởi động các service `backend`, `frontend`, `nginx` (theo đúng phạm vi BE-03A).


---

## BE-03B: Kiểm tra migration và kết nối Backend với PostgreSQL 16 thật — COMPLETED ✅
**Ngày:** 2026-11-30

### Mục tiêu
Rà soát `schema.sql` và `V001__library_management.sql` đối chiếu với PostgreSQL 16 thật, sao lưu database trước khi thay đổi, áp dụng migration V001 an toàn, khởi động Backend với `JPA_DDL_AUTO=validate` kết nối `jdbc:postgresql://localhost:5432/quanlysach`, và kiểm thử toàn bộ luồng nghiệp vụ trên PostgreSQL thật.

### Kết quả thực hiện
1. **Rà soát Migration & Database:**
   - Kiểm tra cấu trúc các bảng `readers`, `book_copies`, `borrowings`, `borrowing_items`, `fines`, `books`, `users`, `cart_items` trong PostgreSQL thật: 20/20 bảng từ `database/schema.sql` đã khớp với thiết kế.
   - `V001__library_management.sql` viết hoàn toàn idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`).
2. **Sao lưu trước migration:**
   - Tạo bản backup PostgreSQL custom format tại `database/backups/quanlysach_backup_before_v001.dump` (dung lượng: 81,361 bytes).
3. **Áp dụng Migration V001:**
   - Chạy `V001__library_management.sql` trên container `bookstore-postgres` (`quanlysach`) thành công với `exit code 0`, toàn bộ đối tượng đã tồn tại được bỏ qua an toàn (`NOTICE: ... already exists, skipping`).
4. **Sửa lỗi tương thích Hibernate 6 / PostgreSQL thật (phát hiện khi `ddl-auto=validate` & E2E):**
   - `CartItem.java`: Thêm `@JdbcTypeCode(SqlTypes.SMALLINT)` và `columnDefinition = "smallint"` cho `quantity` (khớp cột `int2/smallint` trong `cart_items`).
   - `Book.java`: Thay `@Convert(converter = StringListJsonConverter.class)` bằng `@JdbcTypeCode(SqlTypes.JSON)` cho `images` (khớp cột `jsonb` trong `books` khi `validate` và `INSERT/UPDATE`, đồng thời tương thích 100% với H2 test suite).
   - `UserRepository.java`, `BookCopyRepository.java`, `LibraryMemberRepository.java`: Thêm `CAST(:param AS string)` trong `LOWER(CONCAT('%', CAST(:param AS string), '%'))` để tránh lỗi PostgreSQL `ERROR: function lower(bytea) does not exist` khi tham số tìm kiếm là `null`.
5. **Khởi động Backend & Kiểm thử nghiệp vụ trên PostgreSQL thật:**
   - Lưu ý môi trường: Port `8080` trên host đang bị tiến trình `httpd` (PID 5256) sử dụng, nên Backend được chạy kiểm thử trên port `8081` (`--server.port=8081`) với `JPA_DDL_AUTO=validate` và `java` (OpenJDK 25).
   - `Initialized JPA EntityManagerFactory` thành công, không có lỗi schema validation.
   - Chạy kiểm thử E2E 12 bước qua HTTP API trên PostgreSQL thật (**PASS 100%**):
     - Đăng ký user, nâng quyền `ADMIN` trong PostgreSQL, đăng nhập lấy JWT.
     - `GET /api/admin/users`, `POST /api/admin/users` (tạo tài khoản `LIBRARIAN`), đăng nhập `LIBRARIAN`.
     - Tạo Category, Author, Publisher, Book (có trường `images` kiểu `jsonb`).
     - Tạo 2 `BookCopy` (`POST /api/book-copies/batch`), xác nhận `GET /api/books/{id}` trả về `totalCopies=2`, `availableCopies=2`.
     - Tạo hồ sơ độc giả (`POST /api/readers`).
     - Tạo phiếu mượn (`POST /api/borrowings`), xác nhận `availableCopies` giảm xuống `1`.
     - Gọi `POST /api/borrowings/mark-overdue` (`200 OK`).
     - Trả sách (`POST /api/borrowings/{id}/return`), xác nhận trạng thái `COMPLETED` và `availableCopies` tăng lại `2`.
     - Kiểm tra thống kê `GET /api/library/dashboard/stats` (`200 OK`, số liệu khớp thực tế).
   - **Kiểm tra Persistence:** Khởi động lại Backend và gọi `GET /api/books` xác nhận dữ liệu sách/bản sao vẫn được lưu bền vững trong PostgreSQL.

### Kết quả kiểm thử Maven (H2 suite sau khi sửa tương thích PostgreSQL)
```
mvn clean package
Tests run: 123, Failures: 0, Errors: 0, Skipped: 0 (Command exited with code 0)
BUILD SUCCESS
```

### Lưu ý vận hành / Vấn đề còn tồn tại
- `/actuator/health` trả về `503 DOWN` do chưa có SMTP server chạy ở `localhost:1025` (`MailHealthIndicator` báo `Connection refused`), không ảnh hưởng tới kết nối PostgreSQL hay các API nghiệp vụ.
- Trên máy hiện tại, `java` mặc định trong PATH là JDK 17 nhưng `pom.xml` build release 21; khi chạy JAR trực tiếp trên host cần dùng JDK 21+ (đã chạy bằng `C:\Program Files\OpenJDK\jdk-25\bin\java.exe`).
- Port `8080` đang có `httpd` chạy sẵn trên host; khi chạy Backend trực tiếp trên host cần tắt `httpd` hoặc đổi port (ví dụ `8081`).

#### Kiểm thử bổ sung trên PostgreSQL 16 thật (Xác minh đầy đủ BE-03B)
- **Phân quyền 401/403/200 (`ADMIN`, `STAFF`, `LIBRARIAN`, `USER`):** Unauthenticated `/api/admin/users` -> `401`; `USER` gọi `/api/admin/users` hoặc `POST /api/books` -> `403`; `STAFF` gọi `/api/admin/users` -> `403`, gọi `/api/library/dashboard/stats` -> `200`.
- **Trả sách từng phần (Partial return):** Mượn 2 bản sao, trả trước 1 bản sao -> `loanStatus=active`, `availableCopies=1`.
- **Transaction & Rollback:** Mượn `[copy1 AVAILABLE, copy2 BORROWED]` -> trả `409 Conflict`, `copy1` được rollback giữ nguyên trạng thái `AVAILABLE` (`isAvailable=true`).
- **Đánh dấu quá hạn & Tiền phạt:** Cập nhật hạn trả quá hạn 3 ngày -> `POST /api/borrowings/mark-overdue` trả `updatedCount=1`; khi trả bản sao quá hạn tự động sinh `Fine` (`id=1`, `amount=15000`); thanh toán `POST /api/fines/1/pay` -> `paid=true`; `GET /api/library/dashboard/stats` cập nhật `paidFines=15000`, `totalBooks=2`, `totalCopies=4`, `availableCopies=4`, `totalReaders=2`.


---

## BE-02F: Hoàn thiện tài liệu API và Hướng dẫn tích hợp Frontend — COMPLETED ✅
**Ngày:** 2026-11-30

### Danh sách file được tạo
- `docs/API_DOCUMENTATION.md`
- `docs/FRONTEND_INTEGRATION_GUIDE.md`

### Các nhóm API đã được tài liệu hóa (87 endpoints trên 14 Controllers)
1. **Auth (`AuthController` — `/api/auth`):** 8 endpoints (`register`, `verify-email`, `login`, `refresh-token`, `logout`, `profile`, `forgot-password`, `reset-password`).
2. **Tài khoản & Địa chỉ (`UserController`, `UserAddressController`):** 8 endpoints.
3. **Giỏ hàng (`CartController` — `/api/cart`):** 6 endpoints (module cũ giữ lại cho Frontend).
4. **Catalog (`BookController`, `CategoryController`, `AuthorController`, `PublisherController`):** 25 endpoints (bao gồm `totalCopies`, `availableCopies`).
5. **Bản sao sách (`BookCopyController` — `/api/book-copies`):** 9 endpoints.
6. **Độc giả (`LibraryMemberController` — `/api/readers`, alias `/api/library-members`):** 7 endpoints.
7. **Mượn/Trả & Quá hạn (`LoanController` — `/api/borrowings`, alias `/api/loans`):** 10 endpoints (hỗ trợ trả toàn bộ và trả từng phần).
8. **Tiền phạt (`FineController` — `/api/fines`):** 7 endpoints.
9. **Dashboard (`LibraryDashboardController` — `/api/library/dashboard/stats`):** 1 endpoint.
10. **Quản trị người dùng (`AdminUserController` — `/api/admin/users`, chỉ `ADMIN`):** 6 endpoints.

### Các phần chưa có / lưu ý dành cho Frontend (chuẩn bị BE-04)
- Các module cũ trong `schema.sql` như `orders`, `reviews` không có Controller/API ở Backend hiện tại.
- Frontend hiện tại (`frontend/src/services/api/books.ts`, `categories.ts`, `auth.ts`, `pages/admin/*`) đang dùng path thiếu `/api`, dùng `q`/`pageSize` thay vì `keyword`/`size`, và dùng `mockData.ts` / `qls_user` mock auth.
- `FRONTEND_INTEGRATION_GUIDE.md` đã cung cấp sẵn `apiFetch` với cơ chế tự động refresh token (`credentials: 'include'` + `HttpOnly` cookie `refresh_token`), xử lý 401/403/Validation (400) và TypeScript interfaces khớp 100% với DTO Backend.
- **Task tiếp theo:** **BE-04** — Tích hợp Backend và Frontend.


---

## BE-04A: Rà soát và lập kế hoạch tích hợp Frontend – Backend — COMPLETED ✅
**Ngày:** 2026-11-30

### Tóm tắt kết quả rà soát Frontend
- **Hiện trạng chung:** Toàn bộ các trang Frontend (`LoginPage`, `RegisterPage`, `AuthPage`, `ProfilePage`, `HomePage`, `TrendsPage`, `CollectionDetailPage`, `AdminDashboardPage`, `AdminBooksPage`, `AdminUsersPage`, `AdminOrdersPage`, `AdminProfilePage`, `CartContext`) đang hoạt động bằng `mockData.ts` và `localStorage` (`qls_user`, `qls_users`, `qls_cart`).
- **API đã có khung gọi (chưa chuẩn):** `frontend/src/services/api/http.ts` (dùng `fetch`), `books.ts` (gọi `/books`, tham số `q`, `pageSize`), `categories.ts` (gọi `/categories`) — cả hai đều tự fallback về `mockData.ts` khi lỗi.
- **Các điểm không tương thích chính giữa Frontend và Backend:**
  1. **Base URL & Proxy:** `frontend/.env.example` dùng `VITE_API_BASE_URL=http://localhost:8080/api`, root `.env.example` dùng `VITE_API_URL=http://localhost`, `vite.config.ts` chưa có `server.proxy` cho `/api`.
  2. **Kiểu dữ liệu phân trang & Book:** `types/book.ts` dùng `PageResult { items, page, pageSize, total }`, trong khi Backend trả Spring Data `Page { content, number, size, totalElements, totalPages }`. `Book` thiếu `totalCopies`, `availableCopies`, `authors[]`, `categories[]`, `coverImage`, `publisherName`.
  3. **Tham số truy vấn:** `books.ts` gửi `q` và `pageSize`, trong khi `BookController` nhận `keyword` và `size`.
  4. **Auth & Phân quyền:** `services/auth.ts` và `AdminLayout.tsx` chỉ kiểm tra `'user' | 'admin'` từ `localStorage`, chưa tích hợp JWT + Refresh Token (`HttpOnly` cookie `refresh_token`) và 4 vai trò `USER`, `STAFF`, `LIBRARIAN`, `ADMIN`.
  5. **Màn hình Thư viện còn thiếu trên UI Admin:** Chưa có giao diện cho Quản lý Bản sao sách (`/api/book-copies`), Quản lý Độc giả (`/api/readers`), Quản lý Mượn/Trả & Trả từng phần (`/api/borrowings`), và Tiền phạt (`/api/fines`); `AdminDashboardPage` và `AdminOrdersPage` vẫn là UI bán hàng mẫu.

### Thứ tự tích hợp đề xuất (cho giai đoạn BE-04)
1. **P0 — Hạ tầng HTTP & Auth:** Thống nhất `VITE_API_BASE_URL` + Vite proxy `/api`; nâng cấp `http.ts` (JWT header, `credentials: 'include'`, auto refresh token, xử lý `401/403/400/409`); tích hợp `LoginPage`, `RegisterPage`, `ProfilePage`, `AdminLayout` hỗ trợ 4 roles.
2. **P1 — Danh mục Sách & Bản sao:** Đồng bộ `types/book.ts`, `books.ts`, `categories.ts` với `/api/books`, `/api/categories` (hiển thị `availableCopies/totalCopies`); kết nối `AdminBooksPage` và bổ sung màn hình Quản lý Bản sao (`/api/book-copies`).
3. **P1 — Nghiệp vụ Thư viện cốt lõi:** Xây dựng/tích hợp màn hình Độc giả (`/api/readers`), Mượn/Trả toàn phần & từng phần (`/api/borrowings`), Quá hạn & Tiền phạt (`/api/fines`), và cổng độc giả (`/api/readers/me`, `/api/borrowings/my`, `/api/fines/my`).
4. **P2 — Dashboard & Quản trị tài khoản:** Kết nối `AdminDashboardPage` với `GET /api/library/dashboard/stats`; kết nối `AdminUsersPage` với `/api/admin/users` (chỉ `ADMIN`).
5. **P3 — Module giữ lại / dọn sau:** Tích hợp `CartContext` với `/api/cart/**` (nếu giữ bán hàng) và kiểm thử tích hợp E2E hai bên.


---

## BE-04B: Tích hợp Authentication và Authorization thật — IMPLEMENTED (Pending Live E2E) ⏳
**Ngày:** 2026-11-30

### Mục tiêu
Thay thế hoàn toàn cơ chế đăng nhập giả (`qls_user`, `qls_users` trong `localStorage`) bằng Authentication API thật từ Spring Boot Backend (`JWT` trong memory + `HttpOnly` cookie `refresh_token`), hỗ trợ đầy đủ 4 vai trò `USER`, `STAFF`, `LIBRARIAN`, `ADMIN`.

### Các file được tạo mới
| File | Mô tả |
|------|-------|
| `frontend/.env.local` | Cấu hình `VITE_API_BASE_URL=` để dùng relative path `/api/...` qua Vite proxy |
| `frontend/src/types/auth.ts` | Định nghĩa `UserRole` (`USER`, `STAFF`, `LIBRARIAN`, `ADMIN`), `ProfileResponse`, `AuthResponse`, `isStaffRole()` |
| `frontend/src/stores/authStore.ts` | Zustand store quản lý `user`, `isLoading`, `isInitialized`, `login()`, `register()`, `logout()`, `initAuth()`, `refreshProfile()` |
| `frontend/src/components/layout/ProtectedRoute.tsx` | Component bảo vệ route theo trạng thái đăng nhập và danh sách `roles` cho phép |

### Các file được chỉnh sửa
| File | Thay đổi |
|------|---------|
| `frontend/vite.config.ts` | Thêm `server.proxy` cho `/api` trỏ tới `http://localhost:8081` (cùng origin với Vite để gửi `SameSite=Strict` cookie `refresh_token` và tránh CORS) |
| `frontend/src/services/api/http.ts` | Viết lại `apiFetch` (giữ alias `apiRequest`), lưu `accessToken` trong memory, gửi `credentials: 'include'`, tự động gọi `/api/auth/refresh-token` khi gặp `401` (single-flight deduplication), ném `ApiHttpError` chuẩn hóa lỗi Backend (`message`, `errors`) |
| `frontend/src/services/api/books.ts` | Cập nhật path `/books` -> `/api/books` cho khớp với `VITE_API_BASE_URL=` |
| `frontend/src/services/api/categories.ts` | Cập nhật path `/categories` -> `/api/categories` cho khớp với `VITE_API_BASE_URL=` |
| `frontend/src/pages/LoginPage.tsx` | Gỡ bỏ mock `localStorage` và tài khoản admin cứng, dùng `useAuthStore.login()`, hiển thị lỗi thật từ API |
| `frontend/src/pages/RegisterPage.tsx` | Gỡ bỏ mock `localStorage`, gọi `POST /api/auth/register` qua `useAuthStore.register()`, hỗ trợ hiển thị validation errors |
| `frontend/src/pages/AuthPage.tsx` | Gỡ bỏ mock `localStorage`, dùng `useAuthStore.login()` và `register()` |
| `frontend/src/components/layout/Header.tsx` | Thay `services/auth` bằng `useAuthStore()`, dùng `user.fullName` và `isStaffRole(user.role)` |
| `frontend/src/pages/ProfilePage.tsx` | Dùng `useAuthStore()`, gọi `PUT /api/users/profile` và `PUT /api/users/change-password` |
| `frontend/src/pages/admin/AdminProfilePage.tsx` | Dùng `useAuthStore()` và `PUT /api/users/profile` |
| `frontend/src/pages/admin/AdminLayout.tsx` | Dùng `useAuthStore()`, hỗ trợ 3 vai trò quản trị (`ADMIN`, `STAFF`, `LIBRARIAN`), ẩn menu `Người dùng` (`/admin/users`) nếu không phải `ADMIN` |
| `frontend/src/App.tsx` | Gọi `initAuth()` khi khởi động app, bọc `/profile` và `/admin/*` bằng `ProtectedRoute` |
| `frontend/src/services/auth.ts` | Đánh dấu `@deprecated` (giữ lại tạm thời, không xóa file) |

### Kết quả kiểm tra Build Frontend
```
cd d:\bansach\online-bookstore\frontend && npm.cmd run build
tsc -b && vite build -> ✓ built in 15.04s (0 errors)
```

### Trạng thái kiểm thử thực tế (Live E2E)
- **Chưa chạy live E2E** do `com.docker.service` (Docker Desktop) đang dừng và không thể khởi động từ shell không có quyền Administrator.
- Cần người dùng khởi động Docker Desktop (và container `bookstore-postgres`) rồi chạy Backend (`port 8081`) + Frontend (`npm.cmd run dev`) để xác minh 10 kịch bản kiểm thử thủ công.

