# Online Bookstore (Java 21 + React 18 + PostgreSQL)

Hệ thống nhà sách trực tuyến hiện đại với kiến trúc Full-Stack (Spring Boot 3 + React + PostgreSQL + Docker).

## 1) Cấu trúc dự án

- `backend/`: Spring Boot 3.3 API (Java 21, Spring Security, JWT, PostgreSQL, Actuator, Swagger)
- `frontend/`: React 18 + TypeScript + Vite + Tailwind CSS
- `database/`: `schema.sql` (PostgreSQL DDL schema chuẩn hóa)
- `Dockerfile.backend`: Multi-stage build image cho backend (Temurin JDK 21 -> JRE 21 alpine)
- `Dockerfile.frontend`: Multi-stage build image cho frontend (Node 22 -> Nginx alpine với SPA routing)
- `docker-compose.yml`: PostgreSQL + Backend + Frontend + Nginx reverse proxy
- `nginx/`: Nginx reverse proxy cấu hình development HTTP (port 80)
- `.env.example`: File mẫu biến môi trường

## 2) Tính năng Backend hiện tại

- Java 21, Spring Boot 3.3.8, Maven
- Spring Security 6 + JWT HS512 (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`)
- Access token: 15 phút, refresh token: 7 ngày (HttpOnly cookie)
- BCrypt password hashing
- Role-based authorization: `USER`, `ADMIN`
- Email auth flow: register, verify email, forgot password, reset password
- PostgreSQL datasource với HikariCP pool
- Global exception handling với `@ControllerAdvice`
- Rate limiting với Bucket4j per-IP
- CORS restricted theo `FRONTEND_URL`
- OpenAPI/Swagger UI: `/swagger-ui.html`
- Health check Actuator: `/actuator/health`

## 3) Chạy ứng dụng

### Chạy bằng Docker Compose (Khuyến nghị)
1. Sao chép biến môi trường:
   ```bash
   cp .env.example .env
   ```
2. Khởi động toàn bộ stack:
   ```bash
   docker compose up -d --build
   ```
3. Truy cập:
   - Frontend: `http://localhost`
   - Swagger UI: `http://localhost/swagger-ui.html`
   - Health check: `http://localhost/actuator/health`

### Chạy Local (không qua Docker)
- **Database:** Khởi động PostgreSQL và chạy file `database/schema.sql`.
- **Backend:**
  ```bash
  cd backend
  mvn clean package -DskipTests
  java -jar target/backend-1.0.0.jar
  ```
- **Frontend:**
  ```bash
  cd frontend
  npm install
  npm run dev
  ```
