import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputOtp } from 'primeng/inputotp';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-mfa',
  imports: [FormsModule, InputOtp, Button, Message],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="login-header">
          <div class="mfa-icon">
            <i class="pi pi-shield"></i>
          </div>
          <h2>Two-Factor Authentication</h2>
          <p>Enter the 6-digit code from your authenticator app.</p>
        </div>

        <form (ngSubmit)="onSubmit()">
          <div class="otp-wrapper">
            <p-inputotp
              [(ngModel)]="code"
              name="code"
              [length]="6"
              [integerOnly]="true"
            />
          </div>

          @if (error) {
            <p-message severity="error" styleClass="w-full mb-3">{{ error }}</p-message>
          }

          <p-button
            type="submit"
            label="Verify & Login"
            icon="pi pi-check"
            styleClass="w-full"
            [loading]="loading"
          />

          <p-button
            label="← Back to Login"
            styleClass="w-full mt-2"
            severity="secondary"
            [text]="true"
            (onClick)="goBack()"
          />
        </form>

        <div class="login-hint">
          <small>Dev mode: any 6-digit code is accepted</small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
      padding: 1rem;
    }
    .login-card {
      background: white;
      border-radius: 12px;
      padding: 2.5rem;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }
    .login-header {
      text-align: center;
      margin-bottom: 2rem;
    }
    .mfa-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--p-primary-50);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1rem;
    }
    .mfa-icon .pi { font-size: 1.5rem; color: var(--p-primary-color); }
    .login-header h2 { margin: 0 0 0.5rem; font-size: 1.25rem; }
    .login-header p { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .otp-wrapper {
      display: flex;
      justify-content: center;
      margin-bottom: 1.5rem;
    }
    .login-hint {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--p-surface-200);
      text-align: center;
      color: var(--p-text-muted-color);
      font-size: 0.78rem;
    }
  `],
})
export class MfaComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  code = '';
  error = '';
  loading = false;

  onSubmit(): void {
    this.error = '';
    this.loading = true;
    setTimeout(() => {
      const result = this.auth.verifyMfa(this.code);
      this.loading = false;
      if (!result.success) {
        this.error = result.error ?? 'Verification failed.';
        return;
      }
      this.router.navigate(['/dashboard']);
    }, 400);
  }

  goBack(): void {
    this.router.navigate(['/auth/login']);
  }
}
