import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';

const TEXTURE_ROOT='https://spaceengine.solarsystemscope.com/textures/download/';
const TEXTURES={
 sun:'2k_sun.jpg',mercury:'2k_mercury.jpg',venus:'2k_venus_atmosphere.jpg',venusSurface:'2k_venus_surface.jpg',
 earth:'2k_earth_daymap.jpg',earthClouds:'2k_earth_clouds.jpg',
 mars:'2k_mars.jpg',jupiter:'2k_jupiter.jpg',saturn:'2k_saturn.jpg',
 saturnRing:'2k_saturn_ring_alpha.png',uranus:'2k_uranus.jpg',neptune:'2k_neptune.jpg'
};
const RADII={sun:.16,mercury:.018,venus:.026,earth:.028,mars:.021,jupiter:.105,saturn:.092,uranus:.046,neptune:.044};
const SPIN={sun:.025,mercury:.004,venus:-.0015,earth:.035,mars:.033,jupiter:.085,saturn:.075,uranus:-.025,neptune:.03};
const COLORS={sun:0xffc15b,mercury:0x9d9287,venus:0xd8b98d,earth:0x4b8ed0,mars:0xb65d42,jupiter:0xc8a17e,saturn:0xd8c49b,uranus:0x83cbd0,neptune:0x426bca};

