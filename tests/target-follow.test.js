import test from 'node:test';
import assert from 'node:assert/strict';
import { TargetFollowController } from '../src/view/target-follow.js';

const body=(id,x,y=0,z=0)=>({id,x,y,z});

test('follows the exact live body position after the initial camera transition',()=>{
  const controller=new TargetFollowController();
  controller.lock(body('earth',1,2,3),{x:0,y:0,z:0},10,2);
  const first=controller.update([body('earth',4,5,6)],10);
  assert.equal(first.lost,false);
  assert.deepEqual(first.target,{x:4,y:5,z:6});
  assert.equal(first.distance,2);
});

test('smoothly transitions camera center and distance when locking a new target',()=>{
  const controller=new TargetFollowController();
  controller.lock(body('earth',0,0,0),{x:0,y:0,z:0},20,2);
  controller.update([body('earth',0,0,0)],5);
  const previous={x:0,y:0,z:0};
  controller.lock(body('mars',10,0,0),previous,2,8);
  const first=controller.update([body('mars',10,0,0)],0.05);
  assert.ok(first.target.x>0 && first.target.x<10);
  assert.ok(first.distance>2 && first.distance<8);
  const settled=controller.update([body('mars',12,0,0)],10);
  assert.deepEqual(settled.target,{x:12,y:0,z:0});
  assert.equal(settled.distance,8);
});

test('reports a missing target and clears the lock safely',()=>{
  const controller=new TargetFollowController();
  controller.lock(body('earth',1,2,3),{x:2,y:3,z:4},10,5);
  const result=controller.update([],0.016);
  assert.equal(result.lost,true);
  assert.equal(controller.activeTargetId,null);
  assert.deepEqual(controller.clear().target,result.target);
});

test('supports camera zoom changes while following',()=>{
  const controller=new TargetFollowController();
  controller.lock(body('earth',0,0,0),{x:0,y:0,z:0},10,2);
  controller.setDistance(4);
  assert.equal(controller.update([body('earth',1,0,0)],0.016).distance,4);
});

test('restores follow state across temporary scene changes',()=>{
  const original=new TargetFollowController();
  original.lock(body('earth',1,2,3),{x:2,y:3,z:4},10,5);
  original.update([body('earth',2,3,4)],0.1);
  const restored=new TargetFollowController();
  restored.restore(original.snapshot());
  assert.equal(restored.activeTargetId,'earth');
  assert.deepEqual(restored.update([body('earth',3,4,5)],0),{lost:false,target:original.update([body('earth',3,4,5)],0).target,distance:original.snapshot().currentDistance});
});
