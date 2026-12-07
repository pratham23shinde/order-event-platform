import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AnimatedNumberComponent } from './animated-number.component';
import { StatusBadgeComponent } from './status-badge.component';

@Component({
  imports: [AnimatedNumberComponent],
  template: `<app-animated-number [value]="value()" />`,
})
class CounterHostComponent {
  readonly value = signal(0);
}

describe('StatusBadgeComponent', () => {
  it.each([
    ['PENDING', 'Pending'],
    ['CONFIRMED', 'Confirmed'],
    ['REJECTED', 'Declined'],
  ] as const)('labels %s as %s', (status, label) => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();

    const badge: HTMLElement = fixture.nativeElement.querySelector('.badge');
    expect(badge.textContent?.trim()).toBe(label);
    expect(badge.getAttribute('data-status')).toBe(status);
  });
});

describe('AnimatedNumberComponent', () => {
  const realMatchMedia = window.matchMedia;

  beforeAll(() => {
    // Report reduced motion so the value is set immediately and the test does not depend on frames.
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
  });

  afterAll(() => {
    window.matchMedia = realMatchMedia;
  });

  it('shows the target value with thousands separators', () => {
    const fixture = TestBed.createComponent(CounterHostComponent);
    fixture.componentInstance.value.set(1234);
    fixture.detectChanges();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe((1234).toLocaleString());
  });
});
