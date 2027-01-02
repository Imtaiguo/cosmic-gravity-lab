export const ROUTH_STABILITY_LIMIT = (1 - Math.sqrt(23 / 27)) / 2;

function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(name + ' must be finite');
}

function bisect(fn, low, high) {
  let fLow = fn(low), fHigh = fn(high);
  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh) || fLow * fHigh > 0) {
    throw new RangeError('Unable to bracket a collinear Lagrange point');
  }
  for (let i = 0; i < 140; i += 1) {
    const mid = (low + high) / 2;
    const fMid = fn(mid);
    if (Math.abs(fMid) < 1e-13 || Math.abs(high - low) < 1e-13) return mid;
    if (fLow * fMid <= 0) { high = mid; fHigh = fMid; }
    else { low = mid; fLow = fMid; }
  }
  return (low + high) / 2;
}

export function effectivePotential({ x, y, massRatio }) {
  finite(x, 'x'); finite(y, 'y'); finite(massRatio, 'Mass ratio');
  if (massRatio <= 0 || massRatio > 0.5) throw new RangeError('Mass ratio must be in (0, 0.5]');
  const x1 = -massRatio, x2 = 1 - massRatio;
  const r1 = Math.hypot(x - x1, y), r2 = Math.hypot(x - x2, y);
  if (r1 < 1e-8 || r2 < 1e-8) throw new RangeError('Probe cannot be placed on a primary');
  return (1 - massRatio) / r1 + massRatio / r2 + 0.5 * (x * x + y * y);
}

export function calculateRotatingFrameAcceleration({ x, y, massRatio }) {
  finite(x, 'x'); finite(y, 'y');
  if (!Number.isFinite(massRatio) || massRatio <= 0 || massRatio > 0.5) {
    throw new RangeError('Mass ratio must be in (0, 0.5]');
  }
  const x1 = -massRatio, x2 = 1 - massRatio;
  const dx1 = x - x1, dx2 = x - x2;
  const r1 = Math.hypot(dx1, y), r2 = Math.hypot(dx2, y);
  if (r1 < 1e-8 || r2 < 1e-8) throw new RangeError('Probe cannot be placed on a primary');
  const ax = x - (1 - massRatio) * dx1 / r1 ** 3 - massRatio * dx2 / r2 ** 3;
  const ay = y - (1 - massRatio) * y / r1 ** 3 - massRatio * y / r2 ** 3;
  return { x: ax, y: ay, magnitude: Math.hypot(ax, ay) };
}

export function calculateLagrangePoints(massRatio = 0.01215) {
  finite(massRatio, 'Mass ratio');
  if (massRatio <= 0 || massRatio > 0.5) throw new RangeError('Mass ratio must be in (0, 0.5]');
  const mu = massRatio, x1 = -mu, x2 = 1 - mu;
  const derivative = x => {
    const d1 = x - x1, d2 = x - x2;
    return x - (1 - mu) * d1 / Math.abs(d1) ** 3 - mu * d2 / Math.abs(d2) ** 3;
  };
  const eps = 1e-7;
  const L1x = bisect(derivative, x1 + eps, x2 - eps);
  const L2x = bisect(derivative, x2 + eps, x2 + 8);
  const L3x = bisect(derivative, x1 - 8, x1 - eps);
  const triangularY = Math.sqrt(3) / 2;
  const points = {
    L1: { x: L1x, y: 0, stability: 'unstable', description: '位于两个主天体之间，适合持续观测内侧天体，但需要轨道维持。' },
    L2: { x: L2x, y: 0, stability: 'unstable', description: '位于较小主天体外侧，可让望远镜保持太阳、地球等热源大致位于同一侧。' },
    L3: { x: L3x, y: 0, stability: 'unstable', description: '位于较大主天体另一侧，与两个主天体共线。' },
    L4: { x: 0.5 - mu, y: triangularY, stability: mu < ROUTH_STABILITY_LIMIT ? 'conditionally-stable' : 'unstable', description: '与两个主天体构成前导等边三角形；小扰动稳定性取决于质量比。' },
    L5: { x: 0.5 - mu, y: -triangularY, stability: mu < ROUTH_STABILITY_LIMIT ? 'conditionally-stable' : 'unstable', description: '与两个主天体构成后随等边三角形；小扰动稳定性取决于质量比。' }
  };
  for (const [name, point] of Object.entries(points)) {
    point.potential = effectivePotential({ ...point, massRatio: mu });
    point.name = name;
  }
  return {
    massRatio: mu, primary1: { x: x1, y: 0 }, primary2: { x: x2, y: 0 },
    stabilityLimit: ROUTH_STABILITY_LIMIT, points
  };
}

