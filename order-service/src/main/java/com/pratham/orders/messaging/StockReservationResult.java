package com.pratham.orders.messaging;

/** Sent back by inventory-service after it tries to reserve stock. */
public record StockReservationResult(Long orderId, boolean reserved, String reason) {
}
