# চল যাই — MVP Sitemap and User Flows

- **Status:** Approved baseline
- **Created:** 14 August 2026
- **Applies to:** MVP

## 1. Navigation Principles

- Mobile experiences are Bangla-first with English support.
- A single consumer account may hold Passenger, Owner, and Driver roles.
- Role switching changes the visible workspace; it does not create a second login.
- Server authorization, not menu visibility, controls access.
- Every blocked action shows a safe, actionable reason.
- Sensitive files and phone numbers are never preloaded into ordinary list screens.

## 2. Product Surfaces

```text
চল যাই
├── Admin Web Portal
├── Consumer Mobile App
│   ├── Passenger workspace
│   ├── Owner workspace
│   └── Driver workspace
├── GPS Simulator (development/internal)
└── Background Operations
```

## 3. Admin Portal Sitemap

```text
Admin Portal
├── Authentication
│   ├── Login
│   ├── MFA challenge
│   └── Account recovery
├── Dashboard
│   ├── Verification summary
│   ├── Fleet connectivity/eligibility
│   ├── Expiring documents
│   ├── Subscription/payment summary
│   └── Notification failures
├── Verification
│   ├── Owner queue
│   │   └── Owner review detail
│   ├── Driver queue
│   │   └── Driver/licence review detail
│   ├── Vehicle queue
│   │   └── Vehicle review detail
│   └── Document queue
│       └── Document review/version detail
├── Fleet
│   ├── Live map
│   ├── Vehicle list/detail
│   ├── GPS device list/detail
│   └── Device assignment history
├── Subscriptions
│   ├── Package configuration
│   ├── Payment queue
│   ├── Payment review detail
│   └── Vehicle subscription detail
├── Notifications
│   ├── Delivery queue/status
│   └── Failed/dead-letter detail
├── Reports
│   └── Passenger misuse/incorrect-information reports
├── Access Management
│   ├── Admin users
│   ├── Roles/permissions
│   └── Sessions/security actions
└── Audit
    ├── Audit search
    └── Audit event detail
```

Admin navigation is permission-filtered. For example, Finance Officers see payment data but not identity-document files; Operations Officers see GPS operations but not payment approval controls.

## 4. Consumer Mobile Sitemap

### Shared Account Area

```text
Account
├── OTP registration/login
├── Terms/privacy/consent
├── Role/workspace switcher
├── Profile summary
├── Notifications
├── Active sessions
├── Language
├── Help/report issue
└── Account deletion request
```

### Passenger Workspace

```text
Passenger
├── Nearby
│   ├── Map
│   ├── List
│   └── Vehicle-type filter
├── Vehicle detail
│   ├── Public-safe vehicle information
│   ├── Current driver information
│   ├── Reveal contact
│   ├── Direct call
│   └── Report information/misuse
└── Contact quota status
```

### Owner Workspace

```text
Owner
├── Owner profile
│   ├── Registration/edit
│   ├── Documents
│   └── Verification status/corrections
├── My vehicles
│   ├── Vehicle list (one owner, many vehicles)
│   ├── Add vehicle
│   └── Vehicle detail
│       ├── Overview/eligibility reasons
│       ├── Documents
│       ├── Current driver
│       │   ├── Assign verified driver
│       │   ├── Assign myself as driver
│       │   └── Remove/replace driver
│       ├── GPS location/status
│       ├── Available/Reserved control
│       └── Subscription/payment
└── Notifications
```

### Driver Workspace

```text
Driver
├── Driver profile
│   ├── Registration/edit
│   ├── Licence/documents
│   └── Verification status/corrections
├── Current assignment
│   ├── Assigned vehicle detail
│   ├── Vehicle location/GPS status
│   └── Available/Reserved control
└── Notifications
```

A driver has no multi-vehicle selector in MVP because only one active assignment is permitted.

## 5. Flow A — Registration and Role Setup

