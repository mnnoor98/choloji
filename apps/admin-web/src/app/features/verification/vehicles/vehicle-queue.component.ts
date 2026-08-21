import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule, SortIcon } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { AdminVerificationService } from '../../../core/services/admin-verification.service';

interface VehicleApplication {
  id: string;
  registration: string;
  type: string;
  ownerName: string;
  status: string;
  submittedAt: string;
  waitHours: number;
  docExpirySoon: boolean;
}

@Component({
  selector: 'app-vehicle-queue',
  standalone: true,
  imports: [CommonModule, TableModule, SortIcon, Tag, Button, InputText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="queue-page">
      <div class="queue-header">
        <h2>Vehicle Applications <span class="count-badge">{{ pending() }} pending</span></h2>
        <input
          pInputText
          type="text"
          placeholder="Search registration, owner..."
          (input)="dt.filterGlobal($any($event.target).value, 'contains')"
          class="search-input"
        />
      </div>

      <p-table
        #dt
        [value]="applications()"
        [rows]="20"
        [paginator]="applications().length > 20"
        [globalFilterFields]="['registration', 'ownerName', 'type', 'status']"
        [rowHover]="true"
        styleClass="p-datatable-sm p-datatable-striped"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="registration">Registration <p-sorticon field="registration" /></th>
            <th>Type</th>
            <th>Owner</th>
            <th pSortableColumn="status">Status <p-sorticon field="status" /></th>
            <th>Documents</th>
            <th pSortableColumn="submittedAt">Submitted <p-sorticon field="submittedAt" /></th>
            <th pSortableColumn="waitHours">Waiting <p-sorticon field="waitHours" /></th>
            <th style="width:100px">Actions</th>
          </tr>
        </ng-template>
        <ng-template #body let-row>
          <tr>
            <td><strong class="reg">{{ row.registration }}</strong></td>
            <td>{{ row.type }}</td>
            <td>{{ row.ownerName }}</td>
            <td><p-tag [value]="row.status" [severity]="severity(row.status)" /></td>
            <td>
              @if (row.docExpirySoon) {
                <span class="doc-warn">⚠ Expiring soon</span>
              } @else {
                <span class="doc-ok">✓ OK</span>
              }
            </td>
            <td>{{ row.submittedAt | date:'dd MMM, HH:mm' }}</td>
            <td [class.overdue]="row.waitHours > 48">{{ row.waitHours }}h</td>
            <td>
              <p-button
                label="Review"
                icon="pi pi-eye"
                size="small"
                severity="secondary"
                (onClick)="review(row)"
              />
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr><td colspan="8" class="empty-msg">No applications found.</td></tr>
        </ng-template>
      </p-table>
    </div>
  `,
  styles: [`
    .queue-page { display: flex; flex-direction: column; gap: 1rem; }
    .queue-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; }
    .queue-header h2 { margin: 0; font-size: 1.1rem; font-weight: 600; display: flex; align-items: center; gap: .5rem; }
    .count-badge { background: #dbeafe; color: #1d4ed8; border-radius: 999px; padding: .15rem .6rem; font-size: .75rem; font-weight: 700; }
    .search-input { width: 260px; }
    .reg { font-family: monospace; letter-spacing: .05em; }
    .overdue { color: #dc2626; font-weight: 600; }
    .doc-warn { color: #d97706; font-weight: 600; font-size: .8rem; }
    .doc-ok { color: #16a34a; font-size: .8rem; }
    .empty-msg { text-align: center; padding: 2rem; color: var(--p-text-muted-color); }
  `],
})
export class VehicleQueueComponent implements OnInit {
  private router = inject(Router);
  private api = inject(AdminVerificationService);

  applications = signal<VehicleApplication[]>([]);

  ngOnInit(): void { this.api.list('vehicle').subscribe({next:r=>this.applications.set(r.data.map(x=>({id:x.id,registration:x.vehicleRegistration,type:x.vehicleType,ownerName:x.fullName,status:x.status,submittedAt:x.submittedAtUtc,waitHours:Math.max(0,Math.floor((Date.now()-new Date(x.submittedAtUtc).getTime())/3600000)),docExpirySoon:x.documentExpirySoon}))),error:()=>this.applications.set([])}); }

  pending = computed(() =>
    this.applications().filter(a => a.status === 'Submitted' || a.status === 'Under Review').length
  );

  severity(status: string): 'info' | 'warn' | 'success' | 'danger' | 'secondary' {
    const map: Record<string, any> = {
      'Submitted': 'info', 'Under Review': 'warn', 'Correction Required': 'warn',
      'Approved': 'success', 'Rejected': 'danger',
    };
    return map[status] ?? 'secondary';
  }

  review(row: VehicleApplication): void {
    this.router.navigate(['/verification', 'vehicles', row.id]);
  }
}
