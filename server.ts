import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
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

function extractRequestContext(req: Request): Record<string, unknown> {
  return {
    method: req.method,
    path: req.path,
    userAgent: req.get('user-agent') ?? 'unknown',
    forwardedFor: req.get('x-forwarded-for') ?? req.ip ?? 'unknown',
  };
}

function sendNotConfigured(res: Response) {
  res.status(503).json({
    ok: false,
    error: {
      code: 'SERVER_SUPABASE_NOT_CONFIGURED',
      message:
        'Server-side SUPABASE_SERVICE_ROLE_KEY and Supabase URL must be configured to execute Admin IAM operations.',
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    const store = resolveServerSupabaseStore();
    const envCfg = getServerIamEnv();
    res.json({
      ok: true,
      serverIamReady: Boolean(store),
      bootstrapConfigured: Boolean(envCfg.principalAdminEmail),
      webhookProvidersConfigured: {
        razorpay: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
        stripe: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
        custom_partner: Boolean(process.env.CUSTOM_PARTNER_WEBHOOK_SECRET?.trim()),
      },
    });
  });

  app.post('/api/webhooks/payment/:provider', async (req, res) => {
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
        return res.status(500).json({ ok: false, error: error.message });
      }

      const result = (data ?? [])[0];
      if (!result || !result.ok) {
        return res.status(400).json({
          ok: false,
          error: result?.error_message || 'Webhook state transition rejected.',
        });
      }

      if (result.booking_id && targetPaymentStatus === 'captured') {
        await supabaseAdmin.rpc('assign_booking_gate_otps', {
          p_booking_id: result.booking_id,
        });
      }

      return res.json({
        ok: true,
        received: true,
        processingStatus: result.processing_status,
        bookingId: result.booking_id ?? null,
      });
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Webhook processing failed.',
      });
    }
  });

  app.get('/api/admin/iam/context', async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const authResult = await authenticateAdminActor(
        store,
        req.get('authorization'),
        extractRequestContext(req)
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
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message:
            error instanceof Error ? error.message : 'Unexpected server error.',
        },
      });
    }
  });

  app.post('/api/admin/iam/bootstrap', async (req, res) => {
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
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'BOOTSTRAP_ERROR',
          message:
            error instanceof Error ? error.message : 'Bootstrap failed.',
        },
      });
    }
  });

  app.get('/api/admin/iam/directory', async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await getAdminDirectory(store, req.get('authorization'));
      return res.status(result.status).json(result.body);
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'DIRECTORY_ERROR',
          message:
            error instanceof Error ? error.message : 'Failed to load admin directory.',
        },
      });
    }
  });

  app.get('/api/admin/iam/audit-logs', async (req, res) => {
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
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'AUDIT_LOG_ERROR',
          message:
            error instanceof Error ? error.message : 'Failed to load audit logs.',
        },
      });
    }
  });

  app.post('/api/admin/iam/provision', async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await provisionAdminAccount(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'PROVISION_ERROR',
          message:
            error instanceof Error ? error.message : 'Admin provisioning failed.',
        },
      });
    }
  });

  app.patch('/api/admin/iam/permissions', async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await updateAdminPermissions(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'PERMISSIONS_UPDATE_ERROR',
          message:
            error instanceof Error
              ? error.message
              : 'Failed to update admin permissions.',
        },
      });
    }
  });

  app.post('/api/admin/iam/status', async (req, res) => {
    try {
      const store = resolveServerSupabaseStore();
      if (!store) return sendNotConfigured(res);

      const result = await updateAdminStatus(
        store,
        req.get('authorization'),
        req.body ?? {},
        extractRequestContext(req)
      );
      return res.status(result.status).json(result.body);
    } catch (error) {
      return res.status(500).json({
        ok: false,
        error: {
          code: 'STATUS_UPDATE_ERROR',
          message:
            error instanceof Error ? error.message : 'Failed to update admin status.',
        },
      });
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
