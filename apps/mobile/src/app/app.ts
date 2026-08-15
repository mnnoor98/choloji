import { HttpClient } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { IonApp, IonButton, IonContent, IonHeader, IonSpinner, IonToolbar } from '@ionic/angular/standalone';
import * as L from 'leaflet';
import { AuthSession } from './auth-session';

interface OtpChallengeResponse {
  challengeId: string;
  developmentOtp?: string;
}

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  user: { mobileE164: string };
}

interface NearbyVehicle {
  id: string;
  registrationDisplay: string;
  vehicleType: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  receivedTimestampUtc: string;
}

interface NearbyResponse {
  data: NearbyVehicle[];
  meta: { radiusMeters: number; count: number };
}

interface VehicleDetail {
  vehicleId: string;
  registrationDisplay: string;
  vehicleType: string;
  driver: { driverId: string; driverDisplayName: string; verified: boolean };
  location: { latitude: number; longitude: number; receivedTimestampUtc: string };
}

interface ContactReveal {
  driverId: string;
  vehicleId: string;
  phoneNumber: string;
  remainingUniqueRevealsToday: number;
  quotaResetsAtUtc: string;
}

interface OnboardingApplication {
  id: string;
  applicantType: string;
  status: string;
  fullName: string;
  vehicleRegistration: string;
  vehicleType: string;
  requestedSelfAsDriver: boolean;
  submittedAtUtc: string;
  decisionReason?: string;
  documents: { documentType: string; status: string; expiryDate: string }[];
}

