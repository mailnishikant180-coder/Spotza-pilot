import type {
  DbUserRole,
  UserRoleInsert,
  UserRoleRow,
} from '@/src/types/database';
import {
  createValidationError,
  failResult,
  mapSupabaseError,
  okResult,
  resolveConfiguredClient,
  type ServiceResult,
} from '../supabase/serviceUtils';

const PUBLICLY_ASSIGNABLE_ROLES: readonly Exclude<DbUserRole, 'admin'>[] = [
  'driver',
  'individual_owner',
  'business_partner',
];

export async function getRolesByUserId(
  userId: string
): Promise<ServiceResult<readonly UserRoleRow[]>> {
  if (!userId.trim()) {
    return createValidationError('User ID is required to fetch roles.');
  }

  const resolved = resolveConfiguredClient<readonly UserRoleRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('user_roles')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    return mapSupabaseError(error, 'Failed to load user roles.');
  }

  return okResult(data ?? []);
}

/**
 * Assigns a non-administrative role to a user profile.
 * Administrative roles cannot be requested or granted from client code.
 */
export async function assignUserRole(
  payload: UserRoleInsert
): Promise<ServiceResult<UserRoleRow>> {
  if (!payload.user_id.trim()) {
    return createValidationError('User ID is required.');
  }
  if (!PUBLICLY_ASSIGNABLE_ROLES.includes(payload.role)) {
    return failResult(
      'PERMISSION_DENIED',
      'Only driver, individual_owner, and business_partner roles can be self-assigned.',
      'supabase'
    );
  }

  const resolved = resolveConfiguredClient<UserRoleRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('user_roles')
    .insert({
      user_id: payload.user_id,
      role: payload.role,
    })
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to assign user role.');
  }

  return okResult(data);
}

export async function removeUserRole(
  userId: string,
  role: Exclude<DbUserRole, 'admin'>
): Promise<ServiceResult<null>> {
  if (!userId.trim()) {
    return createValidationError('User ID is required.');
  }

  const resolved = resolveConfiguredClient<null>();
  if (!resolved.ready) return resolved.failure;

  const { error } = await resolved.client
    .from('user_roles')
    .delete()
    .eq('user_id', userId)
    .eq('role', role);

  if (error) {
    return mapSupabaseError(error, 'Failed to remove user role.');
  }

  return okResult(null);
}
