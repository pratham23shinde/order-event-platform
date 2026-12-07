package com.pratham.inventory.messaging;

import com.pratham.inventory.service.InventoryService;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class OrderPlacedListener {

    private final InventoryService inventoryService;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    public OrderPlacedListener(InventoryService inventoryService, KafkaTemplate<String, Object> kafkaTemplate) {
        this.inventoryService = inventoryService;
        this.kafkaTemplate = kafkaTemplate;
    }

    @KafkaListener(topics = Topics.ORDERS_PLACED)
    public void onOrderPlaced(OrderPlacedEvent event) {
        // reserve() commits before it returns, so the result is only published once it is saved
        StockReservationResult result = inventoryService.reserve(event);
        kafkaTemplate.send(Topics.STOCK_RESULTS, String.valueOf(result.orderId()), result);
    }
}