@Component({
  selector: 'app-root',
  imports: [IonApp, IonButton, IonContent, IonHeader, IonSpinner, IonToolbar, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App implements AfterViewInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthSession);
  private readonly mapElement = viewChild.required<ElementRef<HTMLElement>>('map');
  private readonly markers = L.layerGroup();
  private map?: L.Map;
  private userMarker?: L.Marker;
  private userLocation?: L.LatLng;

  protected readonly vehicles = signal<NearbyVehicle[]>([]);
  protected readonly loading = signal(true);
  protected readonly locating = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly center = signal({ latitude: 23.8103, longitude: 90.4125 });
  protected readonly updatedAt = signal<Date | null>(null);
  protected readonly authStep = signal<'phone' | 'otp'>('phone');
  protected readonly authBusy = signal(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly challengeId = signal<string | null>(null);
  protected readonly developmentOtp = signal<string | null>(null);
  protected readonly mobileNumber = signal('01700000000');
  protected readonly otp = signal('');
  protected readonly selectedVehicle = signal<VehicleDetail | null>(null);
  protected readonly detailLoading = signal(false);
  protected readonly detailError = signal<string | null>(null);
  protected readonly consentConfirmed = signal(false);
  protected readonly revealBusy = signal(false);
  protected readonly revealedContact = signal<ContactReveal | null>(null);
  protected readonly onboardingOpen = signal(false);
  protected readonly onboardingLoading = signal(false);
  protected readonly onboardingBusy = signal(false);
  protected readonly onboardingError = signal<string | null>(null);
  protected readonly onboardingApplications = signal<OnboardingApplication[]>([]);
  protected readonly onboardingForm = {
    fullName: '', nidNumber: '', presentAddress: '', permanentAddress: '',
    drivingLicenceNumber: '', licenceCategory: 'Professional', licenceExpiresOn: '2027-12-31', emergencyContact: '01700000010',
    vehicleRegistration: '', vehicleType: 'car', manufacturer: '', model: '', color: '', manufacturingYear: 2020,
    engineNumber: '', chassisNumber: '', requestedSelfAsDriver: true, termsAccepted: false,
    registrationNumber: '', registrationIssueDate: '2025-01-01', registrationExpiryDate: '2027-12-31',
    taxTokenNumber: '', taxIssueDate: '2026-01-01', taxExpiryDate: '2027-01-01',
    fitnessNumber: '', fitnessIssueDate: '2026-01-01', fitnessExpiryDate: '2027-01-01',
  };

  public ngAfterViewInit(): void {
    const center = this.center();
    this.map = L.map(this.mapElement().nativeElement, { zoomControl: false }).setView([center.latitude, center.longitude], 14);
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);
    this.markers.addTo(this.map);
    if (this.auth.authenticated()) this.loadNearby();
    else this.loading.set(false);
  }

  protected requestOtp(): void {
    this.authBusy.set(true);
    this.authError.set(null);
    this.http.post<OtpChallengeResponse>('/api/v1/auth/otp/challenges', {
      mobileNumber: this.mobileNumber(), purpose: 'RegistrationOrLogin',
    }).subscribe({
      next: response => {
        this.challengeId.set(response.challengeId);
        this.developmentOtp.set(response.developmentOtp ?? null);
        this.authStep.set('otp');
        this.authBusy.set(false);
      },
      error: () => {
        this.authError.set('OTP পাঠানো যায়নি। নম্বরটি যাচাই করে আবার চেষ্টা করুন।');
        this.authBusy.set(false);
      },
    });
  }

  protected verifyOtp(): void {
    const challengeId = this.challengeId();
    if (!challengeId) return;
    this.authBusy.set(true);
    this.authError.set(null);
    this.http.post<TokenResponse>(`/api/v1/auth/otp/challenges/${challengeId}/verify`, {
      otp: this.otp(), deviceName: 'CholoJai web',
    }).subscribe({
      next: response => {
        this.auth.set(response.accessToken, response.refreshToken, response.user.mobileE164);
        this.authBusy.set(false);
        this.loadNearby();
      },
      error: () => {
        this.authError.set('OTP সঠিক নয় অথবা মেয়াদ শেষ হয়েছে।');
        this.authBusy.set(false);
      },
    });
  }

  protected logout(): void {
    this.auth.clear();
    this.vehicles.set([]);
    this.markers.clearLayers();
    this.authStep.set('phone');
    this.challengeId.set(null);
    this.otp.set('');
  }

  protected openOnboarding(): void {
    this.onboardingOpen.set(true);
    this.onboardingLoading.set(true);
    this.onboardingError.set(null);
    this.http.get<{ data: OnboardingApplication[] }>('/api/v1/me/onboarding/applications').subscribe({
      next: response => { this.onboardingApplications.set(response.data); this.onboardingLoading.set(false); },
      error: () => { this.onboardingError.set('Application status আনা যায়নি।'); this.onboardingLoading.set(false); },
    });
  }

  protected submitOnboarding(): void {
    this.onboardingBusy.set(true);
    this.onboardingError.set(null);
    const form = this.onboardingForm;
    this.http.post('/api/v1/me/onboarding/applications', {
      fullName: form.fullName, nidNumber: form.nidNumber, presentAddress: form.presentAddress, permanentAddress: form.permanentAddress,
      drivingLicenceNumber: form.drivingLicenceNumber, licenceCategory: form.licenceCategory, licenceExpiresOn: form.licenceExpiresOn,
      emergencyContact: form.emergencyContact, vehicleRegistration: form.vehicleRegistration, vehicleType: form.vehicleType,
      manufacturer: form.manufacturer, model: form.model, color: form.color, manufacturingYear: Number(form.manufacturingYear),
      engineNumber: form.engineNumber, chassisNumber: form.chassisNumber, requestedSelfAsDriver: form.requestedSelfAsDriver,
      termsAccepted: form.termsAccepted,
      documents: [
        { documentType: 'RegistrationCertificate', documentNumber: form.registrationNumber, issueDate: form.registrationIssueDate, expiryDate: form.registrationExpiryDate },
        { documentType: 'TaxToken', documentNumber: form.taxTokenNumber, issueDate: form.taxIssueDate, expiryDate: form.taxExpiryDate },
        { documentType: 'FitnessCertificate', documentNumber: form.fitnessNumber, issueDate: form.fitnessIssueDate, expiryDate: form.fitnessExpiryDate },
      ],
    }).subscribe({
      next: () => { this.onboardingBusy.set(false); this.openOnboarding(); },
      error: error => {
        this.onboardingBusy.set(false);
        if (error.status === 409) {
          this.onboardingError.set('আপনার একটি active application ইতিমধ্যে আছে। Status আবার আনা হচ্ছে।');
          this.openOnboarding();
          return;
        }
        const validation = error.error?.errors as Record<string, string[]> | undefined;
        this.onboardingError.set(validation ? this.describeOnboardingErrors(Object.keys(validation)) : 'Application submit করা যায়নি। সংযোগ যাচাই করে আবার চেষ্টা করুন।');
      },
    });
  }

  private describeOnboardingErrors(fields: string[]): string {
    const labels: Record<string, string> = {
      fullName: 'পূর্ণ নাম', nidNumber: 'NID নম্বর', presentAddress: 'বর্তমান ঠিকানা', permanentAddress: 'স্থায়ী ঠিকানা',
      drivingLicenceNumber: 'Driving licence', licenceCategory: 'Licence category', licenceExpiresOn: 'Licence expiry',
      emergencyContact: 'Emergency mobile', vehicleRegistration: 'Registration number', vehicleType: 'Vehicle type',
      vehicle: 'Manufacturer, model ও color', manufacturingYear: 'Manufacturing year', vehicleIdentifiers: 'Engine ও chassis number',
      termsAccepted: 'Submission consent', documents: 'তিনটি required document', documentDates: 'Document number ও valid dates',
      documentTypes: 'Document type',
    };
    return `যে তথ্যগুলো ঠিক করতে হবে: ${fields.map(field => labels[field] ?? field).join(', ')}।`;
  }

  protected useMyLocation(): void {
    if (!navigator.geolocation) {
      this.error.set('এই ডিভাইসে location সুবিধা পাওয়া যাচ্ছে না।');
      return;
    }

    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.center.set({ latitude: coords.latitude, longitude: coords.longitude });
        this.showUserLocation(coords.latitude, coords.longitude);
        this.locating.set(false);
        this.loadNearby();
      },
      () => {
        this.locating.set(false);
        this.error.set('Location permission পাওয়া যায়নি। Dhaka-এর default এলাকা দেখানো হচ্ছে।');
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  protected loadNearby(): void {
    const { latitude, longitude } = this.center();
    // Keep the current map/list visible during a manual refresh. The blocking
    // loading state is only useful for the first request.
    if (this.vehicles().length === 0) this.loading.set(true);
    this.error.set(null);

    this.http.get<NearbyResponse>('/api/v1/passenger/vehicles/nearby', {
      params: { latitude, longitude, radiusMeters: 5000 },
    }).subscribe({
      next: response => {
        if (this.destroyRef.destroyed) return;
        this.vehicles.set(response.data);
        this.updatedAt.set(new Date());
        this.renderMarkers(response.data);
        this.loading.set(false);
      },
      error: () => {
        if (this.destroyRef.destroyed) return;
        this.vehicles.set([]);
        this.markers.clearLayers();
        this.error.set('কাছাকাছি গাড়ির তথ্য আনা যায়নি। API চালু আছে কি না দেখুন।');
        this.loading.set(false);
      },
    });
  }

  protected focusVehicle(vehicle: NearbyVehicle): void {
    this.map?.flyTo([vehicle.latitude, vehicle.longitude], 17, { duration: 0.8 });
  }

  protected openVehicle(vehicle: NearbyVehicle): void {
    this.focusVehicle(vehicle);
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.revealedContact.set(null);
    this.consentConfirmed.set(false);
    this.http.get<{ data: VehicleDetail }>(`/api/v1/passenger/vehicles/${vehicle.id}`).subscribe({
      next: response => {
        this.selectedVehicle.set(response.data);
        this.detailLoading.set(false);
      },
      error: () => {
        this.detailError.set('গাড়িটি এখন আর available নেই। তালিকা refresh করুন।');
        this.detailLoading.set(false);
      },
    });
  }

  protected closeVehicle(): void {
    this.selectedVehicle.set(null);
    this.detailError.set(null);
    this.revealedContact.set(null);
  }

  protected revealContact(): void {
    const vehicle = this.selectedVehicle();
    if (!vehicle || !this.consentConfirmed()) return;
    this.revealBusy.set(true);
    this.detailError.set(null);
    this.http.post<{ data: ContactReveal }>(`/api/v1/passenger/vehicles/${vehicle.vehicleId}/contact-reveals`, {
      driverId: vehicle.driver.driverId,
      consentConfirmed: true,
    }, { headers: { 'Idempotency-Key': crypto.randomUUID() } }).subscribe({
      next: response => {
        this.revealedContact.set(response.data);
        this.revealBusy.set(false);
      },
      error: error => {
        this.detailError.set(error.status === 429 ? 'আজকের contact limit শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।' : 'Driver contact এখন দেখানো যাচ্ছে না।');
        this.revealBusy.set(false);
      },
    });
  }

  protected formatDistance(distanceMeters: number): string {
    return distanceMeters < 1000 ? `${Math.round(distanceMeters)} মিটার` : `${(distanceMeters / 1000).toFixed(1)} কিমি`;
  }

  protected trackVehicle(_: number, vehicle: NearbyVehicle): string {
    return vehicle.id;
  }

  private renderMarkers(vehicles: NearbyVehicle[]): void {
    this.markers.clearLayers();
    const bounds = L.latLngBounds([]);
    for (const vehicle of vehicles) {
      const marker = L.marker([vehicle.latitude, vehicle.longitude], {
        icon: L.divIcon({
          className: 'vehicle-marker-shell',
          html: '<span class="vehicle-marker"><span></span></span>',
          iconSize: [36, 44],
          iconAnchor: [18, 42],
        }),
      });
      marker.bindPopup(`<strong>${escapeHtml(vehicle.registrationDisplay)}</strong><br>${escapeHtml(vehicle.vehicleType)} · ${escapeHtml(this.formatDistance(vehicle.distanceMeters))}`);
      marker.addTo(this.markers);
      bounds.extend([vehicle.latitude, vehicle.longitude]);
    }

    if (vehicles.length > 0) {
      if (this.userLocation) bounds.extend(this.userLocation);
      this.map?.fitBounds(bounds.pad(0.35), { maxZoom: 15, animate: true });
      window.setTimeout(() => this.map?.invalidateSize(), 0);
    } else if (this.userLocation) {
      this.map?.setView(this.userLocation, 15);
    }
  }

  private showUserLocation(latitude: number, longitude: number): void {
    this.userLocation = L.latLng(latitude, longitude);
    this.userMarker?.remove();
    this.userMarker = L.marker(this.userLocation, {
      zIndexOffset: 1000,
      icon: L.divIcon({
        className: 'user-location-marker-shell',
        html: '<span class="user-location-marker"><span></span></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      }),
    }).bindTooltip('আপনি এখানে', { direction: 'top', offset: [0, -12] }).addTo(this.map!);
  }
}

function escapeHtml(value: string): string {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
}
