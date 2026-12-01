# Tài Liệu API Backend — Hệ Thống Quản Lý Thư Viện

> Tài liệu này được tổng hợp trực tiếp từ mã nguồn Backend thực tế (`backend/src/main/java/com/example/app/**`), `SecurityConfig.java`, `GlobalExceptionHandler.java` và `application.yml`. Không chứa endpoint suy đoán hoặc chưa triển khai.

---

## 1. Giới thiệu Backend

Backend của Hệ thống Quản lý Thư viện được xây dựng dưới dạng RESTful API, chuyển đổi và mở rộng từ nền tảng Online Bookstore sang đầy đủ nghiệp vụ thư viện:
- Quản lý danh mục đầu sách (`books`, `categories`, `authors`, `publishers`) kèm số lượng bản sao (`totalCopies`, `availableCopies`).
- Quản lý từng bản sao vật lý (`book_copies`) theo mã vạch (`barcode`), tình trạng và vị trí kệ.
- Quản lý hồ sơ / thẻ độc giả (`readers`).
- Quản lý mượn sách, gia hạn, trả toàn bộ hoặc trả từng phần, tự động/chủ động đánh dấu quá hạn (`borrowings`, `borrowing_items`) và tính/thu tiền phạt (`fines`).
- Thống kê Dashboard quản trị thư viện và quản trị tài khoản người dùng (`ADMIN`).
- Giữ lại các module tài khoản, địa chỉ và giỏ hàng (`/api/cart/**`) để tương thích với phần Frontend hiện có.

---

## 2. Công nghệ sử dụng

- **Ngôn ngữ & Runtime:** Java 21 (khuyến nghị chạy với JDK 21+)
- **Framework:** Spring Boot 3.3.8 (Spring Web, Spring Security, Spring Data JPA, Spring Validation, Spring Scheduling, Spring Actuator)
- **Database:** PostgreSQL 16 (`ddl-auto=validate`)
- **Authentication:** JWT (Stateless Bearer Token) + Refresh Token (JSON Body & `HttpOnly` Cookie)
- **Tài liệu OpenAPI:** Springdoc OpenAPI (`/swagger-ui.html`, `/v3/api-docs`)
- **Rate Limit:** Bucket4j (`RateLimitFilter`)

---

## 3. Base URL và Cấu hình môi trường

- **Local Development (chạy trực tiếp trên host):** `http://localhost:8080` (hoặc cấu hình qua `SERVER_PORT`, ví dụ `8081` nếu cổng `8080` bị chiếm).
- **Docker / Nginx Reverse Proxy:** Qua cổng Nginx hoặc `http://localhost` (tùy cấu hình `FRONTEND_URL`).
- **Context Path:** `/`
- **Swagger UI:** `GET /swagger-ui.html`
- **OpenAPI JSON:** `GET /v3/api-docs`
- **Health Check:** `GET /actuator/health` (lưu ý: nếu SMTP server tại `SMTP_HOST:SMTP_PORT` chưa chạy, `MailHealthIndicator` sẽ khiến `/actuator/health` trả `503 DOWN` dù DB hoạt động bình thường).

### Các biến môi trường chính (`application.yml`)
- `SERVER_PORT` (mặc định `8080`)
- `DB_URL` (mặc định `jdbc:postgresql://localhost:5432/quanlysach`)
- `DB_USERNAME`, `DB_PASSWORD`, `JPA_DDL_AUTO` (mặc định `validate`)
- `FRONTEND_URL` (mặc định `http://localhost:5173` — dùng cho CORS `allowedOrigins`)
- `JWT_SECRET`, `JWT_ACCESS_TOKEN_MINUTES` (mặc định `15`), `JWT_REFRESH_TOKEN_DAYS` (mặc định `7`)
- `COOKIE_SECURE` (mặc định `false`)
- `RATE_LIMIT_CAPACITY` (mặc định `200`), `RATE_LIMIT_REFILL_PER_MINUTE` (mặc định `200`)
- `LIBRARY_DEFAULT_BORROW_DAYS` (`14`), `LIBRARY_OVERDUE_FINE_PER_DAY` (`5000`), `LIBRARY_DEFAULT_COMPENSATION_FEE` (`100000`)
- `LIBRARY_OVERDUE_JOB_ENABLED` (`true`), `LIBRARY_OVERDUE_JOB_CRON` (`0 1 0 * * *`), `LIBRARY_OVERDUE_JOB_ZONE` (`Asia/Ho_Chi_Minh`)

