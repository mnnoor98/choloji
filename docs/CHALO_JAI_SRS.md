# চল যাই - Software Requirements Specification (SRS)

**সংস্করণ:** 1.0  
**অবস্থা:** Draft for business approval  
**প্রস্তুতের তারিখ:** 14 August 2026

## 1. Project Overview

“চল যাই” একটি GPS-ভিত্তিক vehicle ও driver contact directory। যাত্রী map-এ কাছাকাছি available গাড়ি খুঁজে গাড়ি ও driver-এর তথ্য দেখবে এবং সরাসরি driver-কে ফোন করবে। অ্যাপ ride booking, ভাড়া নির্ধারণ বা trip payment পরিচালনা করবে না।

## 2. Confirmed Business Decisions

1. Systemটি driver contact directory; ride-booking platform নয়।
2. ভাড়া passenger ও driver নিজেদের মধ্যে নির্ধারণ করবে।
3. Passenger সরাসরি driver-এর mobile number দেখতে পারবে।
4. গাড়ির location dedicated GPS device থেকে আসবে।
5. Monthly subscription প্রতিটি vehicle অনুযায়ী হবে।
6. Vehicle, owner ও driver-এর documents admin manually verify করবে।
7. শুধু approved, active এবং subscription-valid গাড়ি public map-এ দেখা যাবে।

## 3. Project Objectives

- নিবন্ধিত গাড়ির live অবস্থান পর্যবেক্ষণ করা।
- যাত্রীকে কাছাকাছি available গাড়ি ও driver খুঁজে পেতে সাহায্য করা।
- Owner, driver, vehicle এবং BRTA documents একটি নিয়ন্ত্রিত system-এ রাখা।
- Document expiry ও subscription due date সম্পর্কে notification দেওয়া।
- দুর্ঘটনা বা জরুরি ঘটনা company-কে জানানোর ব্যবস্থা রাখা।
- সব গুরুত্বপূর্ণ administrative action-এর audit trail রাখা।

## 4. User Roles

### 4.1 Super Admin

- Admin account ও permissions পরিচালনা করবে।
- System configuration, subscription package এবং master data পরিচালনা করবে।
- সব reports ও audit logs দেখতে পারবে।

### 4.2 Verification/Admin Officer

- Owner, driver, vehicle এবং documents যাচাই করবে।
- Application approve, reject অথবা correction request করবে।
- GPS device ও vehicle mapping যাচাই করবে।
- Emergency case এবং payment record পরিচালনা করবে।

### 4.3 Vehicle Owner

- নিজের profile ও vehicle register করবে।
- প্রয়োজনীয় documents ও images upload করবে।
- Driver assign বা change করার আবেদন করবে।
- Vehicle availability এবং subscription status দেখবে।
- Ownership transfer request করতে পারবে।

### 4.4 Driver

- নিজের profile ও documents submit করবে।
- Assigned vehicle দেখতে পারবে।
- Vehicle status Available বা Reserved করতে পারবে।
- Emergency report করতে পারবে।

### 4.5 Passenger

- Mobile OTP দিয়ে account তৈরি ও login করবে।
- Map/list-এ available vehicle খুঁজবে।
- Vehicle ও driver details দেখবে।
- Driver-এর mobile number দেখে সরাসরি call করবে।
- ভুল তথ্য বা অপব্যবহার report করতে পারবে।

## 5. Functional Requirements

### FR-01: Authentication and Account

- Mobile number ও OTP দিয়ে registration/login করতে হবে।
- JWT access token এবং refresh token ব্যবহার করতে হবে।
- Role-based authorization থাকতে হবে।
- Suspended বা blocked account login করতে পারবে না।
- Terms, privacy policy এবং direct-contact consent গ্রহণের record রাখতে হবে।

### FR-02: Owner Registration

Owner-কে নিচের তথ্য দিতে হবে:

- পূর্ণ নাম
- Profile photograph
- NID number ও NID images
- Mobile number
- স্থায়ী ঠিকানা
- বর্তমান ঠিকানা
- Emergency contact

Admin verification শেষ না হওয়া পর্যন্ত profile `Pending` থাকবে।

### FR-03: Driver Registration

Driver-কে নিচের তথ্য দিতে হবে:

- পূর্ণ নাম ও photograph
- NID number ও images
- Driving licence number, category এবং expiry date
- Mobile number
- স্থায়ী ও বর্তমান ঠিকানা
- Emergency contact

