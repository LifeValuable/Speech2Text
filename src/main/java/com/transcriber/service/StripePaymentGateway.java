package com.transcriber.service;

import com.transcriber.model.Subscription;
import com.transcriber.repository.SubscriptionRepository;
import com.transcriber.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Stripe payment gateway implementation.
 *
 * To activate, set stripe.enabled=true and provide STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET
 * in environment variables. Add stripe-java SDK to pom.xml:
 *   <dependency>
 *     <groupId>com.stripe</groupId>
 *     <artifactId>stripe-java</artifactId>
 *     <version>26.x.x</version>
 *   </dependency>
 *
 * This class is NOT registered as a @Service — activate by adding @Service and setting
 * @ConditionalOnProperty(name = "stripe.enabled", havingValue = "true") on both this
 * class and @ConditionalOnMissingBean on StubPaymentGateway.
 */
@Slf4j
public class StripePaymentGateway implements PaymentGateway {

    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;
    private final String stripeSecretKey;
    private final String stripeWebhookSecret;
    private final String successUrl;
    private final String cancelUrl;

    // Price IDs from Stripe dashboard (set in application.properties)
    private final String proPriceId;

    public StripePaymentGateway(
            SubscriptionRepository subscriptionRepository,
            UserRepository userRepository,
            @Value("${stripe.secret-key:}") String stripeSecretKey,
            @Value("${stripe.webhook-secret:}") String stripeWebhookSecret,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl,
            @Value("${stripe.pro-price-id:}") String proPriceId) {
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
        this.stripeSecretKey = stripeSecretKey;
        this.stripeWebhookSecret = stripeWebhookSecret;
        this.successUrl = frontendUrl + "/dashboard?checkout=success";
        this.cancelUrl = frontendUrl + "/pricing?checkout=cancelled";
        this.proPriceId = proPriceId;
    }

    @Override
    public String createCheckoutSession(UUID userId, String plan) {
        /*
         * Implementation template (uncomment after adding stripe-java dependency):
         *
         * Stripe.apiKey = stripeSecretKey;
         * var user = userRepository.findById(userId).orElseThrow();
         *
         * // Create or retrieve Stripe customer
         * String customerId = getOrCreateCustomer(user);
         *
         * SessionCreateParams params = SessionCreateParams.builder()
         *     .setMode(SessionCreateParams.Mode.SUBSCRIPTION)
         *     .setCustomer(customerId)
         *     .setSuccessUrl(successUrl)
         *     .setCancelUrl(cancelUrl)
         *     .addLineItem(SessionCreateParams.LineItem.builder()
         *         .setPrice(proPriceId)
         *         .setQuantity(1L)
         *         .build())
         *     .putMetadata("userId", userId.toString())
         *     .build();
         *
         * Session session = Session.create(params);
         * return session.getUrl();
         */
        throw new UnsupportedOperationException("Stripe not configured. Set stripe.enabled=true and configure credentials.");
    }

    @Override
    public void handleWebhook(String payload, String signature) {
        /*
         * Implementation template:
         *
         * Event event = Webhook.constructEvent(payload, signature, stripeWebhookSecret);
         *
         * switch (event.getType()) {
         *     case "checkout.session.completed" -> handleCheckoutCompleted(event);
         *     case "invoice.paid" -> handleInvoicePaid(event);
         *     case "customer.subscription.deleted" -> handleSubscriptionDeleted(event);
         *     case "invoice.payment_failed" -> handlePaymentFailed(event);
         * }
         */
        log.warn("StripePaymentGateway.handleWebhook called but Stripe is not configured");
    }

    @Override
    public Map<String, String> getSubscriptionStatus(UUID userId) {
        return subscriptionRepository.findByUserId(userId)
                .map(sub -> Map.of("plan", sub.getPlan(), "status", sub.getStatus()))
                .orElse(Map.of("plan", "FREE", "status", "INACTIVE"));
    }

    public String getCustomerPortalUrl(UUID userId) {
        /*
         * Implementation template:
         *
         * Stripe.apiKey = stripeSecretKey;
         * String customerId = getOrCreateCustomer(userRepository.findById(userId).orElseThrow());
         *
         * BillingPortalSessionCreateParams params = BillingPortalSessionCreateParams.builder()
         *     .setCustomer(customerId)
         *     .setReturnUrl(cancelUrl)
         *     .build();
         *
         * BillingPortalSession session = BillingPortalSession.create(params);
         * return session.getUrl();
         */
        throw new UnsupportedOperationException("Stripe not configured");
    }

    private void activateSubscription(UUID userId, String externalSubId, Instant periodEnd) {
        userRepository.findById(userId).ifPresent(user -> {
            Subscription sub = user.getSubscription();
            if (sub == null) {
                sub = new Subscription();
                sub.setUser(user);
            }
            sub.setPlan("PRO");
            sub.setStatus("ACTIVE");
            sub.setExternalSubscriptionId(externalSubId);
            sub.setCurrentPeriodEnd(periodEnd);
            sub.setUpdatedAt(Instant.now());
            subscriptionRepository.save(sub);
        });
    }

    private void downgradeToFree(String externalSubId) {
        subscriptionRepository.findByExternalSubscriptionId(externalSubId).ifPresent(sub -> {
            sub.setPlan("FREE");
            sub.setStatus("CANCELLED");
            sub.setUpdatedAt(Instant.now());
            subscriptionRepository.save(sub);
        });
    }
}
