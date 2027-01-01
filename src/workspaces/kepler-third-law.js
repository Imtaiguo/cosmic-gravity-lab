/** Bind controls owned by the Kepler third-law experiment. */
export function initKeplerThirdLawWorkspace({ $, applyControls }) {
  const axis = $('kepler3-axis');
  const eccentricity = $('kepler3-eccentricity');
  const mass = $('kepler3-central-mass');
  const massInput = $('kepler3-central-mass-input');
  const massValue = $('kepler3-central-mass-value');
  const formatMass = value => Number(Number(value).toPrecision(4)).toString() + ' M☉';

  axis.oninput = () => $('kepler3-axis-value').textContent = Number(axis.value).toFixed(2) + ' AU';
  eccentricity.oninput = () => $('kepler3-eccentricity-value').textContent = Number(eccentricity.value).toFixed(2);
  mass.oninput = () => {
    massInput.value = mass.value;
    massValue.textContent = formatMass(mass.value);
  };
  massInput.oninput = () => {
    const value = Number(massInput.value);
    if (Number.isFinite(value) && value >= 0.1 && value <= 100) {
      mass.value = String(value);
      massValue.textContent = formatMass(value);
    }
  };
  $('kepler3-apply').onclick = () => applyControls({ centralMass: Number(massInput.value) });
}
