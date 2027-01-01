import { GravitySystem } from './physics/system.js';
import { scenes } from './scenes.js';
import { FREE_EXPLORATION_SCENE_KEYS, getFreeExplorationScenes, getWorkspaceScenes, resolveStartupScene } from './workspaces/scene-policy.js';
import { resolveSceneTransition } from './workspaces/scene-transition.js';
import { resolveWorkspaceContext } from './workspaces/context.js';
import { initSolarSystemWorkspace } from './workspaces/solar-system.js';
import { initKeplerWorkspace } from './workspaces/kepler.js';
import { initFreeExplorationWorkspace } from './workspaces/explore.js';
import { buildSolarSystemFromOrbitalElements } from './ephemeris/orbital-elements.js';
import { nextViewMode } from './view/mode.js';
import { zoom2DScale } from './view/zoom.js';
import { sortBodiesByDepth } from './view/depth.js';
import { parseSavedScene } from './scenes/saved-scene.js';
import { isValidSceneSnapshot } from './workspaces/scene-io.js';
import { RollingFrameMetrics } from './performance/frame-metrics.js';
import { createPlaybackState } from './state/playback-state.js';
import { createSceneRuntimeState } from './state/scene-runtime-state.js';
import { createInitialSceneState } from './state/initial-scene-state.js';
import { createSimulationTimeState, cloneSimulationTimeState, restoreSimulationTimeState, simulationDateAtTime, simulationTimeAtDate } from './state/simulation-time-state.js';
import { createKeplerExperimentState } from './state/kepler-experiment-state.js';
import { buildStressScene } from './performance/stress-scene.js';
import { buildPlanetaryReadout } from './data/planetary-data.js';
import { TargetFollowController } from './view/target-follow.js';
import { rebuildSimulationAtTime, playbackAccumulatorDelta, playbackStepSize, consumePlaybackSteps } from './view/time-control.js';
import { buildKeplerInitialState, buildKeplerStateFromElements, calculateKeplerElements, calculateKeplerConicGuide, calculateKeplerViewTransform, KEPLER_ORBIT_LABELS } from './experiments/kepler-first-law.js';
import { buildEqualTimeSectors, calculateInstantaneousArealVelocity } from './experiments/kepler-second-law.js';
const queryScene=new URLSearchParams(window.location.search).get('scene');
const requestedScene=queryScene||document.body.dataset.defaultScene||null;
const { workspaceMode } = resolveWorkspaceContext({
 requestedScene,
 declaredWorkspace: document.body.dataset.workspace
});
const $=id=>document.getElementById(id),canvas=$('universe'),ctx=canvas.getContext('2d');
const playbackState=createPlaybackState();
const sceneRuntime=createSceneRuntimeState();
const initialSceneState=createInitialSceneState();
let system,selectedId=null,trails=new Map(),lastFrame=0,frameCount=0,fpsStamp=0,camera={x:0,y:0,scale:1.35},bodySizeScale=1.35,camera3d={targetId:null,target:{x:0,y:0,z:0},distance:55},drag=null,viewMode='2d',orbit={yaw:0,pitch:.28},solarRenderer=null,solarRendererPromise=null;
const simulationTime=createSimulationTimeState();
let dt=.008,stressRestore=null;
const keplerState=createKeplerExperimentState();
const movementKeys=new Set();const targetFollow=new TargetFollowController();const maxFrame=.05,palette=['#7ec8ff','#ffd166','#e6a3ff','#ff9478','#78dfbd'],format=n=>Number.isFinite(n)?n.toExponential(3):'—';
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2200);}
async function ensureSolarRenderer(){if(solarRenderer)return solarRenderer;if(!solarRendererPromise){solarRendererPromise=(async()=>{const {SolarSystemRenderer}=await import('./render/solar-system-3d.js');const renderer=new SolarSystemRenderer($('webgl-stage'),progress=>{const overlay=$('webgl-loading');if(!overlay)return;if(progress.completed<progress.total){overlay.textContent='正在后台加载行星纹理 '+progress.completed+'/'+progress.total+(progress.failed.length?' · '+progress.failed.length+' 张不可用':'');}else{overlay.textContent=progress.failed.length?'三维场景已就绪 · '+progress.failed.length+' 张纹理使用备用材质':'三维场景已就绪';}});solarRenderer=renderer;return renderer;})();}return solarRendererPromise;}
function activate3D(){viewMode='3d';const wrap=$('canvas-wrap'),overlay=$('webgl-loading');wrap.classList.add('webgl-active');if(solarRenderer?.ready){wrap.classList.add('webgl-ready');overlay.classList.add('loaded');draw();return;}wrap.classList.remove('webgl-ready');overlay.classList.remove('loaded');overlay.textContent='正在启动三维场景…';ensureSolarRenderer().then(()=>{wrap.classList.add('webgl-ready');overlay.classList.add('loaded');draw();}).catch(error=>{solarRendererPromise=null;console.error(error);viewMode='2d';wrap.classList.remove('webgl-active','webgl-ready');$('view-mode').textContent='切换 3D';toast('3D 启动失败：'+(error?.message||'未知错误')+'；已退回二维视图');draw();});}
function deactivate3D(){if(targetFollow.activeTargetId)unlockTargetFollow({message:false});viewMode='2d';$('canvas-wrap').classList.remove('webgl-active','webgl-ready');}
function cameraTarget(){if(camera3d.targetId){const b=system?.bodies.find(x=>x.id===camera3d.targetId);if(b)return{x:b.x,y:b.y,z:b.z||0};}return camera3d.target;}
function targetDistanceFor(body){const radius=({sun:.16,mercury:.018,venus:.026,earth:.028,mars:.021,jupiter:.105,saturn:.092,uranus:.046,neptune:.044}[body?.id]||.08);return Math.max(.12,radius*8);}
function lockTarget(id=selectedId){const body=system?.bodies.find(item=>item.id===id);if(!body)return toast('目标天体不存在，请重新选择');const current=cameraTarget();targetFollow.lock(body,current,camera3d.distance,targetDistanceFor(body));camera3d.targetId=null;activate3D();$('view-mode').textContent='切换 2D';renderTargetFollowUI();toast('正在平滑锁定并跟随：'+body.name);}
function unlockTargetFollow({message=true}={}){if(!targetFollow.activeTargetId)return;const state=targetFollow.clear();camera3d.target={...state.target};camera3d.targetId=null;renderTargetFollowUI();if(message)toast('已解除目标跟随，进入自由观察');}
function updateTargetFollow(elapsed){if(!targetFollow.activeTargetId)return;const state=targetFollow.update(system?.bodies||[],elapsed);if(!state)return;camera3d.target={...state.target};camera3d.distance=state.distance;if(state.lost){camera3d.targetId=null;renderTargetFollowUI();toast('跟随目标已不存在，已自动解除锁定');}}
function cameraBasis(){const yaw=orbit.yaw,pitch=orbit.pitch,sp=Math.sin(pitch),cp=Math.cos(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);return{right:{x:-cy,y:-sy,z:0},forward:{x:-sy*cp,y:cy*cp,z:-sp},up:{x:-sy*sp,y:cy*sp,z:cp}};}
function updateCameraMovement(elapsed){
 if(viewMode!=='3d'||!solarRenderer||!movementKeys.size)return;
 const basis=cameraBasis();let forward=0,strafe=0,vertical=0;
 if(movementKeys.has('KeyW'))forward++;
 if(movementKeys.has('KeyS'))forward--;
 if(movementKeys.has('KeyD'))strafe++;
 if(movementKeys.has('KeyA'))strafe--;
 if(movementKeys.has('Space'))vertical++;
 if(movementKeys.has('KeyC'))vertical--;
 if(!forward&&!strafe&&!vertical)return;
 unlockTargetFollow({message:false});
 const direction={x:basis.forward.x*forward+basis.right.x*strafe,y:basis.forward.y*forward+basis.right.y*strafe,z:basis.forward.z*forward+basis.right.z*strafe+vertical};
 const length=Math.hypot(direction.x,direction.y,direction.z)||1;
 const fast=movementKeys.has('ShiftLeft')||movementKeys.has('ShiftRight');
 const slow=movementKeys.has('AltLeft')||movementKeys.has('AltRight');
 const speed=Math.max(.0005,camera3d.distance*.12)*(fast ? 3 : slow ? 0.25 : 1);
 const target=cameraTarget();camera3d.targetId=null;
 camera3d.target={x:target.x+direction.x/length*speed*elapsed,y:target.y+direction.y/length*speed*elapsed,z:target.z+direction.z/length*speed*elapsed};
}
function worldToScreen(x,y,z=0){if(viewMode==='2d')return{x:canvas.width/2+(x-camera.x)*camera.scale,y:canvas.height/2+(y-camera.y)*camera.scale};const t=cameraTarget(),r={x:x-t.x,y:y-t.y,z:z-t.z},b=cameraBasis(),depth=camera3d.distance+r.x*b.forward.x+r.y*b.forward.y+r.z*b.forward.z,side=r.x*b.right.x+r.y*b.right.y+r.z*b.right.z,vertical=r.x*b.up.x+r.y*b.up.y+r.z*b.up.z,focal=Math.min(canvas.width,canvas.height)*.92;return{x:canvas.width/2+focal*side/Math.max(.0001,depth),y:canvas.height/2-focal*vertical/Math.max(.0001,depth),depth,focal,visible:depth>camera3d.distance*.002};}
function screenToWorld(x,y){return{x:(x-canvas.width/2)/camera.scale+camera.x,y:(y-canvas.height/2)/camera.scale+camera.y,z:0};}
function fitKeplerFirstLawView(){if(sceneRuntime.activeScene!=='kepler'||viewMode!=='2d'||!system||!canvas.width||!canvas.height)return;const central=system.bodies.find(body=>body.id==='central-star');if(!central)return;try{const elements=calculateKeplerElements(system.bodies,system.G);camera=calculateKeplerViewTransform(elements,central,canvas.width,canvas.height);}catch(error){console.warn('Kepler view fitting skipped:',error);}}
function resize(){const r=$('canvas-wrap').getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);fitKeplerFirstLawView();draw();}
function seedStars(){let seed=127;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};return Array.from({length:170},()=>({x:rand(),y:rand(),r:rand()*1.15+.2,a:rand()*.45+.08}));}const stars=seedStars();
const frameMetrics=new RollingFrameMetrics(120);
function loadScene(key){const transition=resolveSceneTransition(key,scenes);if(!transition)throw new RangeError('Unknown scene: '+key);if(key!=='solar')simulationTime.epoch=null;targetFollow.clear();camera3d.targetId=null;if(stressRestore){stressRestore=null;$('stress-start').disabled=false;$('stress-restore').disabled=true;$('stress-status').textContent='已退出压力测试。';}if(transition.type==='solar-system'){loadOrbitalScene();return;}if(transition.type==='kepler-first-law'){loadKeplerLab();return;}if(transition.type==='kepler-second-law'){loadKeplerSecondLaw();return;}$('speed-control').max='10';if(Number($('speed-control').value)>10){$('speed-control').value='10';$('speed-value').textContent='10.0×';}const s=transition.scene;$('kepler-lab-panel').hidden=true;$('kepler-second-law-panel').hidden=true;['g-control','soft-control','collision-control'].forEach(id=>$(id).disabled=false);sceneRuntime.activeScene=key;dt=.008;deactivate3D();$('view-mode').textContent='切换 3D';$('g-control').min='.1';$('g-control').max='2.5';$('g-control').step='.05';$('soft-control').min='.2';$('soft-control').max='8';$('soft-control').step='.1';system=new GravitySystem({bodies:s.bodies,G:s.G,softening:s.softening,collision:true});initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;$('target-time').value='0';selectedId=system.bodies[0]?.id||null;playbackState.running=false;trails.clear();camera={x:0,y:0,scale:1.35};bodySizeScale=1.35;$('scene-description').textContent=s.description;$('g-control').value=s.G;$('soft-control').value=s.softening;$('collision-control').checked=true;$('g-value').textContent=s.G.toFixed(2);$('soft-value').textContent=s.softening.toFixed(1);$('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');renderSceneList();renderBodyList();renderInspector();updateMetrics();draw();}
function renderKeplerReadout(){
 const panel=$('kepler-lab-panel');if(!panel)return;
 panel.hidden=sceneRuntime.activeScene!=='kepler';
 if(sceneRuntime.activeScene!=='kepler')return;
 if(!system.bodies.some(body=>body.id==='central-star')||!system.bodies.some(body=>body.id==='test-planet')){['kepler-orbit-type','kepler-eccentricity','kepler-semi-major','kepler-periapsis','kepler-apoapsis','kepler-period','kepler-current-speed','kepler-energy'].forEach(id=>$(id).textContent='—');return;}
 const elements=calculateKeplerElements(system.bodies,system.G);
 const number=(value,digits=3)=>Number.isFinite(value)?value.toFixed(digits):'—';
 $('kepler-orbit-type').textContent=KEPLER_ORBIT_LABELS[elements.type];
 $('kepler-eccentricity').textContent=number(elements.eccentricity,5);
 $('kepler-semi-major').textContent=elements.semiMajorAxis===null?'无穷大':number(elements.semiMajorAxis,4)+' AU';
 $('kepler-periapsis').textContent=number(elements.periapsis,4)+' AU';
 $('kepler-apoapsis').textContent=elements.apoapsis===null?'不存在':number(elements.apoapsis,4)+' AU';
 $('kepler-period').textContent=elements.periodYears===null?'不构成闭合周期':number(elements.periodYears,4)+' 年';
 $('kepler-current-speed').textContent=number(elements.speed,4)+' AU/年';
 $('kepler-energy').textContent=number(elements.specificEnergy,6)+' AU²/年²';
}
function loadKeplerLab({semiMajorAxisAu=keplerState.firstLaw.semiMajorAxisAu,eccentricity=keplerState.firstLaw.eccentricity,orientationDeg=keplerState.firstLaw.orientationDeg,periapsisAu=keplerState.firstLaw.periapsisAu}={}){
 $('speed-control').max='100';
 keplerState.firstLaw={semiMajorAxisAu:Number(semiMajorAxisAu),eccentricity:Number(eccentricity),orientationDeg:Number(orientationDeg),periapsisAu:Number(periapsisAu)};
 keplerState.previewGuide=null;const previewStatus=$('kepler-preview-status');if(previewStatus){previewStatus.hidden=true;previewStatus.textContent='';}
 const state=buildKeplerStateFromElements(keplerState.firstLaw);
 setRunning(false);simulationTime.epoch=null;targetFollow.clear();camera3d.targetId=null;
 if(viewMode==='3d')deactivate3D();
 viewMode='2d';$('view-mode').textContent='切换 3D';
 sceneRuntime.activeScene='kepler';$('kepler-second-law-panel').hidden=true;system=new GravitySystem(state);initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;
 dt=1/2400;playbackState.accumulator=0;trails.clear();$('trail-control').checked=true;configureKeplerTrailSampling();recordTrails(system.bodies,system.time,{force:true});selectedId='test-planet';lastBodyCount=system.bodies.length;
 camera={x:0,y:0,scale:1};bodySizeScale=1.35;fitKeplerFirstLawView();
 $('kepler-lab-panel').hidden=false;$('kepler-second-law-panel').hidden=true;
 $('kepler-semi-major-input').value=Math.abs(keplerState.firstLaw.eccentricity-1)<1e-8?'':keplerState.firstLaw.semiMajorAxisAu;$('kepler-semi-major-input').placeholder=Math.abs(keplerState.firstLaw.eccentricity-1)<1e-8?'∞（抛物线轨道）':'AU';$('kepler-eccentricity-input').value=keplerState.firstLaw.eccentricity;$('kepler-orientation-input').value=keplerState.firstLaw.orientationDeg;$('kepler-periapsis-input').value=keplerState.firstLaw.periapsisAu;
 $('kepler-semi-major-input').disabled=Math.abs(keplerState.firstLaw.eccentricity-1)<1e-8;$('kepler-periapsis-field').hidden=Math.abs(keplerState.firstLaw.eccentricity-1)>=1e-8;
 $('g-control').disabled=true;$('soft-control').disabled=true;$('collision-control').disabled=true;
 $('g-control').value=state.G;$('g-value').textContent=state.G.toFixed(2);$('soft-control').value=0;$('soft-value').textContent='0';$('collision-control').checked=false;
 $('scene-description').textContent='开普勒第一定律实验 · 双体牛顿引力 · AU / 年 / 太阳质量';
 $('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');
 renderSceneList();renderBodyList();renderInspector();updateMetrics();draw();
}
function refreshKeplerPreview(){
 if(sceneRuntime.activeScene!=='kepler')return;
 const eccentricity=Number($('kepler-eccentricity-input').value);
 const rawA=$('kepler-semi-major-input').value;
 const semiMajorAxisAu=rawA.trim()===''?0:Number(rawA);
 const parameters={semiMajorAxisAu,eccentricity,orientationDeg:Number($('kepler-orientation-input').value),periapsisAu:Number($('kepler-periapsis-input').value)};
 const status=$('kepler-preview-status');
 try{
  const previewState=buildKeplerStateFromElements(parameters);
  const elements=calculateKeplerElements(previewState.bodies,previewState.G);
  keplerState.previewGuide=calculateKeplerConicGuide(elements);
  const central=system.bodies.find(body=>body.id==='central-star');
  if(central&&canvas.width&&canvas.height)camera=calculateKeplerViewTransform(elements,central,canvas.width,canvas.height);
  if(status){status.hidden=false;status.dataset.state='valid';status.textContent='轨道预览已更新 · 当前模拟尚未改变';}
 }catch(error){
  keplerState.previewGuide=null;
  if(status){status.hidden=false;status.dataset.state='invalid';status.textContent='暂时无法预览：'+(error?.message||'请检查轨道参数');}
 }
 draw();
}
function applyKeplerControls(){
 try{loadKeplerLab({semiMajorAxisAu:Number($('kepler-semi-major-input').value),eccentricity:Number($('kepler-eccentricity-input').value),orientationDeg:Number($('kepler-orientation-input').value),periapsisAu:Number($('kepler-periapsis-input').value)});toast('已根据轨道要素重建真实物理初始状态');}
 catch(error){toast('轨道参数无效：'+(error?.message||'请检查输入'));console.error(error);}
}
function currentKeplerRelativePoint(){
 const central=system?.bodies.find(body=>body.id==='central-star'),satellite=system?.bodies.find(body=>body.id==='test-planet');
 if(!central||!satellite)return null;
 return{time:system.time,x:satellite.x-central.x,y:satellite.y-central.y};
}
function keplerSecondLawViewScale(){
 // The experiment starts at apoapsis: its tangential speed is below the
 // local circular speed, so the initial radius is the orbit's maximum radius.
 const maximumOrbitRadius=keplerState.secondLaw.experiment.radiusAu;
 return Math.max(8,Math.min(140,Math.min(canvas.width||1000,canvas.height||700)*.42/maximumOrbitRadius));
}
function resetKeplerSweepHistory(startTime=system.time){
 const point=currentKeplerRelativePoint();
 if(!point){keplerState.secondLaw.sweepHistory=[];keplerState.secondLaw.sectorDuration=0;return;}
 const elements=calculateKeplerElements(system.bodies,system.G);
 keplerState.secondLaw.sweepStartTime=startTime;
 keplerState.secondLaw.sectorDuration=elements.periodYears?elements.periodYears/8:0;
 keplerState.secondLaw.theoreticalArealVelocity=calculateInstantaneousArealVelocity(system.bodies);
 keplerState.secondLaw.sweepHistory=[point];
}
function recordKeplerSweepPoint(){
 if(sceneRuntime.activeScene!=='kepler2')return;
 const point=currentKeplerRelativePoint();
 if(!point)return;
 const previous=keplerState.secondLaw.sweepHistory[keplerState.secondLaw.sweepHistory.length-1];
 if(previous&&point.time<=previous.time+1e-14)return;
 keplerState.secondLaw.sweepHistory.push(point);
 const cutoff=system.time-keplerState.secondLaw.sectorDuration*9.25;
 while(keplerState.secondLaw.sweepHistory.length>2&&keplerState.secondLaw.sweepHistory[1].time<cutoff)keplerState.secondLaw.sweepHistory.shift();
}
function renderKeplerSecondLawReadout(){
 const panel=$('kepler-second-law-panel');if(!panel)return;
 panel.hidden=sceneRuntime.activeScene!=='kepler2';
 if(sceneRuntime.activeScene!=='kepler2')return;
 const central=system.bodies.find(body=>body.id==='central-star');
 const satellite=system.bodies.find(body=>body.id==='test-planet');
 if(!central||!satellite){['kepler2-distance','kepler2-speed','kepler2-current-rate','kepler2-theory-rate','kepler2-spread','kepler2-sector-count'].forEach(id=>$(id).textContent='—');$('kepler2-sector-list').innerHTML='<p class="microcopy">双体实验天体不可用。</p>';return;}
 const elements=calculateKeplerElements(system.bodies,system.G);
 const currentRate=calculateInstantaneousArealVelocity(system.bodies);
 const sectors=keplerState.secondLaw.sectorDuration?buildEqualTimeSectors(keplerState.secondLaw.sweepHistory,{startTime:keplerState.secondLaw.sweepStartTime,endTime:system.time,sectorDuration:keplerState.secondLaw.sectorDuration,maxSectors:8}):[];
 const number=(value,digits=6)=>Number.isFinite(value)?value.toFixed(digits):'—';
 $('kepler2-distance').textContent=number(elements.radius,4)+' AU';
 $('kepler2-current-speed').textContent=number(elements.speed,4)+' AU/年';
 $('kepler2-current-rate').textContent=number(currentRate,7)+' AU²/年';
 $('kepler2-theory-rate').textContent=number(keplerState.secondLaw.theoreticalArealVelocity,7)+' AU²/年';
 const rates=sectors.map(sector=>sector.arealVelocity);
 if(rates.length>1){
  const average=rates.reduce((sum,value)=>sum+value,0)/rates.length;
  const spread=(Math.max(...rates)-Math.min(...rates))/(average||1)*100;
  $('kepler2-spread').textContent=number(spread,4)+'%';
 }else $('kepler2-spread').textContent='需要更多区间';
 $('kepler2-sector-count').textContent=sectors.length+' / 8';
 $('kepler2-sector-list').innerHTML=sectors.length?sectors.map(sector=>'<div class="kepler-sector-row"><span>区间 '+sector.index+' · 扫掠面积</span><b>'+number(sector.area,7)+' AU²</b><small>T '+number(sector.startTime,4)+'–'+number(sector.endTime,4)+' 年 · 面积速度 '+number(sector.arealVelocity,7)+' AU²/年</small></div>').join(''):'<p class="microcopy">开始播放模拟。每经过 '+number(keplerState.secondLaw.sectorDuration,4)+' 年的相同时间间隔，就会生成一个扫掠面积区间。</p>';
}
function loadKeplerSecondLaw({radiusAu=keplerState.secondLaw.experiment.radiusAu,speedRatio=keplerState.secondLaw.experiment.speedRatio}={}){
 $('speed-control').max='100';
 keplerState.secondLaw.experiment={radiusAu:Number(radiusAu),speedRatio:Number(speedRatio)};
 const state=buildKeplerInitialState({radiusAu:keplerState.secondLaw.experiment.radiusAu,speedRatio:keplerState.secondLaw.experiment.speedRatio,flightPathAngleDeg:0});
 setRunning(false);simulationTime.epoch=null;targetFollow.clear();camera3d.targetId=null;
 if(viewMode==='3d')deactivate3D();
 viewMode='2d';$('view-mode').textContent='切换 3D';
 sceneRuntime.activeScene='kepler2';system=new GravitySystem(state);initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;
 dt=1/2400;playbackState.accumulator=0;trails.clear();$('trail-control').checked=true;configureKeplerTrailSampling();recordTrails(system.bodies,system.time,{force:true});selectedId='test-planet';lastBodyCount=system.bodies.length;
 camera={x:0,y:0,scale:keplerSecondLawViewScale()};bodySizeScale=1.35;
 $('kepler-lab-panel').hidden=true;$('kepler-second-law-panel').hidden=false;
 $('kepler2-radius').value=String(keplerState.secondLaw.experiment.radiusAu);$('kepler2-radius-value').textContent=keplerState.secondLaw.experiment.radiusAu.toFixed(2)+' AU';
 $('kepler2-speed').value=String(keplerState.secondLaw.experiment.speedRatio);$('kepler2-speed-value').textContent=keplerState.secondLaw.experiment.speedRatio.toFixed(3)+'×';
 $('g-control').disabled=true;$('soft-control').disabled=true;$('collision-control').disabled=true;
 $('g-control').value=state.G;$('g-value').textContent=state.G.toFixed(2);$('soft-control').value=0;$('soft-value').textContent='0';$('collision-control').checked=false;
 $('scene-description').textContent='开普勒第二定律实验 · 等时间间隔扫掠面积 · AU / 年 / 太阳质量';
 $('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');
 resetKeplerSweepHistory();
 renderSceneList();renderBodyList();renderInspector();updateMetrics();draw();
}
function applyKeplerSecondLawControls(){
 const radiusAu=Number($('kepler2-radius').value),speedRatio=Number($('kepler2-speed').value);
 if(!(Number.isFinite(radiusAu)&&radiusAu>=.5&&radiusAu<=5)){toast('初始日心距离应在 0.5–5 AU 之间');return;}
 if(!(speedRatio>0&&speedRatio<1)){toast('第二定律实验需要小于圆轨道速度的初始切向速度');return;}
 loadKeplerSecondLaw({radiusAu,speedRatio});
 toast('已按新的轨道尺度与形状重建实验');
}
function renderSceneList(){const root=$('scene-list');root.innerHTML='';const icons={binary:'◉',three:'△',cluster:'✧',solar:'☉',kepler:'⌁',kepler2:'◌'};const entries=workspaceMode==='free-exploration'?getFreeExplorationScenes(scenes):getWorkspaceScenes(workspaceMode,scenes);entries.forEach(([key,s])=>{const b=document.createElement('button');b.className='scene-item'+(key===sceneRuntime.activeScene?' active':'');const detail=key==='solar'?'太阳与八大行星':key==='kepler'?'椭圆轨道实验':key==='kepler2'?'等时间扫掠面积':' '+s.bodies.length+' 个天体';b.innerHTML='<span class="scene-symbol">'+icons[key]+'</span><span class="scene-copy"><b>'+s.name+'</b><small>'+detail+'</small></span>';b.onclick=()=>loadScene(key);root.append(b);});}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderBodyList(){const root=$('body-list');root.innerHTML='';const visibleBodies=sceneRuntime.activeScene==='stress'?system.bodies.slice(0,20):system.bodies;visibleBodies.forEach(b=>{const el=document.createElement('button');el.className='body-item'+(b.id===selectedId?' selected':'');el.innerHTML='<span class="body-dot" style="background:'+b.color+';color:'+b.color+'"></span><span>'+escapeHtml(b.name)+'</span><small>'+b.mass.toLocaleString()+'</small>';el.onclick=()=>{selectedId=b.id;renderBodyList();renderInspector();draw();};root.append(el);});if(system.bodies.length>visibleBodies.length){const note=document.createElement('small');note.className='body-list-note';note.textContent='仅显示前 '+visibleBodies.length+' 个，共 '+system.bodies.length+' 个天体';root.append(note);}$('body-count').textContent=String(system.bodies.length).padStart(2,'0')+' BODIES';}
function renderBodyInfo(){
 const root=$('body-info');if(!root)return;
 const body=system?.bodies.find(x=>x.id===selectedId);
 if(!body){root.className='body-info-empty';root.textContent='选择太阳系中的天体，查看物理与轨道参数。';return;}
 if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2'){root.className='body-info-empty';root.textContent='本实验的轨道参数由中心恒星与实验行星的实时相对状态计算，请查看开普勒实验面板。';return;}if(sceneRuntime.activeScene!=='solar'){root.className='body-info-empty';root.textContent='切换到太阳系场景，即可查看太阳与八大行星的标准物理和轨道数据。';return;}
 const sun=system.bodies.find(x=>x.id==='sun');
 const info=buildPlanetaryReadout(body.id,body,sun);
 if(!info){root.className='body-info-empty';root.textContent='该对象暂无标准天体数据。自定义天体仍可在下方编辑模拟参数。';return;}
 root.className='body-info';
 const number=(v,d=2)=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:d});
 const row=(label,value,unit='')=>'<div class="planet-fact"><span>'+label+'</span><b>'+value+(unit?' <small>'+unit+'</small>':'')+'</b></div>';
 const live=info.distanceAu===null?'太阳系中心恒星':number(info.distanceAu,4)+' AU';
 const speed=info.speedKms===null?'—':number(info.speedKms,2)+' km/s';
 const physical=[
  row('质量',info.massKg.toExponential(3),'kg'),
  row('参考半径',number(info.radiusKm,1),'km'),
  row('平均密度',number(info.densityGcm3,3),'g/cm³'),
  row('表面重力',number(info.gravityMs2,2),'m/s²'),
  row('逃逸速度',number(info.escapeVelocityKms,2),'km/s'),
  row('自转周期（负值表示逆行）',number(info.rotationDays,3),'天')
 ].join('');
 const orbital=info.orbitalPeriodDays===undefined
  ?'<div class="planet-orbit-note">太阳是太阳系中心恒星，不适用行星公转参数。</div>'
  :[
   row('公转周期',number(info.orbitalPeriodDays,2),'天'),
   row('轨道半长轴',number(info.semiMajorAxisAu,4),'AU'),
   row('轨道偏心率',number(info.eccentricity,4)),
   row('轨道倾角（相对黄道）',number(info.inclinationDeg,4),'°'),
   row('当前日心距离',live),
   row('当前日心速度',speed)
  ].join('');
 root.innerHTML='<div class="planet-heading"><b>'+info.name+'</b><span>'+info.type+'</span></div><div class="planet-fact-grid">'+physical+'</div><div class="planet-subhead">轨道参数与实时状态</div><div class="planet-fact-grid">'+orbital+'</div><p class="planet-source">物理参数为四舍五入的参考值；实时距离与速度由当前模拟状态计算。<a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener noreferrer">数据参考：NASA Planetary Fact Sheet</a></p>';
}
function renderTargetFollowUI(){const root=$('target-follow-ui');if(!root)return;if(sceneRuntime.activeScene==='kepler2'){root.innerHTML='<p class="target-follow-status">第二定律实验固定使用二维轨道平面，此场景不启用目标跟随。</p>';return;}const selected=system?.bodies.find(x=>x.id===selectedId),activeId=targetFollow.activeTargetId,active=activeId?system?.bodies.find(x=>x.id===activeId):null;const status=active?'<p class="target-follow-status">正在跟随：<b>'+escapeHtml(active.name)+'</b></p>':'<p class="target-follow-status">尚未锁定指定目标，可自由观察。</p>';const label=selected?(activeId===selected.id?'解除跟随':'锁定跟随 '+escapeHtml(selected.name)):'请先选择一个天体';root.innerHTML=status+'<button class="wide-btn" id="target-follow-toggle" '+(!selected?'disabled':'')+'>'+(label)+'</button>';const button=$('target-follow-toggle');if(button)button.onclick=()=>{if(targetFollow.activeTargetId===selected.id)unlockTargetFollow();else lockTarget(selected.id);};}
function renderInspector(){renderBodyInfo();renderTargetFollowUI();const b=system.bodies.find(x=>x.id===selectedId),root=$('inspector');if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2'){
 root.className='inspector-readonly';
 if(!b){root.className='inspector-empty';root.textContent='选择一个实验天体查看模拟属性。';return;}
 const properties=[['质量',b.mass],['X 位置',b.x],['Y 位置',b.y],['Z 位置',b.z??0],['X 速度',b.vx],['Y 速度',b.vy],['Z 速度',b.vz??0],['显示半径',b.radius],['天体类型',b.type||'—']];
 root.innerHTML='<div style="display:flex;align-items:center;gap:8px;margin:4px 0 15px"><span class="body-dot" style="width:12px;height:12px;background:'+b.color+'"></span><b>'+escapeHtml(b.name)+'</b><span class="eyebrow">实验天体</span></div>'+properties.map(([label,value])=>'<div class="field inspector-value"><span>'+label+'</span><output>'+escapeHtml(typeof value==='number'?(Number.isFinite(value)?value.toPrecision(6):'—'):String(value))+'</output></div>').join('')+'<p class="microcopy">为保持开普勒双体实验的初始条件与轨道计算一致，这里的属性仅供查看。请通过上方实验面板调整轨道参数。</p>';
 return;
}if(!b){root.className='inspector-empty';root.textContent='选择画布中的天体或从左侧列表选择一个对象。';return;}root.className='';root.innerHTML='<div style="display:flex;align-items:center;gap:8px;margin:4px 0 15px"><span class="body-dot" style="width:12px;height:12px;background:'+b.color+'"></span><b>'+escapeHtml(b.name)+'</b></div>'+[['名称','name','text'],['质量','mass','number'],['X 位置','x','number'],['Y 位置','y','number'],['Z 位置','z','number'],['X 速度','vx','number'],['Y 速度','vy','number'],['Z 速度','vz','number'],['显示半径','radius','number'],['颜色','color','color']].map(([label,key,type])=>'<label class="field">'+label+'<input id="edit-'+key+'" type="'+type+'" value="'+escapeHtml(String(b[key]))+'"></label>').join('')+'<div class="field-actions"><button class="wide-btn" id="apply-edit">应用修改</button><button class="wide-btn secondary" id="delete-body">删除天体</button></div>';
$('apply-edit').onclick=()=>{const val=k=>$(('edit-'+k)).value,mass=Number(val('mass'));if(!(mass>0)){toast('质量必须大于 0');return;}Object.assign(b,{name:val('name')||'未命名天体',mass,x:Number(val('x')),y:Number(val('y')),z:Number(val('z')),vx:Number(val('vx')),vy:Number(val('vy')),vz:Number(val('vz')),radius:Math.max(1,Number(val('radius'))||4),color:val('color')});trails.delete(b.id);renderBodyList();renderInspector();updateMetrics();draw();toast('天体参数已更新');};
$('delete-body').onclick=()=>{if(system.bodies.length<=1){toast('至少保留一个天体');return;}system.bodies=system.bodies.filter(x=>x.id!==b.id);trails.delete(b.id);selectedId=system.bodies[0].id;updateTargetFollow(0);renderBodyList();renderInspector();updateMetrics();draw();};}
function updatePlaybackRateLabel(){const speed=Number($('speed-control').value);$('playback-rate-note').textContent=simulationTime.epoch?'太阳系：'+speed.toFixed(1)+'× ≈ '+(speed/10).toFixed(2)+' 模拟日/秒（0.1×–100×）':(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')?'开普勒实验：'+speed.toFixed(1)+'× ≈ '+(speed/10).toFixed(2)+' 模拟日/秒（0.1×–100×）':'当前 '+speed.toFixed(1)+'× · 场景时间单位/秒';}
function updateClockReadout(time=system.time){const date=simulationTime.epoch?simulationDateAtTime(simulationTime.epoch,time):null;$('time-value').textContent=time.toFixed(8);$('simulation-date').textContent=date||'相对模拟时间';$('simulation-time-note').textContent=date?'自初始历元推进 '+time.toFixed(8)+' 年（T）':(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')?'自实验起点推进 '+time.toFixed(8)+' 年（T）':'T + '+time.toFixed(8)+' · 当前场景时间单位';$('sim-clock').textContent=date?date+' · T '+time.toFixed(8):(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')?'T + '+time.toFixed(8)+' 年':'T + '+time.toFixed(8);document.querySelectorAll('[data-solar-target]').forEach(el=>el.hidden=!simulationTime.epoch);$('target-time-label').firstChild.textContent=simulationTime.epoch||sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2'?'目标模拟时间 T（年）':'目标模拟时间 T（场景单位）';$('target-time').min=String(initialSceneState.snapshot?.time||0);if(document.activeElement!==$('target-time'))$('target-time').value=time.toFixed(8);if(simulationTime.epoch){$('target-date').min=simulationTime.epoch.toISOString().slice(0,10);if(document.activeElement!==$('target-date'))$('target-date').value=date;}}
function updateMetrics(){const d=system.diagnostics();$('energy-value').textContent=format(d.total);$('momentum-value').textContent=format(d.momentum);$('angular-value').textContent=format(d.angularMomentum);updateClockReadout(d.time);updatePlaybackRateLabel();if(initialSceneState.energy!==null){const drift=(d.total-initialSceneState.energy)/(Math.abs(initialSceneState.energy)||1)*100;$('energy-drift').textContent='相对初始值 '+drift.toFixed(3)+'%';}renderKeplerReadout();renderKeplerSecondLawReadout();}
function resetToInitial(){targetFollow.clear();camera3d.targetId=null;system=GravitySystem.fromSnapshot(initialSceneState.snapshot);if(sceneRuntime.activeScene==='kepler2')resetKeplerSweepHistory(system.time);if(simulationTime.epoch)$('target-date').value=simulationTime.epoch.toISOString().slice(0,10);else $('target-time').value=String(initialSceneState.snapshot.time||0);initialSceneState.energy=system.diagnostics().total;trails.clear();if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2'){configureKeplerTrailSampling();recordTrails(system.bodies,system.time,{force:true});}playbackState.running=false;$('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');$('g-control').value=system.G;$('soft-control').value=system.softening;$('g-value').textContent=system.G.toFixed(2);$('soft-value').textContent=system.softening.toFixed(1);$('collision-control').checked=system.collision;renderBodyList();renderInspector();updateMetrics();draw();}
function addBodyAt(x=0,y=0){if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')return toast('开普勒定律实验固定为双体系统，请通过实验面板调整初始条件');const id='body-'+Date.now()+'-'+Math.floor(Math.random()*999),b={id,name:'新天体 '+(system.bodies.length+1),mass:40,x,y,vx:0,vy:0,radius:6,color:palette[system.bodies.length%palette.length],type:'planet'};system.bodies.push(b);selectedId=id;renderBodyList();renderInspector();draw();toast('已添加天体；可在右侧调整初始速度');}
function startStressTest(){
 if(stressRestore)return toast('压力测试已经在运行');
 const snapshot=system.snapshot();
 const controls=['g-control','soft-control'].map(id=>{const el=$(id);return{id,min:el.min,max:el.max,step:el.step,value:el.value};});
 stressRestore={snapshot,initialSceneState:{...initialSceneState},selectedId,activeScene:sceneRuntime.activeScene,dt,simulationTime:cloneSimulationTimeState(simulationTime),camera:{...camera},bodySizeScale,camera3d:{...camera3d,target:{...camera3d.target}},targetFollow:targetFollow.snapshot(),orbit:{...orbit},viewMode,description:$('scene-description').textContent,collision:$('collision-control').checked,controls,trailEnabled:$('trail-control').checked,trails:new Map([...trails].map(([id,points])=>[id,points.map(point=>({...point}))])),wasRunning:playbackState.running};
 const count=Number($('stress-count').value),scene=buildStressScene(count);
 playbackState.running=false;$('run-state').textContent='压力测试已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');
 targetFollow.clear();simulationTime.epoch=null;system=new GravitySystem({...scene,collision:false});initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;selectedId=system.bodies[0]?.id||null;sceneRuntime.activeScene='stress';dt=.008;trails.clear();
 $('scene-description').textContent='性能压力测试 · '+count+' 个合成天体 · 引力计算与实时渲染';$('g-control').min='.1';$('g-control').max='50';$('g-control').step='.1';$('g-control').value=scene.G;$('g-value').textContent=scene.G.toFixed(2);$('soft-control').min='.00001';$('soft-control').max='8';$('soft-control').step='.00001';$('soft-control').value=scene.softening;$('soft-value').textContent=scene.softening.toFixed(5);$('collision-control').checked=false;
 $('trail-control').checked=false;if(viewMode==='3d'){camera3d={targetId:null,target:{x:0,y:0,z:0},distance:48};}else{camera={x:0,y:0,scale:Math.max(.1,Math.min(canvas.width,canvas.height)/40)};}
 $('stress-start').disabled=true;$('stress-restore').disabled=false;$('stress-status').textContent='已载入 '+count+' 个天体。先观察暂停状态，再点击播放并记录 FPS / P95。';
 renderBodyList();renderInspector();updateMetrics();draw();toast('已生成 '+count+' 个测试天体');
}
function restoreStressTest(){
 if(!stressRestore)return;
 const saved=stressRestore;stressRestore=null;system=GravitySystem.fromSnapshot(saved.snapshot);initialSceneState.snapshot=saved.initialSceneState.snapshot;initialSceneState.energy=saved.initialSceneState.energy;selectedId=saved.selectedId;sceneRuntime.activeScene=saved.activeScene;dt=saved.dt;restoreSimulationTimeState(simulationTime,saved.simulationTime);camera=saved.camera;bodySizeScale=saved.bodySizeScale;camera3d=saved.camera3d;targetFollow.restore(saved.targetFollow);orbit=saved.orbit;playbackState.running=false;
 $('scene-description').textContent=saved.description;$('collision-control').checked=saved.collision;$('trail-control').checked=saved.trailEnabled;
 for(const item of saved.controls){const el=$(item.id);el.min=item.min;el.max=item.max;el.step=item.step;el.value=item.value;}
 $('g-value').textContent=system.G.toFixed(2);$('soft-value').textContent=system.softening.toFixed(system.softening<.001?5:1);$('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');
 $('stress-start').disabled=false;$('stress-restore').disabled=true;$('stress-status').textContent='已恢复原场景。可以更换数量重新测试。';
 if(saved.viewMode==='3d'){viewMode='3d';activate3D();$('view-mode').textContent='切换 2D';}else{viewMode='2d';deactivate3D();$('view-mode').textContent='切换 3D';}
 trails=saved.trails;renderSceneList();renderBodyList();renderInspector();updateMetrics();draw();toast('已恢复压力测试前的场景');
}
function drawKeplerConicGuide(){
 if(sceneRuntime.activeScene!=='kepler'||viewMode!=='2d')return;
 const central=system.bodies.find(body=>body.id==='central-star');if(!central)return;
 const guide=calculateKeplerConicGuide(calculateKeplerElements(system.bodies,system.G));if(guide.points.length<2)return;
 ctx.save();ctx.beginPath();guide.points.forEach((point,index)=>{const p=worldToScreen(central.x+point.x,central.y+point.y,central.z||0);if(index===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
 ctx.strokeStyle='rgba(116,190,235,.62)';ctx.lineWidth=1.35*(devicePixelRatio||1);ctx.setLineDash([7*(devicePixelRatio||1),5*(devicePixelRatio||1)]);ctx.stroke();ctx.setLineDash([]);
 const focus=worldToScreen(central.x,central.y,central.z||0);ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(focus.x,focus.y,4.5*(devicePixelRatio||1),0,Math.PI*2);ctx.fill();ctx.font=(10*(devicePixelRatio||1))+'px Manrope,sans-serif';ctx.fillText('中心焦点',focus.x+7,focus.y-7);
 if(guide.secondFocus){const second=worldToScreen(central.x+guide.secondFocus.x,central.y+guide.secondFocus.y,central.z||0);ctx.fillStyle='#8fc9ef';ctx.beginPath();ctx.arc(second.x,second.y,4*(devicePixelRatio||1),0,Math.PI*2);ctx.fill();ctx.font=(10*(devicePixelRatio||1))+'px Manrope,sans-serif';ctx.fillText('第二焦点',second.x+7,second.y-7);}
 ctx.restore();
}
function drawKeplerPreviewGuide(){
 if(sceneRuntime.activeScene!=='kepler'||viewMode!=='2d'||!keplerState.previewGuide||keplerState.previewGuide.points.length<2)return;
 const central=system.bodies.find(body=>body.id==='central-star');if(!central)return;
 const guide=keplerState.previewGuide,dpr=devicePixelRatio||1;
 ctx.save();ctx.beginPath();guide.points.forEach((point,index)=>{const p=worldToScreen(central.x+point.x,central.y+point.y,central.z||0);if(index===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
 ctx.strokeStyle='#ffb86b';ctx.lineWidth=2.1*dpr;ctx.setLineDash([4*dpr,4*dpr]);ctx.stroke();ctx.setLineDash([]);
 const focus=worldToScreen(central.x,central.y,central.z||0);ctx.fillStyle='#ffb86b';ctx.beginPath();ctx.arc(focus.x,focus.y,5*dpr,0,Math.PI*2);ctx.fill();
 if(guide.secondFocus){const second=worldToScreen(central.x+guide.secondFocus.x,central.y+guide.secondFocus.y,central.z||0);ctx.fillStyle='#ffb86b';ctx.beginPath();ctx.arc(second.x,second.y,4*dpr,0,Math.PI*2);ctx.fill();}
 ctx.font=(10*dpr)+'px Manrope,sans-serif';ctx.fillStyle='#ffd3a6';ctx.fillText('参数预览 · 尚未应用',focus.x+9*dpr,focus.y+17*dpr);ctx.restore();
}
function drawKeplerSectors(){
 if(sceneRuntime.activeScene!=='kepler2'||viewMode!=='2d'||!keplerState.secondLaw.sectorDuration)return;
 const central=system.bodies.find(body=>body.id==='central-star');
 if(!central)return;
 const sectors=buildEqualTimeSectors(keplerState.secondLaw.sweepHistory,{startTime:keplerState.secondLaw.sweepStartTime,endTime:system.time,sectorDuration:keplerState.secondLaw.sectorDuration,maxSectors:8});
 const origin=worldToScreen(central.x,central.y,central.z||0);
 const fills=['rgba(92,190,224,.15)','rgba(112,157,220,.13)','rgba(92,190,224,.11)','rgba(112,157,220,.10)'];
 sectors.forEach((sector,index)=>{
  ctx.beginPath();ctx.moveTo(origin.x,origin.y);
  for(const point of sector.points){const screen=worldToScreen(central.x+point.x,central.y+point.y,central.z||0);ctx.lineTo(screen.x,screen.y);}
  ctx.closePath();ctx.fillStyle=fills[index%fills.length];ctx.strokeStyle='rgba(126,207,231,.42)';ctx.lineWidth=1.1*(devicePixelRatio||1);ctx.fill();ctx.stroke();
 });
 const satellite=system.bodies.find(body=>body.id==='test-planet');
 if(satellite){const current=worldToScreen(satellite.x,satellite.y,satellite.z||0);ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(current.x,current.y);ctx.strokeStyle='rgba(221,238,250,.72)';ctx.lineWidth=1.2*(devicePixelRatio||1);ctx.stroke();}
}
function draw(){if(viewMode==='3d'&&solarRenderer){solarRenderer.render(system.bodies,camera3d,orbit,selectedId,trails,$('trail-control').checked,$('labels-control').checked);return;}if(!canvas.width||!canvas.height)return;const w=canvas.width,h=canvas.height,sun=system.bodies.find(b=>b.id==='sun'||b.type==='star');ctx.clearRect(0,0,w,h);const bg=ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.72);bg.addColorStop(0,'#102039');bg.addColorStop(.58,'#0a1424');bg.addColorStop(1,'#070d18');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);for(const s of stars){ctx.globalAlpha=s.a;ctx.fillStyle='#c9e2ff';ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r*(devicePixelRatio||1),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
if($('gravity-control').checked&&system.bodies.length<45){ctx.strokeStyle='rgba(114,215,232,.10)';ctx.lineWidth=1;for(let i=0;i<system.bodies.length;i++)for(let j=i+1;j<system.bodies.length;j++){const a=worldToScreen(system.bodies[i].x,system.bodies[i].y,system.bodies[i].z),b=worldToScreen(system.bodies[j].x,system.bodies[j].y,system.bodies[j].z);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
drawKeplerConicGuide();drawKeplerPreviewGuide();drawKeplerSectors();if($('trail-control').checked)for(const b of system.bodies){if(sceneRuntime.activeScene==='kepler'&&b.id!=='test-planet')continue;const arr=trails.get(b.id)||[];if(arr.length<1)continue;ctx.beginPath();arr.forEach((p,i)=>{const s=worldToScreen(p.x,p.y,p.z);if(i===0)ctx.moveTo(s.x,s.y);else ctx.lineTo(s.x,s.y);});const current=worldToScreen(b.x,b.y,b.z||0);const last=arr[arr.length-1];if(last&&(last.x!==b.x||last.y!==b.y||last.z!==(b.z||0)))ctx.lineTo(current.x,current.y);ctx.strokeStyle=b.color;ctx.lineWidth=(sceneRuntime.activeScene==='kepler'?1.7:1.1)*(devicePixelRatio||1);ctx.lineCap='round';ctx.lineJoin='round';if(sceneRuntime.activeScene==='kepler'){ctx.save();ctx.shadowColor=b.color;ctx.shadowBlur=5*(devicePixelRatio||1);ctx.stroke();ctx.restore();}else ctx.stroke();}
for(const b of sortBodiesByDepth(system.bodies)){const p=worldToScreen(b.x,b.y,b.z);if(viewMode==='3d'&&!p.visible)continue;const r=Math.max(viewMode==='3d'?4:2.5,viewMode==='3d'?b.radius*p.focal/Math.max(p.depth,.0001):b.radius*bodySizeScale)*(devicePixelRatio||1);if($('vector-control').checked){ctx.strokeStyle=b.color+'bb';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(p.x,p.y);const tip=worldToScreen(b.x+b.vx*16,b.y+b.vy*16,(b.z||0)+(b.vz||0)*16);ctx.lineTo(tip.x,tip.y);ctx.stroke();}const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r*3.3);glow.addColorStop(0,b.color+'66');glow.addColorStop(1,b.color+'00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,r*3.3,0,Math.PI*2);ctx.fill();if(viewMode==='3d'&&sun&&b.id!=='sun'){const sp=worldToScreen(sun.x,sun.y,sun.z),lx=sp.x-p.x,ly=sp.y-p.y,ll=Math.hypot(lx,ly)||1,g=ctx.createRadialGradient(p.x+lx/ll*r*.28,p.y+ly/ll*r*.28,r*.03,p.x-lx/ll*r*.35,p.y-ly/ll*r*.35,r*1.25);g.addColorStop(0,'#ffffff');g.addColorStop(.22,b.color);g.addColorStop(.7,b.color);g.addColorStop(1,'#101827');ctx.fillStyle=g;}else ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffffff99';ctx.lineWidth=1;ctx.stroke();if(b.id===selectedId){ctx.strokeStyle='#eaf8ff';ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(p.x,p.y,r+7,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}if($('labels-control').checked){ctx.font=(11*(devicePixelRatio||1))+'px Manrope, sans-serif';ctx.fillStyle='#d9e6f5';ctx.fillText(b.name,p.x+r+6,p.y-r-5);}}}
function configureKeplerTrailSampling(){
 const max=Math.max(80,Number($('trail-length').value)||500);
 const elements=calculateKeplerElements(initialSceneState.snapshot?.bodies||system.bodies,initialSceneState.snapshot?.G??system.G);
 const central=system.bodies.find(body=>body.id==='central-star'),satellite=system.bodies.find(body=>body.id==='test-planet');
 const radius=central&&satellite?Math.hypot(satellite.x-central.x,satellite.y-central.y):1;
 const speed=central&&satellite?Math.hypot(satellite.vx-central.vx,satellite.vy-central.vy):1;
 const characteristicTime=elements.periodYears||Math.max(radius/(speed||1),1e-4);
 keplerState.trailSampleInterval=Math.max(1e-9,characteristicTime/max);
}
function recordTrails(bodies=system.bodies,time=system.time,{force=false,target=trails}={}){
 const max=Math.max(2,Number($('trail-length').value)||500);
 for(const b of bodies){
  const arr=target.get(b.id)||[],last=arr[arr.length-1];
  if(!force&&['kepler','kepler2'].includes(sceneRuntime.activeScene)&&last&&time-last.time<keplerState.trailSampleInterval*(1-1e-8))continue;
  arr.push({x:b.x,y:b.y,z:b.z||0,time});
  if(arr.length>max)arr.splice(0,arr.length-max);
  target.set(b.id,arr);
 }
}
let lastBodyCount=0;
function animate(now){requestAnimationFrame(animate);if(!lastFrame)lastFrame=now;const elapsed=Math.min((now-lastFrame)/1000,maxFrame);lastFrame=now;updateCameraMovement(elapsed);frameMetrics.add(now);if(now-fpsStamp>1000){const metrics=frameMetrics.summary(),rendererStats=viewMode==='3d'?solarRenderer?.getPerformanceStats():null;$('fps-value').textContent=Math.round(metrics.fps)+' FPS · P95 '+metrics.p95FrameMs.toFixed(1)+' ms';$('fps-value').title=rendererStats?'WebGL render CPU '+rendererStats.renderCpuMs.toFixed(2)+' ms · Draw calls '+rendererStats.calls+' · Triangles '+rendererStats.triangles+' · Geometries '+rendererStats.geometries+' · Textures '+rendererStats.textures:'帧率与帧时间来自最近约 120 帧';frameCount=0;fpsStamp=now;renderBodyInfo();}if(playbackState.running){const speed=Number($('speed-control').value);const solarPaced=Boolean(simulationTime.epoch)||sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2';const playbackBaseStep=solarPaced?1/365.25:dt;playbackState.accumulator+=playbackAccumulatorDelta(elapsed,speed,playbackBaseStep,{solar:solarPaced});const playbackStep=playbackStepSize(playbackBaseStep,{solar:solarPaced,speed});const playback=consumePlaybackSteps(playbackState.accumulator,playbackStep,500);for(let step=0;step<playback;step++){system.step(playbackStep);recordKeplerSweepPoint();if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')recordTrails();playbackState.accumulator-=playbackStep;}const steps=playback;if(steps){if(sceneRuntime.activeScene!=='kepler'&&sceneRuntime.activeScene!=='kepler2')recordTrails();updateMetrics();if(lastBodyCount!==system.bodies.length){lastBodyCount=system.bodies.length;renderBodyList();renderInspector();}}}updateClockReadout(system.time+(playbackState.running?playbackState.accumulator:0));updateTargetFollow(elapsed);draw();}
function setRunning(value){playbackState.running=Boolean(value);if(!playbackState.running)playbackState.accumulator=0;$('run-state').textContent=playbackState.running?'模拟运行中':'模拟已暂停';$('play-btn').textContent=playbackState.running?'Ⅱ':'▶';document.querySelector('.status-dot').classList.toggle('running',playbackState.running);}
function toggleRun(){setRunning(!playbackState.running);}
function jumpToTargetTime(useDate=false){if(stressRestore)return toast('压力测试期间不能跳转时间');const raw=useDate?$('target-date').value:$('target-time').value;if(!String(raw).trim())return toast(useDate?'请选择目标日期':'请输入目标时间 T');const targetTimeFromDate=useDate?simulationTimeAtDate(simulationTime.epoch,raw):null;if(useDate&&!Number.isFinite(targetTimeFromDate))return toast('请输入有效的目标日期');let targetTime=useDate?targetTimeFromDate:Number(raw);if(!Number.isFinite(targetTime))return toast('请输入有效的目标时间');if(useDate&&targetTime<0)return toast('目标日期不能早于当前场景的初始日期');if(targetTime<(initialSceneState.snapshot?.time||0))return toast('目标时间不能早于模拟起点');setRunning(false);const pairCount=Math.max(1,system.bodies.length*(system.bodies.length-1)/2),maxSteps=Math.max(1,Math.min(100000,Math.floor(50000000/pairCount)));let result,baselineEnergy;const replayHistory=sceneRuntime.activeScene==='kepler2'?(()=>{const central=initialSceneState.snapshot.bodies.find(body=>body.id==='central-star'),satellite=initialSceneState.snapshot.bodies.find(body=>body.id==='test-planet');return central&&satellite?[{time:initialSceneState.snapshot.time||0,x:satellite.x-central.x,y:satellite.y-central.y}]:[];})():null;const replayTrails=['kepler','kepler2'].includes(sceneRuntime.activeScene)?new Map():null;if(replayTrails)recordTrails(initialSceneState.snapshot.bodies,initialSceneState.snapshot.time||0,{force:true,target:replayTrails});try{const settings={G:system.G,softening:system.softening,collision:system.collision};const replayOptions={settings,maxSteps,onStep:candidate=>{if(replayTrails)recordTrails(candidate.bodies,candidate.time,{target:replayTrails});if(replayHistory){const central=candidate.bodies.find(body=>body.id==='central-star'),satellite=candidate.bodies.find(body=>body.id==='test-planet');if(central&&satellite)replayHistory.push({time:candidate.time,x:satellite.x-central.x,y:satellite.y-central.y});}}};result=rebuildSimulationAtTime(initialSceneState.snapshot,targetTime,dt,replayOptions);const reference=GravitySystem.fromSnapshot(initialSceneState.snapshot);reference.G=settings.G;reference.softening=settings.softening;reference.collision=settings.collision;baselineEnergy=reference.diagnostics().total;}catch(error){toast('时间跳转失败：'+(error?.message||'积分步数超出安全上限'));return;}system=result.system;initialSceneState.energy=baselineEnergy;playbackState.accumulator=0;if(replayHistory){const initialElements=calculateKeplerElements(initialSceneState.snapshot.bodies,initialSceneState.snapshot.G);keplerState.secondLaw.sweepHistory=replayHistory;keplerState.secondLaw.sweepStartTime=initialSceneState.snapshot.time||0;keplerState.secondLaw.sectorDuration=initialElements.periodYears?initialElements.periodYears/8:0;keplerState.secondLaw.theoreticalArealVelocity=calculateInstantaneousArealVelocity(initialSceneState.snapshot.bodies);const cutoff=system.time-keplerState.secondLaw.sectorDuration*9.25;while(keplerState.secondLaw.sweepHistory.length>2&&keplerState.secondLaw.sweepHistory[1].time<cutoff)keplerState.secondLaw.sweepHistory.shift();}trails=replayTrails||new Map();renderBodyList();renderInspector();updateMetrics();draw();toast('已从初始状态重新计算至 '+(simulationTime.epoch?$('simulation-date').textContent:'T + '+targetTime.toFixed(3))+' · '+result.steps+' 个积分步');}
function selectAt(px,py){let best=null,bestD=Infinity;for(const b of sortBodiesByDepth(system.bodies)){const p=worldToScreen(b.x,b.y,b.z),d=Math.hypot(px-p.x,py-p.y),hit=d<Math.max(14,b.radius*bodySizeScale+7)*(devicePixelRatio||1),depth=b.z??0,bestDepth=best?.z??-Infinity;if(hit&&(depth>bestDepth||(depth===bestDepth&&d<bestD))){best=b;bestD=d;}}if(best){selectedId=best.id;renderBodyList();renderInspector();draw();return true;}return false;}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===document.querySelector('#webgl-stage canvas');
 if(locked){movementKeys.clear();drag=null;toast('鼠标已接管视角 · WASD 漫游 · Esc 释放鼠标');}
 else{movementKeys.clear();drag=null;}
});
document.addEventListener('pointerlockerror',()=>{
 toast('鼠标锁定失败：请检查浏览器权限，或使用鼠标拖动转向');
});
$('canvas-wrap').addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1,x=(e.clientX-r.left)*d,y=(e.clientY-r.top)*d;if(viewMode==='3d'){if(e.button===0){selectAt(x,y);if(!document.pointerLockElement){const lockRequest=document.querySelector('#webgl-stage canvas')?.requestPointerLock?.();if(lockRequest&&typeof lockRequest.catch==='function')lockRequest.catch(()=>{});}drag={mode:'rotate',x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch};}else if(e.button===2||e.shiftKey||e.button===1){drag={mode:'camera-pan',x:e.clientX,y:e.clientY,target:{...cameraTarget()},distance:camera3d.distance};}}else{$('canvas-wrap').setPointerCapture(e.pointerId);const hit=selectAt(x,y);drag=hit?{mode:'body',x:e.clientX,y:e.clientY}:{mode:'pan',x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const movementCodes=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ShiftLeft','ShiftRight','AltLeft','AltRight']);
window.addEventListener('keydown',e=>{
 if(e.code==='KeyP'&&viewMode==='3d'){e.preventDefault();toggleRun();return;}
 if(viewMode!=='3d'||!movementCodes.has(e.code))return;
 if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 movementKeys.add(e.code);
 if(['KeyW','KeyA','KeyS','KeyD','Space','KeyC'].includes(e.code))e.preventDefault();
});
window.addEventListener('keyup',e=>movementKeys.delete(e.code));
window.addEventListener('blur',()=>movementKeys.clear());
$('canvas-wrap').addEventListener('pointermove',e=>{if(viewMode==='3d'&&document.pointerLockElement){orbit.yaw-=e.movementX*.0025;orbit.pitch=Math.max(-1.52,Math.min(1.52,orbit.pitch-e.movementY*.0025));draw();return;}if(!drag)return;if(drag.mode==='rotate'){orbit.yaw=drag.yaw-(e.clientX-drag.x)*.008;orbit.pitch=Math.max(-1.52,Math.min(1.52,drag.pitch-(e.clientY-drag.y)*.008));draw();return;}if(drag.mode==='camera-pan'){unlockTargetFollow({message:false});camera3d.targetId=null;const b=cameraBasis(),f=Math.min(canvas.width,canvas.height)*.92,dx=(e.clientX-drag.x)*(devicePixelRatio||1)*drag.distance/f,dy=(e.clientY-drag.y)*(devicePixelRatio||1)*drag.distance/f;camera3d.target={x:drag.target.x-b.right.x*dx+b.up.x*dy,y:drag.target.y-b.right.y*dx+b.up.y*dy,z:drag.target.z-b.right.z*dx+b.up.z*dy};draw();return;}if(drag.mode==='pan'){camera.x=drag.cx-(e.clientX-drag.x)/(camera.scale*(devicePixelRatio||1));camera.y=drag.cy-(e.clientY-drag.y)/(camera.scale*(devicePixelRatio||1));draw();}});
$('canvas-wrap').addEventListener('pointerup',()=>drag=null);$('canvas-wrap').addEventListener('pointercancel',()=>drag=null);$('canvas-wrap').addEventListener('contextmenu',e=>e.preventDefault());
$('canvas-wrap').addEventListener('wheel',e=>{e.preventDefault();if(viewMode==='3d'){camera3d.distance=Math.max(.08,Math.min(500,camera3d.distance*(e.deltaY<0?.88:1.14)));if(targetFollow.activeTargetId)targetFollow.setDistance(camera3d.distance);}else bodySizeScale=zoom2DScale(bodySizeScale,e.deltaY);draw();},{passive:false});
$('view-mode').onclick=()=>{if(sceneRuntime.activeScene==='kepler2')return toast('第二定律实验使用二维轨道平面显示扫掠面积');viewMode=nextViewMode(viewMode);if(viewMode==='3d'){orbit={yaw:.45,pitch:.28};camera3d={targetId:selectedId,target:{x:0,y:0,z:0},distance:55};activate3D();$('view-mode').textContent='切换 2D';toast('已启用真实纹理三维场景');}else{deactivate3D();$('view-mode').textContent='切换 3D';draw();toast('已切回二维视图');}};
$('orbit-selected').onclick=()=>{if(sceneRuntime.activeScene==='kepler2')return toast('第二定律实验固定使用二维轨道平面');lockTarget(selectedId);};
$('free-camera').onclick=()=>{if(sceneRuntime.activeScene==='kepler2')return toast('第二定律实验固定使用二维轨道平面');unlockTargetFollow({message:false});camera3d.target={...cameraTarget()};camera3d.targetId=null;activate3D();$('view-mode').textContent='切换 2D';toast('自由漫游：点击 3D 画面锁定鼠标，鼠标控制视角；WASD 移动，Esc 释放鼠标');};
function loadOrbitalScene(date=$('ephemeris-date').value){
 $('kepler-lab-panel').hidden=true;$('kepler-second-law-panel').hidden=true;['g-control','soft-control','collision-control'].forEach(id=>$(id).disabled=false);
 targetFollow.clear();
 if(stressRestore){stressRestore=null;$('stress-start').disabled=false;$('stress-restore').disabled=true;$('stress-status').textContent='已退出压力测试。';}
 try{
  $('speed-control').max='100';const data=buildSolarSystemFromOrbitalElements(date);
  simulationTime.epoch=new Date(date+'T00:00:00Z');
  system=new GravitySystem({bodies:data.bodies,G:data.G,softening:data.softening,collision:false});
  initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;$('target-date').value=date;selectedId='earth';sceneRuntime.activeScene='solar';dt=1/365.25;playbackState.running=false;trails.clear();viewMode='3d';orbit={yaw:.45,pitch:.28};camera={x:0,y:0,scale:15};bodySizeScale=15;camera3d={targetId:'sun',target:{x:0,y:0,z:0},distance:55};$('canvas-wrap').classList.add('webgl-active');
  $('view-mode').textContent='切换 2D';$('g-control').min='0.1';$('g-control').max='50';$('g-control').step='0.1';$('g-control').value=data.G;$('g-value').textContent=data.G.toFixed(2);$('soft-control').min='0.00001';$('soft-control').max='0.1';$('soft-control').step='0.00001';$('soft-control').value=data.softening;$('soft-value').textContent=data.softening.toFixed(5);$('collision-control').checked=false;
  $('scene-description').textContent='太阳系 · 开普勒轨道根数近似 · '+date+' · AU / year';$('run-state').textContent='模拟已暂停';$('play-btn').textContent='▶';document.querySelector('.status-dot').classList.remove('running');
  renderSceneList();renderBodyList();renderInspector();updateMetrics();activate3D();draw();toast('已加载太阳和八大行星的轨道状态');
 }catch(error){toast('太阳系加载失败：'+(error?.message||'日期或轨道参数无效'));console.error(error);}
}

if(workspaceMode==='solar-system') initSolarSystemWorkspace({ $, loadOrbitalScene });
if(workspaceMode==='kepler') initKeplerWorkspace({ $, refreshKeplerPreview, applyKeplerControls, applyKeplerSecondLawControls, defaultSemiMajorAxisAu: keplerState.firstLaw.semiMajorAxisAu });
if(workspaceMode==='free-exploration') initFreeExplorationWorkspace({ $, startStressTest, restoreStressTest, addBodyAt });$('play-btn').onclick=toggleRun;$('step-btn').onclick=()=>{setRunning(false);system.step(dt);recordKeplerSweepPoint();recordTrails();updateMetrics();renderBodyList();draw();};$('jump-time').onclick=()=>jumpToTargetTime(false);$('jump-date').onclick=()=>jumpToTargetTime(true);$('restart-btn').onclick=resetToInitial;$('reset-scene').onclick=resetToInitial;$('center-view').onclick=()=>{if(viewMode==='3d'){unlockTargetFollow({message:false});camera3d.targetId=selectedId;camera3d.target={x:0,y:0,z:0};camera3d.distance=55;}else if(sceneRuntime.activeScene==='kepler'){fitKeplerFirstLawView();}else camera={x:0,y:0,scale:sceneRuntime.activeScene==='kepler2'?keplerSecondLawViewScale():(sceneRuntime.activeScene==='jpl'||sceneRuntime.activeScene==='solar')?15:1.35};draw();};$('clear-trails').onclick=()=>{trails.clear();draw();};$('g-control').oninput=e=>{system.G=Number(e.target.value);$('g-value').textContent=system.G.toFixed(2);updateMetrics();};$('soft-control').oninput=e=>{system.softening=Number(e.target.value);$('soft-value').textContent=system.softening.toFixed(1);updateMetrics();};$('collision-control').onchange=e=>system.collision=e.target.checked;$('trail-length').oninput=e=>{$('trail-value').textContent=e.target.value;if(sceneRuntime.activeScene==='kepler'||sceneRuntime.activeScene==='kepler2')configureKeplerTrailSampling();};$('speed-control').oninput=e=>{$('speed-value').textContent=Number(e.target.value).toFixed(1)+'×';updatePlaybackRateLabel();};['trail-control','vector-control','gravity-control','labels-control'].forEach(id=>$(id).onchange=draw);
$('save-scene').onclick=()=>{if(stressRestore)return toast('压力测试场景不会保存为启动场景；请先恢复原场景');try{localStorage.setItem('cosmic-gravity-lab-scene',JSON.stringify({version:2,sceneKey:sceneRuntime.activeScene,snapshot:system.snapshot()}));toast('场景已保存到本地浏览器');}catch{toast('保存失败：浏览器存储不可用');}};
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
$('export-scene').onclick=()=>download(system.snapshot(),'cosmic-gravity-scene.json');$('import-scene').onclick=()=>$('file-input').click();$('file-input').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(stressRestore){toast('请先恢复原场景，再导入其他场景');e.target.value='';return;}try{const data=JSON.parse(await f.text());if(!isValidSceneSnapshot(data))throw Error('invalid');if(stressRestore){stressRestore=null;$('stress-start').disabled=false;$('stress-restore').disabled=true;$('stress-status').textContent='已退出压力测试。';}targetFollow.clear();camera3d.targetId=null;simulationTime.epoch=null;system=GravitySystem.fromSnapshot(data);initialSceneState.snapshot=system.snapshot();$('target-time').value=String(system.time);initialSceneState.energy=system.diagnostics().total;trails.clear();selectedId=system.bodies[0].id;playbackState.running=false;$('g-control').value=system.G;$('soft-control').value=system.softening;$('g-value').textContent=system.G.toFixed(2);$('soft-value').textContent=system.softening.toFixed(1);$('collision-control').checked=system.collision;renderBodyList();renderInspector();updateMetrics();draw();toast('场景导入成功');}catch{toast('文件格式无效或天体参数不正确');}e.target.value='';};
$('help-btn').onclick=()=>$('help-dialog').showModal();$('close-help').onclick=()=>$('help-dialog').close();
const startupScene=resolveStartupScene(requestedScene,scenes);loadScene(startupScene);lastBodyCount=system.bodies.length;try{const saved=requestedScene?null:parseSavedScene(localStorage.getItem('cosmic-gravity-lab-scene'),FREE_EXPLORATION_SCENE_KEYS);if(saved){loadScene(saved.sceneKey);system=GravitySystem.fromSnapshot(saved.snapshot);if(sceneRuntime.activeScene==='kepler2')resetKeplerSweepHistory(system.time);initialSceneState.snapshot=system.snapshot();initialSceneState.energy=system.diagnostics().total;selectedId=system.bodies[0]?.id||null;$('g-control').value=system.G;$('soft-control').value=system.softening;$('g-value').textContent=system.G.toFixed(2);$('soft-value').textContent=system.softening.toFixed(1);$('collision-control').checked=system.collision;renderBodyList();renderInspector();updateMetrics();}}catch(error){console.warn('Saved scene could not be restored:',error);}window.addEventListener('resize',resize);resize();requestAnimationFrame(animate);