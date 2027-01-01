const canvas = document.querySelector("#epicycle-canvas");
const radiusInput = document.querySelector("#epicycle-radius");
const speedInput = document.querySelector("#epicycle-speed");
const radiusValue = document.querySelector("#radius-value");
const speedValue = document.querySelector("#speed-value");
const toggleButton = document.querySelector("#model-toggle");
const resetButton = document.querySelector("#model-reset");
const modelState = document.querySelector("#model-state");
const context = canvas?.getContext("2d");

if (canvas && context) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = 0;
  let running = false;
  let lastFrame = 0;
  let trail = [];
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(280, rect.width);
    height = width / 1.55;
    trail = [];
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.height = height + "px";
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }

  function pointAt(t) {
    const scale = Math.min(width, height) * 0.34;
    const deferentRadius = scale * 0.83;
    const epicycleRadius = scale * Number(radiusInput.value) / 100;
    const deferentAngle = t * 0.34;
    const epicycleAngle = -t * Number(speedInput.value);
    const center = { x: width * 0.5, y: height * 0.51 };
    const epicycleCenter = {
      x: center.x + Math.cos(deferentAngle) * deferentRadius,
      y: center.y + Math.sin(deferentAngle) * deferentRadius
    };
    return {
      center,
      epicycleCenter,
      planet: {
        x: epicycleCenter.x + Math.cos(epicycleAngle) * epicycleRadius,
        y: epicycleCenter.y + Math.sin(epicycleAngle) * epicycleRadius
      },
      deferentRadius,
      epicycleRadius
    };
  }

  function drawOrbit(cx, cy, rx, ry, color, dash = []) {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.setLineDash(dash);
    context.stroke();
    context.setLineDash([]);
  }

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    const now = pointAt(angle);
    const { center, epicycleCenter, planet, deferentRadius, epicycleRadius } = now;
    drawOrbit(center.x, center.y, deferentRadius, deferentRadius, "rgba(213,184,128,.55)");
    drawOrbit(epicycleCenter.x, epicycleCenter.y, epicycleRadius, epicycleRadius, "rgba(117,185,211,.68)");
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.lineTo(epicycleCenter.x, epicycleCenter.y);
    context.strokeStyle = "rgba(213,184,128,.5)";
    context.stroke();
    context.beginPath();
    context.moveTo(epicycleCenter.x, epicycleCenter.y);
    context.lineTo(planet.x, planet.y);
    context.strokeStyle = "rgba(117,185,211,.6)";
    context.stroke();

    const path = trail.slice(-260);
    if (path.length > 1) {
      context.beginPath();
      path.forEach((p, index) => index ? context.lineTo(p.x, p.y) : context.moveTo(p.x, p.y));
      context.strokeStyle = "rgba(236,194,119,.82)";
      context.lineWidth = 1.6;
      context.stroke();
    }

    context.beginPath();
    context.arc(center.x, center.y, 7, 0, Math.PI * 2);
    context.fillStyle = "#83b9ca";
    context.fill();
    context.beginPath();
    context.arc(epicycleCenter.x, epicycleCenter.y, 3.5, 0, Math.PI * 2);
    context.fillStyle = "#83b9ca";
    context.fill();
    context.beginPath();
    context.arc(planet.x, planet.y, 5.5, 0, Math.PI * 2);
    context.fillStyle = "#edc77e";
    context.shadowColor = "rgba(237,199,126,.6)";
    context.shadowBlur = 12;
    context.fill();
    context.shadowBlur = 0;

    context.font = "11px sans-serif";
    context.fillStyle = "rgba(190,204,220,.82)";
    context.fillText("地球", center.x - 12, center.y + 23);
    context.fillText("本轮圆心", epicycleCenter.x + 9, epicycleCenter.y - 8);
    context.fillText("行星", planet.x + 9, planet.y - 8);
  }

  function frame(timestamp) {
    if (!running) return;
    if (lastFrame) {
      const elapsed = Math.min((timestamp - lastFrame) / 1000, 0.05);
      angle += elapsed * 0.75;
      const p = pointAt(angle).planet;
      trail.push(p);
      if (trail.length > 520) trail.shift();
      draw();
    }
    lastFrame = timestamp;
    requestAnimationFrame(frame);
  }

  function syncControls() {
    radiusValue.value = Number(radiusInput.value) + "%";
    speedValue.value = Number(speedInput.value).toFixed(1);
    trail = [];
    draw();
  }

  function setRunning(value) {
    const shouldStart = value && !running;
    running = value;
    lastFrame = 0;
    toggleButton.textContent = running ? "暂停运动" : "继续运动";
    modelState.textContent = running ? "运行中" : "已暂停";
    modelState.classList.toggle("paused", !running);
    if (shouldStart) requestAnimationFrame(frame);
  }

  radiusInput.addEventListener("input", syncControls);
  speedInput.addEventListener("input", syncControls);
  toggleButton.addEventListener("click", () => setRunning(!running));
  resetButton.addEventListener("click", () => {
    angle = 0;
    trail = [];
    radiusInput.value = "28";
    speedInput.value = "1.2";
    syncControls();
    setRunning(!reducedMotion);
  });
  window.addEventListener("resize", resize);
  syncControls();
  resize();
  setRunning(!reducedMotion);
}
