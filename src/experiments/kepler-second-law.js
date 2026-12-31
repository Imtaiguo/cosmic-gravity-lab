/**
 * Kepler's second-law measurement helpers.
 * Positions are relative to the central focus and use AU / Julian years.
 */

function keplerPair(bodies) {
  const central = bodies?.find(body => body.id === 'central-star');
  const satellite = bodies?.find(body => body.id === 'test-planet');
  if (!central || !satellite) {
    throw new TypeError('A Kepler experiment requires a central-star and test-planet');
  }
  return { central, satellite };
}

/** Instantaneous swept-area rate, equal to |r × v| / 2 for a two-body orbit. */
export function calculateInstantaneousArealVelocity(bodies) {
  const { central, satellite } = keplerPair(bodies);
  const rx = satellite.x - central.x;
  const ry = satellite.y - central.y;
  const vx = satellite.vx - central.vx;
  const vy = satellite.vy - central.vy;
  if (![rx, ry, vx, vy].every(Number.isFinite)) {
    throw new TypeError('Kepler positions and velocities must be finite');
  }
  return Math.abs(rx * vy - ry * vx) / 2;
}

/** Polygonal area swept about the focus by an ordered path of relative positions. */
export function calculateSweptArea(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let twiceSignedArea = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) {
      throw new TypeError('Swept-area path coordinates must be finite');
    }
    twiceSignedArea += a.x * b.y - a.y * b.x;
  }
  return Math.abs(twiceSignedArea) / 2;
}

function interpolateAt(points, time) {
  const first = points[0];
  const last = points[points.length - 1];
  const tolerance = 1e-10 * Math.max(1, Math.abs(time));
  if (time < first.time - tolerance || time > last.time + tolerance) return null;
  if (time <= first.time) return { ...first, time };
  if (time >= last.time) return { ...last, time };

  let low = 0;
  let high = points.length - 1;
  while (low + 1 < high) {
    const middle = (low + high) >> 1;
    if (points[middle].time < time) low = middle;
    else high = middle;
  }
  const a = points[low];
  const b = points[high];
  if (Math.abs(time - a.time) <= tolerance) return { ...a, time };
  if (Math.abs(b.time - time) <= tolerance) return { ...b, time };
  const fraction = (time - a.time) / (b.time - a.time);
  return {
    time,
    x: a.x + (b.x - a.x) * fraction,
    y: a.y + (b.y - a.y) * fraction
  };
}

/**
 * Build completed, equal-duration sectors from a sampled orbital history.
 * At most maxSectors recent sectors are returned; the newest partial sector is omitted.
 */
export function buildEqualTimeSectors(points, {
  startTime = points?.[0]?.time ?? 0,
  endTime = points?.[points.length - 1]?.time ?? 0,
  sectorDuration,
  maxSectors = 8
} = {}) {
  if (!Array.isArray(points) || points.length < 2) return [];
  if (![startTime, endTime, sectorDuration].every(Number.isFinite)
    || sectorDuration <= 0 || endTime < startTime
    || !Number.isInteger(maxSectors) || maxSectors < 1) {
    throw new RangeError('Equal-time sector settings must be finite, positive and ordered');
  }
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    if (![point.time, point.x, point.y].every(Number.isFinite)
      || (i > 0 && point.time < points[i - 1].time)) {
      throw new TypeError('Orbital history must contain finite, time-ordered points');
    }
  }

  const completedCount = Math.floor((endTime - startTime) / sectorDuration + 1e-10);
  const firstIndex = Math.max(0, completedCount - maxSectors);
  const sectors = [];
  for (let index = firstIndex; index < completedCount; index += 1) {
    const sectorStart = startTime + index * sectorDuration;
    const sectorEnd = sectorStart + sectorDuration;
    const firstPoint = interpolateAt(points, sectorStart);
    const lastPoint = interpolateAt(points, sectorEnd);
    if (!firstPoint || !lastPoint) continue;

    const tolerance = 1e-10 * Math.max(1, Math.abs(sectorEnd));
    const path = [
      firstPoint,
      ...points.filter(point => point.time > sectorStart + tolerance && point.time < sectorEnd - tolerance),
      lastPoint
    ];
    const area = calculateSweptArea(path);
    sectors.push({
      index: index + 1,
      startTime: sectorStart,
      endTime: sectorEnd,
      duration: sectorDuration,
      area,
      arealVelocity: area / sectorDuration,
      points: path
    });
  }
  return sectors;
}
