export const GRAVITATIONAL_CONSTANT_SI = 6.6743e-11;
export const EARTH_MASS_KG = 5.9722e24;
export const EARTH_RADIUS_KM = 6371;

function positive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(name + ' must be finite and positive');
  }
}

export function calculateGravityAssist({
  planetMassEarth = 317.8,
  planetRadiusEarth = 11.2,
  periapsisPlanetRadii = 2,
  incomingSpeedKmS = 8,
  planetSpeedKmS = 13.1,
  incomingAngleDeg = -150,
  flybySide = 1
} = {}) {
  positive(planetMassEarth, 'Planet mass');
  positive(planetRadiusEarth, 'Planet radius');
  positive(periapsisPlanetRadii, 'Periapsis distance');
  positive(incomingSpeedKmS, 'Incoming planet-relative speed');
  if (!Number.isFinite(planetSpeedKmS) || planetSpeedKmS < 0) {
    throw new RangeError('Planet speed must be finite and non-negative');
  }
  if (!Number.isFinite(incomingAngleDeg) || incomingAngleDeg < -180 || incomingAngleDeg > 180) {
    throw new RangeError('Incoming angle must be between -180 and 180 degrees');
  }
  if (flybySide !== 1 && flybySide !== -1) {
    throw new RangeError('Flyby side must be 1 or -1');
  }
  if (periapsisPlanetRadii <= 1) {
    throw new RangeError('The periapsis must remain outside the planet');
  }

  const planetMassKg = planetMassEarth * EARTH_MASS_KG;
  const planetRadiusKm = planetRadiusEarth * EARTH_RADIUS_KM;
  const periapsisKm = periapsisPlanetRadii * planetRadiusKm;
  const gravitationalParameterKm3S2 = GRAVITATIONAL_CONSTANT_SI * planetMassKg / 1e9;
  const eccentricity = 1 + periapsisKm * incomingSpeedKmS ** 2 / gravitationalParameterKm3S2;
  const deflectionRad = 2 * Math.asin(1 / eccentricity);
  const deflectionDeg = deflectionRad * 180 / Math.PI;
  const incomingAngleRad = incomingAngleDeg * Math.PI / 180;
  const outgoingAngleRad = incomingAngleRad + flybySide * deflectionRad;

  const planetFrameIncoming = {
    x: incomingSpeedKmS * Math.cos(incomingAngleRad),
    y: incomingSpeedKmS * Math.sin(incomingAngleRad)
  };
  const planetFrameOutgoing = {
    x: incomingSpeedKmS * Math.cos(outgoingAngleRad),
    y: incomingSpeedKmS * Math.sin(outgoingAngleRad)
  };
  const heliocentricIncoming = {
    x: planetSpeedKmS + planetFrameIncoming.x,
    y: planetFrameIncoming.y
  };
  const heliocentricOutgoing = {
    x: planetSpeedKmS + planetFrameOutgoing.x,
    y: planetFrameOutgoing.y
  };
  const magnitude = vector => Math.hypot(vector.x, vector.y);
  const heliocentricIncomingSpeed = magnitude(heliocentricIncoming);
  const heliocentricOutgoingSpeed = magnitude(heliocentricOutgoing);
  const specificEnergyChange = (
    heliocentricOutgoingSpeed ** 2 - heliocentricIncomingSpeed ** 2
  ) / 2;

  return {
    gravitationalParameterKm3S2,
    periapsisKm,
    eccentricity,
    deflectionDeg,
    incomingAngleDeg,
    outgoingAngleDeg: outgoingAngleRad * 180 / Math.PI,
    flybySide,
    planetSpeedKmS,
    planetFrameIncomingSpeed: magnitude(planetFrameIncoming),
    planetFrameOutgoingSpeed: magnitude(planetFrameOutgoing),
    planetFrameIncoming,
    planetFrameOutgoing,
    heliocentricIncoming,
    heliocentricOutgoing,
    heliocentricIncomingSpeed,
    heliocentricOutgoingSpeed,
    specificEnergyChange,
    velocityChangeKmS: magnitude({
      x: heliocentricOutgoing.x - heliocentricIncoming.x,
      y: heliocentricOutgoing.y - heliocentricIncoming.y
    }),
    energyExchange: specificEnergyChange > 1e-9 ? 'gain'
      : specificEnergyChange < -1e-9 ? 'loss' : 'neutral'
  };
}

