# ADR-002: MVP Vehicle Subscription Model

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The service charges a subscription for each registered vehicle. The MVP needs a simple billing model that can be operated without a payment-gateway integration while preserving a clear upgrade path.

## Decision

The MVP will use one monthly subscription package per vehicle. Payments will be submitted by the owner and manually verified by an authorized admin.

The monthly fee is a configurable business value and must not be hard-coded. Additional packages and automated bKash/Nagad payment-gateway integrations are deferred to a later phase.

## Subscription Lifecycle

```text
Pending Payment -> Pending Verification -> Active -> Grace Period -> Expired
                         |                    ^
                         v                    |
                      Rejected -------- new verified payment
```

Administrative suspension is independent of this billing lifecycle. A suspended vehicle cannot appear publicly even when its subscription is active.

## Business Rules

1. Every vehicle has its own subscription record and billing period.
2. A verified payment activates or extends only the associated vehicle's subscription.
3. The subscription period is one month.
4. The owner receives reminders before the due date and during the grace period.
5. A seven-day grace period begins immediately after the paid-through date.
6. During the grace period, the vehicle remains subscription-eligible for the public map, provided every other eligibility rule passes.
7. After the grace period, the subscription becomes `Expired` and the vehicle is removed from the public map.
8. A rejected payment does not activate or extend a subscription. The rejection reason is mandatory.
9. Manual payment verification must record the admin, timestamp, decision, note, amount, method, and transaction reference in the audit trail.
10. Subscription fee, reminder schedule, and grace-period length are configuration values.

## Payment Record

The MVP payment record must contain:

- Vehicle and owner identifiers
- Subscription period or intended renewal period
- Amount and currency
- Payment method
- Transaction reference
- Proof/receipt attachment, when applicable
- Submission timestamp
- Verification status
- Verifying admin and verification timestamp
- Rejection reason or administrative note

## Public Visibility

Subscription eligibility alone does not make a vehicle public. A vehicle is visible only when all applicable checks pass:

- Vehicle and required documents are approved and valid
- Current driver is verified
- Vehicle is marked available
- GPS is online with a valid recent location
- Subscription is active or within its grace period
- Vehicle, owner, and driver are not suspended or blocked

## Notifications

The exact schedule remains configurable. The initial operational schedule is:

- Seven days before expiry
- One day before expiry
- On entry into the grace period
- Three days before the grace period ends
- On final expiration
- On payment approval or rejection

## Deferred Scope

- Automated bKash/Nagad payment gateway
- Multiple subscription tiers
- Coupons, discounts, tax invoices, and proration
- Automatic recurring payments
- Refund automation

## Acceptance Checks

- An admin can configure the monthly fee without a code change.
- An owner can submit a payment record for a specific vehicle.
- Only an authorized admin can approve or reject that payment.
- Approval activates or extends the correct vehicle subscription.
- A vehicle remains eligible during the seven-day grace period.
- The vehicle is hidden after grace-period expiration.
- Every payment decision is present in the audit log.

