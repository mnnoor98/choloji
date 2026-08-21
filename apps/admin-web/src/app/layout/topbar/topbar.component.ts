import { Component, inject } from '@angular/core';
import { Router, ActivatedRoute, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs';
import { AsyncPipe } from '@angular/common';
import { Button } from 'primeng/button';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-topbar',
  imports: [AsyncPipe, Button],
  template: `
    <header class="topbar">
      <div class="topbar-title">
        <h1>{{ pageTitle$ | async }}</h1>
      </div>
      <div class="topbar-actions">
        <span class="topbar-user">{{ auth.user?.email }}</span>
        <p-button
          icon="pi pi-sign-out"
          label="Logout"
          severity="secondary"
          [text]="true"
          size="small"
          (onClick)="logout()"
        />
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: 56px;
      background: var(--p-surface-0);
      border-bottom: 1px solid var(--p-surface-200);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 1.5rem;
      flex-shrink: 0;
    }
    .topbar h1 {
      font-size: 1.125rem;
      font-weight: 600;
      margin: 0;
      color: var(--p-text-color);
    }
    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .topbar-user {
      font-size: 0.85rem;
      color: var(--p-text-muted-color);
    }
  `],
})
export class TopbarComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  pageTitle$ = this.router.events.pipe(
    filter(e => e instanceof NavigationEnd),
    map(() => this.getTitle()),
  );

  private getTitle(): string {
    const url = this.router.url;
    const titles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/verification/owners': 'Owner Verification Queue',
      '/verification/drivers': 'Driver Verification Queue',
      '/verification/vehicles': 'Vehicle Verification Queue',
      '/fleet/live-map': 'Live Fleet Map',
      '/fleet/vehicles': 'Fleet Vehicles',
      '/fleet/devices': 'GPS Devices',
      '/subscriptions/payments': 'Payment Queue',
      '/notifications': 'Notifications',
      '/access-management/users': 'Admin Users',
      '/audit': 'Audit Log',
    };
    for (const [path, title] of Object.entries(titles)) {
      if (url.startsWith(path)) return title;
    }
    return 'চল যাই Admin';
  }

  logout(): void {
    this.auth.logout();
  }
}
