package com.pratham.inventory.web;

import com.pratham.inventory.service.InventoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    public record StockResponse(String productCode, int available) {
    }

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public List<StockResponse> list() {
        return inventoryService.listStock().stream()
                .map(s -> new StockResponse(s.getProductCode(), s.getAvailable()))
                .toList();
    }
}