---

## 4. Authentication và JWT

- **Cơ chế:** Stateless JWT (`SessionCreationPolicy.STATELESS`).
- **Header bắt buộc cho endpoint cần xác thực:**
  ```http
  Authorization: Bearer <accessToken>
  ```
- **Thời hạn:**
  - Access Token: mặc định `15` phút (`app.jwt.access-token-minutes`).
  - Refresh Token: mặc định `7` ngày (`app.jwt.refresh-token-days`).
- **Cookie & Body cho Refresh Token:**
  - Khi `POST /api/auth/login` hoặc `POST /api/auth/refresh-token` thành công, Backend **vừa** trả về `refreshToken` trong JSON body, **vừa** gắn cookie `refresh_token` (`HttpOnly`, `SameSite=Strict`, `Path=/`, `Secure=${COOKIE_SECURE}`).
  - Khi gọi `POST /api/auth/refresh-token` hoặc `POST /api/auth/logout`, client có thể truyền `{"refreshToken": "..."}` trong body **hoặc** gửi cookie `refresh_token` (`withCredentials: true` / `credentials: 'include'`).

---

## 5. Đăng ký, Đăng nhập, Refresh Token, Đăng xuất (`AuthController` — `/api/auth`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Đăng ký tài khoản mới (`USER`) |
| `POST` | `/api/auth/verify-email` | Public | Xác thực email bằng token |
| `POST` | `/api/auth/login` | Public | Đăng nhập, trả JWT + gắn cookie `refresh_token` |
| `POST` | `/api/auth/refresh-token` | Public | Cấp lại cặp Access/Refresh Token |
| `POST` | `/api/auth/logout` | Authenticated | Thu hồi Refresh Token & xóa cookie |
| `GET` | `/api/auth/profile` | Authenticated | Lấy thông tin tài khoản hiện tại |
| `POST` | `/api/auth/forgot-password` | Public | Gửi yêu cầu đặt lại mật khẩu |
| `POST` | `/api/auth/reset-password` | Public | Đặt lại mật khẩu bằng token |

### Ví dụ chi tiết

#### `POST /api/auth/register`
- **Request Body:**
```json
{
  "email": "docgia@example.com",
  "fullName": "Nguyễn Văn A",
  "password": "Password123!"
}
```
- **Response (`200 OK`):** Empty body.

#### `POST /api/auth/login`
- **Request Body:**
```json
{
  "email": "docgia@example.com",
  "password": "Password123!"
}
```
- **Response (`200 OK`):**
```json
{
  "accessToken": "<jwt-access-token>",
  "refreshToken": "<refresh-token>",
  "tokenType": "Bearer"
}
```

#### `POST /api/auth/refresh-token`
- **Request Body (tùy chọn nếu đã gửi cookie `refresh_token`):**
```json
{
  "refreshToken": "<refresh-token>"
}
```
- **Response (`200 OK`):** Giống `POST /api/auth/login`.

#### `POST /api/auth/logout`
- **Request Body (tùy chọn nếu đã gửi cookie `refresh_token`):**
```json
{
  "refreshToken": "<refresh-token>"
}
```
- **Response (`200 OK`):** Empty body + xóa cookie `refresh_token`.

#### `GET /api/auth/profile`
- **Response (`200 OK`):**
```json
{
  "id": 10,
  "email": "docgia@example.com",
  "fullName": "Nguyễn Văn A",
  "role": "USER",
  "emailVerified": true,
  "phone": "0901234567",
  "avatarUrl": null,
  "gender": "male",
  "birthDate": "2000-01-15"
}
```

#### `POST /api/auth/verify-email` | `POST /api/auth/forgot-password` | `POST /api/auth/reset-password`
- `verify-email`: `{"token": "..."}` -> `200 OK`
- `forgot-password`: `{"email": "docgia@example.com"}` -> `200 OK`
- `reset-password`: `{"token": "...", "newPassword": "NewPassword123!"}` -> `200 OK`

