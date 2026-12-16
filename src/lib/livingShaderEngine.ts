import { AtmosphereMode, SceneId } from './types';

/**
 * Per-scene subtle motion profile so each watercolor painting breathes organically:
 * - horizonY: normalized Y (0 = bottom in WebGL UV, 1 = top) separating water/ground from sky
 * - waterWeight: 0..1 strength of shoreline-masked ripples below horizonY
 * - foliageWeight: 0..1 strength of slow overhanging leaf/reed breeze
 * - skyWeight: 0..1 strength of dual-phase cloud/sky flow advection
 * - sunPos: [x, y] normalized WebGL UV for gentle golden sunbeams
 */
export interface SceneMotionProfile {
  horizonY: number;
  waterWeight: number;
  foliageWeight: number;
  skyWeight: number;
  sunPos: [number, number];
}

export const SCENE_MOTION_PROFILES: Record<SceneId, SceneMotionProfile> = {
  'hk-yuenlong-lrt': {
    horizonY: 0.34, // wet street reflections in bottom third
    waterWeight: 0.42,
    foliageWeight: 0.72, // banyan canopy top-left & right
    skyWeight: 0.85,
    sunPos: [0.36, 0.64],
  },
  'hk-namsangwai': {
    horizonY: 0.46, // calm glassy wetland river below center
    waterWeight: 0.92,
    foliageWeight: 0.85, // overhanging cypress/eucalyptus + golden reeds
    skyWeight: 0.88,
    sunPos: [0.52, 0.56],
  },
  'hk-harbour-dusk': {
    horizonY: 0.42,
    waterWeight: 0.88,
    foliageWeight: 0.15,
    skyWeight: 0.9,
    sunPos: [0.56, 0.58],
  },
  'hk-tram-rain': {
    horizonY: 0.3,
    waterWeight: 0.48,
    foliageWeight: 0.25,
    skyWeight: 0.65,
    sunPos: [0.5, 0.72],
  },
  'hk-peak-mist': {
    horizonY: 0.38,
    waterWeight: 0.35,
    foliageWeight: 0.78,
    skyWeight: 0.95,
    sunPos: [0.62, 0.68],
  },
  'hk-shek-o': {
    horizonY: 0.44,
    waterWeight: 0.85,
    foliageWeight: 0.55,
    skyWeight: 0.85,
    sunPos: [0.72, 0.76],
  },
  'window-sea': {
    horizonY: 0.48,
    waterWeight: 0.82,
    foliageWeight: 0.3,
    skyWeight: 0.82,
    sunPos: [0.65, 0.72],
  },
  'mediterranean-terrace': {
    horizonY: 0.46,
    waterWeight: 0.75,
    foliageWeight: 0.6,
    skyWeight: 0.8,
    sunPos: [0.74, 0.78],
  },
  'hokkaido-snow': {
    horizonY: 0.4,
    waterWeight: 0.15,
    foliageWeight: 0.65,
    skyWeight: 0.9,
    sunPos: [0.48, 0.7],
  },
  'lisbon-tram': {
    horizonY: 0.26,
    waterWeight: 0.2,
    foliageWeight: 0.35,
    skyWeight: 0.78,
    sunPos: [0.7, 0.74],
  },
  'tokyo-rain-alley': {
    horizonY: 0.28,
    waterWeight: 0.52,
    foliageWeight: 0.2,
    skyWeight: 0.6,
    sunPos: [0.5, 0.65],
  },
  'european-hills': {
    horizonY: 0.52,
    waterWeight: 0.18,
    foliageWeight: 0.88,
    skyWeight: 0.92,
    sunPos: [0.68, 0.76],
  },
  'starry-sea': {
    horizonY: 0.46,
    waterWeight: 0.92,
    foliageWeight: 0.1,
    skyWeight: 0.82,
    sunPos: [0.62, 0.76],
  },
  'amber-paper': {
    horizonY: 0.45,
    waterWeight: 0.15,
    foliageWeight: 0.2,
    skyWeight: 0.6,
    sunPos: [0.5, 0.6],
  },
};

const ATMOSPHERE_INDEX: Record<AtmosphereMode, number> = {
  natural: 0,
  'golden-dusk': 1,
  'soft-rain': 2,
  'morning-mist': 3,
  'quiet-midnight': 4,
};

