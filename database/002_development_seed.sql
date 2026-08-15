INSERT INTO fleet.vehicles (
    id, registration_display, vehicle_type, vehicle_approved, owner_approved,
    driver_approved, critical_documents_valid, available,
    subscription_eligible, public_visibility_suspended)
VALUES (
    '11111111-1111-1111-1111-111111111111', 'DHAKA-METRO-DEMO-001', 'car',
    true, true, true, true, true, true, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO fleet.gps_devices (device_id, vehicle_id, active)
VALUES ('sim-device-001', '11111111-1111-1111-1111-111111111111', true)
ON CONFLICT (device_id) DO NOTHING;

