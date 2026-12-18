import {mkdir,rm,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root = resolve(import.meta.dirname,'..');
const dst = resolve(root,'dist');
await rm(dst,{recursive:true,force:true});
await mkdir(dst,{recursive:true});
for (const [from,to] of [['index.html','index.html'],['public/robots.txt','robots.txt'],['public/sitemap.xml','sitemap.xml']]) await copyFile(resolve(root,from),resolve(dst,to));
console.log('Built static Se Fire Links assets (3 files).');
