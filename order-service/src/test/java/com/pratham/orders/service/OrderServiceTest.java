package com.pratham.orders.service;

import com.pratham.orders.domain.Order;
import com.pratham.orders.domain.OrderRepository;
import com.pratham.orders.domain.Product;
import com.pratham.orders.domain.ProductRepository;
import com.pratham.orders.messaging.OrderPlacedEvent;
import com.pratham.orders.messaging.StockReservationResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock OrderRepository orderRepository;
    @Mock ProductRepository productRepository;
    @Mock ApplicationEventPublisher events;
    @InjectMocks OrderService orderService;

    @Test
    void createOrder_rejectsUnknownProduct() {
        when(productRepository.findByCode("NOPE")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> orderService.createOrder("NOPE", 1));
        verifyNoInteractions(events);
    }

    @Test
    void createOrder_savesPendingOrderAndPublishesEvent() {
        when(productRepository.findByCode("LAPTOP-PRO"))
                .thenReturn(Optional.of(new Product("LAPTOP-PRO", "Laptop", BigDecimal.ONE)));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        Order order = orderService.createOrder("LAPTOP-PRO", 2);

        assertEquals(Order.Status.PENDING, order.getStatus());
        verify(events).publishEvent(new OrderPlacedEvent(null, "LAPTOP-PRO", 2));
    }

    @Test
    void applyStockResult_confirmsPendingOrder() {
        Order order = new Order("WIRELESS-MOUSE", 1);
        when(orderRepository.findById(7L)).thenReturn(Optional.of(order));

        orderService.applyStockResult(new StockReservationResult(7L, true, null));

        assertEquals(Order.Status.CONFIRMED, order.getStatus());
    }

    @Test
    void applyStockResult_ignoresOrderThatIsAlreadyFinal() {
        Order order = new Order("MECH-KEYBOARD", 1);
        order.applyStockResult(false, "Insufficient stock");
        when(orderRepository.findById(8L)).thenReturn(Optional.of(order));

        orderService.applyStockResult(new StockReservationResult(8L, true, null));

        assertEquals(Order.Status.REJECTED, order.getStatus());
    }
}