```text
Enter mobile number
        |
Accept required policies
        |
Request and verify OTP
        |
Existing account? -- yes --> Home / last allowed workspace
        |
        no
        v
Create account -> Choose initial use
                 ├── Passenger -> Passenger home
                 ├── Owner -> Owner profile Draft
                 └── Driver -> Driver profile Draft
```

Rules:

- Generic OTP responses do not reveal whether an account exists.
- Every new account can use the Passenger workspace after required consent.
- Selecting Owner or Driver creates the corresponding role profile, not an approved role.
- The same account may later add the other profile.

## 6. Flow B — Owner Verification

```text
Create owner Draft
        |
Enter identity/contact data + upload documents
        |
Validate completeness
        |
Submit -> Submitted -> Under Review
                           |
          +----------------+----------------+
          |                |                |
      Approved     Correction Required    Rejected
          |                |                |
 Owner workspace    Edit requested fields  View reason/new submission
```

- Submitted/under-review verified fields are locked.
- Correction and rejection require an admin reason.
- Sensitive-file access by reviewers is audited.

## 7. Flow C — Driver Verification

```text
Create driver Draft
        |
Identity + licence category/expiry + files
        |
Submit -> Review -> Approved / Correction Required / Rejected
                         |
                         v
         Eligible for matching vehicle category
```

- Approval is separate from owner verification, even for the same person.
- Expired, suspended, or wrong-category licences prevent assignment.

## 8. Flow D — Vehicle Onboarding

```text
Approved owner -> Add vehicle Draft
                       |
       Vehicle data/images/documents
                       |
             Select verified driver
              or eligible self-driver
                       |
                    Submit
                       |
                 Admin review
                       |
        Approved / Correction / Rejected
                       |
          GPS device mapping/activation
                       |
       Subscription payment and approval
                       |
      Set Available when all guards pass
```

- One owner repeats this flow for each vehicle.
- Registration number uniqueness is checked server-side.
- Vehicle approval alone does not guarantee public visibility.

## 9. Flow E — Driver Assignment, Self-Assignment, and Removal

### Assign another driver

```text
Owner opens owned vehicle
        |
Search/select eligible verified driver
        |
Backend checks current ownership, licence, active assignment limit
        |
Confirm assignment
        |
Create Active assignment + notify driver + recalculate eligibility
```

### Owner assigns self

```text
Owner selects "Assign myself"
        |
Approved driver profile exists? -- no --> Complete driver verification
        |
        yes
        v
Licence valid for vehicle? -- no --> Block with reason
        |
        yes
        v
No other active assignment? -- no --> End/change existing assignment first
        |
        yes
        v
Activate self-assignment + audit + recalculate eligibility
```

### Remove or replace driver

```text
Owner requests remove/replace
        |
Confirm impact: old driver loses access; vehicle may become hidden
        |
Atomic assignment change
        ├── End old assignment
        ├── Optionally activate eligible replacement
        ├── Revoke old driver's location/control subscription
        ├── Create in-app + SMS notification
        └── Recalculate vehicle eligibility
```

- Notification failure never restores an ended assignment.
- A driver cannot be active on multiple vehicles at the same time.
- Removing without replacement makes the vehicle ineligible.

## 10. Flow F — GPS Setup and Activation

```text
Operations creates virtual GPS device
        |
Assign device to approved vehicle
        |
Issue/activate device credential
        |
Simulator sends normalized message
        |
Authenticate -> validate -> deduplicate/order
        |
Store history + update latest location
        |
Connectivity Online + eligibility recalculation
```

Error paths:

- Unknown/inactive credential: reject and security-log.
- Invalid coordinate: reject and diagnostic-log.
- Older/duplicate message: never overwrite newer latest location.
- No accepted message for 60 seconds: `Stale`; after 120 seconds: `Offline`.

## 11. Flow G — Owner and Driver Location Access

### Owner

```text
Owner opens My Vehicles -> choose currently owned vehicle
        |
Backend verifies effective ownership
        |
Return latest location/connectivity and authorized history
```

### Driver

```text
Driver opens Current Assignment
        |
Backend verifies active assignment
        |
Return only assigned vehicle location/connectivity
```

