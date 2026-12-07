import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FULL_STOCK_REFERENCE, LOW_STOCK_THRESHOLD, productMeta } from '../core/product-meta';
import { StoreService } from '../core/store.service';
import { AnimatedNumberComponent } from '../shared/animated-number.component';
import { IconComponent, IconName } from '../shared/icon.component';
import { ProductArtComponent } from '../shared/product-art.component';

type Level = 'ok' | 'low' | 'out';

interface Summary {
  label: string;
  value: number;
  icon: IconName;
  tint: string;
  ink: string;
}

const LEVEL_LABEL: Record<Level, string> = { ok: 'In stock', low: 'Low', out: 'Out of stock' };

@Component({
  selector: 'app-inventory',
  imports: [AnimatedNumberComponent, IconComponent, ProductArtComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    <section class="summary">
      @for (s of summary(); track s.label; let i = $index) {
        <article class="card stat enter" [style.animation-delay.ms]="i * 70">
          <span class="stat-icon" [style.background]="s.tint" [style.color]="s.ink">
            <app-icon [name]="s.icon" [size]="18" />
          </span>
          <div>
            <div class="small muted">{{ s.label }}</div>
            <div class="stat-value num"><app-animated-number [value]="s.value" /></div>
          </div>
        </article>
      }
    </section>

    <section class="card table-card enter" [style.animation-delay.ms]="280">
      <div class="card-head">
        <h2>Stock by product</h2>
        <span class="small muted num">{{ visible().length }} of {{ store.stock().length }}</span>
      </div>

      @if (!store.stockLoaded()) {
        <div class="pad">
          @for (i of [1, 2, 3, 4, 5]; track i) { <div class="skeleton row-skel"></div> }
        </div>
      } @else if (visible().length === 0) {
        <div class="empty"><p>No inventory matches your search.</p></div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th class="right">Available</th>
                <th>Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (s of visible(); track s.productCode; let i = $index) {
                <tr class="enter" [style.animation-delay.ms]="i * 40">
                  <td>
                    <div class="product-cell">
                      <span class="thumb"><app-product-art [code]="s.productCode" [emojiSize]="18" /></span>
                      <div>
                        <strong>{{ store.nameOf(s.productCode) }}</strong>
                        <div class="small muted code">{{ s.productCode }}</div>
                      </div>
                    </div>
                  </td>
                  <td class="muted">{{ categoryOf(s.productCode) }}</td>
                  <td class="right num"><strong>{{ s.available }}</strong></td>
                  <td>
                    <div class="meter">
                      <span class="fill" [class.warn]="levelOf(s.available) === 'low'"
                            [class.out]="levelOf(s.available) === 'out'"
                            [style.width.%]="levelPercent(s.available)"></span>
                    </div>
                  </td>
                  <td><span class="status" [attr.data-level]="levelOf(s.available)">{{ levelLabel(s.available) }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
    .stat { display: flex; align-items: center; gap: 14px; padding: 18px 20px; }
    .stat-icon {
      width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0;
    }
    .stat-value { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; }

    .table-card { overflow: hidden; }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 13px 18px; text-align: left; border-top: 1px solid var(--line-2); }
    th {
      font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      color: var(--muted); border-top: none; background: var(--surface-2);
    }
    tbody tr { transition: background-color 0.2s var(--ease); }
    tbody tr:hover { background: var(--surface-2); }
    .right { text-align: right; }

    .product-cell { display: flex; align-items: center; gap: 12px; }
    .thumb { width: 36px; height: 36px; border-radius: 10px; overflow: hidden; flex-shrink: 0; }
    .code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }

    .status {
      display: inline-block; padding: 3px 10px; border-radius: 999px;
      font-size: 12px; font-weight: 600;
    }
    .status[data-level='ok'] { background: var(--ok-50); color: var(--ok); }
    .status[data-level='low'] { background: var(--warn-50); color: var(--warn); }
    .status[data-level='out'] { background: var(--bad-50); color: var(--bad); }

    .pad { padding: 4px 18px 18px; display: grid; gap: 12px; }
    .row-skel { height: 36px; }
    .empty { display: flex; justify-content: center; padding: 48px 16px; color: var(--muted); }

    @media (max-width: 1100px) {
      .summary { grid-template-columns: repeat(2, 1fr); }
    }
  `],
})
export class InventoryComponent {
  readonly store = inject(StoreService);

  readonly visible = computed(() => {
    const q = this.store.query().trim().toLowerCase();
    return this.store.stock().filter(
      (s) =>
        !q ||
        s.productCode.toLowerCase().includes(q) ||
        this.store.nameOf(s.productCode).toLowerCase().includes(q),
    );
  });

  readonly summary = computed<Summary[]>(() => {
    const stock = this.store.stock();
    const units = stock.reduce((sum, s) => sum + s.available, 0);
    const out = stock.filter((s) => s.available === 0).length;
    const low = stock.filter((s) => s.available > 0 && s.available <= LOW_STOCK_THRESHOLD).length;
    return [
      { label: 'Units available', value: units, icon: 'layers', tint: 'var(--brand-50)', ink: 'var(--brand)' },
      { label: 'Products tracked', value: stock.length, icon: 'box', tint: 'var(--info-50)', ink: 'var(--info)' },
      { label: 'Running low', value: low, icon: 'alert', tint: 'var(--warn-50)', ink: 'var(--warn)' },
      { label: 'Out of stock', value: out, icon: 'x', tint: 'var(--bad-50)', ink: 'var(--bad)' },
    ];
  });

  categoryOf(code: string): string {
    return productMeta(code).category;
  }

  levelOf(available: number): Level {
    if (available === 0) return 'out';
    return available <= LOW_STOCK_THRESHOLD ? 'low' : 'ok';
  }

  levelLabel(available: number): string {
    return LEVEL_LABEL[this.levelOf(available)];
  }

  levelPercent(available: number): number {
    return Math.min(100, Math.round((available / FULL_STOCK_REFERENCE) * 100));
  }
}
