package com.pratham.inventory.messaging;

/** Sent by order-service when an order is saved. Must match the order-service record's fields. */
public record OrderPlacedEvent(Long orderId, String productCode, int quantity) {
}