---

## 6. Quản lý tài khoản, Địa chỉ & Giỏ hàng

### 6.1. Hồ sơ & Mật khẩu (`UserController` — `/api/users`)
| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `PUT` | `/api/users/profile` | Authenticated | Cập nhật hồ sơ cá nhân |
| `PUT` | `/api/users/change-password` | Authenticated | Đổi mật khẩu |

- **`PUT /api/users/profile` Request:**
```json
{
  "fullName": "Nguyễn Văn A",
  "phone": "0901234567",
  "gender": "male",
  "birthDate": "2000-01-15",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```
- **Response (`200 OK`):** Trả về `ProfileResponse` (như `GET /api/auth/profile`).
- **`PUT /api/users/change-password` Request:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!"
}
```
- **Response (`204 No Content`).**

### 6.2. Địa chỉ người dùng (`UserAddressController` — `/api/user/addresses`)
Tất cả endpoint yêu cầu `Authenticated` (chỉ thao tác trên địa chỉ của chính user đang đăng nhập):
- `GET /api/user/addresses` -> `200 OK` (`List<AddressResponse>`)
- `GET /api/user/addresses/{id}` -> `200 OK` (`AddressResponse`)
- `POST /api/user/addresses` -> `201 Created` (`AddressResponse`)
- `PUT /api/user/addresses/{id}` -> `200 OK` (`AddressResponse`)
- `PUT /api/user/addresses/{id}/default` -> `200 OK` (`AddressResponse`)
- `DELETE /api/user/addresses/{id}` -> `204 No Content`

### 6.3. Giỏ hàng (`CartController` — `/api/cart`, module cũ được giữ lại)
Hỗ trợ cả guest (qua header `X-Session-Id` hoặc query/body `sessionId`) và user đã đăng nhập:
- `GET /api/cart` (Public) -> `200 OK` (`CartResponse`)
- `POST /api/cart/items` (Public) -> `200 OK` (`AddToCartRequest`: `bookId`, `quantity`, `sessionId?`)
- `PUT /api/cart/items/{id}` (Public) -> `200 OK` (`UpdateCartItemRequest`: `quantity`, `sessionId?`)
- `DELETE /api/cart/items/{id}` (Public) -> `200 OK` (`CartResponse`)
- `DELETE /api/cart` (Public) -> `204 No Content`
- `POST /api/cart/merge` (Authenticated) -> `200 OK` (`MergeCartRequest`: `{"sessionId": "..."}`)

---

## 7. Quản lý sách (`BookController` — `/api/books`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/books` | Public | Danh sách sách phân trang, lọc, sắp xếp |
| `GET` | `/api/books/{id}` | Public | Chi tiết sách theo ID |
| `GET` | `/api/books/slug/{slug}` | Public | Chi tiết sách theo slug |
| `POST` | `/api/books` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo đầu sách mới |
| `PUT` | `/api/books/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật đầu sách |
| `DELETE` | `/api/books/{id}` | `ADMIN` | Xóa đầu sách |

### Query parameters của `GET /api/books`
`keyword`, `categoryId`, `authorId`, `publisherId`, `minPrice`, `maxPrice`, `status` (mặc định `"published"`), `isFeatured`, `isBestseller`, `isNew`, `page` (mặc định `0`), `size` (mặc định `12`, tối đa `100`), `sort` (`newest` | `oldest` | `price_asc` | `price_desc` | `bestseller` | `rating` | `views`).

### Ví dụ `GET /api/books` Response (`200 OK`)
```json
{
  "content": [
    {
      "id": 1,
      "title": "Lập trình PostgreSQL",
      "slug": "lap-trinh-postgresql",
      "subtitle": null,
      "shortDescription": "Tài liệu chuyên sâu PostgreSQL",
      "price": 150000,
      "salePrice": null,
      "discountPercent": 0,
      "stock": 2,
      "totalCopies": 2,
      "availableCopies": 1,
      "coverImage": "https://example.com/cover.jpg",
      "ratingAvg": 0.0,
      "ratingCount": 0,
      "soldCount": 0,
      "viewCount": 12,
      "isFeatured": false,
      "isNew": true,
      "isBestseller": false,
      "status": "published",
      "publisherId": 2,
      "publisherName": "NXB Giáo Dục",
      "authors": [{ "id": 2, "fullName": "Nguyễn Văn A", "slug": "nguyen-van-a", "photoUrl": null }],
      "categories": [{ "id": 3, "name": "Công nghệ thông tin", "slug": "cong-nghe-thong-tin" }],
      "createdAt": "2026-11-30T08:09:05.440932Z"
    }
  ],
  "pageable": { "pageNumber": 0, "pageSize": 12 },
  "totalElements": 1,
  "totalPages": 1,
  "first": true,
  "last": true,
  "empty": false
}
```

### Ví dụ `POST /api/books`
- **Request Body:**
```json
{
  "title": "Lập trình PostgreSQL",
  "slug": "lap-trinh-postgresql",
  "isbn": "978604000001",
  "price": 150000,
  "stock": 5,
  "status": "published",
  "publisherId": 2,
  "images": ["https://example.com/1.jpg"],
  "authorIds": [2],
  "categoryIds": [3]
}
```
- **Response (`201 Created`):** Trả về `BookDetailResponse` (bao gồm `totalCopies`, `availableCopies`, `publisher`, `images`, `authors`, `categories`, `createdAt`, `updatedAt`).

---

## 8. Quản lý Danh mục, Tác giả, Nhà xuất bản

### 8.1. Danh mục (`CategoryController` — `/api/categories`)
| Method | Endpoint | Quyền | Ghi chú |
|---|---|---|---|
| `GET` | `/api/categories` | Public | Query `activeOnly` (mặc định `true`) -> `List<CategoryResponse>` |
| `GET` | `/api/categories/tree` | Public | Cây danh mục -> `List<CategoryTreeResponse>` |
| `GET` | `/api/categories/{id}` | Public | Chi tiết danh mục |
| `GET` | `/api/categories/{id}/children` | Public | Danh mục con trực tiếp |
| `POST` | `/api/categories` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo danh mục (`201 Created`) |
| `PUT` | `/api/categories/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật danh mục |
| `DELETE` | `/api/categories/{id}` | `ADMIN` | Xóa danh mục (`204 No Content`) |

