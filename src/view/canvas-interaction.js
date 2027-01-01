import { zoom2DScale } from './zoom.js';

/** Bind canvas pointer, wheel, pointer-lock, and keyboard navigation. */
export function bindCanvasInteractions({
  canvas, wrap, webglStage, $, getViewMode, getCamera, setCamera,
  getCamera3d, getOrbit, setOrbit, getBodySizeScale, setBodySizeScale,
  getSolarRenderer, cameraTarget, cameraBasis, selectAt,
  unlockTargetFollow, setTargetFollowDistance, isSolarSystem2D = () => false, zoomSolar2D = () => {}, onSolarHover = () => {}, onSolarHoverLeave = () => {}, draw, toggleRun, toast
}) {
  const movementKeys = new Set();
  let drag = null;
  const movementCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight']);
  const wrapElement = wrap;

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === webglStage.querySelector('canvas');
    movementKeys.clear();
    drag = null;
    if (locked) toast('鼠标已接管视角 · WASD 漫游 · Esc 释放鼠标');
  });
  document.addEventListener('pointerlockerror', () => toast('鼠标锁定失败：请检查浏览器权限，或使用鼠标拖动转向'));

  wrapElement.addEventListener('pointerdown', event => {
    const rect = canvas.getBoundingClientRect();
    const ratio = devicePixelRatio || 1;
    const x = (event.clientX - rect.left) * ratio;
    const y = (event.clientY - rect.top) * ratio;
    const camera3d = getCamera3d();
    const orbit = getOrbit();
    if (getViewMode() === '3d') {
      if (event.button === 0) {
        selectAt(x, y);
        if (!document.pointerLockElement) {
          const request = webglStage.querySelector('canvas')?.requestPointerLock?.();
          if (request && typeof request.catch === 'function') request.catch(() => {});
        }
        drag = { mode: 'rotate', x: event.clientX, y: event.clientY, yaw: orbit.yaw, pitch: orbit.pitch };
      } else if (event.button === 2 || event.shiftKey || event.button === 1) {
        drag = { mode: 'camera-pan', x: event.clientX, y: event.clientY, target: { ...cameraTarget() }, distance: camera3d.distance };
      }
      return;
    }
    wrapElement.setPointerCapture(event.pointerId);
    const hit = selectAt(x, y);
    const camera = getCamera();
    drag = hit ? { mode: 'body', x: event.clientX, y: event.clientY } : { mode: 'pan', x: event.clientX, y: event.clientY, cx: camera.x, cy: camera.y };
  });

  canvas.addEventListener('contextmenu', event => event.preventDefault());
  wrapElement.addEventListener('contextmenu', event => event.preventDefault());

  window.addEventListener('keydown', event => {
    if (event.code === 'KeyP' && getViewMode() === '3d') { event.preventDefault(); toggleRun(); return; }
    if (getViewMode() !== '3d' || !movementCodes.has(event.code)) return;
    if (event.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
    movementKeys.add(event.code);
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', event => movementKeys.delete(event.code));
  window.addEventListener('blur', () => movementKeys.clear());

  wrapElement.addEventListener('pointermove', event => {
    onSolarHover(event);
    const orbit = getOrbit();
    if (getViewMode() === '3d' && document.pointerLockElement) {
      orbit.yaw -= event.movementX * .0025;
      orbit.pitch = Math.max(-1.52, Math.min(1.52, orbit.pitch - event.movementY * .0025));
      draw(); return;
    }
    if (!drag) return;
    if (drag.mode === 'rotate') {
      orbit.yaw = drag.yaw - (event.clientX - drag.x) * .008;
      orbit.pitch = Math.max(-1.52, Math.min(1.52, drag.pitch - (event.clientY - drag.y) * .008));
      draw(); return;
    }
    if (drag.mode === 'camera-pan') {
      unlockTargetFollow({ message: false });
      const camera3d = getCamera3d();
      camera3d.targetId = null;
      const basis = cameraBasis();
      const f = Math.min(canvas.width, canvas.height) * .92;
      const dx = (event.clientX - drag.x) * (devicePixelRatio || 1) * drag.distance / f;
      const dy = (event.clientY - drag.y) * (devicePixelRatio || 1) * drag.distance / f;
      camera3d.target = {
        x: drag.target.x - basis.right.x * dx + basis.up.x * dy,
        y: drag.target.y - basis.right.y * dx + basis.up.y * dy,
        z: drag.target.z - basis.right.z * dx + basis.up.z * dy
      };
      draw(); return;
    }
    if (drag.mode === 'pan') {
      const camera = getCamera();
      camera.x = drag.cx - (event.clientX - drag.x) / (camera.scale * (devicePixelRatio || 1));
      camera.y = drag.cy - (event.clientY - drag.y) / (camera.scale * (devicePixelRatio || 1));
      draw();
    }
  });

  wrapElement.addEventListener('pointerup', () => { drag = null; });
  wrapElement.addEventListener('pointercancel', () => { drag = null; });
  wrapElement.addEventListener('pointerleave', onSolarHoverLeave);
  wrapElement.addEventListener('wheel', event => {
    event.preventDefault();
    if (getViewMode() === '3d') {
      const camera3d = getCamera3d();
      camera3d.distance = Math.max(.08, Math.min(500, camera3d.distance * (event.deltaY < 0 ? .88 : 1.14)));
      setTargetFollowDistance(camera3d.distance);
    } else if (isSolarSystem2D()) {
      zoomSolar2D(event.deltaY);
    } else {
      setBodySizeScale(zoom2DScale(getBodySizeScale(), event.deltaY));
    }
    draw();
  }, { passive: false });

  function updateCameraMovement(elapsed) {
    if (getViewMode() !== '3d' || !getSolarRenderer() || !movementKeys.size) return;
    const basis = cameraBasis();
    let forward = 0, strafe = 0, vertical = 0;
    if (movementKeys.has('KeyW')) forward++;
    if (movementKeys.has('KeyS')) forward--;
    if (movementKeys.has('KeyD')) strafe++;
    if (movementKeys.has('KeyA')) strafe--;
    if (movementKeys.has('Space')) vertical++;
    if (movementKeys.has('KeyC')) vertical--;
    if (!forward && !strafe && !vertical) return;
    unlockTargetFollow({ message: false });
    const direction = {
      x: basis.forward.x * forward + basis.right.x * strafe,
      y: basis.forward.y * forward + basis.right.y * strafe,
      z: basis.forward.z * forward + basis.right.z * strafe + vertical
    };
    const length = Math.hypot(direction.x, direction.y, direction.z) || 1;
    const fast = movementKeys.has('ShiftLeft') || movementKeys.has('ShiftRight');
    const slow = movementKeys.has('AltLeft') || movementKeys.has('AltRight');
    const camera3d = getCamera3d();
    const speed = Math.max(.0005, camera3d.distance * .12) * (fast ? 3 : slow ? .25 : 1);
    const target = cameraTarget();
    camera3d.targetId = null;
    camera3d.target = {
      x: target.x + direction.x / length * speed * elapsed,
      y: target.y + direction.y / length * speed * elapsed,
      z: target.z + direction.z / length * speed * elapsed
    };
  }

  function clear() { drag = null; movementKeys.clear(); }
  return { updateCameraMovement, clear };
}
