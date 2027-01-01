/** Bind controls owned by the Kepler third-law experiment. */
export function initKeplerThirdLawWorkspace({ $, applyControls }) {
  const axis = $('kepler3-axis');
  const eccentricity = $('kepler3-eccentricity');
  const mass = $('kepler3-central-mass');
  axis.oninput = () => $('kepler3-axis-value').textContent = Number(axis.value).toFixed(2) + ' AU';
  eccentricity.oninput = () => $('kepler3-eccentricity-value').textContent = Number(eccentricity.value).toFixed(2);
  $('kepler3-apply').onclick = applyControls;
}
