# চল যাই — State Machines and Public Eligibility

- **Status:** Approved baseline
- **Approved:** 14 August 2026
- **Applies to:** MVP

## 1. Design Rule

The system must not represent all vehicle conditions in one `status` field. Verification, documents, availability, GPS connectivity, subscription, and suspension are independent state dimensions.

Public visibility is a derived decision calculated by the server from those dimensions. The derived result is not manually editable.

## 2. Profile Verification State

Applies independently to owner and driver profiles.

```text
Draft -> Submitted -> Under Review -> Approved
  ^          |             |             |
  |          |             +--> Correction Required
  |          |                         |
  |          +-------------------------+
  |                                    |
  +------------------------------------+

Submitted / Under Review -> Rejected
Approved -> Suspended -> Approved (authorized reinstatement)
```

| State | Meaning | User edit |
| --- | --- | --- |
| `Draft` | Not submitted | Allowed |
| `Submitted` | Awaiting review | Locked |
| `UnderReview` | Claimed by reviewer | Locked |
| `CorrectionRequired` | Changes requested | Allowed fields unlocked |
| `Approved` | Verification passed | Verified fields versioned/re-reviewed on change |
| `Rejected` | Submission declined | Read-only; corrected/new submission required |
| `Suspended` | Previously approved but operationally blocked | Only authorized admin action |

Guards:

- Submission requires all mandatory fields and files.
- Approval/rejection requires an authorized Verification Officer or exceptional Super Admin action.
- Rejection and correction require a reason.
- A driver must be `Approved` and not suspended to satisfy vehicle eligibility.
- An owner suspension may make all owned vehicles ineligible according to suspension scope.

## 3. Vehicle Verification State

```text
Draft -> Submitted -> Under Review -> Approved
                         |               |
                         v               v
                Correction Required   Suspended
                         |               |
                         +-> Submitted   +-> Approved (reinstatement)

Submitted / Under Review -> Rejected
```

Guards for approval:

- Owner is approved and active.
- Required vehicle attributes and images exist.
- Registration number is unique among active/non-archived vehicles.
- Current driver is approved where assignment is required for activation.
- All applicable critical documents are approved and valid.
- GPS device mapping is valid when required by the activation workflow.

`Approved` verification does not itself make a vehicle public.

## 4. Document State

Each uploaded document version has a review state and a computed validity state.

### Review state

```text
Draft -> Submitted -> Under Review -> Approved
                         |               |
                         v               v
                Correction Required   Suspended

Submitted / Under Review -> Rejected
```

### Validity state

```text
NotYetValid -> Valid -> Expiring -> Expired
```

- `Expiring` starts at the earliest configured reminder threshold and remains eligible.
- A critical document becomes `Expired` at the start of the day after its expiry date in `Asia/Dhaka`.
- Public eligibility requires both review state `Approved` and validity state `Valid` or `Expiring`.
- A pending replacement does not replace the currently approved version until approval.
- If the previous critical version expires while its replacement is pending, the vehicle becomes ineligible.

## 5. Driver Assignment State

```text
Proposed -> Active -> Ended
              |
              +-> Suspended
```

Rules:

- A vehicle has at most one `Active` current-driver assignment.
- A driver may have only the number of concurrent active assignments permitted by future operating policy; MVP default is one.
- Activating a new assignment atomically ends the previous active assignment.
- The assigned driver must be approved, active, and appropriately licensed.
- Assignment history is immutable through ordinary application actions.
- The owner may be the assigned driver when the same account has a separately approved driver profile and a valid licence for the vehicle category.
- Removing or replacing a driver triggers notification jobs, access revocation, and eligibility recalculation in the same reliable business workflow.

### Ownership cardinality and location scope

- One owner may have multiple currently owned vehicles.
- Each vehicle has exactly one current owner.
- Owner location access is limited to currently owned vehicles and, for history, the effective ownership period.
- Driver location access is limited to the currently assigned vehicle and, for history, the effective assignment period.
- Ending ownership or assignment invalidates applicable real-time subscriptions and access immediately.

## 6. Availability State

```text
Reserved <-> Available
```

- Availability expresses human intent only.
- Current owner or current assigned driver may change it when authorized.
- Setting `Available` requires an approved vehicle and current approved driver, but it does not override GPS, subscription, document, or suspension rules.
- The system does not store `Offline`, `Expired`, or `Suspended` as availability values.

## 7. GPS Connectivity State

```text
Unknown -> Online -> Stale -> Offline
             ^         |         |
             +---------+---------+
              accepted fresh message
```

| State | Rule | Passenger visibility |
| --- | --- | --- |
| `Unknown` | No accepted location yet | Hidden |
| `Online` | Latest accepted server receipt age <= 60 seconds | Eligible input |
| `Stale` | Age > 60 and <= 120 seconds | Hidden |
| `Offline` | Age > 120 seconds | Hidden |

Connectivity uses the server-received time of the latest accepted GPS message. Availability remains unchanged when connectivity changes.

## 8. GPS Device Assignment State

```text
Unassigned -> AssignedInactive -> Active -> Inactive
                                  |
                                  +-> Revoked
```

