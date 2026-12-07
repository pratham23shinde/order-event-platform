import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../api.service';
import { Order } from '../models';
import { StoreService } from './store.service';
import { ToastService } from './toast.service';

const ORDER: Order = {
  id: 1,
  productCode: 'LAPTOP-PRO',
  quantity: 1,
  status: 'PENDING',
  reason: null,
  createdAt: '2026-01-01T10:00:00Z',
};

describe('StoreService', () => {
  let api: {
    products: ReturnType<typeof vi.fn>;
    orders: ReturnType<typeof vi.fn>;
    inventory: ReturnType<typeof vi.fn>;
    createOrder: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    api = {
      products: vi.fn(() => of([{ code: 'LAPTOP-PRO', name: 'Laptop Pro 14', price: 1299 }])),
      orders: vi.fn(() => of([ORDER])),
      inventory: vi.fn(() => of([
        { productCode: 'LAPTOP-PRO', available: 3 },
        { productCode: 'MONITOR-27', available: 40 },
      ])),
      createOrder: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: api }] });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('loads products, orders and stock as soon as it is created', () => {
    const store = TestBed.inject(StoreService);

    expect(store.productsLoaded()).toBe(true);
    expect(store.ordersLoaded()).toBe(true);
    expect(store.stockLoaded()).toBe(true);
    expect(store.online()).toBe(true);
  });

  it('resolves product names and stock levels', () => {
    const store = TestBed.inject(StoreService);

    expect(store.nameOf('LAPTOP-PRO')).toBe('Laptop Pro 14');
    expect(store.nameOf('UNKNOWN')).toBe('UNKNOWN');
    expect(store.stockOf('LAPTOP-PRO')).toBe(3);
    expect(store.stockOf('UNKNOWN')).toBeNull();
  });

  it('derives pending orders and low stock', () => {
    const store = TestBed.inject(StoreService);

    expect(store.pendingCount()).toBe(1);
    expect(store.lowStock().map((s) => s.productCode)).toEqual(['LAPTOP-PRO']);
  });

  it('picks up changes on the next poll', () => {
    const store = TestBed.inject(StoreService);
    api.orders.mockReturnValue(of([{ ...ORDER, status: 'CONFIRMED' as const }]));

    vi.advanceTimersByTime(2000);

    expect(store.orders()[0].status).toBe('CONFIRMED');
    expect(store.pendingCount()).toBe(0);
  });

  it('marks the app offline when the backend stops answering', () => {
    const store = TestBed.inject(StoreService);
    api.inventory.mockReturnValue(throwError(() => new Error('connection refused')));

    vi.advanceTimersByTime(2000);

    expect(store.online()).toBe(false);
    expect(store.orders()).toHaveLength(1); // data from the last good poll is kept
  });

  it('adds a placed order to the top of the list and shows a toast', () => {
    const store = TestBed.inject(StoreService);
    const toasts = TestBed.inject(ToastService);
    api.createOrder.mockReturnValue(of({ ...ORDER, id: 2 }));

    store.placeOrder('LAPTOP-PRO', 1).subscribe();

    expect(api.createOrder).toHaveBeenCalledWith({ productCode: 'LAPTOP-PRO', quantity: 1 });
    expect(store.orders().map((o) => o.id)).toEqual([2, 1]);
    expect(toasts.toasts()[0].kind).toBe('success');
  });
});
