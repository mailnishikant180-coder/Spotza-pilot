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

function resolveServerSupabaseStore() {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (!url || !serviceKey) {
    return null;
  }

  const supabaseAdmin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return createSupabaseAdminIamStore(supabaseAdmin);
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
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const store = resolveServerSupabaseStore();
    const envCfg = getServerIamEnv();
    res.json({
      ok: true,
      serverIamReady: Boolean(store),
      bootstrapConfigured: Boolean(envCfg.principalAdminEmail),
    });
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
