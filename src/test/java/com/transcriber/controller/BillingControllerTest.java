package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.config.SecurityConfig;
import com.transcriber.security.JwtTokenProvider;
import com.transcriber.security.UserPrincipal;
import com.transcriber.service.PaymentGateway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = BillingController.class)
@Import(SecurityConfig.class)
class BillingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private PaymentGateway paymentGateway;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private ObjectMapper objectMapper;

    private final UUID userId = UUID.randomUUID();
    private final String email = "test@example.com";

    @BeforeEach
    void setUp() {
        UserPrincipal principal = new UserPrincipal(userId, email, "USER", null);
        UsernamePasswordAuthenticationToken auth = 
                new UsernamePasswordAuthenticationToken(principal, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void createCheckout_ShouldReturnRedirectUrl() throws Exception {
        Map<String, String> body = Map.of("plan", "PRO");
        when(paymentGateway.createCheckoutSession(any(UUID.class), anyString()))
                .thenReturn("https://checkout.example.com");

        mockMvc.perform(post("/api/billing/create-checkout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.redirectUrl").value("https://checkout.example.com"));
    }

    @Test
    void webhook_ShouldReturnOk() throws Exception {
        mockMvc.perform(post("/api/billing/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Signature", "test-signature")
                        .content("{}"))
                .andExpect(status().isOk());
    }
}