- Owners cannot access another owner's vehicle by modifying an identifier.
- Drivers cannot see old/unassigned vehicle locations or pre-assignment history.
- Ownership/assignment ending invalidates real-time access immediately.

## 12. Flow H — Availability and Eligibility

```text
Owner/current driver requests Available
        |
Server validates permission and minimum guards
        |
Availability saved
        |
Eligibility engine evaluates all dimensions
        ├── Eligible -> vehicle can enter passenger search
        └── Ineligible -> authorized view shows reason codes
```

Availability is human intent. It never overrides GPS, verification, document, subscription, or suspension conditions.

## 13. Flow I — Passenger Discovery and Contact Reveal

```text
Verified passenger grants location/search input
        |
Map/list query with radius + vehicle type
        |
Server spatial query returns eligible vehicles only
        |
Passenger opens public-safe vehicle detail
        |
Tap Reveal Contact
        |
Consent + account + eligibility + quota + abuse checks
        ├── Denied -> safe reason/reset time; audit denial
        └── Allowed -> atomically count unique driver; audit; return number
                               |
                               v
                         Direct phone call
```

- Search/list/detail never includes the phone number.
- A passenger may reveal 10 unique drivers per Bangladesh calendar day.
- Repeated reveal of the same driver that day does not consume another unit.
- Passenger never receives GPS history.

## 14. Flow J — Subscription Payment and Renewal

```text
Owner opens vehicle subscription
        |
Submit method/reference/proof
        |
Pending Verification
        |
Finance review
        ├── Reject with reason -> notify owner
        └── Approve -> activate/extend coverage -> notify -> recalculate eligibility

Active -> Grace Period (7 days) -> Expired -> hidden from public search
```

- Each payment and subscription belongs to one vehicle.
- A rejected renewal does not cancel an already-active paid period.
- Notification failure does not roll back payment decision.

## 15. Flow K — Document Correction and Renewal

```text
Expiry reminder or Correction Required
        |
Owner/driver uploads new document version
        |
Submitted -> Admin review
        ├── Correction/Reject -> reason + notification
        └── Approve -> make version current -> recalculate eligibility
```

- The old approved version stays current until replacement approval or its own expiry.
- If it expires while replacement is pending, public eligibility fails.
- Previous versions and decisions remain in history.

## 16. Flow L — Incorrect Information or Misuse Report

```text
Passenger opens vehicle detail -> Report
        |
Choose category + description + optional evidence
        |
Submit -> acknowledgement
        |
Operations review -> Open / In Review / Resolved / Rejected
```

This is a simple support/report workflow, not the deferred emergency/accident case system.

## 17. Flow M — Account Deletion

```text
User requests deletion
        |
OTP/recent-auth identity confirmation
        |
Show impact and confirm
        |
Review legal/operational retention obligations
        ├── Exception -> explain delay/restriction
        └── Approved -> revoke sessions -> delete/anonymize/restrict
                                           |
                                           v
                                   Complete within 30 days
```

Owned vehicles cannot silently become ownerless. The deletion workflow must resolve active ownership and operational obligations before completion.

## 18. Empty, Loading, and Error States

Every major screen defines:

- First-use/empty state with the next allowed action
- Loading and refresh state
- Offline/network-error state
- Permission-denied state
- Record changed/conflict state
- Suspended/expired/ineligible state with safe reason
- Retry behavior that does not duplicate submissions or payments

## 19. MVP UX Acceptance Checks

- One account can switch between approved Owner and Driver workspaces.
- An owner can navigate and manage multiple owned vehicles without cross-owner leakage.
- A driver UI exposes only one current assignment.
- Self-assignment routes an unverified owner through driver verification.
- Removing/replacing a driver clearly warns about access and eligibility impact.
- Passenger contact reveal is a separate explicit, audited action.
- Verification correction reasons lead directly to editable fields.
- Every ineligible vehicle reason has a user-safe Bangla and English message.
- Destructive or access-removing actions require confirmation.
- Core journeys work on supported mobile screen sizes and with Bangla text expansion.

