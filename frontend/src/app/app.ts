import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from './api.service';
import { Order, Product, StockItem } from './models';

type View = 'dashboard' | 'products' | 'orders' | 'inventory';

/** Presentation details per product code. The backend does not store these. */
const LOOK: Record<string, { emoji: string; from: string; to: string; category: string }> = {
  'LAPTOP-PRO': { emoji: '💻', from: '#6366f1', to: '#8b5cf6', category: 'Computers' },
  'MONITOR-27': { emoji: '🖥️', from: '#0ea5e9', to: '#6366f1', category: 'Computers' },
  'MECH-KEYBOARD': { emoji: '⌨️', from: '#f97316', to: '#f43f5e', category: 'Accessories' },
  'WIRELESS-MOUSE': { emoji: '🖱️', from: '#14b8a6', to: '#0ea5e9', category: 'Accessories' },
  'USB-C-HUB': { emoji: '🔌', from: '#22c55e', to: '#14b8a6', category: 'Accessories' },
};
const FALLBACK = { emoji: '🛍️', from: '#64748b', to: '#334155', category: 'Other' };

@Component({
  selector: 'app-root',
  imports: [FormsModule, CurrencyPipe, DatePipe],
  template: `
    <div class="app">
      <aside class="sidebar">
        <div class="brand"><span class="logo">S</span><span>Shelf</span></div>

        <nav class="nav">
          @for (item of nav; track item.key) {
            <button type="button" class="nav-item" [class.active]="view() === item.key"
                    (click)="view.set(item.key)">
              <span class="nav-icon">{{ item.icon }}</span>{{ item.label }}
            </button>
          }
        </nav>

        <div class="side-card">
          <span class="live-dot"></span>
          <div>
            <strong>Live</strong>
            <div class="muted small">Updates every 2 seconds</div>
          </div>
        </div>
      </aside>

      <div class="main">
        <header class="topbar">
          <div>
            <h1>{{ titles[view()] }}</h1>
            <p class="muted">{{ subtitles[view()] }}</p>
          </div>
          <input class="search" type="search" placeholder="Search products…"
                 [ngModel]="query()" (ngModelChange)="query.set($event)">
        </header>

        @if (message()) { <div class="toast ok">{{ message() }}</div> }
        @if (error()) { <div class="toast bad">{{ error() }}</div> }

        @switch (view()) {

          @case ('dashboard') {
            <section class="kpis">
              @for (k of kpis(); track k.label) {
                <div class="kpi">
                  <span class="kpi-icon" [style.background]="k.color">{{ k.icon }}</span>
                  <div>
                    <div class="muted small">{{ k.label }}</div>
                    <div class="kpi-value">{{ k.value }}</div>
                  </div>
                </div>
              }
            </section>

            <div class="split">
              <section class="card">
                <div class="card-head">
                  <h2>Recent orders</h2>
                  <button type="button" class="link" (click)="view.set('orders')">View all</button>
                </div>
                @if (orders().length === 0) { <p class="muted">No orders yet.</p> }
                @for (o of orders().slice(0, 5); track o.id) {
                  <div class="row-item">
                    <span class="tile" [style.background]="gradient(o.productCode)">{{ emoji(o.productCode) }}</span>
                    <div class="grow">
                      <strong>{{ nameOf(o.productCode) }}</strong>
                      <div class="muted small">Order #{{ o.id }} · qty {{ o.quantity }}</div>
                    </div>
                    <span [class]="badgeClass(o.status)">{{ o.status }}</span>
                  </div>
                }
              </section>

              <section class="card">
                <div class="card-head">
                  <h2>Low stock</h2>
                  <button type="button" class="link" (click)="view.set('inventory')">Inventory</button>
                </div>
                @for (s of lowStock(); track s.productCode) {
                  <div class="row-item">
                    <span class="tile" [style.background]="gradient(s.productCode)">{{ emoji(s.productCode) }}</span>
                    <div class="grow">
                      <strong>{{ nameOf(s.productCode) }}</strong>
                      <div class="muted small">{{ s.available }} left</div>
                    </div>
                    <span [class]="s.available === 0 ? 'badge rejected' : 'badge pending'">
                      {{ s.available === 0 ? 'Out' : 'Low' }}
                    </span>
                  </div>
                } @empty {
                  <p class="muted">Everything is well stocked.</p>
                }
              </section>
            </div>
          }

          @case ('products') {
            <div class="chips">
              @for (c of categories; track c) {
                <button type="button" class="chip" [class.active]="category() === c"
                        (click)="category.set(c)">{{ c }}</button>
              }
            </div>

            <div class="product-grid">
              @for (p of visibleProducts(); track p.code) {
                <article class="product-card">
                  <div class="product-art" [style.background]="gradient(p.code)">
                    <span class="product-emoji">{{ emoji(p.code) }}</span>
                    @if (stockFor(p.code) === 0) {
                      <span class="stock-tag out">Sold out</span>
                    } @else if (stockFor(p.code) !== null) {
                      <span class="stock-tag">{{ stockFor(p.code) }} in stock</span>
                    }
                  </div>
                  <div class="product-body">
                    <div class="muted small">{{ categoryOf(p.code) }}</div>
                    <h3>{{ p.name }}</h3>
                    <div class="price">{{ p.price | currency }}</div>

                    <div class="order-row">
                      <div class="stepper">
                        <button type="button" (click)="setQty(p.code, qtyFor(p.code) - 1)">−</button>
                        <span>{{ qtyFor(p.code) }}</span>
                        <button type="button" (click)="setQty(p.code, qtyFor(p.code) + 1)">+</button>
                      </div>
                      <button type="button" class="btn primary" (click)="order(p)">Order</button>
                    </div>
                  </div>
                </article>
              } @empty {
                <p class="muted">No products match your search.</p>
              }
            </div>
          }

          @case ('orders') {
            <div class="chips">
              @for (f of statusFilters; track f) {
                <button type="button" class="chip" [class.active]="orderFilter() === f"
                        (click)="orderFilter.set(f)">{{ f }}</button>
              }
            </div>

            <div class="split orders-split">
              <section class="card list-card">
                @for (o of visibleOrders(); track o.id) {
                  <button type="button" class="row-item selectable" [class.selected]="selected()?.id === o.id"
                          (click)="selectedId.set(o.id)">
                    <span class="tile" [style.background]="gradient(o.productCode)">{{ emoji(o.productCode) }}</span>
                    <div class="grow">
                      <strong>{{ nameOf(o.productCode) }}</strong>
                      <div class="muted small">#{{ o.id }} · {{ o.createdAt | date: 'shortTime' }}</div>
                    </div>
                    <span [class]="badgeClass(o.status)">{{ o.status }}</span>
                  </button>
                } @empty {
                  <p class="muted pad">No orders here yet.</p>
                }
              </section>

              <aside class="card detail-card">
                @if (selected(); as o) {
                  <div class="detail-art" [style.background]="gradient(o.productCode)">
                    <span>{{ emoji(o.productCode) }}</span>
                  </div>
                  <h2>{{ nameOf(o.productCode) }}</h2>
                  <span [class]="badgeClass(o.status)">{{ o.status }}</span>

                  <dl class="facts">
                    <dt>Order</dt><dd>#{{ o.id }}</dd>
                    <dt>Quantity</dt><dd>{{ o.quantity }}</dd>
                    <dt>Unit price</dt><dd>{{ priceOf(o.productCode) | currency }}</dd>
                    <dt>Placed</dt><dd>{{ o.createdAt | date: 'medium' }}</dd>
                  </dl>

                  @if (o.reason) {
                    <div class="reason">{{ o.reason }}</div>
                  }

                  <div class="total-row">
                    <span>Total</span>
                    <strong>{{ (priceOf(o.productCode) ?? 0) * o.quantity | currency }}</strong>
                  </div>
                } @else {
                  <p class="muted">Select an order to see its details.</p>
                }
              </aside>
            </div>
          }

          @case ('inventory') {
            <section class="card">
              <table class="table">
                <thead>
                  <tr><th>Product</th><th>Category</th><th>Available</th><th>Level</th><th>Status</th></tr>
                </thead>
                <tbody>
                  @for (s of visibleStock(); track s.productCode) {
                    <tr>
                      <td>
                        <div class="inline">
                          <span class="tile small-tile" [style.background]="gradient(s.productCode)">{{ emoji(s.productCode) }}</span>
                          {{ nameOf(s.productCode) }}
                        </div>
                      </td>
                      <td class="muted">{{ categoryOf(s.productCode) }}</td>
                      <td><strong>{{ s.available }}</strong></td>
                      <td>
                        <div class="meter"><span [style.width.%]="levelPercent(s.available)"
                             [class.low]="s.available > 0 && s.available <= 5" [class.out]="s.available === 0"></span></div>
                      </td>
                      <td>
                        <span [class]="s.available === 0 ? 'badge rejected' : (s.available <= 5 ? 'badge pending' : 'badge confirmed')">
                          {{ s.available === 0 ? 'Out of stock' : (s.available <= 5 ? 'Low' : 'In stock') }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </section>
          }
        }
      </div>
    </div>
  `,
  styles: [],
})
export class App implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private pollHandle: ReturnType<typeof setInterval> | undefined;

  readonly nav: { key: View; label: string; icon: string }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: '▦' },
    { key: 'products', label: 'Products', icon: '◫' },
    { key: 'orders', label: 'Orders', icon: '☰' },
    { key: 'inventory', label: 'Inventory', icon: '▤' },
  ];
  readonly titles: Record<View, string> = {
    dashboard: 'Dashboard', products: 'Products', orders: 'Orders', inventory: 'Inventory',
  };
  readonly subtitles: Record<View, string> = {
    dashboard: 'Orders flow through Kafka and stock is reserved in real time.',
    products: 'Pick a product, choose a quantity, and place an order.',
    orders: 'Every order and its outcome from inventory.',
    inventory: 'Stock levels across the warehouse.',
  };
  readonly categories = ['All', 'Computers', 'Accessories'];
  readonly statusFilters = ['All', 'PENDING', 'CONFIRMED', 'REJECTED'];

  readonly view = signal<View>('dashboard');
  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly stock = signal<StockItem[]>([]);
  readonly query = signal('');
  readonly category = signal('All');
  readonly orderFilter = signal('All');
  readonly selectedId = signal<number | null>(null);
  readonly message = signal('');
  readonly error = signal('');
  private readonly quantities = signal<Record<string, number>>({});

  readonly visibleProducts = computed(() => {
    const q = this.query().trim().toLowerCase();
    const cat = this.category();
    return this.products().filter((p) =>
      (cat === 'All' || this.categoryOf(p.code) === cat) &&
      (!q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)));
  });

  readonly visibleOrders = computed(() => {
    const f = this.orderFilter();
    return f === 'All' ? this.orders() : this.orders().filter((o) => o.status === f);
  });

  readonly visibleStock = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.stock().filter((s) => !q || s.productCode.toLowerCase().includes(q));
  });

  readonly selected = computed<Order | null>(() => {
    const id = this.selectedId();
    return this.orders().find((o) => o.id === id) ?? this.orders()[0] ?? null;
  });

  readonly lowStock = computed(() => this.stock().filter((s) => s.available <= 5));

  readonly kpis = computed(() => {
    const all = this.orders();
    return [
      { label: 'Total orders', value: all.length, icon: '🧾', color: '#eef2ff' },
      { label: 'Confirmed', value: all.filter((o) => o.status === 'CONFIRMED').length, icon: '✅', color: '#ecfdf5' },
      { label: 'Rejected', value: all.filter((o) => o.status === 'REJECTED').length, icon: '⛔', color: '#fef2f2' },
      { label: 'Units in stock', value: this.stock().reduce((n, s) => n + s.available, 0), icon: '📦', color: '#fffbeb' },
    ];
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

  qtyFor(code: string): number {
    return this.quantities()[code] ?? 1;
  }

  setQty(code: string, value: number): void {
    const clamped = Math.min(100, Math.max(1, value));
    this.quantities.update((q) => ({ ...q, [code]: clamped }));
  }

  order(product: Product): void {
    this.message.set('');
    this.error.set('');
    const quantity = this.qtyFor(product.code);
    this.api.createOrder({ productCode: product.code, quantity }).subscribe({
      next: (created) => {
        this.message.set(`Order #${created.id} placed: ${quantity} × ${product.name}. Checking stock…`);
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

  categoryOf(code: string): string {
    return (LOOK[code] ?? FALLBACK).category;
  }

  nameOf(code: string): string {
    return this.products().find((p) => p.code === code)?.name ?? code;
  }

  priceOf(code: string): number | null {
    return this.products().find((p) => p.code === code)?.price ?? null;
  }

  /** Available units for a product, or null if inventory has not loaded it yet. */
  stockFor(code: string): number | null {
    const item = this.stock().find((s) => s.productCode === code);
    return item ? item.available : null;
  }

  levelPercent(available: number): number {
    return Math.min(100, Math.round((available / 50) * 100));
  }

  badgeClass(status: string): string {
    return 'badge ' + status.toLowerCase();
  }

  private refresh(): void {
    this.api.orders().subscribe({ next: (list) => this.orders.set(list), error: () => {} });
    this.api.inventory().subscribe({ next: (list) => this.stock.set(list), error: () => {} });
  }
}
