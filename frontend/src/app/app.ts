import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import { Order, Product, StockItem } from './models';

/** Visual identity for each product pin (no image hosting needed). */
const LOOK: Record<string, { emoji: string; from: string; to: string }> = {
  'LAPTOP-PRO': { emoji: '💻', from: '#6366f1', to: '#a855f7' },
  'WIRELESS-MOUSE': { emoji: '🖱️', from: '#06b6d4', to: '#3b82f6' },
  'MECH-KEYBOARD': { emoji: '⌨️', from: '#f97316', to: '#ec4899' },
  'USB-C-HUB': { emoji: '🔌', from: '#22c55e', to: '#14b8a6' },
  'MONITOR-27': { emoji: '🖥️', from: '#ef4444', to: '#f59e0b' },
};
const FALLBACK = { emoji: '🛍️', from: '#64748b', to: '#334155' };

@Component({
  selector: 'app-root',
  imports: [FormsModule, CurrencyPipe, DatePipe],
  template: `
    <header class="topbar">
      <div class="brand">
        <span class="logo">S</span>
        <span class="brand-name">Shelf</span>
      </div>
      <input class="search" type="search" placeholder="Search products"
             [ngModel]="query()" (ngModelChange)="query.set($event)">
      <label class="qty">
        Qty
        <input type="number" min="1" max="100"
               [ngModel]="quantity()" (ngModelChange)="quantity.set($event)">
      </label>
    </header>

    <main>
      @if (message()) {
        <div class="toast ok">{{ message() }}</div>
      }
      @if (error()) {
        <div class="toast bad">{{ error() }}</div>
      }

      <section>
        <h2 class="section-title">Discover</h2>

        @if (filtered().length === 0) {
          <p class="empty">Nothing matches "{{ query() }}".</p>
        }

        <div class="masonry">
          @for (p of filtered(); track p.code; let i = $index) {
            <article class="pin">
              <div class="pin-hero"
                   [style.height.px]="170 + (i % 3) * 45"
                   [style.background]="gradient(p.code)">
                <span class="pin-emoji">{{ emoji(p.code) }}</span>
                @if (stockFor(p.code) === 0) {
                  <span class="chip sold">Sold out</span>
                } @else if (stockFor(p.code) !== null) {
                  <span class="chip">{{ stockFor(p.code) }} left</span>
                }
              </div>
              <div class="pin-body">
                <h3>{{ p.name }}</h3>
                <p class="muted">{{ p.code }}</p>
                <div class="pin-foot">
                  <span class="price">{{ p.price | currency }}</span>
                  <button type="button" class="order-btn" (click)="order(p)">Order</button>
                </div>
              </div>
            </article>
          }
        </div>
      </section>

      <section>
        <h2 class="section-title">Your orders</h2>

        @if (orders().length === 0) {
          <p class="empty">No orders yet. Pick something from the board.</p>
        }

        <div class="order-grid">
          @for (o of orders(); track o.id) {
            <article class="order-card">
              <div class="order-top">
                <span class="order-emoji" [style.background]="gradient(o.productCode)">{{ emoji(o.productCode) }}</span>
                <div>
                  <strong>Order #{{ o.id }}</strong>
                  <div class="muted">{{ o.quantity }} × {{ o.productCode }}</div>
                </div>
                <span [class]="badgeClass(o.status)">{{ o.status }}</span>
              </div>
              @if (o.reason) {
                <p class="reason">{{ o.reason }}</p>
              }
              <p class="muted small">{{ o.createdAt | date: 'shortTime' }}</p>
            </article>
          }
        </div>
      </section>

      <section>
        <h2 class="section-title">Stock</h2>
        <div class="stock-row">
          @for (s of stock(); track s.productCode) {
            <span class="stock-chip" [class.out]="s.available === 0">
              {{ s.productCode }} <b>{{ s.available }}</b>
            </span>
          }
        </div>
      </section>
    </main>
  `,
  styles: [`
    .topbar {
      position: sticky; top: 0; z-index: 10;
      display: flex; align-items: center; gap: 16px;
      padding: 12px 20px; background: #fff;
      box-shadow: 0 1px 2px rgba(0,0,0,.08);
    }
    .brand { display: flex; align-items: center; gap: 8px; }
    .logo {
      width: 36px; height: 36px; border-radius: 50%;
      background: #e60023; color: #fff; font-weight: 800;
      display: grid; place-items: center; font-size: 18px;
    }
    .brand-name { font-weight: 700; font-size: 18px; }
    .search {
      flex: 1; max-width: 560px; padding: 12px 18px;
      border: none; border-radius: 999px; background: #efefef;
      font: inherit; outline: none;
    }
    .search:focus { background: #e2e2e2; }
    .qty { display: flex; align-items: center; gap: 6px; color: #5f5f5f; font-size: 14px; white-space: nowrap; }
    .qty input {
      width: 64px; padding: 8px; border: 1px solid #ddd; border-radius: 12px; font: inherit;
    }

    main { max-width: 1200px; margin: 0 auto; padding: 16px 20px 48px; }
    section { margin-bottom: 36px; }
    .section-title { font-size: 20px; margin: 8px 0 16px; }

    .toast {
      padding: 12px 18px; border-radius: 16px; margin-bottom: 16px; font-weight: 500;
    }
    .toast.ok { background: #e6f7ee; color: #0f7b45; }
    .toast.bad { background: #fde8ea; color: #b00020; }

    .masonry { column-width: 230px; column-gap: 16px; }
    .pin {
      break-inside: avoid; margin-bottom: 16px;
      background: #fff; border-radius: 20px; overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,.1);
      transition: transform .2s ease, box-shadow .2s ease;
    }
    .pin:hover { transform: translateY(-3px); box-shadow: 0 10px 24px rgba(0,0,0,.18); }
    .pin-hero {
      position: relative; display: grid; place-items: center;
      border-radius: 20px 20px 0 0;
    }
    .pin-emoji { font-size: 64px; filter: drop-shadow(0 4px 8px rgba(0,0,0,.25)); }
    .pin-body { padding: 12px 14px 14px; }
    .pin-body h3 { margin: 0 0 2px; font-size: 16px; }
    .pin-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
    .price { font-weight: 700; font-size: 16px; }

    .chip {
      position: absolute; top: 10px; left: 10px;
      background: rgba(255,255,255,.92); color: #111;
      padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600;
    }
    .chip.sold { background: #111; color: #fff; }

    .order-btn {
      background: #e60023; color: #fff; border: none; border-radius: 999px;
      padding: 10px 18px; font: inherit; font-weight: 700; cursor: pointer;
    }
    .order-btn:hover { background: #ad081b; }

    .order-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .order-card {
      background: #fff; border-radius: 20px; padding: 14px;
      box-shadow: 0 1px 3px rgba(0,0,0,.1);
    }
    .order-top { display: flex; align-items: center; gap: 12px; }
    .order-top > div { flex: 1; min-width: 0; }
    .order-emoji {
      width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; font-size: 24px;
    }
    .reason { margin: 10px 0 4px; color: #b00020; font-size: 14px; }

    .badge {
      padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff;
    }
    .badge.pending { background: #b7791f; }
    .badge.confirmed { background: #0f7b45; }
    .badge.rejected { background: #b00020; }

    .stock-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .stock-chip {
      background: #efefef; border-radius: 999px; padding: 8px 14px; font-size: 14px;
    }
    .stock-chip b { margin-left: 4px; }
    .stock-chip.out { background: #fde8ea; color: #b00020; }

    .muted { color: #767676; font-size: 14px; margin: 0; }
    .small { font-size: 12px; margin-top: 8px; }
    .empty { color: #767676; }

    @media (max-width: 640px) {
      .topbar { flex-wrap: wrap; }
      .search { order: 3; max-width: none; width: 100%; }
      .masonry { column-width: 160px; }
    }
  `],
})
export class App implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private pollHandle: ReturnType<typeof setInterval> | undefined;

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly stock = signal<StockItem[]>([]);
  readonly quantity = signal(1);
  readonly query = signal('');
  readonly message = signal('');
  readonly error = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.products();
    return this.products().filter(
      (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    );
  });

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
        this.message.set(`Order #${created.id} placed: ${created.quantity} × ${product.name}. Checking stock…`);
        this.refresh();
      },
      error: (err) => this.error.set(err?.error?.message ?? 'Order failed.'),
    });
  }

  emoji(code: string): string {
    return (LOOK[code] ?? FALLBACK).emoji;
  }

  gradient(code: string): string {
    const look = LOOK[code] ?? FALLBACK;
    return `linear-gradient(135deg, ${look.from}, ${look.to})`;
  }

  /** Available units for a product, or null if inventory has not loaded it yet. */
  stockFor(code: string): number | null {
    const item = this.stock().find((s) => s.productCode === code);
    return item ? item.available : null;
  }

  badgeClass(status: string): string {
    return 'badge ' + status.toLowerCase();
  }

  private refresh(): void {
    this.api.orders().subscribe({ next: (list) => this.orders.set(list), error: () => {} });
    this.api.inventory().subscribe({ next: (list) => this.stock.set(list), error: () => {} });
  }
}
