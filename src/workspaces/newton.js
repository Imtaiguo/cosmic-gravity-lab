/** Bind controls owned by the Newton gravity workspace. */
export function initNewtonWorkspace({ $, loadEscapeVelocity, loadCircularOrbitVelocity, toast }) {
  $('escape-central-mass').oninput = event => {
    $('escape-central-mass-value').textContent = Number(event.target.value).toFixed(2) + ' M☉';
  };
  $('escape-radius').oninput = event => {
    $('escape-radius-value').textContent = Number(event.target.value).toFixed(2) + ' AU';
  };
  $('escape-speed-ratio').oninput = event => {
    $('escape-speed-ratio-value').textContent = Number(event.target.value * 100).toFixed(1) + '%';
  };
  $('circular-central-mass').oninput = event => { $('circular-central-mass-value').textContent = Number(event.target.value).toFixed(2) + ' M☉'; };
  $('circular-radius').oninput = event => { $('circular-radius-value').textContent = Number(event.target.value).toFixed(2) + ' AU'; };
  $('circular-speed-ratio').oninput = event => { $('circular-speed-ratio-value').textContent = Number(event.target.value * 100).toFixed(1) + '%'; };
  $('circular-apply').onclick = () => { try { loadCircularOrbitVelocity(); toast('已应用圆轨道速度实验条件'); } catch (error) { toast('实验参数无效：' + (error?.message || '请检查输入')); } };
  $('escape-apply').onclick = () => {
    try {
      loadEscapeVelocity();
      toast('已应用逃逸速度实验条件');
    } catch (error) {
      toast('实验参数无效：' + (error?.message || '请检查输入'));
    }
  };
}