### 8.2. Tác giả (`AuthorController` — `/api/authors`)
| Method | Endpoint | Quyền | Ghi chú |
|---|---|---|---|
| `GET` | `/api/authors` | Public | Query `search`, `activeOnly` (mặc định `true`), `page`, `size` (mặc định `20`) |
| `GET` | `/api/authors/{id}` | Public | Chi tiết tác giả |
| `GET` | `/api/authors/slug/{slug}` | Public | Chi tiết theo slug |
| `POST` | `/api/authors` | `ADMIN`, `STAFF`, `LIBRARIAN` | Request cần `fullName` (`@NotBlank`) -> `201 Created` |
| `PUT` | `/api/authors/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật tác giả |
| `DELETE` | `/api/authors/{id}` | `ADMIN` | Xóa tác giả (`204 No Content`) |

### 8.3. Nhà xuất bản (`PublisherController` — `/api/publishers`)
| Method | Endpoint | Quyền | Ghi chú |
|---|---|---|---|
| `GET` | `/api/publishers` | Public | Query `search`, `activeOnly` (mặc định `true`), `page`, `size` (mặc định `20`) |
| `GET` | `/api/publishers/{id}` | Public | Chi tiết NXB |
| `GET` | `/api/publishers/slug/{slug}` | Public | Chi tiết theo slug |
| `POST` | `/api/publishers` | `ADMIN`, `STAFF`, `LIBRARIAN` | Request cần `name` (`@NotBlank`) -> `201 Created` |
| `PUT` | `/api/publishers/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật NXB |
| `DELETE` | `/api/publishers/{id}` | `ADMIN` | Xóa NXB (`204 No Content`) |

---

