package com.pratham.orders.messaging;

/** Published when an order is saved. Inventory reserves stock for it. */
public record OrderPlacedEvent(Long orderId, String productCode, int quantity) {
}
