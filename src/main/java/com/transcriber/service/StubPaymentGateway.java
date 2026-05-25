package com.transcriber.service;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class StubPaymentGateway implements PaymentGateway {

    private final Map<UUID, Map<String, String>> subscriptions = new ConcurrentHashMap<>();

    @Override
    public String createCheckoutSession(UUID userId, String plan) {
        subscriptions.put(userId, Map.of("plan", plan, "status", "ACTIVE"));
        return "https://checkout.stub.com/pay?userId=" + userId + "&plan=" + plan;
    }

    @Override
    public void handleWebhook(String payload, String signature) {
        // Заглушка: ничего не делает
    }

    @Override
    public Map<String, String> getSubscriptionStatus(UUID userId) {
        return subscriptions.getOrDefault(userId, Map.of("plan", "FREE", "status", "ACTIVE"));
    }
}