import { Routes } from '@angular/router';

export const FLEET_ROUTES: Routes = [
  {
    path: '', redirectTo: 'vehicles', pathMatch: 'full',
  },
  {
    path: 'vehicles',
    loadComponent: () =>
      import('./fleet.component').then(m => m.FleetComponent),
  },
  {
    path: 'live-map',
    loadComponent: () => import('./live-map.component').then(m => m.LiveMapComponent),
  },
  {
    path: 'devices',
    loadComponent: () => import('./gps-devices.component').then(m => m.GpsDevicesComponent),
  },
];
