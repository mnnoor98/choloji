import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-verification-queue',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <h1>Verification Queue</h1>
    </div>
    <div class="placeholder-content">
      <p>Owner / driver / vehicle verification queue — coming soon.</p>
    </div>
  `,
})
export class VerificationQueueComponent {}
