import{stepVelocityVerlet}from'./integrator.js';import{totalEnergy,momentum,angularMomentum}from'./gravity.js';
const cloneBody=b=>({...b,z:b.z??0,vz:b.vz??0});
export class GravitySystem{
constructor({bodies=[],G=1,softening=.8,collision=true,time=0}={}){this.bodies=bodies.map(cloneBody);this.G=G;this.softening=softening;this.collision=collision;this.time=time||0;}
step(dt){stepVelocityVerlet(this.bodies,dt,this.G,this.softening);this.time+=dt;if(this.collision)this.mergeCollisions();}
mergeCollisions(){let merged=true;while(merged){merged=false;outer:for(let i=0;i<this.bodies.length;i++)for(let j=i+1;j<this.bodies.length;j++){const a=this.bodies[i],b=this.bodies[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,min=(a.radius||4)+(b.radius||4);if(dx*dx+dy*dy+dz*dz<=min*min){const m=a.mass+b.mass,keep={...a,mass:m,x:(a.x*a.mass+b.x*b.mass)/m,y:(a.y*a.mass+b.y*b.mass)/m,z:(a.z*a.mass+b.z*b.mass)/m,vx:(a.vx*a.mass+b.vx*b.mass)/m,vy:(a.vy*a.mass+b.vy*b.mass)/m,vz:(a.vz*a.mass+b.vz*b.mass)/m,radius:Math.sqrt((a.radius||4)**2+(b.radius||4)**2),name:(a.name||'Body')+' + '+(b.name||'Body'),color:a.mass>=b.mass?a.color:b.color};this.bodies.splice(j,1);this.bodies[i]=keep;merged=true;break outer;}}}}
diagnostics(){const e=totalEnergy(this.bodies,this.G,this.softening),p=momentum(this.bodies),l=angularMomentum(this.bodies);return{...e,momentum:Math.hypot(p.x,p.y,p.z),momentumVector:p,angularMomentum:Math.hypot(l.x,l.y,l.z),angularMomentumVector:l,time:this.time,count:this.bodies.length};}
snapshot(){return{G:this.G,softening:this.softening,collision:this.collision,time:this.time,bodies:this.bodies.map(cloneBody)};}
static fromSnapshot(s){return new GravitySystem(s);}
}