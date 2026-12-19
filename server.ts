import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  authenticateAdminActor,
  bootstrapPrincipalAdmin,
  getAdminAuditLogs,
  getAdminDirectory,
  provisionAdminAccount,
  updateAdminPermissions,
  updateAdminStatus,
} from './server/adminIamCore.ts';
import {
  extractVerifiedJwtMfaClaims,
  generateAdminRecoveryCodes,
  resolveAdminMfaRequired,
  verifyRecoveryCodeHash,
} from './server/adminMfa.ts';
import {
  buildExternalAnchorPayload,
  buildSanitizedAuthEvent,
} from './server/authEventLogger.ts';
import {
  GATE_OTP_REISSUE_LIMIT,
  issueGateOtpPair,
  issueSignedQrToken,
  verifyGateOtpAgainstRecord,
  verifySignedQrToken,
  type GatePurpose,
  type StoredGateOtpVerifier,
} from './server/gateOtpSecurity.ts';
import {
  generateMachineCredential,
  validateMachineScopes,
  type MachineIdentityType,
} from './server/machineIdentity.ts';
import {
  createApiCorsMiddleware,
  createEndpointRateLimiters,
  createSecurityHeadersMiddleware,
  extractSafeClientIp,
  resolveAllowedOrigins,
  resolveTrustProxyConfig,
  sendSafeServerError,
} from './server/securityMiddleware.ts';
import { createSupabaseAdminIamStore } from './server/supabaseAdminStore.ts';
import {
  sha256Hex,
  verifyWebhookHmacSignature,
  type SupportedWebhookProvider,
} from './src/services/payments/webhookProcessor.ts';
import type { Database } from './src/types/database.ts';

