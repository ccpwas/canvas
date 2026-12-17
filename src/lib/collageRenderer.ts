import {
  assetPath,
  AtmosphereMode,
  CanvasPatch,
  resolveSceneImagePath,
  SCENE_META,
  SceneId,
  TextureId,
} from './types';
import { livingShaderEngine } from './livingShaderEngine';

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

// Shared image cache for hand-painted watercolor/gouache scenes
const sceneImageCache = new Map<string, HTMLImageElement>();
const sceneListeners = new Set<() => void>();

export function subscribeSceneImages(listener: () => void): () => void {
  sceneListeners.add(listener);
  return () => {
    sceneListeners.delete(listener);
  };
}

function getSceneImage(
  sceneId: SceneId,
  atmosphere: AtmosphereMode = 'natural'
): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  const rawPath = resolveSceneImagePath(sceneId, atmosphere);
  if (!rawPath) return null;
  const url = assetPath(rawPath);
  const existing = sceneImageCache.get(url);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    sceneListeners.forEach((fn) => fn());
  };
  img.src = url;
  sceneImageCache.set(url, img);
  return null;
}

export function loadSceneImageAsync(
  sceneId: SceneId,
  atmosphere: AtmosphereMode = 'natural'
): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const rawPath = resolveSceneImagePath(sceneId, atmosphere);
  if (!rawPath) return Promise.resolve(null);
  const url = assetPath(rawPath);
  const existing = sceneImageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = existing ?? new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    if (!existing) {
      img.src = url;
      sceneImageCache.set(url, img);
    }
  });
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
    const alpha = Math.floor(rng() * 17);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = alpha;
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(255,248,235,0.05)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 42; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 6 + rng() * 16;
    const ang = rng() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  cachedGrainCanvas = c;
  return c;
}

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

    const lowFreqPhase = rng() * Math.PI * 2;
    const midFreqPhase = rng() * Math.PI * 2;

    for (let s = 0; s < stepsPerEdge; s++) {
      const t = s / stepsPerEdge;
      const envelope = Math.sin(t * Math.PI);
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

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLCanvasElement,
  bounds: { x: number; y: number; w: number; h: number }
) {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const imgRatio = srcW / Math.max(1, srcH);
  const boxRatio = bounds.w / Math.max(1, bounds.h);
  let drawW = bounds.w;
  let drawH = bounds.h;
  let offsetX = bounds.x;
  let offsetY = bounds.y;

  if (imgRatio > boxRatio) {
    drawH = bounds.h;
    drawW = drawH * imgRatio;
    offsetX = bounds.x - (drawW - bounds.w) * 0.5;
  } else {
    drawW = bounds.w;
    drawH = drawW / imgRatio;
    offsetY = bounds.y - (drawH - bounds.h) * 0.5;
  }

  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
}

function draw2DAtmosphereFallback(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; w: number; h: number },
  atmosphere: AtmosphereMode,
  timeSec: number,
  isAnimated: boolean
) {
  if (atmosphere === 'natural') return;
  ctx.save();
  if (atmosphere === 'golden-dusk') {
    const g = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x, bounds.y + bounds.h);
    g.addColorStop(0, 'rgba(245, 166, 75, 0.24)');
    g.addColorStop(1, 'rgba(184, 96, 36, 0.14)');
    ctx.fillStyle = g;
    ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
  } else if (atmosphere === 'soft-rain') {
    ctx.fillStyle = 'rgba(42, 68, 108, 0.28)';
    ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
    ctx.strokeStyle = 'rgba(210, 228, 248, 0.24)';
    ctx.lineWidth = 1;
    const shift = isAnimated ? (timeSec * 36) % bounds.h : 0;
    for (let i = 0; i < 28; i++) {
      const rx = bounds.x + ((i * 73) % bounds.w);
      const ry = bounds.y + (((i * 97 + shift) % bounds.h));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 18);
      ctx.stroke();
    }
  } else if (atmosphere === 'morning-mist') {
    const g = ctx.createLinearGradient(bounds.x, bounds.y, bounds.x, bounds.y + bounds.h);
    g.addColorStop(0, 'rgba(222, 234, 236, 0.26)');
    g.addColorStop(0.55, 'rgba(214, 228, 226, 0.18)');
    g.addColorStop(1, 'rgba(200, 218, 218, 0.08)');
    ctx.fillStyle = g;
    ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
  } else if (atmosphere === 'quiet-midnight') {
    ctx.fillStyle = 'rgba(14, 24, 52, 0.42)';
    ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
  }
  ctx.restore();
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
    baseGrad.addColorStop(0, '#101B2E');
    baseGrad.addColorStop(0.5, '#162032');
    baseGrad.addColorStop(1, '#1E3354');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    const colors = [
      'rgba(10, 20, 38, 0.55)',
      'rgba(28, 52, 92, 0.42)',
      'rgba(52, 82, 128, 0.25)',
      'rgba(12, 24, 48, 0.5)',
    ];
    for (let i = 0; i < 12; i++) {
      const bx = x + rng() * w;
      const by = y + rng() * h;
      const br = (0.16 + rng() * 0.32) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
      grad.addColorStop(0, colors[i % colors.length]);
      grad.addColorStop(1, 'rgba(16, 27, 46, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (texture === 'amber') {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#D89E5C');
    baseGrad.addColorStop(0.5, '#B87333');
    baseGrad.addColorStop(1, '#9E5C24');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    const washes = [
      'rgba(184, 115, 51, 0.58)',
      'rgba(222, 160, 88, 0.46)',
      'rgba(148, 78, 22, 0.36)',
      'rgba(242, 208, 158, 0.4)',
    ];
    for (let i = 0; i < 12; i++) {
      const bx = x + (0.05 + rng() * 0.9) * w;
      const by = y + (0.05 + rng() * 0.9) * h;
      const br = (0.18 + rng() * 0.35) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      grad.addColorStop(0, washes[i % washes.length]);
      grad.addColorStop(1, 'rgba(216, 158, 92, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (texture === 'cream') {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#F3ECDF');
    baseGrad.addColorStop(0.55, '#EFE7D6');
    baseGrad.addColorStop(1, '#DFD2BC');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);

    for (let i = 0; i < 6; i++) {
      const bx = x + rng() * w;
      const by = y + rng() * h;
      const br = (0.2 + rng() * 0.3) * Math.max(w, h);
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 252, 244, 0.35)' : 'rgba(184, 164, 134, 0.2)');
      grad.addColorStop(1, 'rgba(239, 231, 214, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    baseGrad.addColorStop(0, '#D4D9DF');
    baseGrad.addColorStop(0.5, '#AEB6C0');
    baseGrad.addColorStop(1, '#828B97');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(x, y, w, h);
  }
}

