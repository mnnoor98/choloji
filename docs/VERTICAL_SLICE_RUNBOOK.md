# GPS-to-Passenger Vertical Slice Runbook

## Prerequisites

- Docker Compose
- .NET 10 SDK
- Node.js/npm

## 1. Start PostgreSQL/PostGIS

Copy `.env.example` to `.env`, replace placeholder secrets, then run:

```powershell
docker compose up -d postgres
```

On a fresh volume, scripts in `database/` create the PostGIS schema and one eligible demo vehicle/device.
While the API runs in Development, it also seeds and refreshes the four vehicles in
`database/003_nearby_demo_fleet.sql` every 20 seconds. The demo fleet therefore remains
visible without running a separate PowerShell refresh loop. This service is not enabled
outside Development.

## 2. Configure and run the API

Set values in the current PowerShell session. Use the same database password and simulator secret from `.env`:

```powershell
$env:ConnectionStrings__CholoJai='Host=localhost;Port=5432;Database=chologi_db;Username=postgres;Password=YOUR_PASSWORD'
$env:GpsIngestion__DeviceSecrets__sim-device-001='YOUR_DEVICE_SECRET'
dotnet run --project src/CholoJai.Api --urls http://localhost:5000
```

## 3. Send a simulated point

In another terminal:

```powershell
$env:GPS_API_BASE_URL='http://localhost:5000'
$env:GPS_SIMULATOR_DEVICE_ID='sim-device-001'
$env:GPS_SIMULATOR_SECRET='YOUR_DEVICE_SECRET'
npm start --prefix apps/gps-simulator
```

## 4. Query nearby eligible vehicles

Within 60 seconds of the simulated update:

```powershell
Invoke-RestMethod 'http://localhost:5000/api/v1/passenger/vehicles/nearby?latitude=23.8103&longitude=90.4125&radiusMeters=5000'
```

After 60 seconds the vehicle becomes stale and is excluded; after 120 seconds its computed state is offline. Send another simulator message to make it discoverable again.

## Security Notes

- Device secrets are environment configuration and are not stored in Git.
- Requests use HMAC-SHA256, a five-minute timestamp window, and nonce replay protection.
- The current replay cache is process-local for this vertical slice. Production multi-replica deployment must use Redis-backed replay protection.
- Passenger authentication/consent is part of the subsequent identity vertical slice; this endpoint currently proves GPS-to-spatial-query behavior only.
