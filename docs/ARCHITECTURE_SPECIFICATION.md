# চল যাই — MVP Architecture Specification

- **Status:** Proposed implementation baseline
- **Created:** 14 August 2026
- **Architecture style:** Modular monolith with separately deployable worker and GPS simulator processes

## 1. Architecture Goals

The architecture must:

1. Deliver the approved MVP without premature distributed-system complexity.
2. Keep business modules independently understandable and testable.
3. Protect identity documents, phone numbers, precise location, and administrative actions.
4. Process GPS data reliably and support efficient PostGIS nearby searches.
5. Preserve strong transactional guarantees for assignments, payments, eligibility, and notifications.
6. Allow future GPS vendors, SMS providers, push notification, and payment gateways through adapters.
7. Scale API reads, GPS ingestion, and background work independently where justified.

## 2. Technology Baseline

| Layer | Technology |
| --- | --- |
| Backend | ASP.NET Core Web API on current supported LTS .NET selected at implementation time |
| Admin web | Angular |
| Consumer mobile | Ionic Angular with Capacitor |
| Database | PostgreSQL with PostGIS |
| Cache/coordination | Redis |
| Real-time | ASP.NET Core SignalR |
| Files | S3-compatible private object storage |
| Background processing | .NET worker service using PostgreSQL transactional outbox |
| Local orchestration | Docker Compose |
| Production packaging | OCI/Docker containers |
| Edge | Managed load balancer/reverse proxy with TLS |

Exact framework/package versions are pinned during repository bootstrap after checking current supported releases and compatibility.

## 3. System Context

```text
Passenger / Owner / Driver Mobile App
                  |
                  | HTTPS / authorized real-time
                  v
          API + SignalR Application
                  |
        +---------+----------+----------------+
        |                    |                |
 PostgreSQL/PostGIS        Redis       Private Object Storage
        |
 Transactional Outbox
        |
 Background Worker --------+--------> SMS Provider Adapter

GPS Simulator / Future Vendor Device
                  |
          Signed HTTPS / vendor adapter
                  v
             GPS Ingestion API

Admin Browser ---> Admin API / SignalR ---> same domain modules and stores
```

## 4. Deployable Units

### 4.1 API Host

One ASP.NET Core host initially serves:

- Consumer REST API
- Admin REST API
- GPS normalized HTTP ingestion endpoint
- SignalR hubs
- OpenAPI document in approved environments
- Health/readiness endpoints

The GPS route has separate authentication, limits, telemetry, and request-body controls. It shares domain/application logic but not consumer authentication middleware.

### 4.2 Worker Host

One independently scalable .NET worker process runs discrete workers:

- Outbox dispatcher
- Notification delivery
- GPS connectivity state calculation
- Document/subscription expiry
- Eligibility reconciliation
- Retention and object deletion
- Upload validation/cleanup coordination

Each worker uses a separate service identity and logical least-privilege boundary, even if initially packaged in one worker executable.

### 4.3 GPS Simulator

A development/internal process that:

- Loads deterministic route scenarios
- Produces normalized GPS messages
- Signs requests using a virtual device credential
- Can pause/resume and emit invalid, duplicate, delayed, and replay test cases
- Contains no production device secret

### 4.4 Admin Web

Angular single-page application deployed as versioned static assets. It never embeds service secrets and accesses only admin-authorized APIs.

### 4.5 Consumer Mobile App

One Ionic/Angular codebase exposes Passenger, Owner, and Driver workspaces according to the account's profiles and permissions. Capacitor secure storage holds mobile session credentials.

## 5. Backend Module Boundaries

```text
Building Blocks
├── IdentityAccess
├── Profiles
├── Vehicles
├── Verification
├── Documents
├── FleetGps
├── Eligibility
├── Subscriptions
├── PassengerDirectory
├── Notifications
├── UserReports
├── AuditCompliance
└── Administration
```

### `IdentityAccess`

Owns accounts, OTP challenges, sessions, roles, permissions, consent, MFA, blocks, and authorization primitives.

### `Profiles`

Owns owner profiles, driver profiles, licence versions, and profile workflow inputs. It does not approve its own records; decisions pass through Verification.

### `Vehicles`

Owns vehicle data, ownership periods, driver assignments, availability intent, and related invariants. It publishes assignment and availability events.

### `Verification`

Owns verification cases, reviewer claiming, correction/rejection/approval decisions, and decision history. It invokes subject-specific policies rather than reaching into arbitrary tables.

### `Documents`

Owns document types, versions, applicability, expiry policy, private file linkage, and current-approved projections.

### `FleetGps`

Owns GPS devices/credentials, device assignments, normalized message validation, latest location, history, rejected diagnostics, and connectivity projection.