function point(x, y) {
  return Number(x).toFixed(1) + ',' + Number(y).toFixed(1);
}

export function renderGravityAssistDiagram(profile) {
  const cx = 400, cy = 178;
  const angleIn = profile.incomingAngleDeg * Math.PI / 180;
  const angleOut = profile.outgoingAngleDeg * Math.PI / 180;
  const side = profile.flybySide;
  const incoming = { x: Math.cos(angleIn), y: Math.sin(angleIn) };
  const outgoing = { x: Math.cos(angleOut), y: Math.sin(angleOut) };
  const normal = { x: -incoming.y * side, y: incoming.x * side };
  const start = { x: cx - incoming.x * 310, y: cy - incoming.y * 310 };
  const periapsis = { x: cx + normal.x * 74, y: cy + normal.y * 74 };
  const controlIn = { x: cx - incoming.x * 95 + normal.x * 100, y: cy - incoming.y * 95 + normal.y * 100 };
  const controlOut = { x: cx + outgoing.x * 95 + normal.x * 100, y: cy + outgoing.y * 95 + normal.y * 100 };
  const end = { x: cx + outgoing.x * 310, y: cy + outgoing.y * 310 };
  const path = 'M' + point(start.x, start.y) + ' Q' + point(controlIn.x, controlIn.y) + ' ' +
    point(periapsis.x, periapsis.y) + ' Q' + point(controlOut.x, controlOut.y) + ' ' + point(end.x, end.y);
  const planetArrowEnd = { x: cx + 115, y: cy };
  const fmt = value => Number(value).toFixed(1);
  return '<svg viewBox="0 0 800 360" role="img" aria-label="航天器在运动行星附近飞掠并发生引力偏转的示意图">' +
    '<defs><radialGradient id="assist-planet"><stop offset="0" stop-color="#f7d99a"/><stop offset=".7" stop-color="#d58b48"/><stop offset="1" stop-color="#76432f"/></radialGradient><marker id="assist-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#8dd9ef" stroke-width="1.2"/></marker></defs>' +
    '<ellipse cx="400" cy="178" rx="300" ry="145" fill="none" stroke="#263e56" stroke-dasharray="3 9"/>' +
    '<path d="' + path + '" fill="none" stroke="#8dd9ef" stroke-width="3" stroke-linecap="round" marker-end="url(#assist-arrow)"/>' +
    '<circle cx="400" cy="178" r="49" fill="url(#assist-planet)" stroke="#f4d49a" stroke-width="1.5"/>' +
    '<path d="M365 162 Q390 145 414 158 T438 193 M374 197 Q399 180 430 199" fill="none" stroke="#8e5838" stroke-width="7" opacity=".45"/>' +
    '<circle cx="400" cy="178" r="59" fill="none" stroke="#e8b76e" stroke-dasharray="3 6" opacity=".55"/>' +
    '<line x1="400" y1="178" x2="' + fmt(planetArrowEnd.x) + '" y2="' + fmt(planetArrowEnd.y) + '" stroke="#f2bd70" stroke-width="2.5" marker-end="url(#assist-arrow)"/>' +
    '<text x="515" y="166" fill="#f2c982" font-size="12">行星运动方向</text>' +
    '<text x="400" y="258" fill="#f0d39c" font-size="14" text-anchor="middle">运动中的行星</text>' +
    '<text x="30" y="28" fill="#8fa8c1" font-size="11">行星参考系中的双曲线飞掠示意 · 轨迹非按比例</text>' +
    '<text x="30" y="340" fill="#8fa8c1" font-size="11">偏转角 ' + fmt(profile.deflectionDeg) + '° · 最近距离 ' + fmt(profile.periapsisKm / 1000) + ' × 10³ km</text>' +
    '<text x="770" y="340" fill="#8dd9ef" font-size="11" text-anchor="end">航天器轨迹</text></svg>';
}

