package com.transcriber.controller;

import com.transcriber.security.UserPrincipal;
import com.transcriber.service.PaymentGateway;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/billing")
@Tag(name = "Billing", description = "Subscription checkout and payment gateway webhooks")
public class BillingController {

    private final PaymentGateway paymentGateway;

    public BillingController(PaymentGateway paymentGateway) {
        this.paymentGateway = paymentGateway;
    }

    @Operation(summary = "Create checkout session", description = "Initiates a checkout session for upgrading the subscription plan.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Redirect URL for the payment page",
                    content = @Content(schema = @Schema(example = "{\"redirectUrl\":\"https://checkout.example.com\"}")))
    })
    @PostMapping("/create-checkout")
    public ResponseEntity<?> createCheckout(
            @RequestBody @Schema(example = "{\"plan\":\"PRO\"}") Map<String, String> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();
        String plan = body.get("plan");
        String redirectUrl = paymentGateway.createCheckoutSession(userId, plan);
        return ResponseEntity.ok(Map.of("redirectUrl", redirectUrl));
    }

    @Operation(summary = "Payment webhook", description = "Receives events from the payment gateway (e.g., subscription created, renewed, cancelled).")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Webhook processed successfully")
    })
    @PostMapping("/webhook")
    public ResponseEntity<?> webhook(
            @RequestBody String payload,
            @Parameter(description = "Signature header for verifying the webhook request") @RequestHeader("X-Signature") String signature) {
        paymentGateway.handleWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }
}