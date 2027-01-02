export const DEFAULT_ENERGY_G = 4 * Math.PI * Math.PI;

function positive(value, name) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(name + ' must be finite and positive');
}

export function calculateOrbitalEnergyProfile({
  centralMass = 1, radiusAu = 1, speedRatio = 1, phaseDegrees = 0,
  G = DEFAULT_ENERGY_G
} = {}) {
  positive(centralMass, 'Central mass');
  positive(radiusAu, 'Orbital radius');
  positive(G, 'Gravitational constant');
  if (!Number.isFinite(speedRatio) || speedRatio <= 0 || speedRatio >= Math.SQRT2) {
    throw new RangeError('Speed ratio must describe a bound orbit below escape velocity');
  }
  if (!Number.isFinite(phaseDegrees)) throw new RangeError('Orbital phase must be finite');

  const mu = G * centralMass;
  const circularSpeed = Math.sqrt(mu / radiusAu);
  const initialSpeed = circularSpeed * speedRatio;
  const specificEnergy = initialSpeed ** 2 / 2 - mu / radiusAu;
  const angularMomentum = radiusAu * initialSpeed;
  const eccentricitySquared = Math.max(0, 1 + (2 * specificEnergy * angularMomentum ** 2) / mu ** 2);
  const eccentricity = Math.sqrt(eccentricitySquared);
  const semiMajorAxisAu = -mu / (2 * specificEnergy);
  const semiLatusRectumAu = angularMomentum ** 2 / mu;
  const phase = ((phaseDegrees % 360) + 360) % 360;
  const initialTrueAnomaly = speedRatio < 1 ? Math.PI : 0;
  const trueAnomaly = initialTrueAnomaly + phase * Math.PI / 180;
  const denominator = 1 + eccentricity * Math.cos(trueAnomaly);
  const currentRadiusAu = semiLatusRectumAu / denominator;
  const currentSpeedSquared = mu * (2 / currentRadiusAu - 1 / semiMajorAxisAu);
  const currentKinetic = currentSpeedSquared / 2;
  const currentPotential = -mu / currentRadiusAu;
  const currentTotal = currentKinetic + currentPotential;

  const samples = Array.from({ length: 73 }, (_, index) => {
    const phaseOffset = index * Math.PI / 36;
    const anomaly = initialTrueAnomaly + phaseOffset;
    const r = semiLatusRectumAu / (1 + eccentricity * Math.cos(anomaly));
    const speedSquared = mu * (2 / r - 1 / semiMajorAxisAu);
    const kinetic = speedSquared / 2;
    const potential = -mu / r;
    return { phaseDegrees: index * 5, radiusAu: r, kinetic, potential, total: kinetic + potential };
  });

  return {
    mu, circularSpeedAuPerYear: circularSpeed, initialSpeedAuPerYear: initialSpeed,
    specificEnergy, eccentricity, semiMajorAxisAu, semiLatusRectumAu,
    phaseDegrees: phase, trueAnomalyDegrees: ((trueAnomaly * 180 / Math.PI) % 360 + 360) % 360, currentRadiusAu, currentSpeedAuPerYear: Math.sqrt(Math.max(0, currentSpeedSquared)),
    currentKinetic, currentPotential, currentTotal, energyResidual: currentTotal - specificEnergy,
    samples
  };
}

function svgPath(points, x, y) {
  return points.map((point, index) => (index ? 'L' : 'M') + x(point).toFixed(2) + ',' + y(point).toFixed(2)).join(' ');
}

function renderEnergyChart(profile) {
  const values = profile.samples.flatMap(point => [point.kinetic, point.potential, point.total]);
  const min = Math.min(...values), max = Math.max(...values);
  const pad = (max - min || 1) * 0.12;
  const low = min - pad, high = max + pad;
  const x = point => 42 + point.phaseDegrees / 360 * 500;
  const y = value => 16 + (high - value) / (high - low) * 176;
  const current = profile.samples[Math.round(profile.phaseDegrees / 5) % 72];
  const markerX = 42 + profile.phaseDegrees / 360 * 500;
  const grid = [0, 1, 2, 3].map(i => {
    const yy = 16 + i * 58.7;
    return '<line x1="42" y1="' + yy + '" x2="542" y2="' + yy + '" stroke="#263b52" stroke-width="1"/>';
  }).join('');
  return '<svg viewBox="0 0 570 232" role="img" aria-label="轨道一周内动能、引力势能与总机械能变化曲线">' +
    grid +
    '<path d="' + svgPath(profile.samples, x, p => y(p.kinetic)) + '" fill="none" stroke="#f4bd65" stroke-width="2.5"/>' +
    '<path d="' + svgPath(profile.samples, x, p => y(p.potential)) + '" fill="none" stroke="#72c7e8" stroke-width="2.5"/>' +
    '<path d="' + svgPath(profile.samples, x, p => y(p.total)) + '" fill="none" stroke="#a9dfb7" stroke-width="2.5" stroke-dasharray="6 4"/>' +
    '<line x1="' + markerX + '" y1="12" x2="' + markerX + '" y2="198" stroke="#e9f1fb" stroke-dasharray="3 4" opacity=".7"/>' +
    '<text x="42" y="216" fill="#8fa8c1" font-size="10">0°</text><text x="285" y="216" fill="#8fa8c1" font-size="10" text-anchor="middle">180°</text><text x="542" y="216" fill="#8fa8c1" font-size="10" text-anchor="end">360°</text>' +
    '<text x="12" y="20" fill="#8fa8c1" font-size="9">能量</text></svg>';
}

