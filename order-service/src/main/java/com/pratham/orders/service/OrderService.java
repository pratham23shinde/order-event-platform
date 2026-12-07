package com.pratham.orders.service;

import com.pratham.orders.domain.Order;
import com.pratham.orders.domain.OrderRepository;
import com.pratham.orders.domain.ProductRepository;
import com.pratham.orders.messaging.OrderPlacedEvent;
import com.pratham.orders.messaging.StockReservationResult;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orderRepository,
                        ProductRepository productRepository,
                        ApplicationEventPublisher events) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.events = events;
    }

    /** Saves the order as PENDING. The Kafka event is sent after commit by OrderEventPublisher. */
    @Transactional
    public Order createOrder(String productCode, int quantity) {
        productRepository.findByCode(productCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Unknown product: " + productCode));

        Order order = orderRepository.save(new Order(productCode, quantity));
        events.publishEvent(new OrderPlacedEvent(order.getId(), productCode, quantity));
        return order;
    }

    /** Applies inventory's answer. Ignored if the order is already final (duplicate messages are safe). */
    @Transactional
    public void applyStockResult(StockReservationResult result) {
        orderRepository.findById(result.orderId()).ifPresent(order -> {
            if (order.getStatus() == Order.Status.PENDING) {
                order.applyStockResult(result.reserved(), result.reason());
            }
        });
    }

    @Transactional(readOnly = true)
    public List<Order> listOrders() {
        return orderRepository.findAllByOrderByIdDesc();
    }

    @Transactional(readOnly = true)
    public Order getOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }
}
