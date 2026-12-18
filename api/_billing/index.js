import StripeClient from 'stripe';
import config from './config.js';
import { createBillingHandlers } from './service.js';

// Fail closed: local tokens are not evidence of a verified server-side identity.
// Until independent identity is implemented, legacy checkout, verification and
// authenticated entitlements must not treat an arbitrary token as an account.
function createClient() {
  return { auth: { me: async () => { throw { status: 503 }; } } };
}
export default createBillingHandlers({ StripeClient, createClient, config, env: process.env });
