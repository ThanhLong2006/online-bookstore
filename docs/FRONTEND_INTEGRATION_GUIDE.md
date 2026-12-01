# Hướng Dẫn Tích Hợp Frontend (React + TypeScript)

Tài liệu này hướng dẫn tích hợp ứng dụng React + TypeScript (`frontend/`) với Backend Spring Boot (`backend/`), dựa trên mã nguồn thực tế của cả hai phía.

---

## 1. Phân biệt dữ liệu thật (API) và Mock Data hiện tại trên Frontend

Qua rà soát mã nguồn `frontend/src/`:
- **Đã có khung gọi API (nhưng đang fallback về `mockData.ts` và lệch path/param):**
  - `frontend/src/services/api/http.ts`: Dùng `fetch` với biến môi trường `VITE_API_BASE_URL`.
  - `frontend/src/services/api/books.ts`: Đang gọi `/books` (thiếu tiền tố `/api`), dùng `q` thay vì `keyword`, `pageSize` thay vì `size`, và fallback sang `mockGetBooks` / `mockGetBook` khi lỗi.
  - `frontend/src/services/api/categories.ts`: Đang gọi `/categories` (thiếu tiền tố `/api`) và fallback sang `mockGetCategories`.
- **Đang là Mock / Chưa kết nối Backend:**
  - `frontend/src/services/auth.ts`: Đang lưu `qls_user` giả lập trong `localStorage`, suy luận role bằng email (`'user' | 'admin'`), chưa gọi `/api/auth/login`, `/api/auth/refresh-token`, `/api/auth/profile`.
  - `frontend/src/pages/admin/*` (`AdminDashboardPage.tsx`, `AdminBooksPage.tsx`, `AdminUsersPage.tsx`, `AdminOrdersPage.tsx`): Đang dùng dữ liệu tĩnh/mock, chưa gọi các API `/api/library/dashboard/stats`, `/api/admin/users`, `/api/book-copies`, `/api/readers`, `/api/borrowings`, `/api/fines`.

> **Lưu ý khi chuyển sang BE-04:** Cần tắt hoặc gỡ fallback `mockData.ts` ở các màn hình đã tích hợp API thật để tránh che giấu lỗi kết nối/phân quyền.

---

## 2. Cấu hình API Base URL

Frontend hiện đọc `VITE_API_BASE_URL` trong `http.ts` (trong khi `.env.example` ở thư mục gốc có `VITE_API_URL`). Hãy thống nhất cấu hình trong `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:8080
```

Nếu chạy Backend trên cổng khác (ví dụ `8081` khi `8080` bị `httpd` chiếm), cập nhật tương ứng:
```env
VITE_API_BASE_URL=http://localhost:8081
```
Và đảm bảo `FRONTEND_URL` ở Backend khớp với origin của Vite (mặc định `http://localhost:5173`) để CORS hoạt động.

---

## 3. HTTP Client (Fetch) kèm JWT, Refresh Token & Xử lý lỗi 401/403/Validation

### Cơ chế Refresh Token thực tế của Backend
- `POST /api/auth/login` trả về `{ accessToken, refreshToken, tokenType }` **và** đặt cookie `HttpOnly` tên `refresh_token` (`SameSite=Strict`).
- `POST /api/auth/refresh-token` chấp nhận `refreshToken` từ JSON body **hoặc** từ cookie `refresh_token` (nếu gửi `credentials: 'include'`).
- `POST /api/auth/logout` thu hồi token và xóa cookie `refresh_token`.

### Ví dụ `apiClient.ts` (TypeScript, dùng `fetch` tương thích sẵn với `http.ts`)

