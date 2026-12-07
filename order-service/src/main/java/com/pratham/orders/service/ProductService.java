package com.pratham.orders.service;

import com.pratham.orders.domain.ProductRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    /** Serializable because Redis stores cache values with Java serialization. */
    public record ProductResponse(String code, String name, BigDecimal price) implements Serializable {
    }

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Cacheable("products")
    public List<ProductResponse> listProducts() {
        return productRepository.findAll(Sort.by("code")).stream()
                .map(p -> new ProductResponse(p.getCode(), p.getName(), p.getPrice()))
                .toList();
    }
}
