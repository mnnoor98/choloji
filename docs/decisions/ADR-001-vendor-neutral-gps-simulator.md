# ADR-001: Vendor-Neutral GPS Simulator

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The production GPS hardware vendor, device model, and protocol have not yet been selected. Development must still validate the complete flow from GPS ingestion to vehicle visibility on the passenger map.

## Decision

The MVP will begin with a vendor-neutral GPS simulator. The core application will consume a normalized GPS message and will not depend directly on any vendor-specific payload or protocol.

When a real GPS vendor is selected, a separate adapter will translate that vendor's messages into the normalized internal message. Business rules, storage, and public-map APIs will remain vendor-independent.

## Normalized GPS Message

The simulator must be able to send:

- `deviceId`
- `latitude`
- `longitude`
- `speedKph` (optional)
- `headingDegrees` (optional)
- `ignitionOn` (optional)
- `deviceTimestampUtc`
- `sequenceNumber` (optional)

The server will add `receivedTimestampUtc` and retain the original raw payload for diagnostics where permitted by the retention policy.

## Simulator Capabilities

The first simulator version will support:

1. One or more virtual GPS devices.
2. A fixed point or a sequence of route coordinates.
3. Configurable update intervals.
4. Start, pause, resume, and stop controls.
5. Valid movement messages.
6. Test cases for invalid coordinates, delayed messages, duplicate messages, and offline devices.
7. Authentication using a per-device credential or signed request.

## Adapter Boundary

```text
GPS simulator or vendor protocol
              |
              v
       GPS protocol adapter
              |
              v
     Normalized GPS message
              |
              v
 Validation -> storage -> eligibility -> map API
```

Each future vendor integration will implement the adapter boundary. Vendor-specific parsing and authentication must not leak into the location domain or passenger-map logic.

## Initial Defaults

These are development defaults, not yet approved business rules:

- Simulator update interval: 10 seconds
- Vehicle marked offline after: 2 minutes without a valid message
- Transport for the first vertical slice: authenticated HTTP `POST`
- Server timestamps and storage: UTC
- Display timezone: Asia/Dhaka

The update interval and offline threshold remain configurable until business approval.

## Consequences

- Development can begin before hardware procurement.
- GPS ingestion and passenger-map behavior can be tested deterministically.
- A vendor integration will require a new adapter and contract tests.
- Real-device concerns such as TCP connections, binary codecs, acknowledgements, and vendor retries are intentionally deferred.

## Acceptance Checks

- A simulated device can update its assigned vehicle's latest valid location.
- Invalid coordinates are rejected and logged.
- Duplicate or older messages do not replace a newer location.
- A vehicle becomes offline after the configured timeout.
- Stopping simulator messages removes an otherwise eligible vehicle from the public map after that timeout.

