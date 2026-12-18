import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPayPal } from '../functions/api/paypal/readiness.js';
const key = 'fixture-key-not-a-real-secret-0123456789';
const env = { PAYPAL_READINESS_TOKEN: key, PAYPAL_MODE: 'live', PAYPAL_CLIENT_ID: 'fixture-client', PAYPAL_CLIENT_SECRET: 'fixture-secret', PAYPAL_EXPECTED_APP_ID: 'APP-FIXTURE' };
const req = (method='POST', bearer=key) => new Request('https://example.invalid/api/paypal/readiness', { method, headers: { Authorization: 'Bearer ' + bearer } });
const never = () => { throw new Error('No upstream call permitted'); };
const ok = (app_id='APP-FIXTURE') => new Response(JSON.stringify({ access_token: 'fixture-token', expires_in: 3600, app_id }));
test('unauthorized request performs no OAuth', async () => assert.equal((await checkPayPal({request:req('POST','bad'),env},never)).status,404));
test('GET does not perform OAuth', async () => assert.equal((await checkPayPal({request:req('GET'),env},never)).status,405));
test('live requires an explicit expected app identifier', async () => assert.equal((await checkPayPal({request:req(),env:{...env,PAYPAL_EXPECTED_APP_ID:''}},never)).status,503));
test('no credentials returns a safe failure', async () => assert.equal((await checkPayPal({request:req(),env:{...env,PAYPAL_CLIENT_SECRET:''}},never)).status,503));
test('successful live OAuth uses only token endpoint and never claims checkout or merchant verification', async () => {
  let calls=0;
  const res=await checkPayPal({request:req(),env}, async (url, options) => {calls++; assert.equal(url,'https://api-m.paypal.com/v1/oauth2/token'); assert.equal(options.method,'POST'); assert.equal(options.body,'grant_type=client_credentials'); return ok();});
  const out=await res.json(); assert.equal(calls,1); assert.equal(res.status,200); assert.equal(out.authenticationVerified,true); assert.equal(out.expectedAppVerified,true); assert.equal(out.checkoutVerified,false); assert.equal(out.merchantVerified,false);
  assert.ok(!JSON.stringify(out).includes('fixture-token')); assert.ok(!JSON.stringify(out).includes('fixture-secret'));
});
test('sandbox selects only sandbox OAuth endpoint', async () => {
  const res=await checkPayPal({request:req(),env:{...env,PAYPAL_MODE:'sandbox'}}, async url => {assert.equal(url,'https://api-m.sandbox.paypal.com/v1/oauth2/token'); return ok();}); assert.equal(res.status,200);
});
test('invalid mode fails closed', async () => assert.equal((await checkPayPal({request:req(),env:{...env,PAYPAL_MODE:'typo'}},never)).status,503));
test('unexpected application fails verification', async () => { const r=await checkPayPal({request:req(),env},async()=>ok('APP-WRONG')); assert.equal(r.status,503); assert.equal((await r.json()).error,'paypal_app_mismatch');});
test('provider errors are sanitized', async () => { const r=await checkPayPal({request:req(),env},async()=>new Response('fixture-secret',{status:401})); assert.equal(r.status,503); assert.ok(!(await r.text()).includes('fixture-secret'));});
test('malformed response fails closed',async()=>assert.equal((await checkPayPal({request:req(),env},async()=>new Response('{}'))).status,503));
