package com.pratham.inventory.messaging;

/** Kafka topic names shared by all services. */
public final class Topics {

    public static final String ORDERS_PLACED = "orders.placed";
    public static final String STOCK_RESULTS = "inventory.stock-results";

    private Topics() {
    }
}
