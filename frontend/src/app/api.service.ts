import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateOrderRequest, Order, Product, StockItem } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  products(): Observable<Product[]> {
    return this.http.get<Product[]>('/api/products');
  }

  orders(): Observable<Order[]> {
    return this.http.get<Order[]>('/api/orders');
  }

  createOrder(body: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>('/api/orders', body);
  }

  inventory(): Observable<StockItem[]> {
    return this.http.get<StockItem[]>('/api/inventory');
  }
}
