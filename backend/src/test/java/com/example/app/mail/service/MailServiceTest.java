package com.example.app.mail.service;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class MailServiceTest {
    @Test
    void sendContactEmailSetsTheInboxReplyAddressAndMessage() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MailService mailService = new MailService(mailSender);
        ReflectionTestUtils.setField(mailService, "from", "noreply@example.com");

        mailService.sendContactEmail(
                "support@example.com",
                "reader@example.com",
                "Contact request",
                "Please help."
        );

        ArgumentCaptor<SimpleMailMessage> messageCaptor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());
        SimpleMailMessage sentMessage = messageCaptor.getValue();
        assertEquals("noreply@example.com", sentMessage.getFrom());
        assertEquals("support@example.com", sentMessage.getTo()[0]);
        assertEquals("reader@example.com", sentMessage.getReplyTo());
        assertEquals("Contact request", sentMessage.getSubject());
        assertEquals("Please help.", sentMessage.getText());
    }
}
