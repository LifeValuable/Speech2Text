package com.transcriber.repository;

import com.transcriber.model.Subscription;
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

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class SubscriptionRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");


    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setEmail("subscriber@example.com");
        user.setPasswordHash("hash");
        entityManager.persistAndFlush(user);
    }

    @Test
    void findByUserId_ShouldReturnSubscription_WhenExists() {
        Subscription sub = new Subscription();
        sub.setUser(user);
        sub.setPlan("FREE");
        sub.setStatus("ACTIVE");
        entityManager.persistAndFlush(sub);

        Optional<Subscription> found = subscriptionRepository.findByUserId(user.getId());
        assertThat(found).isPresent();
        assertThat(found.get().getPlan()).isEqualTo("FREE");
    }

    @Test
    void findByUserId_ShouldReturnEmpty_WhenNoSubscription() {
        Optional<Subscription> found = subscriptionRepository.findByUserId(user.getId());
        assertThat(found).isEmpty();
    }
}