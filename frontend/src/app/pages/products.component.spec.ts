import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StoreService } from '../core/store.service';
import { ToastService } from '../core/toast.service';
import { Product } from '../models';
import { ProductsComponent } from './products.component';

const PRODUCTS: Product[] = [
  { code: 'LAPTOP-PRO', name: 'Laptop Pro 14', price: 1299 },
  { code: 'WIRELESS-MOUSE', name: 'Wireless Mouse', price: 29.99 },
  { code: 'MONITOR-27', name: '27" 4K Monitor', price: 329 },
];

describe('ProductsComponent', () => {
  let fixture: ComponentFixture<ProductsComponent>;
  let component: ProductsComponent;
  let store: {
    products: ReturnType<typeof signal<Product[]>>;
    productsLoaded: ReturnType<typeof signal<boolean>>;
    query: ReturnType<typeof signal<string>>;
    stockOf: (code: string) => number | null;
    placeOrder: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    store = {
      products: signal(PRODUCTS),
      productsLoaded: signal(true),
      query: signal(''),
      stockOf: () => 10,
      placeOrder: vi.fn(() => of({ id: 1 })),
    };

    TestBed.configureTestingModule({
      imports: [ProductsComponent],
      providers: [{ provide: StoreService, useValue: store as unknown as StoreService }],
    });

    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  const cards = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('article.product'));

  it('renders one card per product', () => {
    expect(cards()).toHaveLength(3);
  });

  it('filters by search text across name and code', () => {
    store.query.set('mouse');
    fixture.detectChanges();

    expect(cards()).toHaveLength(1);
    expect(cards()[0].textContent).toContain('Wireless Mouse');
  });

  it('filters by category', () => {
    const tabs: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.seg'));
    tabs.find((t) => t.textContent?.trim() === 'Computers')?.click();
    fixture.detectChanges();

    const names = cards().map((c) => c.querySelector('h3')?.textContent?.trim());
    expect(names).toEqual(['Laptop Pro 14', '27" 4K Monitor']);
  });

  it('keeps quantity between 1 and 100', () => {
    component.setQty('LAPTOP-PRO', 500);
    expect(component.qty('LAPTOP-PRO')).toBe(100);

    component.setQty('LAPTOP-PRO', -3);
    expect(component.qty('LAPTOP-PRO')).toBe(1);
  });

  it('places an order for the chosen quantity', () => {
    component.setQty('LAPTOP-PRO', 2);
    component.order(PRODUCTS[0]);

    expect(store.placeOrder).toHaveBeenCalledWith('LAPTOP-PRO', 2);
  });

  it('shows the server message when an order fails', () => {
    store.placeOrder.mockReturnValue(throwError(() => ({ error: { message: 'Out of stock' } })));
    const toasts = TestBed.inject(ToastService);

    component.order(PRODUCTS[0]);

    expect(toasts.toasts()[0].kind).toBe('error');
    expect(toasts.toasts()[0].text).toBe('Out of stock');
  });
});
