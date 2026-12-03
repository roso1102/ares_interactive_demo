import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {hydrate} from '../src/domain.js';
import {attachRawTerrain,addFreePlacement,resetFreePlacements} from '../src/free-placement.js';
import {detectionScore,planDetections,peopleCoverage} from '../src/detection.js';
import {SEARCH_ASSUMPTIONS,detectionSchedule,detectionsAt,simClock,planningDuration} from '../src/search-simulation.js';
const require=createRequire(import.meta.url),model=require('../engine/load.cjs').loadARES().model,core=global.ARES.core;
const text=fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8'),raw=JSON.parse(text);
const terrain=gunzipSync(Buffer.from(fs.readFileSync(new URL('../public/data/terrain.b64.txt',import.meta.url),'utf8'),'base64'));
const buffer=terrain.buffer.slice(terrain.byteOffset,terrain.byteOffset+terrain.byteLength);
const fresh=()=>attachRawTerrain(hydrate(JSON.parse(text)),buffer,core,model);

test('420 seeded locations are fixed before placement and unchanged by either plan',()=>{
 const data=fresh(),before=JSON.stringify(data.people),point=addFreePlacement(data,723.123,1657.987,core,model);
 planDetections(data,[point],model);resetFreePlacements(data);
 assert.equal(data.people.n,420);assert.equal(data.people.seed,7);assert.equal(JSON.stringify(data.people),before);
 assert.throws(()=>{data.people.x[0]=123;},TypeError);
 assert.equal(data.people.distribution,'stranded-clusters');assert.equal(data.people.clusters.length,8);
 assert.deepEqual(data.people.clusters.map(c=>c.count),[110,85,65,50,40,30,25,15]);
 for(let i=0;i<data.people.n;i++){const cluster=data.people.clusters[data.people.group[i]];assert.ok(Math.hypot(data.people.x[i]-cluster.x,data.people.y[i]-cluster.y)<=cluster.radius);assert.ok(![1,6].includes(data.people.cls[i]));}
 assert.throws(()=>{data.people.clusters[0].count=1;},TypeError);
});
test('person detection lists agree with unchanged camera and joint-radio engine',()=>{
 const data=fresh();for(const j of [0,178,192,494,567]){
  const [x,y]=data.sites[j],site={x,y,z0:core.elevAt(data.terrain,x,y)};
  assert.deepEqual(Array.from(peopleCoverage(data,site,model).c),Array.from(data.peopleSp[j].c));
 }
});
test('people are counted once across overlapping balloons and correctly marked missed',()=>{
 const data=fresh(),set=raw.reference.peopleSteps.map(s=>s.site),score=detectionScore(data,set),ids=new Set(set.flatMap(i=>Array.from(data.peopleSp[i].c)));
 assert.equal(score.count,ids.size);assert.equal(score.count,raw.reference.peopleFound);assert.equal(score.count+score.missed,420);
 assert.equal(detectionScore(data,[192,192]).count,detectionScore(data,[192]).count);
});
test('detection planner uses real point counts and never underperforms the player',()=>{
 const data=fresh(),free=addFreePlacement(data,901.91,1621.14,core,model);
 for(const player of [[],[free],[1,178,192,494,567],raw.reference.peopleSteps.map(s=>s.site)]){
  const ai=planDetections(data,player,model),actual=detectionScore(data,ai.steps.map(s=>s.site));
  assert.equal(ai.cov,actual.cov);assert.ok(actual.count>=detectionScore(data,player).count);assert.ok(ai.steps.length<=5);
 }
});
test('shared search-time formula combines travel, setup, climb and scan bearing',()=>{
 const data={people:{n:2,x:[100,0],y:[0,100]},peopleSp:[{c:Int32Array.from([0])}],sites:[[0,0]],searchBase:[0,0],h:200};
 const schedule=detectionSchedule(data,[0]);
 const expected=10+200/(2*60)+.5*10;
 assert.ok(Math.abs(schedule[0]-expected)<1e-12);assert.equal(schedule[1],Infinity);
 assert.equal(detectionsAt(schedule,expected-.001).count,0);assert.equal(detectionsAt(schedule,expected).count,1);
 assert.equal(detectionsAt(schedule,120).missed,1);
});
test('same placement has identical timing; progress is monotone and matches final detections',()=>{
 const data=fresh(),set=raw.reference.peopleSteps.map(s=>s.site),a=detectionSchedule(data,set),b=detectionSchedule(data,set);
 assert.deepEqual(a,b);let last=0;
 for(const minute of [0,5,10,20,30,60,120]){const result=detectionsAt(a,minute);assert.ok(result.count>=last);last=result.count;}
 assert.equal(last,detectionScore(data,set).count);assert.equal(detectionsAt(a,0).count,0);
 assert.equal(SEARCH_ASSUMPTIONS.windowMinutes,120);assert.equal(simClock(120),'2:00');assert.equal(planningDuration(.004),'0.004 s');
});