function renderOrbit(profile) {
  const a = profile.semiMajorAxisAu, e = profile.eccentricity;
  const maxR = a * (1 + e);
  const scale = 94 / maxR;
  const cx = 135, cy = 112, focusX = cx + a * e * scale;
  const rx = a * scale, ry = a * Math.sqrt(Math.max(0, 1 - e * e)) * scale;
  const angle = profile.trueAnomalyDegrees * Math.PI / 180;
  const px = focusX + profile.currentRadiusAu * scale * Math.cos(angle);
  const py = cy + profile.currentRadiusAu * scale * Math.sin(angle);
  return '<svg viewBox="0 0 270 224" role="img" aria-label="椭圆轨道与当前天体位置">' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#55728e" stroke-width="1.7" stroke-dasharray="5 4"/>' +
    '<line x1="18" y1="' + cy + '" x2="252" y2="' + cy + '" stroke="#263b52"/>' +
    '<circle cx="' + focusX + '" cy="' + cy + '" r="8" fill="#f4bd65"/><circle cx="' + focusX + '" cy="' + cy + '" r="15" fill="#f4bd65" opacity=".12"/>' +
    '<circle cx="' + px + '" cy="' + py + '" r="5.5" fill="#72c7e8"/><circle cx="' + px + '" cy="' + py + '" r="11" fill="#72c7e8" opacity=".16"/>' +
    '<line x1="' + focusX + '" y1="' + cy + '" x2="' + px + '" y2="' + py + '" stroke="#72c7e8" stroke-dasharray="3 3"/>' +
    '<text x="' + focusX + '" y="' + (cy + 27) + '" fill="#f4bd65" font-size="10" text-anchor="middle">中心天体</text>' +
    '<text x="' + px + '" y="' + (py - 13) + '" fill="#a9dff2" font-size="10" text-anchor="middle">卫星</text></svg>';
}

export function initEnergyConservationWorkspace({ $ }) {
  const ids = ['energy-central-mass','energy-radius','energy-speed-ratio','energy-phase','energy-central-mass-value','energy-radius-value','energy-speed-ratio-value','energy-phase-value','energy-orbit-diagram','energy-chart','energy-kinetic','energy-potential','energy-total','energy-radius-readout','energy-eccentricity','energy-insight','energy-task-circular','energy-task-ellipse','energy-task-conservation'];
  if (ids.some(id => !$(id))) return null;

  const update = () => {
    try {
      const profile = calculateOrbitalEnergyProfile({
        centralMass: Number($('energy-central-mass').value),
        radiusAu: Number($('energy-radius').value),
        speedRatio: Number($('energy-speed-ratio').value),
        phaseDegrees: Number($('energy-phase').value)
      });
      $('energy-central-mass-value').textContent = Number($('energy-central-mass').value).toFixed(2) + ' M☉';
      $('energy-radius-value').textContent = Number($('energy-radius').value).toFixed(2) + ' AU';
      $('energy-speed-ratio-value').textContent = (Number($('energy-speed-ratio').value) * 100).toFixed(1) + '%';
      $('energy-phase-value').textContent = profile.phaseDegrees.toFixed(0) + '°';
      $('energy-kinetic').textContent = profile.currentKinetic.toFixed(4);
      $('energy-potential').textContent = profile.currentPotential.toFixed(4);
      $('energy-total').textContent = profile.currentTotal.toFixed(4);
      $('energy-radius-readout').textContent = profile.currentRadiusAu.toFixed(3) + ' AU';
      $('energy-eccentricity').textContent = profile.eccentricity.toFixed(3);
      $('energy-orbit-diagram').innerHTML = renderOrbit(profile);
      $('energy-chart').innerHTML = renderEnergyChart(profile);
      const variation = Math.max(...profile.samples.map(p => Math.abs(p.total - profile.specificEnergy)));
      $('energy-insight').textContent = '当前相位下，动能 + 引力势能 = ' + profile.currentTotal.toFixed(4) +
        '；理论总比机械能为 ' + profile.specificEnergy.toFixed(4) +
        '。整条轨道的最大数值偏差仅为 ' + variation.toExponential(2) + '（解析模型计算）。';
      $('energy-task-circular').dataset.complete = String(Math.abs(profile.eccentricity) < 1e-6);
      $('energy-task-ellipse').dataset.complete = String(profile.eccentricity > 0.05 && profile.phaseDegrees > 0);
      $('energy-task-conservation').dataset.complete = String(variation < 1e-10);
      $('energy-insight').setAttribute('data-ready', 'true');
    } catch (error) {
      $('energy-insight').textContent = '参数无效：' + (error?.message || '请检查输入');
    }
  };

  for (const id of ['energy-central-mass','energy-radius','energy-speed-ratio','energy-phase']) {
    $(id).addEventListener('input', update);
  }
  $('energy-reset').addEventListener('click', () => {
    $('energy-central-mass').value = '1';
    $('energy-radius').value = '1';
    $('energy-speed-ratio').value = '1';
    $('energy-phase').value = '0';
    update();
  });
  update();
  return { update };
}