## 9. Quản lý Bản sao sách (`BookCopyController` — `/api/book-copies`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/book-copies/book/{bookId}/available` | Public | Danh sách bản sao có thể mượn (`List<BookCopySummary>`) |
| `GET` | `/api/book-copies` | `ADMIN`, `STAFF`, `LIBRARIAN` | Lọc theo `bookId`, `status`, `keyword`, phân trang (`size=20`) |
| `GET` | `/api/book-copies/book/{bookId}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Bản sao theo đầu sách (phân trang) |
| `GET` | `/api/book-copies/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Chi tiết bản sao |
| `GET` | `/api/book-copies/barcode/{barcode}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tra cứu bản sao theo mã vạch |
| `POST` | `/api/book-copies` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo 1 bản sao (`201 Created`) |
| `POST` | `/api/book-copies/batch` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo hàng loạt bản sao (`201 Created`) |
| `PUT` | `/api/book-copies/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật bản sao |
| `DELETE` | `/api/book-copies/{id}` | `ADMIN` | Xóa bản sao (`200 OK` với message) |

- **Giá trị hợp lệ:**
  - `condition`: `new`, `good`, `fair`, `poor`, `damaged`, `lost`
  - `status`: `AVAILABLE`, `BORROWED`, `LOST`, `DAMAGED`, `MAINTENANCE`

### Ví dụ `POST /api/book-copies/batch`
- **Request Body:**
```json
{
  "bookId": 1,
  "barcodes": ["BC-001", "BC-002"],
  "condition": "new",
  "shelfLocation": "A1-01",
  "acquiredDate": "2026-11-30"
}
```
- **Response (`201 Created`):**
```json
[
  {
    "id": 1,
    "bookId": 1,
    "bookTitle": "Lập trình PostgreSQL",
    "barcode": "BC-001",
    "condition": "new",
    "status": "AVAILABLE",
    "shelfLocation": "A1-01",
    "isAvailable": true,
    "acquiredDate": "2026-11-30",
    "notes": null,
    "createdAt": "2026-11-30T08:09:05Z",
    "updatedAt": "2026-11-30T08:09:05Z"
  }
]
```

---

## 10. Quản lý Độc giả (`LibraryMemberController` — `/api/readers`, alias `/api/library-members`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/readers` | `ADMIN`, `STAFF`, `LIBRARIAN` | Danh sách độc giả (`keyword`, phân trang) |
| `GET` | `/api/readers/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Chi tiết độc giả |
| `GET` | `/api/readers/card/{cardNumber}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tra cứu theo mã thẻ |
| `GET` | `/api/readers/me` | Authenticated | Độc giả xem thẻ của chính mình |
| `POST` | `/api/readers` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cấp thẻ thư viện cho user (`201 Created`) |
| `PUT` | `/api/readers/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Cập nhật hạn thẻ, giới hạn mượn, khóa/mở thẻ |
| `DELETE` | `/api/readers/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Xóa hồ sơ độc giả (chỉ khi chưa có lịch sử mượn) |

### Ví dụ `POST /api/readers`
- **Request Body:**
```json
{
  "userId": 10,
  "cardNumber": "LIB-2026-001",
  "cardExpiryDate": "2027-11-30",
  "maxBorrowLimit": 5,
  "notes": "Thẻ sinh viên"
}
```
- **Response (`201 Created`):**
```json
{
  "id": 1,
  "userId": 10,
  "userEmail": "docgia@example.com",
  "userFullName": "Nguyễn Văn A",
  "userPhone": "0901234567",
  "cardNumber": "LIB-2026-001",
  "cardExpiryDate": "2027-11-30",
  "maxBorrowLimit": 5,
  "totalBorrowed": 0,
  "isActive": true,
  "notes": "Thẻ sinh viên",
  "createdAt": "2026-11-30T08:09:05Z",
  "updatedAt": "2026-11-30T08:09:05Z"
}
```

---

