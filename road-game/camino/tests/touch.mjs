import {touchInput} from '../touch.ts';
import assert from 'node:assert/strict';
const t=touchInput();
for(let width of [360,844]){
 t.begin(1,27,200,0,0);
 assert.equal(t.direction(110,width),0);assert.equal(t.direction(150,width),-1);
 t.begin(2,width-100,250,160,0);assert.equal(t.end(2,223),'jump');assert.equal(t.direction(230,width),-1);
 t.move(1,width-55,200,width,false);assert.equal(t.direction(240,width),1);
 assert.equal(t.end(1,260),undefined);assert.equal(t.direction(261,width),0);
 t.begin(3,140,55,280,1);assert.equal(t.move(3,140,120,width,true),'action');assert.equal(t.end(3,320),'release');
 t.begin(4,80,80,340,1);assert.deepEqual(t.move(4,180,90,width,true),{dx:100,origin:1});assert.equal(t.end(4,400),undefined);
 t.begin(5,width-5,20,400,1);t.reset();assert.equal(t.direction(620,width),0)
}
console.log('Touch steering, tap, multi-pointer jump, drag, down, reset passed')

// A finger resting on the painting is not a steering command. Dragging
// right on the left half of the screen must still move right.
for(const x of [48,280]){
 t.begin(6,x,140,0,0,true)
 assert.equal(t.direction(3000,393),0)
 for(const dx of [8,24,0,-21]){
  t.move(6,x+dx,140,393,false)
  assert.equal(t.direction(3200,393),Math.abs(dx)>14?Math.sign(dx):0)
 }
 t.cancel(6)
 assert.equal(t.direction(3400,393),0)
}
