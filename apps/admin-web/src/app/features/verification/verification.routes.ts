import { Routes } from '@angular/router';

export const VERIFICATION_ROUTES: Routes = [
  { path: '', redirectTo: 'owners', pathMatch: 'full' },
  {
    path: 'owners',
    loadComponent: () =>
      import('./owners/owner-queue.component').then(m => m.OwnerQueueComponent),
  },
  {
    path: 'drivers',
    loadComponent: () =>
      import('./drivers/driver-queue.component').then(m => m.DriverQueueComponent),
  },
  {
    path: 'vehicles',
    loadComponent: () =>
      import('./vehicles/vehicle-queue.component').then(m => m.VehicleQueueComponent),
  },
  {
    path: ':type/:id',
    loadComponent: () =>
      import('./detail/verification-detail.component').then(m => m.VerificationDetailComponent),
  },
];
