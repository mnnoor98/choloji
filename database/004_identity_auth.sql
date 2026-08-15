CREATE SCHEMA IF NOT EXISTS identity;

CREATE TABLE IF NOT EXISTS identity.users (
    id uuid PRIMARY KEY,
    mobile_e164 varchar(20) NOT NULL UNIQUE,
    status varchar(30) NOT NULL,
    role varchar(30) NOT NULL,
    mobile_verified_at_utc timestamptz NOT NULL,
    created_at_utc timestamptz NOT NULL,
    updated_at_utc timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS identity.otp_challenges (
    id uuid PRIMARY KEY,
    mobile_e164 varchar(20) NOT NULL,
    purpose varchar(40) NOT NULL,
    otp_hash varchar(128) NOT NULL,
    attempt_count integer NOT NULL DEFAULT 0,
    created_at_utc timestamptz NOT NULL,
    expires_at_utc timestamptz NOT NULL,
    consumed_at_utc timestamptz NULL,
    invalidated_at_utc timestamptz NULL
);
CREATE INDEX IF NOT EXISTS ix_otp_challenges_mobile_purpose_created
    ON identity.otp_challenges (mobile_e164, purpose, created_at_utc DESC);

CREATE TABLE IF NOT EXISTS identity.auth_sessions (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES identity.users(id),
    token_family_id uuid NOT NULL,
    refresh_token_hash varchar(128) NOT NULL UNIQUE,
    issued_at_utc timestamptz NOT NULL,
    expires_at_utc timestamptz NOT NULL,
    rotated_at_utc timestamptz NULL,
    revoked_at_utc timestamptz NULL,
    replaced_by_session_id uuid NULL
);
CREATE INDEX IF NOT EXISTS ix_auth_sessions_user_family
    ON identity.auth_sessions (user_id, token_family_id);
