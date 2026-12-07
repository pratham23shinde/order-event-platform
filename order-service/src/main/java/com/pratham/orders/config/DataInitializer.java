package com.pratham.orders.config;

import com.pratham.orders.domain.Product;
import com.pratham.orders.domain.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/** Seeds the product catalog on first startup so the demo works out of the box. */
@Component
public class DataInitializer implements CommandLineRunner {

    private final ProductRepository productRepository;

    public DataInitializer(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }
        productRepository.saveAll(List.of(
                new Product("LAPTOP-PRO", "Laptop Pro 14", new BigDecimal("1299.00")),
                new Product("WIRELESS-MOUSE", "Wireless Mouse", new BigDecimal("29.99")),
                new Product("MECH-KEYBOARD", "Mechanical Keyboard", new BigDecimal("89.50")),
                new Product("USB-C-HUB", "USB-C Hub 7-in-1", new BigDecimal("45.00")),
                new Product("MONITOR-27", "27\" 4K Monitor", new BigDecimal("329.00"))
        ));
    }
}