## 11. Quản lý Phiếu mượn (`LoanController` — `/api/borrowings`, alias `/api/loans`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/borrowings` | `ADMIN`, `STAFF`, `LIBRARIAN` | Danh sách phiếu mượn (`status`, `memberId`, phân trang) |
| `GET` | `/api/borrowings/my` | Authenticated | Lịch sử mượn của bản thân |
| `GET` | `/api/borrowings/reader/{readerId}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Lịch sử mượn theo độc giả |
| `GET` | `/api/borrowings/overdue` | `ADMIN`, `STAFF`, `LIBRARIAN` | Danh sách phiếu quá hạn + ước tính phạt |
| `GET` | `/api/borrowings/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Chi tiết phiếu mượn |
| `GET` | `/api/borrowings/code/{loanCode}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tra cứu theo mã phiếu |
| `POST` | `/api/borrowings` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo phiếu mượn mới (`201 Created`) |
| `POST` | `/api/borrowings/{id}/return` | `ADMIN`, `STAFF`, `LIBRARIAN` | Trả sách (toàn bộ hoặc từng phần) |
| `PUT` | `/api/borrowings/{id}/extend` | `ADMIN`, `STAFF`, `LIBRARIAN` | Gia hạn phiếu mượn |
| `POST` | `/api/borrowings/mark-overdue` | `ADMIN`, `STAFF`, `LIBRARIAN` | Quét và đánh dấu phiếu quá hạn |

### Ví dụ `POST /api/borrowings`
- **Request Body (`dueDate` tùy chọn, mặc định +14 ngày):**
```json
{
  "memberId": 1,
  "bookCopyIds": [1, 2],
  "dueDate": "2026-12-14",
  "notes": "Mượn học tập"
}
```
- **Response (`201 Created`):**
```json
{
  "id": 1,
  "loanCode": "LN-20261130-8C179D",
  "memberId": 1,
  "cardNumber": "LIB-2026-001",
  "memberName": "Nguyễn Văn A",
  "librarianId": 11,
  "librarianName": "Thủ Thư",
  "borrowDate": "2026-11-30",
  "dueDate": "2026-12-14",
  "returnDate": null,
  "status": "active",
  "notes": "Mượn học tập",
  "items": [
    {
      "id": 1,
      "bookCopyId": 1,
      "barcode": "BC-001",
      "bookId": 1,
      "bookTitle": "Lập trình PostgreSQL",
      "returnedAt": null,
      "conditionOnReturn": null,
      "notes": null
    }
  ],
  "createdAt": "2026-11-30T08:09:05Z",
  "updatedAt": "2026-11-30T08:09:05Z"
}
```

---

## 12. Trả sách từng phần và toàn bộ (`POST /api/borrowings/{id}/return`)

- **Trả toàn bộ nhanh:** Có thể gửi body rỗng hoặc `items` chứa tất cả `loanItemId` chưa trả.
- **Trả từng phần (Partial Return):** Truyền danh sách `items` chỉ gồm các `loanItemId` muốn trả trong lần này. Khi chưa trả hết toàn bộ bản sao, `status` của phiếu giữ nguyên là `active` (hoặc `overdue` nếu đã quá hạn). Khi tất cả `items` đã trả, `status` chuyển thành `COMPLETED` và `returnDate` được gán ngày hiện tại.
- **Tình trạng trả (`conditionOnReturn`):** `good` | `fair` | `poor` | `damaged` | `lost`. Nếu quá hạn hoặc `damaged`/`lost`, hệ thống tự động tạo bản ghi phạt trong `fines` (có thể truyền thêm `compensationAmount` nếu hư hỏng/mất).

### Ví dụ Request Body (Trả từng phần 1 cuốn)
```json
{
  "items": [
    {
      "loanItemId": 1,
      "conditionOnReturn": "good",
      "notes": "Sách nguyên vẹn"
    }
  ]
}
```
- **Response (`200 OK`):** Trả về `LoanResponse` với `items[0].returnedAt` đã được điền thời điểm trả.

---

## 13. Quản lý Quá hạn và Tiền phạt (`FineController` — `/api/fines`)

- **Job tự động:** `OverdueLoanScheduler` chạy tự động lúc `00:01` mỗi ngày theo múi giờ `Asia/Ho_Chi_Minh` (`cron = 0 1 0 * * *`), gọi lại `LoanService.markOverdueLoans()`.
- **Chạy thủ công:** `POST /api/borrowings/mark-overdue` -> `200 OK`: `{"message": "Đã cập nhật trạng thái quá hạn", "updatedCount": 1}`.

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/fines` | `ADMIN`, `STAFF`, `LIBRARIAN` | Danh sách tiền phạt (`memberId`, `paid`, phân trang) |
| `GET` | `/api/fines/my` | Authenticated | Khoản phạt của chính mình |
| `GET` | `/api/fines/my/unpaid-total` | Authenticated | Tổng tiền phạt chưa đóng (`{"unpaidTotal": ...}`) |
| `GET` | `/api/fines/reader/{readerId}/unpaid-total` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tổng tiền phạt chưa đóng của 1 độc giả |
| `GET` | `/api/fines/{id}` | `ADMIN`, `STAFF`, `LIBRARIAN` | Chi tiết khoản phạt |
| `POST` | `/api/fines` | `ADMIN`, `STAFF`, `LIBRARIAN` | Tạo khoản phạt thủ công (`201 Created`) |
| `POST` | `/api/fines/{id}/pay` | `ADMIN`, `STAFF`, `LIBRARIAN` | Xác nhận thu tiền phạt |

