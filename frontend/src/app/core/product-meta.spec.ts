import { describe, expect, it } from 'vitest';
import { productGradient, productMeta } from './product-meta';

describe('productMeta', () => {
  it('returns the artwork and category for a known product', () => {
    const meta = productMeta('MECH-KEYBOARD');

    expect(meta.emoji).toBe('⌨️');
    expect(meta.category).toBe('Accessories');
  });

  it('falls back to a neutral style for unknown products', () => {
    const meta = productMeta('SOMETHING-NEW');

    expect(meta.category).toBe('Other');
    expect(meta.emoji).toBe('🛍️');
  });

  it('builds a CSS gradient from the product colours', () => {
    expect(productGradient('LAPTOP-PRO')).toBe('linear-gradient(135deg, #6366f1, #8b5cf6)');
  });
});
