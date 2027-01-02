import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOrbitalTrial,analyzeOrbitalTrials} from '../src/workspaces/orbital-speed-investigation.js';
test('orbital investigation calculates initial energy and regime',()=>{
 const c=buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio:1}),e=buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio:Math.SQRT2}),h=buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio:1.6});
 assert.equal(c.regime,'circular');assert.ok(Math.abs(c.specificEnergy)<1e-10);assert.equal(e.regime,'parabolic');assert.ok(Math.abs(e.specificEnergy)<1e-10);assert.equal(h.regime,'hyperbolic');assert.ok(h.specificEnergy>0);
});
test('orbital investigation distinguishes elliptic states around circular speed',()=>{
 assert.equal(buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio:.8}).regime,'elliptical-slower');assert.equal(buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio:1.2}).regime,'elliptical-faster');
});
test('analysis detects comparable controlled trials and learning milestones',()=>{
 const trials=[.8,1,Math.SQRT2].map(speedRatio=>buildOrbitalTrial({centralMass:1,radiusAu:1,speedRatio})),a=analyzeOrbitalTrials(trials);
 assert.equal(a.hasComparison,true);assert.equal(a.hasCircular,true);assert.equal(a.hasBound,true);assert.equal(a.hasEscape,true);assert.match(a.message,/vₑ \/ v꜀ = √2/);assert.equal(analyzeOrbitalTrials([trials[0]]).hasComparison,false);
});
test('orbital investigation rejects invalid initial conditions',()=>assert.throws(()=>buildOrbitalTrial({centralMass:0,radiusAu:1,speedRatio:1}),RangeError));