export function renderLagrangeDiagram(system, probe = null) {
  const width = 760, height = 420, cx = 380, cy = 210, sx = 205, sy = 150;
  const px = x => cx + x * sx, py = y => cy - y * sy;
  const circle = (p, r, fill, stroke = 'none') => '<circle cx="' + px(p.x).toFixed(2) + '" cy="' + py(p.y).toFixed(2) + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '"/>';
  const labels = Object.entries(system.points).map(([name, p]) =>
    '<g><circle cx="' + px(p.x).toFixed(2) + '" cy="' + py(p.y).toFixed(2) + '" r="6" fill="#8dd9ef" stroke="#e7f8ff" stroke-width="1.5"/>' +
    '<text x="' + (px(p.x) + 9).toFixed(2) + '" y="' + (py(p.y) - 9).toFixed(2) + '" fill="#d8f2ff" font-size="14" font-weight="700">' + name + '</text></g>'
  ).join('');
  let probeMarkup = '';
  if (probe) {
    const a = calculateRotatingFrameAcceleration({ ...probe, massRatio: system.massRatio });
    const mag = Math.min(48, a.magnitude * 8);
    const norm = a.magnitude ? mag / a.magnitude : 0;
    probeMarkup = '<circle cx="' + px(probe.x) + '" cy="' + py(probe.y) + '" r="7" fill="#f5c778" stroke="#fff0c9" stroke-width="2"/>' +
      '<line x1="' + px(probe.x) + '" y1="' + py(probe.y) + '" x2="' + (px(probe.x) + a.x * norm).toFixed(2) + '" y2="' + (py(probe.y) - a.y * norm).toFixed(2) + '" stroke="#f5c778" stroke-width="3" stroke-linecap="round" marker-end="url(#lagrange-arrow)"/>';
  }
  return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="旋转参考系中的五个拉格朗日点示意图">' +
    '<defs><marker id="lagrange-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#f5c778" stroke-width="1.2"/></marker></defs>' +
    '<defs><radialGradient id="lagrange-primary"><stop stop-color="#fff1b5"/><stop offset="1" stop-color="#e5a84d"/></radialGradient></defs>' +
    '<line x1="40" y1="' + cy + '" x2="720" y2="' + cy + '" stroke="#38516a" stroke-dasharray="5 7"/>' +
    '<path d="M' + px(system.primary1.x) + ' ' + py(0) + ' L' + px(system.points.L4.x) + ' ' + py(system.points.L4.y) + ' L' + px(system.primary2.x) + ' ' + py(0) + ' L' + px(system.points.L5.x) + ' ' + py(system.points.L5.y) + ' Z" fill="rgba(93,170,202,.06)" stroke="#35536d" stroke-dasharray="4 7"/>' +
    circle(system.primary1, 13, 'url(#lagrange-primary)') + circle(system.primary2, 8, '#76b9e8') +
    '<text x="' + px(system.primary1.x) + '" y="' + (py(0) + 30) + '" text-anchor="middle" fill="#f1d69d" font-size="12">较大天体</text>' +
    '<text x="' + px(system.primary2.x) + '" y="' + (py(0) + 26) + '" text-anchor="middle" fill="#a9d8f2" font-size="11">较小天体</text>' +
    labels + probeMarkup +
    '<text x="20" y="24" fill="#91a9c0" font-size="11">旋转参考系 · 归一化两体间距 = 1 · 示意图非真实比例</text>' +
    '<text x="740" y="405" text-anchor="end" fill="#91a9c0" font-size="10">黄色标记：探测器测试位置及有效加速度方向</text></svg>';
}

