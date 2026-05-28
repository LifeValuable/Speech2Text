package com.transcriber.controller;

import com.transcriber.model.BugReport;
import com.transcriber.model.User;
import com.transcriber.repository.BugReportRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.UserPrincipal;
import com.transcriber.service.EmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api")
public class BugReportController {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/png", "image/gif", "image/webp"
    );
    private static final long MAX_SCREENSHOT_SIZE = 10 * 1024 * 1024; // 10 MB

    private final BugReportRepository bugReportRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    @Value("${app.admin-email:}")
    private String adminEmail;

    @Value("${app.screenshot-upload-dir:/app/uploads/screenshots}")
    private String screenshotDir;

    public BugReportController(BugReportRepository bugReportRepository,
                                UserRepository userRepository,
                                EmailService emailService) {
        this.bugReportRepository = bugReportRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @PostMapping(value = "/reports", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> submitReport(
            @RequestParam("subject") String subject,
            @RequestParam("body") String body,
            @RequestParam(value = "contactEmail", required = false) String contactEmail,
            @RequestParam(value = "screenshot", required = false) MultipartFile screenshot,
            @AuthenticationPrincipal UserPrincipal principal) {

        if (subject == null || subject.isBlank() || subject.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Subject is required and must be under 255 characters"));
        }
        if (body == null || body.isBlank() || body.length() > 5000) {
            return ResponseEntity.badRequest().body(Map.of("error", "Body is required and must be under 5000 characters"));
        }
        if (contactEmail != null && contactEmail.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Contact email is too long"));
        }

        BugReport report = new BugReport();
        report.setSubject(subject.trim());
        report.setBody(body.trim());
        if (contactEmail != null && !contactEmail.isBlank()) {
            report.setContactEmail(contactEmail.trim());
        }

        if (principal != null) {
            userRepository.findById(principal.userId()).ifPresent(report::setUser);
        }

        if (screenshot != null && !screenshot.isEmpty()) {
            String savedPath = saveScreenshot(screenshot);
            if (savedPath == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid screenshot: only JPEG/PNG/GIF/WEBP up to 10 MB are allowed"));
            }
            report.setScreenshotPath(savedPath);
        }

        BugReport saved = bugReportRepository.save(report);

        if (adminEmail != null && !adminEmail.isBlank()) {
            try {
                emailService.sendBugReportAlertEmail(adminEmail, saved.getId().toString(), saved.getSubject(), saved.getContactEmail());
            } catch (Exception e) {
                log.warn("Failed to send bug report alert email: {}", e.getMessage());
            }
        }

        return ResponseEntity.ok(Map.of("id", saved.getId(), "message", "Bug report submitted. Thank you!"));
    }

    @GetMapping("/admin/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> listReports(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {

        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending());
        Page<BugReport> pageResult = (status != null && !status.isBlank())
                ? bugReportRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : bugReportRepository.findAllByOrderByCreatedAtDesc(pageable);

        List<Map<String, Object>> items = pageResult.getContent().stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("subject", r.getSubject());
            m.put("body", r.getBody());
            m.put("contactEmail", r.getContactEmail());
            m.put("status", r.getStatus());
            m.put("createdAt", r.getCreatedAt());
            m.put("hasScreenshot", r.getScreenshotPath() != null);
            if (r.getUser() != null) {
                m.put("userId", r.getUser().getId());
                m.put("userEmail", r.getUser().getEmail());
            }
            return m;
        }).toList();

        return ResponseEntity.ok(Map.of(
                "content", items,
                "totalElements", pageResult.getTotalElements(),
                "totalPages", pageResult.getTotalPages(),
                "page", page
        ));
    }

    @PatchMapping("/admin/reports/{reportId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateStatus(@PathVariable UUID reportId, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (status == null || (!status.equals("NEW") && !status.equals("IN_PROGRESS") && !status.equals("RESOLVED") && !status.equals("CLOSED"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid status"));
        }
        return bugReportRepository.findById(reportId).map(r -> {
            r.setStatus(status);
            bugReportRepository.save(r);
            return ResponseEntity.ok(Map.of("status", status));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/admin/reports/{reportId}/screenshot")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Resource> getScreenshot(@PathVariable UUID reportId) {
        var opt = bugReportRepository.findById(reportId);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        BugReport r = opt.get();
        if (r.getScreenshotPath() == null) return ResponseEntity.notFound().build();
        File file = new File(r.getScreenshotPath());
        if (!file.exists()) return ResponseEntity.notFound().build();
        Resource resource = new FileSystemResource(file);
        String contentType = "image/jpeg";
        try { contentType = Files.probeContentType(file.toPath()); } catch (IOException ignored) {}
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"screenshot\"")
                .contentType(MediaType.parseMediaType(contentType != null ? contentType : "image/jpeg"))
                .body(resource);
    }

    private String saveScreenshot(MultipartFile file) {
        if (file.getSize() > MAX_SCREENSHOT_SIZE) return null;
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_IMAGE_TYPES.contains(contentType)) return null;

        String ext = switch (contentType) {
            case "image/png" -> ".png";
            case "image/gif" -> ".gif";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };

        try {
            Path dir = Paths.get(screenshotDir);
            Files.createDirectories(dir);
            String filename = UUID.randomUUID() + ext;
            Path dest = dir.resolve(filename);
            file.transferTo(dest.toFile());
            return dest.toString();
        } catch (IOException e) {
            log.error("Failed to save screenshot: {}", e.getMessage());
            return null;
        }
    }
}
