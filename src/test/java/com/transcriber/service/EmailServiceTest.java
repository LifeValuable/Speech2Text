package com.transcriber.service;

import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    @Mock
    private MimeMessage mimeMessage;

    private EmailServiceImpl emailService;

    @BeforeEach
    void setUp() {
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);
        emailService = new EmailServiceImpl(mailSender, "http://localhost:5173");
    }

    @Test
    void sendVerificationEmail_ShouldSendMimeMessage() {
        emailService.sendVerificationEmail("user@example.com", "verify-token");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendPasswordResetEmail_ShouldSendMimeMessage() {
        emailService.sendPasswordResetEmail("user@example.com", "reset-token");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendTranscriptionCompleteEmail_ShouldSendMimeMessage() {
        emailService.sendTranscriptionCompleteEmail("user@example.com", "recording.mp3");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendWelcomeEmail_ShouldSendMimeMessage() {
        emailService.sendWelcomeEmail("user@example.com", "Alice");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendAccountDeletionEmail_ShouldSendMimeMessage() {
        emailService.sendAccountDeletionEmail("user@example.com");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendLimitWarningEmail_ShouldSendMimeMessage() {
        emailService.sendLimitWarningEmail("user@example.com", 4, 5);

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendEmailChangeVerificationEmail_ShouldSendMimeMessage() {
        emailService.sendEmailChangeVerificationEmail("user@example.com", "change-token");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }

    @Test
    void sendBugReportAlertEmail_ShouldSendMimeMessage() {
        emailService.sendBugReportAlertEmail("admin@example.com", "report-1", "App crashes on upload", "user@example.com");

        verify(mailSender).createMimeMessage();
        verify(mailSender).send(mimeMessage);
    }
}
