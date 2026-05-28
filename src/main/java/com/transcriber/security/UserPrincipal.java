package com.transcriber.security;

import java.util.UUID;

public record UserPrincipal(UUID userId, String email, String role, UUID sessionId) {}