Vendor-specific codecs/adapters remain outside the location domain and translate into the normalized message contract.

### `Eligibility`

Owns the canonical public-eligibility policy, stable exclusion reasons, projection updates, and reconciliation. Other modules provide facts; this module derives the decision.

### `Subscriptions`

Owns package versions, vehicle coverage, grace periods, manual payment submissions, finance decisions, and renewal idempotency.

### `PassengerDirectory`

Owns public-safe nearby/detail projections, contact reveal, daily quota, abuse flags, and contact-access audit semantics.

### `Notifications`

Owns in-app notifications, templates, delivery jobs, retries, provider adapters, and delivery observability. It does not own the transactions that create business events.

### `UserReports`

Owns the simple incorrect-information/misuse report workflow included in MVP. Emergency cases remain deferred.

### `AuditCompliance`

Owns append-only audit writing/query policy, retention schedules/jobs, deletion requests, and legal holds.

### `Administration`

Composes permission-filtered dashboard/read models and configuration interfaces. It does not bypass module policies.

## 6. Internal Module Rules

- Each module has explicit domain, application, infrastructure, and API boundaries where useful.
- Modules may share one PostgreSQL database but own their schemas/tables and migrations logically.
- Direct cross-module table writes are prohibited.
- Cross-module reads use application contracts or intentionally designed read models.
- In-process commands/queries handle synchronous operations.
- Domain/integration events plus outbox handle reliable asynchronous reactions.
- No module references an adapter's vendor SDK from its domain layer.
- Architecture tests enforce allowed project/module references.

## 7. Suggested Backend Solution Shape

```text
src/
├── CholoJai.Api/
├── CholoJai.Worker/
├── CholoJai.BuildingBlocks/
├── Modules/
│   ├── IdentityAccess/
│   ├── Profiles/
│   ├── Vehicles/
│   ├── Verification/
│   ├── Documents/
│   ├── FleetGps/
│   ├── Eligibility/
│   ├── Subscriptions/
│   ├── PassengerDirectory/
│   ├── Notifications/
│   ├── UserReports/
│   └── AuditCompliance/
└── Adapters/
    ├── Sms/
    ├── ObjectStorage/
    └── Gps/

tests/
├── Unit/
├── Integration/
├── Architecture/
├── Contract/
└── EndToEnd/

apps/
├── admin-web/
├── mobile/
└── gps-simulator/
```

The exact number of .NET projects should remain manageable; logical module isolation matters more than creating excessive assemblies.

## 8. Data Architecture

### PostgreSQL/PostGIS

- Authoritative relational state and spatial data
- Separate current projections from append/history tables
- Database constraints enforce assignment and ownership cardinality
- Monthly GPS-history partitions with 90-day retention
- GiST spatial indexes for nearby queries
- `timestamptz` UTC for events and `date` for legal/expiry calendar values

### Redis

Initial uses:

- Distributed rate-limit counters where framework/store selection supports it
- Short-lived replay nonce protection for GPS signatures, backed by persistent idempotency where required
- SignalR scale-out backplane only when multiple API replicas require it
- Short-lived safe cache entries for master/configuration data

Redis is not the source of truth for ownership, assignment, payment, eligibility, audit, or GPS history. The application must fail safely when Redis is unavailable.

### Object Storage

- Private buckets/containers only
- Server-authorized short-lived upload/download URLs
- Checksum, content-type/size validation, malware-scan state
- Lifecycle and deletion jobs coordinated with database records
- Separate public-safe image derivatives only when explicitly approved

## 9. Key Transaction and Event Flows

### Driver replacement

```text
API transaction:
end current assignment
+ create new assignment if supplied
+ append audit event
+ insert outbox events
COMMIT
   |
   +--> eligibility recalculation
   +--> revoke/refresh real-time authorization
   +--> in-app notification
   +--> SMS delivery job
```

SMS failure never changes assignment state.

### GPS message

```text
Authenticate/signature/replay checks
        |
Normalize + validate + resolve active assignment
        |
DB transaction: append history + conditional latest-location update
        |
Commit event -> connectivity/eligibility projection -> real-time event
```

Older messages may enter allowed history classification but cannot replace newer latest location.

### Payment approval

```text
Finance permission + expected state + idempotency
        |
Lock payment and vehicle subscription
        |
Record immutable decision + extend coverage once + outbox
        |
Eligibility recalculation + notifications
```

### Contact reveal

```text
Authenticate/consent/eligibility/abuse checks
        |
Atomic daily unique-driver quota decision
        |
Write reveal audit
        |
Return phone with no-store only when allowed
```

## 10. Eligibility Consistency Model

