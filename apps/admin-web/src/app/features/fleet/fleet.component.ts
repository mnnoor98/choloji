import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule, SortIcon } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { AdminFleetService, FleetConnectivity } from '../../core/services/admin-fleet.service';

type GpsStatus = 'Online' | 'Stale' | 'Offline' | 'No Device';

interface FleetVehicle {
  id: string;
  registration: string;
  type: string;
  ownerName: string;
  driverName: string | null;
  gpsStatus: GpsStatus;
  lastSeenMinutes: number | null;
  available: boolean;
  subscriptionActive: boolean;
}

@Component({
  selector: 'app-fleet',
  standalone: true,
  imports: [CommonModule, TableModule, SortIcon, Tag, InputText, Message],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fleet-page">
      @if (loading()) {
        <div class="load-state"><i class="pi pi-spin pi-spinner"></i> Loading vehicles from database…</div>
      }
      @if (error()) {
        <p-message severity="error">{{ error() }}</p-message>
      }

      <!-- Summary chips -->
      <div class="summary-chips">
        <div class="chip chip-online">
          <span class="chip-dot"></span>
          <strong>{{ counts().online }}</strong> Online
        </div>
        <div class="chip chip-stale">
          <span class="chip-dot"></span>
          <strong>{{ counts().stale }}</strong> Stale
        </div>
        <div class="chip chip-offline">
          <span class="chip-dot"></span>
          <strong>{{ counts().offline }}</strong> Offline
        </div>
        <div class="chip chip-nodev">
          <span class="chip-dot"></span>
          <strong>{{ counts().noDevice }}</strong> No Device
        </div>
      </div>

      <!-- Filters row -->
      <div class="filter-row">
        <input
          pInputText
          type="text"
          placeholder="Search registration, owner, driver..."
          (input)="dt.filterGlobal($any($event.target).value, 'contains')"
          class="search-input"
        />
        <div class="filter-chips">
          @for (f of statusFilters; track f.label) {
            <button
              class="filter-btn"
              [class.active]="activeFilter() === f.value"
              (click)="setFilter(f.value)"
            >{{ f.label }}</button>
          }
        </div>
      </div>

      <!-- Table -->
      <p-table
        #dt
        [value]="filteredVehicles()"
        [rows]="25"
        [paginator]="filteredVehicles().length > 25"
        [globalFilterFields]="['registration', 'ownerName', 'driverName', 'gpsStatus']"
        [rowHover]="true"
        styleClass="p-datatable-sm p-datatable-striped"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="registration">Registration <p-sorticon field="registration" /></th>
            <th>Type</th>
            <th pSortableColumn="ownerName">Owner <p-sorticon field="ownerName" /></th>
            <th>Driver</th>
            <th pSortableColumn="gpsStatus">GPS Status <p-sorticon field="gpsStatus" /></th>
            <th>Last Seen</th>
            <th>Available</th>
            <th>Subscription</th>
          </tr>
        </ng-template>
        <ng-template #body let-v>
          <tr>
            <td><strong class="mono">{{ v.registration }}</strong></td>
            <td>{{ v.type }}</td>
            <td>{{ v.ownerName }}</td>
            <td>{{ v.driverName ?? '—' }}</td>
            <td>
              <span class="gps-badge gps-{{ v.gpsStatus.toLowerCase().replace(' ', '-') }}">
                <span class="gps-dot"></span>{{ v.gpsStatus }}
              </span>
            </td>
            <td>{{ lastSeenLabel(v) }}</td>
            <td>
              @if (v.available) {
                <p-tag value="Yes" severity="success" />
              } @else {
                <p-tag value="No" severity="secondary" />
              }
            </td>
            <td>
              @if (v.subscriptionActive) {
                <p-tag value="Active" severity="success" />
              } @else {
                <p-tag value="Inactive" severity="danger" />
              }
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr><td colspan="8" class="empty-msg">No vehicles found.</td></tr>
        </ng-template>
      </p-table>
    </div>
  `,
  styles: [`
    .fleet-page { display: flex; flex-direction: column; gap: 1rem; }
    .load-state { text-align:center; padding:2rem; color:var(--p-text-muted-color); }
    .summary-chips { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .chip { display: flex; align-items: center; gap: 0.4rem; padding: 0.35rem 0.875rem; border-radius: 999px; font-size: 0.8rem; border: 1px solid; }
    .chip-dot { width: 8px; height: 8px; border-radius: 50%; }
    .chip-online { background:#dcfce7; border-color:#86efac; color:#166534; }
    .chip-online .chip-dot { background:#22c55e; }
    .chip-stale { background:#fef9c3; border-color:#fde047; color:#a16207; }
    .chip-stale .chip-dot { background:#eab308; }
    .chip-offline { background:#fee2e2; border-color:#fca5a5; color:#991b1b; }
    .chip-offline .chip-dot { background:#ef4444; }
    .chip-nodev { background:var(--p-surface-100); border-color:var(--p-surface-300); color:var(--p-text-muted-color); }
    .chip-nodev .chip-dot { background:#94a3b8; }

    .filter-row { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .search-input { width: 300px; }
    .filter-chips { display: flex; gap: 0.4rem; }
    .filter-btn { padding: 0.3rem 0.75rem; border-radius: 999px; border: 1px solid var(--p-surface-300); background: white; cursor: pointer; font-size: 0.8rem; }
    .filter-btn.active { background: var(--p-primary-color); color: white; border-color: var(--p-primary-color); }

    .gps-badge { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.8rem; font-weight: 500; }
    .gps-dot { width: 7px; height: 7px; border-radius: 50%; }
    .gps-online { color: #166534; } .gps-online .gps-dot { background: #22c55e; }
    .gps-stale { color: #a16207; } .gps-stale .gps-dot { background: #eab308; }
    .gps-offline { color: #991b1b; } .gps-offline .gps-dot { background: #ef4444; }
    .gps-no-device { color: var(--p-text-muted-color); } .gps-no-device .gps-dot { background: #94a3b8; }

    .mono { font-family: monospace; letter-spacing: 0.04em; }
    .empty-msg { text-align: center; padding: 2rem; color: var(--p-text-muted-color); }
  `],
})
export class FleetComponent implements OnInit {
  private readonly fleetApi = inject(AdminFleetService);
  vehicles = signal<FleetVehicle[]>([]);
  loading = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.fleetApi.getSnapshot().subscribe({
      next: snapshot => {
        this.vehicles.set(snapshot.vehicles.map(vehicle => ({
        id: vehicle.id,
        registration: vehicle.registration,
        type: vehicle.vehicleType,
        ownerName: '—',
        driverName: vehicle.driverName,
        gpsStatus: this.toGpsStatus(vehicle.connectivity),
        lastSeenMinutes: vehicle.lastSeenAtUtc
          ? Math.max(0, Math.floor((Date.now() - new Date(vehicle.lastSeenAtUtc).getTime()) / 60_000))
          : null,
        available: vehicle.available,
        subscriptionActive: vehicle.subscriptionActive,
        })));
        this.loading.set(false);
      },
      error: () => {
        this.vehicles.set([]);
        this.loading.set(false);
        this.error.set('Vehicle data could not be loaded from the database.');
      },
    });
  }

  activeFilter = signal<GpsStatus | 'All'>('All');

  statusFilters: { label: string; value: GpsStatus | 'All' }[] = [
    { label: 'All', value: 'All' },
    { label: '🟢 Online', value: 'Online' },
    { label: '🟡 Stale', value: 'Stale' },
    { label: '🔴 Offline', value: 'Offline' },
    { label: '⚫ No Device', value: 'No Device' },
  ];

  filteredVehicles = computed(() => {
    const f = this.activeFilter();
    return f === 'All' ? this.vehicles() : this.vehicles().filter(v => v.gpsStatus === f);
  });

  counts = computed(() => ({
    online:   this.vehicles().filter(v => v.gpsStatus === 'Online').length,
    stale:    this.vehicles().filter(v => v.gpsStatus === 'Stale').length,
    offline:  this.vehicles().filter(v => v.gpsStatus === 'Offline').length,
    noDevice: this.vehicles().filter(v => v.gpsStatus === 'No Device').length,
  }));

  setFilter(f: GpsStatus | 'All'): void { this.activeFilter.set(f); }

  lastSeenLabel(v: FleetVehicle): string {
    if (v.lastSeenMinutes === null) return '—';
    if (v.lastSeenMinutes === 0)   return 'Now';
    if (v.lastSeenMinutes < 60)   return `${v.lastSeenMinutes}m ago`;
    return `${Math.round(v.lastSeenMinutes / 60)}h ago`;
  }

  private toGpsStatus(status: FleetConnectivity): GpsStatus {
    if (status === 'Online' || status === 'Stale' || status === 'Offline') return status;
    return 'No Device';
  }
}
