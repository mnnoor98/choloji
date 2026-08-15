# ADR-009: Emergency Incident and Financial Assistance Policy

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The product needs a way to report an accident or urgent incident involving an approved vehicle and allow company staff to manage the resulting case. It is not an emergency-dispatch service, insurer, or automatic financial-benefit platform.

## Decision

The MVP will provide incident reporting and administrative case management only. It does not create an automatic right to financial assistance, dispatch emergency responders, or process assistance payments inside the application.

A vehicle QR code opens a limited public report flow. The reporter must verify a contact number by OTP before submitting the report. Authorized admins validate, assign, investigate, update, resolve, and close cases.

## Safety Boundary

The report interface must clearly state:

- The service is not a replacement for police, ambulance, fire, or other emergency services.
- Submitting a report does not guarantee immediate response or financial assistance.
- In immediate danger, the reporter should contact the appropriate official emergency service first.

The interface may show approved emergency contact information, but the company must legally and operationally validate that information before production.

## QR Code and Public Exposure

- Each approved vehicle receives a non-sequential, revocable QR identifier.
- The QR payload must not contain a vehicle database ID, owner/driver phone number, NID, exact live location, authentication token, or other sensitive data.
- Scanning opens a limited vehicle-identification and incident-report page over HTTPS.
- The public view shows only the minimum approved information needed to confirm the vehicle, such as vehicle registration display value, vehicle type, and company support identity.
- The QR identifier can be rotated or disabled after misuse, replacement, transfer, suspension, or vehicle removal.
- QR access and report attempts are rate-limited and monitored.

## Reporter Verification

- A reporter provides a mobile number and completes the approved OTP flow before final submission.
- OTP verification confirms control of the phone number; it does not prove the reporter's identity or the truth of the incident.
- The system records consent, submission IP, available device/user-agent metadata, and relevant security signals.
- Abuse controls apply to phone number, QR identifier, device, IP, and submission frequency.
- Admins can record a phone report manually when operational policy permits, with the receiving admin identified in the audit trail.

## Report Information

An incident report may contain:

- Vehicle/QR reference
- Reporter contact number
- Incident time
- Location supplied by the reporter or device, with consent
- Description
- Images or other approved attachments
- Immediate-safety indicators
- Submission channel and timestamps

Attachments use private object storage, malware/content validation, size/type limits, and signed access URLs. Public reporters cannot view internal case notes or other reporters' submissions.

## Case Lifecycle

```text
Reported -> Acknowledged -> Assigned -> In Progress -> Resolved -> Closed
    |             |             |
    +-------------+-------------+--> Rejected / Duplicate
```

- `Reported`: submission received; no factual validation implied.
- `Acknowledged`: an authorized operator has reviewed initial information.
- `Assigned`: responsibility is assigned to an authorized staff member.
- `In Progress`: investigation or company action is underway.
- `Resolved`: the operational response is complete, pending closure review.
- `Closed`: the case is finalized.
- `Rejected / Duplicate`: invalid, abusive, irrelevant, or duplicate report, with a mandatory reason.

Status transitions, assignments, internal notes, attachment access, and reporter communications are audited.

## Financial Assistance

1. Assistance is discretionary and creates no automatic entitlement.
2. An authorized admin may prepare a recommendation only after case review.
3. A Super Admin must explicitly approve or reject the recommendation.
4. The decision records amount, currency, reason, beneficiary, approving authority, timestamp, and supporting reference.
5. Separation of duties should prevent the same ordinary admin from recommending, approving, and recording completion where staffing permits.
6. MVP assistance payments occur outside the application.
7. The system records only the approved decision and external payment/reference status; it does not transfer money.
8. Reversal or correction requires a new audited action and must not overwrite the original decision.

Before assistance is operationally offered, the business must separately approve eligibility criteria, maximum limits, required evidence, funding source, tax/accounting treatment, and anti-fraud procedure.

## Notifications

- The reporter receives submission acknowledgement and meaningful case-status updates through approved channels.
- Assigned staff receive an operational alert.
- Financial recommendations and decisions notify only authorized parties.
- Message content must avoid disclosing sensitive incident, medical, identity, or financial details over SMS.

## Privacy and Access

- Emergency cases and attachments are visible only to specifically authorized roles.
- Location, health-related descriptions, images, and reporter contact information are sensitive data.
- Case records follow the approved five-year post-closure retention rule, subject to legal review and legal hold.
- Data is not reused for marketing or public display.
- Exports and attachment access are audited.

## Operational Requirements

- The business must define staffed hours, escalation contacts, and expected acknowledgement targets before launch.
- The system displays actual support availability and must not imply continuous monitoring unless 24/7 staffing exists.
- Unacknowledged high-priority cases should be escalated through configurable operational rules.
- Duplicate reports may be linked to one primary case without deleting the originals.

## Deferred Scope

- Ambulance, police, or emergency-service dispatch integration
- Automated accident detection from GPS/telematics
- In-app insurance claims
- Automated eligibility or assistance calculation
- In-app assistance payment or disbursement
- Public case tracking without authenticated reporter access

## Acceptance Checks

- A valid QR opens only the limited approved report flow.
- QR content and public responses expose no owner/driver contact or live-location data.
- A reporter must complete OTP verification before submission.
- An admin can acknowledge, assign, update, resolve, and close a case.
- Invalid or duplicate reports require a recorded reason.
- Financial assistance cannot be approved automatically or by an unauthorized role.
- A Super Admin decision preserves amount, reason, authority, and audit history.
- No assistance money is transferred by the MVP.
- The emergency-service disclaimer is visible before final submission.

