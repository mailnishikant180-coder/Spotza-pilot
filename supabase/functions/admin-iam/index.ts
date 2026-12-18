/**
 * SPOTZA — Supabase Edge Function: Principal Admin IAM & Provisioning
 * Deploy with: `supabase functions deploy admin-iam`
 *
 * Uses Supabase `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and
 * `SPOTZA_PRINCIPAL_ADMIN_EMAIL` / `SPOTZA_BOOTSTRAP_SECRET` strictly server-side.
 */
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const PRINCIPAL_ADMIN_EMAIL = (Deno.env.get('SPOTZA_PRINCIPAL_ADMIN_EMAIL') ?? '').trim().toLowerCase();
const BOOTSTRAP_SECRET = (Deno.env.get('SPOTZA_BOOTSTRAP_SECRET') ?? '').trim();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-spotza-bootstrap-secret',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
};

function jsonResponse(status: number, payload: unknown) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function constantTimeEquals(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(503, {
      ok: false,
      error: {
        code: 'SERVER_SUPABASE_NOT_CONFIGURED',
        message: 'Supabase Edge Function server secrets are missing.',
      },
    });
  }

  const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const url = new URL(req.url);
  const action = url.pathname.split('/').filter(Boolean).pop() ?? '';
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  try {
    if (action === 'bootstrap' && req.method === 'POST') {
      if (!PRINCIPAL_ADMIN_EMAIL) {
        return jsonResponse(503, {
          ok: false,
          error: {
            code: 'BOOTSTRAP_NOT_CONFIGURED',
            message: 'SPOTZA_PRINCIPAL_ADMIN_EMAIL secret is not configured.',
          },
        });
      }

      const providedSecret = (req.headers.get('x-spotza-bootstrap-secret') ?? '').trim();
      const validSecret = Boolean(BOOTSTRAP_SECRET && constantTimeEquals(providedSecret, BOOTSTRAP_SECRET));
      const { data: userRes } = token
        ? await supabaseAdmin.auth.getUser(token)
        : { data: { user: null } };
      const callerUser = userRes?.user ?? null;

      if (!callerUser && !validSecret) {
        return jsonResponse(401, {
          ok: false,
          error: { code: 'UNAUTHORIZED', message: 'Founder session or valid bootstrap secret required.' },
        });
      }

      if (callerUser && (callerUser.email ?? '').trim().toLowerCase() !== PRINCIPAL_ADMIN_EMAIL) {
        await supabaseAdmin.from('admin_audit_logs').insert({
          actor_user_id: callerUser.id,
          actor_email: callerUser.email,
          action_type: 'unauthorized_attempt',
          reason: 'Non-founder attempted Principal Admin Edge bootstrap.',
        });
        return jsonResponse(403, {
          ok: false,
          error: { code: 'FOUNDER_VERIFICATION_FAILED', message: 'Caller does not match configured Founder email.' },
        });
      }

      const { data: existingPrincipal } = await supabaseAdmin
        .from('admin_accounts')
        .select('*')
        .eq('tier', 'principal_admin')
        .maybeSingle();

      if (existingPrincipal) {
        if (callerUser && existingPrincipal.user_id === callerUser.id) {
          return jsonResponse(200, { ok: true, data: { alreadyBootstrapped: true, principalAdmin: existingPrincipal } });
        }
        return jsonResponse(409, {
          ok: false,
          error: { code: 'ALREADY_BOOTSTRAPPED', message: 'Single Principal Admin already exists.' },
        });
      }

      let targetUserId = callerUser?.id ?? '';
      if (!targetUserId) {
        const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: PRINCIPAL_ADMIN_EMAIL,
          email_confirm: true,
          user_metadata: { full_name: 'SPOTZA Principal Admin' },
          app_metadata: {
            spotza_identity_type: 'internal_admin',
            admin_tier: 'principal_admin',
            admin_status: 'active',
            session_version: 1,
          },
        });
        if (createErr || !created.user) {
          return jsonResponse(400, { ok: false, error: { code: 'BOOTSTRAP_FAILED', message: createErr?.message ?? 'Auth creation failed.' } });
        }
        targetUserId = created.user.id;
      } else {
        await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
          app_metadata: {
            spotza_identity_type: 'internal_admin',
            admin_tier: 'principal_admin',
            admin_status: 'active',
            session_version: 1,
          },
        });
      }

      const { data: inserted, error: insertErr } = await supabaseAdmin
        .from('admin_accounts')
        .insert({
          user_id: targetUserId,
          admin_email: PRINCIPAL_ADMIN_EMAIL,
          full_name: 'SPOTZA Principal Admin',
          tier: 'principal_admin',
          status: 'active',
          is_bootstrap_founder: true,
          can_delegate: true,
          max_delegable_tier: 'c_suite_master_admin',
        })
        .select('*')
        .single();

      if (insertErr || !inserted) {
        return jsonResponse(409, {
          ok: false,
          error: { code: 'IDENTITY_BOUNDARY_VIOLATION', message: insertErr?.message ?? 'Bootstrap rejected.' },
        });
      }

      await supabaseAdmin.from('user_roles').upsert({ user_id: targetUserId, role: 'admin' }, { onConflict: 'user_id,role' });
      await supabaseAdmin.from('admin_bootstrap_state').upsert({
        id: 1,
        is_completed: true,
        principal_admin_account_id: inserted.id,
        principal_admin_user_id: targetUserId,
        completed_at: new Date().toISOString(),
        bootstrap_method: validSecret ? 'cli_seed' : 'server_bootstrap',
      });
      await supabaseAdmin.from('admin_audit_logs').insert({
        actor_admin_id: inserted.id,
        actor_user_id: targetUserId,
        actor_email: PRINCIPAL_ADMIN_EMAIL,
        actor_tier: 'principal_admin',
        action_type: 'principal_bootstrap',
        target_admin_id: inserted.id,
        target_user_id: targetUserId,
        target_email: PRINCIPAL_ADMIN_EMAIL,
        reason: 'Edge Function single-use Founder bootstrap completed.',
      });

      return jsonResponse(201, { ok: true, data: { alreadyBootstrapped: false, principalAdmin: inserted } });
    }

    if (!token) {
      return jsonResponse(401, { ok: false, error: { code: 'UNAUTHORIZED', message: 'Bearer access token is required.' } });
    }

    const { data: actorAuth, error: actorAuthErr } = await supabaseAdmin.auth.getUser(token);
    if (actorAuthErr || !actorAuth.user) {
      return jsonResponse(401, { ok: false, error: { code: 'INVALID_SESSION', message: 'Invalid session token.' } });
    }

    const { data: actorAdmin } = await supabaseAdmin
      .from('admin_accounts')
      .select('*')
      .eq('user_id', actorAuth.user.id)
      .maybeSingle();

    if (!actorAdmin || actorAdmin.status !== 'active') {
      return jsonResponse(403, {
        ok: false,
        error: { code: 'ADMIN_ACCESS_DENIED', message: 'Active internal Admin account is required.' },
      });
    }

    const claimVer = Number(actorAuth.user.app_metadata?.session_version ?? actorAdmin.session_version);
    if (Number.isFinite(claimVer) && claimVer < actorAdmin.session_version) {
      return jsonResponse(401, {
        ok: false,
        error: { code: 'STALE_SESSION_REVOKED', message: 'Admin session invalidated; please sign in again.' },
      });
    }

    if (action === 'context' && req.method === 'GET') {
      const { data: assignments } = await supabaseAdmin
        .from('admin_permission_assignments')
        .select('*')
        .eq('admin_account_id', actorAdmin.id)
        .eq('is_active', true);

      return jsonResponse(200, { ok: true, data: { account: actorAdmin, assignments: assignments ?? [] } });
    }

    if (action === 'directory' && req.method === 'GET') {
      if (actorAdmin.tier !== 'principal_admin') {
        return jsonResponse(403, { ok: false, error: { code: 'PRINCIPAL_ADMIN_REQUIRED', message: 'Restricted to Principal Admin.' } });
      }
      const [{ data: accounts }, { data: allAssignments }, { data: bootstrapState }] = await Promise.all([
        supabaseAdmin.from('admin_accounts').select('*').order('created_at', { ascending: true }),
        supabaseAdmin.from('admin_permission_assignments').select('*'),
        supabaseAdmin.from('admin_bootstrap_state').select('*').eq('id', 1).maybeSingle(),
      ]);
      const byAdmin = new Map<string, unknown[]>();
      for (const item of allAssignments ?? []) {
        const list = byAdmin.get(item.admin_account_id) ?? [];
        list.push(item);
        byAdmin.set(item.admin_account_id, list);
      }
      return jsonResponse(200, {
        ok: true,
        data: {
          accounts: (accounts ?? []).map((a) => ({ ...a, assignments: byAdmin.get(a.id) ?? [] })),
          bootstrapState: bootstrapState ?? null,
        },
      });
    }

    if (action === 'audit-logs' && req.method === 'GET') {
      if (actorAdmin.tier !== 'principal_admin') {
        return jsonResponse(403, { ok: false, error: { code: 'PRINCIPAL_ADMIN_REQUIRED', message: 'Restricted to Principal Admin.' } });
      }
      const { data: logs } = await supabaseAdmin
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150);
      return jsonResponse(200, { ok: true, data: { logs: logs ?? [] } });
    }

    if (action === 'provision' && req.method === 'POST') {
      if (actorAdmin.tier !== 'principal_admin' && !actorAdmin.can_delegate) {
        return jsonResponse(403, { ok: false, error: { code: 'DELEGATION_NOT_AUTHORIZED', message: 'Provisioning requires Principal Admin or active delegation authority.' } });
      }

      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const email = String(body.email ?? '').trim().toLowerCase();
      const fullName = String(body.fullName ?? '').trim();
      const tier = String(body.tier ?? '').trim();
      const deliveryMode = body.deliveryMode === 'invite_email' ? 'invite_email' : 'email_otp';
      const assignments = Array.isArray(body.assignments) ? body.assignments : [];
      const canDelegate = actorAdmin.tier === 'principal_admin' && Boolean(body.canDelegate) && tier !== 'operational_staff';

      if (!email || !email.includes('@') || fullName.length < 2) {
        return jsonResponse(400, { ok: false, error: { code: 'INVALID_INPUT', message: 'Valid internal email and full name are required.' } });
      }
      if (!tier || tier === 'principal_admin' || !['c_suite_master_admin', 'head_admin', 'admin', 'operational_staff'].includes(tier)) {
        return jsonResponse(403, { ok: false, error: { code: 'FORBIDDEN_TIER', message: 'Target tier cannot be principal_admin or unsupported.' } });
      }
      if (assignments.some((a: Record<string, unknown>) => a?.module_key === 'iam')) {
        return jsonResponse(403, { ok: false, error: { code: 'IAM_PRINCIPAL_ADMIN_ONLY', message: 'IAM module cannot be assigned to non-Principal Admin tiers.' } });
      }

      const { data: extProfile } = await supabaseAdmin.from('profiles').select('id').ilike('email', email).maybeSingle();
      if (extProfile) {
        return jsonResponse(409, { ok: false, error: { code: 'IDENTITY_BOUNDARY_VIOLATION', message: 'External user email cannot be converted into an internal Admin.' } });
      }

      const authRes = deliveryMode === 'invite_email'
        ? await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
            data: { full_name: fullName },
          })
        : await supabaseAdmin.auth.admin.createUser({
            email,
            email_confirm: true,
            user_metadata: { full_name: fullName },
            app_metadata: { spotza_identity_type: 'internal_admin', admin_tier: tier, admin_status: 'active', session_version: 1 },
          });

      if (authRes.error || !authRes.data.user) {
        return jsonResponse(400, { ok: false, error: { code: 'AUTH_CREATE_FAILED', message: authRes.error?.message ?? 'Failed to provision internal Auth user.' } });
      }

      const targetUserId = authRes.data.user.id;
      await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
        app_metadata: {
          spotza_identity_type: 'internal_admin',
          admin_tier: tier,
          admin_status: deliveryMode === 'invite_email' ? 'invited' : 'active',
          session_version: 1,
        },
      });

      const { data: insertedAdmin, error: insertAdminErr } = await supabaseAdmin
        .from('admin_accounts')
        .insert({
          user_id: targetUserId,
          admin_email: email,
          full_name: fullName,
          tier,
          status: deliveryMode === 'invite_email' ? 'invited' : 'active',
          is_bootstrap_founder: false,
          department: typeof body.department === 'string' ? body.department.trim() || null : null,
          notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
          can_delegate: canDelegate,
          max_delegable_tier: canDelegate && typeof body.maxDelegableTier === 'string' ? body.maxDelegableTier : null,
          invited_by: actorAdmin.id,
          created_by: actorAdmin.id,
          approved_by: actorAdmin.id,
        })
        .select('*')
        .single();

      if (insertAdminErr || !insertedAdmin) {
        return jsonResponse(409, { ok: false, error: { code: 'IDENTITY_BOUNDARY_VIOLATION', message: insertAdminErr?.message ?? 'Insert rejected by DB constraint.' } });
      }

      await supabaseAdmin.from('user_roles').upsert({ user_id: targetUserId, role: 'admin' }, { onConflict: 'user_id,role' });
      if (assignments.length > 0) {
        await supabaseAdmin.from('admin_permission_assignments').insert(
          assignments.map((a: Record<string, unknown>) => ({
            admin_account_id: insertedAdmin.id,
            module_key: a.module_key,
            allowed_actions: a.allowed_actions,
            scope_type: a.scope_type ?? 'all_facilities',
            scope_values: Array.isArray(a.scope_values) ? a.scope_values : [],
            can_delegate: actorAdmin.tier === 'principal_admin' && Boolean(a.can_delegate),
            delegatable_actions: Array.isArray(a.delegatable_actions) ? a.delegatable_actions : [],
            is_active: true,
            granted_by: actorAdmin.id,
          }))
        );
      }

      await supabaseAdmin.from('admin_audit_logs').insert({
        actor_admin_id: actorAdmin.id,
        actor_user_id: actorAuth.user.id,
        actor_email: actorAdmin.admin_email,
        actor_tier: actorAdmin.tier,
        action_type: deliveryMode === 'invite_email' ? 'admin_invited' : 'admin_provisioned',
        target_admin_id: insertedAdmin.id,
        target_user_id: targetUserId,
        target_email: email,
        after_state: { tier, status: insertedAdmin.status, modules: assignments.length },
        reason: typeof body.reason === 'string' ? body.reason : 'Admin provisioned via Edge Function.',
      });

      return jsonResponse(201, { ok: true, data: { admin: { ...insertedAdmin, assignments } } });
    }

    if (action === 'permissions' && req.method === 'PATCH') {
      if (actorAdmin.tier !== 'principal_admin') {
        return jsonResponse(403, { ok: false, error: { code: 'PRINCIPAL_ADMIN_REQUIRED', message: 'Edge permission mutations require Principal Admin.' } });
      }
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const targetAdminId = String(body.targetAdminId ?? '').trim();
      const reason = String(body.reason ?? '').trim();
      const assignments = Array.isArray(body.assignments) ? body.assignments : [];

      if (!targetAdminId || reason.length < 3) {
        return jsonResponse(400, { ok: false, error: { code: 'INVALID_INPUT', message: 'targetAdminId and reason (>=3 chars) are required.' } });
      }
      if (assignments.some((a: Record<string, unknown>) => a?.module_key === 'iam')) {
        return jsonResponse(403, { ok: false, error: { code: 'IAM_PRINCIPAL_ADMIN_ONLY', message: 'IAM module cannot be assigned to non-Principal Admins.' } });
      }

      const { data: targetAdmin } = await supabaseAdmin.from('admin_accounts').select('*').eq('id', targetAdminId).maybeSingle();
      if (!targetAdmin || targetAdmin.tier === 'principal_admin' || targetAdmin.id === actorAdmin.id) {
        return jsonResponse(403, { ok: false, error: { code: 'TARGET_PROTECTED', message: 'Cannot mutate Principal Admin or own permissions.' } });
      }

      const nextTier = typeof body.tier === 'string' && body.tier !== 'principal_admin' ? body.tier : targetAdmin.tier;
      const nextVer = Number(targetAdmin.session_version ?? 1) + 1;
      const { data: updatedAdmin, error: updErr } = await supabaseAdmin
        .from('admin_accounts')
        .update({
          tier: nextTier,
          can_delegate: typeof body.canDelegate === 'boolean' ? body.canDelegate : targetAdmin.can_delegate,
          max_delegable_tier: body.maxDelegableTier ?? targetAdmin.max_delegable_tier,
          session_version: nextVer,
        })
        .eq('id', targetAdminId)
        .select('*')
        .single();

      if (updErr || !updatedAdmin) {
        return jsonResponse(400, { ok: false, error: { code: 'UPDATE_FAILED', message: updErr?.message ?? 'Permission update failed.' } });
      }

      await supabaseAdmin.from('admin_permission_assignments').delete().eq('admin_account_id', targetAdminId);
      if (assignments.length > 0) {
        await supabaseAdmin.from('admin_permission_assignments').insert(
          assignments.map((a: Record<string, unknown>) => ({
            admin_account_id: targetAdminId,
            module_key: a.module_key,
            allowed_actions: a.allowed_actions,
            scope_type: a.scope_type ?? 'all_facilities',
            scope_values: Array.isArray(a.scope_values) ? a.scope_values : [],
            can_delegate: Boolean(a.can_delegate),
            delegatable_actions: Array.isArray(a.delegatable_actions) ? a.delegatable_actions : [],
            is_active: true,
            granted_by: actorAdmin.id,
          }))
        );
      }

      await supabaseAdmin.auth.admin.updateUserById(targetAdmin.user_id, {
        app_metadata: { spotza_identity_type: 'internal_admin', admin_tier: nextTier, admin_status: updatedAdmin.status, session_version: nextVer },
      });

      await supabaseAdmin.from('admin_audit_logs').insert({
        actor_admin_id: actorAdmin.id,
        actor_user_id: actorAuth.user.id,
        actor_email: actorAdmin.admin_email,
        actor_tier: actorAdmin.tier,
        action_type: 'permissions_updated',
        target_admin_id: targetAdminId,
        target_user_id: targetAdmin.user_id,
        target_email: targetAdmin.admin_email,
        before_state: { tier: targetAdmin.tier, session_version: targetAdmin.session_version },
        after_state: { tier: updatedAdmin.tier, session_version: updatedAdmin.session_version },
        reason,
      });

      return jsonResponse(200, { ok: true, data: { admin: { ...updatedAdmin, assignments } } });
    }

    if (action === 'status' && req.method === 'POST') {
      if (actorAdmin.tier !== 'principal_admin') {
        return jsonResponse(403, { ok: false, error: { code: 'PRINCIPAL_ADMIN_REQUIRED', message: 'Status mutations are restricted to Principal Admin.' } });
      }
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const targetAdminId = String(body.targetAdminId ?? '').trim();
      const status = String(body.status ?? '').trim();
      const reason = String(body.reason ?? '').trim();

      if (!targetAdminId || !['active', 'suspended', 'revoked'].includes(status) || reason.length < 3) {
        return jsonResponse(400, { ok: false, error: { code: 'INVALID_INPUT', message: 'Valid targetAdminId, status, and audit reason are required.' } });
      }

      const { data: targetAdmin } = await supabaseAdmin.from('admin_accounts').select('*').eq('id', targetAdminId).maybeSingle();
      if (!targetAdmin || targetAdmin.tier === 'principal_admin' || targetAdmin.id === actorAdmin.id) {
        return jsonResponse(403, { ok: false, error: { code: 'TARGET_PROTECTED', message: 'Principal Admin and own account status cannot be modified.' } });
      }

      const nextVer = Number(targetAdmin.session_version ?? 1) + 1;
      const nowIso = new Date().toISOString();
      const { data: updatedAdmin, error: statusErr } = await supabaseAdmin
        .from('admin_accounts')
        .update({
          status,
          session_version: nextVer,
          ...(status === 'suspended' ? { suspended_by: actorAdmin.id, suspended_at: nowIso, suspension_reason: reason } : {}),
          ...(status === 'revoked' ? { revoked_by: actorAdmin.id, revoked_at: nowIso, revocation_reason: reason } : {}),
        })
        .eq('id', targetAdminId)
        .select('*')
        .single();

      if (statusErr || !updatedAdmin) {
        return jsonResponse(400, { ok: false, error: { code: 'STATUS_UPDATE_FAILED', message: statusErr?.message ?? 'Failed to update status.' } });
      }

      await supabaseAdmin.auth.admin.updateUserById(targetAdmin.user_id, {
        app_metadata: { spotza_identity_type: 'internal_admin', admin_tier: updatedAdmin.tier, admin_status: status, session_version: nextVer },
      });
      if (status === 'suspended' || status === 'revoked') {
        await supabaseAdmin.auth.admin.signOut(targetAdmin.user_id, 'global');
      }

      await supabaseAdmin.from('admin_audit_logs').insert({
        actor_admin_id: actorAdmin.id,
        actor_user_id: actorAuth.user.id,
        actor_email: actorAdmin.admin_email,
        actor_tier: actorAdmin.tier,
        action_type: status === 'revoked' ? 'admin_revoked' : status === 'suspended' ? 'admin_suspended' : 'admin_reactivated',
        target_admin_id: targetAdminId,
        target_user_id: targetAdmin.user_id,
        target_email: targetAdmin.admin_email,
        before_state: { status: targetAdmin.status, session_version: targetAdmin.session_version },
        after_state: { status, session_version: nextVer },
        reason,
      });

      const { data: targetAssignments } = await supabaseAdmin
        .from('admin_permission_assignments')
        .select('*')
        .eq('admin_account_id', targetAdminId);

      return jsonResponse(200, { ok: true, data: { admin: { ...updatedAdmin, assignments: targetAssignments ?? [] } } });
    }

    return jsonResponse(404, {
      ok: false,
      error: { code: 'UNKNOWN_ENDPOINT', message: `Unsupported IAM action: ${action}` },
    });
  } catch (err) {
    return jsonResponse(500, {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected Edge Function error.',
      },
    });
  }
});
