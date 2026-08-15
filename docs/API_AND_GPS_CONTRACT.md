# চল যাই — MVP API and GPS Ingestion Contract

- **Status:** Proposed implementation baseline
- **Created:** 14 August 2026
- **Style:** HTTPS JSON REST API plus authorized real-time updates
- **Base path:** `/api/v1`

## 1. Contract Principles

1. The server is authoritative for authentication, authorization, state transitions, quota, and eligibility.
2. Public/mobile clients never receive private files, raw sensitive identifiers, or driver phone numbers through general list/detail endpoints.
3. IDs are opaque UUID strings; clients must not infer ordering or ownership from them.
4. Request and response JSON uses `camelCase`; timestamps use ISO 8601 UTC.
5. Calendar dates use `YYYY-MM-DD` and are interpreted according to the documented business timezone where applicable.
6. State and reason codes are stable English identifiers; clients localize their display text.
7. Mutations support idempotency or optimistic concurrency where duplicate execution is harmful.
8. All endpoints are versioned. Breaking changes require a new API version or an approved compatibility strategy.

## 2. Common Headers

```http
Authorization: Bearer <access-token>
Content-Type: application/json
Accept-Language: bn | en
X-Correlation-Id: <client-generated-uuid>        # optional; server creates one if absent
Idempotency-Key: <opaque-unique-key>             # required for selected POST actions
If-Match: "<row-version-etag>"                   # required for selected updates
```

- Access tokens last 15 minutes.
- Refresh tokens use the approved rotation/reuse-detection policy.
- Correlation IDs are returned in the response and logs without including secrets.
- `Idempotency-Key` is scoped to authenticated actor, endpoint, and normalized request fingerprint.

## 3. Standard Response and Error

Successful single-resource response:

```json
{
  "data": {},
  "meta": {
    "correlationId": "0198..."
  }
}
```

Error response (`application/problem+json`):

```json
{
  "type": "https://api.cholojai.example/problems/driver-already-assigned",
  "title": "The driver already has an active assignment.",
  "status": 409,
  "code": "DRIVER_ALREADY_ASSIGNED",
  "detail": "A safe user-facing explanation.",
  "correlationId": "0198...",
  "errors": {
    "driverId": ["DRIVER_ALREADY_ASSIGNED"]
  }
}
```

The API never returns stack traces, SQL details, secret/provider responses, or existence-revealing authentication errors.

Common codes:

```text
AUTHENTICATION_REQUIRED
PERMISSION_DENIED
RESOURCE_NOT_FOUND
VALIDATION_FAILED
CONCURRENCY_CONFLICT
IDEMPOTENCY_CONFLICT
INVALID_STATE_TRANSITION
RATE_LIMITED
ACCOUNT_BLOCKED
DRIVER_ALREADY_ASSIGNED
DRIVER_NOT_ELIGIBLE
VEHICLE_NOT_OWNED
CONTACT_QUOTA_EXCEEDED
VEHICLE_NOT_PUBLICLY_ELIGIBLE
GPS_MESSAGE_REJECTED
```

## 4. Pagination, Filtering, and Limits

List endpoints use cursor pagination:

```json
{
  "data": [],
  "meta": {
    "nextCursor": "opaque-or-null",
    "pageSize": 20,
    "correlationId": "0198..."
  }
}
```

- Default page size: 20; maximum: 100 for admin lists and lower where sensitive/high-cost.
- Cursors are opaque and tied to normalized sort/filter criteria.
- User-entered search terms have minimum/maximum lengths and rate limits.
- Spatial radius, result count, date range, and history resolution are server-capped.

## 5. Authentication API

### Request OTP

`POST /auth/otp/challenges`

```json
{
  "mobileNumber": "+8801XXXXXXXXX",
  "purpose": "LoginOrRegistration"
}
```

- Public, rate-limited by mobile/IP/device patterns.
- Always returns a generic accepted response.
- Does not reveal account existence.

### Verify OTP

