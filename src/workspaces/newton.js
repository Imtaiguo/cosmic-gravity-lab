/** Bind the unified orbital-speed and escape experiment controls. */
import { initOrbitalSpeedInvestigation } from './orbital-speed-investigation.js';

export function initNewtonWorkspace({ $, loadCircularOrbitVelocity, toast }) {
  const investigation = initOrbitalSpeedInvestigation({ $ });
  $('circular-central-mass').oninput = event => {
    $('circular-central-mass-value').textContent = Number(event.target.value).toFixed(2) + ' M☉';
  };
  $('circular-radius').oninput = event => {
    $('circular-radius-value').textContent = Number(event.target.value).toFixed(2) + ' AU';
  };
  $('circular-speed-ratio').oninput = event => {
    $('circular-speed-ratio-value').textContent = Number(event.target.value * 100).toFixed(1) + '%';
  };
  $('circular-apply').onclick = () => {
    try {
      loadCircularOrbitVelocity();
      investigation.record({ centralMass: Number($('circular-central-mass').value), radiusAu: Number($('circular-radius').value), speedRatio: Number($('circular-speed-ratio').value) });
      toast('已应用轨道速度与逃逸实验条件');
    } catch (error) {
      toast('实验参数无效：' + (error?.message || '请检查输入'));
    }
  };
}
