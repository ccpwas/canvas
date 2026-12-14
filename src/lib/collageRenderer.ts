import { CanvasPatch, TextureId } from './types';

// Deterministic Mulberry32 PRNG for reproducible organic torn paper geometry
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Point {
  x: number;
  y: number;
}

let cachedGrainCanvas: HTMLCanvasElement | null = null;

function getPaperGrainTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 180;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const rng = createRng(99173);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rng() > 0.5 ? 255 : 0;
    const alpha = Math.floor(rng() * 19);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);

  // Subtle horizontal & vertical paper fibers
  ctx.strokeStyle = 'rgba(255,248,235,0.06)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 48; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 6 + rng() * 18;
    const ang = rng() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  cachedGrainCanvas = c;
  return c;
}

/**
 * Generates an organic jagged torn-paper polygon by subdividing base control points
 * with multi-octave normal perturbation.
 */
function buildTornPolygon(
  basePoints: Point[],
  seed: number,
  roughness: number,
  stepsPerEdge = 22
): Point[] {
  const rng = createRng(seed);
  const result: Point[] = [];
  const n = basePoints.length;

  for (let i = 0; i < n; i++) {
    const p0 = basePoints[i];
    const p1 = basePoints[(i + 1) % n];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    // Generate two octaves of smooth + fine fibrous noise along the edge
    const lowFreqPhase = rng() * Math.PI * 2;
    const midFreqPhase = rng() * Math.PI * 2;

    for (let s = 0; s < stepsPerEdge; s++) {
      const t = s / stepsPerEdge;
      const envelope = Math.sin(t * Math.PI); // pin corners gently
      const wave =
        Math.sin(t * Math.PI * 3 + lowFreqPhase) * 0.55 +
        Math.sin(t * Math.PI * 9 + midFreqPhase) * 0.25;
      const micro = (rng() - 0.5) * 0.85;
      const offset = (wave * 0.65 + micro * 0.55) * roughness * (0.25 + 0.75 * envelope);

      result.push({
        x: p0.x + dx * t + nx * offset,
        y: p0.y + dy * t + ny * offset,
      });
    }
  }
  return result;
}

function tracePolygon(ctx: CanvasRenderingContext2D, pts: Point[]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

function insetPolygon(pts: Point[], insetPx: number): Point[] {
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= pts.length;
  cy /= pts.length;

  return pts.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const factor = Math.max(0.2, (dist - insetPx) / dist);
    return {
      x: cx + dx * factor,
      y: cy + dy * factor,
    };
  });
}

