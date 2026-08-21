export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',
  VERIFICATION_OWNER_DECIDE: 'verification.owner.decide',
  VERIFICATION_DRIVER_DECIDE: 'verification.driver.decide',
  VERIFICATION_VEHICLE_DECIDE: 'verification.vehicle.decide',
  DOCUMENTS_SENSITIVE_READ: 'documents.sensitive.read',
  PAYMENTS_DECIDE: 'payments.decide',
  GPS_DEVICES_MANAGE: 'gps.devices.manage',
  GPS_FLEET_READ: 'gps.fleet.read',
  CONTACTS_AUDIT_READ: 'contacts.audit.read',
  ACCOUNTS_SUSPEND: 'accounts.suspend',
  AUDIT_READ: 'audit.read',
  USERS_ADMIN_MANAGE: 'users.admin.manage',
  NOTIFICATIONS_MANAGE: 'notifications.manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  super_admin: Object.values(PERMISSIONS) as Permission[],
  verification_officer: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.VERIFICATION_OWNER_DECIDE,
    PERMISSIONS.VERIFICATION_DRIVER_DECIDE,
    PERMISSIONS.VERIFICATION_VEHICLE_DECIDE,
    PERMISSIONS.DOCUMENTS_SENSITIVE_READ,
    PERMISSIONS.GPS_FLEET_READ,
    PERMISSIONS.AUDIT_READ,
  ],
  finance_officer: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.PAYMENTS_DECIDE,
    PERMISSIONS.AUDIT_READ,
  ],
  operations_officer: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.GPS_DEVICES_MANAGE,
    PERMISSIONS.GPS_FLEET_READ,
    PERMISSIONS.CONTACTS_AUDIT_READ,
    PERMISSIONS.ACCOUNTS_SUSPEND,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.NOTIFICATIONS_MANAGE,
  ],
};
