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

export function renderCavendishDiagram(profile) {
  const angle = Math.max(-0.22, Math.min(0.22, profile.observedDeflectionRad * 8));
  const leftX = 260 - Math.cos(angle) * 112;
  const leftY = 168 - Math.sin(angle) * 112;
  const rightX = 260 + Math.cos(angle) * 112;
  const rightY = 168 + Math.sin(angle) * 112;
  const leftSourceY = leftY + 44;
  const rightSourceY = rightY - 44;
  return '<svg viewBox="0 0 520 330" role="img" aria-label="卡文迪许扭秤俯视示意图">' +
    '<rect width="520" height="330" rx="14" fill="#091522"/>' +
    '<path d="M260 38 V125" stroke="#9bb4c9" stroke-width="2" stroke-dasharray="4 5"/>' +
    '<path d="M252 42 L260 28 L268 42" fill="none" stroke="#9bb4c9" stroke-width="2"/>' +
    '<circle cx="260" cy="168" r="7" fill="#f4d28d"/>' +
    '<line x1="260" y1="168" x2="' + leftX.toFixed(1) + '" y2="' + leftY.toFixed(1) +
    '" stroke="#83d5ed" stroke-width="7" stroke-linecap="round"/>' +
    '<line x1="260" y1="168" x2="' + rightX.toFixed(1) + '" y2="' + rightY.toFixed(1) +
    '" stroke="#83d5ed" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="' + leftX.toFixed(1) + '" cy="' + leftY.toFixed(1) + '" r="14" fill="#e7b86e" stroke="#fff0c9" stroke-width="2"/>' +
    '<circle cx="' + rightX.toFixed(1) + '" cy="' + rightY.toFixed(1) + '" r="14" fill="#e7b86e" stroke="#fff0c9" stroke-width="2"/>' +
    '<circle cx="160" cy="' + leftSourceY.toFixed(1) + '" r="23" fill="#a9b9cb" stroke="#e5eff8" stroke-width="2"/>' +
    '<circle cx="360" cy="' + rightSourceY.toFixed(1) + '" r="23" fill="#a9b9cb" stroke="#e5eff8" stroke-width="2"/>' +
    '<path d="M160 ' + (leftSourceY - 32).toFixed(1) + ' L' + (leftX - 8).toFixed(1) + ' ' + (leftY + 12).toFixed(1) +
    ' M360 ' + (rightSourceY + 32).toFixed(1) + ' L' + (rightX + 8).toFixed(1) + ' ' + (rightY - 12).toFixed(1) +
    '" stroke="#f2c477" stroke-width="2" stroke-dasharray="5 5" fill="none"/>' +
    '<text x="260" y="18" fill="#d9eafa" font-size="13" text-anchor="middle">悬丝 / 扭转轴</text>' +
    '<text x="260" y="205" fill="#f4d28d" font-size="11" text-anchor="middle">扭秤杆</text>' +
    '<text x="160" y="' + (leftSourceY + 42).toFixed(1) + '" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>' +
    '<text x="360" y="' + (rightSourceY + 42).toFixed(1) + '" fill="#b8c9d9" font-size="11" text-anchor="middle">大质量 M</text>' +
    '<text x="260" y="304" fill="#91a9c0" font-size="11" text-anchor="middle">小球 m 受到引力，产生微小扭转</text></svg>';
}

export function initCavendishWorkspace({ $ }) {
  const ids = [
    'cav-source-mass','cav-test-mass','cav-distance','cav-arm',
    'cav-inertia','cav-period','cav-deflection','cav-source-value',
    'cav-test-value','cav-distance-value','cav-arm-value',
    'cav-inertia-value','cav-period-value','cav-deflection-value',
    'cav-force','cav-torque','cav-kappa','cav-predicted',
    'cav-inferred-g','cav-error','cav-diagram','cav-insight','cav-reset'
  ];
  if (ids.some(id => !$(id))) return null;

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
      $('cav-diagram').innerHTML = renderCavendishDiagram(profile);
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
  for (const id of controls) $(id).addEventListener('input', update);
  $('cav-reset').addEventListener('click', () => {
    const defaults = {
      'cav-source-mass':'10','cav-test-mass':'0.01','cav-distance':'0.2',
      'cav-arm':'0.15','cav-inertia':'0.0002','cav-period':'600',
      'cav-deflection':'2.28234'
    };
    for (const [id, value] of Object.entries(defaults)) $(id).value = value;
    update();
  });
  update();
  return { update };
}