interface LivingFragmentOptions {
  atmosphere: AtmosphereMode;
  isAnimated: boolean;
  timeSec: number;
  tiltX: number;
  tiltY: number;
}

function drawTornFragment(
  ctx: CanvasRenderingContext2D,
  basePoints: Point[],
  fill: { kind: 'texture'; texture: TextureId } | { kind: 'scene'; sceneId: SceneId },
  seed: number,
  options: {
    roughness: number;
    deckleWidth: number;
    shadowBlur: number;
    glowColor?: string;
    glowBlur?: number;
    curledCorner?: boolean;
    living?: LivingFragmentOptions;
  }
) {
  const outerPts = buildTornPolygon(basePoints, seed, options.roughness, 22);
  const innerPts = insetPolygon(outerPts, options.deckleWidth);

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

  const bounds = {
    x: minX,
    y: minY,
    w: Math.max(1, maxX - minX),
    h: Math.max(1, maxY - minY),
  };

  ctx.save();

  // Optional warm amber backlight glow behind the featured piece
  if (options.glowColor && options.glowBlur) {
    ctx.save();
    ctx.shadowColor = options.glowColor;
    ctx.shadowBlur = options.glowBlur;
    ctx.fillStyle = options.glowColor;
    tracePolygon(ctx, outerPts);
    ctx.fill();
    ctx.shadowColor = 'rgba(255, 224, 164, 0.9)';
    ctx.shadowBlur = options.glowBlur * 0.45;
    ctx.fill();
    ctx.restore();
  }

  // Drop shadow + fibrous white/cream torn deckle edge
  ctx.save();
  ctx.shadowColor = 'rgba(6, 12, 24, 0.52)';
  ctx.shadowBlur = options.shadowBlur;
  ctx.shadowOffsetX = options.shadowBlur * 0.14;
  ctx.shadowOffsetY = options.shadowBlur * 0.24;

  const deckleGrad = ctx.createLinearGradient(minX, minY, maxX, maxY);
  deckleGrad.addColorStop(0, '#F7F2E8');
  deckleGrad.addColorStop(0.5, '#EDE5D5');
  deckleGrad.addColorStop(1, '#DDD1BC');
  ctx.fillStyle = deckleGrad;
  tracePolygon(ctx, outerPts);
  ctx.fill();
  ctx.restore();

  // Clipped inner artwork or watercolor paper fill
  ctx.save();
  tracePolygon(ctx, innerPts);
  ctx.clip();

  if (fill.kind === 'scene') {
    const atmosphere = options.living?.atmosphere ?? 'natural';
    const img = getSceneImage(fill.sceneId, atmosphere);
    if (img) {
      if (
        options.living &&
        (options.living.isAnimated || options.living.atmosphere !== 'natural')
      ) {
        const shaderCanvas = livingShaderEngine.renderFrame({
          image: img,
          sceneId: fill.sceneId,
          atmosphere: options.living.atmosphere,
          timeSec: options.living.timeSec,
          isAnimated: options.living.isAnimated,
          tiltX: options.living.tiltX,
          tiltY: options.living.tiltY,
          width: Math.min(900, Math.max(320, Math.round(bounds.w * 1.4))),
          height: Math.min(1200, Math.max(320, Math.round(bounds.h * 1.4))),
        });
        if (shaderCanvas) {
          drawCoverImage(ctx, shaderCanvas, bounds);
        } else {
          drawCoverImage(ctx, img, bounds);
          draw2DAtmosphereFallback(
            ctx,
            bounds,
            options.living.atmosphere,
            options.living.timeSec,
            options.living.isAnimated
          );
        }
      } else {
        drawCoverImage(ctx, img, bounds);
      }
    } else {
      const meta = SCENE_META[fill.sceneId];
      paintTextureFill(ctx, meta?.textureFallback ?? 'amber', bounds, seed);
    }
  } else {
    paintTextureFill(ctx, fill.texture, bounds, seed);
  }

  const grain = getPaperGrainTile();
  if (grain) {
    const pattern = ctx.createPattern(grain, 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = fill.kind === 'scene' ? 0.22 : 0.45;
      ctx.fillStyle = pattern;
      ctx.fillRect(minX, minY, bounds.w, bounds.h);
      ctx.restore();
    }
  }
  ctx.restore();

  // Subtle fibrous highlight stroke along torn edge
  ctx.save();
  tracePolygon(ctx, outerPts);
  ctx.strokeStyle = 'rgba(255, 251, 242, 0.48)';
  ctx.lineWidth = Math.max(0.8, options.deckleWidth * 0.18);
  ctx.stroke();
  ctx.restore();

  // Gently curled bottom-right torn corner on interactive focal piece (Figures 1 & 4)
  if (options.curledCorner) {
    const curlSize = Math.min(bounds.w, bounds.h) * 0.21;
    const cx = maxX - options.deckleWidth * 0.7;
    const cy = maxY - options.deckleWidth * 0.7;

    ctx.save();
    // Cast shadow underneath the curled flap
    ctx.beginPath();
    ctx.moveTo(cx - curlSize * 1.1, cy);
    ctx.quadraticCurveTo(cx - curlSize * 0.25, cy - curlSize * 0.12, cx, cy - curlSize * 1.05);
    ctx.lineTo(cx + curlSize * 0.1, cy + curlSize * 0.1);
    ctx.closePath();
    ctx.fillStyle = 'rgba(8, 12, 20, 0.36)';
    ctx.filter = 'blur(4px)';
    ctx.fill();
    ctx.filter = 'none';

    // Warm cream curled underside flap
    ctx.beginPath();
    ctx.moveTo(cx - curlSize, cy - curlSize * 0.04);
    ctx.quadraticCurveTo(cx - curlSize * 0.32, cy - curlSize * 0.55, cx - curlSize * 0.06, cy - curlSize);
    ctx.quadraticCurveTo(cx - curlSize * 0.62, cy - curlSize * 0.72, cx - curlSize, cy - curlSize * 0.04);
    ctx.closePath();
    const curlGrad = ctx.createLinearGradient(cx - curlSize, cy, cx, cy - curlSize);
    curlGrad.addColorStop(0, '#E8DAC2');
    curlGrad.addColorStop(0.55, '#FBF6EC');
    curlGrad.addColorStop(1, '#D5C3A5');
    ctx.fillStyle = curlGrad;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = -3;
    ctx.shadowOffsetY = -3;
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export interface FocalBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getFocalPieceBounds(width: number, height: number): FocalBounds {
  const isPortrait = height > width * 1.05;
  if (isPortrait) {
    return {
      x: width * 0.14,
      y: height * 0.16,
      w: width * 0.52,
      h: height * 0.32,
    };
  }
  return {
    x: width * 0.165,
    y: height * 0.23,
    w: width * 0.235,
    h: height * 0.54,
  };
}

export interface CollageRenderOptions {
  patches: CanvasPatch[];
  /** Number of patches to render (for World Canvas evolution scrubbing) */
  stageCount?: number;
  /** Optional override for the featured focal scene (e.g., User's piece in World Canvas mode) */
  focalSceneOverride?: SceneId;
  /** Preview scene/texture inside the glowing void during Phase 3 (PATCHING) */
  previewScene?: SceneId | null;
  /** Whether the focal piece is currently torn out (Void state in TEARING / PATCHING) */
  isCutoutVoid?: boolean;
  /** Show subtle curled bottom-right corner on the focal piece */
  showCurledCorner?: boolean;
  /** Extra warm amber pulse (e.g., Demo Mode Step 1 or Void pulsing) */
  pulsePhase?: number;
  /** Optional editorial caption rendered inside the dark indigo center patch */
  centerCaption?: string;
  /** Whether subtle living GLSL motion + 2.5D parallax is active */
  isAnimated?: boolean;
  /** Current Atmosphere Engine lighting & weather mode */
  atmosphere?: AtmosphereMode;
  /** Accumulated jump-free animation clock in seconds */
  timeSec?: number;
  /** 2.5D parallax tilt X (radians) */
  tiltX?: number;
  /** 2.5D parallax tilt Y (radians) */
  tiltY?: number;
}

const SURROUNDING_ROTATIONS: SceneId[][] = [
  // Stage 1 (HK)
  ['hk-namsangwai', 'hokkaido-snow', 'starry-sea', 'mediterranean-terrace', 'european-hills', 'lisbon-tram'],
  // Stage 2 (Tokyo)
  ['mediterranean-terrace', 'tokyo-rain-alley', 'lisbon-tram', 'hk-namsangwai', 'starry-sea', 'european-hills'],
  // Stage 3 (London)
  ['mediterranean-terrace', 'hokkaido-snow', 'lisbon-tram', 'tokyo-rain-alley', 'hk-namsangwai', 'starry-sea'],
  // Stage 4 (Now)
  ['hk-namsangwai', 'hokkaido-snow', 'lisbon-tram', 'tokyo-rain-alley', 'european-hills', 'starry-sea'],
];

export function renderHybridCollage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: CollageRenderOptions
) {
  const {
    patches,
    stageCount,
    focalSceneOverride,
    previewScene = null,
    isCutoutVoid = false,
    showCurledCorner = true,
    pulsePhase = 0,
    isAnimated = true,
    atmosphere = 'natural',
    timeSec = 0,
    tiltX = 0,
    tiltY = 0,
  } = opts;

  const activeCount = Math.max(1, Math.min(patches.length, stageCount ?? patches.length));
  const activePatches = patches.slice(0, activeCount);
  const latestPatch = activePatches[activePatches.length - 1];
  const baseSeed = (latestPatch?.seed ?? 417) + activeCount * 19;

  const isPortrait = height > width * 1.05;
  const scaleRef = Math.min(width, height);
  const roughness = Math.max(4, scaleRef * 0.013);
  const deckle = Math.max(4, scaleRef * 0.012);

  // Pick surrounding 6 global scenes for current evolution stage
  const stageIdx = Math.min(SURROUNDING_ROTATIONS.length - 1, Math.max(0, activeCount - 1));
  const [
    topLeftScene,
    topCenterScene,
    topRightScene,
    bottomLeftScene,
    bottomMidScene,
    bottomRightScene,
  ] = SURROUNDING_ROTATIONS[stageIdx];

  ctx.clearRect(0, 0, width, height);

  // 1. Base Deep Indigo Cotton Paper Backdrop (#162032)
  paintTextureFill(ctx, 'indigo', { x: 0, y: 0, w: width, h: height }, baseSeed + 11);

  // 2. Background V2 Torn-Paper Bridging Strips (Indigo + Burnt Amber + Cream)
  // Vertical burnt-amber watercolor column between top-left & top-center
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.34 : 0.34), y: -height * 0.04 },
      { x: width * (isPortrait ? 0.56 : 0.49), y: -height * 0.04 },
      { x: width * (isPortrait ? 0.52 : 0.47), y: height * 0.44 },
      { x: width * (isPortrait ? 0.32 : 0.35), y: height * 0.42 },
    ],
    { kind: 'texture', texture: 'amber' },
    baseSeed + 111,
    { roughness, deckleWidth: deckle, shadowBlur: scaleRef * 0.028 }
  );

  // Bottom-left warm cream/amber wash strip behind audio dock
  drawTornFragment(
    ctx,
    [
      { x: -width * 0.04, y: height * 0.64 },
      { x: width * (isPortrait ? 0.44 : 0.29), y: height * 0.62 },
      { x: width * (isPortrait ? 0.46 : 0.31), y: height * 1.05 },
      { x: -width * 0.04, y: height * 1.05 },
    ],
    { kind: 'texture', texture: 'amber' },
    baseSeed + 112,
    { roughness, deckleWidth: deckle, shadowBlur: scaleRef * 0.026 }
  );

  // Bottom-center burnt amber vertical bridging strip
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.44 : 0.49), y: height * 0.58 },
      { x: width * (isPortrait ? 0.62 : 0.59), y: height * 0.58 },
      { x: width * (isPortrait ? 0.6 : 0.58), y: height * 1.05 },
      { x: width * (isPortrait ? 0.42 : 0.48), y: height * 1.05 },
    ],
    { kind: 'texture', texture: 'amber' },
    baseSeed + 113,
    { roughness, deckleWidth: deckle, shadowBlur: scaleRef * 0.025 }
  );

  // 3. Six Hand-Painted Global Watercolor Scenes (matching Figures 1 & 4)
  // 3A. Top-Left: Sunlit Mediterranean Coastal Terrace
  drawTornFragment(
    ctx,
    [
      { x: -width * 0.04, y: -height * 0.04 },
      { x: width * (isPortrait ? 0.58 : 0.285), y: -height * 0.04 },
      { x: width * (isPortrait ? 0.54 : 0.265), y: height * (isPortrait ? 0.32 : 0.49) },
      { x: -width * 0.04, y: height * (isPortrait ? 0.34 : 0.47) },
    ],
    { kind: 'scene', sceneId: topLeftScene },
    baseSeed + 201,
    { roughness, deckleWidth: deckle * 1.15, shadowBlur: scaleRef * 0.038 }
  );

  // 3B. Top-Center: Snowy Hokkaido Dawn Cabin
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.48 : 0.465), y: -height * 0.04 },
      { x: width * (isPortrait ? 1.04 : 0.805), y: -height * 0.04 },
      { x: width * (isPortrait ? 1.04 : 0.785), y: height * (isPortrait ? 0.34 : 0.41) },
      { x: width * (isPortrait ? 0.46 : 0.475), y: height * (isPortrait ? 0.32 : 0.41) },
    ],
    { kind: 'scene', sceneId: topCenterScene },
    baseSeed + 202,
    { roughness, deckleWidth: deckle * 1.15, shadowBlur: scaleRef * 0.038 }
  );

  // 3C. Top-Right: Golden Hour Lisbon Tram
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.62 : 0.775), y: -height * 0.04 },
      { x: width * 1.05, y: -height * 0.04 },
      { x: width * 1.05, y: height * (isPortrait ? 0.52 : 0.54) },
      { x: width * (isPortrait ? 0.64 : 0.77), y: height * (isPortrait ? 0.5 : 0.53) },
    ],
    { kind: 'scene', sceneId: topRightScene },
    baseSeed + 203,
    { roughness, deckleWidth: deckle * 1.15, shadowBlur: scaleRef * 0.04 }
  );

  // 3D. Bottom-Center-Left: Rainy Lantern Alley (Tokyo / HK)
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.02 : 0.31), y: height * (isPortrait ? 0.62 : 0.6) },
      { x: width * (isPortrait ? 0.56 : 0.52), y: height * (isPortrait ? 0.62 : 0.6) },
      { x: width * (isPortrait ? 0.54 : 0.51), y: height * 1.05 },
      { x: width * (isPortrait ? 0.02 : 0.32), y: height * 1.05 },
    ],
    { kind: 'scene', sceneId: bottomLeftScene },
    baseSeed + 204,
    { roughness, deckleWidth: deckle * 1.1, shadowBlur: scaleRef * 0.036 }
  );

  // 3E. Bottom-Center-Right: Sunlit European Green Hills
  drawTornFragment(
    ctx,
    [
      { x: width * (isPortrait ? 0.48 : 0.565), y: height * (isPortrait ? 0.64 : 0.55) },
      { x: width * (isPortrait ? 1.04 : 0.815), y: height * (isPortrait ? 0.64 : 0.55) },
      { x: width * (isPortrait ? 1.04 : 0.805), y: height * 1.05 },
      { x: width * (isPortrait ? 0.48 : 0.575), y: height * 1.05 },
    ],
    { kind: 'scene', sceneId: bottomMidScene },
    baseSeed + 205,
    { roughness, deckleWidth: deckle * 1.1, shadowBlur: scaleRef * 0.036 }
  );

  // 3F. Bottom-Right: Starry Midnight Crescent Moon Sea
  if (!isPortrait) {
    drawTornFragment(
      ctx,
      [
        { x: width * 0.795, y: height * 0.6 },
        { x: width * 1.05, y: height * 0.6 },
        { x: width * 1.05, y: height * 1.05 },
        { x: width * 0.79, y: height * 1.05 },
      ],
      { kind: 'scene', sceneId: bottomRightScene },
      baseSeed + 206,
      { roughness, deckleWidth: deckle * 1.1, shadowBlur: scaleRef * 0.038 }
    );
  }

  // 4. Mid-Right Warm Cream Parchment Torn Strip (overlap between Lisbon Tram & Starry Sea)
  if (!isPortrait) {
    drawTornFragment(
      ctx,
      [
        { x: width * 0.73, y: height * 0.46 },
        { x: width * 1.04, y: height * 0.51 },
        { x: width * 1.04, y: height * 0.64 },
        { x: width * 0.735, y: height * 0.61 },
      ],
      { kind: 'texture', texture: 'cream' },
      baseSeed + 301,
      { roughness: roughness * 0.9, deckleWidth: deckle * 0.95, shadowBlur: scaleRef * 0.032 }
    );
  }

  // 5. High-Contrast Deep Midnight Indigo Center Torn-Paper Patch (Anchor for White Serif Quote)
  const capX = width * (isPortrait ? 0.08 : 0.375);
  const capY = height * (isPortrait ? 0.50 : 0.375);
  const capW = width * (isPortrait ? 0.84 : 0.28);
  const capH = height * (isPortrait ? 0.14 : 0.255);
  drawTornFragment(
    ctx,
    [
      { x: capX, y: capY + capH * 0.08 },
      { x: capX + capW, y: capY },
      { x: capX + capW * 0.99, y: capY + capH * 0.94 },
      { x: capX + capW * 0.01, y: capY + capH },
    ],
    { kind: 'texture', texture: 'indigo' },
    baseSeed + 404,
    { roughness: roughness * 0.95, deckleWidth: deckle * 1.05, shadowBlur: scaleRef * 0.04 }
  );

  // 6. Interactive Featured Focal Piece (Left-Center, Sunlit Window by default)
  const focal = getFocalPieceBounds(width, height);
  const focalPts: Point[] = [
    { x: focal.x, y: focal.y + focal.h * 0.03 },
    { x: focal.x + focal.w * 0.97, y: focal.y },
    { x: focal.x + focal.w, y: focal.y + focal.h * 0.96 },
    { x: focal.x + focal.w * 0.02, y: focal.y + focal.h },
  ];

  const glowCx = focal.x + focal.w * 0.5;
  const glowCy = focal.y + focal.h * 0.5;
  const glowR = Math.max(focal.w, focal.h) * (0.95 + Math.sin(pulsePhase) * 0.06);
  const glowGrad = ctx.createRadialGradient(glowCx, glowCy, glowR * 0.18, glowCx, glowCy, glowR);
  glowGrad.addColorStop(0, isCutoutVoid ? 'rgba(255, 212, 134, 0.95)' : 'rgba(255, 206, 126, 0.78)');
  glowGrad.addColorStop(0.55, 'rgba(245, 166, 75, 0.32)');
  glowGrad.addColorStop(1, 'rgba(245, 166, 75, 0)');
  ctx.save();
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(glowCx, glowCy, glowR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (isCutoutVoid && !previewScene) {
    // Glowing torn-edge Void waiting to be patched (Phase 2 / Phase 3)
    const voidPts = buildTornPolygon(focalPts, baseSeed + 888, roughness * 0.85, 22);
    ctx.save();
    ctx.shadowColor = 'rgba(245, 166, 75, 0.95)';
    ctx.shadowBlur = scaleRef * 0.055;
    const voidGrad = ctx.createRadialGradient(glowCx, glowCy, 8, glowCx, glowCy, Math.max(focal.w, focal.h) * 0.72);
    voidGrad.addColorStop(0, 'rgba(255, 232, 184, 0.92)');
    voidGrad.addColorStop(0.52, 'rgba(232, 154, 60, 0.52)');
    voidGrad.addColorStop(1, 'rgba(20, 24, 32, 0.76)');
    ctx.fillStyle = voidGrad;
    tracePolygon(ctx, voidPts);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 238, 198, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  } else {
    const activeScene: SceneId =
      previewScene ?? focalSceneOverride ?? latestPatch?.sceneId ?? 'hk-yuenlong-lrt';
    const meta = SCENE_META[activeScene];
    const fill =
      meta?.kind === 'torn_paper_bridge'
        ? ({ kind: 'texture', texture: meta.textureFallback } as const)
        : ({ kind: 'scene', sceneId: activeScene } as const);

    drawTornFragment(ctx, focalPts, fill, baseSeed + 888, {
      roughness: roughness * 0.85,
      deckleWidth: deckle * 1.15,
      shadowBlur: scaleRef * 0.044,
      glowColor: 'rgba(245, 166, 75, 0.76)',
      glowBlur: scaleRef * 0.04,
      curledCorner: showCurledCorner && !previewScene,
      living: {
        atmosphere,
        isAnimated,
        timeSec,
        tiltX,
        tiltY,
      },
    });
  }
}

