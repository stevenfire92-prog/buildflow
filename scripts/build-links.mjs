import {mkdir,rm,copyFile,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
const root = resolve(import.meta.dirname,'..');
const dst = resolve(root,'dist');
const source = await readFile(resolve(root,'index.html'),'utf8');
const destinations = JSON.parse(await readFile(resolve(root,'destinations.json'),'utf8'));
const origin = 'https://product-sefirelinks.my-account-cf3.workers.dev';
const urls = [...source.matchAll(/<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(m => new URL(m[1]));
const unique = new Map(urls.map(u => [u.href,u]));
const total = unique.size;
const cloudflare = [...unique.values()].filter(u => u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.pages.dev')).length;
const external = total - cloudflare;
const activeDestinations = destinations.filter(d => unique.has(origin+d.path));
const numLandings = activeDestinations.length;
const output = source
  .replace(/\b\d+ unique destinations\b/gi, m => m.replace(/\d+/,String(total)))
  .replace(/\b\d+ Cloudflare destinations\b/gi,m=>m.replace(/\d+/,String(cloudflare)))
  .replace(/\b\d+ (?:direct )?external links\b/gi,m=>m.replace(/\d+/,String(external)))
  .replace(/\b\d+ app and platform destinations\b/gi,m=>m.replace(/\d+/,String(cloudflare-numLandings)))
  .replace(/\b\d+ (?:dedicated )?book and music landing pages\b/gi,m=>m.replace(/\d+/,String(numLandings)));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(d) {
  const music=d.category==='music';
  const author=d.path.endsWith('/author/');
  const cta=music?'Listen on '+d.provider:author?'Browse books on Amazon':'View book on Amazon';
  const note=music?'Listening and account access take place on '+d.provider+'.':'Prices, availability, purchases and reading access are handled by Amazon.';
  const title=esc(d.title), desc=esc(d.description), href=esc(d.original_url);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | Se Fire Tech</title>
<meta name="description" content="${desc}"><link rel="canonical" href="${origin+d.path}"><meta property="og:title" content="${title} | Se Fire Tech"><meta property="og:description" content="${desc}"><meta property="og:url" content="${origin+d.path}"><meta property="og:type" content="website">
<style>
:root{color-scheme:dark;font-family:system-ui,-apple-system,sans-serif;background:#0a0a0f;color:#f4f4f7}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:24px}header,main,footer{width:min(100%,680px)}header{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:8px 0 42px}a{color:#ffad72}a:focus-visible{outline:3px solid #ffad72;outline-offset:4px}.brand{font-weight:800;color:#ff9a52;text-decoration:none;letter-spacing:.02em}.back{font-size:.9rem;color:#c9c9d1}main{border:1px solid #34343e;background:#17171f;border-radius:20px;padding:clamp(24px,6vw,48px);box-shadow:0 24px 64px #0005}.category{color:#ffad72;font-size:.9rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em}h1{font-size:clamp(1.75rem,5vw,2.75rem);line-height:1.13;margin:14px 0 20px;overflow-wrap:anywhere}.description{font-size:1.05rem;line-height:1.65;color:#d3d3dc}.cta{display:block;background:linear-gradient(115deg,#ffb129,#ff7735);color:#16100d;font-weight:800;text-align:center;padding:15px 20px;text-decoration:none;border-radius:10px;margin:30px 0 12px}.note{font-size:.88rem;color:#b2b2bd;line-height:1.5}footer{padding:28px 0;text-align:center;color:#9b9ba7;font-size:.9rem}
</style></head><body><header><a class="brand" href="/">Se Fire Tech</a><a class="back" href="/">All destinations</a></header><main><div class="category">${music?'Music':'Books'} · ${esc(d.provider)}</div><h1>${title}</h1><p class="description">${desc}</p><a class="cta" href="${href}">${esc(cta)} ↗</a><p class="note">${esc(note)}</p></main><footer>Se Fire Tech · Steven Thomas Turcott</footer></body></html>`;
}
await rm(dst,{recursive:true,force:true});
await mkdir(dst,{recursive:true});
await writeFile(resolve(dst,'index.html'),output);
await copyFile(resolve(root,'public','robots.txt'),resolve(dst,'robots.txt'));
const sitemap=await readFile(resolve(root,'public','sitemap.xml'),'utf8');
await writeFile(resolve(dst,'sitemap.xml'),sitemap.replace('</urlset>',activeDestinations.map(d=>`  <url><loc>${origin+d.path}</loc></url>`).join('\n')+'\n</urlset>'));
for(const d of activeDestinations){
  if(!/^\/destinations\/(books|music)\/[a-z0-9-]+\/$/.test(d.path))throw Error('Invalid destination path');
  const file=resolve(dst,'.'+d.path,'index.html');
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,render(d));
}
console.log(`Built Se Fire Links: ${total} unique destinations (${cloudflare} Cloudflare, ${external} direct external); ${numLandings} hosted landing pages; ${urls.length-unique.size} duplicate link entries.`);
