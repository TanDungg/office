import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for procedural texture');
  }
  return [canvas, ctx];
}

export function createWoodFloorTexture(repeatX = 4, repeatY = 3.5): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#b9834e';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#c48e59', '#b57d47', '#ca9662', '#ad7641', '#bd8651'];
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = tones[(row * 3 + Math.abs(col)) % tones.length];
      ctx.fillRect(x, y, 254, plankH - 2);

      // Subtle wood grain
      ctx.strokeStyle = 'rgba(92, 56, 24, 0.14)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 5; g++) {
        const gy = y + 10 + g * 11;
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(x + 80, gy + (g % 2 === 0 ? 3 : -3), x + 170, gy - 2, x + 250, gy);
        ctx.stroke();
      }
    }
    // Horizontal plank seam
    ctx.fillStyle = 'rgba(72, 42, 16, 0.35)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOfficeTileTexture(repeatX = 6, repeatY = 5): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ebe7df';
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 128;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const shade = (r + c) % 2 === 0 ? '#eeeae2' : '#e6e1d7';
      ctx.fillStyle = shade;
      ctx.fillRect(c * tileSize + 2, r * tileSize + 2, tileSize - 4, tileSize - 4);
    }
  }

  // Subtle terrazzo stone speckles
  for (let i = 0; i < 420; i++) {
    const sx = (i * 73) % 512;
    const sy = (i * 137) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(120, 113, 108, 0.18)';
    ctx.fillRect(sx, sy, 2.5, 2.5);
  }

  // Grout grid lines
  ctx.strokeStyle = '#d4cec2';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture(repeatX = 8, repeatY = 3): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#d6d1c7';
  ctx.fillRect(0, 0, 512, 512);

  const size = 64;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ded9cf' : '#cfcac0';
      ctx.fillRect(c * size + 2, r * size + 2, size - 4, size - 4);
    }
  }

  ctx.strokeStyle = '#aba497';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += size) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltTexture(repeatX = 5, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3b424d';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  textHex = '#ffffff'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);

  // Header accent strip
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 42);

  // Inner border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, 256, 128);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
