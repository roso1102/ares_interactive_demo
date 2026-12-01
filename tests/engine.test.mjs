import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { hydrate, score, plan, snap, mapPoint, worldPoint } from '../src/domain.js';
const require=createRequire(import.meta.url);
const { loadARES }=require('../engine/load.cjs');
const node=loadARES().model;
const browser=vm.createContext({window:{ARES:{}}});
for(const f of ['core.js','model.js'])vm.runInContext(fs.readFileSync(new URL(`../engine/${f}`,import.meta.url),'utf8'),browser);
const raw=JSON.parse(fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8'));
const data=hydrate(raw), browserModel=browser.window.ARES.model;

test('browser IIFEs and serialized scoring agree with Node to 1e-9',()=>{
  const sets=[raw.reference.fixed,[400,406,191,178,378],[1,25,50,100,200],[40,105,155,278,569],[]];
  for(const set of sets){
    const expected=node.covOfSet(raw.sp.map(c=>({c:Int32Array.from(c)})),raw.N,set,Float32Array.from(raw.w),Uint8Array.from(raw.kq),raw.W);
    const actual=score(data,set,browserModel);
    assert.ok(Math.abs(actual.cov-expected.cov)<1e-9);
    assert.deepEqual(Array.from(actual.cnt),Array.from(expected.cnt));
  }
  assert.ok(Math.abs(score(data,raw.reference.fixed,browserModel).cov-raw.reference.fixedCov)<1e-9);
});
test('browser greedy chooses the same five sites in the same order as Node',()=>{
  const actual=plan(data,browserModel),expected=node.greedy(data.sp,data.sites.length,data.N,data.w,data.kq,data.W,.999,5);
  assert.deepEqual(Array.from(actual.steps,s=>s.site),Array.from(expected.steps,s=>s.site));
  assert.deepEqual(Array.from(actual.steps,s=>s.site),raw.reference.steps.map(s=>s.site));
  assert.ok(Math.abs(actual.cov-raw.reference.cov)<1e-9);
  assert.equal(actual.steps.length,5);assert.ok(actual.ms>=0);
});
test('nearest valid site snaps exactly and rejected candidate preserves engine reason',()=>{
  for(let i=0;i<data.sites.length;i++)assert.deepEqual(snap(data,...data.sites[i]),{site:i,x:data.sites[i][0],y:data.sites[i][1],valid:true});
  for(const r of data.rejected){const found=snap(data,r[0],r[1]);assert.equal(found.valid,false);assert.equal(found.why,r[2]);}
  const combined=[...data.sites.map((p,site)=>({p,site,valid:true})),...data.rejected.map(p=>({p,valid:false}))];
  for(let i=0;i<150;i++){
    const x=Math.sin(i*2.71)*2900,y=Math.cos(i*4.13)*2900;
    const closest=combined.reduce((a,b)=>Math.hypot(a.p[0]-x,a.p[1]-y)<=Math.hypot(b.p[0]-x,b.p[1]-y)?a:b);
    const actual=snap(data,x,y);assert.equal(actual.valid,closest.valid);assert.equal(actual.x,closest.p[0]);assert.equal(actual.y,closest.p[1]);
  }
});
test('north-up image mapping round-trips and maps all AOI corners',()=>{
  assert.deepEqual(mapPoint(6000,-3000,3000),[0,0]);assert.deepEqual(mapPoint(6000,3000,-3000),[1,1]);
  for(const p of [[0,0],[1000,2300],[-2700,-1234]]){const q=worldPoint(6000,...mapPoint(6000,...p));assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<1e-9);}
});
test('people count uses once-covered cells, independently of priority-weighted score',()=>{
  const set=raw.reference.steps.map(s=>s.site),result=score(data,set,browserModel),union=new Set(set.flatMap(s=>raw.sp[s]));
  const people=Array.from(union).reduce((n,c)=>n+data.lam[c],0);
  assert.ok(Math.abs(result.people-people)<1e-9);
  assert.ok(Math.abs(data.lam.reduce((a,b)=>a+b,0)-420)<.001);
});
test('x-ray masks have a physical reason or outside-footprint sentinel at every sample',()=>{
  assert.equal(data.masks.length,data.sites.length);
  for(const mask of data.masks){assert.equal(mask.length,data.maskN**2);for(const r of mask)assert.ok([0,1,2,3,4,255].includes(r));}
});
