import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Button } from 'primeng/button';
import { Message } from 'primeng/message';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, InputText, Password, Button, Message],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="login-header">
          <h1 class="brand">চল যাই</h1>
          <p class="brand-sub">Admin Portal</p>
        </div>

        <form (ngSubmit)="onSubmit()" #loginForm="ngForm">
          <div class="field">
            <label for="email">Email Address</label>
            <input
              id="email"
              pInputText
              type="email"
              [(ngModel)]="email"
              name="email"
              placeholder="admin@choloji.com"
              required
              class="w-full"
            />
          </div>

          <div class="field">
            <label for="password">Password</label>
            <p-password
              inputId="password"
              [(ngModel)]="password"
              name="password"
              placeholder="••••••••"
              [feedback]="false"
              [toggleMask]="true"
              styleClass="w-full"
              inputStyleClass="w-full"
              required
            />
          </div>

          @if (error) {
            <p-message severity="error" styleClass="w-full mb-3">{{ error }}</p-message>
          }

          <p-button
            type="submit"
            label="Continue"
            icon="pi pi-arrow-right"
            iconPos="right"
            styleClass="w-full"
            [loading]="loading"
          />
        </form>

        <div class="login-hint">
          <small>
            <strong>Dev accounts:</strong> admin@choloji.com / admin123 &nbsp;·&nbsp;
            verify@choloji.com / verify123
          </small>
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
    .brand {
      font-size: 2rem;
      font-weight: 700;
      color: var(--p-primary-color);
      margin: 0;
      letter-spacing: -0.03em;
    }
    .brand-sub {
      color: var(--p-text-muted-color);
      font-size: 0.85rem;
      margin: 0.25rem 0 0;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .field {
      margin-bottom: 1.25rem;
    }
    .field label {
      display: block;
      font-size: 0.875rem;
      font-weight: 500;
      margin-bottom: 0.4rem;
      color: var(--p-text-color);
    }
    .login-hint {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--p-surface-200);
      text-align: center;
      color: var(--p-text-muted-color);
      font-size: 0.78rem;
      line-height: 1.6;
    }
  `],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = '';
  loading = false;

  onSubmit(): void {
    this.error = '';
    if (!this.email || !this.password) {
      this.error = 'Email and password are required.';
      return;
    }
    this.loading = true;
    // Simulate async for UX
    setTimeout(() => {
      const result = this.auth.login(this.email, this.password);
      this.loading = false;
      if (!result.success) {
        this.error = result.error ?? 'Login failed.';
        return;
      }
      this.router.navigate(['/auth/mfa']);
    }, 400);
  }
}
