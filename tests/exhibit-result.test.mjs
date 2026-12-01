import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exhibitResult,EXHIBIT_RULES,manualHoursLabel,aresLeadLabel} from '../src/exhibit-result.js';

test('scripted result always keeps ARES at least four times the visitor score',()=>{
  const operation={times:Float64Array.from({length:268},(_,i)=>14+i/30)};
  for(let guessed=0;guessed<=420;guessed++){
    const result=exhibitResult(guessed,operation,18,60);
    assert.ok(result.aresCount>result.manualCount);assert.ok(result.aresCount>=result.manualCount*4);
    assert.ok(result.manualCount<=guessed);assert.equal(result.scripted,true);
  }
  assert.equal(exhibitResult(420,operation,18,60).manualCount,67);
});

test('visitor seconds convert to hours after arrival at the explicit exhibition scale',()=>{
  const result=exhibitResult(10,{times:[14,20,25,27]},18,60);
  assert.equal(result.seconds,18);assert.equal(result.manualHours,3);assert.equal(EXHIBIT_RULES.manualMinutesPerSecond,10);
  assert.equal(manualHoursLabel(result.manualHours),'≈ 3.0 hours');
  assert.equal(exhibitResult(10,{times:[14]},60,60).manualHours,7.5);
});

test('ARES time refers to completion of the displayed detection total before arrival',()=>{
  const result=exhibitResult(420,{times:[14,22,29,Infinity,61]},12,60);
  assert.equal(result.aresCount,3);assert.equal(result.leadMinutes,31);
  assert.equal(aresLeadLabel(result.leadMinutes),'≈ 31 minutes before arrival');
  assert.equal(aresLeadLabel(0),'By team arrival');
  assert.equal(aresLeadLabel(.3),'<1 minute before arrival');
  assert.throws(()=>exhibitResult(10,{times:[Infinity,61]},12,60));
});
