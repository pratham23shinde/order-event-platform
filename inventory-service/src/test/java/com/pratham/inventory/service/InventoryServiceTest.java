package com.pratham.inventory.service;

import com.pratham.inventory.domain.ProcessedReservation;
import com.pratham.inventory.domain.ProcessedReservationRepository;
import com.pratham.inventory.domain.StockItem;
import com.pratham.inventory.domain.StockItemRepository;
import com.pratham.inventory.messaging.OrderPlacedEvent;
import com.pratham.inventory.messaging.StockReservationResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    @Mock StockItemRepository stockItemRepository;
    @Mock ProcessedReservationRepository processedRepository;
    @InjectMocks InventoryService inventoryService;

    @Test
    void reserve_takesStockWhenAvailable() {
        StockItem item = new StockItem("WIRELESS-MOUSE", 5);
        when(processedRepository.findById(1L)).thenReturn(Optional.empty());
        when(stockItemRepository.findForUpdate("WIRELESS-MOUSE")).thenReturn(Optional.of(item));

        StockReservationResult result = inventoryService.reserve(new OrderPlacedEvent(1L, "WIRELESS-MOUSE", 3));

        assertTrue(result.reserved());
        assertEquals(2, item.getAvailable());
        verify(processedRepository).save(any(ProcessedReservation.class));
    }

    @Test
    void reserve_rejectsWhenNotEnoughStock() {
        StockItem item = new StockItem("MONITOR-27", 2);
        when(processedRepository.findById(2L)).thenReturn(Optional.empty());
        when(stockItemRepository.findForUpdate("MONITOR-27")).thenReturn(Optional.of(item));

        StockReservationResult result = inventoryService.reserve(new OrderPlacedEvent(2L, "MONITOR-27", 3));

        assertFalse(result.reserved());
        assertEquals(2, item.getAvailable());
    }

    @Test
    void reserve_isIdempotentForRedeliveredEvents() {
        when(processedRepository.findById(3L)).thenReturn(Optional.of(new ProcessedReservation(3L, true, null)));

        StockReservationResult result = inventoryService.reserve(new OrderPlacedEvent(3L, "USB-C-HUB", 1));

        assertTrue(result.reserved());
        verify(stockItemRepository, never()).findForUpdate(anyString());
    }
}
