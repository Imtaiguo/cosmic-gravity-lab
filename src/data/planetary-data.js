// Approximate reference values for the Sun and eight planets.
// Physical values are rounded educational reference data; live orbital state
// is calculated from the simulation and is not a high-precision ephemeris.
export const AU_TO_KM = 149_597_870.7;
export const JULIAN_YEAR_SECONDS = 31_557_600;
const PLANETS = {
  sun: { name:'太阳', type:'恒星', massKg:1.9885e30, radiusKm:695700, densityGcm3:1.408, gravityMs2:274.0, escapeVelocityKms:617.7, rotationDays:25.05 },
  mercury: { name:'水星', type:'类地行星', massKg:3.3011e23, radiusKm:2439.7, densityGcm3:5.429, gravityMs2:3.70, escapeVelocityKms:4.25, rotationDays:58.646, orbitalPeriodDays:87.969, semiMajorAxisAu:0.3871, eccentricity:0.2056, inclinationDeg:7.005 },
  venus: { name:'金星', type:'类地行星', massKg:4.8675e24, radiusKm:6051.8, densityGcm3:5.243, gravityMs2:8.87, escapeVelocityKms:10.36, rotationDays:-243.025, orbitalPeriodDays:224.701, semiMajorAxisAu:0.7233, eccentricity:0.0068, inclinationDeg:3.3947 },
  earth: { name:'地球', type:'类地行星', massKg:5.97237e24, radiusKm:6371.0, densityGcm3:5.514, gravityMs2:9.807, escapeVelocityKms:11.186, rotationDays:0.99726968, orbitalPeriodDays:365.256, semiMajorAxisAu:1.0000, eccentricity:0.0167, inclinationDeg:0.00005 },
  mars: { name:'火星', type:'类地行星', massKg:6.4171e23, radiusKm:3389.5, densityGcm3:3.934, gravityMs2:3.71, escapeVelocityKms:5.03, rotationDays:1.025957, orbitalPeriodDays:686.980, semiMajorAxisAu:1.5237, eccentricity:0.0934, inclinationDeg:1.850 },
  jupiter: { name:'木星', type:'气态巨行星', massKg:1.8982e27, radiusKm:69911, densityGcm3:1.326, gravityMs2:24.79, escapeVelocityKms:59.5, rotationDays:0.41354, orbitalPeriodDays:4332.59, semiMajorAxisAu:5.2029, eccentricity:0.0489, inclinationDeg:1.303 },
  saturn: { name:'土星', type:'气态巨行星', massKg:5.6834e26, radiusKm:58232, densityGcm3:0.687, gravityMs2:10.44, escapeVelocityKms:35.5, rotationDays:0.444, orbitalPeriodDays:10759.22, semiMajorAxisAu:9.5367, eccentricity:0.0565, inclinationDeg:2.485 },
  uranus: { name:'天王星', type:'冰巨行星', massKg:8.6810e25, radiusKm:25362, densityGcm3:1.270, gravityMs2:8.87, escapeVelocityKms:21.3, rotationDays:-0.718, orbitalPeriodDays:30688.5, semiMajorAxisAu:19.189, eccentricity:0.0463, inclinationDeg:0.773 },
  neptune: { name:'海王星', type:'冰巨行星', massKg:1.02413e26, radiusKm:24622, densityGcm3:1.638, gravityMs2:11.15, escapeVelocityKms:23.5, rotationDays:0.671, orbitalPeriodDays:60182, semiMajorAxisAu:30.070, eccentricity:0.0095, inclinationDeg:1.770 }
};
export const planetaryData = Object.freeze(PLANETS);
export function buildPlanetaryReadout(id, body, sun) {
  const reference = PLANETS[id];
  if (!reference) return null;
  if (id === 'sun' || !body || !sun) return { ...reference, distanceAu: null, speedKms: null };
  const dx = body.x - sun.x, dy = body.y - sun.y, dz = (body.z ?? 0) - (sun.z ?? 0);
  const dvx = body.vx - sun.vx, dvy = body.vy - sun.vy, dvz = (body.vz ?? 0) - (sun.vz ?? 0);
  return {
    ...reference,
    distanceAu: Math.hypot(dx, dy, dz),
    speedKms: Math.hypot(dvx, dvy, dvz) * AU_TO_KM / JULIAN_YEAR_SECONDS
  };
}
