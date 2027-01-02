export const GRAVITATIONAL_CONSTANT = 6.6743e-11;
export const EARTH_MASS = 5.9722e24;
export const EARTH_RADIUS = 6.371e6;

function positive(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + ' must be finite and positive');
  }
}

/**
 * Newton's shell theorem for ideal spherical mass distributions.
 * radiusRatio is measured from the common centre in units of the body's radius.
 */
export function calculateShellTheoremProfile({
  bodyType = 'solid',
  massEarth = 1,
  radiusEarth = 1,
  radiusRatio = 1.5
} = {}) {
  positive(massEarth, 'Mass');
  positive(radiusEarth, 'Radius');
  if (!Number.isFinite(radiusRatio) || radiusRatio < 0 || radiusRatio > 3) {
    throw new RangeError('Probe radius ratio must be in [0, 3]');
  }
  if (!['solid', 'shell'].includes(bodyType)) {
    throw new RangeError('Body type must be solid or shell');
  }

  const mass = massEarth * EARTH_MASS;
  const radius = radiusEarth * EARTH_RADIUS;
  const surfaceGravity = GRAVITATIONAL_CONSTANT * mass / (radius * radius);
  const inside = radiusRatio < 1;
  let normalizedGravity;
  let enclosedMassFraction;

  if (bodyType === 'solid') {
    normalizedGravity = inside ? radiusRatio : 1 / (radiusRatio * radiusRatio);
    enclosedMassFraction = inside ? radiusRatio ** 3 : 1;
  } else {
    normalizedGravity = inside ? 0 : 1 / (radiusRatio * radiusRatio);
    enclosedMassFraction = inside ? 0 : 1;
  }

  const gravity = surfaceGravity * normalizedGravity;
  const samples = Array.from({ length: 301 }, (_, index) => {
    const x = index / 100;
    const g = bodyType === 'solid'
      ? (x < 1 ? x : 1 / (x * x))
      : (x < 1 ? 0 : 1 / (x * x));
    return { radiusRatio: x, normalizedGravity: Number.isFinite(g) ? g : 0 };
  });

  return {
    bodyType, massEarth, radiusEarth, radiusRatio, inside,
    mass, radius, surfaceGravity, normalizedGravity, gravity,
    enclosedMassFraction, samples
  };
}

export function renderShellTheoremDiagram(profile) {
  const cx = 245, cy = 175, bodyRadius = 155 / 3;
  const probeR = profile.radiusRatio / 3 * 155;
  const angle = -Math.PI / 5;
  const px = cx + Math.cos(angle) * probeR;
  const py = cy + Math.sin(angle) * probeR;
  const isShell = profile.bodyType === 'shell';
  const body = isShell
    ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + bodyRadius + '" fill="rgba(101,190,220,.06)" stroke="#83d7ed" stroke-width="4"/>'
    : '<circle cx="' + cx + '" cy="' + cy + '" r="' + bodyRadius + '" fill="url(#solidBody)" stroke="#a9dff0" stroke-width="1.5"/><path d="M' + cx + ' ' + cy + ' L' + (cx + bodyRadius) + ' ' + cy + '" stroke="#d9f4ff" stroke-dasharray="4 5" opacity=".55"/>';
  const shellHatching = isShell
    ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + (bodyRadius - 7) + '" fill="none" stroke="#477b91" stroke-width="1" stroke-dasharray="2 7"/>'
    : '';
  const insideLabel = profile.inside
    ? (isShell ? '壳层内部：合引力为零' : '均匀球内部：引力随 r 线性变化')
    : '球体外部：等效于球心点质量';
  const arrow = profile.normalizedGravity > 0
    ? '<line x1="' + px.toFixed(1) + '" y1="' + py.toFixed(1) + '" x2="' + (px - Math.cos(angle) * 42).toFixed(1) + '" y2="' + (py - Math.sin(angle) * 42).toFixed(1) + '" stroke="#f4c778" stroke-width="3" stroke-linecap="round"/><path d="M' + (px - Math.cos(angle) * 42).toFixed(1) + ' ' + (py - Math.sin(angle) * 42).toFixed(1) + ' l' + (Math.cos(angle) * 10 - Math.sin(angle) * 5).toFixed(1) + ' ' + (Math.sin(angle) * 10 + Math.cos(angle) * 5).toFixed(1) + ' l' + (-Math.cos(angle) * 5 - Math.sin(angle) * 10).toFixed(1) + ' ' + (-Math.sin(angle) * 5 + Math.cos(angle) * 10).toFixed(1) + '" fill="none" stroke="#f4c778" stroke-width="2"/>'
    : '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="13" fill="none" stroke="#a5e6c3" stroke-width="2" stroke-dasharray="3 3"/>';
  return '<svg viewBox="0 0 520 350" role="img" aria-label="球形天体剖面与探测器位置示意图">' +
    '<defs><radialGradient id="solidBody"><stop offset="0" stop-color="#285d78"/><stop offset="1" stop-color="#163449"/></radialGradient></defs>' +
    '<rect width="520" height="350" rx="12" fill="#091522"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="155" fill="none" stroke="#35516a" stroke-dasharray="3 8"/>' +
    body + shellHatching +
    '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#f5d58b"/>' +
    '<line x1="' + cx + '" y1="' + cy + '" x2="' + px.toFixed(1) + '" y2="' + py.toFixed(1) + '" stroke="#8ca9c0" stroke-dasharray="4 5"/>' +
    arrow + '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="7" fill="#f4c778" stroke="#fff0c9" stroke-width="1.5"/>' +
    '<text x="245" y="24" fill="#e6f4ff" font-size="14" text-anchor="middle">' + (isShell ? '理想薄球壳' : '均匀密度实心球') + '</text>' +
    '<text x="245" y="328" fill="#9fb6ca" font-size="12" text-anchor="middle">' + insideLabel + '</text>' +
    '<text x="245" y="192" fill="#f5d58b" font-size="10" text-anchor="middle">球心</text></svg>';
}

