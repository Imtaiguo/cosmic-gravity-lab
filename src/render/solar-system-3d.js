import * as THREE from '../three/three.module.min.js';
const TEXTURE_ROOT = new URL('../../assets/textures/solar-system/', import.meta.url);
const FILES={sun:'2k_sun.jpg',mercury:'2k_mercury.jpg',venus:'2k_venus_atmosphere.jpg',earth:'2k_earth_daymap.jpg',earthClouds:'2k_earth_clouds.jpg',mars:'2k_mars.jpg',jupiter:'2k_jupiter.jpg',saturn:'2k_saturn.jpg',saturnRing:'2k_saturn_ring_alpha.png',uranus:'2k_uranus.jpg',neptune:'2k_neptune.jpg'};
const RADII={sun:.16,mercury:.018,venus:.026,earth:.028,mars:.021,jupiter:.105,saturn:.092,uranus:.046,neptune:.044};
const SPIN={sun:.025,mercury:.004,venus:-.0015,earth:.035,mars:.033,jupiter:.085,saturn:.075,uranus:-.025,neptune:.03};
const COLORS={sun:0xffc15b,mercury:0x9d9287,venus:0xd8b98d,earth:0x4b8ed0,mars:0xb65d42,jupiter:0xc8a17e,saturn:0xd8c49b,uranus:0x83cbd0,neptune:0x426bca};
export class SolarSystemRenderer{
 constructor(container,onProgress=()=>{}){
  this.container=container;this.onProgress=onProgress;this.disposed=false;this.textures={};this.bodies=new Map();this.trailLines=new Map();this.selectedHalo=null;
  try {
   this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  } catch (error) {
   throw new Error('WebGL 2 渲染器创建失败。浏览器可能禁用了 WebGL 2，或显卡驱动无法创建图形上下文。', {cause:error});
  }this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;this.renderer.domElement.style.cssText='width:100%;height:100%;display:block';container.appendChild(this.renderer.domElement);this.debugOverlay=document.createElement('div');this.debugOverlay.className='camera-debug-readout';this.debugOverlay.style.cssText='position:absolute;z-index:10;top:10px;left:10px;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:6px 9px;border:1px solid rgba(110,145,185,.38);border-radius:6px;background:rgba(2,9,20,.82);color:#eaf3ff;font:11px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;pointer-events:none;';this.debugOverlay.textContent='ORBIT | camera.position (0.000, 0.000, 0.000) | yaw(y) 0.0° | pitch(x) 0.0°';container.appendChild(this.debugOverlay);
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x030712);this.camera=new THREE.PerspectiveCamera(57,1,.002,1500);this.scene.add(new THREE.AmbientLight(0x9ab5e0,.16));this.sunLight=new THREE.PointLight(0xffefcf,180,0,2);this.scene.add(this.sunLight);
  this.loader=new THREE.TextureLoader();this.loader.setCrossOrigin('anonymous');this.lastWidth=0;this.lastHeight=0;this.scene.add(this.makeStars());this.makeOrbits();this.ready=true;
  // Textures are progressive enhancements: never gate scene creation or first render on them.
  this.texturePromise=this.loadTextures();
 }
 makeStars(){const n=2600,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=360+Math.random()*100,q=Math.sqrt(1-u*u);p[i*3]=r*q*Math.cos(a);p[i*3+1]=r*u;p[i*3+2]=r*q*Math.sin(a);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));return new THREE.Points(g,new THREE.PointsMaterial({color:0xb9d7ff,size:.42,sizeAttenuation:false,transparent:true,opacity:.78}));}
 makeOrbits(){for(const r of [.387,.723,1,1.524,5.203,9.537,19.19,30.07]){const p=[];for(let i=0;i<256;i++){const a=i/256*Math.PI*2;p.push(new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r));}this.scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0x53708e,transparent:true,opacity:.18})));}}
 loadOne(file){
  const url=new URL(file,TEXTURE_ROOT).href;
  return new Promise(resolve=>{
   let done=false;
   const finish=(result)=>{if(done)return;done=true;clearTimeout(timer);resolve(result);};
   const timer=setTimeout(()=>finish({texture:null,error:{file,url,reason:'timeout',message:'本地纹理加载超过 12 秒'}}),12000);
   this.loader.load(url,texture=>{
    if(done){texture.dispose();return;}
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
    finish({texture,error:null});
   },undefined,event=>{
    const detail=event?.type||'image-load-error';
    finish({texture:null,error:{file,url,reason:'image-load-error',message:`浏览器图片加载失败（${detail}）`}});
   });
  });
 }
 async loadTextures(){
  const entries=Object.entries(FILES);let complete=0,failed=[],errors=[];
  this.onProgress({completed:0,total:entries.length,failed:[],errors:[]});
  await Promise.all(entries.map(async([key,file])=>{
   const result=await this.loadOne(file);complete++;
   if(result.texture){if(!this.disposed){this.textures[key]=result.texture;this.applyTexture(key,result.texture);}else result.texture.dispose();}
   else{failed.push(file);if(result.error){errors.push(result.error);console.warn('[SolarSystemRenderer] Texture failed:',result.error);}}
   this.onProgress({completed:complete,total:entries.length,failed:[...failed],errors:[...errors]});
  }));
  const diagnostics=this.getDiagnostics();
  console.info('[SolarSystemRenderer] Texture diagnostics:',diagnostics);
  return{loaded:Object.keys(this.textures).length,failed,errors,diagnostics};
 }
 getDiagnostics(){
  const gl=this.renderer.getContext();
  const textures=Object.entries(FILES).map(([key,file])=>{
   const texture=this.textures[key]||null;
   const bodyKey=key==='earthClouds'?'earth':key==='saturnRing'?'saturn':key;
   const body=this.bodies.get(bodyKey);
   const material=key==='earthClouds'?body?.clouds?.material:key==='saturnRing'?body?.ring?.material:body?.sphere?.material;
   const boundTexture=key==='earthClouds'?material?.alphaMap:material?.map;
   const image=texture?.image;
   return{key,file,loaded:!!texture,imageComplete:image?.complete??null,width:image?.naturalWidth||image?.width||0,height:image?.naturalHeight||image?.height||0,materialCreated:!!material,materialBound:!!texture&&boundTexture===texture};
  });
  return{rendererReady:this.ready,contextLost:gl.isContextLost(),maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),gpuTextureCount:this.renderer.info.memory.textures,programCount:this.renderer.info.programs?.length??null,textures};
 }
 applyTexture(key,tex){if(key==='earthClouds'){const o=this.bodies.get('earth');if(o?.clouds){o.clouds.material.alphaMap=tex;o.clouds.material.needsUpdate=true;}return;}if(key==='saturnRing'){const o=this.bodies.get('saturn');if(o?.ring){o.ring.material.map=tex;o.ring.material.needsUpdate=true;}return;}const o=this.bodies.get(key);if(o){o.sphere.material.map=tex;o.sphere.material.color.set(0xffffff);o.sphere.material.needsUpdate=true;}}
 makeLabel(name,r,compact=false){const c=document.createElement('canvas');c.width=compact?256:512;c.height=compact?64:128;const x=c.getContext('2d');x.font=compact?'600 24px Arial,sans-serif':'600 48px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=compact?5:9;x.strokeStyle='rgba(3,8,18,.92)';x.strokeText(name,c.width/2,c.height/2);x.fillStyle='#e5efff';x.fillText(name,c.width/2,c.height/2);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.scale.set(r*5.6,r*1.4,1);return sprite;}
 createBody(body){const id=body.id,r=RADII[id]||.1,isSun=id==='sun',isStress=id.startsWith('stress-'),tex=this.textures[id]||null;const mat=isSun?new THREE.MeshBasicMaterial({map:tex,color:tex?0xffffff:(COLORS[id]||0xffffff)}):new THREE.MeshStandardMaterial({map:tex,color:tex?0xffffff:(COLORS[id]||0xffffff),roughness:.92});const sphere=new THREE.Mesh(new THREE.SphereGeometry(r,isStress?16:72,isStress?12:56),mat);sphere.userData.spin=SPIN[id]||.02;this.scene.add(sphere);const o={sphere,radius:r,label:this.makeLabel(body.name,r,isStress),clouds:null,ring:null};this.scene.add(o.label);
  if(id==='earth'){const cm=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.64,depthWrite:false,roughness:1,alphaMap:this.textures.earthClouds||null});o.clouds=new THREE.Mesh(new THREE.SphereGeometry(r*1.012,72,56),cm);this.scene.add(o.clouds);}
  if(id==='earth'||id==='venus'){o.atmosphere=new THREE.Mesh(new THREE.SphereGeometry(r*1.055,48,40),new THREE.MeshBasicMaterial({color:id==='earth'?0x4b9bff:0xd9b98d,transparent:true,opacity:id==='earth'?.105:.055,side:THREE.BackSide,depthWrite:false}));this.scene.add(o.atmosphere);}
  if(id==='saturn'){const rm=new THREE.MeshStandardMaterial({map:this.textures.saturnRing||null,color:this.textures.saturnRing?0xffffff:0xc8b58c,transparent:true,opacity:.92,side:THREE.DoubleSide,roughness:1,depthWrite:false});o.ring=new THREE.Mesh(new THREE.RingGeometry(r*1.28,r*2.42,160),rm);o.ring.rotation.x=Math.PI/2;o.ring.rotation.z=.46;this.scene.add(o.ring);}this.bodies.set(id,o);return o;}
 disposeBody(id,o){for(const object of [o.sphere,o.label,o.clouds,o.atmosphere,o.ring]){if(!object)continue;this.scene.remove(object);object.geometry?.dispose();if(object===o.label)object.material?.map?.dispose();if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material?.dispose();}this.bodies.delete(id);}
 syncBodies(bodies){const liveIds=new Set(bodies.map(b=>b.id));for(const[id,o]of this.bodies){if(!liveIds.has(id))this.disposeBody(id,o);}const focal=this.container.clientHeight*.5/Math.tan(THREE.MathUtils.degToRad(this.camera.fov*.5));for(const b of bodies){if(!this.bodies.has(b.id))this.createBody(b);const o=this.bodies.get(b.id),p=new THREE.Vector3(b.x,b.z||0,b.y);o.sphere.position.copy(p);o.sphere.rotation.y+=o.sphere.userData.spin*.016;const depth=Math.max(.001,this.camera.position.distanceTo(p)),projected=o.radius*focal/depth,scale=Math.max(1,2.2/Math.max(.0001,projected));o.displayScale=scale;o.sphere.scale.setScalar(scale);o.label.position.set(p.x,p.y+o.radius*1.9*scale,p.z);const labelWidth=Math.max(o.radius*5.6*scale,depth*.085),labelHeight=Math.max(o.radius*1.4*scale,depth*.021);o.label.scale.set(labelWidth,labelHeight,1);if(o.clouds){o.clouds.position.copy(p);o.clouds.scale.setScalar(scale);o.clouds.rotation.y+=.0007;}if(o.atmosphere){o.atmosphere.position.copy(p);o.atmosphere.scale.setScalar(scale);}if(o.ring){o.ring.position.copy(p);o.ring.scale.setScalar(scale);}}}
 syncTrails(trails,enabled){const activeIds=new Set(enabled?[...trails].filter(([,points])=>points.length>=2).map(([id])=>id):[]);for(const[id,line]of this.trailLines){if(!activeIds.has(id)){this.scene.remove(line);line.geometry.dispose();line.material.dispose();this.trailLines.delete(id);}}if(!enabled)return;for(const[id,points]of trails){if(points.length<2)continue;const old=this.trailLines.get(id);if(old?.userData.count===points.length)continue;if(old){this.scene.remove(old);old.geometry.dispose();}const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,p.z||0,p.y)));const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:COLORS[id]||0x83bce8,transparent:true,opacity:.52}));line.userData.count=points.length;this.scene.add(line);this.trailLines.set(id,line);}}
 render(bodies,cameraState,orbitState,selectedId,trails,showTrails=true,showLabels=true){if(!this.ready||this.disposed)return;const flight=cameraState.freeFlight;if(flight?.active){this.debugMode='FPS';
   // In FPS mode the camera is positioned only from the independent flight position.
   // Do not derive it from cameraState.target, orbit angles, or a lookAt target.
   this.camera.position.set(flight.position.x,flight.position.z,flight.position.y);
   this.camera.rotation.order='YXZ';
   this.camera.rotation.set(flight.pitch,flight.yaw,0,'YXZ');
   const debugNow=performance.now();
   if(debugNow-(this.lastFreeFlightDebugAt||0)>=250){
    this.lastFreeFlightDebugAt=debugNow;
    console.log('[FPS Free Flight] camera pose',{
     x:Number(this.camera.position.x.toFixed(6)),y:Number(this.camera.position.y.toFixed(6)),z:Number(this.camera.position.z.toFixed(6)),
     simulationX:Number(flight.position.x.toFixed(6)),simulationY:Number(flight.position.y.toFixed(6)),simulationZ:Number(flight.position.z.toFixed(6)),
     yaw:Number(this.camera.rotation.y.toFixed(6)),pitch:Number(this.camera.rotation.x.toFixed(6)),roll:Number(this.camera.rotation.z.toFixed(6)),
     yawDeg:Number(THREE.MathUtils.radToDeg(this.camera.rotation.y).toFixed(2)),pitchDeg:Number(THREE.MathUtils.radToDeg(this.camera.rotation.x).toFixed(2))
    });
   }
  }else{this.debugMode='ORBIT';const b=cameraState.targetId?bodies.find(x=>x.id===cameraState.targetId):null,t=b?new THREE.Vector3(b.x,b.z||0,b.y):new THREE.Vector3(cameraState.target.x,cameraState.target.z||0,cameraState.target.y),d=Math.max(.025,cameraState.distance),yaw=orbitState.yaw,pitch=orbitState.pitch,cp=Math.cos(pitch);this.camera.position.set(t.x+d*cp*Math.sin(yaw),t.y+d*Math.sin(pitch),t.z-d*cp*Math.cos(yaw));this.camera.lookAt(t);}this.syncBodies(bodies);this.syncTrails(trails,showTrails);for(const[id,o]of this.bodies)o.label.visible=showLabels;this.sunLight.position.set(0,0,0);const selected=this.bodies.get(selectedId);if(selected){if(!this.selectedHalo){this.selectedHalo=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshBasicMaterial({color:0xe7f3ff,wireframe:true,transparent:true,opacity:.36}));this.scene.add(this.selectedHalo);}this.selectedHalo.visible=true;this.selectedHalo.position.copy(selected.sphere.position);this.selectedHalo.scale.setScalar(selected.radius*1.16*(selected.displayScale||1));}else if(this.selectedHalo)this.selectedHalo.visible=false;const w=this.container.clientWidth,h=this.container.clientHeight;if(w&&h&&(w!==this.lastWidth||h!==this.lastHeight)){this.lastWidth=w;this.lastHeight=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);}if(w&&h){this.debugOverlay.textContent=`${this.debugMode} | camera.position (${this.camera.position.x.toFixed(3)}, ${this.camera.position.y.toFixed(3)}, ${this.camera.position.z.toFixed(3)}) | yaw(y) ${THREE.MathUtils.radToDeg(this.camera.rotation.y).toFixed(1)}° | pitch(x) ${THREE.MathUtils.radToDeg(this.camera.rotation.x).toFixed(1)}°`;const renderStart=performance.now();this.renderer.render(this.scene,this.camera);this.lastRenderCpuMs=performance.now()-renderStart;}}
 getPerformanceStats(){const info=this.renderer.info;return{renderCpuMs:this.lastRenderCpuMs||0,calls:info.render.calls,triangles:info.render.triangles,points:info.render.points,geometries:info.memory.geometries,textures:info.memory.textures,programs:info.programs?.length??0,contextLost:this.renderer.getContext().isContextLost()};}
 dispose(){
  if(this.disposed)return;
  this.disposed=true;
  const sharedTextures=new Set(Object.values(this.textures));
  this.scene.traverse(object=>{
   object.geometry?.dispose();
   if(!object.material)return;
   const materials=Array.isArray(object.material)?object.material:[object.material];
   for(const material of materials){
    for(const value of Object.values(material)){
     if(value?.isTexture&&!sharedTextures.has(value))value.dispose();
    }
    material.dispose();
   }
  });
  for(const texture of sharedTextures)texture.dispose();
  this.renderer.dispose();
  if(this.renderer.domElement.parentNode===this.container)this.container.removeChild(this.renderer.domElement);if(this.debugOverlay?.parentNode===this.container)this.container.removeChild(this.debugOverlay);
 }
}
