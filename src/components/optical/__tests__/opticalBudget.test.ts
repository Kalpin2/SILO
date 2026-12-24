import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpticalCanvasSurface, OpticalWebGLContext } from '../opticalBudget';
import {
  getActiveWebglLensCount,
  MAX_WEBGL_LENSES,
  mountOpticalLens,
} from '../opticalBudget';

interface MockCanvasHandle {
  canvas: OpticalCanvasSurface;
  loseContext: ReturnType<typeof vi.fn>;
  triggerContextLost: () => void;
}

function createMockWebglCanvas(): MockCanvasHandle {
  const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
  let contextLost = false;
  const loseContext = vi.fn(() => {
    contextLost = true;
    triggerContextLost();
  });

  const triggerContextLost = () => {
    contextLost = true;
    const set = listeners.get('webglcontextlost');
    if (!set) {
      return;
    }
    const event = new Event('webglcontextlost', { cancelable: true });
    for (const listener of set) {
      if (typeof listener === 'function') {
        listener(event);
      } else {
        listener.handleEvent(event);
      }
    }
  };

  function getExtension(name: 'WEBGL_debug_renderer_info'): WEBGL_debug_renderer_info | null;
  function getExtension(name: 'WEBGL_lose_context'): WEBGL_lose_context | null;
  function getExtension(
    name: 'WEBGL_debug_renderer_info' | 'WEBGL_lose_context',
  ): WEBGL_debug_renderer_info | WEBGL_lose_context | null {
    if (name === 'WEBGL_lose_context') {
      return { loseContext, restoreContext: vi.fn() };
    }
    return null;
  }

  const mockGl: OpticalWebGLContext = {
    VERTEX_SHADER: 35_633,
    FRAGMENT_SHADER: 35_632,
    COMPILE_STATUS: 35_713,
    LINK_STATUS: 35_714,
    ARRAY_BUFFER: 34_962,
    STATIC_DRAW: 35_044,
    COLOR_BUFFER_BIT: 16_384,
    FLOAT: 5126,
    TRIANGLES: 4,
    getExtension,
    getParameter: () => 'Apple GPU',
    createShader: () => ({}),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: () => true,
    deleteShader: vi.fn(),
    createProgram: () => ({}),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: () => true,
    deleteProgram: vi.fn(),
    createBuffer: () => ({}),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    deleteBuffer: vi.fn(),
    getAttribLocation: () => 0,
    getUniformLocation: () => ({}),
    isContextLost: () => contextLost,
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(),
    useProgram: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    uniform2f: vi.fn(),
    uniform1f: vi.fn(),
    drawArrays: vi.fn(),
  };

  const canvas: OpticalCanvasSurface = {
    width: 0,
    height: 0,
    getContext: (type: 'webgl2') => (type === 'webgl2' ? mockGl : null),
    addEventListener: (name, fn) => {
      const existing = listeners.get(name) ?? new Set<EventListenerOrEventListenerObject>();
      existing.add(fn);
      listeners.set(name, existing);
    },
    removeEventListener: (name, fn) => {
      listeners.get(name)?.delete(fn);
    },
  };

  return { canvas, loseContext, triggerContextLost };
}

describe('opticalBudget WebGL2 lifecycle', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: false }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('enforces MAX_WEBGL_LENSES = 2 and refuses 3rd simultaneous context', () => {
    const c1 = createMockWebglCanvas();
    const c2 = createMockWebglCanvas();
    const c3 = createMockWebglCanvas();

    const h1 = mountOpticalLens(c1.canvas, vi.fn());
    const h2 = mountOpticalLens(c2.canvas, vi.fn());
    const h3 = mountOpticalLens(c3.canvas, vi.fn());

    expect(MAX_WEBGL_LENSES).toBe(2);
    expect(h1).not.toBeNull();
    expect(h2).not.toBeNull();
    expect(h3).toBeNull();
    expect(getActiveWebglLensCount()).toBe(2);

    h1?.dispose();
    h2?.dispose();
    expect(getActiveWebglLensCount()).toBe(0);
    expect(c1.loseContext).toHaveBeenCalledTimes(1);
    expect(c2.loseContext).toHaveBeenCalledTimes(1);
  });

  it('returns active counter to 0/1 across 15 repeated mount-unmount-remount cycles without leaking', () => {
    for (let i = 0; i < 15; i += 1) {
      const mock = createMockWebglCanvas();
      const handle = mountOpticalLens(mock.canvas, vi.fn());
      expect(handle).not.toBeNull();
      expect(getActiveWebglLensCount()).toBe(1);
      handle?.dispose();
      expect(getActiveWebglLensCount()).toBe(0);
      expect(mock.loseContext).toHaveBeenCalledTimes(1);
    }
  });

  it('releases slot once on webglcontextlost and invokes fallback without double-decrementing', () => {
    const mock = createMockWebglCanvas();
    const onFallback = vi.fn();
    const handle = mountOpticalLens(mock.canvas, onFallback);
    expect(handle).not.toBeNull();
    expect(getActiveWebglLensCount()).toBe(1);

    mock.triggerContextLost();
    expect(onFallback).toHaveBeenCalledTimes(1);
    expect(getActiveWebglLensCount()).toBe(0);

    handle?.dispose();
    expect(getActiveWebglLensCount()).toBe(0);
  });

  it('keeps active count accurate across desktop <-> mobile shell nav unmount/remount while inner lens stays mounted', () => {
    const innerControl = createMockWebglCanvas();
    const innerHandle = mountOpticalLens(innerControl.canvas, vi.fn());
    expect(getActiveWebglLensCount()).toBe(1);

    for (let i = 0; i < 6; i += 1) {
      const desktopNav = createMockWebglCanvas();
      const navHandle = mountOpticalLens(desktopNav.canvas, vi.fn());
      expect(navHandle).not.toBeNull();
      expect(getActiveWebglLensCount()).toBe(2);

      navHandle?.dispose();
      expect(getActiveWebglLensCount()).toBe(1);
      expect(desktopNav.loseContext).toHaveBeenCalledTimes(1);
    }

    innerHandle?.dispose();
    expect(getActiveWebglLensCount()).toBe(0);
    expect(innerControl.loseContext).toHaveBeenCalledTimes(1);
  });
});
