import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { StoreService } from '../core/store.service';
import { Order, OrderStatus } from '../models';
import { IconComponent } from '../shared/icon.component';
import { ProductArtComponent } from '../shared/product-art.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';

type Filter = 'ALL' | OrderStatus;

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, IconComponent, ProductArtComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    <div class="toolbar">
      <div class="segmented" role="tablist" aria-label="Filter by status">
        @for (f of filters(); track f.key) {
          <button type="button" role="tab" class="seg" [class.active]="filter() === f.key"
                  [attr.aria-selected]="filter() === f.key" (click)="filter.set(f.key)">
            {{ f.label }}
            <span class="seg-count num">{{ f.count }}</span>
          </button>
        }
      </div>
    </div>

    <div class="layout">
      <section class="card list-card">
        @if (!store.ordersLoaded()) {
          <div class="pad">
            @for (i of [1, 2, 3, 4]; track i) { <div class="skeleton row-skel"></div> }
          </div>
        } @else if (visible().length === 0) {
          <div class="empty">
            <app-icon name="receipt" [size]="28" />
            <p>No orders in this view.</p>
          </div>
        } @else {
          <ul class="rows" role="listbox" aria-label="Orders">
            @for (o of visible(); track o.id; let i = $index) {
              <li class="enter" [style.animation-delay.ms]="i * 30">
                <button type="button" class="row" [class.selected]="selected()?.id === o.id"
                        [attr.aria-selected]="selected()?.id === o.id" (click)="selectedId.set(o.id)">
                  <span class="thumb"><app-product-art [code]="o.productCode" [emojiSize]="20" /></span>
                  <div class="grow">
                    <strong>{{ store.nameOf(o.productCode) }}</strong>
                    <div class="small muted">
                      #{{ o.id }} · {{ o.quantity }} unit{{ o.quantity === 1 ? '' : 's' }} · {{ o.createdAt | date: 'shortTime' }}
                    </div>
                  </div>
                  <app-status-badge [status]="o.status" />
                </button>
              </li>
            }
          </ul>
        }
      </section>

      <aside class="card detail">
        @for (o of detail(); track o.id) {
          <div class="detail-body enter-right">
            <div class="hero">
              <app-product-art [code]="o.productCode" [emojiSize]="68" />
            </div>

            <div class="content">
              <div class="between">
                <h2>{{ store.nameOf(o.productCode) }}</h2>
                <app-status-badge [status]="o.status" />
              </div>
              <p class="small muted">Order #{{ o.id }}</p>

              <ol class="timeline">
                <li class="done">
                  <span class="step-dot"></span>
                  <div>
                    <strong>Order received</strong>
                    <div class="small muted">{{ o.createdAt | date: 'medium' }}</div>
                  </div>
                </li>
                <li [class.done]="o.status !== 'PENDING'" [class.current]="o.status === 'PENDING'">
                  <span class="step-dot"></span>
                  <div>
                    <strong>Stock checked</strong>
                    <div class="small muted">
                      {{ o.status === 'PENDING' ? 'Waiting for inventory-service' : 'Checked by inventory-service' }}
                    </div>
                  </div>
                </li>
                <li [class.done]="o.status !== 'PENDING'" [class.bad]="o.status === 'REJECTED'"
                    [class.current]="false">
                  <span class="step-dot"></span>
                  <div>
                    <strong>{{ o.status === 'REJECTED' ? 'Declined' : 'Reserved' }}</strong>
                    <div class="small muted">
                      {{ o.status === 'PENDING' ? 'Not decided yet' : (o.status === 'REJECTED' ? 'Stock was not available' : 'Stock reserved for this order') }}
                    </div>
                  </div>
                </li>
              </ol>

              <dl class="facts">
                <div><dt>Quantity</dt><dd class="num">{{ o.quantity }}</dd></div>
                <div><dt>Unit price</dt><dd class="num">{{ priceOf(o.productCode) | currency }}</dd></div>
                <div class="total"><dt>Total</dt><dd class="num">{{ total(o) | currency }}</dd></div>
              </dl>

              @if (o.reason) {
                <div class="reason">{{ o.reason }}</div>
              }
            </div>
          </div>
        } @empty {
          <div class="empty">
            <app-icon name="receipt" [size]="28" />
            <p>Select an order to see its details.</p>
          </div>
        }
      </aside>
    </div>
  `,
  styles: [`
    .layout {
      display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 18px; align-items: start;
    }
    .list-card { overflow: hidden; }
    .rows { list-style: none; margin: 0; padding: 6px; }
    .row {
      width: 100%; display: flex; align-items: center; gap: 12px;
      padding: 12px; border: none; border-radius: 12px; background: transparent;
      text-align: left; transition: background-color 0.2s var(--ease), box-shadow 0.2s var(--ease);
    }
    .row:hover { background: var(--surface-2); }
    .row.selected { background: var(--brand-50); box-shadow: inset 3px 0 0 var(--brand); }
    .thumb { width: 42px; height: 42px; border-radius: 12px; overflow: hidden; flex-shrink: 0; }

    .pad { padding: 16px; display: grid; gap: 12px; }
    .row-skel { height: 56px; }

    .detail { position: sticky; top: 92px; overflow: hidden; }
    .hero { height: 150px; display: grid; }
    .content { padding: 18px 20px 22px; }
    .content h2 { font-size: 17px; }
    .content .between { margin-bottom: 2px; }

    .timeline { list-style: none; margin: 18px 0; padding: 0; position: relative; }
    .timeline li {
      position: relative; display: flex; gap: 12px; padding-bottom: 16px; color: var(--muted);
    }
    .timeline li:last-child { padding-bottom: 0; }
    .timeline li::before {
      content: ''; position: absolute; left: 5px; top: 16px; bottom: 0;
      width: 2px; background: var(--line);
    }
    .timeline li:last-child::before { display: none; }
    .timeline li.done { color: var(--ink); }
    .timeline li.done::before { background: var(--brand); }
    .step-dot {
      width: 12px; height: 12px; border-radius: 50%; margin-top: 4px; flex-shrink: 0;
      background: var(--line); box-shadow: 0 0 0 4px var(--surface);
    }
    .timeline li.done .step-dot { background: var(--brand); }
    .timeline li.current .step-dot { background: var(--warn); animation: pulse 1.4s ease-in-out infinite; }
    .timeline li.bad .step-dot { background: var(--bad); }

    .facts { margin: 0; display: grid; gap: 10px; }
    .facts > div { display: flex; justify-content: space-between; gap: 12px; }
    .facts dt { color: var(--muted); }
    .facts dd { margin: 0; font-weight: 600; }
    .facts .total {
      margin-top: 6px; padding-top: 12px; border-top: 1px solid var(--line);
      font-size: 16px;
    }

    .reason {
      margin-top: 14px; padding: 10px 12px; border-radius: 10px;
      background: var(--bad-50); color: var(--bad); font-size: 13px;
    }
    .empty {
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 56px 20px; color: var(--muted); text-align: center;
    }

    @media (max-width: 1100px) {
      .layout { grid-template-columns: 1fr; }
      .detail { position: static; }
    }
  `],
})
export class OrdersComponent {
  readonly store = inject(StoreService);

  readonly filter = signal<Filter>('ALL');
  readonly selectedId = signal<number | null>(null);

  readonly filters = computed(() => {
    const all = this.store.orders();
    const count = (status: OrderStatus) => all.filter((o) => o.status === status).length;
    return [
      { key: 'ALL' as Filter, label: 'All', count: all.length },
      { key: 'PENDING' as Filter, label: 'Pending', count: count('PENDING') },
      { key: 'CONFIRMED' as Filter, label: 'Confirmed', count: count('CONFIRMED') },
      { key: 'REJECTED' as Filter, label: 'Declined', count: count('REJECTED') },
    ];
  });

  readonly visible = computed(() => {
    const f = this.filter();
    return f === 'ALL' ? this.store.orders() : this.store.orders().filter((o) => o.status === f);
  });

  /** The selected order, falling back to the first visible one. */
  readonly selected = computed<Order | null>(() => {
    const id = this.selectedId();
    return this.visible().find((o) => o.id === id) ?? this.visible()[0] ?? null;
  });

  /** Wrapped in a list so @for re-creates the panel, which replays its entrance animation. */
  readonly detail = computed<Order[]>(() => {
    const s = this.selected();
    return s ? [s] : [];
  });

  priceOf(code: string): number | null {
    return this.store.productByCode().get(code)?.price ?? null;
  }

  total(order: Order): number {
    return (this.priceOf(order.productCode) ?? 0) * order.quantity;
  }
}
