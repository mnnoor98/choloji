CREATE SCHEMA IF NOT EXISTS passenger;

CREATE TABLE IF NOT EXISTS identity.driver_profiles (
    id uuid PRIMARY KEY,
    display_name varchar(120) NOT NULL,
    mobile_e164 varchar(20) NOT NULL,
    verified boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS fleet.driver_assignments (
    id uuid PRIMARY KEY,
    vehicle_id uuid NOT NULL REFERENCES fleet.vehicles(id),
    driver_id uuid NOT NULL REFERENCES identity.driver_profiles(id),
    effective_from_utc timestamptz NOT NULL,
    effective_to_utc timestamptz NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_driver_assignments_current_vehicle
    ON fleet.driver_assignments (vehicle_id) WHERE effective_to_utc IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_driver_assignments_current_driver
    ON fleet.driver_assignments (driver_id) WHERE effective_to_utc IS NULL;

CREATE TABLE IF NOT EXISTS passenger.contact_reveal_attempts (
    id uuid PRIMARY KEY,
    passenger_user_id uuid NOT NULL REFERENCES identity.users(id),
    vehicle_id uuid NOT NULL,
    driver_id uuid NOT NULL,
    business_date date NOT NULL,
    idempotency_key varchar(100) NOT NULL,
    allowed boolean NOT NULL,
    reason_code varchar(50) NOT NULL,
    consent_version varchar(30) NOT NULL,
    occurred_at_utc timestamptz NOT NULL,
    ip_address varchar(64) NULL,
    user_agent varchar(300) NULL,
    UNIQUE (passenger_user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS ix_contact_reveal_attempts_daily
    ON passenger.contact_reveal_attempts (passenger_user_id, business_date, allowed);
WITH demo(driver_id, display_name, mobile_e164) AS (
    VALUES
        ('62222222-2222-2222-2222-222222222222'::uuid, 'Rahim Uddin', '+8801711000002'),
        ('63333333-3333-3333-3333-333333333333'::uuid, 'Karim Mia', '+8801711000003'),
        ('64444444-4444-4444-4444-444444444444'::uuid, 'Salma Akter', '+8801711000004'),
        ('65555555-5555-5555-5555-555555555555'::uuid, 'Jamal Hossain', '+8801711000005')
)
INSERT INTO identity.driver_profiles (id, display_name, mobile_e164, verified)
SELECT driver_id, display_name, mobile_e164, true FROM demo
ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    mobile_e164 = EXCLUDED.mobile_e164,
    verified = true;

WITH demo(assignment_id, vehicle_id, driver_id) AS (
    VALUES
        ('72222222-2222-2222-2222-222222222222'::uuid, '22222222-2222-2222-2222-222222222222'::uuid, '62222222-2222-2222-2222-222222222222'::uuid),
        ('73333333-3333-3333-3333-333333333333'::uuid, '33333333-3333-3333-3333-333333333333'::uuid, '63333333-3333-3333-3333-333333333333'::uuid),
        ('74444444-4444-4444-4444-444444444444'::uuid, '44444444-4444-4444-4444-444444444444'::uuid, '64444444-4444-4444-4444-444444444444'::uuid),
        ('75555555-5555-5555-5555-555555555555'::uuid, '55555555-5555-5555-5555-555555555555'::uuid, '65555555-5555-5555-5555-555555555555'::uuid)
)
INSERT INTO fleet.driver_assignments (id, vehicle_id, driver_id, effective_from_utc, effective_to_utc)
SELECT assignment_id, vehicle_id, driver_id, now(), NULL FROM demo
ON CONFLICT (id) DO NOTHING;
