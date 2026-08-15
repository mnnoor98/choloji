# ADR-004: Passenger Contact Access and Abuse Control

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

Verified passengers need direct access to driver phone numbers, but unrestricted access creates privacy, scraping, spam, and personal-safety risks. The MVP needs a measurable access limit, complete auditability, and a controlled response to suspicious behavior.

## Decision

A verified passenger may reveal up to 10 unique driver phone numbers per Bangladesh calendar day. Repeated access to the same driver on the same day does not consume additional quota.

The limit is configurable and enforced by the server. Client-side controls are informational only and must not be treated as enforcement.

## Eligibility to Reveal a Number

The server may reveal a driver number only when:

- The passenger is authenticated, OTP-verified, active, and not blocked.
- The current direct-contact consent and privacy-policy version has been accepted.
- The passenger has not exceeded the daily unique-driver limit.
- The vehicle currently passes every public-visibility rule.
- The requested driver is the vehicle's current verified driver.
- The request passes rate-limit and abuse checks.

The API must not return the phone number as part of ordinary vehicle search or listing responses. It is returned only through a dedicated, audited reveal action.

## Quota Rules

1. The initial limit is 10 unique drivers per passenger per day.
2. A day starts at `00:00:00` and ends at `23:59:59` in `Asia/Dhaka`.
3. Revealing the same driver's number multiple times during that day counts once.
4. Revealing one driver through different assigned vehicles still counts once.
5. An authorized configuration change affects subsequent requests and does not rewrite historical usage.
6. A failed, denied, or server-error response does not consume quota unless the phone number was actually disclosed.
7. Concurrent requests must be handled atomically so the limit cannot be bypassed.

## Audit Record

Every reveal attempt must record, as applicable:

- Passenger, driver, and vehicle identifiers
- Request and decision timestamps
- Whether access was allowed or denied
- Denial reason
- Daily unique-access count after the decision
- IP address
- User agent and available device/application metadata
- Consent/policy version
- Correlation or request identifier

Phone numbers and authentication secrets must not be copied into general application logs. Audit access is restricted to authorized roles.

## Abuse Controls

The MVP will support:

- Per-account and per-IP request rate limits
- Detection of rapid sequential reveal attempts
- Detection of repeated requests across many passenger accounts from the same device or IP
- Temporary contact-reveal blocks for suspicious behavior
- Admin alerts and review of flagged activity
- Manual unblock or longer suspension by an authorized admin

Automated abuse decisions must store a machine-readable reason and expiry time. Temporary blocking of contact reveal does not automatically delete or permanently suspend the passenger account.

## Passenger Experience

- Before revealing a number, the interface states that contact access is audited and subject to acceptable-use rules.
- The passenger sees the remaining daily quota.
- When the limit is reached, the interface shows when access resets without exposing internal security details.
- A denied request never displays a partially masked or cached phone number from an earlier response.

## Privacy and Retention

- Access records are retained according to the approved audit/data-retention policy, which remains a separate business decision.
- IP and device metadata are treated as sensitive operational data.
- Admin exports must apply role checks and record the export in the audit trail.
- Account-deletion requests do not automatically erase records that must be retained for security, dispute, or legal purposes; the final retention policy will govern anonymization or deletion.

## Acceptance Checks

- The first 10 unique driver reveals in a Bangladesh calendar day are allowed for an eligible passenger.
- An eleventh unique reveal is denied.
- Repeated access to an already revealed driver does not consume another quota unit.
- Concurrent reveal requests cannot exceed the configured limit.
- Search and vehicle-detail endpoints do not expose driver phone numbers.
- Every allowed and denied reveal attempt produces the required audit record.
- A suspicious account can be temporarily blocked and reviewed by an admin.