export function renderVelocityVectors(profile) {
  const maxSpeed = Math.max(1, profile.planetSpeedKmS, profile.heliocentricIncomingSpeed, profile.heliocentricOutgoingSpeed);\n  const scale = 170 / maxSpeed;
  const origin = { x: 250, y: 130 };
  const vectorLine = (vector, color, label, yOffset) => {
    const x = origin.x + vector.x * scale;
    const y = origin.y - vector.y * scale;
    return '<line x1="' + origin.x + '" y1="' + (origin.y + yOffset) + '" x2="' + x + '" y2="' + (y + yOffset) + '" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="' + x + '" cy="' + (y + yOffset) + '" r="3.5" fill="' + color + '"/>' +
      '<text x="' + (x + 7) + '" y="' + (y + yOffset - 7) + '" fill="' + color + '" font-size="11">' + label + '</text>';
  };
  return '<svg viewBox="0 0 520 280" role="img" aria-label="行星参考系与日心参考系速度矢量对比">' +
    '<line x1="24" y1="130" x2="496" y2="130" stroke="#344b63"/><line x1="250" y1="20" x2="250" y2="255" stroke="#344b63"/>' +
    vectorLine({ x: profile.planetSpeedKmS, y: 0 }, '#f2bd70', '行星速度', -82) +
    vectorLine(profile.heliocentricIncoming, '#86b8e8', '飞掠前日心速度', 0) +
    vectorLine(profile.heliocentricOutgoing, '#8dd9ef', '飞掠后日心速度', 82) +
    '<text x="24" y="270" fill="#8fa8c1" font-size="10">矢量示意 · 比例按速度分量缩放</text></svg>';
}

