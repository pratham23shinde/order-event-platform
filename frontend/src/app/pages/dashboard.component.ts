import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreService } from '../core/store.service';
import { FULL_STOCK_REFERENCE } from '../core/product-meta';
import { AnimatedNumberComponent } from '../shared/animated-number.component';
import { IconComponent, IconName } from '../shared/icon.component';
import { ProductArtComponent } from '../shared/product-art.component';
import { StatusBadgeComponent } from '../shared/status-badge.component';

interface Kpi {
  label: string;
  value: number;
  hint: string;
  icon: IconName;
  tint: string;
  ink: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, AnimatedNumberComponent, IconComponent, ProductArtComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    <section class="kpis">
      @for (k of kpis(); track k.label; let i = $index) {
        <article class="card kpi enter" [style.animation-delay.ms]="i * 70">
          <div class="kpi-head">
            <span class="muted">{{ k.label }}</span>
            <span class="kpi-icon" [style.background]="k.tint" [style.color]="k.ink">
              <app-icon [name]="k.icon" [size]="18" />
            </span>
          </div>
          <div class="kpi-value num"><app-animated-number [value]="k.value" /></div>
          <p class="small muted">{{ k.hint }}</p>
        </article>
      }
    </section>

    <div class="grid-2">
      <section class="card enter" [style.animation-delay.ms]="300">
        <div class="card-head">
          <h2>Order pipeline</h2>
          <span class="small muted">Live</span>
        </div>
        <div class="pipeline">
          <div class="stage wait">
            <span class="stage-value num"><app-animated-number [value]="pending()" /></span>
            <span class="stage-name">Awaiting stock</span>
          </div>
          <div class="connector" aria-hidden="true"><span></span></div>
          <div class="stage ok">
            <span class="stage-value num"><app-animated-number [value]="confirmed()" /></span>
            <span class="stage-name">Reserved</span>
          </div>
          <div class="connector" aria-hidden="true"><span></span></div>
          <div class="stage bad">
            <span class="stage-value num"><app-animated-number [value]="rejected()" /></span>
            <span class="stage-name">Declined</span>
          </div>
        </div>
        <p class="small muted footnote">
          Orders are published to Kafka, checked by inventory-service, and the result comes back.
        </p>
      </section>

      <section class="card enter" [style.animation-delay.ms]="360">
        <div class="card-head">
          <h2>Stock alerts</h2>
          <a routerLink="/inventory" class="link small">View inventory</a>
        </div>
        @if (!store.stockLoaded()) {
          <div class="pad"><div class="skeleton line"></div><div class="skeleton line"></div></div>
        } @else if (store.lowStock().length === 0) {
          <div class="empty"><p>Every product is comfortably stocked.</p></div>
        } @else {
          <ul class="list">
            @for (s of store.lowStock(); track s.productCode; let i = $index) {
              <li class="list-item enter" [style.animation-delay.ms]="i * 60">
                <span class="thumb"><app-product-art [code]="s.productCode" [emojiSize]="20" /></span>
                <div class="grow">
                  <strong>{{ store.nameOf(s.productCode) }}</strong>
                  <div class="meter">
                    <span class="fill" [class.warn]="s.available > 0" [class.out]="s.available === 0"
                          [style.width.%]="level(s.available)"></span>
                  </div>
                </div>
                <span class="small num" [class.bad-text]="s.available === 0">
                  {{ s.available === 0 ? 'Out of stock' : s.available + ' left' }}
                </span>
              </li>
            }
          </ul>
        }
      </section>
    </div>

    <section class="card enter" [style.animation-delay.ms]="420">
      <div class="card-head">
        <h2>Recent orders</h2>
        <a routerLink="/orders" class="link small">View all orders</a>
      </div>

