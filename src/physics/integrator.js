import{accelerations}from'./gravity.js';
/** Velocity-Verlet integration in 3D; z/vz default to zero for legacy 2D scenes. */
export function stepVelocityVerlet(bodies,dt,G=1,softening=.8){
  if(!Number.isFinite(dt)||dt<=0)throw new RangeError('dt must be a positive finite number');
  const a0=accelerations(bodies,G,softening);
  for(let i=0;i<bodies.length;i++){const b=bodies[i];b.z??=0;b.vz??=0;b.x+=b.vx*dt+.5*a0[i].x*dt*dt;b.y+=b.vy*dt+.5*a0[i].y*dt*dt;b.z+=b.vz*dt+.5*a0[i].z*dt*dt;}
  const a1=accelerations(bodies,G,softening);
  for(let i=0;i<bodies.length;i++){const b=bodies[i];b.vx+=.5*(a0[i].x+a1[i].x)*dt;b.vy+=.5*(a0[i].y+a1[i].y)*dt;b.vz+=.5*(a0[i].z+a1[i].z)*dt;}
}