package com.transcriber.service;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.DeletedAccount;
import com.transcriber.model.PlanConfig;
import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.DeletedAccountRepository;
import com.transcriber.repository.PlanConfigRepository;
import com.transcriber.repository.RefreshTokenRepository;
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
    private final DeletedAccountRepository deletedAccountRepository;
    private final PlanConfigRepository planConfigRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserService userService;
    private final DeepgramService deepgramService;
    private final SubscriptionProperties subscriptionProperties;

    private final AtomicBoolean registrationEnabled = new AtomicBoolean(true);

    public AdminService(UserRepository userRepository,
                        TaskRepository taskRepository,
                        SubscriptionRepository subscriptionRepository,
                        DeletedAccountRepository deletedAccountRepository,
                        PlanConfigRepository planConfigRepository,
                        RefreshTokenRepository refreshTokenRepository,
                        UserService userService,
                        DeepgramService deepgramService,
                        SubscriptionProperties subscriptionProperties) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.deletedAccountRepository = deletedAccountRepository;
        this.planConfigRepository = planConfigRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.userService = userService;
        this.deepgramService = deepgramService;
        this.subscriptionProperties = subscriptionProperties;
    }

    public boolean isRegistrationEnabled() {
        return registrationEnabled.get();
    }

    public Page<Map<String, Object>> listUsers(int page, int size, String search) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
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
        if ("ADMIN".equals(role)) {
            throw new IllegalArgumentException("Cannot promote users to admin role");
        }
        User user = userService.getUserById(userId);
        if ("ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException("Cannot change the role of an admin user");
        }
        user.setRole(role);
        userRepository.save(user);
        refreshTokenRepository.deleteByUser(user);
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
        User user = userService.getUserById(userId);
        if ("ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException("Cannot delete an admin user");
        }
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

        Double totalDurationRaw = taskRepository.sumAllDuration();
        double totalDurationSeconds = totalDurationRaw != null ? totalDurationRaw : 0.0;

        List<Object[]> ptStatsList = taskRepository.getProcessingTimeStats();
        double avgProcessing = 0, p50Processing = 0, p95Processing = 0;
        if (!ptStatsList.isEmpty()) {
            Object[] ptStats = ptStatsList.get(0);
            if (ptStats != null && ptStats[0] != null) {
                avgProcessing = ((Number) ptStats[0]).doubleValue();
                p50Processing = ptStats[1] != null ? ((Number) ptStats[1]).doubleValue() : 0;
                p95Processing = ptStats[2] != null ? ((Number) ptStats[2]).doubleValue() : 0;
            }
        }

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
        metrics.put("mrr", proUsers * 19);
        return metrics;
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
        Pageable pageable = PageRequest.of(page, Math.min(size, 100));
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
        config.put("registrationEnabled", registrationEnabled.get());
        return config;
    }

    public void updateConfig(Map<String, Object> body) {
        if (body.containsKey("registrationEnabled")) {
            Object val = body.get("registrationEnabled");
            if (val instanceof Boolean b) {
                registrationEnabled.set(b);
            }
        }
    }

    // ─── Plan config ──────────────────────────────────────────────────────────

    public List<Map<String, Object>> listPlanConfigs() {
        return planConfigRepository.findAllByOrderBySortOrderAsc().stream()
                .map(this::toPlanSummary)
                .toList();
    }

    public Map<String, Object> getPlanConfig(String planName) {
        PlanConfig config = planConfigRepository.findById(planName)
                .orElseThrow(() -> new IllegalArgumentException("Plan not found: " + planName));
        return toPlanSummary(config);
    }

    @Transactional
    public Map<String, Object> updatePlanConfig(String planName, Map<String, Object> body) {
        PlanConfig config = planConfigRepository.findById(planName)
                .orElseThrow(() -> new IllegalArgumentException("Plan not found: " + planName));
        if (body.containsKey("monthlyMinutes")) {
            config.setMonthlyMinutes(((Number) body.get("monthlyMinutes")).intValue());
        }
        if (body.containsKey("price")) {
            config.setPriceUsd(new java.math.BigDecimal(body.get("price").toString()));
        }
        if (body.containsKey("maxFileSizeMb")) {
            config.setMaxFileSizeMb(((Number) body.get("maxFileSizeMb")).intValue());
        }
        if (body.containsKey("prodamusPaymentLink")) {
            Object link = body.get("prodamusPaymentLink");
            config.setProdamusPaymentLink(link != null ? link.toString() : null);
        }
        planConfigRepository.save(config);
        return toPlanSummary(config);
    }

    private Map<String, Object> toPlanSummary(PlanConfig config) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", config.getPlanName());
        m.put("name", config.getDisplayName());
        m.put("price", config.getPriceUsd());
        m.put("monthlyMinutes", config.getMonthlyMinutes());
        m.put("maxFileSizeMb", config.getMaxFileSizeMb());
        m.put("prodamusPaymentLink", config.getProdamusPaymentLink());
        m.put("sortOrder", config.getSortOrder());
        return m;
    }

    // ─── Deleted accounts ─────────────────────────────────────────────────────

    public Page<Map<String, Object>> listDeletedUsers(int page, int size, String search) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "deletedAt"));
        Page<DeletedAccount> records = (search != null && !search.isBlank())
                ? deletedAccountRepository.findByEmailContainingIgnoreCase(search, pageable)
                : deletedAccountRepository.findAll(pageable);
        return records.map(this::toDeletedAccountSummary);
    }

    private Map<String, Object> toDeletedAccountSummary(DeletedAccount da) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("email", da.getEmail());
        m.put("deletedAt", da.getDeletedAt());
        m.put("permanentlyBanned", da.isPermanentlyBanned());
        m.put("banReason", da.getBanReason());
        m.put("previousPlan", da.getPreviousPlan());
        m.put("lifetimeTaskCount", da.getLifetimeTaskCount());
        return m;
    }

    @Transactional
    public void restoreDeletedUser(String email) {
        DeletedAccount da = deletedAccountRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("No deleted account found for: " + email));
        deletedAccountRepository.delete(da);
    }

    @Transactional
    public void banEmail(String email, String reason) {
        DeletedAccount da = deletedAccountRepository.findByEmail(email).orElseGet(() -> {
            DeletedAccount newDa = new DeletedAccount();
            newDa.setEmail(email);
            return newDa;
        });
        da.setPermanentlyBanned(true);
        da.setBanReason(reason != null ? reason : "Banned by admin");
        deletedAccountRepository.save(da);
    }

    @Transactional
    public void removeEmailBan(String email) {
        DeletedAccount da = deletedAccountRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("No deleted account found for: " + email));
        da.setPermanentlyBanned(false);
        da.setBanReason(null);
        deletedAccountRepository.save(da);
    }
}