Admin approval ছাড়া driver কোনো public vehicle-এর active driver হতে পারবে না।

### FR-04: Vehicle Registration

প্রতিটি vehicle-এর জন্য রাখতে হবে:

- Registration number
- Vehicle type/category
- Manufacturer, model, color ও manufacturing year
- Engine ও chassis number
- Seat capacity ও engine capacity
- সামনের ও পেছনের ছবি
- Current owner
- Current driver
- Registration এবং service status

একই registration number দিয়ে একাধিক active vehicle তৈরি করা যাবে না।

### FR-05: Vehicle Documents

প্রয়োজনীয় documents:

1. BRTA registration certificate
2. Tax token
3. Route permit, যেখানে প্রযোজ্য
4. Fitness certificate
5. Vehicle front ও rear images
6. Owner NID ও photograph
7. Driver NID, licence ও photograph

প্রতিটি document-এর document number, issue date, expiry date, uploaded file এবং verification status রাখতে হবে।

### FR-06: Manual Verification Workflow

Status flow:

`Draft -> Submitted -> Under Review -> Approved`

বিকল্প ফলাফল:

- `Correction Required`
- `Rejected`
- `Suspended`
- `Expired`

Admin approve/reject করার সময় note দিতে পারবে। Rejection অথবা correction request-এর reason বাধ্যতামূলক। প্রতিটি decision-এর user, date এবং time audit log-এ রাখতে হবে।

### FR-07: Ownership and Driver Change

- Owner ownership transfer request করতে পারবে।
- পুরোনো owner-এর NOC এবং নতুন owner-এর documents প্রয়োজন হবে।
- Admin approval-এর আগে ownership পরিবর্তন কার্যকর হবে না।
- Driver change request-এর নতুন driver অবশ্যই verified হতে হবে।
- পুরোনো ownership/driver assignment history মুছে ফেলা যাবে না।

### FR-08: Dedicated GPS Device

প্রতিটি GPS device-এর জন্য রাখতে হবে:

- Unique device ID/IMEI
- SIM number
- Vendor ও model
- Protocol/API type
- Assigned vehicle
- Installation ও activation date
- Active/inactive status
- Last communication time

প্রতিটি GPS message-এ সম্ভব হলে latitude, longitude, speed, direction, ignition status, device timestamp এবং server received timestamp গ্রহণ করতে হবে। Invalid coordinate reject ও log করতে হবে।

### FR-09: Live Location and History

- সর্বশেষ valid location PostgreSQL/PostGIS-এ রাখতে হবে।
- Admin map real time বা near-real-time update হবে।
- অনুমোদিত vehicle-এর প্রয়োজনীয় location passenger map-এ দেখানো হবে।
- Historical location data configurable retention period পর্যন্ত রাখা হবে।
- নির্ধারিত সময় GPS data না এলে vehicle `Offline` হবে।

### FR-10: Vehicle Availability

- `Available`: সবুজ marker এবং passenger contact দেখতে পারবে।
- `Reserved`: লাল marker; defaultভাবে contact search result-এ দেখানো হবে না।
- `Offline`: ধূসর marker; passenger public map-এ দেখানো হবে না।
- `Suspended/Expired`: public map-এ দেখানো যাবে না।
- Driver/owner Available ও Reserved পরিবর্তন করতে পারবে। Offline status system নির্ধারণ করবে।

### FR-11: Passenger Vehicle Directory

- Passenger map এবং list view ব্যবহার করতে পারবে।
- Current location বা নির্বাচিত এলাকার কাছাকাছি vehicle খুঁজতে পারবে।
- Vehicle type দিয়ে filter করতে পারবে।
- শুধু approved, available, GPS-online এবং subscription-valid vehicle দেখাবে।
- Result distance অনুযায়ী সাজানো যাবে।

### FR-12: Driver Contact Display

- শুধু verified ও logged-in passenger mobile number দেখতে পারবে।
- Vehicle details-এ driver name, photo, vehicle details এবং direct-call button থাকবে।
- প্রতিটি contact view-এর passenger, vehicle, driver, time এবং IP/device metadata audit করতে হবে।
- Admin configurable daily contact-view limit রাখতে হবে।
- Passenger driver বা vehicle report করতে পারবে।

### FR-13: Vehicle-based Subscription

