# চল যাই — MVP Scope Baseline

- **Status:** Approved baseline
- **Approved:** 14 August 2026
- **Purpose:** Define the smallest production-capable release and prevent uncontrolled scope expansion.

## 1. MVP Outcome

The MVP will prove that a verified, subscribed, available, GPS-online vehicle can be discovered by an authenticated passenger, who can reveal the current verified driver's phone number through an audited and rate-limited action.

This is a vehicle and driver contact directory. It does not book, dispatch, price, track, or settle a passenger trip.

## 2. Primary End-to-End Flow

```text
User OTP registration
        |
Owner/driver/vehicle submission
        |
Admin verification and approval
        |
Manual vehicle subscription approval
        |
GPS simulator sends location
        |
Driver/owner sets Available
        |
Eligibility engine allows public visibility
        |
Passenger finds vehicle and reveals driver contact
        |
Contact access is audited
```

## 3. In-Scope Modules

### 3.1 Authentication and Authorization

- Passenger, owner, and driver registration/login using mobile OTP
- Admin login using password and authenticator-app MFA
- Access and rotating refresh tokens
- Account/session blocking and revocation
- Role- and resource-based server authorization
- Terms, privacy, and direct-contact consent records

### 3.2 Owner and Driver Profiles

- Profile creation and editing before submission
- Required identity/contact fields
- NID and driver-licence document upload
- Submission and verification status
- Correction request, resubmission, approval, rejection, and suspension
- Owner/driver view of verification outcome and reason

### 3.3 Vehicle and Document Registration

- Vehicle registration and required attributes/images
- Current owner and current verified driver assignment
- Required vehicle documents and expiry dates
- Private document storage and temporary signed access
- Document versioning and manual verification
- Critical-document expiry eligibility enforcement

### 3.4 Admin Verification

- Queues for submitted owner, driver, vehicle, and document records
- `Draft`, `Submitted`, `Under Review`, `Correction Required`, `Approved`, `Rejected`, and `Suspended` outcomes as applicable
- Mandatory reasons for correction/rejection
- Reviewer notes and immutable decision history
- Minimum role separation between Super Admin and Verification/Admin Officer

### 3.5 GPS Simulator and Location Ingestion

- Vendor-neutral simulator using the normalized GPS contract
- Authenticated HTTP ingestion for the first vertical slice
- Device registration and one active device-to-vehicle assignment
- Coordinate, timestamp, duplicate, and ordering validation
- Latest location plus partition-ready history storage
- Online, stale, and offline calculation
- Admin visibility of last communication and connectivity state

### 3.6 Availability and Eligibility Engine

- Owner/current driver can choose `Available` or `Reserved`
- GPS connectivity is calculated independently
- One server-side eligibility decision combining:
  - Approved vehicle and required documents
  - Verified current driver
  - Available status
  - GPS online with a valid latest location
  - Active subscription or approved grace period
  - No relevant suspension/block
- Machine-readable exclusion reasons for authorized views

### 3.7 Passenger Directory and Contact Reveal

- Authenticated, OTP-verified passenger access
- Nearby vehicle map and list
- Vehicle-type filter and distance ordering
- Vehicle and current driver public-safe details
- Dedicated audited phone-number reveal action
- Daily unique-driver quota and abuse controls
- Passenger report of incorrect information or misuse using a simple support/report record

### 3.8 Manual Vehicle Subscription

- One configurable monthly package
- Subscription record per vehicle
- Owner payment submission with reference/proof
- Admin approval/rejection with audit trail
- Seven-day grace period
- Expiration and public-eligibility enforcement
- Configurable reminders

### 3.9 Notifications

- In-app notification center
- Provider-independent SMS adapter
- SMS OTP
- Approved MVP transactional notification matrix
- Transactional outbox, idempotency, retries, and failed-job visibility
- No push notification requirement

### 3.10 Essential Administration and Audit

- Admin dashboard counts for pending verification, vehicle eligibility/connectivity, expiring documents, subscriptions, and failed notifications
- Basic searchable lists for users, vehicles, devices, subscriptions, and audit events
- Audit of authentication, verification, sensitive-data access, status changes, payments, device assignment, and contact reveal
- Role-restricted audit access
- CSV/Excel export is not required for MVP

## 4. Explicitly Deferred to Phase 1.1

- Emergency/accident QR reporting and case workflow
- Financial-assistance recommendation or approval records
- Ownership transfer workflow
- Rich driver-change request/history interface beyond assigning a verified current driver
- Advanced reports and CSV/Excel exports
- Mobile push notifications
- Multiple subscription packages, discounts, coupons, or proration
- bKash/Nagad or other automated payment gateway
- Real GPS hardware/vendor protocol adapter
- Advanced notification preferences and provider failover

The approved ADRs for deferred capabilities remain design inputs for Phase 1.1; they do not make those capabilities part of MVP acceptance.

## 5. Out of Product Scope

- Ride booking or automated dispatch
- Fare estimation, calculation, or negotiation
- Trip lifecycle and route billing
- Passenger fare collection or settlement
- Rating/review system
- Driver job marketplace
- Loan processing
- Automatic BRTA verification
- Emergency-service dispatch

## 6. MVP Screens

### Admin Web

1. Login and MFA
2. Dashboard
3. Owner verification queue/detail
4. Driver verification queue/detail
5. Vehicle/document verification queue/detail
6. Vehicle/device list and GPS status
7. Live fleet map
8. Subscription/payment verification
9. Notification delivery status
10. Users/roles
11. Audit search/detail

### Owner/Driver Mobile Experience

1. OTP registration/login
2. Profile and verification status
3. Vehicle registration/detail
4. Document upload/status
5. Current driver assignment
6. GPS status
7. Available/Reserved control
8. Subscription/payment history and submission
9. Notifications

### Passenger Mobile Experience

1. OTP registration/login
2. Consent/permissions
3. Nearby map
4. Vehicle list/filter
5. Vehicle/current-driver detail
6. Contact reveal and direct call
7. Incorrect-information/misuse report
8. Notifications
9. Profile and account-deletion request

## 7. MVP Completion Gates

MVP is complete only when:

1. The primary end-to-end flow works in a production-like environment.
2. Public search never returns a vehicle that fails an eligibility rule.
3. Search/list/detail responses do not expose a driver phone number before the audited reveal action.
4. Verification, payment, device assignment, and contact reveal are authorization-tested and audited.
5. GPS stale/offline transitions and out-of-order messages behave according to ADR-005.
6. Critical-document and subscription expiry remove public eligibility correctly.
7. Private documents cannot be accessed through permanent public URLs.
8. OTP, token rotation, rate limits, and admin MFA pass security acceptance tests.
9. Notification failure does not roll back completed business actions and failed delivery is observable.
10. Backup/restore, retention jobs, monitoring, and essential operational runbooks have been exercised.
11. Bangla and English core journeys are usable on supported mobile screen sizes.
12. No Phase 1.1 feature is required to complete the core directory journey.

## 8. Scope Change Rule

Any proposed MVP addition must identify:

- Which approved outcome it is required to satisfy
- Delivery and security impact
- What existing scope will be removed or delayed
- Business approver

Without an approved scope change, new ideas are placed in the Phase 1.1 backlog.

