import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {hydrate,score} from '../src/domain.js';
import {attachRawTerrain,addFreePlacement,ensurePhysicalMask,resetFreePlacements} from '../src/free-placement.js';
import {competitivePlan} from '../src/competitive-plan.js';
const require=createRequire(import.meta.url),{loadARES,useLocalData}=require('../engine/load.cjs');
const A=loadARES(),core=A.core,model=A.model;
const rawText=fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8');
const unpacked=gunzipSync(Buffer.from(fs.readFileSync(new URL('../public/data/terrain.b64.txt',import.meta.url),'utf8'),'base64'));
const terrainBuffer=unpacked.buffer.slice(unpacked.byteOffset,unpacked.byteOffset+unpacked.byteLength);
const fresh=()=>attachRawTerrain(hydrate(JSON.parse(rawText)),terrainBuffer,core,model);
useLocalData(new URL('../data/packs',import.meta.url).pathname.replace(/^\/(.:)/,'$1'));
const pack=await A.pack.load('wayanad'),sc={...core.SCENARIOS.find(s=>s.id==='wayanad'),S:pack.aoi.S,lat:pack.aoi.lat,lon:pack.aoi.lon};
const source=A.pack.build(sc,pack),belief=model.buildBelief(source.T,source.M,sc);

test('free placement accepts rubble, debris, water and slope candidates without snapping',()=>{
 const data=fresh(),examples=[...new Map(data.rejected.map(p=>[p[2],p])).values()];assert.ok(examples.length>=3);
 for(const [x,y] of examples){const site=addFreePlacement(data,x,y,core,model);assert.deepEqual(data.sites[site],[x,y]);assert.ok(data.sp[site].c instanceof Int32Array);}
});
test('coverage at exact arbitrary coordinates agrees with full source terrain and engine',()=>{
 const data=fresh();
 assert.deepEqual(Array.from(data.terrain.elev),Array.from(source.T.elev));assert.deepEqual(Array.from(data.terrain.bldg),Array.from(source.T.bldg));
 for(const [x,y] of [[832.125,1661.875],[-1289.23,-2050.91],[2450.34,-17.22],[0,0]]){
  const site=addFreePlacement(data,x,y,core,model),expected=model.coverCells(source.T,belief,[{x,y,z0:core.elevAt(source.T,x,y)}],data.parameters,data.environment,data.shadow).sp[0];
  assert.deepEqual(data.sites[site],[x,y]);assert.deepEqual(Array.from(data.sp[site].c),Array.from(expected.c));
 }
});
test('free sites have physical x-rays and do not let ARES score lower than the player',()=>{
 const data=fresh(),player=[[920.7,1651.3],[889.2,1556.4],[1333.1,1333.9],[445.1,1999.7],[667.2,889.1]].map(p=>addFreePlacement(data,...p,core,model));
 for(const site of player){ensurePhysicalMask(data,site,core,model);assert.equal(data.masks[site].length,data.maskN**2);assert.ok(data.reasons[site].reduce((a,b)=>a+b,0)>0);}
 const ai=competitivePlan(data,player,model);assert.ok(ai.cov>=score(data,player,model).cov);assert.equal(ai.cov,score(data,ai.steps.map(s=>s.site),model).cov);
 resetFreePlacements(data);assert.equal(data.sites.length,data.baseSiteCount);assert.equal(data.sp.length,data.baseSiteCount);assert.equal(data.masks.length,data.baseSiteCount);
});
test('orientation has mapped scar geometry and an origin inside the actual AOI',()=>{
 const data=fresh();assert.ok(data.hazard.cells.length>0);assert.ok(data.hazard.flow.length>10);assert.ok(data.hazard.origin.every(v=>Math.abs(v)<=data.S/2));
});
