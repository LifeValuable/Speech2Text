package com.transcriber.repository;

import com.transcriber.model.RefreshToken;
import com.transcriber.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class RefreshTokenRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setEmail("tokenuser@example.com");
        user.setPasswordHash("hash");
        entityManager.persistAndFlush(user);
    }

    @Test
    void findByTokenHash_ShouldReturnToken_WhenExists() {
        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setTokenHash("testhash123");
        token.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));
        entityManager.persistAndFlush(token);

        Optional<RefreshToken> found = refreshTokenRepository.findByTokenHash("testhash123");
        assertThat(found).isPresent();
        assertThat(found.get().getUser().getId()).isEqualTo(user.getId());
    }

    @Test
    void findByTokenHash_ShouldReturnEmpty_WhenHashDoesNotExist() {
        Optional<RefreshToken> found = refreshTokenRepository.findByTokenHash("nonexistent");
        assertThat(found).isEmpty();
    }

    @Test
    void deleteByUser_ShouldRemoveTokensForGivenUser() {
        RefreshToken token1 = new RefreshToken();
        token1.setUser(user);
        token1.setTokenHash("hash1");
        token1.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));

        RefreshToken token2 = new RefreshToken();
        token2.setUser(user);
        token2.setTokenHash("hash2");
        token2.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));

        entityManager.persist(token1);
        entityManager.persist(token2);
        entityManager.flush();

        refreshTokenRepository.deleteByUser(user);

        assertThat(refreshTokenRepository.findByTokenHash("hash1")).isEmpty();
        assertThat(refreshTokenRepository.findByTokenHash("hash2")).isEmpty();
    }
}