- প্রতিটি vehicle-এর পৃথক subscription থাকবে।
- Subscription-এ package, fee, billing period, due date, activation, expiry এবং status থাকবে।
- Payment record-এ method, amount, transaction reference, date এবং verification status থাকবে।
- Admin manual payment verify করতে পারবে।
- Expired subscription-এর vehicle public directory থেকে hide হবে।
- Due date-এর আগে এবং পরে owner-কে notification দিতে হবে।

### FR-14: Document Expiry Notification

- Expiry date-এর কমপক্ষে 15 দিন আগে owner-কে notification দিতে হবে।
- Notification SMS, push এবং in-app channel সমর্থন করবে।
- Expired critical document থাকলে vehicle public directory থেকে hide বা suspend করা যাবে।
- Admin expiry report দেখতে পারবে।

### FR-15: Emergency/Accident Report

- প্রতিটি approved vehicle-এর unique QR code থাকবে।
- Owner/driver QR অথবা app ব্যবহার করে emergency report করতে পারবে।
- Report-এ location, time, description, contact number এবং attachments রাখা যাবে।
- Admin case assign, note যোগ এবং status update করতে পারবে।
- Status: `Reported`, `Acknowledged`, `Assigned`, `In Progress`, `Resolved`, `Closed`।
- Financial assistance কোনো automatic entitlement নয়; approved policy অনুযায়ী admin decision প্রয়োজন হবে।

### FR-16: Notifications

System নিচের event-এ notification তৈরি করবে:

- Registration submitted/approved/rejected
- Correction requested
- Document expiry
- Subscription due/expired
- Payment verified/rejected
- GPS offline
- Emergency case update

### FR-17: Administration and Reports

Admin dashboard-এ থাকতে হবে:

- Pending verification count
- Approved, suspended ও expired vehicles
- Online/available/reserved/offline vehicle count
- Expiring documents
- Subscription due ও overdue
- Payments summary
- Open emergency cases
- Vehicle, owner, driver ও GPS search
- CSV/Excel export

### FR-18: Audit Log

Login, verification, status change, payment verification, ownership change, driver assignment, contact view এবং sensitive-data access log করতে হবে। Audit log সাধারণ admin edit/delete করতে পারবে না।

## 6. Required Screens

### Admin Portal

1. Login
2. Dashboard
3. Owner applications
4. Driver applications
5. Vehicle applications
6. Document review
7. Live fleet map
8. GPS device management
9. Subscription packages
10. Payments verification
11. Ownership/driver changes
12. Emergency cases
13. Notifications
14. Reports
15. Audit logs
16. User and role management

### Owner/Driver Application

1. OTP login/registration
2. Profile ও verification status
3. Vehicle registration
4. Document upload
5. Vehicle list/details
6. Driver assignment/change
7. GPS status
8. Available/Reserved control
9. Subscription/payment history
10. Document expiry alerts
11. Ownership transfer
12. Emergency report
13. Notifications

### Passenger Application

1. OTP login/registration
2. Permission ও consent
3. Live map
4. Vehicle list ও filters
5. Vehicle/driver details
6. Direct-call action
7. Report vehicle/driver
8. Notifications
9. Profile ও account deletion request

## 7. Core Business Rules

1. Approved নয় এমন vehicle public map-এ যাবে না।
2. Valid subscription ছাড়া vehicle public directory-তে যাবে না।
3. Critical document expired হলে vehicle hide/suspend করা যাবে।
4. GPS offline vehicle passenger map-এ দেখানো হবে না।
5. Available status ছাড়া vehicle contact directory result-এ দেখানো হবে না।
6. Verified driver ছাড়া vehicle Available করা যাবে না।
7. একটি GPS device একই সময়ে একটির বেশি vehicle-এ active থাকবে না।
8. একটি vehicle-এর একই সময়ে একজন current owner এবং একজন current driver থাকবে।
9. ভাড়া, trip contract ও cash transaction app-এর দায়িত্ব নয়।
10. Passenger-এর contact access audit করতে হবে।

## 8. Out of Scope for MVP

- Ride booking ও automated driver dispatch
- Fare calculation বা negotiation
- Trip start/end এবং route billing
- Passenger-to-driver digital fare payment
- Rating/review system
- Loan processing ও automatic financial assistance
- BRTA automatic verification integration
- Hotel, fuel station ও service-center marketplace
- Driver job marketplace

এগুলো পরবর্তী phase-এ আলাদা approval ও requirement অনুযায়ী যোগ করা যাবে।

