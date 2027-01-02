export const GRAVITATIONAL_CONSTANT = 6.6743e-11;

function positive(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + ' must be finite and positive');
  }
}

/**
 * Idealized Cavendish torsion-balance model.
 * Two equal test masses are attracted by two equal source masses.
 * Each force is treated as perpendicular to an arm of length L.
 */
export function calculateCavendishExperiment({
  sourceMassKg = 10,
  testMassKg = 0.01,
  centerDistanceM = 0.2,
  armLengthM = 0.15,
  momentOfInertiaKgM2 = 2e-4,
  oscillationPeriodS = 600,
  deflectionMrad = 2.282336918946185
} = {}) {
  positive(sourceMassKg, 'Source mass');
  positive(testMassKg, 'Test mass');
  positive(centerDistanceM, 'Centre distance');
  positive(armLengthM, 'Arm length');
  positive(momentOfInertiaKgM2, 'Moment of inertia');
  positive(oscillationPeriodS, 'Oscillation period');
  positive(deflectionMrad, 'Observed deflection');

  if (sourceMassKg > 1000 || testMassKg > 100 || centerDistanceM > 2 ||
      armLengthM > 2 || momentOfInertiaKgM2 > 10 || oscillationPeriodS > 10000 ||
      deflectionMrad > 1000) {
    throw new RangeError('One or more parameters exceed the teaching model limits');
  }

  const torsionConstant = 4 * Math.PI ** 2 * momentOfInertiaKgM2 /
    (oscillationPeriodS ** 2);
  const forcePerPair = GRAVITATIONAL_CONSTANT * sourceMassKg * testMassKg /
    (centerDistanceM ** 2);
  const totalTorque = 2 * forcePerPair * armLengthM;
  const predictedDeflectionRad = totalTorque / torsionConstant;
  const observedDeflectionRad = deflectionMrad / 1000;
  const inferredG = torsionConstant * observedDeflectionRad *
    (centerDistanceM ** 2) /
    (2 * sourceMassKg * testMassKg * armLengthM);
  const relativeErrorPercent =
    (inferredG - GRAVITATIONAL_CONSTANT) / GRAVITATIONAL_CONSTANT * 100;

  return {
    sourceMassKg, testMassKg, centerDistanceM, armLengthM,
    momentOfInertiaKgM2, oscillationPeriodS, deflectionMrad,
    torsionConstant, forcePerPair, totalTorque,
    predictedDeflectionRad, predictedDeflectionMrad: predictedDeflectionRad * 1000,
    observedDeflectionRad, inferredG, relativeErrorPercent
  };
}

/**
 * Idealized damped response after the source masses are moved.
 * The display angle is intentionally exaggerated by the view layer;
 * this function returns a physical angular response in radians.
 */
export function calculateDampedTorsionAngle({
  initialAngleRad = 0,
  targetAngleRad = 0.01,
  timeSeconds = 0,
  oscillationPeriodS = 600,
  dampingRatio = 0.12
} = {}) {
  if (![initialAngleRad, targetAngleRad, timeSeconds, oscillationPeriodS, dampingRatio].every(Number.isFinite) ||
      timeSeconds < 0 || oscillationPeriodS <= 0 || dampingRatio < 0 || dampingRatio >= 1) {
    throw new RangeError('Invalid damped torsion response parameters');
  }
  const omega0 = 2 * Math.PI / oscillationPeriodS;
  const omegaD = omega0 * Math.sqrt(1 - dampingRatio ** 2);
  return targetAngleRad + (initialAngleRad - targetAngleRad) *
    Math.exp(-dampingRatio * omega0 * timeSeconds) *
    Math.cos(omegaD * timeSeconds);
}

