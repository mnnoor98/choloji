# ADR-008: Data Retention and Account Deletion Policy

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Context

The service processes identity documents, precise GPS locations, phone-contact access records, payments, and administrative decisions. Retaining everything indefinitely creates privacy and security risk, while deleting operational or evidentiary records too early can undermine investigations, disputes, and compliance obligations.

This policy defines the initial product requirements. Before production launch, local legal counsel must validate statutory retention, deletion, consent, and data-subject rights applicable in Bangladesh.

## Decision

The system will apply category-specific retention periods, support account deletion requests within 30 days, and use deletion, anonymization, or access restriction according to the purpose and legal basis of each record. An authorized legal hold suspends ordinary deletion for only the affected records.

## Retention Schedule

| Data category | Initial retention period |
| --- | --- |
| Detailed accepted GPS history | 90 days |
| Invalid/rejected GPS diagnostics | 30 days unless part of a security case |
| Latest operational vehicle location | While the vehicle record remains operational, subject to deletion/restriction rules |
| Passenger contact-reveal and related security audit | 1 year |
| Authentication/security event records | 1 year, extended when attached to an active investigation |
| Administrative decisions and immutable audit records | 5 years |
| Payment/subscription records | 5 years, subject to legally required financial retention |
| Active owner, driver, and vehicle documents | While active and for 5 years after the relationship ends |
| Rejected, expired, or superseded document files | 1 year unless linked to a dispute, investigation, or legal obligation |
| Notification delivery records | 1 year; message content should be minimized |
| Emergency/accident case records | 5 years after closure, subject to legal review |
| Temporary upload files not attached to a submitted record | 24 hours |

Retention periods run from the relevant event, such as record creation, relationship termination, document supersession, payment date, or case closure. The system must record the applicable retention basis and scheduled disposition date where practical.

## Backup Retention

- Automated daily backups: 30 days
- Monthly backups: 12 months
- Backup access is restricted, encrypted, and audited.
- Expired backups are removed through controlled lifecycle rules.
- Deleted production data may remain in protected backups until the backup naturally expires; it must not be restored into active use except for authorized disaster recovery.
- After restoration, applicable deletion and legal-hold records must be reapplied.

## Account Deletion Workflow

```text
Requested -> Identity Verified -> Impact Reviewed -> Approved
                                                -> Rejected with reason
Approved -> Access Disabled -> Delete/Anonymize/Restrict -> Completed
```

1. A user can submit an account-deletion request.
2. The requester's identity must be verified without requesting unnecessary additional data.
3. New login/session access is disabled when deletion processing begins, with active sessions revoked.
4. The request is completed within 30 days unless a documented legal, dispute, fraud, security, or operational exception applies.
5. Any delay or rejection requires an authorized reason and user-facing response.
6. Completion records the categories deleted, anonymized, retained, or restricted without exposing sensitive values.

## Disposition Rules

- Data with no continuing operational, contractual, security, or legal need is securely deleted.
- Records that must be preserved but no longer require direct identity are anonymized where technically and legally appropriate.
- Records requiring identity for an approved purpose are access-restricted and excluded from normal product use.
- Deleted/anonymized accounts are not included in marketing, discovery, recommendations, or ordinary operational searches.
- Referential integrity must not be preserved by retaining unnecessary personal data; non-identifying surrogate references may be used.
- Immutable audit records may retain limited actor linkage, but access must be restricted and the retained fields minimized.

## Document and Object Storage Deletion

- Deleting a database reference alone is insufficient; the associated object-storage file and generated derivatives must enter the deletion workflow.
- Superseded document versions follow their own one-year retention period unless another rule or legal hold applies.
- Signed URLs expire independently and must not provide access after the underlying authorization is removed.
- Failed deletion jobs are retried and surfaced for operational review.

## Legal Hold

- Only specifically authorized roles can create or release a legal hold.
- A hold records scope, reason, approving authority, start date, and review/release information.
- Holds apply to the narrowest relevant records and suspend automatic disposition only for those records.
- Creation, access, modification, and release of a hold are audited.
- Data under hold is restricted from unrelated product or analytics use.

## Scheduled Enforcement

- A scheduled retention job identifies eligible records and performs or queues the appropriate disposition.
- Jobs are idempotent, auditable, and safe to retry.
- Metrics include overdue deletion count, deletion failures, legal-hold exclusions, and storage objects awaiting purge.
- Authorized admins can view compliance status but cannot casually bypass retention or delete immutable audit history.

## User Data Correction

Users may request correction of inaccurate personal data. Corrections preserve required verification/audit history without continuing to display obsolete data in ordinary views. Changes to verified identity, vehicle, or licence information may trigger re-verification and temporary public ineligibility where appropriate.

## Security Requirements

- Sensitive retained data is encrypted in transit and at rest.
- Access follows least privilege and is audited.
- Production personal data must not be copied into development or test environments without approved anonymization.
- Exports inherit the same retention, access, and deletion obligations as source records.
- General logs must minimize or redact phone numbers, NID/licence values, coordinates, tokens, and document URLs.

## Acceptance Checks

- GPS history older than 90 days is removed by an auditable scheduled process.
- Contact-access and security audit data follows the one-year schedule.
- Superseded document files are purged after one year when no exception applies.
- An eligible deletion request completes within 30 days.
- Account deletion revokes sessions and removes the account from ordinary product use.
- Required retained records are anonymized or access-restricted instead of remaining generally visible.
- A legal hold prevents only in-scope records from automatic deletion.
- Database and object-storage deletion are both verified.
- Backup lifecycle follows 30-day daily and 12-month monthly retention.