`POST /auth/otp/challenges/{challengeId}/verify`

```json
{
  "otp": "123456",
  "device": {
    "installationId": "opaque-installation-id",
    "platform": "android",
    "appVersion": "1.0.0"
  }
}
```

Returns short-lived access credentials and rotating refresh credentials using the client-specific secure delivery method.

### Refresh Session

`POST /auth/sessions/refresh`

- Rotates the refresh token on every success.
- Requires an idempotency/retry strategy that does not create multiple valid successor tokens.
- Reuse of a rotated token revokes its family.

### Logout

`POST /auth/sessions/logout`

- Revokes current session; `POST /auth/sessions/logout-all` revokes all user sessions after recent authentication.

### Admin Authentication

```text
POST /admin/auth/login
POST /admin/auth/mfa/verify
POST /admin/auth/refresh
POST /admin/auth/logout
```

Admin login requires password plus TOTP MFA and uses protected browser session handling.

## 6. Account, Consent, and Role Profiles

```text
GET    /me
GET    /me/roles
GET    /me/sessions
DELETE /me/sessions/{sessionId}
GET    /policies/current
POST   /me/consents
POST   /me/deletion-requests

GET    /me/owner-profile
POST   /me/owner-profile
PATCH  /me/owner-profile
POST   /me/owner-profile/submit

GET    /me/driver-profile
POST   /me/driver-profile
PATCH  /me/driver-profile
POST   /me/driver-profile/submit
```

- Profile update accepts `If-Match` and only fields editable in the current state.
- Submit validates completeness and creates/version-controls the verification case.
- `GET /me` returns role/profile summaries, not sensitive document values.

## 7. File Upload Contract

Recommended direct-to-private-storage flow:

```text
POST /uploads/intents
POST /uploads/{uploadId}/complete
GET  /uploads/{uploadId}/status
```

Create intent request:

```json
{
  "purpose": "DriverLicenceFront",
  "contentType": "image/jpeg",
  "sizeBytes": 845321,
  "sha256": "base64-digest"
}
```

Response contains a short-lived upload target, allowed headers, maximum size, and expiry. Completion does not make the file trusted: malware/type/checksum validation must pass before it can be attached to a submission.

Private download/view access uses an audited endpoint that issues a short-lived signed URL only after permission and purpose checks.

## 8. Owner Vehicle API

```text
GET    /owner/vehicles
POST   /owner/vehicles
GET    /owner/vehicles/{vehicleId}
PATCH  /owner/vehicles/{vehicleId}
POST   /owner/vehicles/{vehicleId}/submit
GET    /owner/vehicles/{vehicleId}/eligibility
GET    /owner/vehicles/{vehicleId}/documents
POST   /owner/vehicles/{vehicleId}/documents
POST   /owner/vehicles/{vehicleId}/availability
```

`GET /owner/vehicles` returns only vehicles currently owned by the authenticated owner and supports pagination. The backend checks ownership again on every item endpoint.

Availability request:

```json
{
  "state": "Available"
}
```

Response contains saved human intent plus current derived eligibility and authorized reason codes.

## 9. Driver Assignment API

```text
GET    /owner/vehicles/{vehicleId}/driver-assignment
POST   /owner/vehicles/{vehicleId}/driver-assignment
DELETE /owner/vehicles/{vehicleId}/driver-assignment
GET    /driver/current-assignment
POST   /driver/current-assignment/availability
```

Assign driver request (`Idempotency-Key` required):

```json
{
  "driverProfileId": "uuid",
  "expectedCurrentAssignmentId": "uuid-or-null"
}
```

For self-assignment, the owner sends their own driver-profile ID; the server applies identical verification, licence-category, suspension, and single-active-assignment checks.

Removal request:

```json
{
  "expectedAssignmentId": "uuid",
  "reasonCode": "OWNER_REMOVED",
  "note": "optional safe note"
}
```

Atomic effects:

- End old assignment
- Revoke old driver's vehicle location/control authorization
- Queue driver notification
- Recalculate eligibility
- Preserve audit/history