export function renderCavendishDiagram(profile, {
  sourceSide = 1,
  visualAngleRad = 0
} = {}) {
  const angleDeg = visualAngleRad * 180 / Math.PI;
  const sourceRotation = sourceSide < 0 ? 180 : 0;
  return '<svg viewBox="0 0 520 330" role="img" aria-label="可交互卡文迪许扭秤俯视示意图">' +
    '<defs><marker id="cav-force-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#f2c477"/></marker></defs>' +
    '<rect width="520" height="330" rx="14" fill="#091522"/>' +
    '<path d="M260 38 V125" stroke="#9bb4c9" stroke-width="2" stroke-dasharray="4 5"/>' +
    '<path d="M252 42 L260 28 L268 42" fill="none" stroke="#9bb4c9" stroke-width="2"/>' +
    '<circle cx="260" cy="168" r="7" fill="#f4d28d"/>' +
    '<g id="cav-source-pair" transform="rotate(' + sourceRotation + ' 260 168)">' +
      '<circle cx="148" cy="82" r="24" fill="#a9b9cb" stroke="#e5eff8" stroke-width="2"/>' +
      '<circle cx="372" cy="254" r="24" fill="#a9b9cb" stroke="#e5eff8" stroke-width="2"/>' +
    '</g>' +
    (sourceSide < 0
      ? '<text x="372" y="219" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>' +
        '<text x="148" y="47" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>'
      : '<text x="148" y="47" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>' +
        '<text x="372" y="292" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>') +
    '<g id="cav-force-pair" transform="rotate(' + sourceRotation + ' 260 168)">' +
      '<path d="M148 112 L148 139" stroke="#f2c477" stroke-width="2.5" marker-end="url(#cav-force-arrow)"/>' +
      '<path d="M372 224 L372 197" stroke="#f2c477" stroke-width="2.5" marker-end="url(#cav-force-arrow)"/>' +
    '</g>' +
    '<g id="cav-arm-moving" transform="rotate(' + angleDeg.toFixed(4) + ' 260 168)">' +
      '<line x1="148" y1="168" x2="372" y2="168" stroke="#83d5ed" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="148" cy="168" r="15" fill="#e7b86e" stroke="#fff0c9" stroke-width="2"/>' +
      '<circle cx="372" cy="168" r="15" fill="#e7b86e" stroke="#fff0c9" stroke-width="2"/>' +
      '<text x="148" y="195" fill="#f7dfb7" font-size="11" text-anchor="middle">小球 m</text>' +
      '<text x="372" y="195" fill="#f7dfb7" font-size="11" text-anchor="middle">小球 m</text>' +
    '</g>' +
    '<path d="M260 168 V125" stroke="#f4d28d" stroke-width="3"/>' +
    '<text x="260" y="18" fill="#d9eafa" font-size="13" text-anchor="middle">悬丝 / 扭转轴</text>' +
    '<text x="260" y="315" fill="#91a9c0" font-size="11" text-anchor="middle">杆的偏转角经过放大，便于观察</text></svg>';
}

