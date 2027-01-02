export const EARTH_MASS_KG = 5.9722e24;
export const EARTH_RADIUS_M = 6.371e6;
export const GRAVITATIONAL_CONSTANT_SI = 6.6743e-11;
export const ROCHE_FLUID_COEFFICIENT = 2.44;
export const ROCHE_RIGID_COEFFICIENT = 1.26;

function positive(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + ' must be finite and positive');
  }
}

export function calculateTidalProfile({
  primaryMassEarth = 1,
  primaryRadiusEarth = 1,
  satelliteDensity = 3,
  satelliteRadiusKm = 100,
  distancePrimaryRadii = 3
} = {}) {
  positive(primaryMassEarth, 'Primary mass');
  positive(primaryRadiusEarth, 'Primary radius');
  positive(satelliteDensity, 'Satellite density');
  positive(satelliteRadiusKm, 'Satellite radius');
  positive(distancePrimaryRadii, 'Center-to-center distance');

  const G = GRAVITATIONAL_CONSTANT_SI;
  const primaryMass = primaryMassEarth * EARTH_MASS_KG;
  const primaryRadius = primaryRadiusEarth * EARTH_RADIUS_M;
  const satelliteRadius = satelliteRadiusKm * 1000;
  const distance = distancePrimaryRadii * primaryRadius;
  if (distance <= primaryRadius + satelliteRadius) {
    throw new RangeError('The two bodies would overlap');
  }

  const satelliteDensitySI = satelliteDensity * 1000;
  const satelliteMass = (4 / 3) * Math.PI * satelliteDensitySI * satelliteRadius ** 3;
  const primaryMeanDensity = primaryMass / ((4 / 3) * Math.PI * primaryRadius ** 3);
  const rocheFluidRadii = ROCHE_FLUID_COEFFICIENT * Math.cbrt(primaryMeanDensity / satelliteDensitySI);
  const rocheRigidRadii = ROCHE_RIGID_COEFFICIENT * Math.cbrt(primaryMeanDensity / satelliteDensitySI);

  const centerAcceleration = G * primaryMass / distance ** 2;
  const nearAcceleration = G * primaryMass / (distance - satelliteRadius) ** 2;
  const farAcceleration = G * primaryMass / (distance + satelliteRadius) ** 2;
  const nearDifferential = nearAcceleration - centerAcceleration;
  const farDifferential = centerAcceleration - farAcceleration;
  const tidalDifferentialAcrossDiameter = nearAcceleration - farAcceleration;
  const selfGravity = G * satelliteMass / satelliteRadius ** 2;
  const tidalToSelfGravity = nearDifferential / selfGravity;

  let rocheRegion;
  if (distancePrimaryRadii < rocheRigidRadii) rocheRegion = 'inside-rigid';
  else if (distancePrimaryRadii < rocheFluidRadii) rocheRegion = 'between-limits';
  else rocheRegion = 'outside-fluid';

  return {
    primaryMeanDensity,
    satelliteMass,
    centerAcceleration,
    nearAcceleration,
    farAcceleration,
    nearDifferential,
    farDifferential,
    tidalDifferentialAcrossDiameter,
    selfGravity,
    tidalToSelfGravity,
    rocheFluidRadii,
    rocheRigidRadii,
    distancePrimaryRadii,
    rocheRegion,
    samples: Array.from({ length: 60 }, (_, index) => {
      const distanceRadii = 1.15 + index * 0.15;
      const d = distanceRadii * primaryRadius;
      if (d <= primaryRadius + satelliteRadius) return null;
      const near = G * primaryMass / (d - satelliteRadius) ** 2;
      const center = G * primaryMass / d ** 2;
      return { distancePrimaryRadii: distanceRadii, tidalRatio: (near - center) / selfGravity };
    }).filter(Boolean)
  };
}

const byId = ($, id) => $(id);