Conflict responses distinguish changed assignment, ineligible driver, and driver already assigned elsewhere without exposing unrelated private details.

## 10. Owner and Driver Location API

### Owner latest location

`GET /owner/vehicles/{vehicleId}/location/latest`

Requires effective current ownership. Example:

```json
{
  "data": {
    "vehicleId": "uuid",
    "connectivity": "Online",
    "position": { "latitude": 23.8103, "longitude": 90.4125 },
    "speedKph": 22.4,
    "headingDegrees": 145.0,
    "ignitionOn": true,
    "deviceTimestampUtc": "2026-08-14T09:10:00Z",
    "receivedTimestampUtc": "2026-08-14T09:10:02Z"
  },
  "meta": { "correlationId": "0198..." }
}
```

### Owner history

`GET /owner/vehicles/{vehicleId}/locations?from=...&to=...&cursor=...`

- Requested timestamps are intersected with the owner's effective ownership period.
- Maximum range and resolution are capped.

### Driver latest/history

```text
GET /driver/current-assignment/location/latest
GET /driver/current-assignment/locations?from=...&to=...
```

- Latest requires a current assignment.
- History is limited to the effective active assignment period.
- Ending assignment immediately invalidates these endpoints and real-time subscriptions.

## 11. Subscription and Payment API

```text
GET  /owner/vehicles/{vehicleId}/subscription
GET  /owner/vehicles/{vehicleId}/payments
POST /owner/vehicles/{vehicleId}/payments

GET  /admin/payments
GET  /admin/payments/{paymentId}
POST /admin/payments/{paymentId}/approve
POST /admin/payments/{paymentId}/reject
```

Payment submission and decision require `Idempotency-Key`. Approval also requires `If-Match`/expected state to prevent double extension.

Approval request:

```json
{
  "expectedState": "PendingVerification",
  "verifiedAmount": { "currency": "BDT", "minorUnits": 50000 },
  "note": "optional"
}
```

Money is represented in integer minor units, never floating point.

## 12. Passenger Nearby Directory API

### Nearby search

`GET /passenger/vehicles/nearby?latitude=23.8103&longitude=90.4125&radiusMeters=5000&vehicleType=car&cursor=...`

Requirements:

- Authenticated, OTP-verified active passenger and required consent.
- Coordinates/radius/page size validated and capped.
- PostGIS query returns only server-eligible, online vehicles.
- Distance ordering is stable.
- Results contain a public-safe approximate/latest position according to product policy, never GPS history.

Example item:

```json
{
  "vehicleId": "uuid",
  "vehicleType": "car",
  "registrationDisplay": "Dhaka Metro ...",
  "manufacturer": "Example",
  "model": "Example",
  "color": "White",
  "seatCapacity": 4,
  "position": { "latitude": 23.8103, "longitude": 90.4125 },
  "distanceMeters": 820,
  "driver": {
    "driverId": "uuid",
    "displayName": "Public-safe name",
    "photoUrl": "short-lived-public-safe-derivative"
  }
}
```

No phone field is present.

### Vehicle detail

`GET /passenger/vehicles/{vehicleId}`

Re-checks current eligibility at request time. Returns public-safe current vehicle/driver information without phone number or history.

## 13. Contact Reveal API

`POST /passenger/vehicles/{vehicleId}/contact-reveals`

Headers:

- `Idempotency-Key` required
- Current access token and consent required

Request:

```json
{
  "driverId": "uuid",
  "consentConfirmed": true
}
```

Server transaction:

1. Lock/evaluate passenger daily quota.
2. Re-check account, consent, abuse block, vehicle eligibility, and current driver assignment.
3. Record allowed/denied attempt.
4. On first successful unique driver reveal for the Bangladesh date, atomically consume one quota unit.
5. Return the phone only on allowed result.

Success:

```json
{
  "data": {
    "driverId": "uuid",
    "vehicleId": "uuid",
    "phoneNumber": "+8801XXXXXXXXX",
    "remainingUniqueRevealsToday": 7,
    "quotaResetsAtUtc": "2026-08-14T18:00:00Z"
  },
  "meta": { "correlationId": "0198..." }
}
```

Responses use `Cache-Control: no-store`. The number must not be emitted to analytics, URL parameters, push payloads, or general logs.

## 14. User Report API

```text
POST /passenger/vehicles/{vehicleId}/reports
GET  /me/reports
GET  /admin/reports
POST /admin/reports/{reportId}/transition
```

This handles incorrect information/misuse only. Emergency/accident case endpoints are not part of MVP.

## 15. Admin Verification API

```text
GET  /admin/verifications?subjectType=&state=&cursor=
GET  /admin/verifications/{caseId}
POST /admin/verifications/{caseId}/claim
POST /admin/verifications/{caseId}/approve
POST /admin/verifications/{caseId}/request-correction
POST /admin/verifications/{caseId}/reject
```

Decision endpoints require permission, expected state/version, reason where applicable, and idempotency. Sensitive-file access uses a separate audited action:

`POST /admin/files/{fileId}/view-grants`

## 16. Admin GPS Device API

```text
GET    /admin/gps-devices
POST   /admin/gps-devices
GET    /admin/gps-devices/{deviceId}
PATCH  /admin/gps-devices/{deviceId}
POST   /admin/gps-devices/{deviceId}/credentials/rotate
POST   /admin/gps-devices/{deviceId}/assignments
DELETE /admin/gps-devices/{deviceId}/assignments/{assignmentId}
GET    /admin/gps-devices/{deviceId}/diagnostics
```

Credential values are returned only once at creation/rotation and never exposed again.

## 17. GPS Ingestion Endpoint

First vertical-slice endpoint:

`POST /gps/v1/messages`

This machine endpoint is separate from consumer bearer-token authentication.

Required headers:

```http
X-GPS-Device-Id: sim-device-001
X-GPS-Timestamp: 1786698602
X-GPS-Nonce: unique-random-value
X-GPS-Signature: base64(hmac-sha256(canonical-request, device-secret))
Idempotency-Key: simulator-message-id
Content-Type: application/json
```

Normalized body:

```json
{
  "schemaVersion": 1,
  "messageId": "0198d...",
  "deviceId": "sim-device-001",
  "latitude": 23.8103,
  "longitude": 90.4125,
  "speedKph": 22.4,
  "headingDegrees": 145.0,
  "ignitionOn": true,
  "deviceTimestampUtc": "2026-08-14T09:10:00Z",
  "sequenceNumber": 10241
}
```

Canonical signature includes method, normalized path, timestamp, nonce, body SHA-256, and device ID. Exact byte-level canonicalization must be published with test vectors before implementation.

### Validation Order

1. Body/size/content-type limits
2. Known active device and credential
3. Signature, timestamp window, and nonce replay check
4. Header/body device-ID agreement
5. Active device-to-vehicle assignment
6. Schema version and required fields
7. Latitude `[-90, 90]`, longitude `[-180, 180]`
8. Nonnegative plausible speed and heading `[0, 360)`
9. Device timestamp plausibility/clock drift
10. Message ID, fingerprint, and sequence duplicate/order rules

### Accepted Response

```http
HTTP/1.1 202 Accepted
```

```json
{
  "data": {
    "messageId": "0198d...",
    "status": "Accepted",
    "serverReceivedTimestampUtc": "2026-08-14T09:10:02Z"
  },
  "meta": { "correlationId": "0198..." }
}
```

### Duplicate Response

A retry with the same idempotency key and identical fingerprint returns the original logical result. Reuse with a different request returns `409 IDEMPOTENCY_CONFLICT`.

### Older/Out-of-Order Message

The message may be classified and retained according to policy but does not replace `vehicle_latest_locations`. Response includes safe classification `AcceptedHistoryOnly` or `DuplicateIgnored`.

### Rejection

