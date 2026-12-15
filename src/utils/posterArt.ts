import type { Movie } from '../types';

/* Original key art, drawn on a canvas so the same artwork serves posters,
 * banners, the teaser reel and the 3D cinema screen. No external images. */

function random(seed: string) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function drawArt(ctx: CanvasRenderingContext2D, w: number, h: number, movie: Movie, t = 0, focusX = 0.5) {
  const [dark, mid, light] = movie.art.colors;
  const rnd = random(movie.id);
  const cx = w * focusX;
  const u = Math.min(w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark);
  sky.addColorStop(0.62, mid);
  sky.addColorStop(1, dark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const disc = (x: number, y: number, r: number, color: string, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  const ridge = (base: number, amp: number, steps: number, color: string, smooth: boolean) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    let px = 0, py = h * base;
    ctx.lineTo(px, py);
    for (let i = 1; i <= steps; i++) {
      const x = (w * i) / steps;
      const y = h * (base + (rnd() - 0.5) * amp);
      if (smooth) ctx.quadraticCurveTo((px + x) / 2, py - h * amp * 0.3, x, y);
      else ctx.lineTo(x, y);
      px = x; py = y;
    }
    ctx.lineTo(w, h);
    ctx.fill();
  };

  for (let i = 0; i < 90; i++) disc(rnd() * w, rnd() * h * 0.55, rnd() * u * 0.0025 + 0.4, light, 0.5 * rnd());

  const glow = ctx.createRadialGradient(cx, h * 0.42, 0, cx, h * 0.42, u * 0.62);
  glow.addColorStop(0, light + 'aa');
  glow.addColorStop(1, light + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  switch (movie.art.kind) {
    case 'eclipse':
      disc(cx, h * 0.4, u * 0.25, light);
      disc(cx + u * 0.035 * Math.cos(t), h * 0.4 - u * 0.02, u * 0.235, dark);
      ridge(0.74, 0.05, 6, '#0a0a10', true);
      break;
    case 'dunes':
      disc(cx, h * 0.45, u * 0.19, light);
      ridge(0.6, 0.08, 4, mid, true);
      ridge(0.72, 0.1, 3, '#5a1c10', true);
      ridge(0.84, 0.08, 3, dark, true);
      break;
    case 'peaks':
      disc(cx + u * 0.18, h * 0.24, u * 0.07, light);
      ridge(0.55, 0.3, 9, mid, false);
      ridge(0.68, 0.24, 7, '#2c4566', false);
      ridge(0.82, 0.14, 8, dark, false);
      break;
    case 'waves':
      disc(cx, h * 0.36, u * 0.08, light);
      for (let i = 0; i < 7; i++) ridge(0.56 + i * 0.065, 0.03, 10, i % 2 ? mid : dark, true);
      break;
    case 'orbit':
      disc(cx, h * 0.44, u * 0.17, mid);
      ctx.strokeStyle = light;
      for (let i = 0; i < 3; i++) {
        ctx.lineWidth = u * 0.004;
        ctx.globalAlpha = 0.8 - i * 0.22;
        ctx.beginPath();
        ctx.ellipse(cx, h * 0.44, u * (0.28 + i * 0.08), u * (0.08 + i * 0.035), -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      disc(cx + u * 0.28 * Math.cos(t + 0.6), h * 0.44 + u * 0.08 * Math.sin(t + 0.6), u * 0.018, light);
      break;
    case 'city':
    case 'rain': {
      disc(cx, h * 0.34, u * 0.13, light, 0.85);
      for (let x = 0; x < w; ) {
        const bw = u * (0.05 + rnd() * 0.08);
        const bh = h * (0.16 + rnd() * 0.32);
        ctx.fillStyle = dark;
        ctx.fillRect(x, h - bh, bw - 2, bh);
        ctx.fillStyle = light;
        ctx.globalAlpha = 0.55;
        for (let y = h - bh + u * 0.02; y < h; y += u * 0.035)
          if (rnd() > 0.6) ctx.fillRect(x + bw * 0.25, y, bw * 0.14, u * 0.012);
        ctx.globalAlpha = 1;
        x += bw;
      }
      if (movie.art.kind === 'rain') {
        ctx.strokeStyle = light;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 160; i++) {
          const x = rnd() * w, y = (rnd() * h + t * h * 0.5) % h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - u * 0.02, y + u * 0.07);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'forest':
      disc(cx, h * 0.33, u * 0.16, light);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = [mid, '#245c42', dark][layer];
        for (let i = 0; i < 16; i++) {
          const x = rnd() * w, base = h * (0.7 + layer * 0.12), s = u * (0.08 + rnd() * 0.1);
          ctx.beginPath();
          ctx.moveTo(x - s * 0.5, base);
          ctx.lineTo(x, base - s * 1.7);
          ctx.lineTo(x + s * 0.5, base);
          ctx.fill();
        }
        ctx.fillRect(0, h * (0.7 + layer * 0.12) - 1, w, h);
      }
      break;
  }
}

export function drawTitle(ctx: CanvasRenderingContext2D, w: number, h: number, title: string, sub: string, x: number, y: number, size: number, align: CanvasTextAlign) {
  ctx.textAlign = align;
  ctx.fillStyle = '#fff8ec';
  ctx.shadowColor = 'rgba(0,0,0,.65)';
  ctx.shadowBlur = size * 0.5;
  ctx.font = `${size}px "Instrument Serif", Georgia, serif`;
  const words = title.split(' ');
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width < w * 0.86) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  lines.forEach((line, i) => ctx.fillText(line, x, y - (lines.length - 1 - i) * size));
  ctx.font = `500 ${size * 0.24}px "Outfit Variable", system-ui, sans-serif`;
  ctx.fillText(sub.toUpperCase(), x, y + size * 0.55);
  ctx.shadowBlur = 0;
}

const cache = new Map<string, string>();

/** A data URL of the artwork. Portrait images carry the title. */
export function artUrl(movie: Movie, w: number, h: number, withTitle = w < h, focusX = 0.5): string {
  const key = `${movie.id}:${w}x${h}:${withTitle}:${focusX}`;
  let url = cache.get(key);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    drawArt(ctx, w, h, movie, 0, focusX);
    if (withTitle) drawTitle(ctx, w, h, movie.title, movie.tagline, w / 2, h * 0.86, w * 0.12, 'center');
    url = canvas.toDataURL('image/jpeg', 0.86);
    cache.set(key, url);
  }
  return url;
}
