# ADR-003: Critical Document and Expiry Policy

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

Only compliant vehicles and drivers may be shown in the public directory. The system therefore needs an explicit definition of critical documents and deterministic behavior when a document expires or is replaced.

## Decision

The following documents are critical for public visibility:

1. Vehicle registration certificate
2. Vehicle fitness certificate
3. Vehicle tax token
4. Route permit, when required for the vehicle category or operating area
5. Current driver's driving licence

An expired, rejected, suspended, missing, or otherwise invalid critical document immediately makes the vehicle ineligible for the public map.

## Applicability

- Registration certificate, fitness certificate, and tax token are required for every vehicle unless an authorized admin records a legally supported exemption.
- Route permit applicability is determined by vehicle category and operating area using configurable rules.
- The driving licence must belong to the vehicle's current assigned driver and must include a category valid for that vehicle.
- NID and identity documents remain mandatory for verification but are not expiry-driven unless the issuing authority or business policy introduces an expiry rule.

## Document States

```text
Draft -> Submitted -> Under Review -> Approved
                    |              |
                    v              v
          Correction Required   Rejected

Approved -> Expiring -> Expired
Approved -> Suspended
```

`Expiring` is an informational state and does not remove public eligibility. `Expired`, `Rejected`, `Suspended`, or absence of an applicable critical document removes eligibility.

## Expiry and Visibility Rules

1. All issue and expiry dates are stored as calendar dates; operational timestamps are stored in UTC.
2. A critical document remains valid through its recorded expiry date in the Bangladesh timezone.
3. It becomes expired at the beginning of the following calendar day in `Asia/Dhaka`.
4. Expiry automatically removes the associated vehicle from the public directory.
5. This action does not delete the vehicle, driver, document, subscription, or historical records.
6. Admin and owner views must show the exact reason the vehicle is ineligible.
7. Uploading a replacement does not restore eligibility while it is pending review.
8. Eligibility is recalculated after an authorized admin approves the replacement.
9. The vehicle returns to the public map only when every other visibility rule also passes.

## Notifications

For each critical document, the initial notification schedule is:

- 30 days before expiry
- 15 days before expiry
- 7 days before expiry
- 1 day before expiry
- On expiration

The schedule and enabled notification channels remain configurable. Duplicate notifications for the same document, threshold, and channel must be prevented.

## Renewal Rules

- A replacement document creates a new version; the previous verified record is retained.
- Verification history and files must not be overwritten or deleted through the normal workflow.
- The admin must verify the document number, applicable dates, attachment, vehicle/driver association, and licence category where relevant.
- Approval records the reviewing admin, timestamp, and optional note.
- Rejection or correction requests require a reason.

## Administrative Controls

- Only authorized verification roles may approve, reject, suspend, or record an exemption.
- Any exemption requires a reason, effective date, optional end date, and audit entry.
- Document status changes and sensitive document access must be audited.
- Ordinary admins cannot edit or delete audit records.

## Acceptance Checks

- Expiring-document notifications are generated at the configured thresholds.
- An `Expiring` document does not hide an otherwise eligible vehicle.
- An expired critical document immediately makes the vehicle publicly ineligible.
- A non-applicable route permit does not block eligibility.
- A pending replacement does not restore public eligibility.
- Approving a valid replacement triggers an eligibility recalculation.
- Previous document versions and verification decisions remain available to authorized admins.

