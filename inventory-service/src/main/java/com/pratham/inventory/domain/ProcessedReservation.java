package com.pratham.inventory.domain;

import com.pratham.inventory.messaging.StockReservationResult;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Remembers each order's outcome so a redelivered Kafka message never reserves stock twice. */
@Entity
@Table(name = "processed_reservations")
public class ProcessedReservation {

    @Id
    private Long orderId;

    @Column(nullable = false)
    private boolean reserved;

    @Column(length = 255)
    private String reason;

    protected ProcessedReservation() {
        // required by JPA
    }

    public ProcessedReservation(Long orderId, boolean reserved, String reason) {
        this.orderId = orderId;
        this.reserved = reserved;
        this.reason = reason;
    }

    public StockReservationResult toResult() {
        return new StockReservationResult(orderId, reserved, reason);
    }
}