// Vertex shader: full-quad with tiny overscan so gentle UV breathing never clips edges
const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Subtle, Slow Watercolor Living Motion + Atmosphere Fragment Shader
 * Ported from motion-logic-handover.md with:
 * - Zero contour glow (pure organic watercolor paper aesthetic)
 * - Slow, calm, meditative pacing across all recipes (no fast jitter)
 * - Dual-phase flow-map advection (Recipe 1) for sky/clouds/mist
 * - Subtle foliage breeze (Recipe 3)
 * - Shoreline-masked perspective water ripples (Recipe 4)
 * - Gentle breathing sunbeams (Recipe 5)
 * - Real-time Atmosphere Engine weather & lighting presets
 */
const FRAG_SRC = `
precision mediump float;

uniform sampler2D uMap;
uniform float uTime;
uniform vec2 uTilt;
uniform float uHorizonY;
uniform float uWaterWeight;
uniform float uFoliageWeight;
uniform float uSkyWeight;
uniform vec2 uSunPos;
uniform float uAtmosphere; // 0=natural, 1=golden-dusk, 2=soft-rain, 3=morning-mist, 4=quiet-midnight
uniform float uMotionEnabled; // 0.0 = static, 1.0 = subtle living motion

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = p * 2.04 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

// Recipe 1: Seamless Dual-Phase Flow-Map Advection (zero stretching)
vec4 sampleFlow(sampler2D map, vec2 baseUv, vec2 flowDir, float time, float cycleRate) {
  float p0 = fract(time * cycleRate);
  float p1 = fract(time * cycleRate + 0.5);
  float blend = abs(2.0 * p0 - 1.0);
  vec2 uvA = clamp(baseUv - flowDir * (p0 - 0.5), 0.002, 0.998);
  vec2 uvB = clamp(baseUv - flowDir * (p1 - 0.5), 0.002, 0.998);
  return mix(texture2D(map, uvA), texture2D(map, uvB), blend);
}

void main() {
  // Subtle overscan (4.5%) + mirrored-safe clamping so 2.5D tilt never shows black borders
  vec2 baseUv = (vUv - 0.5) * 0.955 + 0.5;
  float t = uTime * uMotionEnabled;

  // True 2.5D multi-depth parallax projection (Far sky -> Midground -> Near foreground/canopy)
  // Foreground (bottom & overhanging edges) shifts more than distant horizon/sky
  float fgGround = smoothstep(uHorizonY + 0.06, 0.0, vUv.y);
  float fgCanopy = smoothstep(uHorizonY + 0.15, 0.98, vUv.y) * smoothstep(0.18, 0.52, abs(vUv.x - 0.5)) * uFoliageWeight;
  float depthLayer = clamp(0.16 + fgGround * 0.62 + fgCanopy * 0.42, 0.12, 1.0);
  // Perspective parallax shift scaled gently for calm watercolor feel
  vec2 parallaxOffset = vec2(uTilt.y, -uTilt.x) * (depthLayer - 0.42) * 0.055 * uMotionEnabled;
  vec2 uv = baseUv + parallaxOffset;

  vec3 extraLight = vec3(0.0);

  // Recipe 3: Slow, subtle foliage & overhanging canopy breeze
  if (uMotionEnabled > 0.5 && uFoliageWeight > 0.01) {
    float topMask = smoothstep(uHorizonY - 0.04, uHorizonY + 0.32, uv.y);
    float sideMask = 1.0 - smoothstep(0.12, 0.58, abs(uv.x - 0.5));
    float foliageMask = clamp(topMask * 0.72 + (1.0 - sideMask) * 0.35, 0.0, 1.0) * uFoliageWeight;

    float slowGust = sin(t * 0.42 + uv.x * 2.4 + uv.y * 1.4);
    float fineRustle = sin(t * 0.95 + uv.x * 9.0 + uv.y * 7.5) * 0.22;
    float anchor = smoothstep(0.0, 0.38, min(uv.x, 1.0 - uv.x)) * 0.65 + 0.35;

    uv.x += (slowGust * 0.0028 + fineRustle * 0.0009) * anchor * foliageMask;
    uv.y += cos(t * 0.38 + uv.x * 2.8) * 0.0014 * anchor * foliageMask;
  }

  // Recipe 4: Shoreline-masked subtle water ripples (slower, restrained crest)
  float rainRippleBoost = (uAtmosphere > 1.5 && uAtmosphere < 2.5) ? 0.32 : 0.0;
  float effectiveWater = clamp(uWaterWeight + rainRippleBoost, 0.0, 1.0);
  if (uMotionEnabled > 0.5 && effectiveWater > 0.01) {
    float waterMask = smoothstep(uHorizonY + 0.018, uHorizonY - 0.025, uv.y) * effectiveWater;
    if (waterMask > 0.001) {
      float depthF = mix(1.55, 0.65, clamp(uv.y / max(0.08, uHorizonY), 0.0, 1.0));
      float w1 = sin(uv.y * 46.0 * depthF - t * 0.68 + uv.x * 7.5);
      float w2 = sin(uv.y * 84.0 * depthF - t * 0.92 - uv.x * 11.0);
      float w3 = sin(uv.x * 20.0 + t * 0.44 + uv.y * 26.0);

      uv.x += (w1 * 0.0022 + w2 * 0.0010) * waterMask;
      uv.y += (w2 * 0.0008 + w3 * 0.0006) * waterMask;

      float crest = smoothstep(0.62, 1.0, w1 * 0.6 + w2 * 0.4);
      extraLight += vec3(0.68, 0.78, 0.88) * crest * waterMask * 0.024;
    }
  }

  // Recipe 1: Seamless Dual-Phase Flow-Map Advection for slow drifting sky & clouds
  vec4 baseTex;
  float skyMask = smoothstep(uHorizonY + 0.04, uHorizonY + 0.38, uv.y) * uSkyWeight;
  if (uMotionEnabled > 0.5 && skyMask > 0.01) {
    vec2 flowDir = vec2(0.026, 0.004) * skyMask;
    baseTex = sampleFlow(uMap, uv, flowDir, t, 0.085);
  } else {
    baseTex = texture2D(uMap, clamp(uv, 0.002, 0.998));
  }

  vec3 col = baseTex.rgb + extraLight;

  // --- Atmosphere Engine Color Grading & Slow Weather Effects (NO contour glow) ---

  // 1 = Golden Dusk: warm twilight wash + subtle slow breathing sunbeams (Recipe 5)
  if (uAtmosphere > 0.5 && uAtmosphere < 1.5) {
    col = mix(col, col * vec3(1.12, 0.98, 0.84) + vec3(0.055, 0.022, 0.0), 0.58);
    vec2 d = vUv - uSunPos;
    float dist = length(d);
    float ang = atan(d.y, d.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 6.0 + t * 0.08), 3.0) * 0.55
               + pow(0.5 + 0.5 * sin(ang * 11.0 - t * 0.06), 4.0) * 0.45;
    float breath = 0.08 + 0.03 * sin(t * 0.35);
    col += vec3(1.0, 0.76, 0.44) * rays * exp(-dist * 3.0) * 0.12;
    col += vec3(1.0, 0.86, 0.64) * exp(-dist * 3.6) * breath;
  }

  // 2 = Soft Rain: cool slate-blue atmosphere + ultra-slow soft rain streaks
  if (uAtmosphere > 1.5 && uAtmosphere < 2.5) {
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 coolTint = mix(vec3(luma), col, 0.78) * vec3(0.84, 0.92, 1.06);
    col = mix(col, coolTint, 0.55);

    // Subtle slow diagonal rain streaks
    vec2 rainUv = vec2(vUv.x * 38.0 + vUv.y * 4.5, vUv.y * 5.2 + t * 0.52);
    vec2 cell = floor(rainUv);
    vec2 f = fract(rainUv);
    float rnd = hash21(cell);
    float streak = smoothstep(0.08, 0.0, abs(f.x - 0.5))
                 * smoothstep(0.0, 0.35, f.y)
                 * smoothstep(1.0, 0.55, f.y)
                 * step(0.82, rnd);
    col += vec3(0.76, 0.86, 0.96) * streak * (uMotionEnabled > 0.5 ? 0.13 : 0.07);
  }

  // 3 = Morning Mist: soft silver-jade haze + slow drifting FBM mist veil
  if (uAtmosphere > 2.5 && uAtmosphere < 3.5) {
    float mistNoise = fbm(vUv * vec2(2.6, 2.2) + vec2(t * 0.022, -t * 0.008));
    float mistBand = smoothstep(0.15, 0.85, vUv.y) * 0.55 + 0.25;
    vec3 mistColor = vec3(0.85, 0.90, 0.91);
    col = mix(col, col * vec3(0.94, 0.98, 1.02), 0.4);
    col = mix(col, mistColor, clamp(mistNoise * mistBand * 0.34, 0.0, 0.32));
  }

  // 4 = Quiet Midnight: deep serene indigo wash + soft warm breathing glow
  if (uAtmosphere > 3.5) {
    col = col * vec3(0.62, 0.70, 0.88) + vec3(0.01, 0.02, 0.05);
    float warmPulse = 0.055 + 0.02 * sin(t * 0.32);
    float centerGlow = exp(-length(vUv - vec2(0.5, 0.42)) * 2.6);
    col += vec3(0.95, 0.72, 0.42) * centerGlow * warmPulse;
  }

  // Natural mode gets a whisper-soft ambient breath on sunlit/dusk scenes
  if (uAtmosphere < 0.5 && uMotionEnabled > 0.5) {
    float gentleBreath = 0.022 * (0.5 + 0.5 * sin(t * 0.32));
    col += vec3(1.0, 0.92, 0.80) * exp(-length(vUv - uSunPos) * 3.2) * gentleBreath;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

class LivingShaderEngine {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private boundImageSrc: string | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private failed = false;

  private ensureInit(width: number, height: number): boolean {
    if (this.failed || typeof document === 'undefined') return false;

    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
    }

    const targetW = Math.max(64, Math.min(1080, Math.round(width)));
    const targetH = Math.max(64, Math.min(1920, Math.round(height)));
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    if (!this.gl) {
      const gl =
        this.canvas.getContext('webgl', {
          alpha: false,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }) ||
        (this.canvas.getContext('experimental-webgl', {
          alpha: false,
          antialias: true,
          preserveDrawingBuffer: true,
        }) as WebGLRenderingContext | null);

      if (!gl) {
        this.failed = true;
        return false;
      }

      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) {
        this.failed = true;
        return false;
      }

      const prog = gl.createProgram();
      if (!prog) {
        this.failed = true;
        return false;
      }
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        this.failed = true;
        return false;
      }

      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this.gl = gl;
      this.program = prog;
      this.texture = tex;
      this.uniforms = {
        uMap: gl.getUniformLocation(prog, 'uMap'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uTilt: gl.getUniformLocation(prog, 'uTilt'),
        uHorizonY: gl.getUniformLocation(prog, 'uHorizonY'),
        uWaterWeight: gl.getUniformLocation(prog, 'uWaterWeight'),
        uFoliageWeight: gl.getUniformLocation(prog, 'uFoliageWeight'),
        uSkyWeight: gl.getUniformLocation(prog, 'uSkyWeight'),
        uSunPos: gl.getUniformLocation(prog, 'uSunPos'),
        uAtmosphere: gl.getUniformLocation(prog, 'uAtmosphere'),
        uMotionEnabled: gl.getUniformLocation(prog, 'uMotionEnabled'),
      };
    }

    return true;
  }

  public renderFrame(params: {
    image: HTMLImageElement;
    sceneId: SceneId;
    atmosphere: AtmosphereMode;
    timeSec: number;
    isAnimated: boolean;
    tiltX?: number;
    tiltY?: number;
    width?: number;
    height?: number;
  }): HTMLCanvasElement | null {
    const w = params.width ?? Math.min(900, params.image.naturalWidth || 720);
    const h = params.height ?? Math.min(1200, params.image.naturalHeight || 960);

    if (!this.ensureInit(w, h) || !this.gl || !this.canvas || !this.texture) {
      return null;
    }

    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);

    const imgKey = params.image.currentSrc || params.image.src;
    if (this.boundImageSrc !== imgKey) {
      try {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          params.image
        );
        this.boundImageSrc = imgKey;
      } catch {
        return null;
      }
    }

    const profile =
      SCENE_MOTION_PROFILES[params.sceneId] ?? SCENE_MOTION_PROFILES['hk-yuenlong-lrt'];

    // Subtle slow idle breathing tilt if no pointer tilt passed
    const idleTiltX = params.isAnimated ? Math.sin(params.timeSec * 0.24) * 0.35 : 0;
    const idleTiltY = params.isAnimated ? Math.cos(params.timeSec * 0.19) * 0.3 : 0;

    gl.uniform1i(this.uniforms.uMap, 0);
    gl.uniform1f(this.uniforms.uTime, params.timeSec);
    gl.uniform2f(
      this.uniforms.uTilt,
      (params.tiltX ?? 0) + idleTiltX,
      (params.tiltY ?? 0) + idleTiltY
    );
    gl.uniform1f(this.uniforms.uHorizonY, profile.horizonY);
    gl.uniform1f(this.uniforms.uWaterWeight, profile.waterWeight);
    gl.uniform1f(this.uniforms.uFoliageWeight, profile.foliageWeight);
    gl.uniform1f(this.uniforms.uSkyWeight, profile.skyWeight);
    gl.uniform2f(this.uniforms.uSunPos, profile.sunPos[0], profile.sunPos[1]);
    gl.uniform1f(this.uniforms.uAtmosphere, ATMOSPHERE_INDEX[params.atmosphere] ?? 0);
    gl.uniform1f(this.uniforms.uMotionEnabled, params.isAnimated ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return this.canvas;
  }
}

export const livingShaderEngine = new LivingShaderEngine();
