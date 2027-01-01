/**
 * Two-body Kepler experiment helpers.
 * Units: AU, Julian years, solar masses; G = 4π².
 * The state is integrated by the same Newtonian Velocity-Verlet engine as the main lab.
 */
const TAU = 2 * Math.PI;
const DEFAULT_G = TAU * TAU;

export function buildKeplerInitialState({
  centralMass = 1,
  satelliteMass = 3e-6,
  radiusAu = 1,
  speedRatio = 1,
  flightPathAngleDeg = 0,
  G = DEFAULT_G
} = {}) {
  const values = [centralMass, satelliteMass, radiusAu, speedRatio, flightPathAngleDeg, G];
  if (!values.every(Number.isFinite) || centralMass <= 0 || satelliteMass <= 0 || radiusAu <= 0 || speedRatio <= 0 || G <= 0) {
    throw new RangeError('Kepler experiment parameters must be finite and masses, radius, speed ratio and G must be positive');
  }
  if (Math.abs(flightPathAngleDeg) >= 89) throw new RangeError('Flight-path angle must be between -89° and 89°');

  const totalMass = centralMass + satelliteMass;
  const mu = G * totalMass;
  const circularSpeed = Math.sqrt(mu / radiusAu);
  const speed = circularSpeed * speedRatio;
  const angle = flightPathAngleDeg * Math.PI / 180;
  const radialVelocity = speed * Math.sin(angle);
  const tangentialVelocity = speed * Math.cos(angle);
  const centralFraction = centralMass / totalMass;
  const satelliteFraction = satelliteMass / totalMass;

  return {
    G,
    softening: 0,
    collision: false,
    time: 0,
    bodies: [
      {
        id: 'central-star', name: '中心恒星', type: 'star', mass: centralMass,
        x: -satelliteFraction * radiusAu, y: 0, z: 0,
        vx: -satelliteFraction * radialVelocity, vy: -satelliteFraction * tangentialVelocity, vz: 0,
        radius: 5, color: '#ffd166'
      },
      {
        id: 'test-planet', name: '实验行星', type: 'planet', mass: satelliteMass,
        x: centralFraction * radiusAu, y: 0, z: 0,
        vx: centralFraction * radialVelocity, vy: centralFraction * tangentialVelocity, vz: 0,
        radius: 2.6, color: '#72c9f4'
      }
    ],
    units: 'AU / year / solar mass',
    circularSpeed,
    escapeSpeed: Math.SQRT2 * circularSpeed
  };
}


/** Build a barycentric state from editable conic elements, starting at periapsis.
 * Ellipses use positive a, hyperbolas negative a; parabolas use periapsisAu.
 */
export function buildKeplerStateFromElements({centralMass=1,satelliteMass=3e-6,semiMajorAxisAu=1,eccentricity=0,orientationDeg=0,periapsisAu=1,G=DEFAULT_G}={}) {
 if (![centralMass,satelliteMass,semiMajorAxisAu,eccentricity,orientationDeg,periapsisAu,G].every(Number.isFinite)||centralMass<=0||satelliteMass<=0||G<=0||eccentricity<0||eccentricity>3) throw new RangeError('Orbital elements must be finite and within their valid ranges');
 const parabolic=Math.abs(eccentricity-1)<1e-8;
 if(parabolic?periapsisAu<=0:(eccentricity<1?semiMajorAxisAu<=0:semiMajorAxisAu>=0)) throw new RangeError('Use positive a for ellipses, negative a for hyperbolas, and positive periapsis for parabolas');
 const q=parabolic?periapsisAu:Math.abs(semiMajorAxisAu)*Math.abs(1-eccentricity);
 if(!(q>0)||!Number.isFinite(q)) throw new RangeError('Periapsis distance must be positive');
 const totalMass=centralMass+satelliteMass,mu=G*totalMass,speed=Math.sqrt(mu*(1+eccentricity)/q),angle=orientationDeg*Math.PI/180;
 const rx=q*Math.cos(angle),ry=q*Math.sin(angle),vx=-speed*Math.sin(angle),vy=speed*Math.cos(angle);
 const cf=centralMass/totalMass,sf=satelliteMass/totalMass;
 return {G,softening:0,collision:false,time:0,units:'AU / year / solar mass',circularSpeed:Math.sqrt(mu/q),escapeSpeed:Math.sqrt(2*mu/q),bodies:[
  {id:'central-star',name:'中心恒星',type:'star',mass:centralMass,x:-sf*rx,y:-sf*ry,z:0,vx:-sf*vx,vy:-sf*vy,vz:0,radius:5,color:'#ffd166'},
  {id:'test-planet',name:'实验行星',type:'planet',mass:satelliteMass,x:cf*rx,y:cf*ry,z:0,vx:cf*vx,vy:cf*vy,vz:0,radius:2.6,color:'#72c9f4'}
 ]};
}

