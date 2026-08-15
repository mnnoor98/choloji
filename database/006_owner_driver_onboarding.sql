CREATE SCHEMA IF NOT EXISTS onboarding;

CREATE TABLE IF NOT EXISTS onboarding.applications (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES identity.users(id),
    applicant_type varchar(30) NOT NULL,
    status varchar(30) NOT NULL,
    full_name varchar(120) NOT NULL,
    nid_ciphertext text NOT NULL,
    present_address text NOT NULL,
    permanent_address text NOT NULL,
    driving_licence_ciphertext text NOT NULL,
    licence_category varchar(40) NOT NULL,
    licence_expires_on date NOT NULL,
    emergency_contact varchar(20) NOT NULL,
    vehicle_registration varchar(80) NOT NULL,
    vehicle_type varchar(50) NOT NULL,
    manufacturer varchar(80) NOT NULL,
    model varchar(80) NOT NULL,
    color varchar(40) NOT NULL,
    manufacturing_year integer NOT NULL,
    engine_number_ciphertext text NOT NULL,
    chassis_number_ciphertext text NOT NULL,
    requested_self_as_driver boolean NOT NULL,
    created_at_utc timestamptz NOT NULL,
    submitted_at_utc timestamptz NOT NULL,
    decision_reason text NULL
);
CREATE INDEX IF NOT EXISTS ix_onboarding_applications_user_status
    ON onboarding.applications (user_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS ux_onboarding_active_user
    ON onboarding.applications (user_id)
    WHERE status IN ('Submitted', 'UnderReview', 'CorrectionRequired');
CREATE UNIQUE INDEX IF NOT EXISTS ux_onboarding_active_registration
    ON onboarding.applications (upper(vehicle_registration))
    WHERE status IN ('Submitted', 'UnderReview', 'Approved');

CREATE TABLE IF NOT EXISTS onboarding.documents (
    id uuid PRIMARY KEY,
    application_id uuid NOT NULL REFERENCES onboarding.applications(id) ON DELETE CASCADE,
    document_type varchar(50) NOT NULL,
    document_number_ciphertext text NOT NULL,
    issue_date date NOT NULL,
    expiry_date date NOT NULL,
    status varchar(30) NOT NULL,
    UNIQUE (application_id, document_type)
);
