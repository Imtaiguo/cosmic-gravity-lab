import { drawSolarSystem2D } from './solar-system-2d.js';
/** Draw the shared 2D canvas scene without owning application state. */
export function renderCanvas2D({
  canvas, ctx, bodies, stars, viewMode, worldToScreen, bodySizeScale, selectedId,
  sortBodiesByDepth, sceneKey, trails, pixelRatio = 1,
  showGravity = false, showTrails = false, showVectors = false, showLabels = false,
  hoveredBodyId = null, solar2DZoom = 1,
  drawKeplerConicGuide = () => {}, drawKeplerPreviewGuide = () => {}, drawKeplerSectors = () => {}
}) {
  if (!canvas?.width || !canvas?.height) return;
  if (sceneKey === 'solar' && viewMode === '2d') {
    drawSolarSystem2D({ canvas, ctx, bodies, stars, worldToScreen, selectedId, hoveredBodyId, trails, showTrails, showLabels, showGravity, showVectors, pixelRatio, zoom: solar2DZoom });
    return;
  }
  const w = canvas.width;
  const h = canvas.height;
  const sun = bodies.find(body => body.id === 'sun' || body.type === 'star');

  ctx.clearRect(0, 0, w, h);
  const background = ctx.createRadialGradient(w * .5, h * .48, 0, w * .5, h * .48, Math.max(w, h) * .72);
  background.addColorStop(0, '#102039');
  background.addColorStop(.58, '#0a1424');
  background.addColorStop(1, '#070d18');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, w, h);

  for (const star of stars) {
    ctx.globalAlpha = star.a;
    ctx.fillStyle = '#c9e2ff';
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r * pixelRatio, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (showGravity && bodies.length < 45) {
    ctx.strokeStyle = 'rgba(114,215,232,.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = worldToScreen(bodies[i].x, bodies[i].y, bodies[i].z);
        const b = worldToScreen(bodies[j].x, bodies[j].y, bodies[j].z);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  drawKeplerConicGuide();
  drawKeplerPreviewGuide();
  drawKeplerSectors();

  if (showTrails) {
    for (const body of bodies) {
      if (['kepler', 'kepler3'].includes(sceneKey) && body.id !== 'test-planet') continue;
      const points = trails.get(body.id) || [];
      if (points.length < 1) continue;
      ctx.beginPath();
      points.forEach((point, index) => {
        const screen = worldToScreen(point.x, point.y, point.z);
        if (index === 0) ctx.moveTo(screen.x, screen.y);
        else ctx.lineTo(screen.x, screen.y);
      });
      const current = worldToScreen(body.x, body.y, body.z || 0);
      const last = points[points.length - 1];
      if (last && (last.x !== body.x || last.y !== body.y || last.z !== (body.z || 0))) {
        ctx.lineTo(current.x, current.y);
      }
      ctx.strokeStyle = body.color;
      ctx.lineWidth = (['kepler', 'kepler3'].includes(sceneKey) ? 1.7 : 1.1) * pixelRatio;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (['kepler', 'kepler3'].includes(sceneKey)) {
        ctx.save();
        ctx.shadowColor = body.color;
        ctx.shadowBlur = 5 * pixelRatio;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.stroke();
      }
    }
  }

  for (const body of sortBodiesByDepth(bodies)) {
    const point = worldToScreen(body.x, body.y, body.z);
    if (viewMode === '3d' && !point.visible) continue;
    const radius = Math.max(
      viewMode === '3d' ? 4 : 2.5,
      viewMode === '3d' ? body.radius * point.focal / Math.max(point.depth, .0001) : body.radius * bodySizeScale
    ) * pixelRatio;

    if (showVectors) {
      ctx.strokeStyle = body.color + 'bb';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      const tip = worldToScreen(
        body.x + body.vx * 16,
        body.y + body.vy * 16,
        (body.z || 0) + (body.vz || 0) * 16
      );
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius * 3.3);
    glow.addColorStop(0, body.color + '66');
    glow.addColorStop(1, body.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * 3.3, 0, Math.PI * 2);
    ctx.fill();

    if (viewMode === '3d' && sun && body.id !== 'sun') {
      const sunPoint = worldToScreen(sun.x, sun.y, sun.z);
      const lightX = sunPoint.x - point.x;
      const lightY = sunPoint.y - point.y;
      const length = Math.hypot(lightX, lightY) || 1;
      const gradient = ctx.createRadialGradient(
        point.x + lightX / length * radius * .28,
        point.y + lightY / length * radius * .28,
        radius * .03,
        point.x - lightX / length * radius * .35,
        point.y - lightY / length * radius * .35,
        radius * 1.25
      );
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(.22, body.color);
      gradient.addColorStop(.7, body.color);
      gradient.addColorStop(1, '#101827');
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = body.color;
    }

    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff99';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (body.id === selectedId) {
      ctx.strokeStyle = '#eaf8ff';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (showLabels) {
      ctx.font = (11 * pixelRatio) + 'px Manrope, sans-serif';
      ctx.fillStyle = '#d9e6f5';
      ctx.fillText(body.name, point.x + radius + 6, point.y - radius - 5);
    }
  }
}
