import { describe, expect, it, vi } from 'vitest';
import type { TryOnCacheEntry } from '../../db/schema';
import type { TryOnCacheAdapter } from '../tryOnClient';
import { computeTryOnCacheKey, DEFAULT_TRYON_SPACES, runTryOnJob } from '../tryOnClient';

function createMemoryCache(): TryOnCacheAdapter {
  const map = new Map<string, TryOnCacheEntry>();
  return {
    get: async (key) => map.get(key),
    put: async (entry) => {
      map.set(entry.hash, entry);
    },
  };
}

describe('tryOnClient HF ZeroGPU adapter', () => {
  it('returns cached try-on immediately on cache hit without loading @gradio/client', async () => {
    const personBlob = new Blob(['person-pixels'], { type: 'image/png' });
    const garmentBlob = new Blob(['garment-pixels'], { type: 'image/png' });
    const cachedBlob = new Blob(['cached-result'], { type: 'image/webp' });
    const cache = createMemoryCache();
    const key = await computeTryOnCacheKey(personBlob, garmentBlob, 'Structured Work Jacket');
    await cache.put({
      hash: key,
      resultBlob: cachedBlob,
      spaceId: 'yisol/IDM-VTON',
      createdAt: Date.now(),
    });

    const clientLoader = vi.fn();
    const res = await runTryOnJob({
      personBlob,
      garmentBlob,
      garmentDescription: 'Structured Work Jacket',
      cacheAdapter: cache,
      clientLoader,
    });

    expect(res.status).toBe('cache_hit');
    if (res.status === 'cache_hit') {
      expect(res.cacheKey).toBe(key);
      expect(res.resultBlob.size).toBe(cachedBlob.size);
    }
    expect(clientLoader).not.toHaveBeenCalled();
  });

  it('falls back to second public Space when first Space fails and caches rendered result', async () => {
    const personBlob = new Blob(['person-a'], { type: 'image/png' });
    const garmentBlob = new Blob(['garment-a'], { type: 'image/png' });
    const outputBlob = new Blob(['ai-tryon-output'], { type: 'image/png' });
    const cache = createMemoryCache();

    const connect = vi.fn(async (spaceId: string) => {
      if (spaceId === DEFAULT_TRYON_SPACES[0]) {
        throw new Error('ZeroGPU quota busy');
      }
      return {
        predict: async () => ({ data: [{ url: 'https://example.test/out.png' }] }),
      };
    });

    const fetchImpl = vi.fn(async () => ({
      ok: true,
      blob: async () => outputBlob,
    }));

    const res = await runTryOnJob({
      personBlob,
      garmentBlob,
      garmentDescription: 'Boxy Tee',
      cacheAdapter: cache,
      clientLoader: async () => ({ connect }),
      fetchImpl,
    });

    expect(res.status).toBe('rendered');
    if (res.status === 'rendered') {
      expect(res.spaceId).toBe(DEFAULT_TRYON_SPACES[1]);
      const cached = await cache.get(res.cacheKey);
      expect(cached).toBeDefined();
    }
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it('returns calm Indonesian fallback notice without throwing when all Spaces fail', async () => {
    const personBlob = new Blob(['person-b'], { type: 'image/png' });
    const garmentBlob = new Blob(['garment-b'], { type: 'image/png' });
    const cache = createMemoryCache();

    const connect = vi.fn(async () => {
      throw new Error('Space overloaded');
    });

    const res = await runTryOnJob({
      personBlob,
      garmentBlob,
      garmentDescription: 'Pleated Trousers',
      cacheAdapter: cache,
      clientLoader: async () => ({ connect }),
    });

    expect(res.status).toBe('fallback');
    if (res.status === 'fallback') {
      expect(res.attemptedSpaces).toEqual([...DEFAULT_TRYON_SPACES]);
      expect(res.message.length).toBeGreaterThan(20);
    }
  });
});
