import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OrderStatus } from '../models';

const LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Declined',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [attr.data-status]="status()">
      <span class="dot" aria-hidden="true"></span>{{ label() }}
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px;
      font-size: 12px; font-weight: 600; line-height: 1.4; white-space: nowrap;
    }
    .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

    .badge[data-status='PENDING'] { background: var(--warn-50); color: var(--warn); }
    .badge[data-status='PENDING'] .dot { animation: pulse 1.4s ease-in-out infinite; }
    .badge[data-status='CONFIRMED'] { background: var(--ok-50); color: var(--ok); }
    .badge[data-status='REJECTED'] { background: var(--bad-50); color: var(--bad); }
  `],
})
export class StatusBadgeComponent {
  readonly status = input.required<OrderStatus>();
  readonly label = computed(() => LABELS[this.status()]);
}