/**
 * Renders a Personal Visual Diary framed piece (Figure 3):
 * Selected hand-painted scene mounted on V2 deep-indigo & burnt-amber torn-paper backing.
 */
export function renderDiaryArtworkCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneId: SceneId,
  seed: number,
  living?: LivingFragmentOptions
) {
  const scaleRef = Math.min(width, height);
  const roughness = Math.max(3.5, scaleRef * 0.015);
  const deckle = Math.max(3.5, scaleRef * 0.013);

  ctx.clearRect(0, 0, width, height);

  // Deep indigo & burnt amber torn-paper backing matching Figure 3
  paintTextureFill(ctx, 'indigo', { x: 0, y: 0, w: width, h: height }, seed + 13);

  drawTornFragment(
    ctx,
    [
      { x: width * 0.72, y: -height * 0.04 },
      { x: width * 1.05, y: -height * 0.04 },
      { x: width * 1.05, y: height * 0.72 },
      { x: width * 0.76, y: height * 0.68 },
    ],
    { kind: 'texture', texture: 'amber' },
    seed + 31,
    { roughness, deckleWidth: deckle, shadowBlur: scaleRef * 0.03 }
  );

  drawTornFragment(
    ctx,
    [
      { x: -width * 0.04, y: height * 0.56 },
      { x: width * 0.24, y: height * 0.62 },
      { x: width * 0.22, y: height * 1.05 },
      { x: -width * 0.04, y: height * 1.05 },
    ],
    { kind: 'texture', texture: 'amber' },
    seed + 47,
    { roughness, deckleWidth: deckle, shadowBlur: scaleRef * 0.028 }
  );

  // Centered collected hand-painted scene with crisp torn deckle edges
  const padX = width * 0.14;
  const padY = height * 0.03;
  const meta = SCENE_META[sceneId];
  const fill =
    meta?.kind === 'torn_paper_bridge'
      ? ({ kind: 'texture', texture: meta.textureFallback } as const)
      : ({ kind: 'scene', sceneId } as const);

  drawTornFragment(
    ctx,
    [
      { x: padX, y: padY },
      { x: width - padX, y: padY + height * 0.01 },
      { x: width - padX * 0.94, y: height - padY },
      { x: padX * 1.04, y: height - padY },
    ],
    fill,
    seed + 99,
    {
      roughness: roughness * 0.95,
      deckleWidth: deckle * 1.25,
      shadowBlur: scaleRef * 0.042,
      living,
    }
  );
}

function drawKeepsakeOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: {
    sceneId: SceneId;
    username?: string;
    artistCredit: string;
    caption?: string;
    mode: 'wallpaper' | 'story';
  }
) {
  const scale = width / 1080;
  const userText = params.caption?.trim();
  const handle = params.username?.trim();
  const displayHandle = handle
    ? handle.startsWith('@')
      ? handle
      : `@${handle}`
    : '';
  const imageLocation = SCENE_META[params.sceneId]?.location || '';

  // Subtle bottom gradient vignette for crisp text & watermark readability
  const vigTop = userText ? height * 0.54 : height * 0.68;
  const vig = ctx.createLinearGradient(0, vigTop, 0, height);
  vig.addColorStop(0, 'rgba(12, 16, 22, 0)');
  vig.addColorStop(0.55, 'rgba(12, 16, 22, 0.56)');
  vig.addColorStop(1, 'rgba(12, 16, 22, 0.90)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, vigTop, width, height - vigTop);

  ctx.textAlign = 'center';

  // Render user's personal saved thought on BOTH Static PNG and Animated Video when present
  if (userText) {
    ctx.save();
    ctx.font = `400 ${Math.round(48 * scale)}px Georgia, "Newsreader", "PingFang HK", "Noto Serif TC", serif`;
    ctx.fillStyle = 'rgba(252, 248, 240, 0.97)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 22 * scale;

    const maxLineW = width * 0.78;
    const paragraphs = userText.split(/\r?\n/);
    const lines: string[] = [];

    for (const para of paragraphs) {
      const trimmedPara = para.trim();
      if (!trimmedPara) continue;
      // Support both space-separated languages and CJK (Chinese/Japanese) wrapping
      const tokens = trimmedPara.includes(' ')
        ? trimmedPara.split(' ')
        : Array.from(trimmedPara);
      const joiner = trimmedPara.includes(' ') ? ' ' : '';
      let current = '';
      for (const tok of tokens) {
        const test = current ? `${current}${joiner}${tok}` : tok;
        if (ctx.measureText(test).width > maxLineW && current) {
          lines.push(current);
          current = tok;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
    }

    const displayLines = lines.slice(0, 4);
    const lineH = 64 * scale;
    const baseBottomY = height - (displayHandle ? 236 : 200) * scale;
    const startY = baseBottomY - (displayLines.length - 1) * lineH;
    displayLines.forEach((line, idx) => {
      const decorated =
        displayLines.length === 1
          ? `“${line}”`
          : idx === 0
          ? `“${line}`
          : idx === displayLines.length - 1
          ? `${line}”`
          : line;
      ctx.fillText(decorated, width / 2, startY + idx * lineH);
    });
    ctx.restore();
  }

  const shortArtist = params.artistCredit.split('—')[0].trim();
  const metaLine = [imageLocation, shortArtist].filter(Boolean).join(' · ');

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10 * scale;

  // Username attribution (who shared this thought piece)
  if (displayHandle) {
    ctx.font = `600 ${Math.round(31 * scale)}px Inter, system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(255, 229, 190, 0.96)';
    ctx.fillText(displayHandle, width / 2, height - 158 * scale);
  }

  // Image location & artist sound credit
  ctx.font = `400 ${Math.round(25 * scale)}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(232, 226, 216, 0.78)';
  ctx.fillText(metaLine, width / 2, height - 112 * scale);

  // Subtle editorial App Name watermark at the very bottom
  ctx.font = `600 ${Math.round(23 * scale)}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(248, 244, 236, 0.52)';
  ctx.fillText('C A N V A S', width / 2, height - 60 * scale);
  ctx.restore();
}

export type ExportAspectRatio = '9:16' | '3:4';

export async function renderKeepsakeBlob(params: {
  sceneId: SceneId;
  atmosphere?: AtmosphereMode;
  aspectRatio?: ExportAspectRatio;
  seed?: number;
  username?: string;
  artistCredit: string;
  caption?: string;
  mode: 'wallpaper' | 'story';
}): Promise<Blob> {
  const atmosphere = params.atmosphere ?? 'natural';
  const ratio = params.aspectRatio ?? '9:16';
  await loadSceneImageAsync(params.sceneId, atmosphere);

  const width = 1080;
  const height = ratio === '3:4' ? 1440 : 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  renderDiaryArtworkCard(ctx, width, height, params.sceneId, params.seed ?? 417, {
    atmosphere,
    isAnimated: false,
    timeSec: 0,
    tiltX: 0,
    tiltY: 0,
  });

  drawKeepsakeOverlay(ctx, width, height, params);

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

/**
 * Exports a calm, subtle 30-second animated video (9:16 or 3:4) with live muxed stem audio,
 * GLSL living motion, Atmosphere Engine weather, and slow 2.5D breathing parallax.
 */
export async function renderAnimatedKeepsakeBlob(params: {
  sceneId: SceneId;
  atmosphere?: AtmosphereMode;
  aspectRatio?: ExportAspectRatio;
  seed?: number;
  username?: string;
  artistCredit: string;
  caption?: string;
  mode: 'wallpaper' | 'story';
  durationMs?: number;
  audioStream?: MediaStream | null;
  signal?: AbortSignal;
  onProgress?: (pct: number, elapsedSec: number) => void;
}): Promise<{ blob: Blob; extension: string; mimeType: string }> {
  const atmosphere = params.atmosphere ?? 'natural';
  const ratio = params.aspectRatio ?? '9:16';
  await loadSceneImageAsync(params.sceneId, atmosphere);

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Animated video export is not supported in this browser.');
  }

  const width = 720;
  const height = ratio === '3:4' ? 960 : 1280;
  const durationMs = params.durationMs ?? 30000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const videoStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (params.audioStream) {
    params.audioStream.getAudioTracks().forEach((t) => tracks.push(t));
  }
  const combinedStream = new MediaStream(tracks);

  const hasAudio = tracks.some((t) => t.kind === 'audio');
  const candidateTypes = hasAudio
    ? [
        { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
        { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mime: 'video/webm', ext: 'webm' },
      ]
    : [
        { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
        { mime: 'video/webm;codecs=vp9', ext: 'webm' },
        { mime: 'video/webm;codecs=vp8', ext: 'webm' },
        { mime: 'video/webm', ext: 'webm' },
      ];
  const chosen =
    candidateTypes.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? {
      mime: '',
      ext: 'webm',
    };

  const recorder = chosen.mime
    ? new MediaRecorder(combinedStream, {
        mimeType: chosen.mime,
        videoBitsPerSecond: 4_000_000,
        audioBitsPerSecond: 128_000,
      })
    : new MediaRecorder(combinedStream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    let cancelled = false;
    const onAbort = () => {
      cancelled = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      reject(new Error('Export cancelled'));
    };
    params.signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      params.signal?.removeEventListener('abort', onAbort);
      reject(new Error('Failed to record animated video'));
    };
    recorder.onstop = () => {
      params.signal?.removeEventListener('abort', onAbort);
      if (cancelled) return;
      const mimeType = chosen.mime || 'video/webm';
      resolve({
        blob: new Blob(chunks, { type: mimeType }),
        extension: chosen.ext,
        mimeType,
      });
    };

    recorder.start(250);
    const startMs = performance.now();

    const step = (now: number) => {
      if (cancelled) return;
      const elapsedMs = now - startMs;
      const progress = Math.min(1, elapsedMs / durationMs);
      const timeSec = elapsedMs / 1000;
      // Gentle slow breathing 2.5D parallax sweep over the 30s video
      const angle = progress * Math.PI * 2 * 2; // 2 calm full breaths over 30s
      const tiltX = Math.sin(angle) * 0.2;
      const tiltY = Math.cos(angle) * 0.25;

      renderDiaryArtworkCard(ctx, width, height, params.sceneId, params.seed ?? 417, {
        atmosphere,
        isAnimated: true,
        timeSec,
        tiltX,
        tiltY,
      });
      drawKeepsakeOverlay(ctx, width, height, params);
      params.onProgress?.(Math.round(progress * 100), Math.min(Math.round(timeSec), Math.round(durationMs / 1000)));

      if (elapsedMs < durationMs) {
        requestAnimationFrame(step);
      } else if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };

    requestAnimationFrame(step);
  });
}