### Ví dụ `POST /api/fines/{id}/pay`
- **Request Body (tùy chọn):**
```json
{
  "notes": "Thu tiền mặt tại quầy"
}
```
- **Response (`200 OK`):**
```json
{
  "id": 1,
  "loanItemId": 2,
  "loanCode": "LN-20261130-8C179D",
  "bookTitle": "Lập trình PostgreSQL",
  "barcode": "BC-002",
  "memberId": 1,
  "cardNumber": "LIB-2026-001",
  "memberName": "Nguyễn Văn A",
  "reason": "overdue",
  "amount": 15000,
  "daysOverdue": 3,
  "paid": true,
  "paidAt": "2026-11-30T08:24:46Z",
  "paidById": 11,
  "paidByName": "Thủ Thư",
  "notes": "Thu tiền mặt tại quầy",
  "createdAt": "2026-11-30T08:24:46Z",
  "updatedAt": "2026-11-30T08:24:46Z"
}
```

---

## 14. Dashboard Thống kê (`LibraryDashboardController` — `/api/library/dashboard`)

| Method | Endpoint | Quyền | Chức năng |
|---|---|---|---|
| `GET` | `/api/library/dashboard/stats` | `ADMIN`, `STAFF`, `LIBRARIAN` | Thống kê tổng quan thư viện |

- **Response (`200 OK`):**
```json
{
  "totalBooks": 2,
  "totalCopies": 4,
  "availableCopies": 4,
  "borrowedCopies": 0,
  "overdueBorrowings": 0,
  "unpaidFines": 0,
  "paidFines": 15000,
  "totalReaders": 2,
  "activeBorrowings": 0
}
```

---

## 15. Quản trị Người dùng (`AdminUserController` — `/api/admin/users`)

Tất cả endpoint đều yêu cầu vai trò `ADMIN` (chặn ở cả `SecurityConfig` và `@PreAuthorize("hasRole('ADMIN')")`). Không bao giờ trả về `passwordHash`.

| Method | Endpoint | Chức năng |
|---|---|---|
| `GET` | `/api/admin/users` | Danh sách user (`email`, `role`, `active`, `page=0`, `size=20`) |
| `GET` | `/api/admin/users/{id}` | Chi tiết user |
| `POST` | `/api/admin/users` | Tạo tài khoản nhân viên (`STAFF` hoặc `LIBRARIAN`, `201 Created`) |
| `PATCH` | `/api/admin/users/{id}/role` | Đổi vai trò user |
| `PATCH` | `/api/admin/users/{id}/active` | Khóa / mở khóa tài khoản |
| `PATCH` | `/api/admin/users/{id}/reset-password` | Đặt lại mật khẩu (`204 No Content`) |

### Ví dụ `POST /api/admin/users`
- **Request Body (`role` chỉ nhận `STAFF` hoặc `LIBRARIAN`):**
```json
{
  "email": "thuthu@library.local",
  "fullName": "Nguyễn Thị Thủ Thư",
  "password": "StrongPassword123!",
  "role": "LIBRARIAN",
  "phone": "0909998887"
}
```
- **Response (`201 Created`):**
```json
{
  "id": 11,
  "email": "thuthu@library.local",
  "fullName": "Nguyễn Thị Thủ Thư",
  "role": "LIBRARIAN",
  "active": true,
  "emailVerified": true,
  "phone": "0909998887",
  "gender": null,
  "birthDate": null,
  "avatarUrl": null,
  "lastLogin": null,
  "createdAt": "2026-11-30T08:09:05Z",
  "updatedAt": "2026-11-30T08:09:05Z"
}
```

