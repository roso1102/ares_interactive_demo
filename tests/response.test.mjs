import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {responseOperation,responseAt,responseEvents,incidentClock,RESPONSE_ASSUMPTIONS} from '../src/response.js';
const raw=JSON.parse(fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8'));
const fixture=()=>({h:120,sites:[[0,0],[10000,0]],people:{n:3,x:[100,10000,0],y:[0,0,0]},peopleSp:[{c:[0,2]},{c:[0,1]}],response:{hubs:[{id:'H1',x:0,y:0},{id:'H2',x:9000,y:0}],access:[{id:'A1'}]}});

test('local dispatch selects nearest hub, includes activation and keeps earliest person detection',()=>{
  const operation=responseOperation(fixture(),[0,1]);
  assert.equal(operation.deployments[0].hubId,'H1');assert.equal(operation.deployments[1].hubId,'H2');
  assert.equal(operation.deployments[0].depart,2);assert.equal(operation.deployments[0].ready,13);
  assert.equal(operation.deployments[1].arrive,5);
  assert.equal(operation.times[0],18);assert.equal(operation.owner[0],0);
  assert.equal(responseAt(operation,12.9,60).count,0);assert.equal(responseAt(operation,18,60).count,2);
  assert.equal(responseAt(operation,60,60).count,3);
});

test('arrival cutoff excludes later detections; priorities do not double-count overlapping zones',()=>{
  const operation=responseOperation(fixture(),[0,1]);
  const early=responseAt(operation,18,18),later=responseAt(operation,60,60);
  assert.equal(early.count,2);assert.equal(early.arrived,true);assert.equal(later.count,3);
  assert.equal(responseAt(operation,60,18).count,2);
  assert.equal(later.priorities.reduce((n,p)=>n+p.count,0),3);
  assert.deepEqual([...operation.times], [...responseOperation(fixture(),[0,1]).times]);
});

test('access analysis and event log reveal no future events; empty scans remain valid',()=>{
  const operation=responseOperation(fixture(),[]);
  assert.equal(responseAt(operation,4.99,60).access.length,0);assert.equal(responseAt(operation,5,60).access.length,1);
  assert.equal(responseAt(operation,60,60).first,null);assert.equal(responseAt(operation,60,60).count,0);
  for(const minute of [0,1,2,5,30,60])assert.ok(responseEvents(operation,minute,60).every(e=>e.minute<=minute));
  assert.ok(responseEvents(operation,60,60).some(e=>e.text.includes('NDRF arrives')));
  assert.equal(incidentClock(1.5),'T+01:30');assert.equal(incidentClock(120),'T+120:00');
});

test('generated hubs and connected access paths remain outside observed landslide cells',()=>{
  const hazard=new Set(raw.hazard.cells),G=raw.hazard.G,half=raw.S/2,cell=raw.S/(G-1);
  const inHazard=([x,y])=>hazard.has(Math.max(0,Math.min(G-1,Math.round((y+half)/cell)))*G+Math.max(0,Math.min(G-1,Math.round((x+half)/cell))));
  assert.equal(raw.response.hubs.length,3);assert.ok(raw.response.hubs.every(h=>h.illustrative&&!inHazard([h.x,h.y])));
  assert.equal(raw.response.access.length,3);
  for(const approach of raw.response.access){
    const hub=raw.response.hubs.find(h=>h.id===approach.hubId);assert.deepEqual(approach.path[0],[hub.x,hub.y]);assert.deepEqual(approach.path.at(-1),approach.point);
    assert.ok(approach.length>=250);assert.ok(approach.status.includes('verification'));
    for(let i=1;i<approach.path.length;i++){
      const a=approach.path[i-1],b=approach.path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);assert.ok(length<21);
      for(let t=0;t<=4;t++)assert.equal(inHazard([a[0]+(b[0]-a[0])*t/4,a[1]+(b[1]-a[1])*t/4]),false);
    }
  }
});

test('fixed scenario totals remain consistent across all selectable arrival windows',()=>{
  const data={...raw,peopleSp:raw.peopleSp.map(c=>({c}))},set=raw.reference.peopleSteps.map(s=>s.site),operation=responseOperation(data,set);
  for(const arrival of [30,60,120]){
    const snapshot=responseAt(operation,arrival,arrival);assert.equal(snapshot.count+snapshot.missed,420);
    assert.ok(snapshot.first<=arrival);assert.ok(snapshot.access.length<=raw.response.access.length);
    assert.equal(snapshot.count,raw.reference.peopleFound);
  }
  assert.equal(RESPONSE_ASSUMPTIONS.animationSeconds,20);
});
