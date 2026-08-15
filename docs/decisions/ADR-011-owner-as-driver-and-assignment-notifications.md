# ADR-011: Owner as Driver and Assignment Notifications

- **Status:** Accepted
- **Decision date:** 14 August 2026
- **Applies to:** MVP

## Decision

The same person/account may hold both `Owner` and `Driver` roles. An owner may assign themselves as the current driver of one of their vehicles only after completing the normal driver verification process and holding a valid, approved driving licence for that vehicle category.

Removing or replacing an assigned driver ends the assignment immediately and creates a notification for the affected driver.

## Owner-as-Driver Rules

1. Owner status does not automatically grant driver privileges.
2. The owner must create a driver profile under the same account/person identity.
3. Required driver identity information, licence number, licence category, expiry date, and files must be submitted.
4. A Verification Officer must approve the driver profile and licence through the normal workflow.
5. The licence must be unexpired, unsuspended, and valid for the assigned vehicle category.
6. The owner-driver remains subject to the MVP limit of one active driver assignment at a time.
7. Self-assignment is audited and cannot bypass vehicle, document, subscription, GPS, availability, or suspension rules.
8. Suspension of the person's driver profile affects driving eligibility without necessarily removing ownership access; suspension scope determines the effect.

## Assignment and Removal Rules

- An owner may assign any eligible verified driver to a currently owned vehicle.
- The owner may assign their own verified driver profile.
- A vehicle has no more than one active current driver.
- Activating a replacement assignment atomically ends the previous assignment.
- Removing a driver without replacement leaves the vehicle with no current driver and makes it publicly ineligible.
- A removed/replaced driver loses current location, history, availability-control, and real-time subscription access immediately.
- Historical assignment records remain immutable through ordinary application actions.

## Notifications

The system creates an in-app notification for the affected driver when:

- The driver is assigned to a vehicle
- The assignment is removed
- The driver is replaced by another driver

SMS is also sent for assignment removal or replacement under the approved notification infrastructure. Notification delivery failure does not delay or roll back the assignment change.

The notification contains only safe information:

- Vehicle registration display value or approved label
- Assignment action
- Effective time
- Link to the authenticated application for details

It must not contain owner identity documents, private notes, or precise GPS location.

## Authorization and Concurrency

- Only the current owner or an explicitly authorized admin may initiate assignment/removal.
- The backend verifies current ownership, driver eligibility, licence category, and assignment constraints.
- Self-assignment is processed using the same server-side checks as assignment of another driver.
- Concurrent assignment requests use transactional/uniqueness controls so only one becomes active.
- Assignment changes revoke affected real-time authorization immediately and trigger vehicle-eligibility recalculation.
- All assignment decisions record actor, owner, vehicle, previous driver, next driver, reason where required, and timestamp.

## Acceptance Checks

- One account can hold approved owner and driver profiles.
- An owner without an approved driver profile cannot self-assign.
- An owner with an expired or wrong-category licence cannot self-assign.
- An eligible owner-driver can assign themselves to a currently owned vehicle.
- A vehicle cannot have two current drivers after concurrent requests.
- Removing/replacing a driver immediately removes that driver's vehicle-location access.
- The removed/replaced driver receives the required notification job.
- Notification failure does not restore the ended assignment.
- Removing the only driver makes the vehicle publicly ineligible.

