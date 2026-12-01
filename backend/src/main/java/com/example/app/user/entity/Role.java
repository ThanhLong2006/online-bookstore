package com.example.app.user.entity;

public enum Role {
    USER,       // Độc giả / Thành viên thư viện
    STAFF,      // Nhân viên thư viện (quản lý sách, độc giả, mượn/trả)
    LIBRARIAN,  // Thủ thư (tương đương STAFF)
    ADMIN       // Quản trị viên (toàn quyền)
}
