package com.pratham.orders.messaging;

import com.pratham.orders.service.OrderService;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class StockResultListener {

    private final OrderService orderService;

    public StockResultListener(OrderService orderService) {
        this.orderService = orderService;
    }

    @KafkaListener(topics = Topics.STOCK_RESULTS)
    public void onStockResult(StockReservationResult result) {
        orderService.applyStockResult(result);
    }
}
