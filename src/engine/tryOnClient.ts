import type { TryOnCacheEntry } from '../db/schema';
import { db } from '../db/schema';

export const DEFAULT_TRYON_SPACES: ReadonlyArray<string> = [
  'yisol/IDM-VTON',
  'zhengchong/CatVTON',
];

export const DEFAULT_SPACE_TIMEOUT_MS = 90_000;

export interface TryOnProgressUpdate {
  phase: 'checking_cache' | 'connecting' | 'predicting';
  spaceId: string;
}

export interface TryOnClientLike {
  predict: (endpoint: string, payload: Array<unknown>) => Promise<{
    data?: unknown;
  }>;
}

export interface TryOnClientModule {
  connect: (spaceId: string) => Promise<TryOnClientLike>;
}

export interface TryOnCacheAdapter {
  get: (hash: string) => Promise<TryOnCacheEntry | undefined>;
  put: (entry: TryOnCacheEntry) => Promise<void>;
}

export type TryOnFetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<{ ok: boolean; blob: () => Promise<Blob> }>;

export interface TryOnRequest {
  personBlob: Blob;
  garmentBlob: Blob;
  garmentDescription: string;
  spaces?: ReadonlyArray<string>;
  timeoutMs?: number;
  signal?: AbortSignal;
  onProgress?: (update: TryOnProgressUpdate) => void;
  cacheAdapter?: TryOnCacheAdapter;
  clientLoader?: () => Promise<TryOnClientModule>;
  fetchImpl?: TryOnFetchLike;
}

export type TryOnResult =
  | {
      status: 'cache_hit' | 'rendered';
      resultBlob: Blob;
      spaceId: string;
      cacheKey: string;
    }
  | {
      status: 'cancelled';
      message: string;
    }
  | {
      status: 'fallback';
      message: string;
      attemptedSpaces: Array<string>;
    };

