package com.transcriber.service;

import com.transcriber.model.PlanConfig;
import com.transcriber.model.User;
import com.transcriber.repository.PlanConfigRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PlanConfigService {

    private final PlanConfigRepository planConfigRepository;

    public PlanConfigService(PlanConfigRepository planConfigRepository) {
        this.planConfigRepository = planConfigRepository;
    }

    public List<PlanConfig> getAllPlans() {
        return planConfigRepository.findAllByOrderBySortOrderAsc();
    }

    public Optional<PlanConfig> getPlan(String planName) {
        return planConfigRepository.findById(planName);
    }

    /** Monthly minutes limit for a given plan. 0 = unlimited. */
    public int getMonthlyMinutes(String planName) {
        return planConfigRepository.findById(planName)
                .map(PlanConfig::getMonthlyMinutes)
                .orElse(0);
    }

    /** Effective monthly minutes for a user, respecting admin override. */
    public int getEffectiveMinutesLimit(User user) {
        if (user.getMonthlyLimitOverride() != null) {
            return user.getMonthlyLimitOverride();
        }
        String planName = user.getSubscription() != null
                ? user.getSubscription().getPlan()
                : "FREE";
        return getMonthlyMinutes(planName);
    }
}
