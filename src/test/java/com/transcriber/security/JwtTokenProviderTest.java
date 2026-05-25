package com.transcriber.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;
    private final String secret = "dhw9weV3mpn6aGFL7ocRel8IijbsvBX8SLLKlLPDFnq"; // минимум 256 бит
    private final long accessExpiration = 900_000; // 15 минут
    private final long refreshExpiration = 2_592_000_000L; // 30 дней

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider(secret, accessExpiration, refreshExpiration);
    }

    @Test
    void generateAccessToken_ShouldCreateValidToken() {
        UUID userId = UUID.randomUUID();
        String email = "user@example.com";
        String token = jwtTokenProvider.generateAccessToken(userId, email);

        assertThat(token).isNotBlank();
        assertThat(jwtTokenProvider.validateToken(token)).isTrue();
    }

    @Test
    void generateRefreshToken_ShouldCreateValidToken() {
        UUID userId = UUID.randomUUID();
        String token = jwtTokenProvider.generateRefreshToken(userId);

        assertThat(token).isNotBlank();
        assertThat(jwtTokenProvider.validateToken(token)).isTrue();
    }

    @Test
    void getUserIdFromToken_ShouldReturnCorrectId() {
        UUID userId = UUID.randomUUID();
        String token = jwtTokenProvider.generateAccessToken(userId, "test@test.com");

        UUID extractedId = jwtTokenProvider.getUserIdFromToken(token);
        assertThat(extractedId).isEqualTo(userId);
    }

    @Test
    void getUserIdFromToken_ShouldWorkWithRefreshToken() {
        UUID userId = UUID.randomUUID();
        String token = jwtTokenProvider.generateRefreshToken(userId);

        UUID extractedId = jwtTokenProvider.getUserIdFromToken(token);
        assertThat(extractedId).isEqualTo(userId);
    }

    @Test
    void validateToken_ShouldReturnFalse_ForTamperedToken() {
        UUID userId = UUID.randomUUID();
        String token = jwtTokenProvider.generateAccessToken(userId, "test@test.com");
        String tampered = token + "x";

        assertThat(jwtTokenProvider.validateToken(tampered)).isFalse();
    }

    @Test
    void validateToken_ShouldReturnFalse_ForExpiredToken() throws InterruptedException {
        // Создаём провайдер с очень коротким временем жизни токена
        JwtTokenProvider shortLivedProvider = new JwtTokenProvider(secret, 1, refreshExpiration);
        UUID userId = UUID.randomUUID();
        String token = shortLivedProvider.generateAccessToken(userId, "test@test.com");

        // Ждём истечения
        Thread.sleep(2);
        assertThat(shortLivedProvider.validateToken(token)).isFalse();
    }

    @Test
    void getUserIdFromToken_ShouldThrow_ForInvalidToken() {
        assertThatThrownBy(() -> jwtTokenProvider.getUserIdFromToken("invalid.token.here"))
                .isInstanceOf(RuntimeException.class);
    }
}