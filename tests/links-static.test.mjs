import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const root = new URL('../',import.meta.url);
const get = p => readFile(new URL(p,root),'utf8');
const production='https://product-sefirelinks.my-account-cf3.workers.dev';
test('build contains static directory and landing pages',async()=>assert.deepEqual((await readdir(new URL('dist/',root))).sort(),['destinations','index.html','robots.txt','sitemap.xml']));
test('static directory self origin is correct, no runtime provider scripts',async()=>{const h=await get('dist/index.html');const urls=[...h.matchAll(/<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(m=>new URL(m[1]).href);const unique=new Set(urls);assert.equal(urls.length,unique.size,'Directory cards must have unique URLs');const cf=[...unique].filter(s=>{const hostname=new URL(s).hostname;return hostname.endsWith('.workers.dev')||hostname.endsWith('.pages.dev');}).length;for(const [pattern,n] of [[/\b(\d+) unique destinations\b/gi,unique.size],[/\b(\d+) Cloudflare destinations\b/gi,cf],[/\b(\d+) (?:direct )?external links\b/gi,unique.size-cf]]){const counts=[...h.matchAll(pattern)];assert.ok(counts.length>=2,'Missing count labels');assert.ok(counts.every(m=>Number(m[1])===n),'Count must match unique directory URLs');}assert.ok(h.includes('href="'+production+'"'));assert.ok(h.includes('content="'+production+'"'));assert.ok(!h.includes('se-fire-links.vercel.app'));assert.ok(!/<script\b|base44|stripe/i.test(h));});
test('SEO self URLs point to production',async()=>{for(const p of ['dist/robots.txt','dist/sitemap.xml']){const f=await get(p);assert.ok(f.includes(production));assert.ok(!f.includes('se-fire-links.vercel.app'));}});
test('no npm dependencies or provider configuration required for build',async()=>{const p=JSON.parse(await get('package.json'));assert.deepEqual(Object.keys(p.dependencies??{}),[]);assert.deepEqual(Object.keys(p.devDependencies??{}),[]);const l=JSON.parse(await get('package-lock.json'));assert.deepEqual(Object.keys(l.packages),['']);const w=JSON.parse(await get('wrangler.jsonc'));assert.equal(w.name,'product-sefirelinks');assert.equal(w.assets.directory,'./dist');assert.deepEqual(w.previews,{});});

test('23 unique landing pages preserve the official outbound links',async()=>{
 const ds=JSON.parse(await get('destinations.json')),h=await get('dist/index.html'),sitemap=await get('dist/sitemap.xml');
 assert.equal(ds.length,23);assert.equal(new Set(ds.map(d=>d.path)).size,23);assert.equal(new Set(ds.map(d=>d.original_url)).size,23);
 assert.equal(ds.filter(d=>d.category==='music').length,10);assert.equal(ds.filter(d=>d.category==='books').length,13);
 for(const d of ds){const page=await get('dist'+d.path+'index.html');assert.ok(h.includes('href="'+production+d.path+'"'));assert.ok(!h.includes('href="'+d.original_url+'"'));assert.ok(page.includes('href="'+d.original_url+'"'));assert.ok(page.includes('href="'+production+d.path+'"'));assert.ok(page.includes('class="cta"'));assert.ok(sitemap.includes(production+d.path));assert.ok(!/<script|<iframe/i.test(page));}
 const directoryLinks=[...h.matchAll(/<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(m=>new URL(m[1]));
 assert.ok(directoryLinks.every(u=>u.hostname.endsWith('.workers.dev')||u.hostname.endsWith('.pages.dev')));
 assert.equal(directoryLinks.length,111);
});
