# ADR-006: MVP Notification Delivery Policy

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The system must deliver OTPs and operational alerts without coupling business workflows to one messaging vendor. Delivery failures must be observable and recoverable, but must not incorrectly undo completed verification, payment, document, or emergency-case actions.

## Decision

The MVP will support in-app notifications and SMS. Push notifications are deferred to Phase 1.1.

SMS integrations will use a provider-independent adapter. OTP delivery uses SMS. Important account and operational events use both SMS and in-app notifications as defined below.

## Channel Matrix

| Event | In-app | SMS |
| --- | --- | --- |
| OTP | No | Required |
| Registration submitted | Yes | No |
| Registration approved/rejected | Yes | Yes |
| Correction requested | Yes | Yes |
| Critical document expiry reminders | Yes | Yes |
| Critical document expired | Yes | Yes |
| Subscription reminders | Yes | Yes |
| Subscription/payment approved or rejected | Yes | Yes |
| Grace period started/ending | Yes | Yes |
| GPS stale/offline | Yes | Conditional |
| Emergency case status update | Yes | Yes |
| Security/contact-access block | Yes | Yes |

GPS connectivity SMS is sent only when the device remains offline beyond a configurable extended threshold. The initial threshold is 15 minutes. Short stale/offline periods generate in-app notifications only, with duplicate suppression.

## Delivery Model

1. A completed business transaction creates notification jobs through a transactional outbox or equivalent reliable mechanism.
2. Notification sending occurs asynchronously.
3. Failure to send a notification does not roll back the completed business transaction.
4. Each job has an idempotency key so retries cannot intentionally create duplicate messages.
5. In-app notification creation and each external delivery attempt have separately recorded statuses.
6. User-facing times are rendered for `Asia/Dhaka`; operational timestamps are stored in UTC.

## SMS Retry Policy

- A failed SMS is attempted no more than three times in total for ordinary notifications.
- Retries use increasing delays with jitter.
- Permanent provider errors, invalid recipient numbers, and policy rejection are not retried blindly.
- After the final failed attempt, the job moves to a dead-letter/failed state for operational review.
- Provider reference, response category, attempt count, and timestamps are retained without exposing credentials.

OTP retry, resend, expiry, and abuse limits are security-sensitive and will be finalized in the authentication policy. OTP messages must not be retried after the code has expired.

## Provider Adapter

The application uses a normalized SMS request and result contract. A provider adapter is responsible for:

- Provider authentication
- Request formatting
- Provider response mapping
- Delivery-status callback verification, where supported
- Provider-specific error classification

Business modules must not depend on provider-specific payloads, status names, or credentials.

## Message and Preference Rules

- Transactional and security notifications required to operate or protect an account cannot be disabled when legally permitted.
- Optional messages require separate user preferences and consent.
- Templates support Bangla and English and are versioned.
- Sensitive identifiers and full document numbers must not appear in SMS messages.
- SMS links, when used, must point to trusted HTTPS domains and must not embed reusable authentication secrets.
- Phone numbers, message bodies containing sensitive data, and provider credentials must not be written to general logs.

## Duplicate Suppression

- Scheduled reminders are unique by event, entity, threshold, recipient, and channel.
- GPS state alerts are generated only on a meaningful state transition or after a configured reminder interval.
- Reprocessing an outbox event does not create another logical notification.
- An admin-authorized resend is recorded as a new explicit delivery action.

## Operations and Audit

Authorized admins can view notification status, attempts, failure category, and provider reference. They cannot view OTP values or messaging-provider secrets.

The system monitors:

- Pending-job age and queue depth
- Delivery success/failure rate by channel and provider
- Retry and dead-letter counts
- Provider callback verification failures
- OTP request and failure anomalies

## Deferred Scope

- Mobile push notifications
- Marketing campaigns
- Rich chat or WhatsApp messaging
- Automatic multi-provider failover
- User-configurable optional notification preferences beyond essential MVP needs

## Acceptance Checks

- OTP is sent through the configured SMS adapter.
- Important events create both in-app and SMS jobs according to the matrix.
- A failed SMS does not undo the underlying business action.
- Retriable SMS failures receive no more than three total attempts.
- Duplicate event processing does not send duplicate logical notifications.
- A permanently failed job is visible for authorized operational review.
- Changing SMS providers requires a new adapter, not changes to business modules.
- Push notification is not required for MVP acceptance.

