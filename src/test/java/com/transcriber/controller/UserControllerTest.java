package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.config.SecurityConfig;
import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.RefreshTokenRepository;
import com.transcriber.security.JwtTokenProvider;
import com.transcriber.service.AuthService;
import com.transcriber.service.PlanConfigService;
import com.transcriber.service.TaskService;
import com.transcriber.service.UserService;
import com.transcriber.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = UserController.class)
@Import(SecurityConfig.class)
@EnableConfigurationProperties(SubscriptionProperties.class)
@TestPropertySource(properties = "app.subscription.free-monthly-limit=5")
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserService userService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private TaskService taskService;

    @MockBean
    private ClientRegistrationRepository clientRegistrationRepository;

    @MockBean
    private RefreshTokenRepository refreshTokenRepository;

    @MockBean
    private AuthService authService;

    @MockBean
    private PlanConfigService planConfigService;

    @Autowired
    private ObjectMapper objectMapper;

    private User testUser;
    private final UUID testUserId = UUID.randomUUID();
    private static final String TEST_EMAIL = "test@example.com";

    @BeforeEach
    void setUp() {
        Subscription testSubscription = new Subscription();
        testSubscription.setPlan("FREE");
        testSubscription.setStatus("ACTIVE");

        testUser = new User();
        testUser.setId(testUserId);
        testUser.setEmail(TEST_EMAIL);
        testUser.setName("Test User");
        testUser.setEmailVerified(true);
        testUser.setSubscription(testSubscription);

        UserPrincipal principal = new UserPrincipal(testUserId, TEST_EMAIL, "USER", null);
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(principal, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void getProfile_ShouldReturnUserProfile() throws Exception {
        when(userService.getUserById(testUserId)).thenReturn(testUser);
        when(planConfigService.getEffectiveMinutesLimit(testUser)).thenReturn(300);
        when(taskService.getMonthlyMinutesUsed(testUserId)).thenReturn(45);

        mockMvc.perform(get("/api/user/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(TEST_EMAIL))
                .andExpect(jsonPath("$.name").value("Test User"))
                .andExpect(jsonPath("$.plan").value("FREE"))
                .andExpect(jsonPath("$.subscriptionStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.monthlyMinutesUsed").value(45))
                .andExpect(jsonPath("$.monthlyMinutesLimit").value(300));
    }

    @Test
    void updateProfile_ShouldReturnUpdatedUser() throws Exception {
        Map<String, String> body = Map.of("name", "Updated Name");
        testUser.setName("Updated Name");
        when(userService.updateProfile(testUserId, "Updated Name")).thenReturn(testUser);

        mockMvc.perform(put("/api/user/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated Name"));
    }

    @Test
    void changePassword_ShouldReturnSuccessMessage() throws Exception {
        Map<String, String> body = Map.of("currentPassword", "old", "newPassword", "new");

        mockMvc.perform(post("/api/user/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully."));
    }

    @Test
    void getSubscription_ShouldReturnSubscriptionDetails() throws Exception {
        when(userService.getUserById(testUserId)).thenReturn(testUser);

        mockMvc.perform(get("/api/user/subscription"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").value("FREE"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void getTranscriptions_ShouldReturnPagedTasks() throws Exception {
        Task task1 = new Task();
        task1.setId(UUID.randomUUID());
        task1.setOriginalFilename("audio1.mp3");
        task1.setStatus("COMPLETED");
        task1.setCreatedAt(java.time.Instant.now());

        Task task2 = new Task();
        task2.setId(UUID.randomUUID());
        task2.setOriginalFilename("audio2.mp3");
        task2.setStatus("PROCESSING");
        task2.setCreatedAt(java.time.Instant.now().minus(1, java.time.temporal.ChronoUnit.HOURS));

        Page<Task> page = new PageImpl<>(List.of(task1, task2));
        when(taskService.getUserTasks(testUserId, 0, 20)).thenReturn(page);

        mockMvc.perform(get("/api/user/transcriptions").param("page", "0").param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].originalFilename").value("audio1.mp3"))
                .andExpect(jsonPath("$.content[0].status").value("COMPLETED"))
                .andExpect(jsonPath("$.content[1].originalFilename").value("audio2.mp3"))
                .andExpect(jsonPath("$.content[1].status").value("PROCESSING"))
                .andExpect(jsonPath("$.totalElements").value(2));
    }
}