## 9. Non-functional Requirements

### Security

- সব network traffic HTTPS হতে হবে।
- Password থাকলে strong salted hash ব্যবহার করতে হবে।
- NID, licence ও sensitive documents private object storage-এ রাখতে হবে।
- Signed/temporary URL ছাড়া private file public করা যাবে না।
- Role-based access, rate limiting এবং OTP abuse protection থাকতে হবে।
- Sensitive administrative action audit করতে হবে।
- নিয়মিত backup ও restore test করতে হবে।

### Performance

- সাধারণ API response-এর লক্ষ্য 95% request-এর জন্য 500 ms-এর মধ্যে, external service বাদে।
- Passenger map query PostGIS spatial index ব্যবহার করবে।
- Live location update full-page reload ছাড়াই হবে।
- GPS history table date-based partitioning সমর্থন করবে।

### Availability and Recovery

- Production service availability target: 99.5% বা তার বেশি।
- PostgreSQL automated daily backup এবং point-in-time recovery রাখা উচিত।
- GPS message processing retry ও dead-letter mechanism সমর্থন করবে।

### Localization and Usability

- Bangla ও English text সমর্থন করতে হবে।
- Mobile-first responsive interface প্রয়োজন।
- Date/time Bangladesh timezone-এ দেখাতে হবে এবং server-এ UTC সংরক্ষণ করতে হবে।

### Privacy

- Passenger-কে phone-number visibility policy মেনে consent দিতে হবে।
- Account deletion ও data correction request workflow থাকতে হবে।
- Operational প্রয়োজন অনুযায়ী data retention policy নির্ধারণ করতে হবে।

## 10. MVP Acceptance Criteria

MVP complete ধরা হবে যখন:

1. Owner, driver ও passenger OTP দিয়ে account ব্যবহার করতে পারে।
2. Owner vehicle ও সব বাধ্যতামূলক document submit করতে পারে।
3. Admin application approve, reject বা correction request করতে পারে।
4. GPS device-এর valid data সংশ্লিষ্ট vehicle-এর live location update করে।
5. Driver/owner Available ও Reserved status নিয়ন্ত্রণ করতে পারে।
6. Passenger শুধু eligible Available vehicle map/list-এ দেখতে পারে।
7. Passenger vehicle details থেকে driver-এর number দেখে call করতে পারে।
8. Contact access audit log-এ সংরক্ষিত হয়।
9. প্রতিটি vehicle-এর subscription এবং payment status পরিচালনা করা যায়।
10. Expired subscription বা critical document vehicle-কে public view থেকে সরায়।
11. Document expiry-এর কমপক্ষে 15 দিন আগে notification তৈরি হয়।
12. QR/app থেকে emergency case তৈরি ও admin দ্বারা process করা যায়।
13. Admin dashboard, essential reports এবং audit log ব্যবহারযোগ্য হয়।

## 11. Open Decisions Requiring Business Approval

Development-এর আগে নিচের মানগুলো final করতে হবে:

1. Vehicle প্রতি monthly subscription amount ও package কয়টি হবে।
2. Subscription grace period থাকবে কি না এবং কত দিন।
3. কোন GPS hardware/vendor ও protocol/API ব্যবহার হবে।
4. GPS update interval এবং কত মিনিট data না এলে Offline হবে।
5. GPS history কত দিন/মাস সংরক্ষণ করা হবে।
6. কোন documents critical এবং expiry হলে তাৎক্ষণিক suspension হবে।
7. Passenger daily কতটি driver contact দেখতে পারবে।
8. Payment প্রথমে manual হবে, নাকি bKash/Nagad gateway integration থাকবে।
9. Accident financial assistance-এর policy, eligibility এবং approval authority।
10. SMS এবং push notification provider নির্বাচন।

## 12. Recommended Technical Boundary

- **Backend:** ASP.NET Core Web API modular monolith
- **Database:** PostgreSQL with PostGIS
- **Web Admin:** Angular
- **Owner/Driver and Passenger:** Ionic Angular/Capacitor
- **Real-time update:** SignalR
- **Cache:** Redis
- **Documents:** S3-compatible private object storage
- **Deployment:** Docker, reverse proxy এবং managed PostgreSQL

এই SRS business approval পাওয়ার পর Step 2 হিসেবে UI sitemap, user flow এবং wireframe specification তৈরি করা হবে।