export class SolarSystemRenderer{
 constructor(container){
  this.container=container;this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;
  this.renderer.domElement.setAttribute('aria-label','Three-dimensional textured solar system');
  this.renderer.domElement.style.cssText='width:100%;height:100%;display:block';
  container.appendChild(this.renderer.domElement);
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x030712);
  this.camera=new THREE.PerspectiveCamera(57,1,.002,1500);this.camera.up.set(0,1,0);
  this.scene.add(new THREE.AmbientLight(0x9ab5e0,.16));
  this.sunLight=new THREE.PointLight(0xffefcf,180,0,2);this.scene.add(this.sunLight);
  this.loader=new THREE.TextureLoader();this.loader.setCrossOrigin('anonymous');
  this.textures={};this.bodies=new Map();this.trailLines=new Map();this.selectedHalo=null;
  this.starField=this.makeStarField();this.scene.add(this.starField);this.makeOrbitGuides();
  this.ready=false;this.readyPromise=this.loadTextures().then(()=>{this.ready=true;});
 }
 makeOrbitGuides(){
  const radii=[.387,.723,1,1.524,5.203,9.537,19.19,30.07];
  for(const radius of radii){const pts=[];for(let i=0;i<256;i++){const a=i/256*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*radius,0,Math.sin(a)*radius));}const geo=new THREE.BufferGeometry().setFromPoints(pts);const line=new THREE.LineLoop(geo,new THREE.LineBasicMaterial({color:0x53708e,transparent:true,opacity:.18}));this.scene.add(line);}
 }
 makeStarField(){
  const count=2600,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=360+Math.random()*100;const q=Math.sqrt(1-u*u);positions[i*3]=r*q*Math.cos(a);positions[i*3+1]=r*u;positions[i*3+2]=r*q*Math.sin(a);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));
  return new THREE.Points(g,new THREE.PointsMaterial({color:0xb9d7ff,size:.42,sizeAttenuation:false,transparent:true,opacity:.78}));
 }
 loadTexture(name){
  return new Promise(resolve=>this.loader.load(TEXTURE_ROOT+name,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());resolve(t);},undefined,()=>resolve(null)));
 }
 async loadTextures(){
  const entries=Object.entries(TEXTURES);const loaded=await Promise.all(entries.map(async([key,file])=>[key,await this.loadTexture(file)]));
  this.textures=Object.fromEntries(loaded);if(loaded.filter(([,texture])=>texture).length<7)throw new Error('Planet texture maps could not be loaded. Check access to the texture host.');
 }
 makeLabel(name,radius){
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
  x.font='600 48px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=9;x.strokeStyle='rgba(3,8,18,.92)';x.strokeText(name,256,64);x.fillStyle='#e5efff';x.fillText(name,256,64);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sprite.scale.set(radius*5.6,radius*1.4,1);sprite.position.y=radius*1.65;return sprite;
 }
 createBody(body){
  const id=body.id,r=RADII[id]||.1,texture=this.textures[id]||null,isSun=id==='sun';
  const geometry=new THREE.SphereGeometry(r,72,56);
  const material=isSun?new THREE.MeshBasicMaterial({map:texture||null,color:texture?0xffffff:(COLORS[id]||0xffffff)}):
   new THREE.MeshStandardMaterial({map:texture||null,color:texture?0xffffff:(COLORS[id]||0xffffff),roughness:.92,metalness:0});
  const sphere=new THREE.Mesh(geometry,material);sphere.userData.spin=SPIN[id]||.02;this.scene.add(sphere);
  const entry={sphere,radius:r,label:this.makeLabel(body.name,r),clouds:null,ring:null};
  this.scene.add(entry.label);
  if(id==='earth'&&this.textures.earthClouds){
   const cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,alphaMap:this.textures.earthClouds,transparent:true,opacity:.64,depthWrite:false,roughness:1});
   entry.clouds=new THREE.Mesh(new THREE.SphereGeometry(r*1.012,72,56),cloudMat);this.scene.add(entry.clouds);
  }
  if(id==='earth'||id==='venus'){
   const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(r*1.055,48,40),new THREE.MeshBasicMaterial({color:id==='earth'?0x4b9bff:0xd9b98d,transparent:true,opacity:id==='earth'?.105:.055,side:THREE.BackSide,depthWrite:false}));
   this.scene.add(atmosphere);entry.atmosphere=atmosphere;
  }
  if(id==='saturn'){
   const ringGeometry=new THREE.RingGeometry(r*1.28,r*2.42,160);
   const ringMaterial=new THREE.MeshStandardMaterial({map:this.textures.saturnRing||null,color:this.textures.saturnRing?0xffffff:0xc8b58c,transparent:true,opacity:.92,side:THREE.DoubleSide,roughness:1,depthWrite:false});
   entry.ring=new THREE.Mesh(ringGeometry,ringMaterial);entry.ring.rotation.x=Math.PI/2;entry.ring.rotation.z=.46;this.scene.add(entry.ring);
  }
  this.bodies.set(id,entry);return entry;
 }
 syncBodies(bodies){
  const focal=this.container.clientHeight*.5/Math.tan(THREE.MathUtils.degToRad(this.camera.fov*.5));
  for(const body of bodies){if(!this.bodies.has(body.id))this.createBody(body);const o=this.bodies.get(body.id),p=new THREE.Vector3(body.x,body.z||0,body.y);o.sphere.position.copy(p);o.sphere.rotation.y+=o.sphere.userData.spin*.016;
   const depth=Math.max(.001,this.camera.position.distanceTo(p)),projected=o.radius*focal/depth,displayScale=Math.max(1,2.2/Math.max(.0001,projected));o.displayScale=displayScale;o.sphere.scale.setScalar(displayScale);
   o.label.position.set(p.x,p.y+o.radius*1.65*displayScale,p.z);o.label.scale.set(o.radius*5.6*displayScale,o.radius*1.4*displayScale,1);
   if(o.clouds){o.clouds.position.copy(p);o.clouds.scale.setScalar(displayScale);o.clouds.rotation.y+=.0007;}
   if(o.atmosphere){o.atmosphere.position.copy(p);o.atmosphere.scale.setScalar(displayScale);}
   if(o.ring){o.ring.position.copy(p);o.ring.scale.setScalar(displayScale);}
  }
 }
 syncTrails(trails,enabled){
  if(!enabled)return;
  for(const [id,points] of trails){if(points.length<2)continue;const old=this.trailLines.get(id);if(old?.userData.count===points.length)continue;
   if(old){this.scene.remove(old);old.geometry.dispose();}
   const vertices=points.map(p=>new THREE.Vector3(p.x,p.z||0,p.y));const geo=new THREE.BufferGeometry().setFromPoints(vertices);
   const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:COLORS[id]||0x83bce8,transparent:true,opacity:.52}));line.userData.count=points.length;this.scene.add(line);this.trailLines.set(id,line);
  }
 }
 render(bodies,cameraState,orbitState,selectedId,trails,showTrails=true,showLabels=true){
  if(!this.ready)return;
  const targetBody=cameraState.targetId?bodies.find(b=>b.id===cameraState.targetId):null;
  const target=targetBody?new THREE.Vector3(targetBody.x,targetBody.z||0,targetBody.y):new THREE.Vector3(cameraState.target.x,cameraState.target.z||0,cameraState.target.y);
  const distance=Math.max(.025,cameraState.distance),yaw=orbitState.yaw,pitch=orbitState.pitch,cp=Math.cos(pitch);
  this.camera.position.set(target.x+distance*cp*Math.sin(yaw),target.y+distance*Math.sin(pitch),target.z-distance*cp*Math.cos(yaw));
  this.camera.lookAt(target);this.syncBodies(bodies);this.syncTrails(trails,showTrails);
  for(const [id,o] of this.bodies)o.label.visible=showLabels;
  this.sunLight.position.set(0,0,0);
  const selected=this.bodies.get(selectedId);if(selected){if(!this.selectedHalo){this.selectedHalo=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshBasicMaterial({color:0xe7f3ff,wireframe:true,transparent:true,opacity:.36}));this.scene.add(this.selectedHalo);}this.selectedHalo.visible=true;this.selectedHalo.position.copy(selected.sphere.position);this.selectedHalo.scale.setScalar(selected.radius*1.16*(selected.displayScale||1));}else if(this.selectedHalo)this.selectedHalo.visible=false;
  const w=this.container.clientWidth,h=this.container.clientHeight;if(w&&h){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);}
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.renderer.dispose();for(const o of this.bodies.values()){o.sphere.geometry.dispose();}this.container.removeChild(this.renderer.domElement);}
}
