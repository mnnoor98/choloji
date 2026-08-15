CREATE EXTENSION IF NOT EXISTS postgis;
CREATE SCHEMA IF NOT EXISTS fleet;

CREATE TABLE IF NOT EXISTS fleet.vehicles (
    id uuid PRIMARY KEY,
    registration_display varchar(80) NOT NULL UNIQUE,
    vehicle_type varchar(50) NOT NULL,
    vehicle_approved boolean NOT NULL DEFAULT false,
    owner_approved boolean NOT NULL DEFAULT false,
    driver_approved boolean NOT NULL DEFAULT false,
    critical_documents_valid boolean NOT NULL DEFAULT false,
    available boolean NOT NULL DEFAULT false,
    subscription_eligible boolean NOT NULL DEFAULT false,
    public_visibility_suspended boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS fleet.gps_devices (
    device_id varchar(100) PRIMARY KEY,
    vehicle_id uuid NOT NULL UNIQUE REFERENCES fleet.vehicles(id),
    active boolean NOT NULL DEFAULT false,
    last_communication_at_utc timestamptz NULL
);

CREATE TABLE IF NOT EXISTS fleet.gps_location_history (
    id uuid PRIMARY KEY,
    message_id uuid NOT NULL UNIQUE,
    vehicle_id uuid NOT NULL REFERENCES fleet.vehicles(id),
    device_id varchar(100) NOT NULL REFERENCES fleet.gps_devices(device_id),
    position geography(Point, 4326) NOT NULL,
    speed_kph double precision NULL CHECK (speed_kph >= 0),
    heading_degrees double precision NULL CHECK (heading_degrees >= 0 AND heading_degrees < 360),
    ignition_on boolean NULL,
    device_timestamp_utc timestamptz NOT NULL,
    received_timestamp_utc timestamptz NOT NULL,
    sequence_number bigint NULL
);

CREATE TABLE IF NOT EXISTS fleet.vehicle_latest_locations (
    vehicle_id uuid PRIMARY KEY REFERENCES fleet.vehicles(id),
    device_id varchar(100) NOT NULL REFERENCES fleet.gps_devices(device_id),
    message_id uuid NOT NULL,
    position geography(Point, 4326) NOT NULL,
    speed_kph double precision NULL,
    heading_degrees double precision NULL,
    ignition_on boolean NULL,
    device_timestamp_utc timestamptz NOT NULL,
    received_timestamp_utc timestamptz NOT NULL,
    sequence_number bigint NULL
);

CREATE INDEX IF NOT EXISTS ix_gps_history_vehicle_received ON fleet.gps_location_history(vehicle_id, received_timestamp_utc DESC);
CREATE INDEX IF NOT EXISTS ix_gps_history_position ON fleet.gps_location_history USING gist(position);
CREATE INDEX IF NOT EXISTS ix_latest_position ON fleet.vehicle_latest_locations USING gist(position);
CREATE INDEX IF NOT EXISTS ix_latest_received ON fleet.vehicle_latest_locations(received_timestamp_utc DESC);

