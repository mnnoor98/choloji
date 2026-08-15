# ADR-005: GPS Timing, Connectivity, and Retention Policy

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The system needs deterministic rules for deciding whether a GPS-equipped vehicle is online, stale, or offline. It also needs a bounded history-retention period and protection against delayed or out-of-order messages replacing newer locations.

## Decision

The expected GPS update interval is 10 seconds. A device becomes `Stale` after 60 seconds without a newly accepted location and `Offline` after 120 seconds. Both stale and offline vehicles are excluded from the public passenger map.

Detailed GPS location history is retained for 90 days. Thresholds and retention periods are configuration values rather than hard-coded constants.

## Connectivity State

```text
Accepted recent message
        |
        v
      Online -- 60 seconds without accepted data --> Stale
        ^                                             |
        |                                             |
        +-------- new accepted message ---------------+
                                                      |
                          120 seconds total ----------+--> Offline
                                                               |
                               new accepted message ------------+
```

The elapsed time is measured from the server's timestamp for the most recent accepted message, not solely from a device-supplied clock.

## Timing Rules

1. The target device reporting interval is 10 seconds.
2. A device is `Online` while its latest accepted message is no more than 60 seconds old.
3. It becomes `Stale` after more than 60 seconds without an accepted message.
4. It becomes `Offline` after more than 120 seconds without an accepted message.
5. `Stale` and `Offline` vehicles are hidden from the passenger map and directory.
6. Admin and owner views show connectivity state, last device timestamp, last server-received timestamp, and time since last accepted update.
7. A valid newly accepted message may return a stale or offline device to online immediately.
8. Connectivity is independent of driver availability: an online vehicle may still be reserved, and an available vehicle may still be GPS-offline.

## Message Acceptance

An incoming message must pass:

- Device authentication and active-device checks
- Active device-to-vehicle assignment check
- Latitude and longitude validation
- Timestamp plausibility checks
- Duplicate/idempotency checks where a sequence number or vendor message identifier is available

An older or duplicate message may be retained as diagnostic/history data when appropriate, but it must not replace a newer accepted latest location.

The server-received timestamp is authoritative for connectivity. Device timestamps are retained for route ordering and clock-drift diagnostics.

## Public Visibility

GPS connectivity is one input to the unified vehicle eligibility decision. A vehicle appears publicly only when:

- Its GPS state is `Online`.
- Its latest coordinates are valid.
- It passes verification, document, driver, availability, subscription, and suspension checks.

The passenger API must apply these rules on the server and must not rely on a hidden marker in the client.

## Retention

- Detailed accepted GPS history is retained for 90 days.
- Invalid/rejected message diagnostics use a separately configurable, security-conscious retention period.
- The current latest-location record is maintained as operational state while the vehicle/device record exists, subject to the final privacy and deletion policy.
- History older than the retention period is deleted by a scheduled, auditable maintenance job.
- Aggregate or anonymized statistics may be kept longer under a future approved analytics policy.

## Storage and Performance

- Latest location is stored separately from detailed history for efficient map queries.
- Spatial columns use PostGIS and appropriate spatial indexes.
- GPS history supports date-based partitioning.
- All timestamps are stored in UTC and displayed in `Asia/Dhaka` where applicable.
- Connectivity-state processing must tolerate temporary job delays without treating device time as trusted server time.

## Monitoring

Operations should expose:

- Accepted and rejected messages per minute
- Unknown or unauthenticated device attempts
- Processing latency and queue backlog
- Online, stale, and offline device counts
- Devices with abnormal clock drift
- History cleanup success/failure

## Acceptance Checks

- A valid message updates both latest location and history.
- A device becomes stale after the configured 60-second threshold.
- It becomes offline after the configured 120-second threshold.
- Stale and offline vehicles do not appear in passenger results.
- A fresh valid message restores online state.
- An older or duplicate message cannot overwrite a newer latest location.
- Detailed history older than 90 days is removed by the retention job.
- Admin views retain diagnostic timestamps and the current connectivity state.