- Relevant transactions publish outbox events.
- Eligibility handlers update one projection per vehicle.
- Public queries require a positive projection and reapply time-sensitive conditions such as GPS freshness and active suspensions.
- A periodic reconciliation worker recomputes vehicles to recover missed or delayed event processing.
- Every snapshot records rule version and evaluation time.
- Authorized owner/admin views receive stable exclusion reason codes.

This provides fast spatial queries without making an eventually updated boolean the sole security/business control.

## 11. Real-Time Architecture

SignalR provides owner, driver, and admin projections:

- Owner group membership is validated per currently owned vehicle.
- Driver group membership is limited to the current assignment.
- Admin fleet groups require the appropriate permission.
- Assignment, ownership, suspension, or session events trigger group/access revocation.
- Clients periodically reconcile with REST because delivery is best-effort.
- Raw device payloads and sensitive documents never travel through hubs.

Passenger map starts with bounded polling unless load testing justifies a public-safe SignalR projection. This avoids broadcasting precise fleet changes prematurely.

## 12. External Adapter Ports

### GPS adapter

```text
Vendor input -> vendor authentication/codec -> normalized GPS message -> FleetGps
```

The simulator uses the normalized signed-HTTP adapter. Future TCP/binary/MQTT/vendor-cloud adapters run as edge services or adapter modules and share conformance tests.

### SMS adapter

Normalized send request/result with provider-specific authentication, payload mapping, callbacks, and safe error categories isolated in the adapter.

### Object storage adapter

Create upload intent, verify object, create short-lived read grant, quarantine/delete object, and query metadata.

### Future payment adapter

Deferred. Manual payment remains domain-owned, while a future gateway adapter would map callbacks into idempotent normalized payment events.

## 13. Security Architecture

### Trust boundaries

- Public internet to edge/API
- Consumer session to protected account resources
- Admin session to sensitive back office
- Machine GPS credential to ingestion endpoint
- Application/worker to database, Redis, storage, and SMS provider
- Operations access to production infrastructure

### Required controls

- TLS at edge and authenticated encrypted service connections
- Secure secrets manager/environment injection; no committed secrets
- Password + TOTP MFA for admins
- Short access tokens and rotating hashed refresh tokens
- Named permissions plus ownership/assignment/state checks
- HMAC GPS signature, timestamp window, nonce, and credential rotation
- Private object storage and audited signed access
- Parameterized queries/ORM protections and strict request validation
- Rate limiting, payload limits, security headers, and safe errors
- Encryption or protected lookup design for NID, licence, phone, IMEI, and SIM values
- Log redaction and production-data prohibition in non-production environments

### Admin isolation

- Prefer a distinct admin hostname and stricter edge policy.
- Admin cookies are `Secure`, `HttpOnly`, and appropriately `SameSite`.
- Privileged actions require reason/recent authentication where specified.
- Application roles do not grant database or object-storage console access.

## 14. Reliability and Background Processing

- Transactional outbox avoids lost notifications/events after commits.
- Workers lease batches using PostgreSQL locking such as `FOR UPDATE SKIP LOCKED` or an equivalent safe mechanism.
- Handlers are idempotent and safe to retry.
- Exponential backoff with jitter applies to transient external failures.
- Permanent/final failures enter an observable failed/dead-letter state.
- Scheduled jobs use distributed coordination so only one logical execution owns a partition/task.
- Clock-sensitive rules use server UTC and explicit Bangladesh business dates.

## 15. Deployment Topology

### Local development

```text
Docker Compose:
PostgreSQL + PostGIS
Redis
S3-compatible local object storage
Mail/SMS fake adapter
API
Worker
GPS simulator
Admin/mobile development servers as needed
```

### Initial production

```text
DNS/WAF/load balancer
        |
        +--> API replicas
        +--> Admin static assets
        |
Worker replicas by workload
        |
Managed PostgreSQL/PostGIS (private network)
Managed Redis (private network)
Private S3-compatible storage
SMS provider over restricted outbound HTTPS
Central logs/metrics/traces
```

Database, cache, and storage are not publicly reachable. Migrations run as a controlled deployment job, not concurrently from every API replica.

## 16. Configuration and Secrets

- Typed configuration is validated on startup.
- Environment-specific values are externalized.
- Secrets live in an approved secret manager or protected deployment secret store.
- Device credentials, SMS credentials, signing keys, database credentials, storage keys, and TOTP encryption keys have rotation procedures.
- Subscription fee, grace period, GPS timing, notification thresholds, quota, and retention settings are versioned/audited configuration values.
- Dangerous production configuration changes require restricted permission and audit.

## 17. Observability

Use structured logs, metrics, and distributed traces with correlation IDs.

### Core metrics

