import test from 'node:test';import assert from 'node:assert/strict';import{accelerations,totalEnergy,momentum}from'../src/physics/gravity.js';
const pair=[{mass:2,x:-1,y:0,vx:0,vy:0},{mass:1,x:1,y:0,vx:0,vy:0}];
test('two-body acceleration points toward the other body',()=>{const a=accelerations(pair,1,0);assert.ok(a[0].x>0);assert.ok(a[1].x<0);});
test('pair forces conserve mass-weighted acceleration momentum',()=>{const a=accelerations(pair,1,.5);assert.ok(Math.abs(2*a[0].x+a[1].x)<1e-12);});
test('energy and momentum diagnostics are finite',()=>{const e=totalEnergy(pair),p=momentum(pair);assert.ok(Number.isFinite(e.total));assert.equal(p.x,0);});
test('zero separation remains finite with softening',()=>{const a=accelerations([{mass:1,x:0,y:0},{mass:1,x:0,y:0}],1,1);assert.ok(a.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)));});