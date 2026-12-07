import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { productGradient, productMeta } from '../core/product-meta';

/** Gradient panel with a product emoji. Its size comes from the parent element. */
@Component({
  selector: 'app-product-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="emoji" [style.font-size.px]="emojiSize()" aria-hidden="true">{{ meta().emoji }}</span>
  `,
  styles: [`
    :host { display: grid; place-items: center; width: 100%; height: 100%; }
    .emoji {
      line-height: 1;
      filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.18));
      transition: transform 0.4s var(--ease);
    }
    :host(:hover) .emoji { transform: scale(1.1) rotate(-4deg); }
  `],
  host: { '[style.background]': 'gradient()' },
})
export class ProductArtComponent {
  readonly code = input.required<string>();
  readonly emojiSize = input(48);
  readonly meta = computed(() => productMeta(this.code()));
  readonly gradient = computed(() => productGradient(this.code()));
}
