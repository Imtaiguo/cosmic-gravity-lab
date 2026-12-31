const AU_KM=149597870.7;
const YEAR_SECONDS=365.25*86400;
const PLANETS=[
{id:'sun',name:'太阳',command:'10',mass:1,color:'#ffd166',radius:.32},
{id:'mercury',name:'水星',command:'199',mass:1.6601e-7,color:'#b9a58c',radius:.025},
{id:'venus',name:'金星',command:'299',mass:2.4478e-6,color:'#e6b77b',radius:.04},
{id:'earth',name:'地球',command:'399',mass:3.0035e-6,color:'#68b8ff',radius:5},
{id:'mars',name:'火星',command:'499',mass:3.2272e-7,color:'#e88765',radius:.03},
{id:'jupiter',name:'木星',command:'599',mass:9.5458e-4,color:'#d7ad87',radius:.14},
{id:'saturn',name:'土星',command:'699',mass:2.8581e-4,color:'#e6cf91',radius:.12},
{id:'uranus',name:'天王星',command:'799',mass:4.3662e-5,color:'#8edbd7',radius:.08},
{id:'neptune',name:'海王星',command:'899',mass:5.1514e-5,color:'#668bff',radius:7}
];
function parseCSV(line){const cells=[];let value='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){cells.push(value.trim());value='';}else value+=c;}cells.push(value.trim());return cells;}
export function parseHorizonsVector(text){const start=text.indexOf('$$SOE'),end=text.indexOf('$$EOE');if(start<0||end<0)throw new Error('JPL 文件中没有找到状态向量数据段（$$SOE / $$EOE）。');const line=text.slice(start+5,end).split(/\r?\n/).map(s=>s.trim()).find(Boolean);if(!line)throw new Error('JPL 文件没有包含指定日期的状态向量。');const c=parseCSV(line),nums=c.map(v=>Number(v.replace(/[D]/g,'E')));const[jd,,x,y,z,vx,vy,vz]=nums;if(![jd,x,y,z,vx,vy,vz].every(Number.isFinite))throw new Error('无法解析 JPL 状态向量：'+line);return{jd,x,y,z,vx,vy,vz};}
export function parseHorizonsExport(text){
 const target=text.match(/Target body name\s*:\s*[^\r\n]*?\((\d+)\)/i);
 if(!target)throw new Error('无法识别目标天体。请上传 Horizons 下载的原始 TXT 文件，不要另存为表格。');
 const def=PLANETS.find(p=>p.command===target[1]);
 if(!def)throw new Error('文件中的目标天体不在太阳和八大行星范围内（NAIF ID '+target[1]+'）。');
 const units=text.match(/Output units\s*:\s*(AU-D|KM-S|KM-D)/i)?.[1]?.toUpperCase();
 if(!units)throw new Error('无法识别文件的单位。请在 Horizons 的 Table Settings 中选择 AU-D 或 KM-S。');
 const v=parseHorizonsVector(text);
 let x=v.x,y=v.y,z=v.z,vx=v.vx,vy=v.vy,vz=v.vz;
 if(units==='KM-S'){x/=AU_KM;y/=AU_KM;z/=AU_KM;vx*=YEAR_SECONDS/AU_KM;vy*=YEAR_SECONDS/AU_KM;vz*=YEAR_SECONDS/AU_KM;}
 else if(units==='KM-D'){x/=AU_KM;y/=AU_KM;z/=AU_KM;vx*=365.25/AU_KM;vy*=365.25/AU_KM;vz*=365.25/AU_KM;}
 else {vx*=365.25;vy*=365.25;vz*=365.25;}
 return{id:def.id,name:def.name,mass:def.mass,x,y,z,vx,vy,vz,radius:def.radius,color:def.color,type:def.id==='sun'?'star':'planet',source:'JPL Horizons',jd:v.jd};
}
export function buildSolarSystemFromHorizonsExports(exportsByBody,date){
 const bodies=PLANETS.map(p=>exportsByBody[p.id]).filter(Boolean);
 if(bodies.length!==PLANETS.length){const missing=PLANETS.filter(p=>!exportsByBody[p.id]).map(p=>p.name);throw new Error('还缺少这些天体的星历文件：'+missing.join('、'));}
 return{bodies,date,center:'太阳系质心（SSB）',referenceFrame:'ICRF',referencePlane:'FRAME',units:'AU / year / solar mass',G:4*Math.PI*Math.PI,softening:1e-5,collision:false,source:'NASA/JPL Horizons'};
}
export const ephemerisPlanetNames=PLANETS.map(p=>p.name);
