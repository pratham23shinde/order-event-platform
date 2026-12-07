package com.pratham.inventory.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "stock_items")
public class StockItem {

    @Id
    @Column(length = 50)
    private String productCode;

    @Column(nullable = false)
    private int available;

    protected StockItem() {
        // required by JPA
    }

    public StockItem(String productCode, int available) {
        this.productCode = productCode;
        this.available = available;
    }

    /** Takes the quantity out of stock if enough is available. */
    public boolean tryReserve(int quantity) {
        if (available < quantity) {
            return false;
        }
        available -= quantity;
        return true;
    }

    public String getProductCode() { return productCode; }
    public int getAvailable() { return available; }
}
