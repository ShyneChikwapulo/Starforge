import { readFile } from 'node:fs/promises';

/** Above this the picture makes hero.svg slow to load, so the run says so. */
export const HERO_IMAGE_WARN_BYTES = 300 * 1024;

function typeOf(data: Buffer): string | null {
  if (data.subarray(0, 4).toString('hex') === '89504e47') return 'image/png';
  if (data.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/** Read the glass hero's portrait as a data URI. The type comes from the file, not its name. */
export async function loadHeroImage(path: string): Promise<{ href: string; bytes: number }> {
  let data: Buffer;
  try {
    data = await readFile(path);
  } catch {
    throw new Error(`Cannot read the hero image: ${path}`);
  }
  const type = typeOf(data);
  if (!type) throw new Error(`The hero image must be a PNG, JPEG or WebP file: ${path}`);
  return { href: `data:${type};base64,${data.toString('base64')}`, bytes: data.length };
}
