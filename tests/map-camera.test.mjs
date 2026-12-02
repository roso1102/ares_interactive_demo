import {test} from 'node:test';
import assert from 'node:assert/strict';
import {viewportScale,overviewZoom,coverZoom,pinchCamera} from '../src/map-camera.js';

test('terrain fills both iPad orientations without distorting geographic scale',()=>{
  for(const [width,height] of [[834,900],[1194,580],[820,860],[1180,560],[375,500],[1920,740]]){
    const scale=viewportScale(width,6000,coverZoom(width,height)),side=scale*6000;
    assert.ok(side>=width-1e-9);assert.ok(side>=height-1e-9);
    const overview=viewportScale(width,6000,overviewZoom(width,height))*6000;
    assert.ok(overview<=width+1e-9);assert.ok(overview<=height+1e-9);
  }
});

test('pinch zoom and translation keep the same geographic point under the fingers',()=>{
  const input={width:1194,height:580,S:6000,startZoom:1,startDistance:100,distance:210,anchor:[400,-300],midpoint:[540,260]};
  const camera=pinchCamera(input),scale=viewportScale(input.width,input.S,camera.zoom);
  const pixel=[input.width/2+(input.anchor[0]-camera.center[0])*scale,input.height/2-(input.anchor[1]-camera.center[1])*scale];
  assert.ok(Math.abs(pixel[0]-input.midpoint[0])<1e-9);assert.ok(Math.abs(pixel[1]-input.midpoint[1])<1e-9);
  assert.equal(camera.zoom,2.1);
  assert.equal(pinchCamera({...input,distance:100000}).zoom,8);
  assert.equal(pinchCamera({...input,distance:0}).zoom,overviewZoom(input.width,input.height));
});
