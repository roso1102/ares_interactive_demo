import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {buildResponseMap} from './response-map.mjs';
import {strandedPeople} from './stranded-people.mjs';
import {SEARCH_RULES,guessCeiling} from '../src/scenario-rules.js';
import {responseOperation,responseAt} from '../src/response.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { loadARES, useLocalData } = require('../engine/load.cjs');
useLocalData(path.join(root, 'data/packs'));
const A = loadARES(), C = A.core, Mo = A.model;
const P = await A.pack.load('wayanad');
const sc = { ...C.SCENARIOS.find(s => s.id === 'wayanad'), S: P.aoi.S, lat: P.aoi.lat, lon: P.aoi.lon };
const { T, M } = A.pack.build(sc, P);
const B = Mo.buildBelief(T, M, sc), SS = Mo.buildSites(T, M, sc);
const p = { ...Mo.DEF, h: 200, drift: Math.round(4 + sc.cond.wind * .35), env: sc.env, Kmax: 30 };
const E = C.ENV[p.env], shadow = Mo.makeShadow(T.S, p.corr, p.seed);
const { sp } = Mo.coverCells(T, B, SS.sites, p, E, shadow);
const { w, kq, W } = Mo.weightsOf(B, p);
const greedy = Mo.greedy(sp, SS.sites.length, B.N, w, kq, W, .999, 5);
// One fixed, seeded synthetic scenario. Never resampled after either placement.
const truth=strandedPeople(T,M,SS.sites,C,7),peopleResult=Mo.coverPeople(T,truth,SS.sites,p,E,shadow);
const peopleSp=SS.sites.map((_,j)=>Array.from({length:truth.n},(_,i)=>i).filter(i=>peopleResult.det[j*truth.n+i]&&peopleResult.mar[j*truth.n+i]>=p.fade));
const peopleReference=Mo.greedy(peopleSp.map(c=>({c:Int32Array.from(c)})),SS.sites.length,truth.n,new Float32Array(truth.n).fill(1),new Uint8Array(truth.n).fill(1),truth.n,1,5);
const radius = Mo.footR(p, p.h), maskN = 17;
const masks = [], blocked = [], reasons = [];
for (let j = 0; j < SS.sites.length; j++) {
  const s = SS.sites[j], hz = s.z0 + p.h, seen = new Set(sp[j].c), cells = [];
  for (let c = 0; c < B.N; c++) if (Math.hypot(B.cx[c] - s.x, B.cy[c] - s.y) <= radius && !seen.has(c)) cells.push(c);
  blocked.push(cells);
  const mask = new Uint8Array(maskN * maskN), counts = [0, 0, 0, 0, 0];
  for (let iy = 0; iy < maskN; iy++) for (let ix = 0; ix < maskN; ix++) {
    const dx = ((ix + .5) / maskN * 2 - 1) * radius, dy = ((iy + .5) / maskN * 2 - 1) * radius;
    if (Math.hypot(dx, dy) > radius) { mask[iy * maskN + ix] = 255; continue; }
    const x = s.x + dx, y = s.y + dy, z = C.elevAt(T, x, y) + 1, cls = T.cls[C.idxAt(T, x, y)];
    let reason = 0;
    if (Math.hypot(dx, dy) > Mo.footR(p, hz - z)) reason = 4;
    else if (Mo.losObs(T, s.x, s.y, hz, x, y, z, 24) > 2) reason = 1;
    else if (p.P0 * Mo.camPd(p, Math.hypot(dx, dy, hz - z)) * Mo.attOf(cls, 0, p) < p.pThr*.6) reason = 2;
    else if (Mo.uplink(T, p, E, s.x, s.y, hz, x, y, z, shadow(x, y) * p.sigma).rx - p.sens < p.fade) reason = 3;
    mask[iy * maskN + ix] = reason; counts[reason]++;
  }
  masks.push(Buffer.from(mask).toString('base64')); reasons.push(counts);
}
const arr = a => Array.from(a);
const hazardCells=arr(M.hazMask).flatMap((v,k)=>v?[k]:[]),flow=[];
for(let j=0;j<T.G;j++){
  const xs=[];for(let i=0;i<T.G;i++){const k=j*T.G+i;if(M.hazMask[k]&&(!M.hazComp||M.hazComp.label[k]===M.hazComp.main))xs.push(-T.S/2+i*T.cell);}
  if(xs.length&&j%2===0)flow.push([xs.reduce((a,b)=>a+b,0)/xs.length,-T.S/2+j*T.cell]);
}
if(flow.length&&Math.hypot(flow[0][0]-M.incident[0],flow[0][1]-M.incident[1])>Math.hypot(flow.at(-1)[0]-M.incident[0],flow.at(-1)[1]-M.incident[1]))flow.reverse();
const data = {
  version: 1, sourceCommit: '4a60647a2f98cc1ae6d41cf34b518d5b6f7f4fed',
  S: T.S, CB: B.CB, N: B.N, cs: B.cs, radius,guessRadius:SEARCH_RULES.guessRadius, h: p.h, W,
  populationAssumption: sc.people, populationScale: B.scale,
  orientation: '+x east, +y north; image top = +S/2; no JPG flip',
  terrainG:T.G,parameters:p,cz:arr(B.cz),ccls:arr(B.ccls),hazard:{G:T.G,cells:hazardCells,flow,origin:M.incident},
  people:{n:truth.n,seed:7,distribution:truth.distribution,group:truth.group,clusters:truth.clusters,x:truth.x,y:truth.y,z:truth.z,roofH:truth.roofH,cls:truth.cls},peopleSp,searchBase:M.icp,
  response:buildResponseMap(P.osm.roads,M.hazMask,T.S,T.G),
  cx: arr(B.cx), cy: arr(B.cy), lam: arr(B.lam), w: arr(w), kq: arr(kq), prio: arr(B.prio),
  sites: SS.sites.map(s => [s.x, s.y]), rejected: SS.rejected.map(s => [s.x, s.y, s.why]),
  sp: sp.map(s => arr(s.c)), blocked, maskN, masks, reasons,
  labels: M.labels.filter(l => l.x >= -T.S/2 && l.x <= T.S/2 && l.y >= -T.S/2 && l.y <= T.S/2),
  reference: { steps: greedy.steps, cov: greedy.cov, fixed: [0, 5, 10, 15, 20], fixedCov: Mo.covOfSet(sp, B.N, [0, 5, 10, 15, 20], w, kq, W).cov,peopleSteps:peopleReference.steps,peopleFound:peopleReference.cnt.filter(v=>v>0).length },
};
const ceiling=guessCeiling(data.people,data.guessRadius),baseline=responseAt(responseOperation({...data,peopleSp:peopleSp.map(c=>({c}))},peopleReference.steps.map(s=>s.site)),SEARCH_RULES.earliestArrival,SEARCH_RULES.earliestArrival).count;
if(baseline<=ceiling)throw new Error(`Scenario invalid: ARES ${baseline} must exceed every possible five-guess score (${ceiling}).`);
data.challenge={guessLimit:SEARCH_RULES.guessLimit,maxGuessPeople:ceiling,aresBaselinePeople:baseline,verifiedByMinutes:SEARCH_RULES.earliestArrival};
const out = path.join(root, 'public/data'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'wayanad.json'), JSON.stringify(data));
const terrain=Buffer.concat([Buffer.from(T.elev.buffer,T.elev.byteOffset,T.elev.byteLength),Buffer.from(T.bldg.buffer,T.bldg.byteOffset,T.bldg.byteLength),Buffer.from(T.cls.buffer,T.cls.byteOffset,T.cls.byteLength)]);
fs.writeFileSync(path.join(out,'terrain.b64.txt'),gzipSync(terrain,{level:9}).toString('base64'));
if(fs.existsSync(path.join(out,'terrain.bin.gz')))fs.unlinkSync(path.join(out,'terrain.bin.gz'));
for (const which of ['pre', 'post']) fs.copyFileSync(path.join(root, `data/packs/wayanad/imagery/s2_${which}.jpg`), path.join(out, `s2_${which}.jpg`));
// Diagnostic only, never shipped: full-resolution terrain classes and launch-site overlays.
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/alignment-data.json'), JSON.stringify({ S:T.S, G:T.G, cls:arr(T.cls), sites:data.sites, rejected:data.rejected, labels:M.labels }));
const bytes = fs.readdirSync(out).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
console.log(JSON.stringify({ sites: SS.sites.length, rejected: SS.rejected.length, radius, greedy: greedy.steps, coverage: greedy.cov, dataAndImagesBytes: bytes }, null, 2));
