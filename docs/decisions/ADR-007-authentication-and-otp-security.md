# ADR-007: Authentication, OTP, and Session Security

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

Passengers, owners, and drivers need convenient mobile-number authentication, while administrative access requires stronger protection because it exposes identity documents, payments, GPS data, and privileged actions. OTP and token behavior must be explicit to prevent brute force, replay, enumeration, and session theft.

## Decision

Passenger, owner, and driver accounts will authenticate using a six-digit SMS OTP. Administrative accounts will authenticate using a password plus multi-factor authentication (MFA); SMS-only OTP is not sufficient for admin access.

API sessions use short-lived access tokens and rotating refresh tokens. Security limits are enforced on the server and are configurable within approved safe boundaries.

## User OTP Policy

- OTP length: 6 numeric digits
- Validity: 2 minutes from issuance
- Maximum verification failures: 5 per OTP challenge
- Resend cooldown: 60 seconds
- Maximum issued OTPs: 5 per mobile number per rolling hour
- Only the latest active OTP challenge for the same purpose remains valid
- Successful verification invalidates the OTP immediately
- OTP values are single-use and purpose-bound

OTP values must be generated with a cryptographically secure random generator. Plain OTP values must not be stored; only a secure, short-lived verification representation is retained.

## OTP Purposes

Each challenge is bound to one explicit purpose, such as:

- Registration or login
- Mobile-number change
- Account recovery
- Sensitive-action confirmation, if introduced

An OTP issued for one purpose cannot authorize another purpose.

## Abuse Protection

Controls apply across mobile number, IP address, device/application identifier, and broader traffic patterns:

- Request and verification rate limits
- Increasing temporary blocks after repeated failures
- Detection of rapid requests across many phone numbers
- Detection of distributed attacks against one phone number
- Generic responses that do not disclose whether an account exists
- Security alerts and auditable block reasons

The initial temporary block after exceeding a challenge's verification limit is 15 minutes. Repeated abuse may trigger progressively longer blocks or manual review. Authorized support action is required for manual unblock, and that action is audited.

## User Tokens and Sessions

- Access token lifetime: 15 minutes
- Refresh-token lifetime: 30 days maximum
- Refresh-token rotation: mandatory on every successful refresh
- Refresh-token reuse detection: enabled
- Refresh tokens are stored server-side only as secure hashes
- Tokens include a session identifier and minimum required authorization claims
- Role and account-status changes take effect without relying solely on old token claims

When a rotated refresh token is reused, the associated token family is revoked and a security event is recorded.

## Revocation

The relevant refresh session or token family is revoked on:

- Logout
- Refresh-token reuse detection
- Account suspension or blocking
- Mobile-number change
- Account-recovery completion
- Credential or MFA reset
- Admin-initiated session termination
- Other high-risk security events

Users can view and terminate their active sessions when that interface is available. Administrators can terminate sessions only with an authorized, audited action.

## Administrative Authentication

Admin access requires:

- A unique admin account; shared accounts are prohibited
- A strong password stored using an approved adaptive salted password hash
- MFA, initially using a standards-based authenticator application (TOTP)
- Rate limits and temporary lockout for failed attempts
- Auditing of successful and failed logins, MFA changes, recovery, and privileged session termination

Admin recovery must require a controlled, auditable procedure. Recovery codes are single-use and stored securely. Privileged roles should use shorter idle/session limits than consumer accounts.

## Authorization

- Authentication does not itself grant owner, driver, verification, or administrative privileges.
- Server-side role and permission checks protect every restricted operation.
- Resource ownership checks are required in addition to role checks.
- Suspended or blocked accounts cannot create new sessions and lose active refresh sessions.
- Sensitive actions may require recent authentication or MFA re-verification.

## Cookie and Token Handling

- Native/mobile clients store refresh credentials only in platform secure storage.
- Browser admin sessions use `Secure`, `HttpOnly`, and appropriate `SameSite` cookie protections where cookies are used.
- Access and refresh tokens must not be placed in URLs, analytics events, or general logs.
- All authentication traffic requires HTTPS in non-local environments.

## Audit and Privacy

Authentication audit records include account identifier, event type, outcome, timestamp, IP, available device/user-agent metadata, session identifier, and a safe reason code. They never include OTP values, passwords, raw refresh tokens, or MFA secrets.

Retention and access to authentication records follow the final data-retention policy.

## Acceptance Checks

- A valid six-digit OTP works once and expires after two minutes.
- Five incorrect attempts invalidate/block the challenge according to policy.
- OTP resend and hourly issuance limits are enforced server-side.
- Responses do not reveal whether a phone number is registered.
- Access tokens expire after 15 minutes.
- Refresh tokens rotate, and reuse revokes the token family.
- Logout and account suspension revoke applicable refresh sessions.
- Admin login cannot succeed with SMS OTP alone and requires password plus MFA.
- Secrets and raw authentication credentials do not appear in audit or application logs.

