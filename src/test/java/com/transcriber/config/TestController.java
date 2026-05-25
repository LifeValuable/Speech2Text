package com.transcriber.config;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {
    @GetMapping("/api/user/profile")
    public String userProfile() {
        return "profile";
    }

    @GetMapping("/api/tasks/public")
    public String publicTask() {
        return "public";
    }
}   