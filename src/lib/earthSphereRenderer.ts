import { assetPath } from './types';

const EARTH_VERT = `
attribute vec2 aPos;
varying vec2 vQuad;
void main() {
  vQuad = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Exact Orthographic Satellite Earth Sphere Shader
 * Renders NASA Blue Marble (earth-day.jpg) + slowly drifting real clouds (earth-clouds.png)
 * with realistic solar shading, subtle ocean specular, and Rayleigh blue atmospheric rim glow.
 */
const EARTH_FRAG = `
precision highp float;

uniform sampler2D uEarthMap;
uniform sampler2D uCloudMap;
uniform float uHasEarth;
uniform float uHasClouds;
uniform float uRotLon;
uniform float uRotLat;
uniform float uTime;

varying vec2 vQuad;

void main() {
  float r2 = dot(vQuad, vQuad);
  if (r2 > 1.0) {
    discard;
  }

  float nx = vQuad.x;
  float ny = vQuad.y;
  float nz = sqrt(max(0.0, 1.0 - r2));

  // Inverse tilt around X axis matching projectPoint(lat, lon, rotLon, rotLat)
  float cLat = cos(uRotLat);
  float sLat = sin(uRotLat);
  float y0 =  ny * cLat + nz * sLat;
  float z0 = -ny * sLat + nz * cLat;
  float x0 =  nx;

  float lat = asin(clamp(y0, -1.0, 1.0));
  float lon = atan(x0, z0) + uRotLon;

  float u = fract(lon / 6.28318530718 + 0.5);
  float v = clamp(lat / 3.14159265359 + 0.5, 0.001, 0.999);

  // Base Earth satellite color
  vec3 surface = vec3(0.08, 0.16, 0.28);
  if (uHasEarth > 0.5) {
    surface = texture2D(uEarthMap, vec2(u, v)).rgb;
  }

  // Slowly drifting realistic cloud layer
  if (uHasClouds > 0.5) {
    float cloudU = fract(u + uTime * 0.0022);
    vec4 cloudTex = texture2D(uCloudMap, vec2(cloudU, v));
    float cloudAmt = clamp(max(cloudTex.a, dot(cloudTex.rgb, vec3(0.333))) * 0.62, 0.0, 0.72);
    surface = mix(surface, vec3(0.95, 0.97, 1.0), cloudAmt);
  }

  // Soft studio-satellite solar illumination (upper-left key light + calm ambient fill)
  vec3 normal = normalize(vec3(nx, ny, nz));
  vec3 lightDir = normalize(vec3(-0.42, 0.34, 0.84));
  float ndotl = dot(normal, lightDir);
  float diffuse = smoothstep(-0.35, 0.95, ndotl);
  float lighting = 0.24 + 0.88 * diffuse;

  // Subtle specular glint on oceans (blue-dominant pixels)
  float oceanMask = clamp((surface.b - max(surface.r, surface.g)) * 4.5, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(0.0, dot(normal, halfVec)), 28.0) * oceanMask * 0.28;

  vec3 col = surface * lighting + vec3(0.75, 0.86, 1.0) * spec;

  // Realistic Rayleigh blue atmospheric Fresnel rim scattering
  float fresnel = pow(1.0 - nz, 3.2);
  vec3 atmoColor = vec3(0.36, 0.64, 1.0);
  col = mix(col, atmoColor, clamp(fresnel * 0.58, 0.0, 0.68));
  col += atmoColor * fresnel * 0.22;

  // Anti-aliased outer sphere edge
  float edgeAlpha = 1.0 - smoothstep(0.985, 1.0, sqrt(r2));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), edgeAlpha);
}
`;

class EarthSphereRenderer {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private earthTex: WebGLTexture | null = null;
  private cloudTex: WebGLTexture | null = null;
  private hasEarth = false;
  private hasClouds = false;
  private loadingStarted = false;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private failed = false;

  private loadTexture(gl: WebGLRenderingContext, url: string, target: 'earth' | 'clouds') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.gl) return;
      const tex = target === 'earth' ? this.earthTex : this.cloudTex;
      if (!tex) return;
      this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
      this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, 1);
      this.gl.texImage2D(
        this.gl.TEXTURE_2D,
        0,
        this.gl.RGBA,
        this.gl.RGBA,
        this.gl.UNSIGNED_BYTE,
        img
      );
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.REPEAT);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
      if (target === 'earth') this.hasEarth = true;
      else this.hasClouds = true;
    };
    img.src = url;
  }

  private ensureInit(diameterPx: number): boolean {
    if (this.failed || typeof document === 'undefined') return false;

    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
    }
    const size = Math.max(128, Math.min(1024, Math.round(diameterPx)));
    if (this.canvas.width !== size || this.canvas.height !== size) {
      this.canvas.width = size;
      this.canvas.height = size;
    }

    if (!this.gl) {
      const gl =
        this.canvas.getContext('webgl', {
          alpha: true,
          antialias: true,
          premultipliedAlpha: false,
          preserveDrawingBuffer: true,
        }) ||
        (this.canvas.getContext('experimental-webgl', {
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        }) as WebGLRenderingContext | null);

      if (!gl) {
        this.failed = true;
        return false;
      }

      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };

      const vs = compile(gl.VERTEX_SHADER, EARTH_VERT);
      const fs = compile(gl.FRAGMENT_SHADER, EARTH_FRAG);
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

      this.earthTex = gl.createTexture();
      this.cloudTex = gl.createTexture();

      // Seed 1x1 fallback textures until images finish loading
      const seedTex = (tex: WebGLTexture | null, rgba: Uint8Array) => {
        if (!tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      };
      seedTex(this.earthTex, new Uint8Array([24, 48, 86, 255]));
      seedTex(this.cloudTex, new Uint8Array([0, 0, 0, 0]));

      this.gl = gl;
      this.program = prog;
      this.uniforms = {
        uEarthMap: gl.getUniformLocation(prog, 'uEarthMap'),
        uCloudMap: gl.getUniformLocation(prog, 'uCloudMap'),
        uHasEarth: gl.getUniformLocation(prog, 'uHasEarth'),
        uHasClouds: gl.getUniformLocation(prog, 'uHasClouds'),
        uRotLon: gl.getUniformLocation(prog, 'uRotLon'),
        uRotLat: gl.getUniformLocation(prog, 'uRotLat'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
      };

      if (!this.loadingStarted) {
        this.loadingStarted = true;
        this.loadTexture(gl, assetPath('/scenes/earth-day.jpg'), 'earth');
        this.loadTexture(gl, assetPath('/scenes/earth-clouds.png'), 'clouds');
      }
    }

    return true;
  }

  public render(params: {
    diameterPx: number;
    rotLonRad: number;
    rotLatRad: number;
    timeSec: number;
  }): HTMLCanvasElement | null {
    if (!this.ensureInit(params.diameterPx) || !this.gl || !this.canvas || !this.program) {
      return null;
    }
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.earthTex);
    gl.uniform1i(this.uniforms.uEarthMap, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.cloudTex);
    gl.uniform1i(this.uniforms.uCloudMap, 1);

    gl.uniform1f(this.uniforms.uHasEarth, this.hasEarth ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uHasClouds, this.hasClouds ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uRotLon, params.rotLonRad);
    gl.uniform1f(this.uniforms.uRotLat, params.rotLatRad);
    gl.uniform1f(this.uniforms.uTime, params.timeSec);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return this.canvas;
  }
}

export const earthSphereRenderer = new EarthSphereRenderer();
