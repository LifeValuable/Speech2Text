package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.config.SecurityConfig;
import com.transcriber.security.JwtTokenProvider;
import com.transcriber.service.AuthService;
import com.transcriber.service.GoogleOAuth2Service;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AuthController.class)
@Import(SecurityConfig.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthService authService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private GoogleOAuth2Service googleOAuth2Service;

    @MockBean
    private ClientRegistrationRepository clientRegistrationRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void register_ShouldReturnSuccessMessage_WhenValidInput() throws Exception {
        Map<String, String> body = Map.of("email", "test@example.com", "password", "password123");
        doNothing().when(authService).register(anyString(), anyString());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("User registered. Please check your email."));
    }

    @Test
    void register_ShouldReturnBadRequest_WhenEmailExists() throws Exception {
        Map<String, String> body = Map.of("email", "existing@example.com", "password", "pass");
        doThrow(new IllegalArgumentException("Email already exists"))
                .when(authService).register(anyString(), anyString());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Email already exists"));
    }

    @Test
    void login_ShouldReturnTokens_WhenValidCredentials() throws Exception {
        Map<String, String> body = Map.of("email", "test@example.com", "password", "password123");
        AuthService.AuthTokens tokens = new AuthService.AuthTokens("access-token", "refresh-token", UUID.randomUUID());
        when(authService.login(eq("test@example.com"), eq("password123"), any(), any())).thenReturn(tokens);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access-token"))
                .andExpect(jsonPath("$.refreshToken").value("refresh-token"));
    }

    @Test
    void refresh_ShouldReturnNewTokens() throws Exception {
        Map<String, String> body = Map.of("refreshToken", "old-refresh");
        AuthService.AuthTokens tokens = new AuthService.AuthTokens("new-access", "new-refresh", UUID.randomUUID());
        when(authService.refresh(eq("old-refresh"), any(), any())).thenReturn(tokens);

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("new-access"));
    }

    @Test
    void forgotPassword_ShouldReturnMessage() throws Exception {
        Map<String, String> body = Map.of("email", "test@example.com");
        doNothing().when(authService).forgotPassword(anyString());

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("If the email exists, a reset link has been sent."));
    }

    @Test
    void resetPassword_ShouldReturnMessage() throws Exception {
        Map<String, String> body = Map.of("token", "valid-token", "newPassword", "newPass");
        doNothing().when(authService).resetPassword(anyString(), anyString());

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password has been reset successfully."));
    }
}