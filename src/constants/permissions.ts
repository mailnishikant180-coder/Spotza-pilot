import type { User } from '@supabase/supabase-js';
import type { UserRole } from '@/src/types/account';

/**
 * Agreed SPOTZA Administrative Hierarchy (highest privilege to lowest).
 * Permissions are resolved strictly from authenticated server-backed roles/claims
 * and never through open registration or client-only route toggles.
 */
export type AdminTier =
  | 'principal_admin'
  | 'c_suite_master_admin'
  | 'head_admin'
  | 'admin'
  | 'operational_staff';

export const ADMIN_TIER_LABELS: Record<AdminTier, string> = {
  principal_admin: 'Principal Admin',
  c_suite_master_admin: 'C-suite Master Admin',
  head_admin: 'Head Admin',
  admin: 'Admin',
  operational_staff: 'Operational Staff',
};

export const ADMIN_TIER_RANK: Record<AdminTier, number> = {
  principal_admin: 5,
  c_suite_master_admin: 4,
  head_admin: 3,
  admin: 2,
  operational_staff: 1,
};

/**
 * Granular permissions governing Admin Command Centre navigation visibility and route access.
 */
export type AdminPermission =
  | 'admin.overview.view'
  | 'admin.users.manage'
  | 'admin.facilities.manage'
  | 'admin.bookings.manage'
  | 'admin.business_models.manage'
  | 'admin.earnings.manage'
  | 'admin.claims.manage'
  | 'admin.features.manage'
  | 'admin.connect.manage'
  | 'admin.analytics.view'
  | 'admin.complaints.manage'
  | 'admin.iam.manage'
  | 'admin.monitoring.view'
  | 'admin.storage.manage';

const OPERATIONAL_STAFF_PERMISSIONS: readonly AdminPermission[] = [
  'admin.overview.view',
  'admin.facilities.manage',
  'admin.bookings.manage',
  'admin.claims.manage',
  'admin.complaints.manage',
];

const STANDARD_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  ...OPERATIONAL_STAFF_PERMISSIONS,
  'admin.users.manage',
  'admin.features.manage',
  'admin.analytics.view',
];

const HEAD_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  ...STANDARD_ADMIN_PERMISSIONS,
  'admin.connect.manage',
  'admin.earnings.manage',
];

const C_SUITE_MASTER_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  ...HEAD_ADMIN_PERMISSIONS,
  'admin.business_models.manage',
  'admin.monitoring.view',
  'admin.storage.manage',
];

const PRINCIPAL_ADMIN_PERMISSIONS: readonly AdminPermission[] = [
  ...C_SUITE_MASTER_ADMIN_PERMISSIONS,
  'admin.iam.manage',
];

export const ADMIN_TIER_PERMISSIONS: Record<
  AdminTier,
  readonly AdminPermission[]
> = {
  operational_staff: OPERATIONAL_STAFF_PERMISSIONS,
  admin: STANDARD_ADMIN_PERMISSIONS,
  head_admin: HEAD_ADMIN_PERMISSIONS,
  c_suite_master_admin: C_SUITE_MASTER_ADMIN_PERMISSIONS,
  principal_admin: PRINCIPAL_ADMIN_PERMISSIONS,
};

export interface AdminAccessContext {
  hasAdminAccess: boolean;
  tier: AdminTier | null;
  tierLabel: string | null;
  permissions: readonly AdminPermission[];
  isPrincipalAdmin: boolean;
}

const VALID_ADMIN_TIERS: readonly AdminTier[] = [
  'principal_admin',
  'c_suite_master_admin',
  'head_admin',
  'admin',
  'operational_staff',
];

function parseServerAdminTier(authUser: User | null): AdminTier {
  const claim = authUser?.app_metadata?.admin_tier;
  if (typeof claim === 'string' && VALID_ADMIN_TIERS.includes(claim as AdminTier)) {
    return claim as AdminTier;
  }
  // Least-privilege default when DB user_roles grants 'admin' without an elevated server claim.
  return 'admin';
}

/**
 * Resolves the administrative hierarchy tier and permissions strictly from
 * verified session roles (`enabledRoles` sourced from PostgreSQL `user_roles`)
 * and server-controlled `app_metadata`. Never reads `user_metadata` or URL params.
 */
export function resolveAdminAccessContext(
  authUser: User | null,
  enabledRoles: readonly UserRole[]
): AdminAccessContext {
  if (!enabledRoles.includes('admin')) {
    return {
      hasAdminAccess: false,
      tier: null,
      tierLabel: null,
      permissions: [],
      isPrincipalAdmin: false,
    };
  }

  const tier = parseServerAdminTier(authUser);
  return {
    hasAdminAccess: true,
    tier,
    tierLabel: ADMIN_TIER_LABELS[tier],
    permissions: ADMIN_TIER_PERMISSIONS[tier],
    isPrincipalAdmin: tier === 'principal_admin',
  };
}

export function hasAdminPermission(
  context: AdminAccessContext,
  requiredPermission?: AdminPermission
): boolean {
  if (!context.hasAdminAccess) return false;
  if (!requiredPermission) return true;
  return context.permissions.includes(requiredPermission);
}