export function calculateDisruptionState(profile) {
  const start = profile.rocheFluidRadii + 0.55;
  const finish = Math.max(profile.rocheRigidRadii * 0.88, 1.01);
  const progress = Math.max(0, Math.min(1, (start - profile.distancePrimaryRadii) / Math.max(0.01, start - finish)));
  let stage = 'stable';
  let label = '稳定状态';
  if (progress >= 0.78) { stage = 'debris'; label = '碎片流 · 环状扩散'; }
  else if (progress >= 0.56) { stage = 'fragmenting'; label = '持续瓦解 · 大块分离'; }
  else if (progress >= 0.34) { stage = 'cracking'; label = '越过流体估计边界 · 裂纹出现'; }
  else if (progress >= 0.12) { stage = 'stretching'; label = '潮汐拉伸 · 接近洛希极限'; }
  return { progress, stage, label };
}

function renderTidalDiagram(profile) {
  const { progress, stage, label } = calculateDisruptionState(profile);
  const stretch = 1 + progress * 1.05;
  const moonX = 500, moonY = 158;
  const fragmentScale = progress >= 0.56 ? 0.55 : 1;
  const rx = 27 * stretch * fragmentScale, ry = 25 / (1 + progress * 0.7) * fragmentScale;
  const cracks = progress >= 0.34
    ? '<path d="M490 137 l-7 12 9 5 -8 13 M507 133 l-5 13 8 8 -7 13 M497 157 l-10 5 5 10" fill="none" stroke="#18364b" stroke-width="2.2" stroke-linecap="round"/>'
    : '';
  const fragmentPositions = [
    [moonX - 48 - progress * 22, moonY - 22 - progress * 15],
    [moonX - 20 - progress * 15, moonY + 35 + progress * 20],
    [moonX + 23 + progress * 28, moonY - 34 - progress * 17],
    [moonX + 54 + progress * 40, moonY + 18 + progress * 28],
    [moonX + 5 + progress * 14, moonY - 55 - progress * 26],
    [moonX - 68 - progress * 28, moonY + 8 + progress * 13]
  ];
  const fragments = progress >= 0.56
    ? fragmentPositions.map(([x,y],i) => '<path d="M' + (x-5).toFixed(1) + ' ' + (y-3).toFixed(1) + ' l8 -5 7 8 -9 7 z" fill="' + (i%2 ? '#91d8eb' : '#c0e7ef') + '" stroke="#e1f8ff" stroke-width="1"/>').join('')
    : '';
  const ring = progress >= 0.78
    ? '<ellipse cx="350" cy="158" rx="215" ry="108" fill="none" stroke="#86cfe3" stroke-width="2" stroke-dasharray="2 9" opacity=".55"/><ellipse cx="350" cy="158" rx="195" ry="96" fill="none" stroke="#d2b78a" stroke-width="1.5" stroke-dasharray="1 12" opacity=".6"/>'
    : '';
  return '<svg viewBox="0 0 700 310" role="img" aria-label="卫星随着接近洛希极限逐渐拉伸、开裂并形成碎片流">' +
    '<defs><radialGradient id="tide-primary"><stop offset="0" stop-color="#f5d58b"/><stop offset="1" stop-color="#a95e32"/></radialGradient><radialGradient id="tide-moon"><stop offset="0" stop-color="#b8e8f1"/><stop offset="1" stop-color="#5798b2"/></radialGradient></defs>' +
    '<ellipse cx="350" cy="158" rx="260" ry="126" fill="none" stroke="#3c5871" stroke-dasharray="3 8" opacity=".45"/>' + ring +
    '<circle cx="175" cy="158" r="78" fill="none" stroke="#526f89" stroke-dasharray="5 7" opacity=".5"/><circle cx="175" cy="158" r="65" fill="url(#tide-primary)" stroke="#f7d99b" stroke-width="1.5"/>' +
    '<path d="M245 158 H438" stroke="#8ca9c0" stroke-dasharray="5 7" opacity=".65"/><path d="M430 151 l10 7 -10 7" fill="none" stroke="#8ca9c0"/>' +
    '<ellipse cx="' + moonX + '" cy="' + moonY + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" fill="url(#tide-moon)" stroke="#d5f5ff" stroke-width="2"/>' + cracks + fragments +
    '<text x="175" y="260" fill="#f4d59b" font-size="14" text-anchor="middle">中心天体</text><text x="500" y="260" fill="#b9eaf5" font-size="14" text-anchor="middle">卫星</text>' +
    '<text x="350" y="28" fill="#e9f4ff" font-size="15" text-anchor="middle">' + label + '</text>' +
    '<text x="350" y="292" fill="#91a9bf" font-size="11" text-anchor="middle">教学可视化 · 形变与碎片运动为示意模型</text></svg>';
}
function renderTidalCurve(profile) {
  const values = profile.samples.map(point => point.tidalRatio);
  const max = Math.max(...values, 0.01);
  const x = point => 40 + (point.distancePrimaryRadii - 1.15) / 8.85 * 470;
  const y = point => 178 - point.tidalRatio / max * 145;
  const path = profile.samples.map((point, index) => (index ? 'L' : 'M') + x(point).toFixed(2) + ',' + y(point).toFixed(2)).join(' ');
  const marker = x({ distancePrimaryRadii: profile.distancePrimaryRadii });
  return '<svg viewBox="0 0 530 220" role="img" aria-label="潮汐差分加速度与卫星自身表面引力之比随距离变化曲线">' +
    '<line x1="40" y1="178" x2="510" y2="178" stroke="#526b84"/><line x1="40" y1="22" x2="40" y2="178" stroke="#526b84"/>' +
    '<path d="' + path + '" fill="none" stroke="#72c7e8" stroke-width="2.8"/>' +
    '<line x1="' + marker + '" y1="20" x2="' + marker + '" y2="178" stroke="#f4bd65" stroke-dasharray="4 4"/>' +
    '<text x="40" y="198" fill="#8fa8c1" font-size="10">近</text><text x="510" y="198" fill="#8fa8c1" font-size="10" text-anchor="end">远</text>' +
    '<text x="275" y="216" fill="#8fa8c1" font-size="10" text-anchor="middle">中心距（中心天体半径）</text>' +
    '<text x="12" y="16" fill="#8fa8c1" font-size="9">潮汐 / 自引力</text></svg>';
}

export function initTidalForcesWorkspace({ $ }) {
  const ids = [
    'tide-primary-mass','tide-primary-radius','tide-satellite-density','tide-satellite-radius','tide-distance',
    'tide-primary-mass-value','tide-primary-radius-value','tide-satellite-density-value','tide-satellite-radius-value','tide-distance-value',
    'tide-diagram','tide-curve','tide-near-delta','tide-approach','tide-reset','tide-disruption-stage','tide-disruption-progress','tide-disruption-meter','tide-far-delta','tide-self-gravity','tide-ratio','tide-roche-fluid','tide-roche-rigid','tide-insight'
  ];
  if (ids.some(id => !byId($, id))) return null;

  const update = () => {
    try {
      const profile = calculateTidalProfile({
        primaryMassEarth: Number($('tide-primary-mass').value),
        primaryRadiusEarth: Number($('tide-primary-radius').value),
        satelliteDensity: Number($('tide-satellite-density').value),
        satelliteRadiusKm: Number($('tide-satellite-radius').value),
        distancePrimaryRadii: Number($('tide-distance').value)
      });
      $('tide-primary-mass-value').textContent = Number($('tide-primary-mass').value).toFixed(1) + ' M⊕';
      $('tide-primary-radius-value').textContent = Number($('tide-primary-radius').value).toFixed(2) + ' R⊕';
      $('tide-satellite-density-value').textContent = Number($('tide-satellite-density').value).toFixed(1) + ' g/cm³';
      $('tide-satellite-radius-value').textContent = Number($('tide-satellite-radius').value).toFixed(0) + ' km';
      $('tide-distance-value').textContent = Number($('tide-distance').value).toFixed(2) + ' Rₚ';
      $('tide-near-delta').textContent = profile.nearDifferential.toExponential(3) + ' m/s²';
      $('tide-far-delta').textContent = profile.farDifferential.toExponential(3) + ' m/s²';
      $('tide-self-gravity').textContent = profile.selfGravity.toExponential(3) + ' m/s²';
      $('tide-ratio').textContent = profile.tidalToSelfGravity.toFixed(3) + ' ×';
      $('tide-roche-fluid').textContent = profile.rocheFluidRadii.toFixed(2) + ' Rₚ';
      $('tide-roche-rigid').textContent = profile.rocheRigidRadii.toFixed(2) + ' Rₚ';
      const disruption = calculateDisruptionState(profile);
      $('tide-diagram').innerHTML = renderTidalDiagram(profile);
      $('tide-disruption-stage').textContent = disruption.label;
      $('tide-disruption-progress').style.width = (disruption.progress * 100).toFixed(1) + '%';
      $('tide-disruption-meter').setAttribute('aria-valuenow', String(Math.round(disruption.progress * 100)));
      $('tide-curve').innerHTML = renderTidalCurve(profile);
      const message = profile.rocheRegion === 'inside-rigid'
        ? '当前距离已进入经典刚性体洛希极限以内。模型提示潮汐作用非常强，但真实破坏仍取决于材料强度、内部结构与自转。'
        : profile.rocheRegion === 'between-limits'
          ? '当前位于刚性体与流体洛希极限之间：不同结构假设会给出不同判断，不能把洛希极限视为绝对边界。'
          : '当前位于经典流体洛希极限之外。潮汐差仍然存在，并会随距离缩短而迅速增强。';
      $('tide-insight').textContent = message + ' 近侧相对卫星中心的差分加速度 / 卫星表面自引力 = ' + profile.tidalToSelfGravity.toFixed(3) + '。';
      $('tide-insight').dataset.region = profile.rocheRegion;
    } catch (error) {
      $('tide-insight').textContent = '当前参数不成立：' + (error?.message || '请检查天体是否重叠。');
      $('tide-insight').dataset.region = 'invalid';
    }
  };

  let animationTimer = null;
  const stopApproach = () => {
    if (animationTimer !== null) clearInterval(animationTimer);
    animationTimer = null;
    $('tide-approach').disabled = false;
    $('tide-approach').textContent = '▶ 开始靠近中心天体';
  };
  const approach = () => {
    stopApproach();
    const rawStartDistance = Number($('tide-distance').value);
    const primaryRadiusM = Number($('tide-primary-radius').value) * EARTH_RADIUS_M;
    const satelliteRadiusM = Number($('tide-satellite-radius').value) * 1000;
    const nonOverlap = 1 + satelliteRadiusM / primaryRadiusM + 0.025;
    const startDistance = Math.max(rawStartDistance, nonOverlap + 0.01);
    $('tide-distance').value = startDistance.toFixed(3);
    const rigidLimit = calculateTidalProfile({
      primaryMassEarth: Number($('tide-primary-mass').value),
      primaryRadiusEarth: Number($('tide-primary-radius').value),
      satelliteDensity: Number($('tide-satellite-density').value),
      satelliteRadiusKm: Number($('tide-satellite-radius').value),
      distancePrimaryRadii: Math.max(startDistance, nonOverlap + 0.01)
    }).rocheRigidRadii;
    const targetDistance = Math.min(startDistance, Math.max(1.05, nonOverlap, rigidLimit * 0.88));
    const durationMs = 5200;
    const startedAt = Date.now();
    $('tide-approach').disabled = true;
    $('tide-approach').textContent = '正在靠近…';
    animationTimer = setInterval(() => {
      const t = Math.min(1, (Date.now() - startedAt) / durationMs);
      const eased = t * t * (3 - 2 * t);
      const distance = startDistance + (targetDistance - startDistance) * eased;
      $('tide-distance').value = distance.toFixed(3);
      update();
      if (t >= 1) stopApproach();
    }, 35);
  };
  for (const id of ['tide-primary-mass','tide-primary-radius','tide-satellite-density','tide-satellite-radius']) {
    $(id).addEventListener('input', update);
  }
  $('tide-distance').addEventListener('input', () => { stopApproach(); update(); });
  $('tide-approach').addEventListener('click', approach);
  $('tide-reset').addEventListener('click', () => {
    stopApproach();
    $('tide-distance').value = '3';
    update();
  });
  update();
  return { update, approach, stopApproach };
}