- One device has at most one active vehicle assignment.
- One vehicle has at most one active device assignment.
- Device credentials must be active for ingestion.
- Reassignment atomically ends the prior assignment and preserves history.
- A revoked or inactive device cannot update operational latest location.

## 9. Subscription State

```text
PendingPayment -> PendingVerification -> Active -> GracePeriod -> Expired
                         |                 ^
                         v                 |
                      Rejected ------ verified renewal
```

| State | Public eligibility input |
| --- | --- |
| `PendingPayment` | Fails |
| `PendingVerification` | Fails unless an existing paid period remains active |
| `Rejected` | Fails unless an existing paid period remains active |
| `Active` | Passes |
| `GracePeriod` | Passes for 7 days |
| `Expired` | Fails |

Payment-review state and effective subscription coverage should be stored separately so a rejected renewal does not incorrectly cancel an already-active paid period.

## 10. Account Operational State

Applies to user and admin accounts.

```text
PendingVerification -> Active -> TemporarilyBlocked -> Active
                         |
                         +-> Suspended -> Active (authorized reinstatement)
                         |
                         +-> DeletionPending -> Deleted/Restricted
```

- `TemporarilyBlocked` is time-bound and may apply to the whole account or a capability such as contact reveal.
- `Suspended` requires authorized administrative action and scope/reason.
- Account suspension revokes relevant sessions.
- Deleted/restricted accounts cannot create ordinary sessions.

## 11. Suspension Model

Suspension is not a single vehicle state. A suspension record contains:

- Target type and identifier: account, owner profile, driver profile, vehicle, GPS device, or capability
- Scope: login, public visibility, contact reveal, GPS ingestion, or all operations
- Reason code and note
- Effective start and optional end
- Actor and authorization source
- Reinstatement information

The most restrictive applicable active suspension wins. Expiry of a suspension triggers recalculation; it does not guarantee eligibility.

## 12. Public Eligibility Decision

The canonical server-side rule is:

```text
publicEligible =
    vehicle.verification == Approved
    AND owner.verification == Approved
    AND owner.account == Active
    AND currentDriver exists
    AND currentDriver.verification == Approved
    AND currentDriver.account == Active
    AND driverAssignment == Active
    AND every applicable critical document is Approved and unexpired
    AND availability == Available
    AND gpsDeviceAssignment == Active
    AND gpsConnectivity == Online
    AND latestLocation is valid
    AND subscription coverage is Active or GracePeriod
    AND no applicable public-visibility suspension exists
```

The eligibility service returns both a boolean and machine-readable reasons. Admin/owner views may see all relevant reasons; passenger APIs receive only eligible vehicles and do not expose internal rejection details.

## 13. Exclusion Reason Codes

Initial reason codes:

```text
VEHICLE_NOT_APPROVED
OWNER_NOT_APPROVED
OWNER_ACCOUNT_INACTIVE
DRIVER_NOT_ASSIGNED
DRIVER_NOT_APPROVED
DRIVER_ACCOUNT_INACTIVE
DRIVER_LICENCE_INVALID
CRITICAL_DOCUMENT_MISSING
CRITICAL_DOCUMENT_NOT_APPROVED
CRITICAL_DOCUMENT_EXPIRED
VEHICLE_NOT_AVAILABLE
GPS_DEVICE_NOT_ASSIGNED
GPS_DEVICE_INACTIVE
GPS_LOCATION_UNKNOWN
GPS_STALE
GPS_OFFLINE
GPS_LOCATION_INVALID
SUBSCRIPTION_INACTIVE
SUBSCRIPTION_EXPIRED
PUBLIC_VISIBILITY_SUSPENDED
```

Reason codes are stable API/domain identifiers and are localized to Bangla/English only at the presentation layer.

## 14. Recalculation Events

Eligibility is recalculated when any relevant event occurs:

- Profile, vehicle, or document decision
- Document expiry or approved replacement
- Driver assignment/change/suspension
- Availability change
- GPS device assignment/status change
- Accepted GPS message or connectivity timeout
- Subscription activation, grace entry, or expiry
- Account or vehicle suspension/reinstatement

A periodic reconciliation job detects missed event processing. Public queries must still enforce authoritative conditions rather than trusting an indefinitely cached flag.

## 15. Concurrency and Audit

- State transitions use optimistic concurrency/version checks or equivalent transactional protection.
- Invalid transitions return a stable error code and do not partially update related records.
- Actions affecting multiple current assignments or states are atomic.
- Human decisions record actor, prior state, next state, reason/note, and timestamp.
- System transitions record worker identity, rule/version, timestamps, and correlation identifier.
- Historical state and assignment records are not overwritten by ordinary updates.

## 16. Acceptance Checks

- Verification, availability, connectivity, subscription, and suspension remain independently queryable.
- An approved vehicle that is reserved, stale, unsubscribed, or document-expired is not public.
- Changing availability never changes GPS connectivity.
- A fresh GPS message never changes a reserved vehicle to available.
- A pending renewal does not cancel an existing active subscription period.
- A pending document replacement does not count as approved.
- The eligibility response provides stable exclusion reason codes to authorized callers.
- Relevant state changes trigger eligibility recalculation.
- Passenger spatial queries enforce eligibility at the server/database boundary.
- Concurrent driver/device reassignment cannot create multiple current assignments.
