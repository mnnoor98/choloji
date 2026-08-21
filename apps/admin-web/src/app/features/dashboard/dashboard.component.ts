import { Component } from '@angular/core';
import { Card } from 'primeng/card';
import { Tag } from 'primeng/tag';
import { Button } from 'primeng/button';
import { RouterLink } from '@angular/router';

interface StatCard {
  title: string;
  value: number;
  icon: string;
  color: string;
  route: string;
  badge?: string;
  badgeSeverity?: 'warn' | 'danger' | 'info';
}

interface Alert {
  message: string;
  severity: 'warn' | 'danger' | 'info';
  route: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [Card, Tag, Button, RouterLink],
  template: `
    <div class="dashboard">
      <!-- Summary Cards -->
      <section class="stats-grid">
        @for (card of statCards; track card.title) {
          <a [routerLink]="card.route" class="stat-card-link">
            <div class="stat-card">
              <div class="stat-icon" [style.background]="card.color + '15'">
                <i class="pi {{ card.icon }}" [style.color]="card.color"></i>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ card.value }}</div>
                <div class="stat-title">{{ card.title }}</div>
              </div>
              @if (card.badge) {
                <p-tag
                  [value]="card.badge"
                  [severity]="card.badgeSeverity ?? 'info'"
                  styleClass="stat-badge"
                />
              }
            </div>
          </a>
        }
      </section>

      <!-- Alerts -->
      @if (alerts.length) {
        <section class="alerts-section">
          <h3 class="section-title">
            <i class="pi pi-exclamation-triangle"></i>
            Attention Required
          </h3>
          <div class="alerts-list">
            @for (alert of alerts; track alert.message) {
              <div class="alert-item alert-{{ alert.severity }}">
                <span>{{ alert.message }}</span>
                <a [routerLink]="alert.route" class="alert-link">View →</a>
              </div>
            }
          </div>
        </section>
      }

      <!-- Two-column bottom -->
      <div class="dashboard-bottom">
        <!-- Recent Verification Activity -->
        <p-card header="Pending Verification" styleClass="h-full">
          <div class="activity-list">
            @for (item of recentActivity; track item.id) {
              <div class="activity-item">
                <div class="activity-dot dot-{{ item.type }}"></div>
                <div class="activity-text">
                  <span class="activity-name">{{ item.name }}</span>
                  <span class="activity-meta">{{ item.type }} · {{ item.time }}</span>
                </div>
                <p-tag [value]="item.status" [severity]="statusSeverity(item.status)" />
              </div>
            }
          </div>
          <p-button
            label="View All Queues"
            [routerLink]="'/verification/owners'"
            severity="secondary"
            [text]="true"
            styleClass="mt-3"
          />
        </p-card>

        <!-- Fleet Summary -->
        <p-card header="Fleet Status" styleClass="h-full">
          <div class="fleet-stats">
            @for (stat of fleetStats; track stat.label) {
              <div class="fleet-stat-row">
                <div class="fleet-stat-dot" [style.background]="stat.color"></div>
                <span class="fleet-stat-label">{{ stat.label }}</span>
                <span class="fleet-stat-count">{{ stat.count }}</span>
              </div>
            }
          </div>
          <div class="fleet-progress">
            <div class="progress-bar">
              <div class="progress-fill online" [style.width.%]="onlinePercent"></div>
              <div class="progress-fill stale" [style.width.%]="stalePercent"></div>
              <div class="progress-fill offline" [style.width.%]="offlinePercent"></div>
            </div>
          </div>
          <p-button
            label="Open Fleet Map"
            [routerLink]="'/fleet/live-map'"
            severity="secondary"
            [text]="true"
            styleClass="mt-3"
          />
        </p-card>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { display: flex; flex-direction: column; gap: 1.5rem; }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1rem;
    }
    .stat-card-link { text-decoration: none; }
    .stat-card {
      background: white;
      border-radius: 10px;
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      border: 1px solid var(--p-surface-200);
      transition: box-shadow 0.15s, transform 0.15s;
      position: relative;
      cursor: pointer;
    }
    .stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08); transform: translateY(-1px); }
    .stat-icon {
      width: 48px; height: 48px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .stat-icon .pi { font-size: 1.375rem; }
    .stat-value { font-size: 1.75rem; font-weight: 700; line-height: 1; color: var(--p-text-color); }
    .stat-title { font-size: 0.8rem; color: var(--p-text-muted-color); margin-top: 0.2rem; }
    .stat-badge { position: absolute; top: 0.75rem; right: 0.75rem; }

    .section-title {
      font-size: 0.9rem; font-weight: 600; margin: 0 0 0.75rem;
      display: flex; align-items: center; gap: 0.4rem;
      color: var(--p-text-muted-color);
    }
    .alerts-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .alert-item {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.875rem;
    }
    .alert-warn { background: #fef9c3; color: #a16207; border-left: 3px solid #ca8a04; }
    .alert-danger { background: #fee2e2; color: #991b1b; border-left: 3px solid #dc2626; }
    .alert-info { background: #dbeafe; color: #1d4ed8; border-left: 3px solid #2563eb; }
    .alert-link { font-weight: 600; text-decoration: none; color: inherit; }

    .dashboard-bottom { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    @media (max-width: 900px) { .dashboard-bottom { grid-template-columns: 1fr; } }

    .activity-list { display: flex; flex-direction: column; gap: 0.875rem; }
    .activity-item {
      display: flex; align-items: center; gap: 0.75rem;
    }
    .activity-dot {
      width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
    }
    .dot-Owner { background: #6366f1; }
    .dot-Driver { background: #0ea5e9; }
    .dot-Vehicle { background: #f59e0b; }
    .activity-text { flex: 1; }
    .activity-name { display: block; font-size: 0.875rem; font-weight: 500; }
    .activity-meta { font-size: 0.75rem; color: var(--p-text-muted-color); }

    .fleet-stats { display: flex; flex-direction: column; gap: 0.625rem; }
    .fleet-stat-row {
      display: flex; align-items: center; gap: 0.625rem;
    }
    .fleet-stat-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .fleet-stat-label { flex: 1; font-size: 0.875rem; }
    .fleet-stat-count { font-weight: 600; font-size: 0.9rem; }
    .fleet-progress { margin-top: 1rem; }
    .progress-bar {
      height: 8px; border-radius: 4px; background: var(--p-surface-200);
      display: flex; overflow: hidden;
    }
    .progress-fill { height: 100%; transition: width 0.5s; }
    .progress-fill.online { background: #22c55e; }
    .progress-fill.stale { background: #f59e0b; }
    .progress-fill.offline { background: #ef4444; }
  `],
})
export class DashboardComponent {
  // Mock dashboard data
  statCards: StatCard[] = [
    { title: 'Pending Owner Reviews', value: 12, icon: 'pi-users', color: '#6366f1', route: '/verification/owners', badge: 'Action needed', badgeSeverity: 'warn' },
    { title: 'Pending Driver Reviews', value: 8, icon: 'pi-id-card', color: '#0ea5e9', route: '/verification/drivers' },
    { title: 'Pending Vehicle Reviews', value: 5, icon: 'pi-car', color: '#f59e0b', route: '/verification/vehicles' },
    { title: 'Payment Queue', value: 3, icon: 'pi-wallet', color: '#22c55e', route: '/subscriptions/payments' },
    { title: 'Online Vehicles', value: 47, icon: 'pi-map-marker', color: '#22c55e', route: '/fleet/live-map' },
    { title: 'Expiring Documents', value: 6, icon: 'pi-file', color: '#ef4444', route: '/verification/vehicles', badge: 'Urgent', badgeSeverity: 'danger' },
    { title: 'Failed Notifications', value: 2, icon: 'pi-bell', color: '#f97316', route: '/notifications' },
    { title: 'Active Admin Users', value: 7, icon: 'pi-shield', color: '#8b5cf6', route: '/access-management/users' },
  ];

