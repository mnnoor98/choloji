-- Development-only demo fleet around central Dhaka.
-- Re-running this script refreshes each vehicle's latest location.
WITH demo(vehicle_id, device_id, registration, vehicle_type, longitude, latitude, speed_kph, heading) AS (
    VALUES
        ('22222222-2222-2222-2222-222222222222'::uuid, 'sim-device-002', 'DHAKA-METRO-GA-12-3456', 'car', 90.4108, 23.8118, 18.0, 145.0),
        ('33333333-3333-3333-3333-333333333333'::uuid, 'sim-device-003', 'DHAKA-METRO-CHA-23-4567', 'microbus', 90.4162, 23.8086, 24.0, 275.0),
        ('44444444-4444-4444-4444-444444444444'::uuid, 'sim-device-004', 'DHAKA-METRO-PA-34-5678', 'pickup', 90.4065, 23.8074, 12.0, 60.0),
        ('55555555-5555-5555-5555-555555555555'::uuid, 'sim-device-005', 'DHAKA-METRO-GHA-45-6789', 'car', 90.4190, 23.8140, 31.0, 210.0)
)
INSERT INTO fleet.vehicles (
    id, registration_display, vehicle_type, vehicle_approved, owner_approved,
    driver_approved, critical_documents_valid, available,
    subscription_eligible, public_visibility_suspended)
SELECT vehicle_id, registration, vehicle_type, true, true, true, true, true, true, false
FROM demo
ON CONFLICT (id) DO UPDATE SET
    registration_display = EXCLUDED.registration_display,
    vehicle_type = EXCLUDED.vehicle_type,
    vehicle_approved = true,
    owner_approved = true,
    driver_approved = true,
    critical_documents_valid = true,
    available = true,
    subscription_eligible = true,
    public_visibility_suspended = false;

WITH demo(vehicle_id, device_id) AS (
    VALUES
        ('22222222-2222-2222-2222-222222222222'::uuid, 'sim-device-002'),
        ('33333333-3333-3333-3333-333333333333'::uuid, 'sim-device-003'),
        ('44444444-4444-4444-4444-444444444444'::uuid, 'sim-device-004'),
        ('55555555-5555-5555-5555-555555555555'::uuid, 'sim-device-005')
)
INSERT INTO fleet.gps_devices (device_id, vehicle_id, active, last_communication_at_utc)
SELECT device_id, vehicle_id, true, now()
FROM demo
ON CONFLICT (device_id) DO UPDATE SET active = true, last_communication_at_utc = now();

WITH demo(vehicle_id, device_id, longitude, latitude, speed_kph, heading) AS (
    VALUES
        ('22222222-2222-2222-2222-222222222222'::uuid, 'sim-device-002', 90.4108, 23.8118, 18.0, 145.0),
        ('33333333-3333-3333-3333-333333333333'::uuid, 'sim-device-003', 90.4162, 23.8086, 24.0, 275.0),
        ('44444444-4444-4444-4444-444444444444'::uuid, 'sim-device-004', 90.4065, 23.8074, 12.0, 60.0),
        ('55555555-5555-5555-5555-555555555555'::uuid, 'sim-device-005', 90.4190, 23.8140, 31.0, 210.0)
)
INSERT INTO fleet.vehicle_latest_locations (
    vehicle_id, device_id, message_id, position, speed_kph, heading_degrees,
    ignition_on, device_timestamp_utc, received_timestamp_utc, sequence_number)
SELECT vehicle_id, device_id, gen_random_uuid(),
       ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography,
       speed_kph, heading, true, now(), now(), 1
FROM demo
ON CONFLICT (vehicle_id) DO UPDATE SET
    device_id = EXCLUDED.device_id,
    message_id = EXCLUDED.message_id,
    position = EXCLUDED.position,
    speed_kph = EXCLUDED.speed_kph,
    heading_degrees = EXCLUDED.heading_degrees,
    ignition_on = true,
    device_timestamp_utc = now(),
    received_timestamp_utc = now(),
    sequence_number = fleet.vehicle_latest_locations.sequence_number + 1;
