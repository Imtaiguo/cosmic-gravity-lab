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

/** Compare two recorded trials while holding the other variables constant. */
export function compareInverseSquareTrials(first, second, tolerance = 0.025) {
  const values = [first?.massA, first?.massB, first?.distanceAu, first?.force,
    second?.massA, second?.massB, second?.distanceAu, second?.force];
  if (!values.every(Number.isFinite) || values.some(value => value <= 0)) {
    throw new RangeError('Trials must contain positive finite measurements.');
  }
  const sameMasses = Math.abs(first.massA - second.massA) <= tolerance * Math.max(first.massA, second.massA)
    && Math.abs(first.massB - second.massB) <= tolerance * Math.max(first.massB, second.massB);
  const sameDistance = Math.abs(first.distanceAu - second.distanceAu) <= tolerance * Math.max(first.distanceAu, second.distanceAu);
  if (sameMasses && !sameDistance) {
    const distanceRatio = second.distanceAu / first.distanceAu;
    return {
      type: 'distance',
      inputRatio: distanceRatio,
      observedForceRatio: second.force / first.force,
      predictedForceRatio: 1 / (distanceRatio * distanceRatio),
      matches: Math.abs(second.force / first.force - 1 / (distanceRatio * distanceRatio)) <= tolerance * Math.max(1, 1 / (distanceRatio * distanceRatio))
    };
  }
  if (sameDistance && !sameMasses) {
    const massProductRatio = (second.massA * second.massB) / (first.massA * first.massB);
    return {
      type: 'mass',
      inputRatio: massProductRatio,
      observedForceRatio: second.force / first.force,
      predictedForceRatio: massProductRatio,
      matches: Math.abs(second.force / first.force - massProductRatio) <= tolerance * Math.max(1, massProductRatio)
    };
  }
  return { type: 'uncontrolled', matches: false };
}

export function initInverseSquareLawWorkspace({ $ }) {
  const massA = $('inverse-mass-a'), massB = $('inverse-mass-b'), distance = $('inverse-distance');
  // This workspace is optional on simulator pages. A stale cached entrypoint
  // must not abort Newton simulator startup when its controls are absent.
  if (!massA || !massB || !distance) return;
  const records = [];
  const fmt = (value, digits = 3) => Number(value).toFixed(digits);
  const recordStatus = $('inverse-record-status');
  const recordTable = $('inverse-record-table');
  const analysis = $('inverse-investigation-analysis');

  function renderRecords() {
    recordTable.innerHTML = records.length
      ? records.map((item, index) => '<tr><td>' + (index + 1) + '</td><td>' + fmt(item.massA, 2) + ' / ' + fmt(item.massB, 2) + '</td><td>' + fmt(item.distanceAu, 2) + '</td><td>' + fmt(item.force, 5) + '</td></tr>').join('')
      : '<tr><td colspan="4" class="inverse-empty">还没有实验记录。调整参数后，点击“记录本次测量”。</td></tr>';
    const comparisons = [];
    for (let i = 0; i < records.length; i++) {
      for (let j = i + 1; j < records.length; j++) {
        const result = compareInverseSquareTrials(records[i], records[j]);
        if (result.type !== 'uncontrolled') comparisons.push({ first: i + 1, second: j + 1, ...result });
      }
    }
    const distanceCheck = comparisons.find(item => item.type === 'distance');
    const massCheck = comparisons.find(item => item.type === 'mass');
    const lines = [];
    if (distanceCheck) lines.push('距离对照（记录 ' + distanceCheck.first + ' → ' + distanceCheck.second + '）：距离变化 ' + fmt(distanceCheck.inputRatio, 3) + ' 倍，引力实测变化 ' + fmt(distanceCheck.observedForceRatio, 4) + ' 倍，平方反比预测 ' + fmt(distanceCheck.predictedForceRatio, 4) + ' 倍。' + (distanceCheck.matches ? ' 与模型吻合。' : ' 请检查变量是否真正保持不变。'));
    if (massCheck) lines.push('质量对照（记录 ' + massCheck.first + ' → ' + massCheck.second + '）：质量乘积变化 ' + fmt(massCheck.inputRatio, 3) + ' 倍，引力实测变化 ' + fmt(massCheck.observedForceRatio, 4) + ' 倍，正比预测 ' + fmt(massCheck.predictedForceRatio, 4) + ' 倍。' + (massCheck.matches ? ' 与模型吻合。' : ' 请检查变量是否真正保持不变。'));
    analysis.textContent = lines.length ? lines.join(' ') : '至少记录两组数据，并且每次只改变距离或质量，系统才能识别可比较的实验。';
    $('inverse-distance-task').dataset.complete = distanceCheck?.matches ? 'true' : 'false';
    $('inverse-mass-task').dataset.complete = massCheck?.matches ? 'true' : 'false';
    $('inverse-distance-task-state').textContent = distanceCheck?.matches ? '已完成' : '待验证';
    $('inverse-mass-task-state').textContent = massCheck?.matches ? '已完成' : '待验证';
  }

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
    const currentY = top + (1 - force / maxForce) * (height - top - bottom);
    $('inverse-square-chart').innerHTML = '<svg viewBox="0 0 320 150" role="presentation" aria-hidden="true"><path d="M38 8V125H312" fill="none" stroke="#60758e" stroke-width="1"/><path d="M38 125H312" stroke="#60758e" stroke-dasharray="2 4"/><polyline points="' + points + '" fill="none" stroke="#66c5df" stroke-width="2.5"/><line x1="' + currentX.toFixed(1) + '" y1="8" x2="' + currentX.toFixed(1) + '" y2="125" stroke="#f3c879" stroke-dasharray="3 3"/><circle cx="' + currentX.toFixed(1) + '" cy="' + currentY.toFixed(1) + '" r="4" fill="#f3c879"/><text x="38" y="141" fill="#9db0c5" font-size="9">0.5 AU</text><text x="312" y="141" text-anchor="end" fill="#9db0c5" font-size="9">5 AU</text><text x="42" y="17" fill="#9db0c5" font-size="9">F / F(0.5 AU)</text></svg>';
  }

  function recordTrial() {
    if (records.length >= 12) records.shift();
    records.push({
      massA: Number(massA.value),
      massB: Number(massB.value),
      distanceAu: Number(distance.value),
      force: calculateInverseSquareForce({ massA: Number(massA.value), massB: Number(massB.value), distanceAu: Number(distance.value) })
    });
    recordStatus.textContent = '已记录第 ' + records.length + ' 组数据。继续改变一个变量进行对照。';
    renderRecords();
  }

  for (const input of [massA, massB, distance]) input.addEventListener('input', render);
  $('inverse-record-button').addEventListener('click', recordTrial);
  $('inverse-clear-records').addEventListener('click', () => {
    records.length = 0;
    recordStatus.textContent = '记录已清空，可以重新开始实验。';
    renderRecords();
  });
  render();
  renderRecords();
}
