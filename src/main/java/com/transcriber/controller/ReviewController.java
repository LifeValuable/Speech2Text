package com.transcriber.controller;

import com.transcriber.model.Review;
import com.transcriber.repository.ReviewRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.UserPrincipal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public ReviewController(ReviewRepository reviewRepository, UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<?> submitReview(
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));
        }

        String reviewBody = body.get("body");
        if (reviewBody == null || reviewBody.isBlank() || reviewBody.length() > 2000) {
            return ResponseEntity.badRequest().body(Map.of("error", "Review text is required and must be under 2000 characters"));
        }

        return userRepository.findById(principal.userId()).map(user -> {
            Review review = new Review();
            review.setUser(user);
            review.setBody(reviewBody.trim());
            review.setAuthorName(user.getName() != null && !user.getName().isBlank() ? user.getName() : user.getEmail().split("@")[0]);
            review.setAuthorEmail(user.getEmail());
            review.setAuthorEmailDisplay(maskEmail(user.getEmail()));
            review.setStatus("PENDING");
            reviewRepository.save(review);
            return ResponseEntity.ok(Map.of("message", "Thank you! Your review has been submitted and is pending approval."));
        }).orElse(ResponseEntity.status(404).body(Map.of("error", "User not found")));
    }

    @GetMapping("/approved")
    public ResponseEntity<?> getApproved(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by("createdAt").descending());
        Page<Review> pageResult = reviewRepository.findByStatusOrderByCreatedAtDesc("APPROVED", pageable);

        List<Map<String, Object>> items = pageResult.getContent().stream().map(this::toPublicDto).toList();
        return ResponseEntity.ok(Map.of(
                "content", items,
                "totalElements", pageResult.getTotalElements(),
                "totalPages", pageResult.getTotalPages()
        ));
    }

    @GetMapping("/random")
    public ResponseEntity<?> getRandom(@RequestParam(defaultValue = "3") int limit) {
        List<Review> reviews = reviewRepository.findRandomApproved(Math.min(limit, 6));
        return ResponseEntity.ok(reviews.stream().map(this::toPublicDto).toList());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> adminList(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {

        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("createdAt").descending());
        Page<Review> pageResult = (status != null && !status.isBlank())
                ? reviewRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : reviewRepository.findAllByOrderByCreatedAtDesc(pageable);

        List<Map<String, Object>> items = pageResult.getContent().stream().map(r -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("authorName", r.getAuthorName());
            m.put("authorEmail", r.getAuthorEmail());
            m.put("authorEmailDisplay", r.getAuthorEmailDisplay());
            m.put("body", r.getBody());
            m.put("status", r.getStatus());
            m.put("createdAt", r.getCreatedAt());
            if (r.getUser() != null) m.put("userId", r.getUser().getId());
            return m;
        }).toList();

        return ResponseEntity.ok(Map.of(
                "content", items,
                "totalElements", pageResult.getTotalElements(),
                "totalPages", pageResult.getTotalPages()
        ));
    }

    @PatchMapping("/admin/{reviewId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateStatus(@PathVariable UUID reviewId, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (status == null || (!status.equals("PENDING") && !status.equals("APPROVED") && !status.equals("REJECTED"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid status: must be PENDING, APPROVED, or REJECTED"));
        }
        return reviewRepository.findById(reviewId).map(r -> {
            r.setStatus(status);
            reviewRepository.save(r);
            return ResponseEntity.ok(Map.of("status", status));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/admin/{reviewId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteReview(@PathVariable UUID reviewId) {
        return reviewRepository.findById(reviewId).map(r -> {
            reviewRepository.delete(r);
            return ResponseEntity.ok(Map.of("message", "Review deleted"));
        }).orElse(ResponseEntity.notFound().build());
    }

    private Map<String, Object> toPublicDto(Review r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("authorName", r.getAuthorName());
        m.put("authorEmailDisplay", r.getAuthorEmailDisplay());
        m.put("body", r.getBody());
        m.put("createdAt", r.getCreatedAt());
        return m;
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return email;
        String[] parts = email.split("@");
        String local = parts[0];
        String domain = parts[1];
        if (local.length() <= 2) return local + "@" + domain;
        return local.charAt(0) + "*".repeat(Math.min(local.length() - 2, 4)) + local.charAt(local.length() - 1) + "@" + domain;
    }
}
