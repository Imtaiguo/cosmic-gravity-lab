import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSolarSystemFromOrbitalElements,ephemerisPlanetNames} from '../src/ephemeris/orbital-elements.js';
test('calculates the Sun and all eight planets without external files',()=>{
 const data=buildSolarSystemFromOrbitalElements('2026-12-31');
 assert.equal(data.bodies.length,9);
 assert.deepEqual(data.bodies.map(b=>b.name),ephemerisPlanetNames);
});
test('returns finite 3D positions and velocities in AU and AU/year',()=>{
 const {bodies}=buildSolarSystemFromOrbitalElements('2026-12-31');
 for(const b of bodies)for(const k of ['x','y','z','vx','vy','vz'])assert.ok(Number.isFinite(b[k]),b.id+' '+k);
 const earth=bodies.find(b=>b.id==='earth');
 const r=Math.hypot(earth.x,earth.y,earth.z);
 assert.ok(r>.9&&r<1.1);
});
test('rejects dates outside the supported approximation interval',()=>{
 assert.throws(()=>buildSolarSystemFromOrbitalElements('2200-01-01'),/适用于约 1800—2050/);
});
test('returns an approximately barycentric initial state',()=>{
 const {bodies}=buildSolarSystemFromOrbitalElements('2026-12-31');
 for(const k of ['x','y','z','vx','vy','vz']){
  const sum=bodies.reduce((s,b)=>s+b.mass*b[k],0);
  assert.ok(Math.abs(sum)<1e-10,k+' residual '+sum);
 }
});