export function initGravityAssistWorkspace({ $ }) {
  const ids = [
    'assist-planet-mass','assist-planet-radius','assist-periapsis','assist-incoming-speed',
    'assist-planet-speed','assist-incoming-angle','assist-side','assist-planet-mass-value',
    'assist-planet-radius-value','assist-periapsis-value','assist-incoming-speed-value',
    'assist-planet-speed-value','assist-incoming-angle-value','assist-deflection','assist-relative-speed',
    'assist-heliocentric-in','assist-heliocentric-out','assist-energy-change','assist-velocity-change',
    'assist-diagram','assist-vectors','assist-insight','assist-record','assist-clear','assist-records',
    'assist-task-frame','assist-task-distance','assist-task-exchange'
  ];
  if (ids.some(id => !$(id))) return null;

  let records = [];
  const readProfile = () => calculateGravityAssist({
    planetMassEarth: Number($('assist-planet-mass').value),
    planetRadiusEarth: Number($('assist-planet-radius').value),
    periapsisPlanetRadii: Number($('assist-periapsis').value),
    incomingSpeedKmS: Number($('assist-incoming-speed').value),
    planetSpeedKmS: Number($('assist-planet-speed').value),
    incomingAngleDeg: Number($('assist-incoming-angle').value),
    flybySide: Number($('assist-side').value)
  });
  const renderRecords = () => {
    $('assist-records').innerHTML = records.length
      ? records.map((record, index) => '<tr><td>' + (index + 1) + '</td><td>' + record.angle.toFixed(0) + '°</td><td>' +
        record.periapsis.toFixed(2) + ' Rₚ</td><td>' + record.deflection.toFixed(1) + '°</td><td>' +
        (record.energy >= 0 ? '+' : '') + record.energy.toFixed(2) + '</td></tr>').join('')
      : '<tr><td colspan="5" class="assist-empty">尚无记录。调整条件后，记录一次飞掠结果。</td></tr>';
  };
  const update = () => {
    try {
      const profile = readProfile();
      $('assist-planet-mass-value').textContent = Number($('assist-planet-mass').value).toFixed(1) + ' M⊕';
      $('assist-planet-radius-value').textContent = Number($('assist-planet-radius').value).toFixed(2) + ' R⊕';
      $('assist-periapsis-value').textContent = Number($('assist-periapsis').value).toFixed(2) + ' Rₚ';
      $('assist-incoming-speed-value').textContent = Number($('assist-incoming-speed').value).toFixed(1) + ' km/s';
      $('assist-planet-speed-value').textContent = Number($('assist-planet-speed').value).toFixed(1) + ' km/s';
      $('assist-incoming-angle-value').textContent = Number($('assist-incoming-angle').value).toFixed(0) + '°';
      $('assist-deflection').textContent = profile.deflectionDeg.toFixed(2) + '°';
      $('assist-relative-speed').textContent = profile.planetFrameIncomingSpeed.toFixed(3) + ' / ' + profile.planetFrameOutgoingSpeed.toFixed(3) + ' km/s';
      $('assist-heliocentric-in').textContent = profile.heliocentricIncomingSpeed.toFixed(3) + ' km/s';
      $('assist-heliocentric-out').textContent = profile.heliocentricOutgoingSpeed.toFixed(3) + ' km/s';
      $('assist-energy-change').textContent = (profile.specificEnergyChange >= 0 ? '+' : '') + profile.specificEnergyChange.toFixed(3) + ' km²/s²';
      $('assist-velocity-change').textContent = profile.velocityChangeKmS.toFixed(3) + ' km/s';
      $('assist-diagram').innerHTML = renderGravityAssistDiagram(profile);
      $('assist-vectors').innerHTML = renderVelocityVectors(profile);
      const exchange = profile.energyExchange === 'gain' ? '航天器在日心参考系中获得了动能' :
        profile.energyExchange === 'loss' ? '航天器在日心参考系中损失了动能' : '当前几何条件下，日心系动能变化接近零';
      $('assist-insight').textContent = exchange + '。在行星参考系中，飞掠前后速度大小保持不变（' +
        profile.planetFrameIncomingSpeed.toFixed(3) + ' km/s）；变化的是速度方向。转换回日心参考系后，行星的运动速度与航天器相对速度矢量相加，因此日心速度和比动能会改变。';
      $('assist-task-frame').dataset.complete = String(Math.abs(profile.planetFrameIncomingSpeed - profile.planetFrameOutgoingSpeed) < 1e-9);
      $('assist-task-distance').dataset.complete = records.length >= 2 && records.some((item, index) =>
        records.slice(index + 1).some(other => Math.abs(item.periapsis - other.periapsis) > 0.1 &&
          Math.abs(item.mass - other.mass) < 1e-9 && Math.abs(item.radius - other.radius) < 1e-9 &&\n          Math.abs(item.speed - other.speed) < 1e-9));
      $('assist-task-exchange').dataset.complete = records.some(item => item.energy > 0.01) &&
        records.some(item => item.energy < -0.01);
      $('assist-insight').dataset.exchange = profile.energyExchange;
      return profile;
    } catch (error) {
      $('assist-insight').textContent = '当前参数无效：' + (error?.message || '请检查输入');
      return null;
    }
  };

  const record = () => {
    const profile = update();
    if (!profile) return;
    records.push({
      angle: profile.incomingAngleDeg,
      periapsis: Number($('assist-periapsis').value),
      deflection: profile.deflectionDeg,
      energy: profile.specificEnergyChange,
      mass: Number($('assist-planet-mass').value),
      speed: Number($('assist-incoming-speed').value)
    });
    records = records.slice(-10);
    renderRecords();
    update();
  };
  for (const id of ['assist-planet-mass','assist-planet-radius','assist-periapsis','assist-incoming-speed','assist-planet-speed','assist-incoming-angle','assist-side']) {
    $(id).addEventListener(id === 'assist-side' ? 'change' : 'input', update);
  }
  $('assist-record').addEventListener('click', record);
  $('assist-clear').addEventListener('click', () => { records = []; renderRecords(); update(); });
  renderRecords();
  update();
  return { update, record, clear: () => { records = []; renderRecords(); update(); } };
}
