package com.example.app.contact.service;

import com.example.app.contact.dto.ContactDtos.ContactRequest;
import com.example.app.contact.dto.ContactDtos.Topic;
import com.example.app.mail.service.MailService;
import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class ContactServiceTest {
    @Test
    void submitSendsContactDetailsToConfiguredInboxAndSetsReplyAddress() {
        MailService mailService = mock(MailService.class);
        ContactService contactService = new ContactService(mailService, "support@example.com");
        ContactRequest request = new ContactRequest(
                "Nguyen Van A",
                "reader@example.com",
                "(028) 1234 5678",
                Topic.ORDER,
                "I need help with my order."
        );

        contactService.submit(request);

        verify(mailService).sendContactEmail(
                "support@example.com",
                "reader@example.com",
                "Liên hệ khách hàng - Vấn đề đơn hàng",
                """
                        Họ tên: Nguyen Van A
                        Email: reader@example.com
                        Số điện thoại: (028) 1234 5678
                        Chủ đề: Vấn đề đơn hàng

                        Nội dung:
                        I need help with my order.
                        """
        );
    }

    @Test
    void submitUsesGeneralTopicWhenNoneWasSelected() {
        MailService mailService = mock(MailService.class);
        ContactService contactService = new ContactService(mailService, "support@example.com");
        ContactRequest request = new ContactRequest("Reader", "reader@example.com", null, null, "Hello");

        contactService.submit(request);

        verify(mailService).sendContactEmail(
                "support@example.com",
                "reader@example.com",
                "Liên hệ khách hàng - Liên hệ chung",
                """
                        Họ tên: Reader
                        Email: reader@example.com
                        Số điện thoại: Không cung cấp
                        Chủ đề: Liên hệ chung

                        Nội dung:
                        Hello
                        """
        );
    }
}
