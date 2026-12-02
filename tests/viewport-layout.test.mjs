import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isLandscapeTablet,landscapeMapZoom} from '../src/viewport-layout.js';

test('iPad landscape stays in the dedicated layout with Safari browser bars or desktop-width touch mode',()=>{
  for(const [width,height,coarse] of [[1194,834,false],[1194,700,false],[1180,650,false],[1024,600,false],[1366,720,true]])assert.ok(isLandscapeTablet(width,height,coarse));
  assert.equal(isLandscapeTablet(834,1194,true),false);
  assert.equal(isLandscapeTablet(1920,1080,false),false);
  assert.equal(isLandscapeTablet(1366,720,false),false);
});

test('landscape camera fills the map while framing a readable valley extent',()=>{
  for(const [width,height] of [[900,650],[820,520],[740,470]]){
    const zoom=landscapeMapZoom(width,height,6000),scale=width*zoom/6000;
    assert.ok(6000*scale>=width);assert.ok(6000*scale>=height);
    assert.ok(height/scale<=3200+1e-8);
    assert.ok(height/scale>=3000);
  }
});
