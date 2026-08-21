export type AdminRole = 'super_admin' | 'verification_officer' | 'finance_officer' | 'operations_officer';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  permissions: string[];
}

export interface AuthState {
  user: AdminUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
}
