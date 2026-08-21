import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminUser, AdminRole, AuthState } from '../models/user.model';
import { ROLE_PERMISSIONS, Permission } from '../models/permissions.model';

// Mock admin users for frontend-first development
const MOCK_USERS: Record<string, { password: string; user: AdminUser }> = {
  'admin@choloji.com': {
    password: 'admin123',
    user: {
      id: '1',
      email: 'admin@choloji.com',
      displayName: 'Super Admin',
      role: 'super_admin',
      permissions: ROLE_PERMISSIONS['super_admin'],
    },
  },
  'verify@choloji.com': {
    password: 'verify123',
    user: {
      id: '2',
      email: 'verify@choloji.com',
      displayName: 'Verification Officer',
      role: 'verification_officer',
      permissions: ROLE_PERMISSIONS['verification_officer'],
    },
  },
  'finance@choloji.com': {
    password: 'finance123',
    user: {
      id: '3',
      email: 'finance@choloji.com',
      displayName: 'Finance Officer',
      role: 'finance_officer',
      permissions: ROLE_PERMISSIONS['finance_officer'],
    },
  },
  'ops@choloji.com': {
    password: 'ops123',
    user: {
      id: '4',
      email: 'ops@choloji.com',
      displayName: 'Operations Officer',
      role: 'operations_officer',
      permissions: ROLE_PERMISSIONS['operations_officer'],
    },
  },
};

const STORAGE_KEY = 'choloji_admin_auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _state = signal<AuthState>({
    user: null,
    accessToken: null,
    isAuthenticated: false,
  });

  readonly state = this._state.asReadonly();

  constructor(private router: Router) {
    this.restoreSession();
  }

  get user(): AdminUser | null {
    return this._state().user;
  }

  get isAuthenticated(): boolean {
    return this._state().isAuthenticated;
  }

  login(email: string, password: string): { success: boolean; requiresMfa: boolean; error?: string } {
    const match = MOCK_USERS[email.toLowerCase()];
    if (!match || match.password !== password) {
      return { success: false, requiresMfa: false, error: 'Invalid email or password.' };
    }
    // Store pending user for MFA step
    sessionStorage.setItem('choloji_pending_user', JSON.stringify(match.user));
    return { success: true, requiresMfa: true };
  }

  verifyMfa(code: string): { success: boolean; error?: string } {
    // In mock mode any 6-digit code works
    if (!/^\d{6}$/.test(code)) {
      return { success: false, error: 'Enter a 6-digit code.' };
    }
    const pendingRaw = sessionStorage.getItem('choloji_pending_user');
    if (!pendingRaw) {
      return { success: false, error: 'Session expired. Please login again.' };
    }
    const user: AdminUser = JSON.parse(pendingRaw);
    const token = `mock-token-${Date.now()}`;
    const state: AuthState = { user, accessToken: token, isAuthenticated: true };
    this._state.set(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    sessionStorage.removeItem('choloji_pending_user');
    return { success: true };
  }

  logout(): void {
    this._state.set({ user: null, accessToken: null, isAuthenticated: false });
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem('choloji_pending_user');
    this.router.navigate(['/auth/login']);
  }

  hasPermission(permission: Permission): boolean {
    return this._state().user?.permissions.includes(permission) ?? false;
  }

  hasRole(role: AdminRole): boolean {
    return this._state().user?.role === role;
  }

  private restoreSession(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const state: AuthState = JSON.parse(raw);
        if (state.isAuthenticated && state.user) {
          this._state.set(state);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}
