// Config-driven authentication gate. LDAP and SAML are not implemented.

import { loadOrgConfig } from './orgConfig.ts';
import type { AuthSession } from './types.ts';
import { writeAudit } from './auditLog.ts';

let _session: AuthSession | null = null;

/** Validate credentials and establish session. */
export async function authenticate(credentials?: {
  username?: string;
  password?: string;
  token?: string;
}): Promise<AuthSession | null> {
  const org = loadOrgConfig();
  const provider = org.auth.provider;

  if (provider === 'none') {
    _session = {
      userId: 'local-user',
      email: 'local@zex.dev',
      orgId: org.orgId,
      provider: 'none',
      authenticatedAt: Date.now(),
    };
    return _session;
  }

  if (provider !== 'api-key') return null;

  // API-key auth via env
  const envToken = process.env['ZEX_AUTH_TOKEN'];
  if (credentials?.token && credentials.token === envToken) {
    _session = {
      userId: process.env['ZEX_USER_ID'] ?? 'api-user',
      email: process.env['ZEX_USER_EMAIL'] ?? 'api@org.local',
      orgId: org.orgId,
      provider: 'api-key',
      authenticatedAt: Date.now(),
    };
    writeAudit({ category: 'auth', action: 'login', details: { provider: 'api-key' } });
    return _session;
  }

  return null;
}

/** Gate: returns true if auth satisfied or not required. */
export async function ensureAuthenticated(): Promise<{ ok: boolean; message?: string }> {
  const org = loadOrgConfig();

  if (!org.auth.required || org.auth.provider === 'none') {
    if (!_session) await authenticate();
    return { ok: true };
  }

  if (_session) return { ok: true };

  // Auto-auth via env token
  const token = process.env['ZEX_AUTH_TOKEN'];
  if (token) {
    const session = await authenticate({ token });
    if (session) return { ok: true };
  }

  const hint = org.auth.provider === 'api-key'
    ? 'Set ZEX_AUTH_TOKEN env var.'
    : 'This authentication provider is not implemented.';

  return {
    ok: false,
    message: `Authentication required (${org.auth.provider}). ${hint}`,
  };
}

export function getAuthSession(): AuthSession | null {
  return _session;
}

export function logout(): void {
  if (_session) {
    writeAudit({ category: 'auth', action: 'logout', details: { userId: _session.userId } });
  }
  _session = null;
}

export function formatAuthStatus(): string {
  const org = loadOrgConfig();
  const s = _session;
  if (!s) {
    return `Auth: not logged in (provider: ${org.auth.provider}, required: ${org.auth.required ?? false})`;
  }
  return `Auth: ${s.email} @ ${s.orgId} via ${s.provider}`;
}
