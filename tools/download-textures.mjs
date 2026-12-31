import { mkdir, readFile, stat, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUTPUT_DIR = fileURLToPath(new URL('../assets/textures/solar-system/', import.meta.url));
const SOURCE = 'https://www.solarsystemscope.com/textures/download/';
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const FILES = [
  '2k_sun.jpg', '2k_mercury.jpg', '2k_venus_atmosphere.jpg',
  '2k_earth_daymap.jpg', '2k_earth_clouds.jpg', '2k_mars.jpg',
  '2k_jupiter.jpg', '2k_saturn.jpg', '2k_saturn_ring_alpha.png',
  '2k_uranus.jpg', '2k_neptune.jpg'
];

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

async function download(name) {
  const destination = join(OUTPUT_DIR, name);
  if (await isUsable(destination, name)) {
    console.log(`Texture cached: ${name}`);
    return;
  }

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const temporary = `${destination}.download`;
    try {
      const response = await fetch(new URL(name, SOURCE), {
        signal: AbortSignal.timeout(30000),
        headers: { 'User-Agent': 'CosmicGravityLab/1.0 (texture asset preparation)' }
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
      console.log(`Downloaded: ${name} (${bytes.length.toLocaleString()} bytes)`);
      return;
    } catch (error) {
      lastError = error;
      await rm(temporary, { force: true });
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 1000));
    }
  }
  throw new Error(`Unable to prepare ${name}: ${lastError?.message || lastError}`);
}

await mkdir(OUTPUT_DIR, { recursive: true });
console.log(`Preparing ${FILES.length} Solar System Scope textures from the official texture host...`);
for (let index = 0; index < FILES.length; index += 3) {
  await Promise.all(FILES.slice(index, index + 3).map(download));
}
console.log('All solar-system textures are ready.');
