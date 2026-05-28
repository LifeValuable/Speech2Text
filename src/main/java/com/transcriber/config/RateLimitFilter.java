package com.transcriber.config;

import io.github.bucket4j.Bucket;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Refill;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Slf4j
@Component
public class RateLimitFilter implements Filter {

    // upload: 5 per hour per IP
    private final ConcurrentMap<String, Bucket> uploadBuckets = new ConcurrentHashMap<>();
    // login: 10 attempts per 15 minutes per IP
    private final ConcurrentMap<String, Bucket> loginBuckets = new ConcurrentHashMap<>();
    // transcript save: 10 per minute per IP
    private final ConcurrentMap<String, Bucket> saveBuckets = new ConcurrentHashMap<>();
    // register: 5 per hour per IP
    private final ConcurrentMap<String, Bucket> registerBuckets = new ConcurrentHashMap<>();
    // forgot-password: 5 per 15 minutes per IP
    private final ConcurrentMap<String, Bucket> forgotPasswordBuckets = new ConcurrentHashMap<>();
    // bug reports: 3 per hour per IP
    private final ConcurrentMap<String, Bucket> reportBuckets = new ConcurrentHashMap<>();
    // reviews: 2 per day per IP
    private final ConcurrentMap<String, Bucket> reviewBuckets = new ConcurrentHashMap<>();

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;
        String uri = httpRequest.getRequestURI();
        String method = httpRequest.getMethod();

        if ("/api/auth/register".equals(uri) && "POST".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = registerBuckets.computeIfAbsent(clientIp, k -> createRegisterBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Register rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many registration attempts. Please try again later.\"}");
                return;
            }
        } else if ("/api/auth/forgot-password".equals(uri) && "POST".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = forgotPasswordBuckets.computeIfAbsent(clientIp, k -> createForgotPasswordBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Forgot-password rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many password reset requests. Please try again later.\"}");
                return;
            }
        } else if ("/api/reports".equals(uri) && "POST".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = reportBuckets.computeIfAbsent(clientIp, k -> createReportBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Bug report rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many bug reports. Please try again later.\"}");
                return;
            }
        } else if ("/api/reviews".equals(uri) && "POST".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = reviewBuckets.computeIfAbsent(clientIp, k -> createReviewBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Review rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"You can only submit one review per day.\"}");
                return;
            }
        } else if ("/api/auth/login".equals(uri) && "POST".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = loginBuckets.computeIfAbsent(clientIp, k -> createLoginBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Login rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many login attempts. Please try again later.\"}");
                return;
            }
        } else if (uri.matches("/api/tasks/[^/]+/transcript") && "PUT".equalsIgnoreCase(method)) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = saveBuckets.computeIfAbsent(clientIp, k -> createSaveBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Transcript save rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many save requests. Please wait before saving again.\"}");
                return;
            }
        } else if (uri.startsWith("/api/tasks") && "POST".equalsIgnoreCase(method) && !uri.contains("/share") && !uri.contains("/retry") && !uri.contains("/cancel")) {
            String clientIp = getClientIp(httpRequest);
            Bucket bucket = uploadBuckets.computeIfAbsent(clientIp, k -> createUploadBucket());
            if (!bucket.tryConsume(1)) {
                log.warn("Upload rate limit exceeded for IP {}", clientIp);
                httpResponse.setContentType("application/json");
                httpResponse.setStatus(429);
                httpResponse.getWriter().write("{\"error\":\"Too many requests. Try again later.\"}");
                return;
            }
        }

        chain.doFilter(request, response);
    }

    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private Bucket createUploadBucket() {
        Bandwidth limit = Bandwidth.classic(5, Refill.intervally(5, Duration.ofHours(1)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createLoginBucket() {
        Bandwidth limit = Bandwidth.classic(10, Refill.intervally(10, Duration.ofMinutes(15)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createSaveBucket() {
        Bandwidth limit = Bandwidth.classic(10, Refill.intervally(10, Duration.ofMinutes(1)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createRegisterBucket() {
        Bandwidth limit = Bandwidth.classic(5, Refill.intervally(5, Duration.ofHours(1)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createForgotPasswordBucket() {
        Bandwidth limit = Bandwidth.classic(5, Refill.intervally(5, Duration.ofMinutes(15)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createReportBucket() {
        Bandwidth limit = Bandwidth.classic(3, Refill.intervally(3, Duration.ofHours(1)));
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createReviewBucket() {
        Bandwidth limit = Bandwidth.classic(2, Refill.intervally(2, Duration.ofDays(1)));
        return Bucket.builder().addLimit(limit).build();
    }
}
