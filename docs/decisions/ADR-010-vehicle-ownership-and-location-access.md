# ADR-010: Vehicle Ownership and Location Access

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Decision

One approved owner may own and manage multiple vehicles. Owners may view location data only for vehicles they currently own. Drivers may view location data only for the vehicle to which they are currently assigned.

## Ownership Rules

1. One owner may have zero, one, or many current vehicles.
2. Each vehicle has exactly one current owner at a time.
3. Every ownership relationship has an effective start and optional end timestamp.
4. Historical owners cannot view current or later location data after ownership ends.
5. Ownership history is retained and cannot be overwritten by an ordinary update.
6. Ownership transfer is deferred to Phase 1.1; MVP ownership changes require a restricted, audited administrative correction process.

## Driver Rules

1. A vehicle has at most one current assigned driver.
2. The MVP permits a driver to have at most one active vehicle assignment at a time.
3. A driver may view the assigned vehicle's authorized location only while that assignment is active.
4. When an assignment ends, the driver immediately loses access to current and historical location for that vehicle.
5. A newly assigned driver does not automatically receive location history from before the assignment started.

## Location Access

### Owner

An authenticated owner may view:

- Latest location and GPS connectivity for every currently owned vehicle
- Authorized GPS history for a currently owned vehicle
- No location for another owner's vehicle
- No location recorded before their ownership began, unless a separately approved support/legal process grants access

### Driver

An authenticated driver may view:

- Latest location and GPS connectivity for the currently assigned vehicle
- GPS history only within the active assignment period, when history display is enabled
- No location for unassigned, previously assigned, or another owner's vehicle

### Passenger

A passenger receives only the public-safe latest location of vehicles that currently pass the public eligibility rules. Passengers never receive vehicle GPS history.

### Admin

Authorized Operations and Super Admin roles may access fleet location according to the permission matrix. Sensitive location access is audited and must have an operational purpose.

## Authorization Enforcement

- Location access is checked by the backend for every request and resource.
- Client-side filtering is not an authorization control.
- Owner access requires a current ownership record effective at the requested location timestamp.
- Driver access requires a current assignment for latest location and an assignment effective at each requested historical timestamp.
- APIs must prevent changing a vehicle identifier to access another vehicle's data.
- Bulk owner endpoints return only vehicles owned by the authenticated owner.
- Cache keys and subscriptions/real-time channels include the authorized account and vehicle scope to prevent cross-user leakage.
- Ownership or driver-assignment changes revoke relevant real-time subscriptions and trigger prompt authorization re-evaluation.

## Relationship Summary

```text
Owner 1 -------- owns -------- * Vehicle
Driver 1 --- actively drives -- 0..1 Vehicle (MVP)
Vehicle 1 -- current owner ----- 1 Owner
Vehicle 1 -- current driver ---- 0..1 Driver
```

## Acceptance Checks

- One owner can register and manage multiple vehicles.
- The owner's vehicle list contains only currently owned vehicles.
- An owner cannot obtain another owner's latest location or GPS history by changing an API identifier.
- A driver sees only the currently assigned vehicle.
- Ending a driver assignment removes location access immediately.
- A driver cannot view pre-assignment history.
- A former owner cannot view location recorded after ownership ends.
- Passenger APIs never expose GPS history.
- Unauthorized access attempts are denied and security-relevant attempts are audited.

