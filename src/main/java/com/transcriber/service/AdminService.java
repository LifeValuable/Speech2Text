package com.transcriber.service;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.SubscriptionRepository;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.service.DeepgramService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final UserService userService;
    private final DeepgramService deepgramService;
    private final SubscriptionProperties subscriptionProperties;

    // Runtime-configurable flags (survive app restart only if persisted to DB; here in-memory for simplicity)
    private final AtomicBoolean registrationEnabled = new AtomicBoolean(true);
    private final AtomicInteger configFreeMonthlyLimit = new AtomicInteger(-1); // -1 = use application.properties value

    public AdminService(UserRepository userRepository,
                        TaskRepository taskRepository,
                        SubscriptionRepository subscriptionRepository,
                        UserService userService,
                        DeepgramService deepgramService,
                        SubscriptionProperties subscriptionProperties) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.userService = userService;
        this.deepgramService = deepgramService;
        this.subscriptionProperties = subscriptionProperties;
    }

    public boolean isRegistrationEnabled() {
        return registrationEnabled.get();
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

        long totalTasks = taskRepository.countByUserIdAndCreatedAtAfter(userId, Instant.EPOCH);
        long completedTasks = taskRepository.countByUserIdAndStatus(userId, "COMPLETED");
        long failedTasks = taskRepository.countByUserIdAndStatus(userId, "FAILED");
        long processingTasks = taskRepository.countByUserIdAndStatus(userId, "PROCESSING");
        Double durationSec = taskRepository.sumDurationByUserId(userId);
        long totalDurationMinutes = durationSec != null ? Math.round(durationSec / 60.0) : 0;

        detail.put("totalTasks", totalTasks);
        detail.put("completedTasks", completedTasks);
        detail.put("failedTasks", failedTasks);
        detail.put("processingTasks", processingTasks);
        detail.put("totalDurationMinutes", totalDurationMinutes);

        List<Map<String, Object>> recentTasks = taskRepository
                .findTop20ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(t -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", t.getId());
                    m.put("originalFilename", t.getOriginalFilename());
                    m.put("status", t.getStatus());
                    m.put("progress", t.getProgress());
                    m.put("duration", t.getDuration());
                    m.put("createdAt", t.getCreatedAt());
                    return m;
                })
                .toList();
        detail.put("recentTasks", recentTasks);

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
        m.put("blocked", user.isBlocked());
        m.put("monthlyLimitOverride", user.getMonthlyLimitOverride());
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
        Instant thirtyDaysAgo = Instant.now().minusSeconds(30L * 24 * 3600);

        long completed = taskRepository.countByStatus("COMPLETED");
        long failed = taskRepository.countByStatus("FAILED");
        long finished = completed + failed;
        double errorRate = finished > 0 ? Math.round(failed * 1000.0 / finished) / 10.0 : 0.0;

        long proUsers = subscriptionRepository.countByPlanAndStatus("PRO", "ACTIVE");
        long totalUsers = userRepository.count();
        long freeUsers = totalUsers - proUsers;
        double conversionRate = totalUsers > 0 ? Math.round(proUsers * 1000.0 / totalUsers) / 10.0 : 0.0;

        long activeUsersToday = taskRepository.countDistinctActiveUsersSince(startOfToday);
        long activeUsersMonth = taskRepository.countDistinctActiveUsersSince(thirtyDaysAgo);

        List<Task> allTasks = taskRepository.findAll();
        double totalDurationSeconds = allTasks.stream()
                .filter(t -> t.getDuration() != null)
                .mapToDouble(Task::getDuration)
                .sum();

        List<Task> completedTasks = taskRepository.findAllCompleted();
        List<Double> processingTimes = completedTasks.stream()
                .filter(t -> t.getUpdatedAt() != null && t.getCreatedAt() != null)
                .map(t -> (double) (t.getUpdatedAt().getEpochSecond() - t.getCreatedAt().getEpochSecond()))
                .filter(s -> s > 0)
                .sorted()
                .toList();
        double avgProcessing = processingTimes.isEmpty() ? 0
                : processingTimes.stream().mapToDouble(d -> d).average().orElse(0);
        double p50Processing = percentile(processingTimes, 0.5);
        double p95Processing = percentile(processingTimes, 0.95);

        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("totalUsers", totalUsers);
        metrics.put("totalTasks", taskRepository.count());
        metrics.put("completedTasks", completed);
        metrics.put("failedTasks", failed);
        metrics.put("processingTasks", taskRepository.countByStatus("PROCESSING"));
        metrics.put("tasksToday", taskRepository.countByCreatedAtAfter(startOfToday));
        metrics.put("newUsersToday", userRepository.countByCreatedAtAfter(startOfToday));
        metrics.put("totalDurationMinutes", Math.round(totalDurationSeconds / 60.0));
        metrics.put("activeUsersToday", activeUsersToday);
        metrics.put("activeUsersMonth", activeUsersMonth);
        metrics.put("freeUsers", freeUsers);
        metrics.put("proUsers", proUsers);
        metrics.put("conversionRate", conversionRate);
        metrics.put("errorRate", errorRate);
        metrics.put("avgProcessingSeconds", (long) avgProcessing);
        metrics.put("p50ProcessingSeconds", (long) p50Processing);
        metrics.put("p95ProcessingSeconds", (long) p95Processing);
        metrics.put("mrr", proUsers * 9);
        return metrics;
    }

    private double percentile(List<Double> sorted, double p) {
        if (sorted.isEmpty()) return 0;
        int idx = (int) Math.ceil(p * sorted.size()) - 1;
        return sorted.get(Math.max(0, idx));
    }

    public Map<String, Object> getDailyStats(int days) {
        Instant since = LocalDate.now(ZoneOffset.UTC).minusDays(days - 1L)
                .atStartOfDay(ZoneOffset.UTC).toInstant();

        List<String> labels = new ArrayList<>();
        LocalDate cursor = LocalDate.now(ZoneOffset.UTC).minusDays(days - 1L);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        while (!cursor.isAfter(today)) {
            labels.add(cursor.format(DateTimeFormatter.ISO_LOCAL_DATE));
            cursor = cursor.plusDays(1);
        }

        Map<String, Long> regMap = toDateMap(userRepository.countByDaySince(since));
        Map<String, Long> taskMap = toDateMap(taskRepository.countByDaySince(since));
        Map<String, Long> failMap = toDateMap(taskRepository.countByDayAndStatusSince(since, "FAILED"));

        List<Long> registrations = labels.stream().map(d -> regMap.getOrDefault(d, 0L)).toList();
        List<Long> tasks = labels.stream().map(d -> taskMap.getOrDefault(d, 0L)).toList();
        List<Long> failed = labels.stream().map(d -> failMap.getOrDefault(d, 0L)).toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("labels", labels);
        result.put("registrations", registrations);
        result.put("tasks", tasks);
        result.put("failed", failed);
        return result;
    }

    public List<Map<String, Object>> getTopUsers(int limit) {
        Instant startOfMonth = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant();
        List<Object[]> rows = taskRepository.topUsersBySince(startOfMonth, limit);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("email", row[0]);
            m.put("userId", row[1]);
            m.put("taskCount", ((Number) row[2]).longValue());
            double durationSec = ((Number) row[3]).doubleValue();
            m.put("totalDurationMinutes", Math.round(durationSec / 60.0));
            result.add(m);
        }
        return result;
    }

    public List<Map<String, Object>> getNearLimitUsers() {
        Instant startOfMonth = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant();
        List<Object[]> rows = taskRepository.freeUsersNearLimit(startOfMonth);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("userId", row[0]);
            m.put("email", row[1]);
            m.put("monthlyCount", ((Number) row[2]).longValue());
            result.add(m);
        }
        return result;
    }

    private Map<String, Long> toDateMap(List<Object[]> rows) {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Object[] row : rows) {
            String day = row[0].toString();
            long cnt = ((Number) row[1]).longValue();
            map.put(day, cnt);
        }
        return map;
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
        m.put("displayName", task.getDisplayName());
        m.put("status", task.getStatus());
        m.put("progress", task.getProgress());
        m.put("duration", task.getDuration());
        m.put("userEmail", task.getUser() != null ? task.getUser().getEmail() : null);
        m.put("createdAt", task.getCreatedAt());
        return m;
    }

    @Transactional
    public void setBlocked(UUID userId, boolean blocked) {
        User user = userService.getUserById(userId);
        user.setBlocked(blocked);
        userRepository.save(user);
    }

    @Transactional
    public void overrideMonthlyLimit(UUID userId, Integer limit) {
        User user = userService.getUserById(userId);
        user.setMonthlyLimitOverride(limit);
        userRepository.save(user);
    }

    @Transactional
    public void retryTask(UUID taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        if ("PROCESSING".equals(task.getStatus())) {
            throw new IllegalStateException("Task is already processing");
        }
        task.setStatus("PROCESSING");
        task.setProgress(0);
        task.setUpdatedAt(Instant.now());
        taskRepository.save(task);
        if (task.getAudioPath() != null) {
            deepgramService.transcribe(task.getId(), task.getAudioPath());
        }
    }

    @Transactional
    public void cancelTask(UUID taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        task.setStatus("FAILED");
        task.setUpdatedAt(Instant.now());
        taskRepository.save(task);
    }

    public Map<String, Object> getConfig() {
        Map<String, Object> config = new LinkedHashMap<>();
        int limit = configFreeMonthlyLimit.get();
        config.put("freeMonthlyLimit", limit > 0 ? limit : subscriptionProperties.freeMonthlyLimit());
        config.put("registrationEnabled", registrationEnabled.get());
        return config;
    }

    public void updateConfig(Map<String, Object> body) {
        if (body.containsKey("freeMonthlyLimit")) {
            Object val = body.get("freeMonthlyLimit");
            if (val instanceof Number num && num.intValue() > 0) {
                configFreeMonthlyLimit.set(num.intValue());
            }
        }
        if (body.containsKey("registrationEnabled")) {
            Object val = body.get("registrationEnabled");
            if (val instanceof Boolean b) {
                registrationEnabled.set(b);
            }
        }
    }
}
