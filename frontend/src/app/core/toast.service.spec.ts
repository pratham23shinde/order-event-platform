import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let toasts: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    toasts = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('shows a toast and marks it leaving before removing it', () => {
    toasts.show('success', 'Saved', 4000);
    expect(toasts.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(4000);
    expect(toasts.toasts()[0].leaving).toBe(true);

    vi.advanceTimersByTime(240);
    expect(toasts.toasts()).toHaveLength(0);
  });

  it('dismisses a toast on demand', () => {
    toasts.show('error', 'Nope', 60000);
    const id = toasts.toasts()[0].id;

    toasts.dismiss(id);
    expect(toasts.toasts()[0].leaving).toBe(true);
  });

  it('keeps at most four toasts on screen', () => {
    for (let i = 0; i < 6; i++) {
      toasts.show('info', `message ${i}`, 60000);
    }

    expect(toasts.toasts()).toHaveLength(4);
    expect(toasts.toasts()[3].text).toBe('message 5');
  });
});
