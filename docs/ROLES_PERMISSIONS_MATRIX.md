# চল যাই — Roles and Permissions Matrix

- **Status:** Approved baseline
- **Approved:** 14 August 2026
- **Applies to:** MVP

## 1. Authorization Principles

1. Every protected action is authorized on the server.
2. Roles grant candidate permissions; resource ownership and record state apply additional checks.
3. Default access is denied unless a permission is explicitly granted.
4. Shared administrative accounts are prohibited.
5. Sensitive reads, exports, approvals, suspensions, role changes, and impersonation-like support actions are audited.
6. Ordinary application roles cannot edit or delete audit history.
7. Users cannot approve their own profiles, documents, vehicles, or payments.
8. A permission change takes effect for active sessions without waiting for old access-token claims to expire.

## 2. Roles

### Super Admin (`super_admin`)

Manages administrative accounts, permissions, system configuration, suspensions, and oversight. Has broad read access but must use explicit audited actions for sensitive data.

### Verification Officer (`verification_officer`)

Reviews owner, driver, vehicle, and document submissions. Cannot manage roles, configure billing, verify payments, or alter audit history.

### Finance Officer (`finance_officer`)

Reviews manual subscription payments and related billing records. Cannot approve identity/vehicle documents or manage administrative roles.

### Operations Officer (`operations_officer`)

Monitors GPS devices, vehicle connectivity, notifications, and user-submitted operational reports. Cannot approve identity documents or payments.

### Owner (`owner`)

Manages their own profile, owned vehicles, vehicle documents, current-driver assignment, availability where allowed, and subscription/payment submissions.

### Driver (`driver`)

Manages their own profile and documents, views their current vehicle assignment, and controls availability for that assigned vehicle where allowed.

### Passenger (`passenger`)

Uses the public-safe vehicle directory, performs audited contact reveal, submits simple misuse/incorrect-information reports, and manages their own account.

### System Worker (`system_worker`)

A non-human service identity used for approved background jobs. It cannot log into user/admin interfaces and receives only the minimum permission for each job.

## 3. Permission Legend

- `A`: Allowed within the role's scope
- `Own`: Allowed only for resources owned by or assigned to the user
- `R`: Read-only
- `—`: Denied
- `Job`: Allowed only to the specifically configured background worker

## 4. Administrative Permission Matrix

| Capability | Super Admin | Verification Officer | Finance Officer | Operations Officer |
| --- | --- | --- | --- | --- |
| View dashboard summary | A | A | A | A |
| Manage admin accounts and roles | A | — | — | — |
| Change system configuration | A | — | — | — |
| View owner/driver/vehicle applications | A | A | Limited | Limited |
| View identity and verification documents | A | A | — | — |
| Approve/reject owner profile | A | A | — | — |
| Approve/reject driver profile/licence | A | A | — | — |
| Approve/reject vehicle/documents | A | A | — | — |
| Record document exemption | A | With explicit permission | — | — |
| Configure subscription package/fee | A | — | R | — |
| View submitted payment proof | A | — | A | — |
| Approve/reject payment | A | — | A | — |
| Manage GPS device inventory | A | R | — | A |
| Assign/unassign GPS device | A | Verify mapping only | — | A |
| View admin live fleet map | A | R | — | A |
| View raw/rejected GPS diagnostics | A | — | — | A |
| Retry failed notification job | A | — | — | A |
| View contact-reveal security records | A | — | — | Limited |
| Apply temporary contact-reveal block | A | — | — | A |
| Suspend owner/driver/vehicle/account | A | Recommend only | — | Recommend operational suspension |
| View audit search/detail | A | Own actions + relevant records | Own finance actions | Own actions + operational records |
| Delete or edit audit records | — | — | — | — |
| Create/release legal hold | Explicit restricted permission | — | — | — |
| Initiate retention/deletion override | Explicit restricted permission | — | — | — |

`Limited` means the response exposes only fields necessary for that officer's task. For example, a Finance Officer may see payer/vehicle/payment linkage but not NID images.

## 5. Application-User Permission Matrix

| Capability | Owner | Driver | Passenger |
| --- | --- | --- | --- |
| View/edit own account profile | Own | Own | Own |
| Accept terms/privacy/consent | Own | Own | Own |
| Submit account-deletion request | Own | Own | Own |
| Create owner profile | Own | — | — |
| Create driver profile | — | Own | — |
| Upload own NID/profile documents | Own | Own | — |
| Upload own driving licence | — | Own | — |
| Register vehicle | Own | — | — |
| Edit draft/correction-required vehicle | Own | — | — |
| Upload vehicle documents | Own | — | — |
| View owned vehicle verification reasons | Own | — | — |
| Assign verified current driver | Own | — | — |
| View current vehicle assignment | — | Own | — |
| Set vehicle Available/Reserved | Own | Assigned vehicle only | — |
| View vehicle GPS health | Own | Assigned vehicle only | — |
| View detailed GPS history | Currently owned vehicles, limited to ownership period | Current assigned vehicle, limited to assignment period | — |
| Submit subscription payment | Own vehicle | — | — |
| View subscription/payment status | Own vehicle | — | — |
| Search public eligible vehicles | A | A as passenger context | A |
| View public-safe vehicle/driver details | A | A as passenger context | A |
| Reveal driver phone number | With verified passenger capability | With verified passenger capability | A, audited and quota-limited |
| Submit incorrect-information/misuse report | A | A | A |
| View admin/internal notes | — | — | — |
| Approve any profile/document/payment | — | — | — |