export function initLagrangeWorkspace({ $ }) {
  const ids = ['lagrange-system','lagrange-mass-ratio','lagrange-mass-value','lagrange-diagram',
    'lagrange-probe-x','lagrange-probe-y','lagrange-probe-x-value','lagrange-probe-y-value',
    'lagrange-acceleration','lagrange-nearest','lagrange-stability','lagrange-reset',
    'lagrange-potential-map','lagrange-perturb-point','lagrange-perturbation','lagrange-perturbation-value',
    'lagrange-run-perturbation','lagrange-trajectory','lagrange-perturbation-insight'];
  if (ids.some(id => !$(id))) return null;
  const presets = { earthMoon: 0.01215, sunEarth: 0.000003003, sunJupiter: 0.000953 };
  let mu = presets[$('lagrange-system').value] || 0.01215;
  const update = () => {
    try {
      const system = calculateLagrangePoints(mu);
      const probe = { x: Number($('lagrange-probe-x').value), y: Number($('lagrange-probe-y').value) };
      const acceleration = calculateRotatingFrameAcceleration({ ...probe, massRatio: mu });
      const nearest = Object.values(system.points).sort((a, b) =>
        Math.hypot(a.x - probe.x, a.y - probe.y) - Math.hypot(b.x - probe.x, b.y - probe.y))[0];
      $('lagrange-mass-value').textContent = mu.toFixed(mu < 0.001 ? 6 : 5);
      $('lagrange-probe-x-value').textContent = probe.x.toFixed(2);
      $('lagrange-probe-y-value').textContent = probe.y.toFixed(2);
      $('lagrange-acceleration').textContent = acceleration.magnitude.toFixed(4) + ' (归一化单位)';
      $('lagrange-nearest').textContent = nearest.name;
      $('lagrange-stability').textContent = mu < ROUTH_STABILITY_LIMIT
        ? 'L4 / L5 满足线性稳定条件（仍需考虑扰动与真实轨道）'
        : 'L4 / L5 不满足经典线性稳定条件';
      $('lagrange-diagram').innerHTML = renderLagrangeDiagram(system, probe);
      $('lagrange-potential-map').innerHTML = renderEffectivePotentialContours(system);
      $('lagrange-insight').textContent = '当前测试点最接近 ' + nearest.name + '。在旋转参考系中，测试粒子的有效加速度大小为 ' +
        acceleration.magnitude.toFixed(4) + '。拉格朗日点本身是理想模型中的平衡位置；真实航天器通常运行在其附近的轨道，并需要轨道维持。';
      for (const [name, point] of Object.entries(system.points)) {
        const node = $('lagrange-' + name.toLowerCase() + '-readout');
        if (node) node.textContent = '(' + point.x.toFixed(4) + ', ' + point.y.toFixed(4) + ')';
      }
      return { system, probe, acceleration };
    } catch (error) {
      $('lagrange-insight').textContent = '当前参数无法计算：' + (error?.message || '请检查输入');
      return null;
    }
  };
  $('lagrange-system').addEventListener('change', () => {
    mu = presets[$('lagrange-system').value] || 0.01215;
    update();
  });
  $('lagrange-mass-ratio').addEventListener('input', () => {
    mu = Number($('lagrange-mass-ratio').value);
    $('lagrange-system').value = 'custom';
    update();
  });
  for (const id of ['lagrange-probe-x','lagrange-probe-y']) $(id).addEventListener('input', update);
  $('lagrange-reset').addEventListener('click', () => {
    $('lagrange-system').value = 'earthMoon'; mu = presets.earthMoon;
    $('lagrange-mass-ratio').value = mu;
    $('lagrange-probe-x').value = 0.5 - mu;
    $('lagrange-probe-y').value = 0.866;
    update();
  });
  $('lagrange-mass-ratio').value = mu;
  $('lagrange-probe-x').value = 0.5 - mu;
  $('lagrange-probe-y').value = 0.866;
  update();
  const runPerturbation = () => {
    try {
      const pointName = $('lagrange-perturb-point').value;
      const displacement = Number($('lagrange-perturbation').value);
      const system = calculateLagrangePoints(mu);
      const result = simulateLagrangePerturbation({ massRatio: mu, pointName, displacement });
      $('lagrange-perturbation-value').textContent = displacement.toFixed(3);
      $('lagrange-trajectory').innerHTML = renderPerturbationTrajectory(system, result);
      const behavior = result.completed
        ? (result.maxDisplacement < 0.05 ? '扰动保持局限，轨迹没有明显远离初始平衡点。' : '探测器已偏离初始位置，但仍在本次积分范围内。')
        : '探测器在积分过程中明显远离局部区域；轨迹已提前停止以避免数值发散。';
      $('lagrange-perturbation-insight').textContent =
        pointName + '：初始偏移 ' + displacement.toFixed(3) +
        '，模拟时长 ' + result.duration.toFixed(2) +
        '，最大偏离约 ' + result.maxDisplacement.toFixed(3) + '。' + behavior +
        (result.stability === 'conditionally-stable'
          ? ' 该系统满足 L4/L5 线性稳定条件；这不代表所有扰动都会消失，而是小扰动通常不会指数增长。'
          : ' 该点在经典模型中不稳定，微小偏移可能随时间增长。');
    } catch (error) {
      $('lagrange-perturbation-insight').textContent = '本次扰动实验无法完成：' + (error?.message || '请检查参数');
    }
  };
  $('lagrange-run-perturbation').addEventListener('click', runPerturbation);
  $('lagrange-perturb-point').addEventListener('change', runPerturbation);
  $('lagrange-perturbation').addEventListener('input', () => {
    $('lagrange-perturbation-value').textContent = Number($('lagrange-perturbation').value).toFixed(3);
  });
  runPerturbation();
  return { update, runPerturbation };
}


