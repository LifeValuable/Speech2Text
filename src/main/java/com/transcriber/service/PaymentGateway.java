package com.transcriber.service;

import java.util.Map;
import java.util.UUID;

public interface PaymentGateway {
    String createCheckoutSession(UUID userId, String plan);
    void handleWebhook(String payload, String signature);
    Map<String, String> getSubscriptionStatus(UUID userId);
}