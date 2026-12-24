export const MAX_WEBGL_LENSES = 2;

let activeWebglLenses = 0;

const VERTEX_SHADER_SOURCE = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision mediump float;
in vec2 v_uv;
uniform vec2 u_size;
uniform float u_press;
out vec4 outColor;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 px = (v_uv - 0.5) * u_size;
  vec2 halfSize = u_size * 0.5 - vec2(1.0);
  float radius = min(halfSize.x, halfSize.y);
  float d = sdRoundedBox(px, halfSize, radius);

  float alphaMask = 1.0 - smoothstep(-0.75, 0.75, d);
  if (alphaMask <= 0.001) {
    discard;
  }

  float edgeDist = clamp(-d / max(radius, 1.0), 0.0, 1.0);
  float rim = pow(1.0 - edgeDist, 2.4);
  float topSpecular = smoothstep(0.35, 0.98, v_uv.y) * (0.28 + 0.14 * u_press);
  float bottomShade = smoothstep(0.45, 0.0, v_uv.y) * 0.07;

  float baseLum = 0.99 - bottomShade + topSpecular * 0.12;
  float rShift = clamp(baseLum + rim * 0.014, 0.0, 1.0);
  float gShift = clamp(baseLum, 0.0, 1.0);
  float bShift = clamp(baseLum - rim * 0.012, 0.0, 1.0);

  vec3 glassColor = vec3(rShift, gShift, bShift);
  vec3 inkBorder = vec3(0.051, 0.051, 0.051);
  float borderFactor = smoothstep(-1.6, -0.2, d) * 0.20;
  vec3 finalRgb = mix(glassColor, inkBorder, borderFactor);

  float finalAlpha = clamp(0.42 + rim * 0.34 + topSpecular * 0.25 + borderFactor, 0.0, 0.86) * alphaMask;
  outColor = vec4(finalRgb * finalAlpha, finalAlpha);
}`;

export interface OpticalLensHandle {
  render: (width: number, height: number, pressIntensity: number) => void;
  dispose: () => void;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isSoftwareRenderer(gl: WebGL2RenderingContext): boolean {
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  if (!debugExt) {
    return false;
  }
  const renderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)).toLowerCase();
  return (
    renderer.includes('swiftshader') ||
    renderer.includes('llvmpipe') ||
    renderer.includes('software') ||
    renderer.includes('microsoft basic render')
  );
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function getActiveWebglLensCount(): number {
  return activeWebglLenses;
}

export function mountOpticalLens(
  canvas: HTMLCanvasElement,
  onFallback: () => void,
): OpticalLensHandle | null {
  if (prefersReducedMotion() || activeWebglLenses >= MAX_WEBGL_LENSES) {
    return null;
  }

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    premultipliedAlpha: true,
  });

  if (!gl || isSoftwareRenderer(gl)) {
    return null;
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
  if (!vs || !fs) {
    if (vs) {
      gl.deleteShader(vs);
    }
    if (fs) {
      gl.deleteShader(fs);
    }
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const posLoc = gl.getAttribLocation(program, 'a_pos');
  const sizeLoc = gl.getUniformLocation(program, 'u_size');
  const pressLoc = gl.getUniformLocation(program, 'u_press');

  activeWebglLenses += 1;
  let disposed = false;

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    if (!disposed) {
      dispose();
      onFallback();
    }
  };

  canvas.addEventListener('webglcontextlost', handleContextLost, false);

  const render = (width: number, height: number, pressIntensity: number) => {
    if (disposed || gl.isContextLost() || width <= 0 || height <= 0) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    gl.viewport(0, 0, targetW, targetH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(sizeLoc, targetW, targetH);
    gl.uniform1f(pressLoc, pressIntensity);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    canvas.removeEventListener('webglcontextlost', handleContextLost, false);
    if (!gl.isContextLost()) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
    activeWebglLenses = Math.max(0, activeWebglLenses - 1);
  };

  return { render, dispose };
}
