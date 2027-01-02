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

function renderTidalDiagram(profile, satelliteRadiusKm) {
  const strength = Math.max(0, Math.min(1, Math.log10(profile.tidalToSelfGravity + 1) / 2));
  const stretch = 1 + strength * 0.65;
  const bodyX = 190, bodyY = 112, bodyRx = 34, bodyRy = 24;
  const satelliteX = 410, satelliteY = 112;
  const moonRx = 17 * stretch, moonRy = 17 / stretch;
  return '<svg viewBox="0 0 520 230" role="img" aria-label="中心天体与卫星两侧潮汐引力差示意图">' +
    '<defs><radialGradient id="tide-primary"><stop offset="0" stop-color="#f5d58b"/><stop offset="1" stop-color="#b66f37"/></radialGradient></defs>' +
    '<circle cx="' + bodyX + '" cy="' + bodyY + '" r="54" fill="none" stroke="#55728e" stroke-dasharray="4 5" opacity=".55"/>' +
    '<circle cx="' + bodyX + '" cy="' + bodyY + '" r="34" fill="url(#tide-primary)"/>' +
    '<ellipse cx="' + satelliteX + '" cy="' + satelliteY + '" rx="' + moonRx + '" ry="' + moonRy + '" fill="#79cbe5" stroke="#c3f1ff" stroke-width="1.5"/>' +
    '<line x1="225" y1="112" x2="390" y2="112" stroke="#8fa8c1" stroke-dasharray="4 4"/>' +
    '<path d="M390 112 l-8 -4 v8 z" fill="#8fa8c1"/>' +
    '<path d="M432 112 l20 0 m-7 -6 l7 6 -7 6" stroke="#f4bd65" stroke-width="2" fill="none"/>' +
    '<path d="M388 112 l-20 0 m7 -6 l-7 6 7 6" stroke="#72c7e8" stroke-width="2" fill="none"/>' +
    '<text x="190" y="183" fill="#f4d59b" font-size="12" text-anchor="middle">中心天体</text>' +
    '<text x="410" y="183" fill="#a9e6f5" font-size="12" text-anchor="middle">卫星</text>' +
    '<text x="410" y="28" fill="#f4bd65" font-size="11" text-anchor="middle">近侧受到更强引力</text>' +
    '<text x="410" y="211" fill="#8fa8c1" font-size="10" text-anchor="middle">示意形变 × ' + stretch.toFixed(2) + '</text>' +
    '<text x="190" y="28" fill="#8fa8c1" font-size="10" text-anchor="middle">引力随距离变化</text></svg>';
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
    'tide-diagram','tide-curve','tide-near-delta','tide-far-delta','tide-self-gravity','tide-ratio','tide-roche-fluid','tide-roche-rigid','tide-insight'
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
      $('tide-diagram').innerHTML = renderTidalDiagram(profile, Number($('tide-satellite-radius').value));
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

  for (const id of ['tide-primary-mass','tide-primary-radius','tide-satellite-density','tide-satellite-radius','tide-distance']) {
    $(id).addEventListener('input', update);
  }
  update();
  return { update };
}
