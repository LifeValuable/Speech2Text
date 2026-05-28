package com.transcriber.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;
    private final EmailTemplates templates;
    private final String frontendUrl;

    public EmailServiceImpl(JavaMailSender mailSender,
                            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.mailSender = mailSender;
        this.frontendUrl = frontendUrl;
        this.templates = new EmailTemplates(frontendUrl);
    }

    @Override
    public void sendVerificationEmail(String to, String token) {
        sendHtml(to, "Подтвердите email — Transcriber Pro",
            templates.verification(url("/verify-email?token=" + token)));
    }

    @Override
    public void sendPasswordResetEmail(String to, String token) {
        sendHtml(to, "Сброс пароля — Transcriber Pro",
            templates.passwordReset(url("/reset-password?token=" + token)));
    }

    @Override
    public void sendTranscriptionCompleteEmail(String to, String filename) {
        sendHtml(to, "Транскрипция готова — Transcriber Pro",
            templates.transcriptionComplete(filename, url("/dashboard")));
    }

    @Override
    public void sendAccountDeletionEmail(String to) {
        sendHtml(to, "Аккаунт удалён — Transcriber Pro", templates.accountDeletion());
    }

    @Override
    public void sendWelcomeEmail(String to, String name) {
        sendHtml(to, "Добро пожаловать в Transcriber Pro!",
            templates.welcome(name, url("/dashboard")));
    }

    @Override
    public void sendLimitWarningEmail(String to, long used, int limit) {
        boolean atLimit = used >= limit;
        String subject = atLimit
            ? "Лимит минут исчерпан — Transcriber Pro"
            : "Лимит минут почти исчерпан — Transcriber Pro";
        sendHtml(to, subject, templates.limitWarning(used, limit, atLimit, url("/pricing")));
    }

    @Override
    public void sendEmailChangeVerificationEmail(String to, String token) {
        sendHtml(to, "Подтвердите новый email — Transcriber Pro",
            templates.emailChangeVerification(url("/verify-email-change?token=" + token)));
    }

    @Override
    public void sendBugReportAlertEmail(String to, String reportId, String subject, String contactEmail) {
        sendHtml(to, "[Bug Report] " + subject,
            templates.bugReportAlert(reportId, subject, contactEmail, url("/admin")));
    }

    private String url(String path) {
        return frontendUrl + path;
    }

    private void sendHtml(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException e) {
            throw new RuntimeException("Failed to send email to " + to, e);
        }
    }
}