function createServerSupabaseClient() {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (!url || !serviceKey) {
    return null;
  }

  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function resolveServerSupabaseStore() {
  const supabaseAdmin = createServerSupabaseClient();
  if (!supabaseAdmin) return null;
  return createSupabaseAdminIamStore(supabaseAdmin as never);
}

function getServerIamEnv() {
  return {
    principalAdminEmail:
      process.env.SPOTZA_PRINCIPAL_ADMIN_EMAIL?.trim() || null,
    bootstrapSecret: process.env.SPOTZA_BOOTSTRAP_SECRET?.trim() || null,
  };
}

function extractBearerToken(req: Request): string {
  const auth = req.get('authorization') ?? '';
  return auth.startsWith('Bearer ') ? auth.slice('Bearer '.length).trim() : '';
}

function extractRequestContext(req: Request): Record<string, unknown> {
  return {
    method: req.method,
    path: req.path,
    userAgent: req.get('user-agent') ?? 'unknown',
    clientIp: extractSafeClientIp(req),
  };
}

function sendNotConfigured(res: Response) {
  res.status(503).json({
    ok: false,
    error: {
      code: 'SERVER_SUPABASE_NOT_CONFIGURED',
      message:
        'Server-side SUPABASE_SERVICE_ROLE_KEY and Supabase URL must be configured to execute this operation.',
    },
  });
}

async function resolveAuthenticatedActiveUser(
  supabaseAdmin: ReturnType<typeof createServerSupabaseClient>,
  req: Request
) {
  if (!supabaseAdmin) return null;
  const token = extractBearerToken(req);
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return null;

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, email, account_status')
    .eq('id', data.user.id)
    .maybeSingle();

  const status = profile?.account_status ?? 'active';
  if (status === 'suspended' || status === 'deactivated') {
    return { user: data.user, token, suspended: true as const };
  }
  return { user: data.user, token, suspended: false as const };
}

async function persistGateOtpPair(
  supabaseAdmin: NonNullable<ReturnType<typeof createServerSupabaseClient>>,
  booking: { id: string; start_datetime?: string | null; end_datetime?: string | null },
  incrementReissue = false
) {
  const issued = issueGateOtpPair({
    bookingId: booking.id,
    entryWindowEndIso: booking.end_datetime ?? booking.start_datetime ?? null,
    exitWindowEndIso: booking.end_datetime ?? null,
  });

  const { data: existing } = await (supabaseAdmin as never as {
    from: (t: string) => {
      select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: { reissue_count?: number } | null }> } };
    };
  })
    .from('booking_gate_otps')
    .select('reissue_count')
    .eq('booking_id', booking.id)
    .maybeSingle();

  const currentReissues = Number(existing?.reissue_count ?? 0);
  if (incrementReissue && currentReissues >= GATE_OTP_REISSUE_LIMIT) {
    return { ok: false as const, errorCode: 'REISSUE_LIMIT_REACHED' };
  }

  await (supabaseAdmin as never as {
    from: (t: string) => {
      upsert: (v: Record<string, unknown>, opts: { onConflict: string }) => Promise<{ error: { message: string } | null }>;
    };
  })
    .from('booking_gate_otps')
    .upsert(
      {
        booking_id: booking.id,
        entry_otp_hmac: issued.entryOtpHmac,
        exit_otp_hmac: issued.exitOtpHmac,
        entry_salt: issued.entrySalt,
        exit_salt: issued.exitSalt,
        key_version: issued.keyVersion,
        entry_expires_at: issued.entryExpiresAt,
        exit_expires_at: issued.exitExpiresAt,
        entry_used_at: null,
        exit_used_at: null,
        attempt_count: 0,
        locked_until: null,
        reissue_count: incrementReissue ? currentReissues + 1 : currentReissues,
        last_reissued_at: incrementReissue ? new Date().toISOString() : null,
        qr_entry_jti: issued.qrEntryJti,
        qr_exit_jti: issued.qrExitJti,
      },
      { onConflict: 'booking_id' }
    );

  return { ok: true as const, issued };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', resolveTrustProxyConfig());

  app.use(createSecurityHeadersMiddleware());
  app.use('/api', createApiCorsMiddleware(resolveAllowedOrigins()));
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  const limiters = createEndpointRateLimiters();
  const requireAdminMfa = resolveAdminMfaRequired();

  app.get('/api/health', (_req, res) => {
    const store = resolveServerSupabaseStore();
    const envCfg = getServerIamEnv();
    res.json({
      ok: true,
      serverIamReady: Boolean(store),
      bootstrapConfigured: Boolean(envCfg.principalAdminEmail),
      adminMfaEnforced: requireAdminMfa,
      webhookProvidersConfigured: {
        razorpay: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
        stripe: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
        custom_partner: Boolean(process.env.CUSTOM_PARTNER_WEBHOOK_SECRET?.trim()),
      },
    });
  });

  // ---------------------------------------------------------------------------
  // AUTHENTICATION EVENT LOGGING (sanitized, zero secrets)
  // ---------------------------------------------------------------------------
  app.post('/api/auth/events', limiters.authEvents, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      if (!supabaseAdmin) return sendNotConfigured(res);

      const authCtx = await resolveAuthenticatedActiveUser(supabaseAdmin, req);
      if (!authCtx) {
        return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } });
      }

      const eventType = String(req.body?.eventType ?? '').trim();
      const allowedTypes = new Set([
        'login_success',
        'logout',
        'mfa_enrolled',
        'mfa_verified',
        'mfa_removed',
        'password_recovery_requested',
      ]);
      if (!allowedTypes.has(eventType)) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_EVENT_TYPE', message: 'Unsupported event type.' } });
      }

      const sanitized = buildSanitizedAuthEvent({
        eventType,
        outcome: req.body?.outcome === 'failure' ? 'failure' : 'success',
        actorUserId: authCtx.user.id,
        actorEmail: authCtx.user.email ?? null,
        clientIp: extractSafeClientIp(req),
        userAgent: req.get('user-agent') ?? null,
        reasonCode: typeof req.body?.reasonCode === 'string' ? req.body.reasonCode : null,
        metadata: typeof req.body?.metadata === 'object' && req.body.metadata ? req.body.metadata : {},
      });

      await (supabaseAdmin as never as {
        from: (t: string) => { insert: (v: Record<string, unknown>) => Promise<{ error: unknown }> };
      })
        .from('auth_event_logs')
        .insert(sanitized as unknown as Record<string, unknown>);

      return res.json({ ok: true });
    } catch {
      return sendSafeServerError(res);
    }
  });

  // ---------------------------------------------------------------------------
  // PAYMENT WEBHOOKS (signed, idempotent, generous burst limiter)
  // ---------------------------------------------------------------------------
  app.post('/api/webhooks/payment/:provider', limiters.paymentWebhook, async (req, res) => {
    try {
      const providerParam = String(req.params.provider || '').toLowerCase();
      if (
        providerParam !== 'razorpay' &&
        providerParam !== 'stripe' &&
        providerParam !== 'custom_partner'
      ) {
        return res.status(400).json({ ok: false, error: 'Unsupported payment webhook provider.' });
      }
      const provider: SupportedWebhookProvider = providerParam;
      const secret =
        provider === 'stripe'
          ? (process.env.STRIPE_WEBHOOK_SECRET ?? '').trim()
          : provider === 'razorpay'
            ? (process.env.RAZORPAY_WEBHOOK_SECRET ?? '').trim()
            : (process.env.CUSTOM_PARTNER_WEBHOOK_SECRET ?? '').trim();

      if (!secret) {
        return res.status(503).json({
          ok: false,
          error: `Webhook secret for ${provider} is not configured on this server.`,
        });
      }

      const supabaseAdmin = createServerSupabaseClient();
      if (!supabaseAdmin) {
        return sendNotConfigured(res);
      }

      const rawBody =
        (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
      const signatureHeader =
        provider === 'stripe'
          ? req.get('stripe-signature') ?? null
          : provider === 'razorpay'
            ? req.get('x-razorpay-signature') ?? null
            : req.get('x-webhook-signature') ?? null;

      const signatureValid = await verifyWebhookHmacSignature({
        rawBody,
        signatureHeader,
        webhookSecret: secret,
      });

      if (!signatureValid) {
        return res.status(401).json({
          ok: false,
          error: 'INVALID_SIGNATURE',
          message: 'Webhook HMAC signature verification failed.',
        });
      }

      const payload = (req.body ?? {}) as Record<string, unknown>;
      const paymentEntity = (
        (payload.payload as Record<string, unknown> | undefined)?.payment as
          | Record<string, unknown>
          | undefined
      )?.entity as Record<string, unknown> | undefined;
      const stripeObj = (payload.data as Record<string, unknown> | undefined)?.object as
        | Record<string, unknown>
        | undefined;
      const stripeMeta = stripeObj?.metadata as Record<string, unknown> | undefined;

      const eventId = String(payload.id ?? payload.event_id ?? '').trim();
      const eventType = String(payload.event ?? payload.type ?? 'payment.event');
      const orderId = String(
        payload.order_id ?? stripeMeta?.order_id ?? paymentEntity?.order_id ?? ''
      ).trim();
      const providerPaymentId =
        String(payload.payment_id ?? stripeObj?.id ?? paymentEntity?.id ?? '').trim() || null;

      if (!eventId || !orderId) {
        return res.status(400).json({
          ok: false,
          error: 'Webhook payload missing required eventId or orderId.',
        });
      }

      const rawAmount = Number(
        payload.amount ?? stripeObj?.amount ?? paymentEntity?.amount ?? 0
      );
      const amount = provider === 'custom_partner' ? rawAmount : rawAmount / 100;
      const currency = String(
        payload.currency ?? stripeObj?.currency ?? paymentEntity?.currency ?? 'INR'
      ).toUpperCase();
      const lowerType = eventType.toLowerCase();
      const targetPaymentStatus =
        lowerType.includes('captured') || lowerType.includes('succeeded')
          ? 'captured'
          : lowerType.includes('failed')
            ? 'failed'
            : lowerType.includes('expired')
              ? 'expired'
              : 'processing';

      const payloadSha256 = await sha256Hex(rawBody);
      const { data, error } = await supabaseAdmin.rpc('process_payment_webhook_event', {
        p_provider: provider,
        p_event_id: eventId,
        p_event_type: eventType,
        p_order_id: orderId,
        p_provider_payment_id: providerPaymentId,
        p_target_payment_status: targetPaymentStatus,
        p_amount: amount,
        p_currency: currency,
        p_signature_verified: true,
        p_payload_sha256: payloadSha256,
        p_raw_payload: payload,
      });

      if (error) {
        return sendSafeServerError(res, 500, 'WEBHOOK_PROCESSING_FAILED');
      }

      const result = (data ?? [])[0];
      if (!result || !result.ok) {
        return res.status(400).json({
          ok: false,
          error: result?.error_message || 'Webhook state transition rejected.',
        });
      }

      if (result.booking_id && targetPaymentStatus === 'captured') {
        const { data: bookingRow } = await supabaseAdmin
          .from('bookings')
          .select('id, start_datetime, end_datetime')
          .eq('id', result.booking_id)
          .maybeSingle();
        if (bookingRow) {
          await persistGateOtpPair(supabaseAdmin, bookingRow, false);
        }
      }

      return res.json({
        ok: true,
        received: true,
        processingStatus: result.processing_status,
        bookingId: result.booking_id ?? null,
      });
    } catch {
      return sendSafeServerError(res, 500, 'WEBHOOK_ERROR');
    }
  });

  // ---------------------------------------------------------------------------
  // SECURE GATE OTP & SIGNED QR WORKFLOW (CSPRNG + Server-Secret HMAC)
  // ---------------------------------------------------------------------------
  const handleIssueOtp = async (req: Request, res: Response, isReissue: boolean) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      if (!supabaseAdmin) return sendNotConfigured(res);

      const authCtx = await resolveAuthenticatedActiveUser(supabaseAdmin, req);
      if (!authCtx) {
        return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
      }
      if (authCtx.suspended) {
        return res.status(403).json({ ok: false, error: { code: 'ACCOUNT_SUSPENDED', message: 'Account is suspended.' } });
      }

      const bookingId = String(req.body?.bookingId ?? '').trim();
      if (!bookingId) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_BOOKING_ID', message: 'bookingId is required.' } });
      }

      const { data: booking } = await supabaseAdmin
        .from('bookings')
        .select('id, driver_user_id, booking_status, start_datetime, end_datetime')
        .eq('id', bookingId)
        .maybeSingle();

      if (!booking) {
        return res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
      }
      // Strictly driver-only: facility staff/operators must NEVER receive plaintext OTPs
      if (booking.driver_user_id !== authCtx.user.id) {
        return res.status(403).json({
          ok: false,
          error: { code: 'FORBIDDEN', message: 'Only the booking driver may retrieve or reissue gate OTPs.' },
        });
      }
      if (booking.booking_status !== 'confirmed' && booking.booking_status !== 'active') {
        return res.status(409).json({
          ok: false,
          error: { code: 'INVALID_BOOKING_STATE', message: 'Gate OTPs are only active for confirmed or active bookings.' },
        });
      }

      const persisted = await persistGateOtpPair(supabaseAdmin, booking, isReissue);
      if (!persisted.ok) {
        return res.status(429).json({
          ok: false,
          error: { code: persisted.errorCode, message: 'Maximum OTP reissue limit reached for this booking.' },
        });
      }

      return res.json({
        ok: true,
        data: {
          bookingId: booking.id,
          entryOtp: booking.booking_status === 'confirmed' ? persisted.issued.entryOtp : null,
          exitOtp: persisted.issued.exitOtp,
          entryExpiresAt: persisted.issued.entryExpiresAt,
          exitExpiresAt: persisted.issued.exitExpiresAt,
          qrEntryToken:
            booking.booking_status === 'confirmed'
              ? issueSignedQrToken({
                  bookingId: booking.id,
                  purpose: 'entry',
                  jti: persisted.issued.qrEntryJti,
                }).token
              : null,
          qrExitToken: issueSignedQrToken({
            bookingId: booking.id,
            purpose: 'exit',
            jti: persisted.issued.qrExitJti,
          }).token,
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'OTP_ISSUE_ERROR');
    }
  };

  app.post('/api/gate/otp/issue', limiters.gateOtp, (req, res) => void handleIssueOtp(req, res, false));
  app.post('/api/gate/otp/reissue', limiters.gateOtp, (req, res) => void handleIssueOtp(req, res, true));

  app.post('/api/gate/otp/verify', limiters.gateOtp, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      if (!supabaseAdmin) return sendNotConfigured(res);

      const authCtx = await resolveAuthenticatedActiveUser(supabaseAdmin, req);
      if (!authCtx) {
        return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Sign in required.' } });
      }
      if (authCtx.suspended) {
        return res.status(403).json({ ok: false, error: { code: 'ACCOUNT_SUSPENDED', message: 'Account is suspended.' } });
      }

      const bookingId = String(req.body?.bookingId ?? '').trim();
      const actionType: GatePurpose | null =
        req.body?.actionType === 'entry'
          ? 'entry'
          : req.body?.actionType === 'exit'
            ? 'exit'
            : null;
      const otp = String(req.body?.otp ?? '').trim();

      if (!bookingId || !actionType) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_REQUEST', message: 'bookingId and actionType (entry|exit) are required.' } });
      }

      const { data: booking } = await supabaseAdmin
        .from('bookings')
        .select('id, driver_user_id, listing_id, booking_status')
        .eq('id', bookingId)
        .maybeSingle();

      if (!booking) {
        return res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
      }

      // Authorize booking driver OR authorized facility owner/staff
      let authorized = booking.driver_user_id === authCtx.user.id;
      if (!authorized) {
        const { data: listing } = await supabaseAdmin
          .from('parking_listings')
          .select('owner_user_id')
          .eq('id', booking.listing_id)
          .maybeSingle();
        if (listing?.owner_user_id === authCtx.user.id) {
          authorized = true;
        }
      }
      if (!authorized) {
        const { data: staff } = await supabaseAdmin
          .from('operator_staff_memberships')
          .select('id, operator_staff_facility_permissions!inner(listing_id, permissions)')
          .eq('staff_user_id', authCtx.user.id)
          .eq('status', 'active')
          .limit(5);
        authorized = Boolean(
          staff?.some((m: Record<string, unknown>) => {
            const perms = (m.operator_staff_facility_permissions ?? []) as Array<{
              listing_id: string;
              permissions: string[];
            }>;
            return perms.some(
              (p) => p.listing_id === booking.listing_id && p.permissions.includes('manage_bookings')
            );
          })
        );
      }

      if (!authorized) {
        return res.status(403).json({ ok: false, error: { code: 'FORBIDDEN', message: 'Not authorized to verify this gate session.' } });
      }

      const { data: otpRow } = await (supabaseAdmin as never as {
        from: (t: string) => {
          select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null }> } };
        };
      })
        .from('booking_gate_otps')
        .select('*')
        .eq('booking_id', bookingId)
        .maybeSingle();

      if (!otpRow) {
        return res.status(404).json({ ok: false, error: { code: 'OTP_NOT_ISSUED', message: 'No active gate OTP found for this booking.' } });
      }

      const record: StoredGateOtpVerifier = {
        bookingId,
        entryOtpHmac: (otpRow.entry_otp_hmac as string | null) ?? null,
        exitOtpHmac: (otpRow.exit_otp_hmac as string | null) ?? null,
        entrySalt: (otpRow.entry_salt as string | null) ?? null,
        exitSalt: (otpRow.exit_salt as string | null) ?? null,
        keyVersion: String(otpRow.key_version ?? 'v1'),
        entryExpiresAt: (otpRow.entry_expires_at as string | null) ?? null,
        exitExpiresAt: (otpRow.exit_expires_at as string | null) ?? null,
        entryUsedAt: (otpRow.entry_used_at as string | null) ?? null,
        exitUsedAt: (otpRow.exit_used_at as string | null) ?? null,
        attemptCount: Number(otpRow.attempt_count ?? 0),
        lockedUntil: (otpRow.locked_until as string | null) ?? null,
        reissueCount: Number(otpRow.reissue_count ?? 0),
        qrEntryJti: (otpRow.qr_entry_jti as string | null) ?? null,
        qrExitJti: (otpRow.qr_exit_jti as string | null) ?? null,
      };

      const verdict = verifyGateOtpAgainstRecord({
        record,
        purpose: actionType,
        candidateOtp: otp,
      });

      if (!verdict.ok) {
        await (supabaseAdmin as never as {
          from: (t: string) => {
            update: (v: Record<string, unknown>) => { eq: (k: string, v: string) => Promise<{ error: unknown }> };
          };
        })
          .from('booking_gate_otps')
          .update({
            attempt_count: verdict.nextAttemptCount,
            locked_until: verdict.lockedUntil,
          })
          .eq('booking_id', bookingId);

        const statusCode =
          verdict.errorCode === 'OTP_LOCKED'
            ? 423
            : verdict.errorCode === 'OTP_ALREADY_USED'
              ? 409
              : 400;
        return res.status(statusCode).json({
          ok: false,
          error: { code: verdict.errorCode, message: verdict.errorMessage },
        });
      }

      const { data: rpcData, error: rpcError } = await (supabaseAdmin as never as {
        rpc: (
          fn: string,
          args: Record<string, unknown>
        ) => Promise<{ data: Array<Record<string, unknown>> | null; error: { message: string } | null }>;
      }).rpc('apply_verified_gate_action', {
        p_booking_id: bookingId,
        p_action_type: actionType,
      });

      if (rpcError) {
        return sendSafeServerError(res, 500, 'GATE_TRANSITION_FAILED');
      }

      const transition = (rpcData ?? [])[0];
      if (!transition || !transition.ok) {
        return res.status(409).json({
          ok: false,
          error: {
            code: String(transition?.error_code ?? 'INVALID_STATE'),
            message: String(transition?.error_message ?? 'Gate transition rejected.'),
          },
        });
      }

      return res.json({
        ok: true,
        data: {
          bookingStatus: transition.booking_status,
          chargeableOvertimeMinutes: Number(transition.chargeable_overtime_minutes ?? 0),
          extraTimeCharge: Number(transition.extra_time_charge ?? 0),
          verifiedAt: transition.verified_at,
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'OTP_VERIFY_ERROR');
    }
  });

  app.post('/api/gate/qr/verify', limiters.gateOtp, async (req, res) => {
    try {
      const token = String(req.body?.token ?? '').trim();
      const actionType: GatePurpose | null =
        req.body?.actionType === 'entry'
          ? 'entry'
          : req.body?.actionType === 'exit'
            ? 'exit'
            : null;
      if (!token || !actionType) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_REQUEST', message: 'token and actionType are required.' } });
      }
      const verified = verifySignedQrToken({ token, expectedPurpose: actionType });
      if (!verified.ok) {
        return res.status(400).json({ ok: false, error: { code: verified.errorCode, message: verified.errorMessage } });
      }
      return res.json({
        ok: true,
        data: {
          bookingId: verified.payload.bookingId,
          purpose: verified.payload.purpose,
          expiresAt: new Date(verified.payload.exp * 1000).toISOString(),
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'QR_VERIFY_ERROR');
    }
  });

  // ---------------------------------------------------------------------------
  // ADMIN IAM, MANDATORY MFA, RECOVERY CODES & AUDIT INTEGRITY
  // ---------------------------------------------------------------------------
  app.get('/api/admin/iam/context', limiters.adminOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      return res.json({
        ok: true,
        data: {
          account: authResult.actor.account,
          assignments: authResult.actor.assignments,
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'INTERNAL_ERROR');
    }
  });

  app.get('/api/admin/iam/mfa/status', limiters.mfaOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: false }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const claims = extractVerifiedJwtMfaClaims(extractBearerToken(req));
      return res.json({
        ok: true,
        data: {
          mfaRequired: requireAdminMfa,
          currentAal: claims.aal ?? 'aal1',
          verifiedForPrivilegedOps: claims.aal === 'aal2',
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'MFA_STATUS_ERROR');
    }
  });

  app.post('/api/admin/iam/mfa/recovery-codes', limiters.mfaOps, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: true }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const batchId = randomUUID();
      const generated = generateAdminRecoveryCodes(8);

      // Invalidate previous unused recovery codes and store only scrypt+SHA-256 hashes
      await (supabaseAdmin as never as {
        from: (t: string) => {
          delete: () => { eq: (k: string, v: string) => Promise<{ error: unknown }> };
          insert: (v: Array<Record<string, unknown>>) => Promise<{ error: { message: string } | null }>;
        };
      })
        .from('admin_mfa_recovery_codes')
        .delete()
        .eq('admin_account_id', authResult.actor.account.id);

      await (supabaseAdmin as never as {
        from: (t: string) => {
          insert: (v: Array<Record<string, unknown>>) => Promise<{ error: { message: string } | null }>;
        };
      })
        .from('admin_mfa_recovery_codes')
        .insert(
          generated.hashedRecords.map((rec) => ({
            admin_account_id: authResult.actor.account.id,
            batch_id: batchId,
            code_hash: rec.codeHash,
            salt: rec.salt,
          }))
        );

      return res.json({
        ok: true,
        data: {
          batchId,
          recoveryCodes: generated.plaintextCodes,
          warning: 'Store these single-use recovery codes securely. They will not be shown again.',
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'MFA_RECOVERY_ISSUE_ERROR');
    }
  });

  app.post('/api/admin/iam/mfa/verify-recovery', limiters.mfaOps, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: false }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const candidateCode = String(req.body?.code ?? '').trim();
      if (!candidateCode) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_CODE', message: 'Recovery code is required.' } });
      }

      const { data: rows } = await (supabaseAdmin as never as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (k: string, v: string) => {
              is: (k2: string, v2: null) => Promise<{
                data: Array<{ id: string; code_hash: string; salt: string }> | null;
              }>;
            };
          };
        };
      })
        .from('admin_mfa_recovery_codes')
        .select('id, code_hash, salt')
        .eq('admin_account_id', authResult.actor.account.id)
        .is('used_at', null);

      const matched = (rows ?? []).find((r) =>
        verifyRecoveryCodeHash(candidateCode, { codeHash: r.code_hash, salt: r.salt })
      );

      if (!matched) {
        return res.status(401).json({
          ok: false,
          error: { code: 'INVALID_RECOVERY_CODE', message: 'Invalid or already used recovery code.' },
        });
      }

      await (supabaseAdmin as never as {
        from: (t: string) => {
          update: (v: Record<string, unknown>) => { eq: (k: string, v: string) => Promise<{ error: unknown }> };
        };
      })
        .from('admin_mfa_recovery_codes')
        .update({ used_at: new Date().toISOString() })
        .eq('id', matched.id);

      return res.json({
        ok: true,
        data: { verified: true, singleUseConsumed: true },
      });
    } catch {
      return sendSafeServerError(res, 500, 'MFA_RECOVERY_VERIFY_ERROR');
    }
  });

  app.post('/api/admin/iam/bootstrap', limiters.adminProvision, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await bootstrapPrincipalAdmin(store, getServerIamEnv(), {
        authorizationHeader: req.get('authorization'),
        bootstrapSecretHeader: req.get('x-spotza-bootstrap-secret'),
        fullName:
          typeof req.body?.fullName === 'string' ? req.body.fullName : undefined,
        requestContext: extractRequestContext(req),
      });
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'BOOTSTRAP_ERROR');
    }
  });

  app.get('/api/admin/iam/directory', limiters.adminOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await getAdminDirectory(store, req.get('authorization'));
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'DIRECTORY_ERROR');
    }
  });

  app.get('/api/admin/iam/audit-logs', limiters.adminOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const actionType =
        typeof req.query.actionType === 'string'
          ? req.query.actionType
          : undefined;
      const limit =
        typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;

      const result = await getAdminAuditLogs(store, req.get('authorization'), {
        actionType,
        limit: Number.isFinite(limit) ? limit : 100,
      });
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'AUDIT_LOG_ERROR');
    }
  });

  app.get('/api/admin/iam/audit-logs/integrity', limiters.adminOps, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const { data, error } = await (supabaseAdmin as never as {
        rpc: (fn: string) => Promise<{ data: Array<Record<string, unknown>> | null; error: { message: string } | null }>;
      }).rpc('verify_admin_audit_chain');

      if (error) {
        return sendSafeServerError(res, 500, 'AUDIT_CHAIN_CHECK_FAILED');
      }

      const row = (data ?? [])[0] ?? {};
      const verification = {
        ok: Boolean(row.ok),
        checkedCount: Number(row.checked_count ?? 0),
        brokenAtId: (row.broken_at_id as string | null) ?? null,
        latestSequenceNo: row.latest_sequence_no !== null && row.latest_sequence_no !== undefined ? Number(row.latest_sequence_no) : null,
        latestEntryHash: (row.latest_entry_hash as string | null) ?? null,
        reason: (row.reason as 'PREV_HASH_MISMATCH' | 'ENTRY_HASH_MISMATCH' | null) ?? null,
      };

      return res.json({
        ok: true,
        data: {
          verification,
          externalAnchor: buildExternalAnchorPayload(verification),
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'AUDIT_INTEGRITY_ERROR');
    }
  });

  app.post('/api/admin/iam/provision', limiters.adminProvision, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authGate = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: requireAdminMfa }
      );
      if (!authGate.ok) {
        return res.status(authGate.response.status).json(authGate.response.body);
      }

      const result = await provisionAdminAccount(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'PROVISION_ERROR');
    }
  });

  app.patch('/api/admin/iam/permissions', limiters.adminOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authGate = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: requireAdminMfa }
      );
      if (!authGate.ok) {
        return res.status(authGate.response.status).json(authGate.response.body);
      }

      const result = await updateAdminPermissions(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'PERMISSIONS_UPDATE_ERROR');
    }
  });

  app.post('/api/admin/iam/status', limiters.adminOps, async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authGate = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: requireAdminMfa }
      );
      if (!authGate.ok) {
        return res.status(authGate.response.status).json(authGate.response.body);
      }

      const result = await updateAdminStatus(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch {
      return sendSafeServerError(res, 500, 'STATUS_UPDATE_ERROR');
    }
  });

  // ---------------------------------------------------------------------------
  // ROLE APPROVAL REVIEW (Owner / Business Partner approval governance)
  // ---------------------------------------------------------------------------
  app.post('/api/admin/roles/review', limiters.adminOps, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const requestId = String(req.body?.requestId ?? '').trim();
      const decision = String(req.body?.decision ?? '').trim();
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : null;
      if (!requestId || !['approve', 'reject', 'revoke'].includes(decision)) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_REQUEST', message: 'Valid requestId and decision (approve|reject|revoke) are required.' } });
      }

      const nextStatus = decision === 'approve' ? 'approved' : decision === 'revoke' ? 'revoked' : 'rejected';
      const { data: reqRow } = await (supabaseAdmin as never as {
        from: (t: string) => {
          update: (v: Record<string, unknown>) => {
            eq: (k: string, v: string) => {
              select: (c: string) => { single: () => Promise<{ data: { user_id: string; requested_role: string } | null; error: unknown }> };
            };
          };
        };
      })
        .from('role_approval_requests')
        .update({
          status: nextStatus,
          reviewed_by_admin_id: authResult.actor.account.id,
          reviewed_at: new Date().toISOString(),
          review_notes: notes,
        })
        .eq('id', requestId)
        .select('user_id, requested_role')
        .single();

      if (!reqRow) {
        return res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: 'Role approval request not found.' } });
      }

      const approvedRole = reqRow.requested_role as 'individual_owner' | 'business_partner';
      if (decision === 'approve') {
        await supabaseAdmin
          .from('user_roles')
          .upsert(
            { user_id: reqRow.user_id, role: approvedRole },
            { onConflict: 'user_id,role' }
          );
      } else if (decision === 'revoke') {
        await supabaseAdmin
          .from('user_roles')
          .delete()
          .eq('user_id', reqRow.user_id)
          .eq('role', approvedRole);
      }

      return res.json({ ok: true, data: { requestId, status: nextStatus } });
    } catch {
      return sendSafeServerError(res, 500, 'ROLE_REVIEW_ERROR');
    }
  });

  // ---------------------------------------------------------------------------
  // MACHINE & PARTNER IDENTITY REGISTRY (Scoped, non-admin, revocable)
  // ---------------------------------------------------------------------------
  app.post('/api/admin/machine-identities', limiters.adminProvision, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: requireAdminMfa }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const identityType = String(req.body?.identityType ?? '').trim() as MachineIdentityType;
      const validTypes: MachineIdentityType[] = ['anpr_camera', 'boom_barrier', 'ev_charger', 'partner_api', 'edge_gateway'];
      if (!validTypes.includes(identityType)) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_IDENTITY_TYPE', message: 'Invalid machine identity type.' } });
      }

      const scopeCheck = validateMachineScopes(Array.isArray(req.body?.allowedScopes) ? req.body.allowedScopes : []);
      if (!scopeCheck.ok) {
        return res.status(400).json({ ok: false, error: { code: 'INVALID_SCOPES', message: scopeCheck.errorMessage } });
      }

      const provisioned = generateMachineCredential(identityType, 1);
      const { error } = await (supabaseAdmin as never as {
        from: (t: string) => { insert: (v: Record<string, unknown>) => Promise<{ error: { message: string } | null }> };
      })
        .from('machine_identities')
        .insert({
          facility_id: typeof req.body?.facilityId === 'string' ? req.body.facilityId : null,
          identity_name: String(req.body?.identityName ?? identityType).trim().slice(0, 120),
          identity_type: identityType,
          client_id: provisioned.clientId,
          credential_hash: provisioned.credentialHash,
          credential_salt: provisioned.credentialSalt,
          allowed_scopes: scopeCheck.normalized,
          status: 'active',
          key_version: provisioned.keyVersion,
          expires_at: typeof req.body?.expiresAt === 'string' ? req.body.expiresAt : null,
          created_by_admin_id: authResult.actor.account.id,
        });

      if (error) {
        return sendSafeServerError(res, 500, 'MACHINE_PROVISION_FAILED');
      }

      return res.status(201).json({
        ok: true,
        data: {
          clientId: provisioned.clientId,
          clientSecret: provisioned.rawSecret,
          allowedScopes: scopeCheck.normalized,
          warning: 'Store this machine secret securely. It will not be displayed again.',
        },
      });
    } catch {
      return sendSafeServerError(res, 500, 'MACHINE_IDENTITY_ERROR');
    }
  });

  app.post('/api/admin/machine-identities/:id/revoke', limiters.adminOps, async (req, res) => {
    try {
      const supabaseAdmin = createServerSupabaseClient();
      const store = supabaseAdmin ? createSupabaseAdminIamStore(supabaseAdmin as never) : null;
      if (!supabaseAdmin || !store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req),
        { requireMfa: requireAdminMfa, requireRecentReauth: requireAdminMfa }
      );
      if (!authResult.ok) {
        return res.status(authResult.response.status).json(authResult.response.body);
      }

      const identityId = String(req.params.id ?? '').trim();
      await (supabaseAdmin as never as {
        from: (t: string) => {
          update: (v: Record<string, unknown>) => { eq: (k: string, v: string) => Promise<{ error: unknown }> };
        };
      })
        .from('machine_identities')
        .update({ status: 'revoked', revoked_at: new Date().toISOString() })
        .eq('id', identityId);

      return res.json({ ok: true, data: { id: identityId, status: 'revoked' } });
    } catch {
      return sendSafeServerError(res, 500, 'MACHINE_REVOKE_ERROR');
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`[SPOTZA] Server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