```ts
export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  errors?: Record<string, string>; // Có mặt khi HTTP 400 Validation failed
}

export class ApiHttpError extends Error {
  status: number;
  payload?: ApiErrorPayload;

  constructor(status: number, message: string, payload?: ApiErrorPayload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

let accessTokenMemory: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

async function tryRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          credentials: 'include', // Gửi kèm HttpOnly cookie refresh_token
        });
        if (!res.ok) {
          setAccessToken(null);
          return null;
        }
        const data = (await res.json()) as { accessToken: string };
        setAccessToken(data.accessToken);
        return data.accessToken;
      } catch {
        setAccessToken(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    query?: Record<string, string | number | boolean | undefined | null>;
    body?: unknown;
    skipAuthRefresh?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const buildHeaders = (token: string | null): Record<string, string> => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    return headers;
  };

  let res = await fetch(url.toString(), {
    method: options.method ?? 'GET',
    headers: buildHeaders(accessTokenMemory),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: 'include',
    signal: options.signal,
  });

  // Tự động refresh khi gặp 401 (trừ các route auth công khai)
  if (res.status === 401 && !options.skipAuthRefresh) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      res = await fetch(url.toString(), {
        method: options.method ?? 'GET',
        headers: buildHeaders(newToken),
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        credentials: 'include',
        signal: options.signal,
      });
    }
  }

  const text = await res.text();
  const payload = text ? (JSON.parse(text) as unknown) : undefined;

  if (!res.ok) {
    const errPayload = (payload && typeof payload === 'object' ? payload : undefined) as
      | ApiErrorPayload
      | undefined;

    if (res.status === 401) {
      // Hết phiên đăng nhập -> điều hướng về trang login
      setAccessToken(null);
    } else if (res.status === 403) {
      // Không đủ quyền (ví dụ USER truy cập trang ADMIN/LIBRARIAN)
      console.warn('Forbidden:', errPayload?.message);
    }

    throw new ApiHttpError(
      res.status,
      errPayload?.message ?? res.statusText ?? 'Request failed',
      errPayload,
    );
  }

  return payload as T;
}
```

### Xử lý lỗi Validation (HTTP 400) trên Form React
Khi `err instanceof ApiHttpError && err.status === 400 && err.payload?.errors`, map trực tiếp `err.payload.errors` (`Record<string, string>`) vào state lỗi của từng field (ví dụ `errors.fullName`, `errors.cardNumber`).

---

## 4. Các TypeScript Interfaces & Services theo từng nghiệp vụ

### 4.1. Types dùng chung (Phân trang Spring Data `Page<T>`)

```ts
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number; // trang hiện tại (0-based)
  first: boolean;
  last: boolean;
  empty: boolean;
}
```

### 4.2. Authentication (`src/services/api/authApi.ts`)

```ts
export type UserRole = 'USER' | 'STAFF' | 'LIBRARIAN' | 'ADMIN';

export interface ProfileResponse {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  emailVerified: boolean;
  phone: string | null;
  avatarUrl: string | null;
  gender: string | null;
  birthDate: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
}

export async function login(email: string, password: string): Promise<ProfileResponse> {
  const auth = await apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuthRefresh: true,
  });
  setAccessToken(auth.accessToken);
  return apiFetch<ProfileResponse>('/api/auth/profile');
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>('/api/auth/logout', { method: 'POST', skipAuthRefresh: true });
  } finally {
    setAccessToken(null);
  }
}
```

### 4.3. Sách & Tìm kiếm/Phân trang (`src/services/api/booksApi.ts`)

```ts
export interface BookSummary {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  discountPercent: number;
  stock: number;
  totalCopies: number;
  availableCopies: number;
  coverImage: string | null;
  status: string;
  publisherId: number | null;
  publisherName: string | null;
  authors: { id: number; fullName: string; slug: string; photoUrl: string | null }[];
  categories: { id: number; name: string; slug: string }[];
  createdAt: string;
}

export function fetchBooks(params: {
  keyword?: string;
  categoryId?: number;
  authorId?: number;
  publisherId?: number;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  size?: number;
  sort?: 'newest' | 'oldest' | 'price_asc' | 'price_desc' | 'bestseller' | 'rating' | 'views';
}) {
  return apiFetch<PageResponse<BookSummary>>('/api/books', { query: params });
}
```

### 4.4. Quản lý Bản sao sách (`/api/book-copies`)

```ts
export type CopyStatus = 'AVAILABLE' | 'BORROWED' | 'LOST' | 'DAMAGED' | 'MAINTENANCE';
export type CopyCondition = 'new' | 'good' | 'fair' | 'poor' | 'damaged' | 'lost';

export interface BookCopyResponse {
  id: number;
  bookId: number;
  bookTitle: string;
  barcode: string;
  condition: CopyCondition;
  status: CopyStatus;
  shelfLocation: string | null;
  isAvailable: boolean;
  acquiredDate: string | null;
  notes: string | null;
}

export function fetchBookCopies(params: {
  bookId?: number;
  status?: CopyStatus;
  keyword?: string;
  page?: number;
  size?: number;
}) {
  return apiFetch<PageResponse<BookCopyResponse>>('/api/book-copies', { query: params });
}

export function createBookCopiesBatch(payload: {
  bookId: number;
  barcodes: string[];
  condition?: CopyCondition;
  shelfLocation?: string;
}) {
  return apiFetch<BookCopyResponse[]>('/api/book-copies/batch', {
    method: 'POST',
    body: payload,
  });
}
```

### 4.5. Quản lý Độc giả (`/api/readers`)

