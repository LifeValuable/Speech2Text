package com.transcriber.service;

import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.SubscriptionRepository;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final UserService userService;

    public AdminService(UserRepository userRepository,
                        TaskRepository taskRepository,
                        SubscriptionRepository subscriptionRepository,
                        UserService userService) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.userService = userService;
    }

    public Page<Map<String, Object>> listUsers(int page, int size, String search) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users;
        if (search != null && !search.isBlank()) {
            users = userRepository.findByEmailContainingIgnoreCaseOrNameContainingIgnoreCase(search, search, pageable);
        } else {
            users = userRepository.findAll(pageable);
        }
        return users.map(this::toUserSummary);
    }

    public Map<String, Object> getUserDetail(UUID userId) {
        User user = userService.getUserById(userId);
        Map<String, Object> detail = toUserSummary(user);
        detail.put("authProvider", user.getAuthProvider());
        detail.put("updatedAt", user.getUpdatedAt());
        Subscription sub = user.getSubscription();
        detail.put("subscriptionStatus", sub != null ? sub.getStatus() : "INACTIVE");
        detail.put("currentPeriodEnd", sub != null && sub.getCurrentPeriodEnd() != null
                ? sub.getCurrentPeriodEnd().toString() : null);
        detail.put("totalTasks", taskRepository.findByUserId(userId).size());
        return detail;
    }

    private Map<String, Object> toUserSummary(User user) {
        Subscription sub = user.getSubscription();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", user.getId());
        m.put("email", user.getEmail());
        m.put("name", user.getName() != null ? user.getName() : "");
        m.put("plan", sub != null ? sub.getPlan() : "FREE");
        m.put("role", user.getRole());
        m.put("emailVerified", user.isEmailVerified());
        m.put("createdAt", user.getCreatedAt());
        m.put("monthlyUsageCount", countMonthlyTasks(user.getId()));
        return m;
    }

    private long countMonthlyTasks(UUID userId) {
        Instant startOfMonth = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant();
        return taskRepository.countByUserIdAndCreatedAtAfter(userId, startOfMonth);
    }

    @Transactional
    public void updateRole(UUID userId, String role) {
        User user = userService.getUserById(userId);
        user.setRole(role);
        userRepository.save(user);
    }

    @Transactional
    public void updatePlan(UUID userId, String plan) {
        User user = userService.getUserById(userId);
        Subscription sub = user.getSubscription();
        if (sub == null) {
            sub = new Subscription();
            sub.setUser(user);
            sub.setStatus("ACTIVE");
            user.setSubscription(sub);
        }
        sub.setPlan(plan);
        sub.setUpdatedAt(Instant.now());
        subscriptionRepository.save(sub);
    }

    @Transactional
    public void deleteUser(UUID userId) {
        userService.deleteAccount(userId);
    }

    public Map<String, Object> getMetrics() {
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay(ZoneOffset.UTC).toInstant();
        List<Task> allTasks = taskRepository.findAll();
        double totalDurationSeconds = allTasks.stream()
                .filter(t -> t.getDuration() != null)
                .mapToDouble(Task::getDuration)
                .sum();

        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("totalUsers", userRepository.count());
        metrics.put("totalTasks", taskRepository.count());
        metrics.put("completedTasks", taskRepository.countByStatus("COMPLETED"));
        metrics.put("failedTasks", taskRepository.countByStatus("FAILED"));
        metrics.put("processingTasks", taskRepository.countByStatus("PROCESSING"));
        metrics.put("tasksToday", taskRepository.countByCreatedAtAfter(startOfToday));
        metrics.put("newUsersToday", userRepository.countByCreatedAtAfter(startOfToday));
        metrics.put("totalDurationMinutes", Math.round(totalDurationSeconds / 60.0));
        return metrics;
    }

    public Page<Map<String, Object>> listTasks(int page, int size, String status) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Task> tasks;
        if (status != null && !status.isBlank()) {
            tasks = taskRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        } else {
            tasks = taskRepository.findAllByOrderByCreatedAtDesc(pageable);
        }
        return tasks.map(this::toTaskSummary);
    }

    private Map<String, Object> toTaskSummary(Task task) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", task.getId());
        m.put("originalFilename", task.getOriginalFilename());
        m.put("status", task.getStatus());
        m.put("progress", task.getProgress());
        m.put("duration", task.getDuration());
        m.put("userEmail", task.getUser() != null ? task.getUser().getEmail() : null);
        m.put("createdAt", task.getCreatedAt());
        return m;
    }
}