export function calculateKeplerElements(bodies, G = DEFAULT_G) {
  const central = bodies?.find(body => body.id === 'central-star');
  const satellite = bodies?.find(body => body.id === 'test-planet');
  if (!central || !satellite || !Number.isFinite(G) || G <= 0) {
    throw new TypeError('A Kepler experiment requires a central-star and test-planet with positive G');
  }
  const rx = satellite.x - central.x;
  const ry = satellite.y - central.y;
  const rz = (satellite.z || 0) - (central.z || 0);
  const vx = satellite.vx - central.vx;
  const vy = satellite.vy - central.vy;
  const vz = (satellite.vz || 0) - (central.vz || 0);
  const radius = Math.hypot(rx, ry, rz);
  if (!(radius > 0)) throw new RangeError('Relative orbital distance must be positive');

  const mu = G * (central.mass + satellite.mass);
  const speedSquared = vx * vx + vy * vy + vz * vz;
  const specificEnergy = speedSquared / 2 - mu / radius;
  const hx = ry * vz - rz * vy;
  const hy = rz * vx - rx * vz;
  const hz = rx * vy - ry * vx;
  const angularMomentum = Math.hypot(hx, hy, hz);
  const eVectorX = (vy * hz - vz * hy) / mu - rx / radius;
  const eVectorY = (vz * hx - vx * hz) / mu - ry / radius;
  const eVectorZ = (vx * hy - vy * hx) / mu - rz / radius;
  const eccentricity = Math.hypot(eVectorX, eVectorY, eVectorZ);
  const energyTolerance = 1e-10 * mu / radius;
  const parabolic = Math.abs(specificEnergy) <= energyTolerance;
  const type = parabolic ? 'parabolic' : specificEnergy < 0 ? (eccentricity < 1e-5 ? 'circular' : 'elliptical') : 'hyperbolic';
  const semiMajorAxis = parabolic ? null : -mu / (2 * specificEnergy);
  const periapsis = angularMomentum ** 2 / (mu * (1 + eccentricity));
  const apoapsis = type === 'circular' || type === 'elliptical'
    ? semiMajorAxis * (1 + eccentricity)
    : null;
  const periodYears = type === 'circular' || type === 'elliptical'
    ? TAU * Math.sqrt(semiMajorAxis ** 3 / mu)
    : null;

  return {
    type, eccentricity, semiMajorAxis, periapsis, apoapsis, periodYears,
    specificEnergy, angularMomentum, radius, speed: Math.sqrt(speedSquared), mu,
    circularSpeed: Math.sqrt(mu / radius), escapeSpeed: Math.sqrt(2 * mu / radius),
    eccentricityVector: { x: eVectorX, y: eVectorY, z: eVectorZ }
  };
}

export const KEPLER_ORBIT_LABELS = Object.freeze({
  circular: '圆形轨道',
  elliptical: '椭圆轨道',
  parabolic: '抛物线轨道',
  hyperbolic: '双曲线轨道'
});


/** Focus-centred conic reference derived from the current relative two-body state.
 * Returned points are relative to the central body in the simulation's inertial XY plane.
 * This guide is geometric only; the planet itself remains numerically integrated.
 */