A single account may hold more than one consumer role. Permissions are evaluated for the active action and resource; possessing an owner or driver role does not bypass passenger contact-reveal consent, quota, or audit rules.

An owner may assign their own driver profile only when that profile and the applicable licence are approved and valid for the vehicle category. Owner status alone never grants driver permissions.

## 6. Record-State Restrictions

### Profiles and Vehicles

- `Draft` and `Correction Required`: the submitting user may edit permitted fields.
- `Submitted` or `Under Review`: locked from ordinary user edits; withdrawal may be supported as a separate audited action.
- `Approved`: changes to verified identity or compliance fields create a new review/version and may affect eligibility.
- `Rejected`: retained read-only; a new or corrected submission follows the approved workflow.
- `Suspended`: ordinary public/operational actions are blocked according to suspension scope.

### Payments

- Owners may create and view their own submissions but cannot change a payment after it enters review.
- Finance Officers cannot approve a payment they personally submitted or altered through an exceptional support action.
- Approval/rejection creates an immutable decision record; corrections use a new reversing/superseding action.

### GPS Assignment

- Only one active device may be assigned to a vehicle, and only one active vehicle may use a device.
- Operations may manage assignment; verification staff may confirm mapping during vehicle review but cannot broadly manage inventory.
- Historical assignments are retained.

## 7. Separation of Duties

1. Verification Officers cannot verify payments.
2. Finance Officers cannot approve identity, licence, vehicle, or compliance documents.
3. Operations Officers cannot approve verification or payment records.
4. No ordinary admin can edit/delete audit events or grant themselves permissions.
5. Super Admin use of verification or finance permissions is allowed only as an exceptional, audited action with a reason.
6. Admin-role creation, privilege elevation, MFA reset, legal hold, and retention override require explicit restricted permissions and enhanced audit.
7. Production database/object-storage access is not granted merely by application role.

## 8. System Worker Permissions

Separate service identities should be used rather than one all-powerful worker:

| Worker | Minimum responsibility |
| --- | --- |
| Connectivity worker | Calculate stale/offline state from accepted GPS timestamps |
| Eligibility worker | Recalculate vehicle eligibility after relevant events |
| Expiry worker | Mark document/subscription expiry and create outbox events |
| Notification worker | Read queued notification jobs and record delivery results |
| Retention worker | Dispose only records whose retention decision is due and not held |

Workers cannot approve submissions, create user sessions, change admin roles, or read unrelated sensitive documents.

## 9. Sensitive Data Views

- List endpoints return masked/minimal values; full sensitive data requires an authorized detail action.
- Document-file access uses short-lived signed URLs and records actor, resource, purpose, and time.
- Driver phone numbers are excluded from search/list/detail payloads and returned only through the dedicated reveal permission.
- NID, licence, phone, precise GPS, IP/device metadata, payment proof, and private attachments are never exposed through broad exports in MVP.

## 10. Implementation Model

Authorization should use named permissions rather than hard-coded role-name checks. Initial permission examples:

```text
users.admin.manage
verification.owner.decide
verification.driver.decide
verification.vehicle.decide
documents.sensitive.read
payments.decide
gps.devices.manage
gps.fleet.read
contacts.reveal
contacts.audit.read
accounts.suspend
audit.read
legal_hold.manage
retention.override
```

Each API handler checks the named permission plus resource ownership, record state, and relevant business rules.

## 11. Acceptance Checks

- Every protected API denies an authenticated role without the required named permission.
- Owners cannot access another owner's private vehicles, documents, or payments.
- Drivers cannot control a vehicle to which they are not currently assigned.
- One owner can manage multiple currently owned vehicles, but location access is checked per vehicle and effective ownership period.
- Ending ownership or driver assignment promptly removes the corresponding current-location and real-time-stream access.
- Removing or replacing a driver creates an in-app notification and SMS job for the affected driver; delivery failure does not roll back the assignment change.
- Verification Officers cannot approve payments.
- Finance Officers cannot access identity-document files or approve verification records.
- Operations Officers cannot approve payments or verification records.
- No role can edit/delete audit history through the application.
- Sensitive document access and exceptional Super Admin actions create audit events.
- Revoking a permission affects active sessions promptly.
- Background workers cannot perform human approval actions.
