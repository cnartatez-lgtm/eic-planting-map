// Run with Node.js. Check that offline dependencies, paths and icon sizes stay in sync.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const root='https://example.test/eic-planting-map/';
const file=src=>path.join(__dirname,new URL(src,root).pathname.slice(new URL(root).pathname.length));
const read=src=>fs.readFileSync(file(src),'utf8');
const sandbox={URL,self:{registration:{scope:root},addEventListener(){}}};
const entries=vm.runInNewContext(read('sw.js')+'\nArray.from(known)',sandbox);
const files=new Set(entries);
for(const url of entries){
  assert.ok(url.startsWith(root)&&!url.endsWith('.pdf'),url);
  assert.ok(fs.statSync(file(url===root?'index.html':url)).isFile(),url);
}
function cached(url){
  assert.ok(files.has(new URL(url,root).href),'Missing offline asset '+url);
}
cached('./');
for(const [,url] of read('index.html').matchAll(/(?:src|href)="([^"]+)"/g)){
  if(!url.endsWith('.pdf'))cached(url);
}
for(const [,url] of read('app.css').matchAll(/url\(([^)]+)\)/g))cached(url);
for(const [,url] of read('boot.js').matchAll(/'([^']+\.js(?:\?v=\d+)?)'/g))cached(url);
const manifest=JSON.parse(read('manifest.webmanifest'));
assert.equal(new URL(manifest.id,new URL(root).origin).href,root);
assert.equal(new URL(manifest.start_url,root).href,root);
assert.equal(new URL(manifest.scope,root).href,root);
assert.equal(manifest.display,'standalone');
for(const size of [192,512])assert.ok(manifest.icons.some(i=>i.purpose==='any'&&i.sizes===size+'x'+size));
assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
for(const icon of manifest.icons){
  cached(icon.src);
  const bytes=fs.readFileSync(file(icon.src));
  assert.equal(bytes.toString('ascii',1,4),'PNG');
  assert.equal(icon.sizes,bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20));
}
console.log('Verified',manifest.short_name,'install identity, icons and',files.size,'offline files.');