      @if (!store.ordersLoaded()) {
        <div class="pad">
          @for (i of [1, 2, 3]; track i) { <div class="skeleton line"></div> }
        </div>
      } @else if (recent().length === 0) {
        <div class="empty">
          <app-icon name="receipt" [size]="28" />
          <p>No orders yet. Place one from the Products page.</p>
        </div>
      } @else {
        <ul class="list">
          @for (o of recent(); track o.id; let i = $index) {
            <li class="list-item enter" [style.animation-delay.ms]="i * 50">
              <span class="thumb"><app-product-art [code]="o.productCode" [emojiSize]="20" /></span>
              <div class="grow">
                <strong>{{ store.nameOf(o.productCode) }}</strong>
                <div class="small muted">Order #{{ o.id }} · {{ o.quantity }} unit{{ o.quantity === 1 ? '' : 's' }}</div>
              </div>
              <app-status-badge [status]="o.status" />
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: [`
    .kpis {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;
    }
    .kpi { padding: 18px 20px; transition: transform 0.25s var(--ease), box-shadow 0.25s var(--ease); }
    .kpi:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
    .kpi-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .kpi-icon {
      width: 36px; height: 36px; border-radius: 11px;
      display: grid; place-items: center;
    }
    .kpi-value { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; margin-bottom: 4px; }

    .grid-2 {
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;
    }
    .pad { padding: 4px 18px 18px; display: grid; gap: 12px; }
    .footnote { padding: 0 18px 18px; }

    .pipeline {
      display: flex; align-items: stretch; gap: 8px; padding: 8px 18px 4px;
    }
    .stage {
      flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px;
      padding: 16px; border-radius: 14px; background: var(--surface-2);
      border: 1px solid var(--line-2);
    }
    .stage-value { font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
    .stage-name { font-size: 13px; color: var(--muted); font-weight: 500; }
    .stage.wait .stage-value { color: var(--warn); }
    .stage.ok .stage-value { color: var(--ok); }
    .stage.bad .stage-value { color: var(--bad); }

    .connector {
      align-self: center; width: 28px; height: 2px; flex-shrink: 0; position: relative;
      background: var(--line); border-radius: 2px; overflow: hidden;
    }
    .connector span {
      position: absolute; inset: 0;
      background: linear-gradient(90deg, transparent, var(--brand), transparent);
      background-size: 24px 100%; background-repeat: repeat-x;
      animation: flow 0.9s linear infinite;
    }

    .link { text-decoration: none; }
    .bad-text { color: var(--bad); font-weight: 600; }

    @media (max-width: 1100px) {
      .kpis { grid-template-columns: repeat(2, 1fr); }
    }
    .grid-2 > * { min-width: 0; }

    @media (max-width: 860px) {
      .grid-2 { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .kpis { grid-template-columns: 1fr 1fr; gap: 12px; }
      .kpi-value { font-size: 24px; }
      .pipeline { flex-direction: column; }
      .connector { width: 2px; height: 16px; margin-left: 24px; }
      .connector span {
        background: linear-gradient(180deg, transparent, var(--brand), transparent);
        background-size: 100% 24px; background-repeat: repeat-y;
        animation-name: flow-y;
      }
      .stage { flex-direction: row; align-items: center; justify-content: space-between; }
    }
    @keyframes flow-y {
      from { background-position: 0 0; }
      to { background-position: 0 24px; }
    }
  `],
})
export class DashboardComponent {
  readonly store = inject(StoreService);

  readonly pending = computed(() => this.store.orders().filter((o) => o.status === 'PENDING').length);
  readonly confirmed = computed(() => this.store.orders().filter((o) => o.status === 'CONFIRMED').length);
  readonly rejected = computed(() => this.store.orders().filter((o) => o.status === 'REJECTED').length);
  readonly recent = computed(() => this.store.orders().slice(0, 5));

  readonly kpis = computed<Kpi[]>(() => {
    const total = this.store.orders().length;
    const units = this.store.stock().reduce((sum, s) => sum + s.available, 0);
    return [
      {
        label: 'Total orders', value: total, icon: 'receipt', tint: 'var(--brand-50)', ink: 'var(--brand)',
        hint: `${this.pending()} awaiting stock check`,
      },
      {
        label: 'Confirmed', value: this.confirmed(), icon: 'check', tint: 'var(--ok-50)', ink: 'var(--ok)',
        hint: this.share(this.confirmed(), total),
      },
      {
        label: 'Declined', value: this.rejected(), icon: 'x', tint: 'var(--bad-50)', ink: 'var(--bad)',
        hint: this.share(this.rejected(), total),
      },
      {
        label: 'Units available', value: units, icon: 'layers', tint: 'var(--warn-50)', ink: 'var(--warn)',
        hint: `${this.store.lowStock().length} products running low`,
      },
    ];
  });

  level(available: number): number {
    return Math.min(100, Math.round((available / FULL_STOCK_REFERENCE) * 100));
  }

  private share(part: number, total: number): string {
    return total === 0 ? 'No orders yet' : `${Math.round((part / total) * 100)}% of all orders`;
  }
}
