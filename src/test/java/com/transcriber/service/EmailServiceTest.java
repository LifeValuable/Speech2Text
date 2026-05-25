package com.transcriber.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    @InjectMocks
    private EmailServiceImpl emailService;

    @Test
    void sendVerificationEmail_ShouldSendEmailWithCorrectData() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);

        emailService.sendVerificationEmail("user@example.com", "verify-token");

        verify(mailSender).send(captor.capture());
        SimpleMailMessage message = captor.getValue();
        assertThat(message.getTo()[0]).isEqualTo("user@example.com");
        assertThat(message.getSubject()).contains("Verify your email");
        assertThat(message.getText()).contains("verify-token");
    }

    @Test
    void sendPasswordResetEmail_ShouldSendEmailWithCorrectData() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);

        emailService.sendPasswordResetEmail("user@example.com", "reset-token");

        verify(mailSender).send(captor.capture());
        SimpleMailMessage message = captor.getValue();
        assertThat(message.getTo()[0]).isEqualTo("user@example.com");
        assertThat(message.getSubject()).contains("Reset your password");
        assertThat(message.getText()).contains("reset-token");
    }
}