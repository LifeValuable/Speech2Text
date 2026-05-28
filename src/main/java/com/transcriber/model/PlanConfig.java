package com.transcriber.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "plan_configs")
@Getter
@Setter
public class PlanConfig {

    @Id
    @Column(name = "plan_name")
    private String planName;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "price_usd", nullable = false)
    private BigDecimal priceUsd = BigDecimal.ZERO;

    @Column(name = "monthly_minutes", nullable = false)
    private int monthlyMinutes = 30;

    @Column(name = "max_file_size_mb", nullable = false)
    private int maxFileSizeMb = 100;

    @Column(name = "prodamus_payment_link")
    private String prodamusPaymentLink;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;
}