/** Integrate a massless probe in the rotating frame with Coriolis terms. */
export function simulateLagrangePerturbation({
  massRatio, pointName = 'L4', displacement = 0.002, duration = 20, steps = 2000
}) {
  finite(massRatio, 'Mass ratio');
  finite(displacement, 'Displacement');
  finite(duration, 'Duration');
  if (massRatio <= 0 || massRatio > 0.5) throw new RangeError('Mass ratio must be in (0, 0.5]');
  if (!['L1', 'L2', 'L3', 'L4', 'L5'].includes(pointName)) throw new RangeError('Unknown Lagrange point');
  if (displacement <= 0 || displacement > 0.05) throw new RangeError('Displacement must be in (0, 0.05]');
  if (duration <= 0 || duration > 100) throw new RangeError('Duration must be in (0, 100]');
  if (!Number.isInteger(steps) || steps < 100 || steps > 10000) throw new RangeError('Steps must be an integer from 100 to 10000');

  const point = calculateLagrangePoints(massRatio).points[pointName];
  const dt = duration / steps;
  let state = [point.x + displacement, point.y, 0, 0];
  const trajectory = [{ x: state[0], y: state[1], t: 0 }];
  const derivative = s => {
    const a = calculateRotatingFrameAcceleration({ x: s[0], y: s[1], massRatio });
    return [s[2], s[3], a.x + 2 * s[3], a.y - 2 * s[2]];
  };
  const add = (s, k, scale) => s.map((v, i) => v + k[i] * scale);
  const rk4 = s => {
    const k1 = derivative(s);
    const k2 = derivative(add(s, k1, dt / 2));
    const k3 = derivative(add(s, k2, dt / 2));
    const k4 = derivative(add(s, k3, dt));
    return s.map((v, i) => v + dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6);
  };
  let completed = 0;
  for (let i = 1; i <= steps; i += 1) {
    try {
      state = rk4(state);
    } catch {
      break;
    }
    if (!state.every(Number.isFinite) || Math.hypot(state[0] + massRatio, state[1]) < 0.015 ||
        Math.hypot(state[0] - (1 - massRatio), state[1]) < 0.015 || Math.abs(state[0]) > 8 || Math.abs(state[1]) > 8) break;
    completed = i;
    if (i % Math.max(1, Math.floor(steps / 500)) === 0 || i === steps) {
      trajectory.push({ x: state[0], y: state[1], t: i * dt });
    }
  }
  const maxDisplacement = trajectory.reduce((max, p) =>
    Math.max(max, Math.hypot(p.x - point.x, p.y - point.y)), 0);
  return {
    pointName, initialPoint: point, trajectory, duration: completed * dt,
    requestedDuration: duration, completedSteps: completed, totalSteps: steps,
    maxDisplacement, completed: completed === steps,
    stability: point.stability
  };
}