export function initCavendishWorkspace({ $ }) {
  const ids = [
    'cav-source-mass','cav-test-mass','cav-distance','cav-arm',
    'cav-inertia','cav-period','cav-deflection','cav-source-value',
    'cav-test-value','cav-distance-value','cav-arm-value',
    'cav-inertia-value','cav-period-value','cav-deflection-value',
    'cav-force','cav-torque','cav-kappa','cav-predicted',
    'cav-inferred-g','cav-error','cav-diagram','cav-insight','cav-reset',
    'cav-switch-sources','cav-replay','cav-motion-status'
  ];
  if (ids.some(id => !$(id))) return null;

  let sourceSide = 1;
  let currentVisualAngle = 0;
  let animationFrame = null;
  let lastProfile = null;

  const visualAngleFor = profile => Math.min(0.2, Math.max(0.006,
    Math.abs(profile.predictedDeflectionRad) * 80)) * sourceSide;

  const applySourcePositions = () => {
    for (const id of ['cav-source-pair', 'cav-force-pair']) {
      const group = $('cav-diagram').querySelector('#' + id);
      if (!group) continue;
      group.style.transformBox = 'view-box';
      group.style.transformOrigin = '260px 168px';
      group.style.transition = 'transform 650ms ease';
      group.style.transform = sourceSide < 0 ? 'rotate(180deg)' : 'rotate(0deg)';
    }
  };

  const stopAnimation = () => {
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
  };

  const animateToEquilibrium = () => {
    if (!lastProfile) return;
    stopAnimation();
    const reducedMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = visualAngleFor(lastProfile);
    if (reducedMotion) {
      currentVisualAngle = target;
      const arm = $('cav-diagram').querySelector('#cav-arm-moving');
      if (arm) arm.setAttribute('transform', 'rotate(' +
        (currentVisualAngle * 180 / Math.PI).toFixed(4) + ' 260 168)');
      $('cav-motion-status').textContent = '已到达新的平衡位置（系统减少动态效果）';
      return;
    }
    const startAngle = currentVisualAngle;
    const startTime = performance.now();
    const durationMs = 9000;
    $('cav-motion-status').textContent = '扭秤正在振荡，演示时间已加速……';
    const frame = now => {
      const elapsedMs = Math.min(durationMs, now - startTime);
      const simulatedSeconds = elapsedMs / 1000 *
        (lastProfile.oscillationPeriodS / 3);
      currentVisualAngle = calculateDampedTorsionAngle({
        initialAngleRad: startAngle,
        targetAngleRad: target,
        timeSeconds: simulatedSeconds,
        oscillationPeriodS: lastProfile.oscillationPeriodS,
        dampingRatio: 0.18
      });
      const arm = $('cav-diagram').querySelector('#cav-arm-moving');
      if (arm) arm.setAttribute('transform', 'rotate(' +
        (currentVisualAngle * 180 / Math.PI).toFixed(4) + ' 260 168)');
      if (elapsedMs < durationMs) {
        animationFrame = requestAnimationFrame(frame);
      } else {
        currentVisualAngle = target;
        animationFrame = null;
        $('cav-motion-status').textContent = '扭秤已逐渐稳定在新的平衡位置';
      }
    };
    animationFrame = requestAnimationFrame(frame);
  };

  const update = () => {
    try {
      const profile = calculateCavendishExperiment({
        sourceMassKg: Number($('cav-source-mass').value),
        testMassKg: Number($('cav-test-mass').value),
        centerDistanceM: Number($('cav-distance').value),
        armLengthM: Number($('cav-arm').value),
        momentOfInertiaKgM2: Number($('cav-inertia').value),
        oscillationPeriodS: Number($('cav-period').value),
        deflectionMrad: Number($('cav-deflection').value)
      });
      $('cav-source-value').textContent = profile.sourceMassKg.toFixed(1) + ' kg';
      $('cav-test-value').textContent = profile.testMassKg.toFixed(3) + ' kg';
      $('cav-distance-value').textContent = profile.centerDistanceM.toFixed(3) + ' m';
      $('cav-arm-value').textContent = profile.armLengthM.toFixed(3) + ' m';
      $('cav-inertia-value').textContent = profile.momentOfInertiaKgM2.toExponential(2) + ' kg·m²';
      $('cav-period-value').textContent = profile.oscillationPeriodS.toFixed(0) + ' s';
      $('cav-deflection-value').textContent = profile.deflectionMrad.toFixed(2) + ' mrad';
      $('cav-force').textContent = profile.forcePerPair.toExponential(3) + ' N';
      $('cav-torque').textContent = profile.totalTorque.toExponential(3) + ' N·m';
      $('cav-kappa').textContent = profile.torsionConstant.toExponential(3) + ' N·m/rad';
      $('cav-predicted').textContent = profile.predictedDeflectionMrad.toFixed(3) + ' mrad';
      $('cav-inferred-g').textContent = profile.inferredG.toExponential(5) + ' N·m²/kg²';
      $('cav-error').textContent = (profile.relativeErrorPercent > 0 ? '+' : '') +
        profile.relativeErrorPercent.toFixed(2) + '%';
      lastProfile = profile;
      $('cav-diagram').innerHTML = renderCavendishDiagram(profile, {
        sourceSide, visualAngleRad: currentVisualAngle
      });
      applySourcePositions();
      const difference = Math.abs(profile.relativeErrorPercent);
      $('cav-insight').textContent = difference < 0.5
        ? '当前观测角与理想模型预测非常接近。你已经从微小扭转中反推出 G；这正是卡文迪许实验的核心思想。'
        : '改变大质量、小质量、距离或扭秤参数后，比较理论预测角与观测角。反推出的 G 偏离参考值，可能来自测量误差，也可能来自理想模型未包含的装置效应。';
      return profile;
    } catch (error) {
      $('cav-insight').textContent = '当前参数无法计算：' + (error?.message || '请检查输入。');
      return null;
    }
  };

  const controls = ['cav-source-mass','cav-test-mass','cav-distance','cav-arm',
    'cav-inertia','cav-period','cav-deflection'];
  for (const id of controls) $(id).addEventListener('input', () => {
    update();
    if (id !== 'cav-deflection') animateToEquilibrium();
  });
  $('cav-switch-sources').addEventListener('click', () => {
    sourceSide *= -1;
    applySourcePositions();
    $('cav-motion-status').textContent = sourceSide < 0
      ? '大球已换到另一侧，引力力矩方向反转。'
      : '大球已回到初始位置，引力力矩方向反转。';
    animateToEquilibrium();
  });
  $('cav-replay').addEventListener('click', () => {
    if (!lastProfile) return;
    stopAnimation();
    currentVisualAngle = -visualAngleFor(lastProfile);
    const arm = $('cav-diagram').querySelector('#cav-arm-moving');
    if (arm) arm.setAttribute('transform', 'rotate(' +
      (currentVisualAngle * 180 / Math.PI).toFixed(4) + ' 260 168)');
    animateToEquilibrium();
  });
  $('cav-reset').addEventListener('click', () => {
    const defaults = {
      'cav-source-mass':'10','cav-test-mass':'0.01','cav-distance':'0.2',
      'cav-arm':'0.15','cav-inertia':'0.0002','cav-period':'600',
      'cav-deflection':'2.28234'
    };
    for (const [id, value] of Object.entries(defaults)) $(id).value = value;
    sourceSide = 1;
    currentVisualAngle = 0;
    stopAnimation();
    update();
    $('cav-motion-status').textContent = '已恢复初始位置与默认实验参数';
  });
  update();
  animateToEquilibrium();
  return { update, animateToEquilibrium, stopAnimation };
}
