// Low-precision Keplerian planetary positions for visualization (approximately 1800–2050).
// This is not a replacement for JPL DE ephemerides.
const D=Math.PI/180, C=36525;
const P=[
['sun', '太阳',1,0,0,0,0,0,0,0,0,0,0,.32,'#ffd166'],
['mercury','水星',1.6601e-7,.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.25032350,149472.67411175,77.45779628,.16047689,.025,'#b9a58c'],
['venus','金星',2.4478e-6,.72333566,.00000390,.00677672,-.00004107,3.39467605,-.00078890,181.97909950,58517.81538729,131.60246718,.00268329,.04,'#e6b77b'],
['earth','地球',3.0035e-6,1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,.043,'#68b8ff'],
['mars','火星',3.2272e-7,1.52371034,.00001847,.09339410,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,.03,'#e88765'],
['jupiter','木星',9.5458e-4,5.202887,.0000-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,.14,'#d7ad87'],
['saturn','土星',2.8581e-4,9.53667594,-.00125060,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,.12,'#e6cf91'],
['uranus','天王星',4.3662e-5,19.18916464,-.00196176,.04725744,-.00004397,.77263783,-.00242939,313.23810451,428.48202785,170.95427630,.40805281,.08,'#8edbd7'],
['neptune','海王星',5.1514e-5,30.06992276,.00026291,.00859048,.00005105,1.77004347,.00035372,-55.12002969,218.45945325,44.96476227,-.32241464,.08,'#668bff']
];
const names=P.map(p=>p[1]);
const mod=x=>((x%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
function kepler(M,e){let E=M;for(let i=0;i<15;i++){const q=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=q;if(Math.abs(q)<1e-13)break;}return E;}
function state(p,T){
 if(p[0]==='sun')return{x:0,y:0,z:0,vx:0,vy:0,vz:0};
 const [id,name,m,a0,ad,e0,ed,i0,idot,l0,ld,varpi0,vard]=p;
 const a=a0+ad*T,e=e0+ed*T,I=(i0+idot*T)*D,L=(l0+ld*T)*D,varpi=(varpi0+vard*T)*D;
 const node0=({mercury:48.33076593,venus:76.67984255,earth:0,mars:49.55953891,jupiter:100.47390909,saturn:113.66242448,uranus:74.01692503,neptune:131.78422574})[id];
 const nodeRate=({mercury:-.12534081,venus:-.27769418,earth:0,mars:-.29257343,jupiter:.20469106,saturn:-.28867794,uranus:.04240589,neptune:-.00508664})[id];
 const node=(node0+nodeRate*T)*D,omega=varpi-node,M=mod(L-varpi),E=kepler(M,e);
 const n=2*Math.PI/Math.pow(a,1.5),dEdt=n/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),vx=-a*Math.sin(E)*dEdt,vy=a*Math.sqrt(1-e*e)*Math.cos(E)*dEdt;
 const co=Math.cos(omega),so=Math.sin(omega),cn=Math.cos(node),sn=Math.sin(node),ci=Math.cos(I),si=Math.sin(I);
 const A=cn*co-sn*so*ci,B=-cn*so-sn*co*ci,C1=sn*co+cn*so*ci,D1=-sn*so+cn*co*ci,E1=so*si,F=co*si;
 return{x:A*x+B*y,y:C1*x+D1*y,z:E1*x+F*y,vx:A*vx+B*vy,vy:C1*vx+D1*vy,vz:E1*vx+F*vy};
}
export function buildSolarSystemFromOrbitalElements(date){
 const ms=Date.parse(date+'T00:00:00Z');if(!Number.isFinite(ms))throw new Error('日期无效');
 const jd=ms/86400000+2440587.5,T=(jd-2451545)/C;
 if(T < -2 || T > 1.5)throw new Error('简化轨道根数适用于约 1800—2050 年');
 const states=P.map(p=>({...p,...state(p,T)})),total=states.reduce((s,b)=>s+b[2],0);
 const center={x:0,y:0,z:0,vx:0,vy:0,vz:0};
 for(const b of states)for(const k of Object.keys(center))center[k]+=b[2]*b[k];
 const bodies=states.map(b=>({id:b[0],name:b[1],mass:b[2],x:b.x-center.x/total,y:b.y-center.y/total,z:b.z-center.z/total,vx:b.vx-center.vx/total,vy:b.vy-center.vy/total,vz:b.vz-center.vz/total,radius:b[13],color:b[14],type:b[0]==='sun'?'star':'planet',source:'Keplerian orbital elements'}));
 return{bodies,date,jd,G:4*Math.PI*Math.PI,softening:1e-5,collision:false,source:'低精度开普勒轨道根数',units:'AU / year / solar mass'};
}
export const ephemerisPlanetNames=names;
