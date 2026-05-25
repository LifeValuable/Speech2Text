package com.transcriber.service;

public interface EmailService {
    void sendVerificationEmail(String to, String token);
    void sendPasswordResetEmail(String to, String token);
    void sendTranscriptionCompleteEmail(String to, String filename);
    void sendAccountDeletionEmail(String to);
}
