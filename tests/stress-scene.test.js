import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStressScene} from '../src/performance/stress-scene.js';
test('builds the requested deterministic stress scene',()=>{
 const scene=buildStressScene(50);
 assert.equal(scene.bodies.length,50);
 assert.equal(scene.G,.1);
 assert.equal(scene.softening,.1);
 assert.equal(scene.bodies[0].id,'stress-1');
 assert.equal(scene.bodies[49].id,'stress-50');
 assert.deepEqual(scene.bodies,buildStressScene(50).bodies);
});
test('keeps synthetic bodies finite and uniquely identified',()=>{
 const bodies=buildStressScene(250).bodies;
 assert.equal(new Set(bodies.map(body=>body.id)).size,250);
 for(const body of bodies)for(const key of ['mass','x','y','z','vx','vy','vz','radius'])assert.ok(Number.isFinite(body[key]));
});
test('rejects unsafe or invalid body counts',()=>{
 for(const count of [0,1,501,1.5,NaN,'50'])assert.throws(()=>buildStressScene(count),RangeError);
});
