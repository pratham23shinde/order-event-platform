import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StoreService } from '../core/store.service';
import { Order, Product } from '../models';
import { OrdersComponent } from './orders.component';

const PRODUCTS: Product[] = [
  { code: 'LAPTOP-PRO', name: 'Laptop Pro 14', price: 1299 },
  { code: 'MECH-KEYBOARD', name: 'Mechanical Keyboard', price: 89.5 },
];

const ORDERS: Order[] = [
  { id: 3, productCode: 'LAPTOP-PRO', quantity: 2, status: 'PENDING', reason: null, createdAt: '2026-01-01T10:00:00Z' },
  { id: 2, productCode: 'MECH-KEYBOARD', quantity: 1, status: 'REJECTED', reason: 'Insufficient stock (0 left)', createdAt: '2026-01-01T09:00:00Z' },
  { id: 1, productCode: 'LAPTOP-PRO', quantity: 1, status: 'CONFIRMED', reason: null, createdAt: '2026-01-01T08:00:00Z' },
];

describe('OrdersComponent', () => {
  let fixture: ComponentFixture<OrdersComponent>;
  let component: OrdersComponent;

  beforeEach(() => {
    const store = {
      orders: signal(ORDERS),
      ordersLoaded: signal(true),
      productByCode: signal(new Map(PRODUCTS.map((p) => [p.code, p]))),
      nameOf: (code: string) => PRODUCTS.find((p) => p.code === code)?.name ?? code,
    };

    TestBed.configureTestingModule({
      imports: [OrdersComponent],
      providers: [{ provide: StoreService, useValue: store as unknown as StoreService }],
    });

    fixture = TestBed.createComponent(OrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.resetTestingModule());

  const rows = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('.row'));
  const detailTitle = (): string | undefined =>
    fixture.nativeElement.querySelector('.detail h2')?.textContent?.trim();

  it('lists every order, newest first', () => {
    expect(rows().map((r) => r.querySelector('.small')?.textContent?.trim().split(' ')[0])).toEqual(['#3', '#2', '#1']);
  });

  it('opens the newest order by default', () => {
    expect(detailTitle()).toBe('Laptop Pro 14');
  });

  it('shows the detail of the row that was clicked', () => {
    rows()[1].click();
    fixture.detectChanges();

    expect(detailTitle()).toBe('Mechanical Keyboard');
    expect(fixture.nativeElement.querySelector('.reason')?.textContent).toContain('Insufficient stock');
  });

  it('filters the list by status', () => {
    const tabs: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.seg'));
    tabs.find((t) => t.textContent?.includes('Confirmed'))?.click();
    fixture.detectChanges();

    expect(rows()).toHaveLength(1);
    expect(detailTitle()).toBe('Laptop Pro 14');
  });

  it('calculates the order total from the unit price', () => {
    expect(component.total(ORDERS[0])).toBe(2598);
  });
});
