const GOLDEN_ANGLE=Math.PI*(3-Math.sqrt(5));
const COLORS=['#7ec8ff','#ffd166','#e6a3ff','#ff9478','#78dfbd'];
export function buildStressScene(count){
 if(!Number.isInteger(count)||count<2||count>500)throw new RangeError('Stress-test body count must be an integer from 2 to 500.');
 const bodies=Array.from({length:count},(_,i)=>{
  const y=1-2*(i+.5)/count,radial=Math.sqrt(Math.max(0,1-y*y)),angle=GOLDEN_ANGLE*i;
  const x=12*radial*Math.cos(angle),z=12*radial*Math.sin(angle),orbitalSpeed=Math.sqrt(.1*count*.01/12)*.9;
  return{id:`stress-${i+1}`,name:`测试天体 ${i+1}`,mass:.01,x,y:12*y,z,vx:-z/12*orbitalSpeed,vy:0,vz:x/12*orbitalSpeed,radius:.04,color:COLORS[i%COLORS.length],type:'planet'};
 });
 return{bodies,G:.1,softening:.1};
}
