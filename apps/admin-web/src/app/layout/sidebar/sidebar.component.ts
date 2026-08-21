import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PERMISSIONS } from '../../core/models/permissions.model';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  permission?: string;
  children?: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="sidebar">
      <!-- Logo -->
      <div class="sidebar-logo">
        <span class="logo-text">চল যাই</span>
        <span class="logo-sub">Admin Portal</span>
      </div>

      <!-- Nav -->
      <nav class="sidebar-nav">
        @for (item of visibleItems(); track item.route) {
          <a
            class="nav-item"
            [routerLink]="item.route"
            routerLinkActive="nav-item--active"
            [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
          >
            <i class="pi {{ item.icon }}"></i>
            <span>{{ item.label }}</span>
          </a>
        }
      </nav>

      <!-- User info at bottom -->
      <div class="sidebar-footer">
        <div class="user-role">
          <i class="pi pi-user"></i>
          <div>
            <div class="user-name">{{ user()?.displayName }}</div>
            <div class="role-label">{{ roleLabel() }}</div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sidebar {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .sidebar-logo {
      padding: 1.25rem 1rem;
      border-bottom: 1px solid var(--p-surface-200);
    }
    .logo-text {
      display: block;
      font-size: 1.375rem;
      font-weight: 700;
      color: var(--p-primary-color);
      letter-spacing: -0.02em;
    }
    .logo-sub {
      font-size: 0.7rem;
      color: var(--p-text-muted-color);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .sidebar-nav {
      flex: 1;
      padding: 0.75rem 0.5rem;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.625rem 0.875rem;
      border-radius: 6px;
      color: var(--p-text-muted-color);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      transition: all 0.15s;
    }
    .nav-item:hover {
      background: var(--p-surface-100);
      color: var(--p-text-color);
    }
    .nav-item--active {
      background: var(--p-primary-50);
      color: var(--p-primary-color) !important;
      font-weight: 600;
    }
    .nav-item .pi { font-size: 1rem; width: 1.125rem; text-align: center; }
    .sidebar-footer {
      padding: 1rem;
      border-top: 1px solid var(--p-surface-200);
    }
    .user-role {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.8rem;
    }
    .user-role .pi { font-size: 1.25rem; color: var(--p-text-muted-color); }
    .user-name { font-weight: 600; color: var(--p-text-color); }
    .role-label { color: var(--p-text-muted-color); font-size: 0.75rem; }
  `],
})
export class SidebarComponent {
  private auth = inject(AuthService);
  user = computed(() => this.auth.state().user);

  roleLabel = computed(() => {
    const roles: Record<string, string> = {
      super_admin: 'Super Admin',
      verification_officer: 'Verification Officer',
      finance_officer: 'Finance Officer',
      operations_officer: 'Operations Officer',
    };
    return roles[this.user()?.role ?? ''] ?? '';
  });

  private readonly ALL_NAV: NavItem[] = [
    { label: 'Dashboard', icon: 'pi-chart-bar', route: '/dashboard' },
    { label: 'Owner Queue', icon: 'pi-users', route: '/verification/owners', permission: PERMISSIONS.VERIFICATION_OWNER_DECIDE },
    { label: 'Driver Queue', icon: 'pi-id-card', route: '/verification/drivers', permission: PERMISSIONS.VERIFICATION_DRIVER_DECIDE },
    { label: 'Vehicle Queue', icon: 'pi-car', route: '/verification/vehicles', permission: PERMISSIONS.VERIFICATION_VEHICLE_DECIDE },
    { label: 'Live Fleet Map', icon: 'pi-map', route: '/fleet/live-map', permission: PERMISSIONS.GPS_FLEET_READ },
    { label: 'Vehicles', icon: 'pi-list', route: '/fleet/vehicles', permission: PERMISSIONS.GPS_FLEET_READ },
    { label: 'GPS Devices', icon: 'pi-wifi', route: '/fleet/devices', permission: PERMISSIONS.GPS_DEVICES_MANAGE },
    { label: 'Payments', icon: 'pi-wallet', route: '/subscriptions/payments', permission: PERMISSIONS.PAYMENTS_DECIDE },
    { label: 'Notifications', icon: 'pi-bell', route: '/notifications', permission: PERMISSIONS.NOTIFICATIONS_MANAGE },
    { label: 'Admin Users', icon: 'pi-shield', route: '/access-management/users', permission: PERMISSIONS.USERS_ADMIN_MANAGE },
    { label: 'Audit Log', icon: 'pi-history', route: '/audit', permission: PERMISSIONS.AUDIT_READ },
  ];

  visibleItems = computed(() => {
    return this.ALL_NAV.filter(item =>
      !item.permission || this.auth.hasPermission(item.permission as any)
    );
  });
}
