package com.example.app.contact.service;

import com.example.app.contact.dto.ContactDtos.ContactRequest;
import com.example.app.contact.dto.ContactDtos.Topic;
import com.example.app.mail.service.MailService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class ContactService {
    private final MailService mailService;
    private final String contactEmail;

    public ContactService(
            MailService mailService,
            @Value("${app.contact.email}") String contactEmail
    ) {
        this.mailService = mailService;
        this.contactEmail = contactEmail;
    }

    public void submit(ContactRequest request) {
        String topic = topicLabel(request.topic());
        String body = """
                Họ tên: %s
                Email: %s
                Số điện thoại: %s
                Chủ đề: %s

                Nội dung:
                %s
                """.formatted(
                request.name(),
                request.email(),
                request.phone() == null || request.phone().isBlank() ? "Không cung cấp" : request.phone(),
                topic,
                request.message()
        );

        mailService.sendContactEmail(
                contactEmail,
                request.email(),
                "Liên hệ khách hàng - " + topic,
                body
        );
    }

    private String topicLabel(Topic topic) {
        if (topic == null) {
            return "Liên hệ chung";
        }
        return switch (topic) {
            case ORDER -> "Vấn đề đơn hàng";
            case RETURN -> "Đổi trả sách";
            case PAYMENT -> "Thanh toán";
            case SUGGEST -> "Góp ý / Đề xuất";
            case OTHER -> "Khác";
        };
    }
}
