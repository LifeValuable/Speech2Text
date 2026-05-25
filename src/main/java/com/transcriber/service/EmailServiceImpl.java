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
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Verify your email");
        message.setText("Welcome to Transcriber Pro!\n\n"
                + "Please verify your email address by clicking the link below:\n\n"
                + frontendUrl + "/verify-email?token=" + token + "\n\n"
                + "If you did not create an account, you can safely ignore this email.");
        mailSender.send(message);
    }

    @Override
    public void sendPasswordResetEmail(String to, String token) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Reset your password");
        message.setText("You requested a password reset for your Transcriber Pro account.\n\n"
                + "Click the link below to set a new password:\n\n"
                + frontendUrl + "/reset-password?token=" + token + "\n\n"
                + "If you did not request this, you can safely ignore this email. The link will expire soon.");
        mailSender.send(message);
    }

    @Override
    public void sendTranscriptionCompleteEmail(String to, String filename) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Your transcription is ready");
        message.setText("Good news! Your transcription of \"" + filename + "\" is complete.\n\n"
                + "View and edit it in your dashboard:\n\n"
                + frontendUrl + "/dashboard");
        mailSender.send(message);
    }

    @Override
    public void sendAccountDeletionEmail(String to) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Your account has been deleted");
        message.setText("Your Transcriber Pro account and all associated data have been permanently deleted.\n\n"
                + "We're sorry to see you go. If this was a mistake or you have any questions, please contact our support team.");
        mailSender.send(message);
    }
}
