const MIN_SPEED = 0.025, MAX_SPEED = 8, MIN_MULTIPLIER = 0.1, MAX_MULTIPLIER = 20;
export function clampPointerDelta(value) { return Math.max(-100, Math.min(100, Number(value) || 0)); }
export function applyFreeFlightLook(flight, movementX, movementY, sensitivity = 0.0025) {
  flight.yaw -= clampPointerDelta(movementX) * sensitivity;
  flight.pitch = Math.max(-85 * Math.PI / 180, Math.min(85 * Math.PI / 180, flight.pitch - clampPointerDelta(movementY) * sensitivity));
  return flight;
}
export function freeFlightForward(yaw, pitch) { const cp=Math.cos(pitch); return {x:-Math.sin(yaw)*cp,y:Math.sin(pitch),z:-Math.cos(yaw)*cp}; }
export function freeFlightRight(yaw) { return {x:Math.cos(yaw),y:0,z:-Math.sin(yaw)}; }
export function adaptiveFlightSpeed(position,bodies,multiplier=1) {
  let nearest=Infinity;
  for(const body of bodies||[]){const dx=position.x-body.x,dy=position.y-(body.z||0),dz=position.z-body.y;nearest=Math.min(nearest,Math.hypot(dx,dy,dz));}
  if(!Number.isFinite(nearest))nearest=1;
  return Math.max(MIN_SPEED,Math.min(MAX_SPEED,Math.max(.08,Math.min(12,nearest))*.55))*Math.max(MIN_MULTIPLIER,Math.min(MAX_MULTIPLIER,multiplier));
}
export function stepFreeFlight(flight,bodies,keys,elapsed) {
  const dt=Math.max(0,Math.min(.05,Number(elapsed)||0));if(!dt||!flight?.active)return false;
  const f=freeFlightForward(flight.yaw,flight.pitch),r=freeFlightRight(flight.yaw);let x=0,y=0,z=0;
  if(keys.has('KeyW')){x+=f.x;y+=f.y;z+=f.z;}if(keys.has('KeyS')){x-=f.x;y-=f.y;z-=f.z;}
  if(keys.has('KeyD')){x+=r.x;z+=r.z;}if(keys.has('KeyA')){x-=r.x;z-=r.z;}
  if(keys.has('Space'))y++;if(keys.has('KeyZ'))y--;
  const length=Math.hypot(x,y,z);if(length){x/=length;y/=length;z/=length;}
  const speed=adaptiveFlightSpeed(flight.position,bodies,flight.speedMultiplier)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?3.5:1);
  const response=1-Math.exp(-(length?8:2.4)*dt);
  flight.velocity.x+=(x*speed-flight.velocity.x)*response;flight.velocity.y+=(y*speed-flight.velocity.y)*response;flight.velocity.z+=(z*speed-flight.velocity.z)*response;
  flight.position.x+=flight.velocity.x*dt;flight.position.y+=flight.velocity.y*dt;flight.position.z+=flight.velocity.z*dt;
  return length>0||Math.hypot(flight.velocity.x,flight.velocity.y,flight.velocity.z)>1e-5;
}
export function adjustFlightSpeedMultiplier(flight,deltaY) {
  flight.speedMultiplier=Math.max(MIN_MULTIPLIER,Math.min(MAX_MULTIPLIER,flight.speedMultiplier*(deltaY<0?1.12:1/1.12)));
  return flight.speedMultiplier;
}