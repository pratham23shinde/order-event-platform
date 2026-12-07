import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { StoreService } from './core/store.service';
import { ThemeService } from './core/theme.service';
import { ToastService } from './core/toast.service';
import { IconComponent, IconName } from './shared/icon.component';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

const NAV: NavItem[] = [
  { path: 'dashboard', label: 'Dashboard', icon: 'layout' },
  { path: 'products', label: 'Products', icon: 'box' },
  { path: 'orders', label: 'Orders', icon: 'receipt' },
  { path: 'inventory', label: 'Inventory', icon: 'layers' },
];

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Live view of orders and stock' },
  products: { title: 'Products', subtitle: 'Browse the catalogue and place orders' },
  orders: { title: 'Orders', subtitle: 'Every order and how it was resolved' },
  inventory: { title: 'Inventory', subtitle: 'Stock levels across the warehouse' },
};

@Component({
  selector: 'app-root',
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <span class="logo">S</span>
          <div>
            <strong>Shelf</strong>
            <small>Store console</small>
          </div>
        </div>

        <nav class="nav" aria-label="Main">
          @for (item of nav; track item.path) {
            <a class="nav-link" [routerLink]="'/' + item.path" routerLinkActive="active"
               ariaCurrentWhenActive="page">
              <app-icon [name]="item.icon" [size]="18" />
              <span class="nav-label">{{ item.label }}</span>
              @if (item.path === 'orders' && store.pendingCount() > 0) {
                <span class="count num">{{ store.pendingCount() }}</span>
              }
            </a>
          }
        </nav>

        <div class="side-foot">
          <div class="avatar">A</div>
          <div>
            <strong>Store admin</strong>
            <small>Demo environment</small>
          </div>
        </div>
      </aside>

      <div class="workspace">
        <header class="topbar">
          <div class="title-block">
            <h1>{{ page().title }}</h1>
            <p class="muted">{{ page().subtitle }}</p>
          </div>

          <label class="search">
            <app-icon name="search" [size]="16" />
            <input type="search" placeholder="Search products or codes"
                   [ngModel]="store.query()" (ngModelChange)="store.query.set($event)"
                   aria-label="Search">
          </label>

          <span class="conn" [class.offline]="!store.online()" [attr.aria-live]="'polite'">
            <span class="conn-dot"></span>
            {{ store.online() ? 'Live' : 'Reconnecting' }}
          </span>

          <button type="button" class="theme-toggle" (click)="theme.toggle()"
                  [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
                  [attr.aria-pressed]="theme.isDark()" [title]="theme.isDark() ? 'Light mode' : 'Dark mode'">
            <app-icon [name]="theme.isDark() ? 'sun' : 'moon'" [size]="18" />
          </button>
        </header>

        <main class="content">
          <router-outlet />
        </main>
      </div>

      <div class="toast-host" aria-live="polite">
        @for (t of toasts.toasts(); track t.id) {
          <div class="toast" role="status" [attr.data-kind]="t.kind" [class.leaving]="t.leaving">
            <span>{{ t.text }}</span>
            <button type="button" class="icon-btn" (click)="toasts.dismiss(t.id)" aria-label="Dismiss notification">
              <app-icon name="x" [size]="14" />
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .shell { display: grid; grid-template-columns: 248px 1fr; min-height: 100vh; }

    /* Sidebar */
    .sidebar {
      position: sticky; top: 0; height: 100vh;
      display: flex; flex-direction: column; gap: 24px;
      padding: 22px 14px; background: var(--surface);
      border-right: 1px solid var(--line);
    }
    .brand { display: flex; align-items: center; gap: 12px; padding: 0 10px; }
    .brand strong { display: block; font-size: 16px; line-height: 1.2; }
    .brand small { color: var(--muted); font-size: 12px; }
    .logo {
      width: 36px; height: 36px; border-radius: 11px;
      display: grid; place-items: center;
      background: linear-gradient(135deg, #6366f1, #4338ca);
      color: #fff; font-weight: 800; font-size: 17px;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.35);
    }

    .nav { display: flex; flex-direction: column; gap: 2px; }
    .nav-link {
      position: relative;
      display: flex; align-items: center; gap: 12px;
      padding: 10px 12px; border-radius: 11px;
      color: var(--ink-2); text-decoration: none; font-weight: 500;
      transition: background-color 0.2s var(--ease), color 0.2s var(--ease);
    }
    .nav-link:hover { background: var(--surface-2); color: var(--ink); }
    .nav-link.active { background: var(--brand-50); color: var(--brand); font-weight: 600; }
    .nav-link.active::before {
      content: ''; position: absolute; left: -14px; top: 10px; bottom: 10px;
      width: 3px; border-radius: 0 3px 3px 0; background: var(--brand);
      animation: fade-in 0.3s var(--ease) both;
    }
    .nav-label { flex: 1; }
    .count {
      min-width: 22px; padding: 1px 7px; border-radius: 999px; text-align: center;
      background: var(--warn-50); color: var(--warn); font-size: 12px; font-weight: 700;
      animation: pop 0.35s var(--ease-spring) both;
    }
    @keyframes pop { from { transform: scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }

    .side-foot {
      margin-top: auto; display: flex; align-items: center; gap: 12px;
      padding: 12px; border-radius: 12px; background: var(--surface-2);
    }
    .side-foot strong { display: block; font-size: 13px; }
    .side-foot small { color: var(--muted); font-size: 12px; }
    .avatar {
      width: 34px; height: 34px; border-radius: 50%;
      display: grid; place-items: center;
      background: var(--ink); color: var(--on-ink); font-weight: 600;
    }
    .theme-toggle {
      display: inline-grid; place-items: center; flex-shrink: 0;
      width: 40px; height: 40px; border-radius: 12px;
      border: 1px solid var(--line); background: var(--surface); color: var(--ink-2);
      transition: background-color 0.2s var(--ease), color 0.2s var(--ease), transform 0.2s var(--ease-spring);
    }
    .theme-toggle:hover { background: var(--surface-2); color: var(--ink); }
    .theme-toggle:active { transform: scale(0.92); }
    .theme-toggle app-icon { animation: spin-in 0.5s var(--ease) both; }
    @keyframes spin-in { from { transform: rotate(-90deg) scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }

    /* Workspace */
    .workspace { min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      position: sticky; top: 0; z-index: 5;
      display: flex; align-items: center; gap: 20px;
      padding: 18px 32px;
      background: var(--topbar-bg);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .title-block { min-width: 0; flex: 1; }
    .title-block p { font-size: 13px; margin-top: 2px; }

    .search {
      display: flex; align-items: center; gap: 8px;
      width: 300px; padding: 0 14px; height: 40px;
      border: 1px solid var(--line); border-radius: 12px;
      background: var(--surface); color: var(--muted);
      transition: border-color 0.2s var(--ease), box-shadow 0.2s var(--ease);
    }
    .search:focus-within { border-color: var(--brand); box-shadow: 0 0 0 4px var(--brand-50); }
    .search input {
      flex: 1; min-width: 0; border: none; outline: none; background: transparent;
      color: var(--ink); font-size: 14px;
    }

    .conn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 12px; border-radius: 999px;
      background: var(--ok-50); color: var(--ok); font-size: 13px; font-weight: 600;
    }
    .conn-dot {
      width: 8px; height: 8px; border-radius: 50%; background: var(--ok);
      animation: pulse 2s ease-in-out infinite;
    }
    .conn.offline { background: var(--warn-50); color: var(--warn); }
    .conn.offline .conn-dot { background: var(--warn); }

    .content { padding: 28px 32px 56px; }

    /* Toasts */
    .toast-host {
      position: fixed; right: 24px; bottom: 24px; z-index: 50;
      display: flex; flex-direction: column; gap: 10px; align-items: flex-end;
    }

    /* Responsive */
    @media (max-width: 1100px) {
      .search { width: 220px; }
    }
    @media (max-width: 860px) {
      .shell { grid-template-columns: 1fr; }
      .sidebar {
        position: sticky; top: 0; height: auto; z-index: 10;
        flex-direction: row; align-items: center; gap: 12px;
        padding: 10px 12px; overflow-x: auto;
      }
      .brand small, .side-foot { display: none; }
      .nav { flex-direction: row; }
      .nav-link { white-space: nowrap; padding: 8px 12px; }
      .nav-link.active::before { display: none; }
      .topbar { flex-wrap: wrap; padding: 14px 16px; }
      .search { order: 3; width: 100%; }
      .content { padding: 20px 16px 48px; }
    }
  `],
})
export class App {
  readonly store = inject(StoreService);
  readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  readonly theme = inject(ThemeService);

  readonly nav = NAV;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly page = computed(
    () => PAGE_TITLES[this.url().split('/')[1] ?? ''] ?? PAGE_TITLES['dashboard'],
  );
}
