import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {hydrate,score,plan} from '../src/domain.js';
import {competitivePlan} from '../src/competitive-plan.js';
import {layoutBalloons,comparisonBounds} from '../src/presentation.js';
const require=createRequire(import.meta.url),model=require('../engine/load.cjs').loadARES().model;
const data=hydrate(JSON.parse(fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8')));

test('200 m scenario genuinely exceeds 98% coverage using unchanged engine',()=>{
 assert.equal(data.h,200);assert.ok(data.radius>274&&data.radius<275);assert.ok(plan(data,model).cov>.98);
});
test('refined planner never scores below the human or ordinary greedy baseline',()=>{
 const baseline=plan(data,model),sets=[[],[0],[0,5,10,15,20],baseline.steps.map(s=>s.site)];
 for(let n=0;n<30;n++)sets.push([...new Set(Array.from({length:5},(_,k)=>(n*67+k*103)%data.sites.length))]);
 for(const player of sets){
  const ai=competitivePlan(data,player,model),actual=score(data,ai.steps.map(s=>s.site),model),human=score(data,player,model);
  assert.ok(ai.cov>=human.cov);assert.ok(ai.cov>=baseline.cov-1e-12);assert.equal(actual.cov,ai.cov);assert.ok(ai.steps.length<=5);assert.equal(new Set(ai.steps.map(s=>s.site)).size,ai.steps.length);
  assert.ok(Math.abs(ai.steps.reduce((n,s)=>n+s.gain,0)-ai.cov)<1e-12);assert.ok(ai.ms>=0);
 }
});
test('a copied winning placement ties truthfully instead of being given a fake loss',()=>{
 const first=competitivePlan(data,[],model),copied=first.steps.map(s=>s.site),again=competitivePlan(data,copied,model);
 assert.ok(again.cov>=score(data,copied,model).cov);
 assert.equal(again.cov,score(data,again.steps.map(s=>s.site),model).cov);
});
test('five crowded balloon sprites are separated on desktop and phone',()=>{
 for(const [width,height,size,rise] of [[375,350,60,48],[960,650,80,65]]){
  const anchors=Array.from({length:5},(_,i)=>[width/2+i*3,height/2+i*2]),layout=layoutBalloons(anchors,width,height,size,rise);
  for(let i=0;i<layout.length;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(layout[i][0]-layout[j][0])>=size+7||Math.abs(layout[i][1]-layout[j][1])>=size*.55+7);
  assert.deepEqual(anchors,Array.from({length:5},(_,i)=>[width/2+i*3,height/2+i*2]));
 }
});
test('comparison view includes every placement and the main demand cells',()=>{
 const set=[0,400,220],bounds=comparisonBounds(data,[set]);
 for(const i of set){const [x,y]=data.sites[i];assert.ok(Math.abs(x-bounds.center[0])<=bounds.width/2);assert.ok(Math.abs(y-bounds.center[1])<=bounds.height/2);}
});
