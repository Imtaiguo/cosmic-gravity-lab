const G_AU3_PER_MSUN_YEAR2 = 4 * Math.PI * Math.PI;

/** Newtonian gravitational force in solar-mass/AU/year units. */
export function calculateInverseSquareForce({ massA, massB, distanceAu, G = G_AU3_PER_MSUN_YEAR2 }) {
  if (![massA, massB, distanceAu, G].every(Number.isFinite) || massA <= 0 || massB <= 0 || distanceAu <= 0 || G <= 0) {
    throw new RangeError('Masses, distance and G must be positive finite numbers.');
  }
  return G * massA * massB / (distanceAu * distanceAu);
}

export function buildInverseSquareCurve({ massA = 1, massB = 1, G = G_AU3_PER_MSUN_YEAR2, minDistance = 0.5, maxDistance = 5, samples = 80 } = {}) {
  if (!Number.isInteger(samples) || samples < 2 || !(maxDistance > minDistance) || minDistance <= 0) {
    throw new RangeError('Curve range and sample count are invalid.');
  }
  return Array.from({ length: samples + 1 }, (_, index) => {
    const distanceAu = minDistance + (maxDistance - minDistance) * index / samples;
    return { distanceAu, force: calculateInverseSquareForce({ massA, massB, distanceAu, G }) };
  });
}

export function initInverseSquareLawWorkspace({ $ }) {
  const massA = $('inverse-mass-a'), massB = $('inverse-mass-b'), distance = $('inverse-distance');
  const fmt = (value, digits = 3) => Number(value).toFixed(digits);
  function render() {
    const a = Number(massA.value), b = Number(massB.value), r = Number(distance.value);
    const force = calculateInverseSquareForce({ massA: a, massB: b, distanceAu: r });
    const reference = calculateInverseSquareForce({ massA: a, massB: b, distanceAu: 1 });
    $('inverse-mass-a-value').textContent = fmt(a, 2) + ' M☉';
    $('inverse-mass-b-value').textContent = fmt(b, 2) + ' M☉';
    $('inverse-distance-value').textContent = fmt(r, 2) + ' AU';
    $('inverse-force').textContent = fmt(force, 5);
    $('inverse-relative-force').textContent = fmt(force / reference * 100, 2) + '%';
    $('inverse-distance-factor').textContent = fmt(r, 2) + ' ×';
    const ratio = 1 / (r * r);
    $('inverse-square-insight').textContent = r === 1
      ? '当前距离为 1 AU，作为本次实验的参考引力。'
      : '距离是参考距离的 ' + fmt(r, 2) + ' 倍，引力变为 ' + fmt(ratio * 100, 2) + '%（按 1/r² 变化）。';
    const curve = buildInverseSquareCurve({ massA: a, massB: b });
    const maxForce = curve[0].force;
    const width = 320, height = 150, left = 38, right = 8, top = 8, bottom = 25;
    const points = curve.map((point, index) => {
      const x = left + index / (curve.length - 1) * (width - left - right);
      const y = top + (1 - point.force / maxForce) * (height - top - bottom);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    const currentX = left + (r - 0.5) / 4.5 * (width - left - right);
    const currentY = top + (1 - (force / maxForce)) * (height - top - bottom);
    $('inverse-square-chart').innerHTML = '<svg viewBox="0 0 320 150" role="presentation" aria-hidden="true"><path d="M38 8V125H312" fill="none" stroke="#60758e" stroke-width="1"/><path d="M38 125H312" stroke="#60758e" stroke-dasharray="2 4"/><polyline points="' + points + '" fill="none" stroke="#66c5df" stroke-width="2.5"/><line x1="' + currentX.toFixed(1) + '" y1="8" x2="' + currentX.toFixed(1) + '" y2="125" stroke="#f3c879" stroke-dasharray="3 3"/><circle cx="' + currentX.toFixed(1) + '" cy="' + currentY.toFixed(1) + '" r="4" fill="#f3c879"/><text x="38" y="141" fill="#9db0c5" font-size="9">0.5 AU</text><text x="312" y="141" text-anchor="end" fill="#9db0c5" font-size="9">5 AU</text><text x="42" y="17" fill="#9db0c5" font-size="9">F / F(0.5 AU)</text></svg>';
  }
  for (const input of [massA, massB, distance]) input.addEventListener('input', render);
  render();
}