---

## 16. Phân quyền

Hệ thống có 4 vai trò: `USER`, `STAFF`, `LIBRARIAN`, `ADMIN`.
- **Public (`permitAll`):** `OPTIONS /**`, `/swagger-ui/**`, `/v3/api-docs/**`, `/actuator/health`, `POST /api/auth/{register,login,verify-email,refresh-token,forgot-password,reset-password}`, `GET /api/books/**`, `GET /api/categories/**`, `GET /api/authors/**`, `GET /api/publishers/**`, `GET /api/book-copies/book/*/available`, `/api/cart/**` (trừ `/api/cart/merge`).
- **Authenticated (mọi vai trò đã đăng nhập):** `/api/auth/logout`, `/api/auth/profile`, `/api/users/**`, `/api/user/addresses/**`, `/api/cart/merge`, `/api/readers/me`, `/api/borrowings/my`, `/api/fines/my`, `/api/fines/my/unpaid-total`.
- **`ADMIN`, `STAFF`, `LIBRARIAN`:** Thêm/sửa Catalog (`POST`/`PUT` books, categories, authors, publishers), toàn bộ quản lý `book-copies` (trừ `DELETE`), `readers`, `borrowings`, `fines`, và `GET /api/library/dashboard/stats`.
- **Chỉ `ADMIN`:** Toàn bộ `/api/admin/**` và các thao tác xóa (`DELETE`) đối với `books`, `categories`, `authors`, `publishers`, `book-copies`.

---

## 17. Phân trang và Tìm kiếm

- Các API danh sách sử dụng Spring Data `Page<T>` với các query params chuẩn:
  - `page` (bắt đầu từ `0`)
  - `size` (tối đa `100` ở `BookController` và `AdminUserController`)
  - `sort` (ví dụ `createdAt,desc`, riêng `BookController` dùng từ khóa `newest`, `oldest`, `price_asc`, `price_desc`, `bestseller`, `rating`, `views`).
- Cấu trúc `Page<T>` trả về: `content`, `pageable`, `totalElements`, `totalPages`, `size`, `number`, `first`, `last`, `empty`.

---

## 18. Cấu trúc lỗi API

Mọi lỗi từ `GlobalExceptionHandler` và `SecurityConfig` (`authenticationEntryPoint` / `accessDeniedHandler`) đều trả về JSON thống nhất:

### Lỗi nghiệp vụ / 401 / 403 / 404 / 409 / 500
```json
{
  "timestamp": "2026-11-30T08:24:45.854528700Z",
  "status": 409,
  "error": "Conflict",
  "message": "Bản sao 'BC-002' hiện không sẵn sàng để mượn"
}
```
- **Chưa đăng nhập / JWT hết hạn hoặc không hợp lệ:** `401 Unauthorized`
- **Không đủ quyền:** `403 Forbidden`

### Lỗi Validation (`400 Bad Request`)
```json
{
  "timestamp": "2026-11-30T08:05:13.056114Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": {
    "fullName": "Họ tên tác giả không được để trống"
  }
}
```

---

## 19. Các lưu ý khi tích hợp

1. **CORS:** Backend chỉ cho phép origin khớp `app.frontend-url` (`FRONTEND_URL`, mặc định `http://localhost:5173`) với `allowCredentials=true` và các method `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
2. **Đường dẫn API:** Tất cả API nghiệp vụ đều có tiền tố `/api/...` (ví dụ `/api/books`, `/api/categories`, `/api/borrowings`).
3. **Tên tham số tìm kiếm:** `BookController` dùng `keyword` (không phải `q`) và `size` (không phải `pageSize`).
4. **Alias URL:** `/api/readers` và `/api/library-members` là tương đương; `/api/borrowings` và `/api/loans` là tương đương. Khuyến nghị Frontend thống nhất dùng `/api/readers` và `/api/borrowings`.
5. **Rate Limit:** Giới hạn mặc định `200` requests/phút (`RATE_LIMIT_CAPACITY=200`).
