import { subjectIconPaths } from './icons.js';

function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'hub');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr) {
  let s = hashString(seedStr) || 123456789;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function parseHexRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return { r: 57, g: 169, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function lightenHex(hex, delta = 45) {
  const { r, g, b } = parseHexRgb(hex);
  const clamp = v => Math.max(0, Math.min(255, v));
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

export function buildCirclePatternSvg(seedKey, colorHex, iconoKey = '', width = 320, height = 84) {
  const { r, g, b } = parseHexRgb(colorHex);
  const bg = `rgb(${Math.round(r * 0.45 + 14)}, ${Math.round(g * 0.45 + 14)}, ${Math.round(b * 0.45 + 14)})`;
  const hi = `${Math.min(255, r + 70)}, ${Math.min(255, g + 70)}, ${Math.min(255, b + 70)}`;
  const rng = makeRng(seedKey);

  const step = height / 2.6;
  const rad = step * 0.62;
  let circles = '';
  let row = 0;

  for (let y = -step / 2; y < height + step; y += step, row++) {
    const startX = -step / 2 + (row % 2 === 0 ? 0 : step / 2);
    for (let x = startX; x < width + step; x += step) {
      const alpha = ((18 + Math.floor(rng() * 38)) / 255).toFixed(3);
      circles += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="rgba(${hi}, ${alpha})"/>`;
    }
  }

  const gradId = 'grad-' + hashString(seedKey + width + height);
  const iconMarkup = iconoKey
    ? `<g transform="translate(${width - height * 0.64}, ${height * 0.22}) scale(${(height * 0.56) / 24})" stroke="rgba(255,255,255,0.58)" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${subjectIconPaths(iconoKey)}</g>`
    : '';

  return `<svg class="pattern-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
        <stop offset="100%" stop-color="rgba(0,0,0,0.36)"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="${bg}"/>
    ${circles}
    <rect width="${width}" height="${height}" fill="url(#${gradId})"/>
    ${iconMarkup}
  </svg>`;
}