export function calculateKeplerConicGuide(elements, { samples = 240, maxRadiusFactor = 2 } = {}) {
  if (!elements || !Number.isFinite(elements.eccentricity) || !Number.isFinite(elements.angularMomentum)
    || !Number.isFinite(elements.mu) || elements.mu <= 0 || elements.angularMomentum <= 0
    || !Number.isInteger(samples) || samples < 24 || !Number.isFinite(maxRadiusFactor) || maxRadiusFactor <= 1) {
    throw new RangeError('A valid Kepler orbit, at least 24 guide samples and a radius factor greater than 1 are required');
  }
  const e = elements.eccentricity, vector = elements.eccentricityVector;
  if (!vector || !Number.isFinite(vector.x) || !Number.isFinite(vector.y)) throw new TypeError('The eccentricity vector must have finite XY components');
  const p = elements.angularMomentum ** 2 / elements.mu;
  const periapsis = p / (1 + e);
  const periapsisAngle = e > 1e-10 ? Math.atan2(vector.y, vector.x) : 0;
  let startAnomaly = -Math.PI, endAnomaly = Math.PI;

  // Open conics extend to infinity. Sampling arbitrarily close to their
  // asymptotes makes the viewport fit dominated by almost-straight, distant
  // tails, shrinking the physically interesting periapsis region to a point.
  // Instead, show a symmetric, finite segment ending at a fixed multiple of q.
  if (elements.type === 'parabolic' || e > 1) {
    const targetRadius = periapsis * maxRadiusFactor;
    const targetDenominator = p / targetRadius;
    const cosine = Math.max(-1, Math.min(1, (targetDenominator - 1) / e));
    const anomalyLimit = Math.acos(cosine);
    startAnomaly = -anomalyLimit;
    endAnomaly = anomalyLimit;
  }

  const points = [];
  for (let index = 0; index <= samples; index += 1) {
    const anomaly = startAnomaly + (endAnomaly - startAnomaly) * index / samples;
    const denominator = 1 + e * Math.cos(anomaly);
    if (denominator <= 1e-10) continue;
    const radius = p / denominator, angle = periapsisAngle + anomaly;
    points.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
  }
  const secondFocus = e < 1 && Number.isFinite(elements.semiMajorAxis)
    ? { x: -2 * elements.semiMajorAxis * vector.x, y: -2 * elements.semiMajorAxis * vector.y } : null;
  return { type: elements.type, eccentricity: e, semiLatusRectum: p, points, secondFocus };
}


/** Fit the first-law conic and its foci into a canvas-sized viewport.
 * The returned camera centre is in the simulation's world coordinates.
 */
export function calculateKeplerViewTransform(elements, centralPosition, width, height, { fillRatio = 0.58, paddingRatio = 1.18 } = {}) {
  if (!centralPosition || ![centralPosition.x, centralPosition.y, width, height, fillRatio, paddingRatio].every(Number.isFinite)
    || width <= 0 || height <= 0 || fillRatio <= 0 || fillRatio > 1 || paddingRatio < 1) {
    throw new RangeError('Kepler view fitting requires a finite centre and positive viewport dimensions');
  }
  const guide = calculateKeplerConicGuide(elements);
  const points = [...guide.points, ...(guide.secondFocus ? [guide.secondFocus] : [])];
  if (!points.length) throw new RangeError('Kepler conic has no drawable points');
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, Number.EPSILON);
  const spanY = Math.max(maxY - minY, Number.EPSILON);
  const fitScale = Math.min(width * fillRatio / (spanX * paddingRatio), height * fillRatio / (spanY * paddingRatio));
  // Open conics are framed around periapsis: zoom in on the central focus and
  // starting planet instead of fitting the distant ends of the guide to screen.
  const scale = fitScale * (elements.eccentricity >= 1 ? 1.6 : 1);
  return {
    x: centralPosition.x + (minX + maxX) / 2,
    y: centralPosition.y + (minY + maxY) / 2,
    scale
  };
}