- API latency/error rate by route class, excluding high-cardinality personal identifiers
- OTP requests/success/failure/rate-limit events
- GPS accepted/rejected/duplicate/out-of-order messages and processing delay
- Online/stale/offline devices and eligibility-reason counts
- Spatial query latency/result count
- Outbox age/backlog/failure
- Notification success/retry/dead-letter rate
- Verification and payment queue age
- Contact reveal allowed/denied/quota/abuse events
- Retention/deletion/backup job outcomes

### Logging restrictions

Do not place OTP, tokens, passwords, MFA secrets, full phone/NID/licence/IMEI/SIM values, signed URLs, raw documents, or unneeded precise coordinates in general logs.

### Health endpoints

- Liveness proves the process is running without depending on every external service.
- Readiness checks critical dependencies needed to serve the instance safely.
- Detailed dependency status is restricted from public callers.

## 18. Backup and Recovery

- Managed PostgreSQL daily backups and point-in-time recovery
- Daily backups retained 30 days; monthly backups retained 12 months
- Object-storage versioning/lifecycle according to approved retention and threat model
- Infrastructure/configuration and migration artifacts version controlled
- Restore tests occur regularly in an isolated environment with protected/anonymized access
- Define and approve numeric RPO/RTO before production launch
- Restores reapply deletion/legal-hold state where required

## 19. Performance and Scaling

- API target: 95% of ordinary internal processing responses within 500 ms, excluding external-provider delay.
- Nearby search uses PostGIS `ST_DWithin`, GiST index, bounded radius/page size, and query-plan tests.
- Latest location is separate from history to avoid partition scans.
- GPS history is append-oriented and partitioned.
- Scale API/worker replicas horizontally after statelessness/session coordination checks.
- Separate GPS ingestion deployment only when measured load or blast-radius needs justify it; module boundary supports extraction.
- Establish expected vehicle count, concurrent users, messages/second, and map-query rate before final capacity sizing.

## 20. Testing Strategy

### Unit tests

- State transitions and guards
- Eligibility reason calculation
- OTP/token policy utilities
- Subscription/grace/expiry calculations
- GPS ordering/duplicate/timestamp validation
- Contact daily quota rules

### Integration tests

- PostgreSQL constraints and transactions
- PostGIS nearby query correctness
- Assignment concurrency
- Payment idempotency
- Outbox commit/dispatch behavior
- Object-storage authorization lifecycle
- Redis degradation/fallback behavior

### Architecture tests

- Module reference constraints
- No domain dependency on provider SDKs
- No direct cross-module infrastructure write
- API surface/auth policy conventions

### Contract tests

- OpenAPI compatibility
- Mobile/admin request/response contracts
- GPS HMAC canonicalization test vectors
- SMS/object-storage adapter conformance

### End-to-end tests

Primary journey:

```text
OTP -> profiles/vehicle verification -> payment approval
-> simulated GPS -> Available -> passenger search -> contact reveal/audit
```

Negative journeys cover expired document/subscription, stale GPS, removed driver, wrong ownership, quota exceeded, blocked account, duplicate payment, and replayed GPS message.

### Security tests

- Role/permission/ownership/assignment matrix enumeration
- Object-level authorization/ID tampering
- OTP/session/token replay and revocation
- File upload/download abuse
- GPS signature/replay/rate limits
- Sensitive-data/log leakage checks
- Dependency/container/static/dynamic scanning according to delivery pipeline

## 21. Delivery Environments

Recommended environments:

- Local developer
- CI ephemeral integration
- Shared development
- Staging with synthetic data
- Production

Production personal data must not be copied into lower environments. Test phone/SMS and GPS simulator identities are environment-scoped.

## 22. Architecture Decision Follow-ups

Before repository bootstrap or production launch, record focused ADRs for:

- Exact supported .NET/Angular/Ionic versions
- Migration/data-access library selection
- Authentication token transport per web/mobile client
- Object-storage provider and malware scanning
- SMS provider
- Hosting/cloud platform and secret manager
- Observability stack
- Numeric RPO/RTO and capacity assumptions
- Passenger location precision/display policy

These choices must conform to this architecture boundary rather than couple domain modules to providers.

## 23. Architecture Acceptance Checks

- The primary MVP journey can run locally using only documented dependencies and synthetic data.
- Modules cannot write directly into another module's owned tables.
- One database transaction protects each approved assignment/payment/contact invariant.
- Outbox delivery survives worker/API restarts without losing logical events.
- Owner and driver real-time access is revoked after relationship changes.
- GPS and SMS providers can be replaced through adapters.
- Passenger APIs cannot expose private phone, document, or history data accidentally through shared models.
- PostGIS search and GPS ingestion meet load targets established before launch.
- Restore, retention, and failed-message procedures are exercised.
- Security and authorization tests block release on critical failures.

