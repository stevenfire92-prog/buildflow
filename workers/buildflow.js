// Workers adapter for the same restricted Pages OAuth readiness function.
import { checkPayPal } from '../functions/api/paypal/readiness.js';
export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/paypal/readiness') return checkPayPal({ request, env });
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      // Do not return the SPA shell or grant access for an unported backend route.
      return Response.json({ error: 'backend_not_migrated', checkoutEnabled: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  }
};
