/** Bind the unified orbital-speed and escape experiment controls. */
export function initNewtonWorkspace({ $, loadCircularOrbitVelocity, toast }) {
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
      toast('已应用轨道速度与逃逸实验条件');
    } catch (error) {
      toast('实验参数无效：' + (error?.message || '请检查输入'));
    }
  };
}
