import { createHash } from 'node:crypto';

export type AuthEventSeverity = 'info' | 'warning' | 'critical';
export type AuthEventOutcome = 'success' | 'failure' | 'blocked';

export interface AuthEventInput {
  eventType: string;
  severity?: AuthEventSeverity;
  outcome: AuthEventOutcome;
  actorUserId?: string | null;
  actorEmail?: string | null;
  targetUserId?: string | null;
  facilityId?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
  reasonCode?: string | null;
  metadata?: Record<string, unknown>;
}

export interface SanitizedAuthEventRecord {
  event_type: string;
  severity: AuthEventSeverity;
  outcome: AuthEventOutcome;
  actor_user_id: string | null;
  actor_email: string | null;
  target_user_id: string | null;
  facility_id: string | null;
  ip_hash: string | null;
  user_agent_summary: string | null;
  reason_code: string | null;
  metadata: Record<string, unknown>;
}

const SENSITIVE_KEY_PATTERN =
  /(password|passcode|otp|token|secret|recovery|authorization|cookie|private_key|service_role|credential|api_key|apikey|hash|salt)/i;

/**
 * Recursively strips any key that might contain secrets, credentials, OTPs,
 * tokens, or recovery codes before writing auth events or audit records.
 */
export function sanitizeEventMetadata(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > 240 ? `${value.slice(0, 240)}...` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeEventMetadata(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeEventMetadata(v, depth + 1);
      }
    }
    return out;
  }
  return '[UNSUPPORTED]';
}

export function hashIpForPrivacy(ip: string | null | undefined, salt = 'spotza-ip-v1'): string | null {
  if (!ip || ip === 'unknown') return null;
  return createHash('sha256').update(`${salt}|${ip.trim()}`).digest('hex').slice(0, 32);
}

export function buildSanitizedAuthEvent(input: AuthEventInput): SanitizedAuthEventRecord {
  return {
    event_type: input.eventType.trim().slice(0, 80),
    severity: input.severity ?? (input.outcome === 'blocked' ? 'warning' : 'info'),
    outcome: input.outcome,
    actor_user_id: input.actorUserId ?? null,
    actor_email: input.actorEmail ? input.actorEmail.trim().toLowerCase().slice(0, 160) : null,
    target_user_id: input.targetUserId ?? null,
    facility_id: input.facilityId ?? null,
    ip_hash: hashIpForPrivacy(input.clientIp),
    user_agent_summary: input.userAgent ? input.userAgent.trim().slice(0, 120) : null,
    reason_code: input.reasonCode ? input.reasonCode.trim().slice(0, 64) : null,
    metadata: (sanitizeEventMetadata(input.metadata ?? {}) as Record<string, unknown>) ?? {},
  };
}

export interface ChainableAuditRecord {
  id: string;
  sequenceNo: number;
  prevHash: string | null;
  entryHash: string | null;
  canonicalPayload: string;
}

export interface AuditChainVerificationResult {
  ok: boolean;
  checkedCount: number;
  brokenAtId: string | null;
  latestSequenceNo: number | null;
  latestEntryHash: string | null;
  reason: 'PREV_HASH_MISMATCH' | 'ENTRY_HASH_MISMATCH' | null;
}

export function computeAuditChainEntryHash(prevHash: string, canonicalPayload: string): string {
  return createHash('sha256').update(`${prevHash}|${canonicalPayload}`, 'utf8').digest('hex');
}

/**
 * Verifies hash-chain continuity across ordered audit log records.
 */
export function verifyAuditChainRecords(
  records: readonly ChainableAuditRecord[]
): AuditChainVerificationResult {
  const ordered = [...records].sort((a, b) => a.sequenceNo - b.sequenceNo);
  let expectedPrev = 'GENESIS';
  let checkedCount = 0;
  let latestSequenceNo: number | null = null;
  let latestEntryHash: string | null = null;

  for (const row of ordered) {
    if (!row.entryHash) continue;
    checkedCount += 1;

    if (row.prevHash !== expectedPrev) {
      return {
        ok: false,
        checkedCount,
        brokenAtId: row.id,
        latestSequenceNo: row.sequenceNo,
        latestEntryHash: row.entryHash,
        reason: 'PREV_HASH_MISMATCH',
      };
    }

    const expectedHash = computeAuditChainEntryHash(expectedPrev, row.canonicalPayload);
    if (row.entryHash !== expectedHash) {
      return {
        ok: false,
        checkedCount,
        brokenAtId: row.id,
        latestSequenceNo: row.sequenceNo,
        latestEntryHash: row.entryHash,
        reason: 'ENTRY_HASH_MISMATCH',
      };
    }

    expectedPrev = row.entryHash;
    latestSequenceNo = row.sequenceNo;
    latestEntryHash = row.entryHash;
  }

  return {
    ok: true,
    checkedCount,
    brokenAtId: null,
    latestSequenceNo,
    latestEntryHash,
    reason: null,
  };
}

export function buildExternalAnchorPayload(result: AuditChainVerificationResult, nowIso = new Date().toISOString()) {
  const anchorDigest = createHash('sha256')
    .update(`${result.latestSequenceNo ?? 0}|${result.latestEntryHash ?? 'EMPTY'}|${nowIso}`)
    .digest('hex');

  return {
    service: 'spotza-admin-audit-chain',
    anchoredAt: nowIso,
    verified: result.ok,
    checkedCount: result.checkedCount,
    latestSequenceNo: result.latestSequenceNo,
    latestEntryHash: result.latestEntryHash,
    anchorDigest,
    note: 'External WORM/SIEM anchoring is required to defend against privileged database superuser tampering.',
  };
}
