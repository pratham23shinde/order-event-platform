package com.pratham.inventory.service;

import com.pratham.inventory.domain.ProcessedReservation;
import com.pratham.inventory.domain.ProcessedReservationRepository;
import com.pratham.inventory.domain.StockItem;
import com.pratham.inventory.domain.StockItemRepository;
import com.pratham.inventory.messaging.OrderPlacedEvent;
import com.pratham.inventory.messaging.StockReservationResult;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class InventoryService {

    private final StockItemRepository stockItemRepository;
    private final ProcessedReservationRepository processedRepository;

    public InventoryService(StockItemRepository stockItemRepository,
                            ProcessedReservationRepository processedRepository) {
        this.stockItemRepository = stockItemRepository;
        this.processedRepository = processedRepository;
    }

    /** Reserves stock for an order exactly once, even if the same event is delivered twice. */
    @Transactional
    public StockReservationResult reserve(OrderPlacedEvent event) {
        Optional<ProcessedReservation> previous = processedRepository.findById(event.orderId());
        if (previous.isPresent()) {
            return previous.get().toResult();
        }

        boolean reserved;
        String reason = null;
        Optional<StockItem> item = stockItemRepository.findForUpdate(event.productCode());
        if (item.isEmpty()) {
            reserved = false;
            reason = "Unknown product";
        } else if (item.get().tryReserve(event.quantity())) {
            reserved = true;
        } else {
            reserved = false;
            reason = "Insufficient stock (" + item.get().getAvailable() + " left)";
        }

        processedRepository.save(new ProcessedReservation(event.orderId(), reserved, reason));
        return new StockReservationResult(event.orderId(), reserved, reason);
    }

    @Transactional(readOnly = true)
    public List<StockItem> listStock() {
        return stockItemRepository.findAll(Sort.by("productCode"));
    }
}
