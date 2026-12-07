import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import { Order, Product, StockItem } from './models';

@Component({
  selector: 'app-root',
  imports: [FormsModule, CurrencyPipe, DatePipe],
  template: `
    <main>
      <header>
        <h1>Order Event Platform</h1>
        <p class="sub">
          Orders are published to Kafka, the inventory service reserves stock, and the result comes back.
          Statuses refresh every 2 seconds.
        </p>
      </header>

      <section class="card">
        <div class="toolbar">
          <h2>Products</h2>
          <label>
            Quantity
            <input type="number" min="1" max="100"
                   [ngModel]="quantity()" (ngModelChange)="quantity.set($event)">
          </label>
        </div>

        @if (products().length === 0) {
          <p class="muted">No products loaded.</p>
        }

        <div class="grid">
          @for (p of products(); track p.code) {
            <article class="product">
              <h3>{{ p.name }}</h3>
              <span class="muted">{{ p.code }}</span>
              <span class="price">{{ p.price | currency }}</span>
              <button type="button" (click)="order(p)">Order</button>
            </article>
          }
        </div>
      </section>

      @if (message()) { <p class="notice">{{ message() }}</p> }
      @if (error()) { <p class="error">{{ error() }}</p> }

      <section class="card">
        <h2>Orders</h2>
        @if (orders().length === 0) {
          <p class="muted">No orders yet. Place one above.</p>
        } @else {
          <table>
            <thead>
              <tr>
                <th>#</th><th>Product</th><th>Qty</th><th>Status</th><th>Reason</th><th>Placed</th>
              </tr>
            </thead>
            <tbody>
              @for (o of orders(); track o.id) {
                <tr>
                  <td>{{ o.id }}</td>
                  <td>{{ o.productCode }}</td>
                  <td>{{ o.quantity }}</td>
                  <td><span [class]="badgeClass(o.status)">{{ o.status }}</span></td>
                  <td>{{ o.reason ?? '-' }}</td>
                  <td>{{ o.createdAt | date: 'shortTime' }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>

      <section class="card">
        <h2>Inventory</h2>
        <table>
          <thead>
            <tr><th>Product</th><th>Available</th></tr>
          </thead>
          <tbody>
            @for (s of stock(); track s.productCode) {
              <tr>
                <td>{{ s.productCode }}</td>
                <td>{{ s.available }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    </main>
  `,
})
export class App implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private pollHandle: ReturnType<typeof setInterval> | undefined;

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly stock = signal<StockItem[]>([]);
  readonly quantity = signal(1);
  readonly message = signal('');
  readonly error = signal('');

  ngOnInit(): void {
    this.api.products().subscribe({
      next: (list) => this.products.set(list),
      error: () => this.error.set('Could not load products. Is the backend running?'),
    });
    this.refresh();
    this.pollHandle = setInterval(() => this.refresh(), 2000);
  }

  ngOnDestroy(): void {
    if (this.pollHandle !== undefined) {
      clearInterval(this.pollHandle);
    }
  }

  order(product: Product): void {
    this.message.set('');
    this.error.set('');
    this.api.createOrder({ productCode: product.code, quantity: this.quantity() }).subscribe({
      next: (created) => {
        this.message.set(`Order #${created.id} placed for ${created.quantity} x ${product.name}. Waiting for inventory...`);
        this.refresh();
      },
      error: (err) => this.error.set(err?.error?.message ?? 'Order failed.'),
    });
  }

  badgeClass(status: string): string {
    return 'badge ' + status.toLowerCase();
  }

  private refresh(): void {
    this.api.orders().subscribe({ next: (list) => this.orders.set(list), error: () => {} });
    this.api.inventory().subscribe({ next: (list) => this.stock.set(list), error: () => {} });
  }
}
