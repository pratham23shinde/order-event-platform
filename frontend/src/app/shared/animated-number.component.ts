import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal } from '@angular/core';

const TWEEN_MS = 700;

/** Counts smoothly to a new value. Respects prefers-reduced-motion. */
@Component({
  selector: 'app-animated-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ text() }}`,
})
export class AnimatedNumberComponent {
  readonly value = input.required<number>();

  readonly text = signal('0');
  private shown = 0;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    effect(() => this.tweenTo(this.value()));
  }

  private tweenTo(target: number): void {
    cancelAnimationFrame(this.frame);
    const from = this.shown;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || from === target) {
      this.render(target);
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / TWEEN_MS);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      this.render(from + (target - from) * eased);
      if (t < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.frame = requestAnimationFrame(step);
  }

  private render(value: number): void {
    this.shown = value;
    this.text.set(Math.round(value).toLocaleString());
  }
}
