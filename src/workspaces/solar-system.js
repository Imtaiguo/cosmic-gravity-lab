/** Bind controls owned by the Solar System workspace. */
export function initSolarSystemWorkspace({ $, loadOrbitalScene }) {
  $('ephemeris-date').value = new Date().toISOString().slice(0, 10);
  $('load-ephemeris').textContent = '加载太阳系';
  $('load-ephemeris').onclick = () => loadOrbitalScene();
  $('ephemeris-date').onchange = () => loadOrbitalScene();
}
