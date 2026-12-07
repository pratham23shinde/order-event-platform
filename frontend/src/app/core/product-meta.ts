export type Category = 'Computers' | 'Accessories' | 'Other';
export type CategoryFilter = 'All' | Category;

export interface ProductMeta {
  emoji: string;
  from: string;
  to: string;
  category: Category;
}

/**
 * Presentation details per product code. The backend only stores name and price,
 * so the UI owns its own artwork and grouping.
 */
const PRODUCT_META: Record<string, ProductMeta> = {
  'LAPTOP-PRO': { emoji: '💻', from: '#6366f1', to: '#8b5cf6', category: 'Computers' },
  'MONITOR-27': { emoji: '🖥️', from: '#0ea5e9', to: '#6366f1', category: 'Computers' },
  'MECH-KEYBOARD': { emoji: '⌨️', from: '#f97316', to: '#e11d48', category: 'Accessories' },
  'WIRELESS-MOUSE': { emoji: '🖱️', from: '#14b8a6', to: '#0ea5e9', category: 'Accessories' },
  'USB-C-HUB': { emoji: '🔌', from: '#22c55e', to: '#0d9488', category: 'Accessories' },
};

const FALLBACK: ProductMeta = { emoji: '🛍️', from: '#64748b', to: '#334155', category: 'Other' };

export const CATEGORY_FILTERS: readonly CategoryFilter[] = ['All', 'Computers', 'Accessories'];

/** Stock at or below this many units is flagged as low. */
export const LOW_STOCK_THRESHOLD = 5;

/** Used to scale stock meters: this many units is a full bar. */
export const FULL_STOCK_REFERENCE = 50;

export function productMeta(code: string): ProductMeta {
  return PRODUCT_META[code] ?? FALLBACK;
}

export function productGradient(code: string): string {
  const meta = productMeta(code);
  return `linear-gradient(135deg, ${meta.from}, ${meta.to})`;
}