  alerts: Alert[] = [
    { message: '6 vehicle documents expiring within 7 days', severity: 'danger', route: '/verification/vehicles' },
    { message: '12 owner applications pending review for more than 48 hours', severity: 'warn', route: '/verification/owners' },
    { message: '2 notification delivery failures in the last hour', severity: 'info', route: '/notifications' },
  ];

  recentActivity = [
    { id: 1, name: 'Md. Karim Uddin', type: 'Owner', status: 'Submitted', time: '12 min ago' },
    { id: 2, name: 'Rahim Ali', type: 'Driver', status: 'Under Review', time: '35 min ago' },
    { id: 3, name: 'Dhaka Metro-23-1234', type: 'Vehicle', status: 'Correction Required', time: '1 hr ago' },
    { id: 4, name: 'Salam Hossain', type: 'Driver', status: 'Submitted', time: '2 hr ago' },
    { id: 5, name: 'ABC Transport Ltd.', type: 'Owner', status: 'Under Review', time: '3 hr ago' },
  ];

  fleetStats = [
    { label: 'Online (GPS active)', count: 47, color: '#22c55e' },
    { label: 'Stale (last seen < 2 min)', count: 9, color: '#f59e0b' },
    { label: 'Offline', count: 18, color: '#ef4444' },
    { label: 'Not eligible', count: 31, color: '#94a3b8' },
  ];

  get total() { return 47 + 9 + 18 + 31; }
  get onlinePercent() { return (47 / this.total) * 100; }
  get stalePercent() { return (9 / this.total) * 100; }
  get offlinePercent() { return (18 / this.total) * 100; }

  statusSeverity(status: string): 'warn' | 'danger' | 'info' | 'success' | 'secondary' | undefined {
    const map: Record<string, any> = {
      'Submitted': 'info',
      'Under Review': 'warn',
      'Approved': 'success',
      'Rejected': 'danger',
      'Correction Required': 'warn',
    };
    return map[status];
  }
}
