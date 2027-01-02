import { zoom2DScale } from './zoom.js';
import { adjustFlightSpeedMultiplier, applyFreeFlightLook, stepFreeFlight } from './free-flight.js';

/** Bind canvas pointer, pointer-lock, keyboard, and camera navigation. */
export function bindCanvasInteractions({
  canvas, wrap, webglStage, $, getViewMode, getCamera, setCamera,
  getCamera3d, getOrbit, setOrbit, getFreeFlight = () => null, getBodies = () => [],
  getBodySizeScale, setBodySizeScale, getSolarRenderer, cameraTarget, cameraBasis, selectAt,
  unlockTargetFollow, setTargetFollowDistance, isSolarSystem2D = () => false, zoomSolar2D = () => {},
  onSolarHover = () => {}, onSolarHoverLeave = () => {}, onFreeFlightHint = () => {},
  onFreeFlightSpeed = () => {}, draw, toggleRun, toast
}) {
  const movementKeys = new Set();
  let drag = null;
  const movementCodes = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC', 'KeyZ',
    'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight'
  ]);
  const wrapElement = wrap;
  const lockedCanvas = () => webglStage.querySelector('canvas');
  const isFreeFlightLocked = () => Boolean(getFreeFlight()?.active &&
    lockedCanvas() && document.pointerLockElement === lockedCanvas());

  function clearMovement() {
    movementKeys.clear();
    const flight = getFreeFlight();
    if (flight?.velocity) flight.velocity = { x: 0, y: 0, z: 0 };
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = Boolean(lockedCanvas() && document.pointerLockElement === lockedCanvas());
    movementKeys.clear();
    drag = null;
    const flight = getFreeFlight();
    if (flight?.active) {
      wrapElement.classList.toggle('pointer-locked', locked);
      onFreeFlightHint(locked ? 'WASD 飞行 · 空格上升 · Z 下降 · Shift 加速 · 滚轮调速 · Esc 释放' : '点击画布继续控制视角');
      if (!locked) clearMovement();
    }
    if (locked) toast('鼠标已接管视角 · 按 Esc 释放鼠标');
  });
  document.addEventListener('pointerlockerror', () => {
    onFreeFlightHint('鼠标锁定失败 · 点击画布重试');
    toast('鼠标锁定失败：请允许页面使用鼠标锁定');
  });

  wrapElement.addEventListener('pointerdown', event => {
    const rect = canvas.getBoundingClientRect();
    const ratio = devicePixelRatio || 1;
    const x = (event.clientX - rect.left) * ratio;
    const y = (event.clientY - rect.top) * ratio;
    const camera3d = getCamera3d();
    const orbit = getOrbit();
    if (getViewMode() === '3d') {
      const flight = getFreeFlight();
      if (flight?.active) {
        if (event.button === 0) {
          // Keep a look-only fallback ready; a successful Pointer Lock clears it.
          drag = { mode: 'free-look', pointerId: event.pointerId };
          if (!isFreeFlightLocked()) {
            try {
              const request = lockedCanvas()?.requestPointerLock?.();
              if (request && typeof request.catch === 'function') request.catch(() => {
                if (drag?.mode === 'free-look') wrapElement.setPointerCapture?.(event.pointerId);
                onFreeFlightHint('鼠标锁定失败 · 可按住左键移动鼠标原地转头');
              });
              else if (!isFreeFlightLocked()) wrapElement.setPointerCapture?.(event.pointerId);
            } catch {
              wrapElement.setPointerCapture?.(event.pointerId);
              onFreeFlightHint('鼠标锁定失败 · 可按住左键移动鼠标原地转头');
            }
          }
        }
        return;
      }
      if (event.button === 0) {
        selectAt(x, y);
        drag = { mode: 'rotate', x: event.clientX, y: event.clientY, yaw: orbit.yaw, pitch: orbit.pitch };
      } else if (event.button === 2 || event.shiftKey || event.button === 1) {
        drag = { mode: 'camera-pan', x: event.clientX, y: event.clientY, target: { ...cameraTarget() }, distance: camera3d.distance };
      }
      return;
    }
    wrapElement.setPointerCapture(event.pointerId);
    const hit = selectAt(x, y);
    const camera = getCamera();
    drag = hit ? { mode: 'body', x: event.clientX, y: event.clientY } :
      { mode: 'pan', x: event.clientX, y: event.clientY, cx: camera.x, cy: camera.y };
  });

  canvas.addEventListener('contextmenu', event => event.preventDefault());
  wrapElement.addEventListener('contextmenu', event => event.preventDefault());

  window.addEventListener('keydown', event => {
    if (event.code === 'KeyP' && getViewMode() === '3d') { event.preventDefault(); toggleRun(); return; }
    if (getViewMode() !== '3d' || !movementCodes.has(event.code)) return;
    if (event.target?.closest?.('input,textarea,select,[contenteditable="true"]')) return;
    if (getFreeFlight()?.active && !isFreeFlightLocked()) return;
    if (!getFreeFlight()?.active && event.code === 'KeyZ') return;
    movementKeys.add(event.code);
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC', 'KeyZ'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', event => movementKeys.delete(event.code));
  window.addEventListener('blur', clearMovement);

  document.addEventListener('mousemove', event => {
    if (!isFreeFlightLocked()) return;
    const flight = getFreeFlight();
    applyFreeFlightLook(flight, event.movementX, event.movementY);
    draw();
  });

  wrapElement.addEventListener('pointermove', event => {
    if (getFreeFlight()?.active) {
      if (drag?.mode === 'free-look' && !isFreeFlightLocked() && (event.buttons & 1)) {
        applyFreeFlightLook(getFreeFlight(), event.movementX, event.movementY);
        draw();
      }
      return;
    }
    onSolarHover(event);
    const orbit = getOrbit();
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
    const flight = getFreeFlight();
    if (getViewMode() === '3d' && flight?.active) {
      const multiplier = adjustFlightSpeedMultiplier(flight, event.deltaY);
      onFreeFlightSpeed(multiplier);
      return;
    }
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
    if (getViewMode() !== '3d' || !getSolarRenderer()) return;
    const flight = getFreeFlight();
    if (flight?.active) {
      const moving = stepFreeFlight(flight, getBodies(), movementKeys, elapsed);
      // FPS camera position is owned exclusively by flight.position; never
      // mirror it into the orbit camera target while free flight is active.
      if (moving) draw();
      return;
    }
    if (!movementKeys.size) return;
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

  function clear() { drag = null; clearMovement(); }
  return { updateCameraMovement, clear };
}