function paintTextureFill(
  ctx: CanvasRenderingContext2D,
  texture: TextureId,
  bounds: { x: number; y: number; w: number; h: number },
  seed: number
) {
  const rng = createRng(seed + 77);
  const { x, y, w, h } = bounds;

  if (texture === 'indigo') {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#0C1A33');
    baseGrad.addColorStop(0.45, '#172E58');
    baseGrad.addColorStop(1, '#264475');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    const colors = [
      'rgba(10, 22, 46, 0.58)',
      'rgba(34, 62, 112, 0.45)',
      'rgba(66, 98, 146, 0.32)',
      'rgba(14, 30, 62, 0.52)',
      'rgba(102, 132, 170, 0.2)',
    ];
    for (let i = 0; i < 16; i++) {
      const bx = x + rng() * w;
      const by = y + rng() * h;
      const br = (0.14 + rng() * 0.34) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
      grad.addColorStop(0, colors[i % colors.length]);
      grad.addColorStop(0.7, colors[(i + 2) % colors.length]);
      grad.addColorStop(1, 'rgba(12, 26, 51, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (texture === 'amber') {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#E8DAC2');
    baseGrad.addColorStop(0.5, '#E4D2B4');
    baseGrad.addColorStop(1, '#D8BF98');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    const washes = [
      'rgba(216, 134, 44, 0.55)',
      'rgba(196, 108, 30, 0.48)',
      'rgba(235, 174, 88, 0.46)',
      'rgba(176, 88, 22, 0.34)',
      'rgba(244, 212, 160, 0.38)',
    ];
    for (let i = 0; i < 14; i++) {
      const bx = x + (0.1 + rng() * 0.8) * w;
      const by = y + (0.05 + rng() * 0.85) * h;
      const br = (0.16 + rng() * 0.36) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      grad.addColorStop(0, washes[i % washes.length]);
      grad.addColorStop(0.65, washes[(i + 1) % washes.length]);
      grad.addColorStop(1, 'rgba(229, 217, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (texture === 'cream') {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#EBE2D0');
    baseGrad.addColorStop(0.55, '#E1D4BE');
    baseGrad.addColorStop(1, '#D6C6AC');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    // Warm cotton blotches
    for (let i = 0; i < 8; i++) {
      const bx = x + rng() * w;
      const by = y + rng() * h;
      const br = (0.2 + rng() * 0.3) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 250, 240, 0.32)' : 'rgba(182, 162, 134, 0.22)');
      grad.addColorStop(1, 'rgba(229, 217, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle woven linen lines
    ctx.strokeStyle = 'rgba(120, 102, 80, 0.05)';
    ctx.lineWidth = 1;
    const step = Math.max(4, Math.min(8, w / 60));
    for (let lx = x; lx < x + w; lx += step) {
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx, y + h);
      ctx.stroke();
    }
    for (let ly = y; ly < y + h; ly += step) {
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
  } else {
    // silver
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#D4D9DF');
    baseGrad.addColorStop(0.45, '#AEB6C0');
    baseGrad.addColorStop(1, '#828B97');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    for (let i = 0; i < 10; i++) {
      const bx = x + rng() * w;
      const by = y + rng() * h;
      const br = (0.16 + rng() * 0.3) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(250, 252, 255, 0.32)' : 'rgba(54, 64, 78, 0.25)');
      grad.addColorStop(1, 'rgba(160, 168, 178, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTornFragment(
  ctx: CanvasRenderingContext2D,
  basePoints: Point[],
  texture: TextureId,
  seed: number,
  options: {
    roughness: number;
    deckleWidth: number;
    shadowBlur: number;
    glowColor?: string;
    glowBlur?: number;
    peelProgress?: number; // 0..1 when being taken
  }
) {
  const outerPts = buildTornPolygon(basePoints, seed, options.roughness, 24);
  const innerPts = insetPolygon(outerPts, options.deckleWidth);

  // Bounding box
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of outerPts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  ctx.save();

  // Optional warm amber backlight glow behind the featured torn piece
  if (options.glowColor && options.glowBlur) {
    ctx.save();
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = options.glowBlur;
    ctx.fillStyle = options.glowColor;
    tracePolygon(ctx, outerPts);
    ctx.fill();
    // Second tighter bright core glow
    ctx.shadowColor = 'rgba(255, 224, 164, 0.92)';
    ctx.shadowBlur = options.glowBlur * 0.45;
    ctx.fill();
    ctx.restore();
  }

  // Drop shadow + fibrous white/cream torn deckle edge
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 22, 0.56)';
  ctx.shadowBlur = options.shadowBlur;
  ctx.shadowOffsetX = options.shadowBlur * 0.14;
  ctx.shadowOffsetY = options.shadowBlur * 0.24;

  const deckleGrad = ctx.createLinearGradient(minX, minY, maxX, maxY);
  deckleGrad.addColorStop(0, '#F5EFE3');
  deckleGrad.addColorStop(0.5, '#E9E0CE');
  deckleGrad.addColorStop(1, '#D7CCB7');
  ctx.fillStyle = deckleGrad;
  tracePolygon(ctx, outerPts);
  ctx.fill();
  ctx.restore();

  // Clipped inner painted paper body
  ctx.save();
  tracePolygon(ctx, innerPts);
  ctx.clip();
  paintTextureFill(
    ctx,
    texture,
    { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) },
    seed
  );

  // Subtle paper grain overlay inside fragment
  const grain = getPaperGrainTile();
  if (grain) {
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
    }
  }
  ctx.restore();

  // Subtle fibrous highlight stroke along torn edge
  ctx.save();
  tracePolygon(ctx, outerPts);
  ctx.strokeStyle = 'rgba(255, 251, 242, 0.42)';
  ctx.lineWidth = Math.max(0.8, options.deckleWidth * 0.18);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export interface CollageRenderOptions {
  patches: CanvasPatch[];
  /** Number of patches to render (for Live Canvas Evolution scrubbing) */
  stageCount?: number;
  /** Optional override seed (e.g. for distinct Visual Diary memories) */
  memorySeed?: number;
  /** Preview texture inside the center-left cutout while patching */
  previewTexture?: TextureId | null;
  /** Whether the featured piece is currently torn out (void state) */
  isCutoutVoid?: boolean;
  /** Subtle dimming for Soundscape view */
  dimAmount?: number;
  /** Draw concentric glowing amber rings (Soundscape view) */
  showSoundRings?: boolean;
  /** Live audio amplitude 0..1 for Soundscape rings */
  audioAmplitude?: number;
  /** Atmosphere X/Y 0..1 for Soundscape rings position/spread */
  atmosphereX?: number;
  atmosphereY?: number;
  /** Extra animation time in seconds */
  timeSec?: number;
}

export function renderTornPaperCollage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: CollageRenderOptions
) {
  const {
    patches,
    stageCount,
    memorySeed,
    previewTexture = null,
    isCutoutVoid = false,
    dimAmount = 0,
    showSoundRings = false,
    audioAmplitude = 0.35,
    atmosphereX = 0.65,
    atmosphereY = 0.52,
    timeSec = 0,
  } = opts;

  const activeCount = Math.max(1, Math.min(patches.length, stageCount ?? patches.length));
  const activePatches = patches.slice(0, activeCount);
  const latestPatch = activePatches[activePatches.length - 1];
  const baseSeed = (memorySeed ?? latestPatch?.seed ?? 417) + activeCount * 31;

  const isPortrait = height > width * 1.05;
  const scaleRef = Math.min(width, height);
  const roughness = Math.max(4, scaleRef * 0.015);
  const deckle = Math.max(3, scaleRef * 0.011);

  ctx.clearRect(0, 0, width, height);

  // 1. Base Deep Indigo Watercolor Backdrop
  paintTextureFill(ctx, 'indigo', { x: 0, y: 0, w: width, h: height }, baseSeed + 11);

  // 2. Structural Layered Torn Paper Fragments (matching Desktop Refs A/B/C & Mobile Refs)
  // Top-left deep indigo torn ridge
  drawTornFragment(
    ctx,
    [
      { x: -width * 0.05, y: -height * 0.05 },
      { x: width * (isPortrait ? 0.58 : 0.31), y: -height * 0.05 },
      { x: width * (isPortrait ? 0.22 : 0.14), y: height * 0.26 },
      { x: -width * 0.05, y: height * 0.36 },
    ],
    'indigo',
    baseSeed + 101,
    { roughness, deckleWidth: deckle * 1.1, shadowBlur: scaleRef * 0.03 }
  );

  // Far-left warm cream linen torn edge
  drawTornFragment(
    ctx,
    [
      { x: -width * 0.06, y: height * 0.29 },
      { x: width * (isPortrait ? 0.14 : 0.13), y: height * 0.26 },
      { x: width * (isPortrait ? 0.17 : 0.15), y: height * 0.51 },
      { x: width * (isPortrait ? 0.13 : 0.14), y: height * 0.69 },
      { x: width * (isPortrait ? 0.32 : 0.24), y: height * 0.8 },
      { x: width * (isPortrait ? 0.18 : 0.09), y: height * 0.92 },
      { x: -width * 0.06, y: height * 0.65 },
    ],
    activePatches[0]?.texture === 'silver' ? 'silver' : 'cream',
    baseSeed + 202,
    { roughness, deckleWidth: deckle * 1.05, shadowBlur: scaleRef * 0.035 }
  );

  // Top-right large Warm Amber Watercolor paper sheet (iconic focal balance)
  const topRightTex: TextureId =
    activeCount >= 2 ? activePatches[1]?.texture ?? 'amber' : 'amber';
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.56 : 0.44), y: -height * 0.05 },
      { x: width * (isPortrait ? 1.06 : 0.86), y: -height * 0.05 },
      { x: width * (isPortrait ? 1.06 : 0.84), y: height * 0.39 },
      { x: width * (isPortrait ? 0.72 : 0.51), y: height * 0.37 },
      { x: width * (isPortrait ? 0.54 : 0.46), y: height * 0.16 },
    ],
    topRightTex === 'indigo' ? 'amber' : topRightTex,
    baseSeed + 303,
    { roughness: roughness * 1.1, deckleWidth: deckle * 1.2, shadowBlur: scaleRef * 0.045 }
  );

  // Bottom-center / bottom-right warm amber watercolor sweep
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.28 : 0.24), y: height * 0.81 },
      { x: width * (isPortrait ? 0.78 : 0.59), y: height * 0.68 },
      { x: width * (isPortrait ? 1.05 : 0.72), y: height * 0.82 },
      { x: width * (isPortrait ? 0.98 : 0.66), y: height * 1.08 },
      { x: width * (isPortrait ? 0.35 : 0.29), y: height * 1.08 },
    ],
    activeCount >= 3 && activePatches[2]?.texture === 'silver' ? 'silver' : 'amber',
    baseSeed + 404,
    { roughness: roughness * 1.05, deckleWidth: deckle * 1.15, shadowBlur: scaleRef * 0.04 }
  );

  // Right-side cream torn linen overlap (visible from stage 3+)
  if (activeCount >= 2) {
    drawTornFragment(
      ctx,
      [
        { x: width * (isPortrait ? 0.76 : 0.58), y: height * 0.58 },
        { x: width * (isPortrait ? 1.05 : 0.75), y: height * 0.55 },
        { x: width * (isPortrait ? 1.06 : 0.82), y: height * 0.77 },
        { x: width * (isPortrait ? 0.84 : 0.61), y: height * 0.84 },
      ],
      'cream',
      baseSeed + 505,
      { roughness: roughness * 0.9, deckleWidth: deckle * 0.95, shadowBlur: scaleRef * 0.036 }
    );
  }

  // Additional dynamic evolution fragments for patches beyond initial 4
  if (activeCount > 4) {
    for (let i = 4; i < activeCount; i++) {
      const p = activePatches[i];
      const rng = createRng(p.seed + i * 97);
      const cx = width * (0.36 + rng() * 0.32);
      const cy = height * (0.28 + rng() * 0.42);
      const rx = width * (0.07 + rng() * 0.06);
      const ry = height * (0.09 + rng() * 0.07);
      drawTornFragment(
        ctx,
        [
          { x: cx - rx, y: cy - ry * 0.7 },
          { x: cx + rx * 0.7, y: cy - ry },
          { x: cx + rx, y: cy + ry * 0.6 },
          { x: cx - rx * 0.6, y: cy + ry },
        ],
        p.texture,
        p.seed + 700 + i,
        { roughness: roughness * 0.85, deckleWidth: deckle * 0.85, shadowBlur: scaleRef * 0.03 }
      );
    }
  }

  // 3. Featured Center-Left Glowing Torn Piece (Interactive Focus)
  const fx = width * (isPortrait ? 0.46 : 0.255);
  const fy = height * (isPortrait ? 0.42 : 0.44);
  const fw = scaleRef * (isPortrait ? 0.34 : 0.19);
  const fh = scaleRef * (isPortrait ? 0.34 : 0.26);

  const featuredPts: Point[] = [
    { x: fx - fw * 0.62, y: fy - fh * 0.24 },
    { x: fx - fw * 0.08, y: fy - fh * 0.62 },
    { x: fx + fw * 0.48, y: fy - fh * 0.68 },
    { x: fx + fw * 0.68, y: fy + fh * 0.1 },
    { x: fx + fw * 0.42, y: fy + fh * 0.58 },
    { x: fx - fw * 0.44, y: fy + fh * 0.64 },
  ];

  // Warm radial golden backlight seam behind the featured torn piece
  const glowRadius = Math.max(fw, fh) * 1.45;
  const ambientGlow = ctx.createRadialGradient(fx, fy, glowRadius * 0.12, fx, fy, glowRadius);
  ambientGlow.addColorStop(0, 'rgba(255, 214, 146, 0.92)');
  ambientGlow.addColorStop(0.42, 'rgba(232, 152, 58, 0.42)');
  ambientGlow.addColorStop(1, 'rgba(223, 138, 46, 0)');
  ctx.save();
  ctx.fillStyle = ambientGlow;
  ctx.beginPath();
  ctx.arc(fx, fy, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isCutoutVoid && !previewTexture) {
    // Glowing empty void waiting to be patched
    const voidPts = buildTornPolygon(featuredPts, baseSeed + 888, roughness * 0.85, 22);
    ctx.save();
    ctx.shadowColor = 'rgba(242, 180, 99, 0.95)';
    ctx.shadowBlur = scaleRef * 0.06;
    const voidGrad = ctx.createRadialGradient(fx, fy, 4, fx, fy, Math.max(fw, fh));
    voidGrad.addColorStop(0, 'rgba(255, 226, 168, 0.95)');
    voidGrad.addColorStop(0.55, 'rgba(235, 164, 72, 0.58)');
    voidGrad.addColorStop(1, 'rgba(20, 23, 27, 0.35)');
    ctx.fillStyle = voidGrad;
    tracePolygon(ctx, voidPts);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 236, 194, 0.88)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } else {
    const featuredTexture: TextureId =
      previewTexture ??
      (latestPatch?.texture && latestPatch.texture !== 'indigo' && activeCount > 4
        ? latestPatch.texture
        : 'cream');
    drawTornFragment(ctx, featuredPts, featuredTexture, baseSeed + 888, {
      roughness: roughness * 0.82,
      deckleWidth: deckle * 0.72,
      shadowBlur: scaleRef * 0.032,
      glowColor: 'rgba(252, 198, 114, 0.82)',
      glowBlur: scaleRef * 0.045,
    });
  }

  // 4. Optional subtle dimming for Soundscape view
  if (dimAmount > 0) {
    ctx.fillStyle = `rgba(14, 17, 22, ${dimAmount})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 5. Soundscape Audio-Reactive Concentric Rings (matches Desktop Ref C & Mobile Ref C)
  if (showSoundRings) {
    const ringCx = isPortrait ? width * 0.5 : fx;
    const ringCy = isPortrait ? height * 0.32 : fy + fh * 0.08;
    const pulse = 1 + audioAmplitude * 0.16 + Math.sin(timeSec * 1.4) * 0.025;
    const spread = 0.84 + atmosphereX * 0.34;
    const glowIntensity = 0.65 + atmosphereY * 0.35;

    const ringRadii = [0.028, 0.068, 0.118, 0.172, 0.23].map(
      (r, idx) => scaleRef * r * spread * (idx === 0 ? pulse : 1 + (pulse - 1) * (1 - idx * 0.12))
    );

    ctx.save();
    ringRadii.forEach((radius, idx) => {
      const alpha = Math.max(0.14, (0.95 - idx * 0.19) * glowIntensity);
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, radius, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx < 2
          ? `rgba(255, 232, 194, ${alpha})`
          : `rgba(242, 180, 99, ${alpha * 0.9})`;
      ctx.lineWidth = idx < 2 ? 2.4 : 1.6;
      ctx.shadowColor = 'rgba(242, 180, 99, 0.85)';
      ctx.shadowBlur = idx < 2 ? 18 : 12;
      ctx.stroke();
    });

    // Soft center halo
    const centerHalo = ctx.createRadialGradient(
      ringCx,
      ringCy,
      0,
      ringCx,
      ringCy,
      ringRadii[2] * 1.2
    );
    centerHalo.addColorStop(0, `rgba(255, 234, 196, ${0.22 * glowIntensity})`);
    centerHalo.addColorStop(0.5, `rgba(242, 180, 99, ${0.1 * glowIntensity})`);
    centerHalo.addColorStop(1, 'rgba(242, 180, 99, 0)');
    ctx.fillStyle = centerHalo;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringRadii[2] * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Subtle global cotton paper grain pass
  const grain = getPaperGrainTile();
  if (grain) {
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }
}

export async function renderKeepsakeBlob(params: {
  patches: CanvasPatch[];
  memorySeed?: number;
  stageCount?: number;
  cityTrail: string[];
  artistCredit: string;
  caption?: string;
  mode: 'wallpaper' | 'story';
}): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  renderTornPaperCollage(ctx, width, height, {
    patches: params.patches,
    memorySeed: params.memorySeed,
    stageCount: params.stageCount,
  });

  // Subtle bottom gradient vignette for crisp watermark readability
  const vig = ctx.createLinearGradient(0, height * 0.68, 0, height);
  vig.addColorStop(0, 'rgba(12, 16, 22, 0)');
  vig.addColorStop(0.65, 'rgba(12, 16, 22, 0.42)');
  vig.addColorStop(1, 'rgba(12, 16, 22, 0.78)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  ctx.textAlign = 'center';

  // Story Card mode includes editorial serif anonymous caption
  if (params.mode === 'story' && params.caption) {
    ctx.save();
    ctx.font = '400 54px Georgia, "Newsreader", "Times New Roman", serif';
    ctx.fillStyle = 'rgba(252, 248, 240, 0.96)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 24;

    // Simple two-line wrap for poetic captions
    const words = params.caption.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > width * 0.78 && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const startY = height * 0.62 - (lines.length - 1) * 36;
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, startY + idx * 72);
    });
    ctx.restore();
  }

  // Delicate bottom watermark matching Mobile Ref C
  const trailLabel = `Evolved in ${params.cityTrail.slice(0, 3).join(' · ')}`;
  const shortArtist = params.artistCredit.split('—')[0].trim();

  ctx.save();
  ctx.font = '500 32px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(248, 244, 236, 0.92)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 10;
  ctx.fillText(trailLabel, width / 2, height - 126);

  ctx.font = '400 28px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(232, 226, 216, 0.78)';
  ctx.fillText(shortArtist, width / 2, height - 80);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to export PNG'));
      },
      'image/png',
      1
    );
  });
}
