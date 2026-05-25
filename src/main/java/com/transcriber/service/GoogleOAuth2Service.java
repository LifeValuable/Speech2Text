package com.transcriber.service;

import com.transcriber.model.User;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.JwtTokenProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class GoogleOAuth2Service {

    private static final String AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
    private static final String TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
    private static final String USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final com.transcriber.service.AuthService authService;
    private final RestTemplate restTemplate = new RestTemplate();

    public GoogleOAuth2Service(@Value("${app.google.client-id:}") String clientId,
                               @Value("${app.google.client-secret:}") String clientSecret,
                               @Value("${app.google.redirect-uri:http://localhost:5173/auth/callback/google}") String redirectUri,
                               UserRepository userRepository,
                               PasswordEncoder passwordEncoder,
                               JwtTokenProvider jwtTokenProvider,
                               com.transcriber.service.AuthService authService) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authService = authService;
    }

    public boolean isConfigured() {
        return clientId != null && !clientId.isBlank();
    }

    public String buildAuthorizationUrl(String state) {
        return UriComponentsBuilder.fromHttpUrl(AUTH_ENDPOINT)
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("response_type", "code")
                .queryParam("scope", "openid email profile")
                .queryParam("access_type", "offline")
                .queryParam("state", state)
                .build()
                .toUriString();
    }

    @SuppressWarnings("unchecked")
    @Transactional
    public AuthService.AuthTokens handleCallback(String code) {
        // Exchange authorization code for access token
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("code", code);
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("redirect_uri", redirectUri);
        form.add("grant_type", "authorization_code");

        Map<String, Object> tokenResponse = restTemplate.postForObject(
                TOKEN_ENDPOINT, new HttpEntity<>(form, headers), Map.class);
        if (tokenResponse == null || tokenResponse.get("access_token") == null) {
            throw new IllegalStateException("Failed to obtain Google access token");
        }
        String accessToken = (String) tokenResponse.get("access_token");

        // Fetch user info
        HttpHeaders authHeaders = new HttpHeaders();
        authHeaders.setBearerAuth(accessToken);
        Map<String, Object> userInfo = restTemplate.exchange(
                USERINFO_ENDPOINT, org.springframework.http.HttpMethod.GET,
                new HttpEntity<>(authHeaders), Map.class).getBody();
        if (userInfo == null || userInfo.get("email") == null) {
            throw new IllegalStateException("Failed to fetch Google user info");
        }

        String email = (String) userInfo.get("email");
        String name = (String) userInfo.getOrDefault("name", "");

        User user = userRepository.findByEmail(email).orElseGet(() -> {
            User u = new User();
            u.setEmail(email);
            // случайный пароль, вход только через Google
            u.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            u.setName(name);
            u.setEmailVerified(true);
            u.setAuthProvider("google");
            u.setRole("USER");
            return userRepository.save(u);
        });

        return authService.issueTokensFor(user);
    }
}
