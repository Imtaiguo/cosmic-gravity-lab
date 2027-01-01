/** Bind controls owned by the Kepler workspace. */
export function initKeplerWorkspace({
  $,
  refreshKeplerPreview,
  applyKeplerControls,
  applyKeplerSecondLawControls,
  defaultSemiMajorAxisAu = 1
}) {
  $('kepler2-radius').oninput = e => $('kepler2-radius-value').textContent = Number(e.target.value).toFixed(2) + ' AU';
  $('kepler2-speed').oninput = e => $('kepler2-speed-value').textContent = Number(e.target.value).toFixed(3) + '×';
  $('kepler2-apply').onclick = applyKeplerSecondLawControls;

  const eccentricityInput = $('kepler-eccentricity-input');
  if (!eccentricityInput) return;

  eccentricityInput.oninput = e => {
    const parabolic = Math.abs(Number(e.target.value) - 1) < 1e-8;
    $('kepler-periapsis-field').hidden = !parabolic;
    $('kepler-semi-major-input').disabled = parabolic;
    $('kepler-semi-major-input').placeholder = parabolic ? '∞（抛物线轨道）' : 'AU';
    if (!parabolic && !$('kepler-semi-major-input').value) {
      $('kepler-semi-major-input').value = defaultSemiMajorAxisAu || 1;
    }
    refreshKeplerPreview();
  };

  ['kepler-semi-major-input', 'kepler-orientation-input', 'kepler-periapsis-input']
    .forEach(id => $(id).oninput = refreshKeplerPreview);

  $('kepler-preset').onchange = e => {
    const preset = {
      circular: [1, 0, 1],
      elliptical: [1, .36, 1],
      parabolic: [1, 1, 1],
      hyperbolic: [-1, 1.25, 1]
    }[e.target.value];
    if (!preset) return;
    $('kepler-semi-major-input').value = preset[0];
    $('kepler-eccentricity-input').value = preset[1];
    $('kepler-periapsis-input').value = preset[2];
    $('kepler-orientation-input').value = 0;
    const parabolic = preset[1] === 1;
    $('kepler-periapsis-field').hidden = !parabolic;
    $('kepler-semi-major-input').disabled = parabolic;
    refreshKeplerPreview();
  };

  $('kepler-apply').onclick = applyKeplerControls;
}
