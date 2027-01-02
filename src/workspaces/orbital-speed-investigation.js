import { calculateCircularOrbitalVelocity, classifyCircularOrbitRegime } from '../experiments/circular-orbit-velocity.js';
const MAX_TRIALS=10;
const LABELS={circular:'圆轨道','elliptical-slower':'椭圆轨道（远地点出发）','elliptical-faster':'椭圆轨道（近地点出发）',parabolic:'抛物线临界',hyperbolic:'双曲线轨道'};
export function buildOrbitalTrial({centralMass,radiusAu,speedRatio,satelliteMass=3e-6,G=4*Math.PI*Math.PI}={}) {
 if(![centralMass,radiusAu,speedRatio,satelliteMass,G].every(Number.isFinite)||centralMass<=0||radiusAu<=0||speedRatio<=0||satelliteMass<=0||G<=0) throw new RangeError('轨道实验参数必须为有限正数');
 const theory=calculateCircularOrbitalVelocity({centralMass,satelliteMass,radiusAu,G});
 const initialSpeed=theory.circularSpeedAuPerYear*speedRatio;
 const specificEnergy=initialSpeed**2/2-theory.mu/radiusAu;
 const regime=classifyCircularOrbitRegime(speedRatio,5e-5);
 return {centralMass,radiusAu,speedRatio,initialSpeed,circularSpeed:theory.circularSpeedAuPerYear,escapeSpeed:theory.escapeSpeedAuPerYear,specificEnergy,regime,label:LABELS[regime]};
}
export function analyzeOrbitalTrials(trials) {
 const valid=Array.isArray(trials)?trials:[];
 const hasComparison=valid.some((t,i)=>valid.some((o,j)=>j!==i&&Math.abs(o.centralMass-t.centralMass)<1e-9&&Math.abs(o.radiusAu-t.radiusAu)<1e-9&&Math.abs(o.speedRatio-t.speedRatio)>1e-4));
 const regimes=new Set(valid.map(t=>t.regime));
 return {hasComparison,hasCircular:regimes.has('circular'),hasBound:regimes.has('elliptical-slower')||regimes.has('elliptical-faster'),hasEscape:regimes.has('parabolic')||regimes.has('hyperbolic'),message:hasComparison?'在相同中心质量与初始半径下改变切向速度，轨道状态随速度比例改变；圆轨道与逃逸临界之间满足 vₑ / v꜀ = √2。':'先记录至少两组中心质量和初始半径相同、但切向速度不同的实验，再比较速度如何改变轨道。'};
}
export function initOrbitalSpeedInvestigation({$}) {
 let trials=[];
 const render=()=>{
  $('orbital-trial-rows').innerHTML=trials.length?trials.map((t,i)=>'<tr><td>'+(i+1)+'</td><td>'+t.speedRatio.toFixed(3)+'×</td><td>'+t.label+'</td><td>'+t.specificEnergy.toFixed(5)+'</td></tr>').join(''):'<tr><td colspan="4">尚无实验记录。应用一组初始条件后，这里会保存实验结果。</td></tr>';
  const a=analyzeOrbitalTrials(trials);
  $('orbital-investigation-analysis').textContent=a.message;
  $('orbital-task-circular').dataset.complete=String(a.hasCircular);
  $('orbital-task-bound').dataset.complete=String(a.hasBound);
  $('orbital-task-escape').dataset.complete=String(a.hasEscape);
  $('orbital-trial-count').textContent=trials.length+' / '+MAX_TRIALS;
 };
 const record=params=>{const t=buildOrbitalTrial(params);trials=[...trials,t].slice(-MAX_TRIALS);render();return t;};
 $('orbital-clear-records').onclick=()=>{trials=[];render();};
 render();
 return {record,getTrials:()=>trials.slice()};
}
