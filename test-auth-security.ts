import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticate, ensureAuthenticated, logout } from './packages/core/src/enterprise/auth.ts';
import { loadOrgConfig } from './packages/core/src/enterprise/orgConfig.ts';

test('unimplemented enterprise providers fail closed', async () => {
  const config = loadOrgConfig();
  const original = config.auth;
  const saved = { token: process.env.ZEX_AUTH_TOKEN, ldap: process.env.ZEX_LDAP_PASSWORD, saml: process.env.ZEX_SAML_ASSERTION };
  try {
    process.env.ZEX_AUTH_TOKEN = 'test-api-token';
    delete process.env.ZEX_LDAP_PASSWORD;
    delete process.env.ZEX_SAML_ASSERTION;
    for (const provider of ['ldap', 'saml'] as const) {
      config.auth = { provider, required: true };
      assert.equal(await authenticate({ username: 'admin', password: 'anything' }), null);
      assert.equal(await authenticate({ token: 'saml-dev-token' }), null);
      assert.equal(await authenticate({ token: 'test-api-token' }), null);
      assert.equal((await ensureAuthenticated()).ok, false);
    }
  } finally {
    logout();
    config.auth = original;
    for (const [key, value] of Object.entries({ ZEX_AUTH_TOKEN: saved.token, ZEX_LDAP_PASSWORD: saved.ldap, ZEX_SAML_ASSERTION: saved.saml })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
