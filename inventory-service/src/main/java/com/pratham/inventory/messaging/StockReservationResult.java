package com.pratham.inventory.messaging;

/** Sent back to order-service. Must match the order-service record's fields. */
public record StockReservationResult(Long orderId, boolean reserved, String reason) {
}
