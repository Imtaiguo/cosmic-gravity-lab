// Purpose-built 2D solar-system presentation. Orbital state remains in AU;
// only the display projection is radially compressed for legibility.
const RADIAL_STOPS = [
  [0, 0], [.3871, 2.25], [.7233, 3.55], [1, 4.55], [1.5237, 5.75],
  [5.2029, 8.05], [9.5367, 9.65], [19.189, 11.35], [30.07, 12.75]
];
export const SOLAR_ORBITS = [
  ['mercury', .3871, .2056], ['venus', .7233, .0068], ['earth', 1, .0167],
  ['mars', 1.5237, .0934], ['jupiter', 5.2029, .0489], ['saturn', 9.5367, .0565],
  ['uranus', 19.189, .0463], ['neptune', 30.07, .0095]
];
export const SOLAR_BODY_STYLES = {
  sun: { radius: 13, color: '#ffd36e' },
  mercury: { radius: 3.7, color: '#b9a58c' },
  venus: { radius: 5.2, color: '#e6b77b' },
  earth: { radius: 5.5, color: '#43a9d5' },
  mars: { radius: 4.5, color: '#df765d' },
  jupiter: { radius: 9.4, color: '#d7ad87' },
  saturn: { radius: 8.2, color: '#e6cf91' },
  uranus: { radius: 6.2, color: '#8edbd7' },
  neptune: { radius: 6.1, color: '#527bdc' }
};
const LABELS = { sun: '太阳', mercury: '水星', venus: '金星', earth: '地球', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星' };
const lerp = (a, b, t) => a + (b - a) * t;
export function compressSolarDistance(distanceAu) {
  const distance = Math.max(0, Number(distanceAu) || 0);
  for (let i = 1; i < RADIAL_STOPS.length; i++) {
    const [r1, v1] = RADIAL_STOPS[i];
    if (distance <= r1) {
      const [r0, v0] = RADIAL_STOPS[i - 1];
      return lerp(v0, v1, (distance - r0) / (r1 - r0));
    }
  }
  const [r0, v0] = RADIAL_STOPS.at(-2), [r1, v1] = RADIAL_STOPS.at(-1);
  return v1 + Math.log1p(distance - r1) * (v1 - v0) / Math.log1p(r1 - r0);
}
export function mapSolarPosition(x, y, sunX = 0, sunY = 0) {
  const dx = x - sunX, dy = y - sunY, radius = Math.hypot(dx, dy);
  if (radius < 1e-12) return { x: 0, y: 0 };
  const mapped = compressSolarDistance(radius) / radius;
  return { x: dx * mapped, y: dy * mapped };
}
function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPlanet(ctx, body, point, radius, dpr, hovered) {
  const id = body.id;
  if (id === 'sun') {
    const glow = ctx.createRadialGradient(point.x, point.y, radius * .25, point.x, point.y, radius * 4.5);
    glow.addColorStop(0, 'rgba(255,205,105,.48)'); glow.addColorStop(.38, 'rgba(255,155,64,.16)'); glow.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(point.x, point.y, radius * 4.5, 0, Math.PI * 2); ctx.fill();
    const core = ctx.createRadialGradient(point.x - radius * .28, point.y - radius * .32, 1, point.x, point.y, radius);
    core.addColorStop(0, '#fff7cb'); core.addColorStop(.48, '#ffd76f'); core.addColorStop(1, '#f28a35');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill();
  } else {
    const gradient = ctx.createRadialGradient(point.x - radius * .32, point.y - radius * .36, radius * .04, point.x, point.y, radius * 1.25);
    gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(.18, body.color); gradient.addColorStop(.78, body.color); gradient.addColorStop(1, '#111a2a');
    ctx.fillStyle = gradient;
    if (id === 'saturn') {
      ctx.save(); ctx.translate(point.x, point.y); ctx.rotate(-.24);
      ctx.strokeStyle = 'rgba(226,207,155,.9)'; ctx.lineWidth = Math.max(2, radius * .34);
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.85, radius * .62, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(130,112,85,.75)'; ctx.lineWidth = Math.max(1, radius * .12);
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.38, radius * .43, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill();
    if (id === 'jupiter') {
      ctx.save(); ctx.beginPath(); ctx.arc(point.x, point.y, radius * .98, 0, Math.PI * 2); ctx.clip();
      ctx.strokeStyle = 'rgba(125,75,49,.55)'; ctx.lineWidth = Math.max(1, radius * .2);
      for (const y of [-.55, -.12, .28, .62]) { ctx.beginPath(); ctx.moveTo(point.x - radius, point.y + y * radius); ctx.lineTo(point.x + radius, point.y + y * radius); ctx.stroke(); }
      ctx.fillStyle = 'rgba(176,91,63,.9)'; ctx.beginPath(); ctx.ellipse(point.x + radius * .28, point.y + radius * .22, radius * .25, radius * .13, -.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (id === 'earth') {
      ctx.save(); ctx.beginPath(); ctx.arc(point.x, point.y, radius * .96, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = 'rgba(94,184,119,.95)'; ctx.beginPath(); ctx.ellipse(point.x - radius * .2, point.y - radius * .05, radius * .34, radius * .22, -.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(point.x + radius * .34, point.y + radius * .3, radius * .22, radius * .13, .4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (id === 'mars') {
      ctx.fillStyle = 'rgba(104,45,36,.55)'; ctx.beginPath(); ctx.arc(point.x + radius * .25, point.y - radius * .2, radius * .18, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (hovered) {
    ctx.strokeStyle = 'rgba(236,248,255,.95)'; ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath(); ctx.arc(point.x, point.y, radius + 7 * dpr, 0, Math.PI * 2); ctx.stroke();
  }
}
function placeLabels(ctx, items, width, height, dpr, sunItem = null) {
  const occupied = [];
  if (sunItem) { ctx.font = (12*dpr)+'px Manrope, sans-serif'; const sw=ctx.measureText('太阳').width; occupied.push({left:sunItem.point.x+15*dpr,right:sunItem.point.x+18*dpr+sw,top:sunItem.point.y-28*dpr,bottom:sunItem.point.y-10*dpr}); }
  const offsets = [[14,-16],[14,18],[-14,-16],[-14,18],[0,-25],[0,27],[25,0],[-25,0],[28,-18],[-28,18]];
  ctx.font = (11 * dpr) + 'px Manrope, sans-serif';
  for (const item of items) {
    const text = LABELS[item.body.id] || item.body.name;
    const tw = ctx.measureText(text).width, th = 15 * dpr;
    let chosen = null;
    for (const [ox, oy] of offsets) {
      const x = item.point.x + ox * dpr, y = item.point.y + oy * dpr;
      const left = ox < 0 ? x - tw : x, top = y - th;
      const box = { left, right: left + tw + 5 * dpr, top, bottom: top + th + 4 * dpr };
      if (box.left < 5 * dpr || box.right > width - 5 * dpr || box.top < 5 * dpr || box.bottom > height - 5 * dpr) continue;
      if (occupied.every(other => box.right < other.left || box.left > other.right || box.bottom < other.top || box.top > other.bottom)) { chosen = { x, y, box, ox, oy }; break; }
    }
    if (!chosen) continue;
    occupied.push(chosen.box);
    const anchorX = item.point.x + Math.sign(chosen.ox) * item.radius * .8;
    const anchorY = item.point.y + Math.sign(chosen.oy) * item.radius * .8;
    ctx.strokeStyle = 'rgba(169,198,224,.48)'; ctx.lineWidth = .75 * dpr;
    ctx.beginPath(); ctx.moveTo(anchorX, anchorY); ctx.lineTo(chosen.x + (chosen.ox < 0 ? -3 : 3) * dpr, chosen.y - 3 * dpr); ctx.stroke();
    roundedRect(ctx, chosen.box.left - 3 * dpr, chosen.box.top - 2 * dpr, chosen.box.right - chosen.box.left + 4 * dpr, chosen.box.bottom - chosen.box.top + 2 * dpr, 4 * dpr);
    ctx.fillStyle = 'rgba(5,12,24,.76)'; ctx.fill();
    ctx.fillStyle = '#e7f1ff'; ctx.textAlign = chosen.ox < 0 ? 'right' : 'left'; ctx.fillText(text, chosen.x, chosen.y); ctx.textAlign = 'left';
  }
}
export function drawSolarSystem2D({
  canvas, ctx, bodies, stars, worldToScreen, selectedId, hoveredBodyId, trails,
  showTrails = true, showLabels = true, showGravity = false, showVectors = false, pixelRatio = 1, zoom = 1
}) {
  const w = canvas.width, h = canvas.height, dpr = pixelRatio;
  const sun = bodies.find(body => body.id === 'sun');
  if (!sun) return;
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createRadialGradient(w * .48, h * .48, 0, w * .48, h * .48, Math.max(w,h) * .8);
  bg.addColorStop(0, '#101f38'); bg.addColorStop(.55, '#091426'); bg.addColorStop(1, '#040914');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  for (const [x,y,r,a,color] of [[.22,.28,.28,.09,'#254a78'],[.76,.68,.34,.07,'#563b72'],[.68,.18,.2,.055,'#1d6b70']]) {
    const nebula = ctx.createRadialGradient(w*x,h*y,0,w*x,h*y,Math.max(w,h)*r);
    nebula.addColorStop(0,color); nebula.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=nebula;ctx.fillRect(0,0,w,h);
  }
  for (const star of stars) {
    ctx.globalAlpha = star.a; ctx.fillStyle = '#c9e2ff'; ctx.beginPath();
    ctx.arc(star.x*w, star.y*h, Math.max(.5,star.r)*dpr, 0, Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (showGravity) {
    const origin = worldToScreen(sun.x,sun.y,sun.z||0);
    ctx.strokeStyle='rgba(126,190,224,.12)';ctx.lineWidth=.8*dpr;
    for(const body of bodies){if(body.id==='sun')continue;const p=worldToScreen(body.x,body.y,body.z||0);ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(p.x,p.y);ctx.stroke();}
  }
  // The display radii are intentionally not to scale; orbit locations remain simulation-driven. orbit locations remain simulation-driven.
  ctx.save(); ctx.strokeStyle = 'rgba(133,177,218,.19)'; ctx.lineWidth = .85*dpr;
  for (const [id,a,e] of SOLAR_ORBITS) {
    ctx.beginPath();
    for (let i=0;i<=180;i++) {
      const angle = i/180*Math.PI*2, radius = a*(1-e*e)/(1+e*Math.cos(angle));
      const point = worldToScreen(sun.x+radius*Math.cos(angle),sun.y+radius*Math.sin(angle),sun.z||0);
      if(i===0)ctx.moveTo(point.x,point.y);else ctx.lineTo(point.x,point.y);
    }
    ctx.stroke();
  }
  ctx.restore();
  const rendered = [];
  for (const body of bodies) {
    const point = worldToScreen(body.x,body.y,body.z||0);
    const style = SOLAR_BODY_STYLES[body.id] || {radius:5,color:body.color};
    const radius = style.radius*dpr*(body.id==='sun'?1:Math.min(1.12,Math.max(.72,zoom**.12)));
    if (showTrails && body.id!=='sun') {
      const points = trails?.get(body.id) || [];
      if (points.length>1) {
        ctx.beginPath(); points.forEach((p,i)=>{const q=worldToScreen(p.x,p.y,p.z||0);if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);});
        ctx.strokeStyle = style.color+'99'; ctx.lineWidth=1.15*dpr; ctx.stroke();
      }
    }
    drawPlanet(ctx,{...body,color:style.color},point,radius,dpr,body.id===hoveredBodyId);
    if (body.id===selectedId) { ctx.strokeStyle='#f4fbff';ctx.lineWidth=1.4*dpr;ctx.setLineDash([3*dpr,3*dpr]);ctx.beginPath();ctx.arc(point.x,point.y,radius+11*dpr,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]); }
    rendered.push({body,point,radius});
  }
  const sunItem=rendered.find(item=>item.body.id==='sun');
  if (showLabels) placeLabels(ctx,rendered.filter(item=>item.body.id!=='sun'),w,h,dpr,sunItem);
  if(sunItem && showLabels){ctx.font=(12*dpr)+'px Manrope,sans-serif';ctx.fillStyle='#ffe2a1';ctx.fillText('太阳',sunItem.point.x+18*dpr,sunItem.point.y-16*dpr);}
  // Motion direction cue: tangent arrow from the current velocity, not a fabricated orbit trace.
  if(showVectors) for(const item of rendered.filter(entry=>entry.body.id!=='sun')){
    const b=item.body, speed=Math.hypot(b.vx||0,b.vy||0);if(!speed)continue;
    const tip=worldToScreen(b.x+(b.vx||0)/speed*.12,b.y+(b.vy||0)/speed*.12,b.z||0);
    const dx=tip.x-item.point.x,dy=tip.y-item.point.y,len=Math.hypot(dx,dy)||1;
    ctx.strokeStyle='rgba(215,232,250,.6)';ctx.lineWidth=1*dpr;ctx.beginPath();ctx.moveTo(item.point.x,item.point.y);ctx.lineTo(item.point.x+dx/len*12*dpr,item.point.y+dy/len*12*dpr);ctx.stroke();
  }
  const oneAu = worldToScreen(sun.x+1,sun.y,sun.z||0), sunScreen = worldToScreen(sun.x,sun.y,sun.z||0);
  const scaleLength = Math.hypot(oneAu.x-sunScreen.x,oneAu.y-sunScreen.y);
  const scaleX = 18*dpr, scaleY = h-18*dpr;
  ctx.strokeStyle='rgba(210,229,248,.82)';ctx.lineWidth=1.4*dpr;ctx.beginPath();ctx.moveTo(scaleX,scaleY);ctx.lineTo(scaleX+scaleLength,scaleY);ctx.moveTo(scaleX,scaleY-4*dpr);ctx.lineTo(scaleX,scaleY+4*dpr);ctx.moveTo(scaleX+scaleLength,scaleY-4*dpr);ctx.lineTo(scaleX+scaleLength,scaleY+4*dpr);ctx.stroke();
  ctx.fillStyle='#a9bfd8';ctx.font=(9*dpr)+'px Manrope,sans-serif';ctx.fillText('1 AU · 压缩映射示意',scaleX,scaleY-7*dpr);
  if(zoom<.55){
    roundedRect(ctx,14*dpr,h-48*dpr,190*dpr,30*dpr,8*dpr);ctx.fillStyle='rgba(5,13,27,.78)';ctx.fill();
    ctx.fillStyle='#c5d8ed';ctx.font=(10*dpr)+'px Manrope,sans-serif';ctx.fillText('内行星群 · 放大查看细节',24*dpr,h-29*dpr);
  }
  roundedRect(ctx,14*dpr,14*dpr,205*dpr,44*dpr,8*dpr);ctx.fillStyle='rgba(5,13,27,.72)';ctx.fill();
  ctx.fillStyle='#d5e5f7';ctx.font=(10*dpr)+'px Manrope,sans-serif';ctx.fillText('距离已压缩显示 · 行星尺寸非真实比例',24*dpr,32*dpr);
  ctx.fillStyle='#8fa9c7';ctx.fillText('滚轮缩放 · 拖拽平移 · 点击天体查看',24*dpr,47*dpr);
  const hovered=rendered.find(item=>item.body.id===hoveredBodyId);
  if(hovered){
    const b=hovered.body,x=Math.min(w-190*dpr,Math.max(12*dpr,hovered.point.x+18*dpr)),y=Math.max(64*dpr,Math.min(h-76*dpr,hovered.point.y-48*dpr));
    roundedRect(ctx,x,y,178*dpr,62*dpr,9*dpr);ctx.fillStyle='rgba(4,11,22,.92)';ctx.fill();ctx.strokeStyle='rgba(140,190,230,.42)';ctx.lineWidth=dpr;ctx.stroke();
    ctx.fillStyle=SOLAR_BODY_STYLES[b.id]?.color||b.color;ctx.font='bold '+(12*dpr)+'px Manrope,sans-serif';ctx.fillText(b.name,x+11*dpr,y+19*dpr);
    ctx.fillStyle='#c4d5e8';ctx.font=(10*dpr)+'px Manrope,sans-serif';ctx.fillText(b.id==='sun'?'恒星 · 太阳系中心':(SOLAR_ORBITS.find(o=>o[0]===b.id)?.[1]||0).toFixed(3)+' AU · 公转天体',x+11*dpr,y+39*dpr);
    ctx.fillStyle='#8fa9c7';ctx.fillText('点击可在右侧查看完整科学参数',x+11*dpr,y+54*dpr);
  }
}
