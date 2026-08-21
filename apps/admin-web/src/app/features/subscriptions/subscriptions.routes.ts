import { Routes } from '@angular/router';

export const SUBSCRIPTIONS_ROUTES: Routes = [
  { path: '', redirectTo: 'payments', pathMatch: 'full' },
  {
    path: 'payments',
    loadComponent: () =>
      import('./subscriptions.component').then(m => m.SubscriptionsComponent),
  },
];
