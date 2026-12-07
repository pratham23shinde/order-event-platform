import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, interval, of, startWith, switchMap, tap } from 'rxjs';
import { ApiService } from '../api.service';
import { Order, Product, StockItem } from '../models';
import { LOW_STOCK_THRESHOLD } from './product-meta';
import { ToastService } from './toast.service';

const POLL_INTERVAL_MS = 2000;

/**
 * Single source of truth for the UI. Polls the backends on an interval and
 * exposes derived state. Components read signals and never call HTTP directly.
 */
@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly api = inject(ApiService);
  private readonly toasts = inject(ToastService);

  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly stock = signal<StockItem[]>([]);

  readonly productsLoaded = signal(false);
  readonly ordersLoaded = signal(false);
  readonly stockLoaded = signal(false);
  readonly online = signal(true);

  /** Search text shared by the top bar and every page. */
  readonly query = signal('');

  readonly productByCode = computed(() => new Map(this.products().map((p) => [p.code, p])));
  readonly pendingCount = computed(() => this.orders().filter((o) => o.status === 'PENDING').length);
  readonly lowStock = computed(() => this.stock().filter((s) => s.available <= LOW_STOCK_THRESHOLD));

  constructor() {
    interval(POLL_INTERVAL_MS)
      .pipe(
        startWith(0),
        switchMap(() => this.poll()),
      )
      .subscribe();
  }

  nameOf(code: string): string {
    return this.productByCode().get(code)?.name ?? code;
  }

  /** Units available for a product, or null while inventory has not loaded. */
  stockOf(code: string): number | null {
    const item = this.stock().find((s) => s.productCode === code);
    return item ? item.available : null;
  }

  placeOrder(productCode: string, quantity: number): Observable<Order> {
    return this.api.createOrder({ productCode, quantity }).pipe(
      tap((order) => {
        this.orders.update((list) => [order, ...list]);
        this.toasts.show('success', `Order #${order.id} received. Checking stock…`);
      }),
    );
  }

  private poll(): Observable<unknown> {
    const products$: Observable<Product[] | null> = this.productsLoaded()
      ? of(null)
      : this.api.products().pipe(catchError(() => of(null)));

    return forkJoin({
      products: products$,
      orders: this.api.orders().pipe(catchError(() => of(null))),
      stock: this.api.inventory().pipe(catchError(() => of(null))),
    }).pipe(
      tap(({ products, orders, stock }) => {
        if (products) {
          this.products.set(products);
          this.productsLoaded.set(true);
        }
        if (orders) {
          this.orders.set(orders);
          this.ordersLoaded.set(true);
        }
        if (stock) {
          this.stock.set(stock);
          this.stockLoaded.set(true);
        }
        this.online.set(orders !== null && stock !== null);
      }),
    );
  }
}
