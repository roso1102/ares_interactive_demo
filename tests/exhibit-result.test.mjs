import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {guessScore} from '../src/guessing.js';
import {responseOperation} from '../src/response.js';
import {exhibitResult,EXHIBIT_RULES,visitorIdentification} from '../src/exhibit-result.js';

test('scripted result always keeps ARES at least four times the visitor score',()=>{
  const operation={times:Float64Array.from({length:268},(_,i)=>14+i/30)};
  for(let guessed=0;guessed<=420;guessed++){
    const result=exhibitResult(guessed,operation,60);
    assert.ok(result.aresCount>result.manualCount);assert.ok(result.aresCount>=result.manualCount*4);
    assert.ok(result.manualCount<=guessed);assert.equal(result.scripted,true);
  }
  assert.equal(exhibitResult(420,operation,60).manualCount,67);
});

test('map identification markers and final pop-up use exactly the same count',()=>{
  const guesses={count:420,found:new Uint8Array(420).fill(1)},operation={times:new Float64Array(396).fill(15)};
  const map=visitorIdentification(guesses,396),result=exhibitResult(guesses.count,operation,60);
  assert.equal(map.count,99);assert.equal(map.count,result.manualCount);assert.equal(map.found.reduce((a,b)=>a+b,0),result.manualCount);
  assert.ok(map.found.slice(300).some(Boolean));
  assert.equal(guesses.found.reduce((a,b)=>a+b,0),420);assert.equal(EXHIBIT_RULES.maxManualShare,.25);
  const sparse={count:3,found:Uint8Array.from([0,1,0,1,0,1])},identified=visitorIdentification(sparse,8);
  assert.deepEqual([...identified.found],[0,1,0,1,0,0]);assert.equal(identified.count,2);
});

test('final comparison contains only counts and excludes detections after arrival',()=>{
  const result=exhibitResult(420,{times:[14,22,29,Infinity,61]},60);
  assert.deepEqual(result,{manualCount:0,aresCount:3,scripted:true});
  assert.throws(()=>exhibitResult(10,{times:[Infinity,61]},60));
});

test('copying the ARES plan cannot produce a close visitor score or different map total',()=>{
  const raw=JSON.parse(fs.readFileSync(new URL('../public/data/wayanad.json',import.meta.url),'utf8'));
  const data={...raw,peopleSp:raw.peopleSp.map(c=>({c}))},set=raw.reference.peopleSteps.map(s=>s.site),before=JSON.stringify(data.people);
  const guesses=guessScore(data,set),operation=responseOperation(data,set),result=exhibitResult(guesses.count,operation,60),map=visitorIdentification(guesses,result.aresCount);
  assert.ok(result.aresCount>=map.count*4);assert.equal(map.count,result.manualCount);
  assert.equal(map.found.reduce((sum,v)=>sum+v,0),result.manualCount);assert.equal(JSON.stringify(data.people),before);
});
