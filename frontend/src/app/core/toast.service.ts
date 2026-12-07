import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  leaving: boolean;
}

/** Must match the toast-out animation duration in styles.css. */
const LEAVE_MS = 240;
const MAX_VISIBLE = 4;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  show(kind: ToastKind, text: string, durationMs = 4000): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, kind, text, leaving: false }].slice(-MAX_VISIBLE));
    setTimeout(() => this.dismiss(id), durationMs);
  }

  /** Plays the exit animation first, then removes the toast. */
  dismiss(id: number): void {
    this.toasts.update((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => this.toasts.update((list) => list.filter((t) => t.id !== id)), LEAVE_MS);
  }
}
