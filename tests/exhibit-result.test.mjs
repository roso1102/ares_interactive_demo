import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {guessScore} from '../src/guessing.js';
import {responseOperation,responseAt} from '../src/response.js';
import {exhibitResult} from '../src/exhibit-result.js';
import {SEARCH_RULES,guessCeiling} from '../src/scenario-rules.js';
import {hydrate} from '../src/domain.js';
import {attachRawTerrain,addFreePlacement} from '../src/free-placement.js';
import {planDetections} from '../src/detection.js';
const require=createRequire(import.meta.url),model=require('../engine/load.cjs').loadARES().model,core=global.ARES.core;
const text=fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8'),raw=JSON.parse(text);

test('final result never caps or modifies any visitor score, even outside the designed scenario',()=>{
  const operation={times:new Float64Array(396).fill(15)};
  for(let count=0;count<=420;count++)assert.deepEqual(exhibitResult({count},operation,60),{manualCount:count,aresCount:396});
  assert.deepEqual(exhibitResult({count:420},{times:[14,22,29,Infinity,61]},60),{manualCount:420,aresCount:3});
});

test('geometric bound covers all circle positions and verifies actual group membership',()=>{
  assert.equal(raw.guessRadius,150);assert.equal(guessCeiling(raw.people),350);
  assert.equal(raw.challenge.maxGuessPeople,350);assert.equal(raw.challenge.aresBaselinePeople,378);
  const touching={n:2,x:[0,300],y:[0,0],group:[0,1],clusters:[{id:0,x:0,y:0,radius:0,count:1},{id:1,x:300,y:0,radius:0,count:1}]};
  assert.throws(()=>guessCeiling(touching),/multiple groups/);
  const outside=structuredClone(raw.people);outside.x[0]+=10000;
  assert.throws(()=>guessCeiling(outside),/outside/);
  const mislabelled=structuredClone(raw.people);mislabelled.clusters[0].count++;mislabelled.clusters[1].count--;
  assert.throws(()=>guessCeiling(mislabelled),/labels/);
});

test('perfect informed guesses receive all 350 people and genuinely lose to verified physical detections',()=>{
  const data=hydrate(JSON.parse(text)),before=JSON.stringify(data.people),set=[];
  for(const group of data.people.clusters.slice(0,5)){set.push(data.sites.length);data.sites.push([group.x,group.y]);}
  const guesses=guessScore(data,set),operation=responseOperation(data,raw.reference.peopleSteps.map(s=>s.site));
  assert.equal(guesses.count,350);assert.equal(guesses.found.reduce((n,v)=>n+v,0),350);
  for(let i=0;i<data.people.n;i++)assert.equal(guesses.found[i],Number(data.people.group[i]<5));
  for(const minute of [30,60,120]){
    const result=exhibitResult(guesses,operation,minute);
    assert.deepEqual(result,{manualCount:350,aresCount:378});
    assert.equal(result.manualCount,guesses.count);assert.ok(result.aresCount>result.manualCount);
  }
  assert.equal(JSON.stringify(data.people),before);
});

test('larger player radius improves a near miss without moving people or changing ARES detections',()=>{
  const data=hydrate(JSON.parse(text)),before=JSON.stringify(data.people),group=data.people.clusters[0],site=data.sites.length;
  data.sites.push([group.x+150,group.y]);
  const smaller=guessScore({...data,guessRadius:125},[site]),larger=guessScore(data,[site]);
  assert.equal(smaller.count,2);assert.equal(larger.count,50);
  assert.equal(larger.found.reduce((n,v)=>n+v,0),50);
  const result=exhibitResult(larger,responseOperation(data,data.reference.peopleSteps.map(s=>s.site)),30);
  assert.deepEqual(result,{manualCount:50,aresCount:378});
  assert.equal(JSON.stringify(data.people),before);
});

test('arrival-aware planning preserves the verified plan with free sites, copied ARES sites and edge guesses',()=>{
  const bytes=gunzipSync(Buffer.from(fs.readFileSync(new URL('../public/data/terrain.b64.txt',import.meta.url),'utf8'),'base64'));
  const data=attachRawTerrain(hydrate(JSON.parse(text)),bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),core,model),before=JSON.stringify(data.people);
  const perfect=data.people.clusters.slice(0,5).map(g=>addFreePlacement(data,g.x,g.y,core,model));
  const edges=[[-2999,-2999],[2999,2999],[0,0],[500,-500],[-700,1500]].map(p=>addFreePlacement(data,...p,core,model));
  for(const player of [perfect,edges,raw.reference.peopleSteps.map(s=>s.site),[]])for(const minute of [SEARCH_RULES.earliestArrival,60,120]){
    const plan=planDetections(data,player,model,minute),operation=responseOperation(data,plan.steps.map(s=>s.site)),actual=responseAt(operation,minute,minute);
    const guesses=guessScore(data,player),final=exhibitResult(guesses,operation,minute);
    assert.equal(plan.cov,actual.count/data.people.n);assert.equal(final.manualCount,guesses.count);
    assert.equal(final.aresCount,actual.found.reduce((n,v)=>n+v,0));
    assert.ok(final.aresCount>=raw.challenge.aresBaselinePeople);assert.ok(final.aresCount>raw.challenge.maxGuessPeople);
    assert.ok(final.manualCount<=raw.challenge.maxGuessPeople);assert.ok(plan.steps.length<=5);
  }
  assert.equal(JSON.stringify(data.people),before);
});

test('planner objective excludes physical detections that finish after arrival',()=>{
  const data={people:{n:3,x:[0,10000,10001],y:[0,0,0]},sites:[[0,0],[10000,0]],peopleSp:[{c:[0]},{c:[1,2]}],h:200,response:{hubs:[{id:'H1',x:0,y:0}],access:[]},reference:{peopleSteps:[{site:0}]}};
  const plan=planDetections(data,[1],model,30),actual=responseAt(responseOperation(data,plan.steps.map(s=>s.site)),30,30);
  assert.equal(plan.cov,1/3);assert.equal(actual.count,1);
  assert.equal(responseAt(responseOperation(data,[0,1]),120,120).count,3);
});
