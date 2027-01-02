import { zoom2DScale } from './zoom.js';
import { applyFreeFlightLook, adjustFlightSpeedMultiplier, stepFreeFlight } from './free-flight.js';

export function bindCanvasInteractions({
  canvas,wrap,webglStage,$,getViewMode,getCamera,setCamera,getCamera3d,getOrbit,setOrbit,getFreeFlight=()=>null,
  getBodySizeScale,setBodySizeScale,getSolarRenderer,cameraTarget,cameraBasis,selectAt,unlockTargetFollow,setTargetFollowDistance,
  isSolarSystem2D=()=>false,zoomSolar2D=()=>{},onSolarHover=()=>{},onSolarHoverLeave=()=>{},
  onFreeFlightHint=()=>{},onFreeFlightSpeed=()=>{},draw,toggleRun,toast
}) {
  const movementKeys=new Set(),movementCodes=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyZ','ShiftLeft','ShiftRight']);
  let drag=null;const wrapElement=wrap,getLockedCanvas=()=>webglStage.querySelector('canvas');
  const clearMovement=()=>{movementKeys.clear();const flight=getFreeFlight();if(flight?.velocity)flight.velocity={x:0,y:0,z:0};};
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===getLockedCanvas();movementKeys.clear();drag=null;
    const flight=getFreeFlight();if(flight?.active){wrapElement.classList.toggle('pointer-locked',locked);onFreeFlightHint(locked?'WASD 飞行 · 空格上升 · Z 下降 · Shift 加速 · 滚轮调速 · Esc 释放':'点击画布继续控制视角');if(!locked)clearMovement();}
    if(locked)toast('鼠标已接管视角 · 按 Esc 释放鼠标');
  });
  document.addEventListener('pointerlockerror',()=>{onFreeFlightHint('鼠标锁定失败 · 点击画布重试');toast('鼠标锁定失败：请允许页面使用鼠标锁定');});
  wrapElement.addEventListener('pointerdown',event=>{
    const rect=canvas.getBoundingClientRect(),ratio=devicePixelRatio||1,x=(event.clientX-rect.left)*ratio,y=(event.clientY-rect.top)*ratio;
    const camera3d=getCamera3d(),orbit=getOrbit();
    if(getViewMode()==='3d'){
      const flight=getFreeFlight();
      if(flight?.active){if(event.button===0&&!document.pointerLockElement){const request=getLockedCanvas()?.requestPointerLock?.();if(request&&typeof request.catch==='function')request.catch(()=>{});}return;}
      if(event.button===0){selectAt(x,y);drag={mode:'rotate',x:event.clientX,y:event.clientY,yaw:orbit.yaw,pitch:orbit.pitch};}
      else if(event.button===2||event.shiftKey||event.button===1)drag={mode:'camera-pan',x:event.clientX,y:event.clientY,target:{...cameraTarget()},distance:camera3d.distance};
      return;
    }
    wrapElement.setPointerCapture(event.pointerId);const hit=selectAt(x,y),camera=getCamera();
    drag=hit?{mode:'body',x:event.clientX,y:event.clientY}:{mode:'pan',x:event.clientX,y:event.clientY,cx:camera.x,cy:camera.y};
  });
  canvas.addEventListener('contextmenu',event=>event.preventDefault());wrapElement.addEventListener('contextmenu',event=>event.preventDefault());
  window.addEventListener('keydown',event=>{
    if(event.code==='KeyP'&&getViewMode()==='3d'){event.preventDefault();toggleRun();return;}
    if(getViewMode()!=='3d'||!movementCodes.has(event.code)||!getFreeFlight()?.active)return;
    if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    movementKeys.add(event.code);if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(event.code))event.preventDefault();
  });
  window.addEventListener('keyup',event=>movementKeys.delete(event.code));
  window.addEventListener('blur',()=>{clearMovement();drag=null;});
  document.addEventListener('mousemove',event=>{
    const flight=getFreeFlight();if(!flight?.active||document.pointerLockElement!==getLockedCanvas())return;
    applyFreeFlightLook(flight,event.movementX,event.movementY);draw();
  });
  wrapElement.addEventListener('pointermove',event=>{
    onSolarHover(event);if(getViewMode()==='3d'&&getFreeFlight()?.active)return;
    const orbit=getOrbit();if(!drag)return;
    if(drag.mode==='rotate'){orbit.yaw=drag.yaw-(event.clientX-drag.x)*.008;orbit.pitch=Math.max(-1.52,Math.min(1.52,drag.pitch-(event.clientY-drag.y)*.008));draw();return;}
    if(drag.mode==='camera-pan'){
      unlockTargetFollow({message:false});const camera3d=getCamera3d();camera3d.targetId=null;const basis=cameraBasis(),f=Math.min(canvas.width,canvas.height)*.92;
      const dx=(event.clientX-drag.x)*(devicePixelRatio||1)*drag.distance/f,dy=(event.clientY-drag.y)*(devicePixelRatio||1)*drag.distance/f;
      camera3d.target={x:drag.target.x-basis.right.x*dx+basis.up.x*dy,y:drag.target.y-basis.right.y*dx+basis.up.y*dy,z:drag.target.z-basis.right.z*dx+basis.up.z*dy};draw();return;
    }
    if(drag.mode==='pan'){const camera=getCamera();camera.x=drag.cx-(event.clientX-drag.x)/(camera.scale*(devicePixelRatio||1));camera.y=drag.cy-(event.clientY-drag.y)/(camera.scale*(devicePixelRatio||1));draw();}
  });
  wrapElement.addEventListener('pointerup',()=>{drag=null;});wrapElement.addEventListener('pointercancel',()=>{drag=null;});wrapElement.addEventListener('pointerleave',onSolarHoverLeave);
  wrapElement.addEventListener('wheel',event=>{
    event.preventDefault();const flight=getFreeFlight();
    if(getViewMode()==='3d'&&flight?.active)onFreeFlightSpeed(adjustFlightSpeedMultiplier(flight,event.deltaY));
    else if(getViewMode()==='3d'){const camera3d=getCamera3d();camera3d.distance=Math.max(.08,Math.min(500,camera3d.distance*(event.deltaY<0?.88:1.14)));setTargetFollowDistance(camera3d.distance);}
    else if(isSolarSystem2D())zoomSolar2D(event.deltaY);else setBodySizeScale(zoom2DScale(getBodySizeScale(),event.deltaY));
    draw();
  },{passive:false});
  function updateCameraMovement(elapsed){
    const flight=getFreeFlight();if(getViewMode()!=='3d'||!getSolarRenderer()||!flight?.active)return;
    const moved=stepFreeFlight(flight,getCamera3d().bodies||[],movementKeys,elapsed),camera3d=getCamera3d();
    camera3d.target={...flight.position};camera3d.targetId=null;if(moved)draw();
  }
  function clear(){drag=null;clearMovement();}
  return {updateCameraMovement,clear,clearMovement};
}