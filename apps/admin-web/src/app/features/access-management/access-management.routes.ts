import { Routes } from '@angular/router';

export const ACCESS_MANAGEMENT_ROUTES: Routes = [
  { path: '', redirectTo: 'users', pathMatch: 'full' },
  {
    path: 'users',
    loadComponent: () =>
      import('./access-management.component').then(m => m.AccessManagementComponent),
  },
];