/** Render zero-velocity effective-potential contours in normalized rotating coordinates. */
export function renderEffectivePotentialContours(system) {
  const width = 760, height = 420, xmin = -1.55, xmax = 1.55, ymin = -1.25, ymax = 1.25;
  const nx = 76, ny = 50;
  const px = x => 35 + (x - xmin) / (xmax - xmin) * 690;
  const py = y => 28 + (ymax - y) / (ymax - ymin) * 360;
  const xs = Array.from({ length: nx + 1 }, (_, i) => xmin + (xmax - xmin) * i / nx);
  const ys = Array.from({ length: ny + 1 }, (_, i) => ymin + (ymax - ymin) * i / ny);
  const values = ys.map(y => xs.map(x => {
    try { return Math.min(4, effectivePotential({ x, y, massRatio: system.massRatio })); }
    catch { return 4; }
  }));
  const levels = [1.48, 1.52, 1.58, 1.66, 1.78, 1.95, 2.2, 2.55, 3.0];
  const paths = [];
  for (const level of levels) {
    const segments = [];
    for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) {
      const corners = [
        { x: xs[i], y: ys[j], v: values[j][i] },
        { x: xs[i + 1], y: ys[j], v: values[j][i + 1] },
        { x: xs[i + 1], y: ys[j + 1], v: values[j + 1][i + 1] },
        { x: xs[i], y: ys[j + 1], v: values[j + 1][i] }
      ];
      const crossings = [];
      for (let e = 0; e < 4; e += 1) {
        const a = corners[e], b = corners[(e + 1) % 4];
        if ((a.v < level && b.v >= level) || (b.v < level && a.v >= level)) {
          const f = (level - a.v) / (b.v - a.v);
          crossings.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
        }
      }
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        const a = crossings[k], b = crossings[k + 1];
        segments.push('M' + px(a.x).toFixed(1) + ',' + py(a.y).toFixed(1) +
          'L' + px(b.x).toFixed(1) + ',' + py(b.y).toFixed(1));
      }
    }
    if (segments.length) paths.push('<path d="' + segments.join('') + '" fill="none" stroke="#5689a8" stroke-width="1.25" opacity="' + (0.38 + levels.indexOf(level) * 0.055).toFixed(2) + '"/>');
  }
  const markers = Object.entries(system.points).map(([name, p]) =>
    '<g><circle cx="' + px(p.x).toFixed(1) + '" cy="' + py(p.y).toFixed(1) + '" r="5" fill="#8dd9ef" stroke="#eafaff" stroke-width="1.3"/>' +
    '<text x="' + (px(p.x) + 8).toFixed(1) + '" y="' + (py(p.y) - 8).toFixed(1) + '" fill="#e0f3ff" font-size="13" font-weight="700">' + name + '</text></g>'
  ).join('');
  const primary = (p, fill, label) => '<circle cx="' + px(p.x).toFixed(1) + '" cy="' + py(0).toFixed(1) + '" r="9" fill="' + fill + '"/>' +
    '<text x="' + px(p.x).toFixed(1) + '" y="' + (py(0) + 24).toFixed(1) + '" fill="#c6d8e8" text-anchor="middle" font-size="11">' + label + '</text>';
  return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="旋转参考系中的有效势等高线图">' +
    '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="8" fill="#091522"/>' +
    '<line x1="' + px(xmin) + '" y1="' + py(0) + '" x2="' + px(xmax) + '" y2="' + py(0) + '" stroke="#35516a" stroke-dasharray="4 6"/>' +
    paths.join('') + primary(system.primary1, '#e5b86c', '较大天体') + primary(system.primary2, '#76b9e8', '较小天体') + markers +
    '<text x="16" y="18" fill="#91a9c0" font-size="11">有效势 Ω · 归一化单位 · 等高线仅作结构可视化</text></svg>';
}

/** Render the probe's displacement trajectory on the same normalized coordinate plane. */
export function renderPerturbationTrajectory(system, result) {
  const width = 760, height = 360, xmin = -1.55, xmax = 1.55, ymin = -1.25, ymax = 1.25;
  const px = x => 35 + (x - xmin) / (xmax - xmin) * 690;
  const py = y => 20 + (ymax - y) / (ymax - ymin) * 320;
  const points = result.trajectory.map(p => px(p.x).toFixed(1) + ',' + py(p.y).toFixed(1)).join(' ');
  const start = result.trajectory[0], end = result.trajectory[result.trajectory.length - 1];
  return '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="探测器偏离拉格朗日点后的旋转参考系轨迹">' +
    '<rect width="' + width + '" height="' + height + '" rx="8" fill="#091522"/>' +
    '<line x1="' + px(xmin) + '" y1="' + py(0) + '" x2="' + px(xmax) + '" y2="' + py(0) + '" stroke="#35516a" stroke-dasharray="4 6"/>' +
    '<circle cx="' + px(system.primary1.x) + '" cy="' + py(0) + '" r="9" fill="#e5b86c"/>' +
    '<circle cx="' + px(system.primary2.x) + '" cy="' + py(0) + '" r="6" fill="#76b9e8"/>' +
    '<polyline points="' + points + '" fill="none" stroke="#8dd9ef" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="' + px(start.x) + '" cy="' + py(start.y) + '" r="5" fill="#f5c778"/>' +
    '<circle cx="' + px(end.x) + '" cy="' + py(end.y) + '" r="5" fill="#a5e6a7"/>' +
    '<text x="18" y="18" fill="#91a9c0" font-size="11">旋转参考系 · 黄色：起点 · 绿色：终点</text></svg>';
}