function fnv1aHex(bytes: Uint8Array): string {
  let hash = 2_166_136_261;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export async function computeTryOnCacheKey(
  personBlob: Blob,
  garmentBlob: Blob,
  garmentDescription: string,
): Promise<string> {
  const personBuf = new Uint8Array(await personBlob.arrayBuffer());
  const garmentBuf = new Uint8Array(await garmentBlob.arrayBuffer());
  const descBuf = new TextEncoder().encode(garmentDescription.trim().toLowerCase());

  const combined = new Uint8Array(personBuf.length + garmentBuf.length + descBuf.length + 8);
  combined.set(personBuf, 0);
  combined.set(garmentBuf, personBuf.length);
  combined.set(descBuf, personBuf.length + garmentBuf.length);
  const view = new DataView(combined.buffer);
  view.setUint32(combined.length - 8, personBuf.length);
  view.setUint32(combined.length - 4, garmentBuf.length);

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', combined);
    const arr = new Uint8Array(digest);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${fnv1aHex(personBuf)}-${fnv1aHex(garmentBuf)}-${fnv1aHex(descBuf)}`;
}

async function defaultClientLoader(): Promise<TryOnClientModule> {
  const mod = await import('@gradio/client');
  return {
    connect: async (spaceId: string) => {
      const client = await mod.Client.connect(spaceId);
      return {
        predict: (endpoint, payload) => client.predict(endpoint, payload),
      };
    },
  };
}

const defaultCacheAdapter: TryOnCacheAdapter = {
  get: (hash) => db.tryOnCache.get(hash),
  put: async (entry) => {
    await db.tryOnCache.put(entry);
  },
};

function withAbortAndTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('ABORTED'));
      return;
    }

    const timer = setTimeout(() => {
      reject(new Error('TIMEOUT'));
    }, timeoutMs);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('ABORTED'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    promise.then(
      (value) => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

function hasStringUrl(value: unknown): value is { url: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'url' in value &&
    typeof value.url === 'string' &&
    value.url.length > 0
  );
}

function extractOutputUrl(data: unknown): string | null {
  if (!Array.isArray(data)) {
    return null;
  }
  for (const item of data) {
    if (typeof item === 'string' && (item.startsWith('http') || item.startsWith('data:image/'))) {
      return item;
    }
    if (hasStringUrl(item)) {
      return item.url;
    }
  }
  return null;
}

export async function runTryOnJob(request: TryOnRequest): Promise<TryOnResult> {
  const {
    personBlob,
    garmentBlob,
    garmentDescription,
    spaces = DEFAULT_TRYON_SPACES,
    timeoutMs = DEFAULT_SPACE_TIMEOUT_MS,
    signal,
    onProgress,
    cacheAdapter = defaultCacheAdapter,
    clientLoader = defaultClientLoader,
    fetchImpl = fetch,
  } = request;

  if (signal?.aborted) {
    return { status: 'cancelled', message: 'Proses AI Try-On dibatalkan.' };
  }

  onProgress?.({ phase: 'checking_cache', spaceId: 'local-cache' });
  const cacheKey = await computeTryOnCacheKey(personBlob, garmentBlob, garmentDescription);

  const cached = await cacheAdapter.get(cacheKey);
  if (cached) {
    return {
      status: 'cache_hit',
      resultBlob: cached.resultBlob,
      spaceId: cached.spaceId,
      cacheKey,
    };
  }

  const attemptedSpaces: Array<string> = [];
  let gradioModule: TryOnClientModule;
  try {
    gradioModule = await withAbortAndTimeout(clientLoader(), timeoutMs, signal);
  } catch {
    if (signal?.aborted) {
      return { status: 'cancelled', message: 'Proses AI Try-On dibatalkan.' };
    }
    return {
      status: 'fallback',
      message:
        'Modul koneksi AI tidak dapat dimuat saat ini. Studio 2D tetap berjalan lokal tanpa hambatan.',
      attemptedSpaces,
    };
  }

  for (const spaceId of spaces) {
    if (signal?.aborted) {
      return { status: 'cancelled', message: 'Proses AI Try-On dibatalkan.' };
    }
    attemptedSpaces.push(spaceId);
    try {
      onProgress?.({ phase: 'connecting', spaceId });
      const client = await withAbortAndTimeout(gradioModule.connect(spaceId), timeoutMs, signal);

      onProgress?.({ phase: 'predicting', spaceId });
      const isCatVton = spaceId.toLowerCase().includes('catvton');
      const endpoint = isCatVton ? '/submit_function' : '/tryon';
      const payload = isCatVton
        ? [personBlob, garmentBlob, 'upper', 25, 2.5, 42]
        : [
            { background: personBlob, layers: [], composite: null },
            garmentBlob,
            garmentDescription,
            true,
            true,
            25,
            42,
          ];

      const response = await withAbortAndTimeout(
        client.predict(endpoint, payload),
        timeoutMs,
        signal,
      );
      const outputUrl = extractOutputUrl(response.data);
      if (!outputUrl) {
        continue;
      }

      const fetchInit: RequestInit = signal ? { signal } : {};
      const imgResp = await withAbortAndTimeout(fetchImpl(outputUrl, fetchInit), timeoutMs, signal);
      if (!imgResp.ok) {
        continue;
      }
      const resultBlob = await imgResp.blob();

      await cacheAdapter.put({
        hash: cacheKey,
        resultBlob,
        spaceId,
        createdAt: Date.now(),
      });

      return {
        status: 'rendered',
        resultBlob,
        spaceId,
        cacheKey,
      };
    } catch {
      if (signal?.aborted) {
        return { status: 'cancelled', message: 'Proses AI Try-On dibatalkan.' };
      }
      continue;
    }
  }

  return {
    status: 'fallback',
    message:
      'Antrean Space AI publik sedang penuh atau tidak merespons. Tampilan 2D Studio tetap aktif—Anda bisa coba lagi beberapa menit lagi.',
    attemptedSpaces,
  };
}
