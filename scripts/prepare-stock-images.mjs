import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

// Pexels permits free commercial use. Source pages and intended placements are in ASSETS.md.
const photographs = [
  ['hero-connection', '6111585'],
  ['philosophy-care', '5793918'],
  ['sports-rehab', '20860594'],
  ['orthopedic-care', '20860607'],
  ['neurological-rehab', '25596776'],
  ['cardiac-movement', '6922145'],
  ['recovery-journey', '20860617'],
  ['booking-care', '31234755'],
  ['journal-visit', '20860615'],
  ['journal-goals', '30483021'],
];

const output = path.resolve('public/images/stock');
await mkdir(output, { recursive: true });
for (const [name, id] of photographs) {
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?w=2200`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const input = Buffer.from(await response.arrayBuffer());
  const widths = name === 'hero-connection' ? [['', 2400], ['-small', 900]] : [['', 1800], ['-small', 720]];
  for (const [suffix, width] of widths) {
    const target = path.join(output, `${name}${suffix}.webp`);
    await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .modulate({ saturation: 0.92 })
      .webp({ quality: suffix ? 76 : 82, effort: 6 })
      .toFile(target);
    console.log(target);
  }
}
