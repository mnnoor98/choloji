import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule, SortIcon } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Textarea } from 'primeng/textarea';
import { Message } from 'primeng/message';

type PaymentStatus = 'Pending' | 'Approved' | 'Rejected' | 'Verification Failed';

interface PaymentRecord {
  id: string;
  vehicleRegistration: string;
  ownerName: string;
  amount: number;
  method: string;
  transactionRef: string;
  submittedAt: string;
  status: PaymentStatus;
}

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, SortIcon, Tag, Button, Dialog, Textarea, Message],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sub-page">

      <div class="page-header">
        <h2>Payment Queue <span class="count-badge">{{ pending() }} pending</span></h2>
      </div>

      <p-table
        [value]="payments"
        [rows]="20"
        [paginator]="payments.length > 20"
        [rowHover]="true"
        styleClass="p-datatable-sm p-datatable-striped"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="vehicleRegistration">Vehicle <p-sorticon field="vehicleRegistration" /></th>
            <th pSortableColumn="ownerName">Owner <p-sorticon field="ownerName" /></th>
            <th pSortableColumn="amount">Amount <p-sorticon field="amount" /></th>
            <th>Method</th>
            <th>Transaction Ref</th>
            <th pSortableColumn="submittedAt">Submitted <p-sorticon field="submittedAt" /></th>
            <th pSortableColumn="status">Status <p-sorticon field="status" /></th>
            <th style="width:180px">Actions</th>
          </tr>
        </ng-template>
        <ng-template #body let-p>
          <tr>
            <td><strong class="mono">{{ p.vehicleRegistration }}</strong></td>
            <td>{{ p.ownerName }}</td>
            <td><strong>৳{{ p.amount | number }}</strong></td>
            <td>{{ p.method }}</td>
            <td class="mono">{{ p.transactionRef }}</td>
            <td>{{ p.submittedAt | date:'dd MMM, HH:mm' }}</td>
            <td><p-tag [value]="p.status" [severity]="severity(p.status)" /></td>
            <td>
              @if (p.status === 'Pending') {
                <div style="display:flex;gap:.4rem">
                  <p-button label="Approve" icon="pi pi-check" size="small" severity="success" (onClick)="openAction(p, 'Approved')" />
                  <p-button label="Reject" icon="pi pi-times" size="small" severity="danger" (onClick)="openAction(p, 'Rejected')" />
                </div>
              } @else {
                <span class="done-label">Done</span>
              }
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <!-- Confirm Dialog -->
    <p-dialog
      [header]="dialogHeader()"
      [(visible)]="dialogVisible"
      [modal]="true"
      [style]="{ width: '440px' }"
      (onHide)="closeDialog()"
    >
      @if (pendingAction() === 'Rejected') {
        <div style="display:flex;flex-direction:column;gap:.5rem;margin-bottom:.5rem">
          <label class="lbl">Rejection Reason <span style="color:#dc2626">*</span></label>
          <textarea pTextarea rows="3" [(ngModel)]="rejectReason" placeholder="e.g. Transaction reference not found..." style="width:100%"></textarea>
          @if (reasonError()) {
            <p-message severity="error">{{ reasonError() }}</p-message>
          }
        </div>
      } @else {
        <p style="margin:0">Confirm approval of <strong>৳{{ selected()?.amount | number }}</strong> payment from <strong>{{ selected()?.ownerName }}</strong>?</p>
      }
      <ng-template #footer>
        <p-button label="Cancel" severity="secondary" [text]="true" (onClick)="closeDialog()" />
        <p-button
          [label]="pendingAction() === 'Approved' ? 'Approve' : 'Reject'"
          [severity]="pendingAction() === 'Approved' ? 'success' : 'danger'"
          (onClick)="confirm()"
        />
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .sub-page { display: flex; flex-direction: column; gap: 1rem; }
    .page-header { display: flex; align-items: center; gap: .75rem; }
    .page-header h2 { margin: 0; font-size: 1.1rem; font-weight: 600; }
    .count-badge { background:#dbeafe;color:#1d4ed8;border-radius:999px;padding:.15rem .6rem;font-size:.75rem;font-weight:700; }
    .mono { font-family: monospace; letter-spacing:.04em; }
    .lbl { font-size:.8rem; font-weight:500; color:var(--p-text-muted-color); }
    .done-label { font-size:.8rem; color:var(--p-text-muted-color); }
  `],
})
export class SubscriptionsComponent {
  payments: PaymentRecord[] = [
    { id: 'p1', vehicleRegistration: 'DHAKA-23-1234', ownerName: 'Md. Karim Uddin', amount: 2500, method: 'bKash', transactionRef: 'BK24082101AAA', submittedAt: '2026-08-21T09:00:00Z', status: 'Pending' },
    { id: 'p2', vehicleRegistration: 'DHAKA-11-9999', ownerName: 'ABC Transport Ltd.', amount: 2500, method: 'Nagad', transactionRef: 'NG24082102BBB', submittedAt: '2026-08-21T10:30:00Z', status: 'Pending' },
    { id: 'p3', vehicleRegistration: 'CTG-22-5555', ownerName: 'Reza Ahmed', amount: 2500, method: 'bKash', transactionRef: 'BK24082003CCC', submittedAt: '2026-08-20T14:00:00Z', status: 'Approved' },
    { id: 'p4', vehicleRegistration: 'SYLHET-20-1111', ownerName: 'Sumon Khan', amount: 2500, method: 'Rocket', transactionRef: 'RK24081904DDD', submittedAt: '2026-08-19T11:00:00Z', status: 'Rejected' },
  ];

  pending = computed(() => this.payments.filter(p => p.status === 'Pending').length);

  dialogVisible = false;
  selected     = signal<PaymentRecord | null>(null);
  pendingAction = signal<'Approved' | 'Rejected' | null>(null);
  rejectReason  = '';
  reasonError   = signal<string>('');

  dialogHeader = computed(() =>
    this.pendingAction() === 'Approved' ? 'Confirm Approval' : 'Reject Payment'
  );

  severity(status: PaymentStatus): 'warn' | 'success' | 'danger' | 'secondary' {
    const map: Record<PaymentStatus, any> = {
      'Pending': 'warn', 'Approved': 'success', 'Rejected': 'danger', 'Verification Failed': 'danger',
    };
    return map[status];
  }

  openAction(p: PaymentRecord, action: 'Approved' | 'Rejected'): void {
    this.selected.set(p);
    this.pendingAction.set(action);
    this.rejectReason = '';
    this.reasonError.set('');
    this.dialogVisible = true;
  }

  closeDialog(): void {
    this.dialogVisible = false;
    this.pendingAction.set(null);
    this.selected.set(null);
  }

  confirm(): void {
    if (this.pendingAction() === 'Rejected' && this.rejectReason.trim().length < 5) {
      this.reasonError.set('Please enter a rejection reason.');
      return;
    }
    const p = this.selected();
    if (p) {
      p.status = this.pendingAction()!;
    }
    this.closeDialog();
  }
}
