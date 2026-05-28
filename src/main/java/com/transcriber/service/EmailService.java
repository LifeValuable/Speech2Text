package com.transcriber.service;

public interface EmailService {
    void sendVerificationEmail(String to, String token);
    void sendPasswordResetEmail(String to, String token);
    void sendTranscriptionCompleteEmail(String to, String filename);
    void sendAccountDeletionEmail(String to);
    void sendWelcomeEmail(String to, String name);
    void sendLimitWarningEmail(String to, long used, int limit);
    void sendEmailChangeVerificationEmail(String to, String token);
    void sendBugReportAlertEmail(String to, String reportId, String subject, String contactEmail);
}
