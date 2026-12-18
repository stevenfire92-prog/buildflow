// Cloudflare Pages Function. This probe performs OAuth only; it never creates or captures an order.
const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const value = (env, key) => typeof env[key] === 'string' ? env[key].trim() : '';
async function equalSecret(a, b) {
  if (!a || !b || a.length > 512 || b.length > 512) return false;
  const encode = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', encode.encode(a)), crypto.subtle.digest('SHA-256', encode.encode(b))]);
  const aa = new Uint8Array(x), bb = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
  return diff === 0;
}
export async function checkPayPal({ request, env }, fetcher = fetch) {
  if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
  const probeKey = value(env, 'PAYPAL_READINESS_TOKEN');
  if (probeKey.length < 32 || !(await equalSecret(request.headers.get('Authorization'), 'Bearer ' + probeKey))) {
    return reply(404, { error: 'not_found' });
  }
  const mode = value(env, 'PAYPAL_MODE');
  const id = value(env, 'PAYPAL_CLIENT_ID');
  const secret = value(env, 'PAYPAL_CLIENT_SECRET');
  const app = value(env, 'PAYPAL_EXPECTED_APP_ID');
  const result = { provider: 'paypal', mode: ['live', 'sandbox'].includes(mode) ? mode : 'unconfigured',
    authenticationVerified: false, expectedAppVerified: false, checkoutVerified: false, merchantVerified: false };
  if (!['live', 'sandbox'].includes(mode) || !id || !secret || (mode === 'live' && !app)) {
    return reply(503, { ...result, error: 'paypal_not_configured' });
  }
  const endpoint = mode === 'live' ? 'https://api-m.paypal.com/v1/oauth2/token' : 'https://api-m.sandbox.paypal.com/v1/oauth2/token';
  try {
    const response = await fetcher(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Authorization': 'Basic ' + btoa(id + ':' + secret), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials'
    });
    if (!response.ok) return reply(503, { ...result, error: 'paypal_authentication_failed' });
    const token = await response.json();
    if (typeof token.access_token !== 'string' || !token.access_token || typeof token.expires_in !== 'number' || token.expires_in <= 0) {
      return reply(503, { ...result, error: 'paypal_invalid_response' });
    }
    if (app && token.app_id !== app) return reply(503, { ...result, authenticationVerified: true, error: 'paypal_app_mismatch' });
    return reply(200, { ...result, authenticationVerified: true, expectedAppVerified: Boolean(app), status: 'oauth_authenticated_only' });
  } catch {
    return reply(503, { ...result, error: 'paypal_connection_failed' });
  }
}
export const onRequest = (context) => checkPayPal(context);