export function renderShellTheoremCurve(profile) {
  const left = 48, top = 20, width = 480, height = 190;
  const maxY = 1.15;
  const x = value => left + value / 3 * width;
  const y = value => top + height - value / maxY * height;
  const path = profile.samples.map((point, index) =>
    (index ? 'L' : 'M') + x(point.radiusRatio).toFixed(2) + ',' + y(point.normalizedGravity).toFixed(2)
  ).join(' ');
  const markerX = x(profile.radiusRatio);
  const markerY = y(profile.normalizedGravity);
  return '<svg viewBox="0 0 560 260" role="img" aria-label="引力强度随探测器距球心距离变化的曲线">' +
    '<rect width="560" height="260" rx="10" fill="#091522"/>' +
    '<line x1="' + left + '" y1="' + y(0) + '" x2="' + (left + width) + '" y2="' + y(0) + '" stroke="#526b84"/>' +
    '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + y(0) + '" stroke="#526b84"/>' +
    '<line x1="' + x(1) + '" y1="' + top + '" x2="' + x(1) + '" y2="' + y(0) + '" stroke="#e8bd72" stroke-dasharray="4 5" opacity=".8"/>' +
    '<path d="' + path + '" fill="none" stroke="#75cce8" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="' + markerX.toFixed(2) + '" cy="' + markerY.toFixed(2) + '" r="5.5" fill="#f4c778" stroke="#fff0c9" stroke-width="1.5"/>' +
    '<text x="' + x(1) + '" y="14" fill="#e8bd72" font-size="10" text-anchor="middle">表面 r = R</text>' +
    '<text x="' + left + '" y="238" fill="#91a9c0" font-size="10">0</text><text x="' + x(1) + '" y="238" fill="#91a9c0" font-size="10" text-anchor="middle">1</text><text x="' + x(2) + '" y="238" fill="#91a9c0" font-size="10" text-anchor="middle">2</text><text x="' + x(3) + '" y="238" fill="#91a9c0" font-size="10" text-anchor="end">3</text>' +
    '<text x="288" y="256" fill="#91a9c0" font-size="10" text-anchor="middle">距球心距离 r / R</text>' +
    '<text x="12" y="15" fill="#91a9c0" font-size="10">g / g表面</text></svg>';
}

export function initShellTheoremWorkspace({ $ }) {
  const ids = ['shell-body-type','shell-mass','shell-radius','shell-probe-radius',
    'shell-mass-value','shell-radius-value','shell-probe-radius-value',
    'shell-gravity','shell-normalized','shell-enclosed-mass','shell-region',
    'shell-diagram','shell-curve','shell-insight','shell-reset'];
  if (ids.some(id => !$(id))) return null;

  const update = () => {
    try {
      const profile = calculateShellTheoremProfile({
        bodyType: $('shell-body-type').value,
        massEarth: Number($('shell-mass').value),
        radiusEarth: Number($('shell-radius').value),
        radiusRatio: Number($('shell-probe-radius').value)
      });
      $('shell-mass-value').textContent = profile.massEarth.toFixed(1) + ' M⊕';
      $('shell-radius-value').textContent = profile.radiusEarth.toFixed(2) + ' R⊕';
      $('shell-probe-radius-value').textContent = profile.radiusRatio.toFixed(2) + ' R';
      $('shell-gravity').textContent = profile.gravity.toFixed(4) + ' m/s²';
      $('shell-normalized').textContent = profile.normalizedGravity.toFixed(4) + ' ×';
      $('shell-enclosed-mass').textContent = (profile.enclosedMassFraction * 100).toFixed(1) + '%';
      $('shell-region').textContent = profile.inside ? '天体内部' : '天体外部';
      $('shell-diagram').innerHTML = renderShellTheoremDiagram(profile);
      $('shell-curve').innerHTML = renderShellTheoremCurve(profile);

      if (profile.bodyType === 'shell' && profile.inside) {
        $('shell-insight').textContent = '探测器位于理想球壳内部。球壳各方向的引力贡献彼此抵消，因此合引力为零；这不是因为壳层没有质量，而是球对称性带来的整体抵消。';
      } else if (profile.bodyType === 'solid' && profile.inside) {
        $('shell-insight').textContent = '在均匀实心球内部，半径 r 以内包围的质量与 r³ 成正比；由壳层定理，外层球壳对内部探测器的合引力为零，所以 g 与 r 成正比。';
      } else {
        $('shell-insight').textContent = '在球体外部，球对称质量分布产生的引力，与把全部质量集中在球心的点质量完全相同：g = GM/r²。';
      }
      $('shell-insight').dataset.bodyType = profile.bodyType;
      $('shell-insight').dataset.region = profile.inside ? 'inside' : 'outside';
      return profile;
    } catch (error) {
      $('shell-insight').textContent = '当前参数无法计算：' + (error?.message || '请检查输入。');
      return null;
    }
  };

  for (const id of ['shell-body-type','shell-mass','shell-radius','shell-probe-radius']) {
    $(id).addEventListener(id === 'shell-body-type' ? 'change' : 'input', update);
  }
  $('shell-reset').addEventListener('click', () => {
    $('shell-body-type').value = 'solid';
    $('shell-mass').value = '1';
    $('shell-radius').value = '1';
    $('shell-probe-radius').value = '1.5';
    update();
  });
  update();
  return { update };
}
