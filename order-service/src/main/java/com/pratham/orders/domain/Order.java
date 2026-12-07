package com.pratham.orders.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "customer_orders")
public class Order {

    public enum Status { PENDING, CONFIRMED, REJECTED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String productCode;

    @Column(nullable = false)
    private int quantity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    @Column(length = 255)
    private String reason;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected Order() {
        // required by JPA
    }

    public Order(String productCode, int quantity) {
        this.productCode = productCode;
        this.quantity = quantity;
    }

    /** Called when inventory answers. Only the first answer counts. */
    public void applyStockResult(boolean reserved, String reason) {
        this.status = reserved ? Status.CONFIRMED : Status.REJECTED;
        this.reason = reason;
    }

    public Long getId() { return id; }
    public String getProductCode() { return productCode; }
    public int getQuantity() { return quantity; }
    public Status getStatus() { return status; }
    public String getReason() { return reason; }
    public Instant getCreatedAt() { return createdAt; }
}
