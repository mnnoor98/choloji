import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  mobileE164: string;
}

@Injectable({ providedIn: 'root' })
export class AuthSession {
  private readonly storageKey = 'cholojai.passenger.session';
  private readonly session = signal<StoredSession | null>(this.read());

  readonly authenticated = () => this.session() !== null;
  readonly mobileNumber = () => this.session()?.mobileE164 ?? null;
  readonly accessToken = () => this.session()?.accessToken ?? null;

  set(accessToken: string, refreshToken: string, mobileE164: string): void {
    const session = { accessToken, refreshToken, mobileE164 };
    sessionStorage.setItem(this.storageKey, JSON.stringify(session));
    this.session.set(session);
  }

  clear(): void {
    sessionStorage.removeItem(this.storageKey);
    this.session.set(null);
  }

  private read(): StoredSession | null {
    try {
      const value = sessionStorage.getItem(this.storageKey);
      return value ? JSON.parse(value) as StoredSession : null;
    } catch {
      return null;
    }
  }
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  let stored: StoredSession | null = null;
  try {
    const value = sessionStorage.getItem('cholojai.passenger.session');
    stored = value ? JSON.parse(value) as StoredSession : null;
  } catch {
    stored = null;
  }
  return next(stored?.accessToken ? request.clone({ setHeaders: { Authorization: `Bearer ${stored.accessToken}` } }) : request);
};
