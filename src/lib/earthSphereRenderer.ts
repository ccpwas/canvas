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
 * Renders crisp, unobstructed NASA Blue Marble (earth-day.jpg) with
 * realistic solar shading, subtle ocean specular, and Rayleigh blue atmospheric rim glow.
 */
const EARTH_FRAG = `
precision highp float;

uniform sampler2D uEarthMap;
uniform float uHasEarth;
uniform float uRotLon;
uniform float uRotLat;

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

  // Crisp unobstructed Earth satellite surface
  vec3 surface = vec3(0.08, 0.16, 0.28);
  if (uHasEarth > 0.5) {
    surface = texture2D(uEarthMap, vec2(u, v)).rgb;
  }

  // Soft studio-satellite solar illumination (upper-left key light + calm ambient fill)
  vec3 normal = normalize(vec3(nx, ny, nz));
  vec3 lightDir = normalize(vec3(-0.42, 0.34, 0.84));
  float ndotl = dot(normal, lightDir);
  float diffuse = smoothstep(-0.35, 0.95, ndotl);
  float lighting = 0.26 + 0.88 * diffuse;

  // Subtle specular glint on oceans (blue-dominant pixels)
  float oceanMask = clamp((surface.b - max(surface.r, surface.g)) * 4.5, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(0.0, dot(normal, halfVec)), 28.0) * oceanMask * 0.28;

  vec3 col = surface * lighting + vec3(0.75, 0.86, 1.0) * spec;

  // Realistic Rayleigh blue atmospheric Fresnel rim scattering
  float fresnel = pow(1.0 - nz, 3.2);
  vec3 atmoColor = vec3(0.36, 0.64, 1.0);
  col = mix(col, atmoColor, clamp(fresnel * 0.54, 0.0, 0.64));
  col += atmoColor * fresnel * 0.20;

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
  private hasEarth = false;
  private loadingStarted = false;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private failed = false;

  private loadEarthTexture(url: string) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.gl || !this.earthTex) return;
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.earthTex);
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
      this.hasEarth = true;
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
      gl.bindTexture(gl.TEXTURE_2D, this.earthTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([24, 48, 86, 255])
      );

      this.gl = gl;
      this.program = prog;
      this.uniforms = {
        uEarthMap: gl.getUniformLocation(prog, 'uEarthMap'),
        uHasEarth: gl.getUniformLocation(prog, 'uHasEarth'),
        uRotLon: gl.getUniformLocation(prog, 'uRotLon'),
        uRotLat: gl.getUniformLocation(prog, 'uRotLat'),
      };

      if (!this.loadingStarted) {
        this.loadingStarted = true;
        this.loadEarthTexture(assetPath('/scenes/earth-day.jpg'));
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
    gl.uniform1f(this.uniforms.uHasEarth, this.hasEarth ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uRotLon, params.rotLonRad);
    gl.uniform1f(this.uniforms.uRotLat, params.rotLatRad);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return this.canvas;
  }
}

export const earthSphereRenderer = new EarthSphereRenderer();
