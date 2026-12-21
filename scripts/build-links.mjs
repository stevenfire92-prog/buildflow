import {mkdir,rm,copyFile,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root = resolve(import.meta.dirname,'..');
const dst = resolve(root,'dist');
const source = await readFile(resolve(root,'index.html'),'utf8');
const urls = [...source.matchAll(/<a\b[^>]*\bhref\s*=\s*["'](https?:\/\/[^"']+)["']/gi)].map(m => new URL(m[1]));
const unique = new Map(urls.map(u => [u.href,u]));
const total = unique.size;
const cloudflare = [...unique.values()].filter(u => u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.pages.dev')).length;
const external = total - cloudflare;
const output = source
  .replace(/\b\d+ unique destinations\b/gi, m => m.replace(/\d+/,String(total)))
  .replace(/\b\d+ Cloudflare destinations\b/gi, m => m.replace(/\d+/,String(cloudflare)))
  .replace(/\b\d+ external links\b/gi, m => m.replace(/\d+/,String(external)));
await rm(dst,{recursive:true,force:true});
await mkdir(dst,{recursive:true});
await writeFile(resolve(dst,'index.html'),output);
for (const file of ['robots.txt','sitemap.xml']) await copyFile(resolve(root,'public',file),resolve(dst,file));
console.log(`Built Se Fire Links: ${total} unique destinations (${cloudflare} Cloudflare, ${external} external); ${urls.length-unique.size} duplicate link entries.`);