- Malformed field: `400 GPS_MESSAGE_REJECTED`
- Bad/unknown authentication: generic `401` without device-enumeration detail
- No active assignment/revoked device: `403` or generic machine authorization rejection
- Unsupported schema version: `422`
- Rate limit: `429` with bounded retry guidance

Rejected payload storage is minimized and follows the 30-day diagnostic retention rule.

## 18. GPS Simulator Control Contract

The simulator is an internal development tool, not a production public API. Its scenario format supports:

```json
{
  "scenarioName": "dhaka-basic-route",
  "deviceId": "sim-device-001",
  "updateIntervalSeconds": 10,
  "loop": true,
  "points": [
    { "latitude": 23.8103, "longitude": 90.4125, "speedKph": 15 },
    { "latitude": 23.8110, "longitude": 90.4130, "speedKph": 20 }
  ]
}
```

Required scenarios:

- Valid fixed point and moving route
- Invalid coordinates
- Duplicate message/idempotency retry
- Delayed/out-of-order timestamp
- Paused transmission causing stale/offline transition
- Wrong/revoked credential

Simulator secrets come from secure local configuration and are never committed.

## 19. Real-Time Location Updates

SignalR hubs (or equivalent) expose authorized projections:

```text
/hubs/owner-fleet
/hubs/driver-assignment
/hubs/admin-fleet
```

- Connection requires a valid session.
- Subscription to each vehicle/group performs server-side ownership/assignment/permission validation.
- Ownership, assignment, suspension, or session changes remove access promptly.
- Events contain latest-location projections only, not raw GPS payloads.
- Clients reconcile periodically through REST because real-time delivery is not guaranteed.
- Passenger MVP may use bounded polling or a separate public-safe real-time channel; exact UX choice follows load/security testing.

## 20. Rate-Limit Baseline

Separate policies apply to:

- OTP request and verification
- Login/MFA
- GPS device messages per credential/IP
- Passenger spatial search per account/IP
- Contact reveal per account/IP/device
- File upload intents and downloads
- Admin search/export-like operations

Rate-limit responses use `429`, a safe code, and `Retry-After` where appropriate. Security limits are not fully disclosed to attackers.

## 21. Audit Requirements by Endpoint

Always audit:

- Login/MFA/session security events
- Profile/vehicle/document submission and decision
- Sensitive file view grant
- Driver assignment/removal/self-assignment
- Availability change
- Device creation, credential rotation, and assignment
- Payment submission and decision
- Contact reveal allowed/denied attempts
- Suspension, role, configuration, and retention/legal-hold actions

High-volume accepted GPS messages use operational telemetry/history rather than one general audit row per message; device/security changes and rejected/authentication anomalies are audited appropriately.

## 22. OpenAPI and Contract Testing

- ASP.NET generates a versioned OpenAPI document from explicit request/response contracts.
- CI fails on unreviewed breaking changes using an OpenAPI compatibility check.
- Example payloads contain synthetic data only.
- Consumer-driven tests cover Angular/Ionic clients.
- GPS canonical-signature test vectors are shared by server and simulator.
- Authorization tests enumerate each endpoint against roles, ownership, assignment, state, and suspension.

## 23. Acceptance Checks

- General vehicle endpoints never return a driver phone number.
- Contact reveal is atomic, audited, quota-limited, and `no-store`.
- Owner location APIs reject vehicles not currently owned and restrict historical time range.
- Driver location APIs expose only the current assignment and its effective history period.
- One driver cannot become active on two vehicles through concurrent API calls.
- Self-assignment applies the same licence and assignment checks as another driver.
- Removing a driver revokes access and queues notification without depending on SMS success.
- Nearby search returns only currently online and eligible vehicles.
- GPS authentication rejects replay and unknown/revoked credentials safely.
- Duplicate/out-of-order GPS messages cannot corrupt latest location.
- Payment approval and other critical POSTs are idempotent.
- API errors use stable codes and never expose internals.
- OpenAPI and authorization contract tests run in CI.

