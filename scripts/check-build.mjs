import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const files=[];
function walk(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory())walk(p);else files.push(p);}}
walk('dist');const bytes=files.reduce((n,p)=>n+fs.statSync(p).size,0);
assert.ok(bytes<2_000_000,`Static output ${bytes} bytes exceeds the 2 MB budget`);
for(const p of files.filter(p=>/\.(?:html|js|css)$/.test(p))){
  const text=fs.readFileSync(p,'utf8');
  assert.ok(!/(?:src|href)=["']https?:\/\//.test(text),`External runtime URL in ${p}`);
  assert.ok(!/fetch\(["']https?:\/\//.test(text),`External fetch in ${p}`);
}
assert.ok(!files.some(p=>/nepal|datapack|pipeline|live-/.test(p)), 'Build-only or excluded evidence data shipped');
const report={bytes,megabytes:(bytes/1_000_000).toFixed(3),files:files.map(p=>({path:p,bytes:fs.statSync(p).size}))};
fs.writeFileSync('docs/build-report.json',JSON.stringify(report,null,2));console.log(`Static build: ${report.megabytes} MB (${files.length} files). No external runtime assets.`);
