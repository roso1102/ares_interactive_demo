import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guessScore} from '../src/guessing.js';

test('guess circles include boundary points, exclude outsiders and deduplicate overlaps',()=>{
  const data={radius:5,sites:[[0,0],[5,0]],people:{n:5,x:[0,3,5,10,11],y:[0,4,0,0,0]}};
  const before=JSON.stringify(data.people);
  assert.deepEqual([...guessScore(data,[0]).found],[1,1,1,0,0]);
  const result=guessScore(data,[0,1,0]);
  assert.deepEqual([...result.found],[1,1,1,1,0]);
  assert.equal(result.count,4);assert.equal(result.missed,1);
  assert.equal(JSON.stringify(data.people),before);
});

test('guesses have no dependency on physical detection lists or simulation time',()=>{
  const data={radius:10,sites:[[0,0]],people:{n:2,x:[2,20],y:[0,0]},peopleSp:[{c:[]}]};
  assert.equal(guessScore(data,[0]).count,1);
  data.peopleSp[0].c=[1];
  assert.equal(guessScore(data,[0]).count,1);
  assert.equal(guessScore(data,[]).count,0);
});

test('all matches use the disclosed guess radius, independently of the wider aerial footprint',()=>{
  const data={guessRadius:125,radius:275,sites:[[0,0],[125,0]],people:{n:5,x:[0,75,125,125.001,250],y:[0,100,0,0,0]}};
  assert.deepEqual([...guessScore(data,[0]).found],[1,1,1,0,0]);
  assert.equal(guessScore(data,[0,1,0]).count,5);
});
