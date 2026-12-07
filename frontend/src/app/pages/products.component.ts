import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { CATEGORY_FILTERS, CategoryFilter, productMeta } from '../core/product-meta';
import { StoreService } from '../core/store.service';
import { ToastService } from '../core/toast.service';
import { IconComponent } from '../shared/icon.component';
import { ProductArtComponent } from '../shared/product-art.component';
import { Product } from '../models';

const MIN_QTY = 1;
const MAX_QTY = 100;

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe, IconComponent, ProductArtComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'page' },
  template: `
    <div class="toolbar">
      <div class="segmented" role="tablist" aria-label="Category">
        @for (c of categories; track c) {
          <button type="button" role="tab" class="seg" [class.active]="category() === c"
                  [attr.aria-selected]="category() === c" (click)="category.set(c)">
            {{ c }}
          </button>
        }
      </div>
      <span class="small muted num">{{ visible().length }} product{{ visible().length === 1 ? '' : 's' }}</span>
    </div>

    @if (!store.productsLoaded()) {
      <div class="grid">
        @for (i of skeletons; track i) {
          <div class="card product">
            <div class="media skeleton"></div>
            <div class="body">
              <div class="skeleton line short"></div>
              <div class="skeleton line"></div>
              <div class="skeleton line short"></div>
            </div>
          </div>
        }
      </div>
    } @else if (visible().length === 0) {
      <div class="card empty">
        <app-icon name="search" [size]="28" />
        <p>No products match your search or filter.</p>
      </div>
    } @else {
      <div class="grid">
        @for (p of visible(); track p.code; let i = $index) {
          <article class="card product enter" [style.animation-delay.ms]="i * 55">
            <div class="media">
              <app-product-art [code]="p.code" [emojiSize]="64" />
              @if (store.stockOf(p.code) === 0) {
                <span class="tag out">Sold out</span>
              } @else if (store.stockOf(p.code) !== null) {
                <span class="tag num">{{ store.stockOf(p.code) }} in stock</span>
              }
            </div>

            <div class="body">
              <span class="eyebrow">{{ categoryOf(p.code) }}</span>
              <h3>{{ p.name }}</h3>
              <p class="small muted code">{{ p.code }}</p>

              <div class="between price-row">
                <span class="price num">{{ p.price | currency }}</span>
                <div class="stepper">
                  <button type="button" (click)="setQty(p.code, qty(p.code) - 1)" aria-label="Decrease quantity">−</button>
                  <span>{{ qty(p.code) }}</span>
                  <button type="button" (click)="setQty(p.code, qty(p.code) + 1)" aria-label="Increase quantity">+</button>
                </div>
              </div>

              <button type="button" class="btn primary block" [disabled]="busy()[p.code]" (click)="order(p)">
                @if (busy()[p.code]) {
                  <span class="spinner" aria-hidden="true"></span> Placing order
                } @else {
                  <app-icon name="cart" [size]="16" /> Place order
                }
              </button>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    .grid {
      display: grid; gap: 18px;
      grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    }

    .product {
      overflow: hidden;
      transition: transform 0.25s var(--ease), box-shadow 0.25s var(--ease);
    }
    .product:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }

    .media {
      position: relative; height: 150px;
      display: grid; place-items: center;
    }
    .media.skeleton { border-radius: 0; height: 150px; }
    .media .tag { position: absolute; top: 12px; left: 12px; }

    .body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 4px; }
    .body h3 { margin-top: 2px; }
    .code { margin-bottom: 8px; }
    .price-row { margin: 6px 0 12px; }
    .price { font-size: 17px; font-weight: 700; letter-spacing: -0.01em; }

    .empty {
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      padding: 56px 16px; color: var(--muted);
    }
    .skeleton.line { height: 12px; margin: 6px 0; }
    .skeleton.line.short { width: 45%; }
    .skeleton.line:not(.short) { width: 85%; }
    .card.product .body .skeleton { display: block; }
  `],
})
export class ProductsComponent {
  readonly store = inject(StoreService);
  private readonly toasts = inject(ToastService);

  readonly categories = CATEGORY_FILTERS;
  readonly skeletons = [1, 2, 3, 4, 5, 6];
  readonly category = signal<CategoryFilter>('All');
  readonly busy = signal<Record<string, boolean>>({});
  private readonly quantities = signal<Record<string, number>>({});

  readonly visible = computed(() => {
    const q = this.store.query().trim().toLowerCase();
    const cat = this.category();
    return this.store.products().filter(
      (p) =>
        (cat === 'All' || productMeta(p.code).category === cat) &&
        (!q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)),
    );
  });

  categoryOf(code: string): string {
    return productMeta(code).category;
  }

  qty(code: string): number {
    return this.quantities()[code] ?? MIN_QTY;
  }

  setQty(code: string, value: number): void {
    const clamped = Math.min(MAX_QTY, Math.max(MIN_QTY, value));
    this.quantities.update((q) => ({ ...q, [code]: clamped }));
  }

  order(product: Product): void {
    this.setBusy(product.code, true);
    this.store
      .placeOrder(product.code, this.qty(product.code))
      .pipe(finalize(() => this.setBusy(product.code, false)))
      .subscribe({
        error: (err) => this.toasts.show('error', err?.error?.message ?? 'The order could not be placed.'),
      });
  }

  private setBusy(code: string, value: boolean): void {
    this.busy.update((b) => ({ ...b, [code]: value }));
  }
}
