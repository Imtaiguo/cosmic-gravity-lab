import { mkdir, readFile, stat, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUTPUT_DIR = fileURLToPath(new URL('../assets/textures/solar-system/', import.meta.url));
const OFFICIAL_SOURCE = 'https://www.solarsystemscope.com/textures/download/';
const MIRROR_BASE = 'https://www.simplespacedata.org/texture/solarsystemscope/';
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const FILES = [
  '2k_sun.jpg', '2k_mercury.jpg', '2k_venus_atmosphere.jpg',
  '2k_earth_daymap.jpg', '2k_earth_clouds.jpg', '2k_mars.jpg',
  '2k_jupiter.jpg', '2k_saturn.jpg', '2k_saturn_ring_alpha.png',
  '2k_uranus.jpg', '2k_neptune.jpg'
];

// Simple Space Data mirrors these Solar System Scope assets at stable,
// yearly-refreshed URLs. The official host remains the fallback.
const MIRROR_PATHS = {
  '2k_sun.jpg': 'sun',
  '2k_mercury.jpg': 'mercury',
  '2k_venus_atmosphere.jpg': 'venus_atmosphere',
  '2k_earth_daymap.jpg': 'earth_daymap',
  '2k_earth_clouds.jpg': 'earth_clouds',
  '2k_mars.jpg': 'mars',
  '2k_jupiter.jpg': 'jupiter',
  '2k_saturn.jpg': 'saturn',
  '2k_saturn_ring_alpha.png': 'saturn_ring_alpha',
  '2k_uranus.jpg': 'uranus',
  '2k_neptune.jpg': 'neptune'
};

function hasValidSignature(name, bytes) {
  if (name.endsWith('.png')) {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

async function isUsable(path, name) {
  try {
    const info = await stat(path);
    if (info.size < 1024 || info.size > MAX_FILE_BYTES) return false;
    return hasValidSignature(name, await readFile(path));
  } catch {
    return false;
  }
}

function getSources(name) {
  const mirrorPath = MIRROR_PATHS[name];
  if (!mirrorPath) throw new Error(`No texture source configured for ${name}`);
  return [
    {
      label: 'Simple Space Data mirror',
      url: new URL(`${mirrorPath}/latest/${name}`, MIRROR_BASE)
    },
    {
      label: 'Solar System Scope',
      url: new URL(name, OFFICIAL_SOURCE)
    }
  ];
}

async function download(name) {
  const destination = join(OUTPUT_DIR, name);
  if (await isUsable(destination, name)) {
    console.log(`Texture cached: ${name}`);
    return;
  }

  let lastError;
  const temporary = `${destination}.download`;

  for (const source of getSources(name)) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetch(source.url, {
          signal: AbortSignal.timeout(30000),
          headers: {
            'User-Agent': 'CosmicGravityLab/1.0 (texture asset preparation)',
            'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
          }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const bytes = Buffer.from(await response.arrayBuffer());
        const contentType = response.headers.get('content-type') || 'unknown';
        if (bytes.length < 1024 || bytes.length > MAX_FILE_BYTES) {
          const preview = bytes.subarray(0, 240).toString('utf8').replace(/\\s+/g, ' ').trim();
          throw new Error(`unexpected file size: ${bytes.length} bytes (HTTP ${response.status}, content-type: ${contentType}, body: ${preview})`);
        }
        if (!hasValidSignature(name, bytes)) {
          const preview = bytes.subarray(0, 160).toString('utf8').replace(/\\s+/g, ' ').trim();
          throw new Error(`response is not a valid JPEG/PNG image (content-type: ${contentType}, body: ${preview})`);
        }

        await writeFile(temporary, bytes);
        await rename(temporary, destination);
        console.log(`Downloaded: ${name} (${bytes.length.toLocaleString()} bytes) from ${source.label}`);
        return;
      } catch (error) {
        lastError = error;
        await rm(temporary, { force: true });
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        console.warn(`Texture source failed for ${name} (${source.label}, attempt ${attempt}/2): ${error?.message || error}`);
      }
    }
  }

  throw new Error(`Unable to prepare ${name} from mirror or official host: ${lastError?.message || lastError}`);
}

await mkdir(OUTPUT_DIR, { recursive: true });
console.log(`Preparing ${FILES.length} Solar System Scope textures (mirror first, official host fallback)...`);
for (let index = 0; index < FILES.length; index += 3) {
  await Promise.all(FILES.slice(index, index + 3).map(download));
}
console.log('All solar-system textures are ready.');
