package com.pratham.inventory.config;

import com.pratham.inventory.domain.StockItem;
import com.pratham.inventory.domain.StockItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/** Seeds starting stock on first run. MECH-KEYBOARD starts at 0 so you can see a rejected order. */
@Component
public class DataInitializer implements CommandLineRunner {

    private final StockItemRepository stockItemRepository;

    public DataInitializer(StockItemRepository stockItemRepository) {
        this.stockItemRepository = stockItemRepository;
    }

    @Override
    public void run(String... args) {
        if (stockItemRepository.count() > 0) {
            return;
        }
        stockItemRepository.saveAll(List.of(
                new StockItem("LAPTOP-PRO", 5),
                new StockItem("WIRELESS-MOUSE", 50),
                new StockItem("MECH-KEYBOARD", 0),
                new StockItem("USB-C-HUB", 10),
                new StockItem("MONITOR-27", 2)
        ));
    }
}
