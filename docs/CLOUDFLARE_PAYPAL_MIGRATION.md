# Cloudflare Pages / PayPal migration checkpoint

This branch adds a restricted, non-charging PayPal OAuth probe. It is not a checkout integration; a successful probe does not establish that orders, merchant ownership, bank withdrawals, or paid entitlements work. No existing production payment flow is switched by this change.

## Cloudflare Pages build
- Git repository: this repository; select the review branch for a preview deployment first.
- Build command: `npm run build`; output directory: `dist`; root directory: repository root.
- Use the existing Node version requirements in package.json. Verify full build and smoke-test before switching traffic. Pages Functions in `functions/` are deployed by Pages, not bundled into the Vite client.
- Set these as **runtime bindings** in Variables and Secrets. Never use VITE_* for a secret or put it in source control.
  - PAYPAL_MODE: sandbox for testing, live for production.
  - PAYPAL_CLIENT_ID: the matching PayPal REST app's client ID.
  - PAYPAL_CLIENT_SECRET: encrypted secret.
  - PAYPAL_EXPECTED_APP_ID: exact app_id returned by the intended PayPal REST application's OAuth token response; required for live.
  - PAYPAL_READINESS_TOKEN: unique random secret of at least 32 characters; restrict it to the operator.
- Send an authenticated POST to /api/paypal/readiness with the probe secret in the Authorization: Bearer header. Never put this secret in a URL. A 200 with authenticationVerified/expectedAppVerified true means OAuth succeeded against the pinned PayPal application only; checkoutVerified and merchantVerified remain false.

## Remaining gates before activation
1. Review and remove legacy Base44/Stripe/Vercel bindings only after all uses have been replaced; retain current production until tested.
2. Replace local or permissive user identity with verifiable server identity; browser localStorage is not a security boundary.
3. Implement server-defined products/prices, PayPal Orders or Subscriptions as appropriate, verified ownership and payment state, idempotency, signed webhooks, and durable fulfilled-entitlement records. Never grant access on a redirect alone.
4. Run sandbox checkout and failure tests, then a production OAuth-only check; separately confirm merchant and applicable real-payment capability before any checkout is enabled.
5. Update public Se Fire Links to verified new URLs, retaining links that have not yet been migrated until replacement builds are validated.
