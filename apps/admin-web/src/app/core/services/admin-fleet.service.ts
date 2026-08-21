import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type FleetConnectivity = 'Online' | 'Stale' | 'Offline' | 'Unknown' | 'NoDevice';

export interface AdminFleetVehicle {
  id: string;
  registration: string;
  vehicleType: string;
  driverName: string | null;
  deviceId: string | null;
  deviceActive: boolean;
  connectivity: FleetConnectivity;
  lastSeenAtUtc: string | null;
  latitude: number | null;
  longitude: number | null;
  speedKph: number | null;
  headingDegrees: number | null;
  available: boolean;
  subscriptionActive: boolean;
}

export interface AdminFleetSnapshot {
  generatedAtUtc: string;
  vehicles: AdminFleetVehicle[];
}

@Injectable({ providedIn: 'root' })
export class AdminFleetService {
  private readonly http = inject(HttpClient);

  getSnapshot(): Observable<AdminFleetSnapshot> {
    return this.http.get<AdminFleetSnapshot>(`${environment.apiBaseUrl}/api/v1/admin/fleet/snapshot`);
  }
}
