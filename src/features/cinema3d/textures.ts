import * as THREE from 'three';

/** Small procedural textures, so the scene needs no downloaded assets. */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function noiseTexture(base: string, speck: string, repeat: [number, number]) {
  const tex = canvasTexture(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = speck;
    let s = 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 5000; i++) {
      c.globalAlpha = rnd() * 0.5;
      c.fillRect(rnd() * 256, rnd() * 256, 2, 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  return tex;
}

export function textTexture(text: string, color: string, background: string | null, w = 128, h = 128) {
  return canvasTexture(w, h, (c) => {
    if (background) {
      c.fillStyle = background;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = color;
    c.font = `700 ${h * 0.56}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + h * 0.03);
  });
}

/** Soft fan of light used for the wall sconces (drawn additively). */
export function washTexture(color: string) {
  return canvasTexture(128, 256, (c) => {
    for (const [y, dir] of [[128, -1], [128, 1]]) {
      const g = c.createRadialGradient(64, y, 2, 64, y + dir * 60, 92);
      g.addColorStop(0, color);
      g.addColorStop(0.35, color + '55');
      g.addColorStop(1, color + '00');
      c.fillStyle = g;
      c.fillRect(0, dir < 0 ? 0 : 128, 128, 128);
    }
  });
}