```ts
export interface ReaderSummary {
  id: number;
  cardNumber: string;
  userFullName: string;
  userEmail: string;
  isActive: boolean;
  cardExpiryDate: string;
}

export function fetchReaders(keyword?: string, page = 0, size = 20) {
  return apiFetch<PageResponse<ReaderSummary>>('/api/readers', {
    query: { keyword, page, size },
  });
}

export function createReader(payload: {
  userId: number;
  cardNumber: string;
  cardExpiryDate: string; // YYYY-MM-DD (phải ở tương lai)
  maxBorrowLimit?: number;
  notes?: string;
}) {
  return apiFetch('/api/readers', { method: 'POST', body: payload });
}
```

### 4.6. Mượn sách & Trả sách từng phần / toàn bộ (`/api/borrowings`)

```ts
export interface LoanItem {
  id: number;
  bookCopyId: number;
  barcode: string;
  bookId: number;
  bookTitle: string;
  returnedAt: string | null;
  conditionOnReturn: string | null;
  notes: string | null;
}

export interface LoanResponse {
  id: number;
  loanCode: string;
  memberId: number;
  cardNumber: string;
  memberName: string;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  status: string; // 'active' | 'COMPLETED' | 'overdue' | 'returned' | 'lost'
  items: LoanItem[];
}

// Tạo phiếu mượn
export function createLoan(payload: {
  memberId: number;
  bookCopyIds: number[];
  dueDate?: string; // YYYY-MM-DD
  notes?: string;
}) {
  return apiFetch<LoanResponse>('/api/borrowings', { method: 'POST', body: payload });
}

// Trả toàn bộ (body rỗng) hoặc trả từng phần (truyền danh sách items cụ thể)
export function returnLoan(
  loanId: number,
  items?: {
    loanItemId: number;
    conditionOnReturn: 'good' | 'fair' | 'poor' | 'damaged' | 'lost';
    compensationAmount?: number;
    notes?: string;
  }[],
) {
  return apiFetch<LoanResponse>(`/api/borrowings/${loanId}/return`, {
    method: 'POST',
    body: items ? { items } : undefined,
  });
}
```

### 4.7. Hiển thị Dashboard (`/api/library/dashboard/stats`)

```ts
export interface DashboardStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  overdueBorrowings: number;
  unpaidFines: number;
  paidFines: number;
  totalReaders: number;
  activeBorrowings: number;
}

export function fetchDashboardStats() {
  return apiFetch<DashboardStats>('/api/library/dashboard/stats');
}
```

### 4.8. Quản trị tài khoản (`/api/admin/users` — chỉ `ADMIN`)

```ts
export interface AdminUserResponse {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  active: boolean;
  emailVerified: boolean;
  phone: string | null;
  createdAt: string;
}

export function fetchAdminUsers(params: {
  email?: string;
  role?: UserRole;
  active?: boolean;
  page?: number;
  size?: number;
}) {
  return apiFetch<PageResponse<AdminUserResponse>>('/api/admin/users', { query: params });
}

export function createStaffAccount(payload: {
  email: string;
  fullName: string;
  password: string;
  role: 'STAFF' | 'LIBRARIAN';
  phone?: string;
}) {
  return apiFetch<AdminUserResponse>('/api/admin/users', { method: 'POST', body: payload });
}

export function toggleUserActive(userId: number, active: boolean) {
  return apiFetch<AdminUserResponse>(`/api/admin/users/${userId}/active`, {
    method: 'PATCH',
    body: { active },
  });
}
```

---

## 5. Checklist kiểm tra khi chuyển sang BE-04 (Tích hợp Frontend & Backend)

1. Cập nhật `books.ts` và `categories.ts` sang `/api/books`, `/api/categories` và đổi `q`/`pageSize` thành `keyword`/`size`.
2. Thay thế `frontend/src/services/auth.ts` mock bằng `/api/auth/login`, `/api/auth/refresh-token`, `/api/auth/profile`, `/api/auth/logout`; hỗ trợ đủ 4 vai trò `USER`, `STAFF`, `LIBRARIAN`, `ADMIN`.
3. Kiểm tra phân quyền UI:
   - Chỉ `ADMIN` thấy menu Quản trị tài khoản (`/api/admin/users`) và nút Xóa Catalog/Bản sao.
   - `ADMIN`, `STAFF`, `LIBRARIAN` thấy Dashboard, Quản lý Sách/Bản sao, Độc giả, Mượn/Trả, Tiền phạt.
4. Hiển thị rõ `availableCopies / totalCopies` trên danh sách và trang chi tiết sách.
