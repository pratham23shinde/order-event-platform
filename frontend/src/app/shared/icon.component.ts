import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'layout' | 'box' | 'receipt' | 'layers' | 'check' | 'x' | 'alert' | 'search' | 'arrow' | 'cart'
  | 'sun' | 'moon';

/** Inline stroke icons (24x24 grid), so no icon font or image request is needed. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
         stroke-linecap="round" stroke-linejoin="round"
         [style.width.px]="size()" [style.height.px]="size()" aria-hidden="true">
      @switch (name()) {
        @case ('layout') {
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        }
        @case ('box') {
          <path d="M21 8 12 3 3 8v8l9 5 9-5V8z" />
          <path d="m3 8 9 5 9-5M12 13v8" />
        }
        @case ('receipt') {
          <path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" />
          <path d="M9 7h6M9 11h6M9 15h4" />
        }
        @case ('layers') {
          <path d="m12 3 9 4.5-9 4.5-9-4.5z" />
          <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
        }
        @case ('check') { <path d="m5 12 5 5 9-10" /> }
        @case ('x') { <path d="M18 6 6 18M6 6l12 12" /> }
        @case ('alert') {
          <path d="M12 9v4M12 17h.01" />
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        }
        @case ('arrow') { <path d="M5 12h14M13 6l6 6-6 6" /> }
        @case ('sun') {
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        }
        @case ('moon') {
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        }
        @case ('cart') {
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="18" cy="20" r="1.5" />
          <path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6" />
        }
      }
    </svg>
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    svg { display: block; }
  `],
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(18);
}
