package com.transcriber.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.subscription")
public record SubscriptionProperties(int freeMonthlyLimit) {}