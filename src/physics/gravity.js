/** Newtonian N-body acceleration with Plummer softening (2D or 3D). */
export function accelerations(bodies,G=1,softening=.8){
  const out=bodies.map(()=>({x:0,y:0,z:0})),eps2=softening*softening;
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,dz=(b.z||0)-(a.z||0);
    const r2=dx*dx+dy*dy+dz*dz+eps2,invR3=1/(r2*Math.sqrt(r2)),fA=G*b.mass*invR3,fB=G*a.mass*invR3;
    out[i].x+=dx*fA;out[i].y+=dy*fA;out[i].z+=dz*fA;out[j].x-=dx*fB;out[j].y-=dy*fB;out[j].z-=dz*fB;
  }return out;
}
export function totalEnergy(bodies,G=1,softening=.8){
  let kinetic=0,potential=0;
  for(let i=0;i<bodies.length;i++){const a=bodies[i],vz=a.vz||0;kinetic+=.5*a.mass*(a.vx*a.vx+a.vy*a.vy+vz*vz);
    for(let j=i+1;j<bodies.length;j++){const b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,dz=(b.z||0)-(a.z||0);potential-=G*a.mass*b.mass/Math.sqrt(dx*dx+dy*dy+dz*dz+softening*softening);}}
  return{kinetic,potential,total:kinetic+potential};
}
export function momentum(bodies){return bodies.reduce((p,b)=>({x:p.x+b.mass*b.vx,y:p.y+b.mass*b.vy,z:p.z+b.mass*(b.vz||0)}),{x:0,y:0,z:0});}
export function angularMomentum(bodies){return bodies.reduce((l,b)=>{const z=b.z||0,vz=b.vz||0;return{x:l.x+b.mass*(b.y*vz-z*b.vy),y:l.y+b.mass*(z*b.vx-b.x*vz),z:l.z+b.mass*(b.x*b.vy-b.y*b.vx)};},{x:0,y:0,z:0});}