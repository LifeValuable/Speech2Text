package com.transcriber.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;
    private final String frontendUrl;

    public EmailServiceImpl(JavaMailSender mailSender,
                               @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.mailSender = mailSender;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void sendVerificationEmail(String to, String token) {
        send(to, "Verify your email — Transcriber Pro",
                "Welcome to Transcriber Pro!\n\n"
                + "Please verify your email address by clicking the link below:\n\n"
                + frontendUrl + "/verify-email?token=" + token + "\n\n"
                + "If you did not create an account, you can safely ignore this email.");
    }

    @Override
    public void sendPasswordResetEmail(String to, String token) {
        send(to, "Reset your password — Transcriber Pro",
                "You requested a password reset for your Transcriber Pro account.\n\n"
                + "Click the link below to set a new password:\n\n"
                + frontendUrl + "/reset-password?token=" + token + "\n\n"
                + "If you did not request this, you can safely ignore this email. The link expires in 1 hour.");
    }

    @Override
    public void sendTranscriptionCompleteEmail(String to, String filename) {
        send(to, "Your transcription is ready — Transcriber Pro",
                "Good news! Your transcription of \"" + filename + "\" is complete.\n\n"
                + "View and edit it in your dashboard:\n\n"
                + frontendUrl + "/dashboard");
    }

    @Override
    public void sendAccountDeletionEmail(String to) {
        send(to, "Your account has been deleted — Transcriber Pro",
                "Your Transcriber Pro account and all associated data have been permanently deleted.\n\n"
                + "We're sorry to see you go. If this was a mistake or you have any questions, "
                + "please contact our support team.");
    }

    @Override
    public void sendWelcomeEmail(String to, String name) {
        String greeting = (name != null && !name.isBlank()) ? "Hi " + name + "," : "Hi,";
        send(to, "Welcome to Transcriber Pro!",
                greeting + "\n\n"
                + "Thanks for signing up! You're now on the Free plan with 5 transcriptions per month.\n\n"
                + "Get started by uploading your first audio file:\n\n"
                + frontendUrl + "/dashboard\n\n"
                + "Need more? Upgrade to Pro for unlimited transcriptions anytime.");
    }

    @Override
    public void sendLimitWarningEmail(String to, long used, int limit) {
        boolean atLimit = used >= limit;
        String subject = atLimit
                ? "You've reached your monthly limit — Transcriber Pro"
                : "You're nearing your monthly limit — Transcriber Pro";
        String body = atLimit
                ? ("You've used all " + limit + " of your free transcriptions this month.\n\n"
                   + "Upgrade to Pro for unlimited transcriptions:\n\n"
                   + frontendUrl + "/pricing")
                : ("You've used " + used + " of " + limit + " free transcriptions this month.\n\n"
                   + "Upgrade to Pro before you run out:\n\n"
                   + frontendUrl + "/pricing");
        send(to, subject, body);
    }

    @Override
    public void sendEmailChangeVerificationEmail(String to, String token) {
        send(to, "Confirm your new email — Transcriber Pro",
                "You requested to change your email address to this address.\n\n"
                + "Click the link below to confirm:\n\n"
                + frontendUrl + "/verify-email-change?token=" + token + "\n\n"
                + "If you did not request this change, you can safely ignore this email.");
    }

    private void send(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        mailSender.send(message);
    }
}
