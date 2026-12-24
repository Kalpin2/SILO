import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type {
  RecommendationLog,
  SavedOutfit,
  UserProfile,
  WardrobeItem,
} from '../db/schema';
import { db } from '../db/schema';
import type { MediaWorkerRequest, MediaWorkerResponse } from '../workers/mediaWorker';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupBundle {
  profile: UserProfile;
  items: Array<WardrobeItem>;
  outfits: Array<SavedOutfit>;
  logs: Array<RecommendationLog>;
}

interface BlobPointer {
  path: string;
  mimeType: string;
}

interface SerializedProfile extends Omit<UserProfile, 'selfieFaceBlobs'> {
  selfieFaceBlobs: Array<BlobPointer>;
}

interface SerializedItem extends Omit<WardrobeItem, 'imageBlob'> {
  imageBlob: BlobPointer;
}

interface SerializedOutfit
  extends Omit<SavedOutfit, 'compositePreviewBlob' | 'tryOnResultBlob'> {
  compositePreviewBlob: BlobPointer;
  tryOnResultBlob?: BlobPointer;
}

interface BackupManifest {
  app: 'SILO';
  schemaVersion: number;
  exportedAt: number;
  profile: SerializedProfile;
  items: Array<SerializedItem>;
  outfits: Array<SerializedOutfit>;
  logs: Array<RecommendationLog>;
}

export type UnpackBackupResult =
  | {
      ok: true;
      bundle: BackupBundle;
      exportedAt: number;
    }
  | {
      ok: false;
      error: string;
    };

let workerSingleton: Worker | null = null;
let workerReqId = 1;

function getBackupWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  if (!workerSingleton) {
    workerSingleton = new Worker(new URL('../workers/mediaWorker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return workerSingleton;
}

function runWorkerZipPack(entries: Record<string, Uint8Array>): Promise<Uint8Array> {
  const worker = getBackupWorker();
  if (!worker) {
    return Promise.resolve(zipSync(entries, { level: 6 }));
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const id = workerReqId;
    workerReqId += 1;

    const onMessage = (event: MessageEvent<MediaWorkerResponse>) => {
      const data = event.data;
      if (data.id !== id) {
        return;
      }
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      if (data.ok && data.type === 'zipPack') {
        resolve(new Uint8Array(data.buffer));
      } else if (!data.ok) {
        reject(new Error(data.error));
      } else {
        reject(new Error('Unexpected worker response'));
      }
    };

    const onError = (event: ErrorEvent) => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      reject(new Error(event.message || 'Worker zipPack failed'));
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    const req: MediaWorkerRequest = { id, type: 'zipPack', entries };
    worker.postMessage(req);
  });
}

function runWorkerZipUnpack(buffer: ArrayBuffer): Promise<Record<string, Uint8Array>> {
  const worker = getBackupWorker();
  if (!worker) {
    return Promise.resolve(unzipSync(new Uint8Array(buffer)));
  }
  return new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    const id = workerReqId;
    workerReqId += 1;

    const onMessage = (event: MessageEvent<MediaWorkerResponse>) => {
      const data = event.data;
      if (data.id !== id) {
        return;
      }
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      if (data.ok && data.type === 'zipUnpack') {
        resolve(data.entries);
      } else if (!data.ok) {
        reject(new Error(data.error));
      } else {
        reject(new Error('Unexpected worker response'));
      }
    };

    const onError = (event: ErrorEvent) => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      reject(new Error(event.message || 'Worker zipUnpack failed'));
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    const req: MediaWorkerRequest = { id, type: 'zipUnpack', buffer };
    worker.postMessage(req, [buffer]);
  });
}

async function blobToUint8(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

function uint8ToBlob(bytes: Uint8Array, mimeType: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType || 'application/octet-stream' });
}

export async function buildBackupEntries(
  bundle: BackupBundle,
): Promise<Record<string, Uint8Array>> {
  const entries: Record<string, Uint8Array> = {};
  let blobCounter = 0;

  const storeBlob = async (blob: Blob, prefix: string): Promise<BlobPointer> => {
    blobCounter += 1;
    const path = `blobs/${prefix}-${blobCounter}.bin`;
    entries[path] = await blobToUint8(blob);
    return { path, mimeType: blob.type || 'application/octet-stream' };
  };

  const selfiePointers: Array<BlobPointer> = [];
  for (const selfie of bundle.profile.selfieFaceBlobs) {
    selfiePointers.push(await storeBlob(selfie, 'selfie'));
  }

  const serializedProfile: SerializedProfile = {
    ...bundle.profile,
    selfieFaceBlobs: selfiePointers,
  };

  const serializedItems: Array<SerializedItem> = [];
  for (const item of bundle.items) {
    const { imageBlob, ...rest } = item;
    serializedItems.push({
      ...rest,
      imageBlob: await storeBlob(imageBlob, 'item'),
    });
  }

  const serializedOutfits: Array<SerializedOutfit> = [];
  for (const outfit of bundle.outfits) {
    const { compositePreviewBlob, tryOnResultBlob, ...rest } = outfit;
    const next: SerializedOutfit = {
      ...rest,
      compositePreviewBlob: await storeBlob(compositePreviewBlob, 'outfit'),
    };
    if (tryOnResultBlob) {
      next.tryOnResultBlob = await storeBlob(tryOnResultBlob, 'tryon');
    }
    serializedOutfits.push(next);
  }

  const manifest: BackupManifest = {
    app: 'SILO',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: Date.now(),
    profile: serializedProfile,
    items: serializedItems,
    outfits: serializedOutfits,
    logs: bundle.logs,
  };

  entries['manifest.json'] = strToU8(JSON.stringify(manifest));
  return entries;
}

function isPlainObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBlobPointer(value: unknown): value is BlobPointer {
  return (
    isPlainObject(value) &&
    'path' in value &&
    typeof value.path === 'string' &&
    value.path.startsWith('blobs/') &&
    'mimeType' in value &&
    typeof value.mimeType === 'string'
  );
}

function isValidManifest(value: unknown): value is BackupManifest {
  if (!isPlainObject(value)) {
    return false;
  }
  if (
    !('app' in value) ||
    value.app !== 'SILO' ||
    !('schemaVersion' in value) ||
    value.schemaVersion !== BACKUP_SCHEMA_VERSION ||
    !('exportedAt' in value) ||
    typeof value.exportedAt !== 'number' ||
    !Number.isFinite(value.exportedAt)
  ) {
    return false;
  }
  if (!('profile' in value) || !isPlainObject(value.profile)) {
    return false;
  }
  const profile = value.profile;
  if (
    !('id' in profile) ||
    profile.id !== 'me' ||
    !('gender' in profile) ||
    (profile.gender !== 'male' && profile.gender !== 'female') ||
    !('heightCm' in profile) ||
    typeof profile.heightCm !== 'number' ||
    !('weightKg' in profile) ||
    typeof profile.weightKg !== 'number' ||
    !('selfieFaceBlobs' in profile) ||
    !Array.isArray(profile.selfieFaceBlobs) ||
    !profile.selfieFaceBlobs.every((p) => isBlobPointer(p))
  ) {
    return false;
  }
  if (
    !('items' in value) ||
    !Array.isArray(value.items) ||
    !('outfits' in value) ||
    !Array.isArray(value.outfits) ||
    !('logs' in value) ||
    !Array.isArray(value.logs)
  ) {
    return false;
  }
  for (const item of value.items) {
    if (
      !isPlainObject(item) ||
      !('id' in item) ||
      typeof item.id !== 'string' ||
      !('imageBlob' in item) ||
      !isBlobPointer(item.imageBlob)
    ) {
      return false;
    }
  }
  for (const outfit of value.outfits) {
    if (
      !isPlainObject(outfit) ||
      !('id' in outfit) ||
      typeof outfit.id !== 'string' ||
      !('compositePreviewBlob' in outfit) ||
      !isBlobPointer(outfit.compositePreviewBlob)
    ) {
      return false;
    }
    if (
      'tryOnResultBlob' in outfit &&
      outfit.tryOnResultBlob !== undefined &&
      !isBlobPointer(outfit.tryOnResultBlob)
    ) {
      return false;
    }
  }
  return true;
}

export function parseBackupEntries(entries: Record<string, Uint8Array>): UnpackBackupResult {
  const manifestBytes = entries['manifest.json'];
  if (!manifestBytes) {
    return { ok: false, error: 'File ZIP tidak memiliki manifest.json SILO yang valid.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(manifestBytes));
  } catch {
    return { ok: false, error: 'manifest.json rusak dan tidak dapat dibaca.' };
  }

  if (!isValidManifest(parsed)) {
    return {
      ok: false,
      error: 'Format atau versi skema backup SILO tidak cocok. Data lokal Anda tetap aman.',
    };
  }

  const readBlob = (ptr: BlobPointer): Blob | null => {
    const bytes = entries[ptr.path];
    if (!bytes) {
      return null;
    }
    return uint8ToBlob(bytes, ptr.mimeType);
  };

  const selfieBlobs: Array<Blob> = [];
  for (const ptr of parsed.profile.selfieFaceBlobs) {
    const blob = readBlob(ptr);
    if (!blob) {
      return { ok: false, error: `Aset selfie hilang di dalam ZIP (${ptr.path}).` };
    }
    selfieBlobs.push(blob);
  }

  const restoredProfile: UserProfile = {
    ...parsed.profile,
    selfieFaceBlobs: selfieBlobs,
  };

  const restoredItems: Array<WardrobeItem> = [];
  for (const item of parsed.items) {
    const blob = readBlob(item.imageBlob);
    if (!blob) {
      return { ok: false, error: `Foto baju hilang di dalam ZIP (${item.imageBlob.path}).` };
    }
    const { imageBlob: _ptr, ...rest } = item;
    restoredItems.push({ ...rest, imageBlob: blob });
  }

  const restoredOutfits: Array<SavedOutfit> = [];
  for (const outfit of parsed.outfits) {
    const previewBlob = readBlob(outfit.compositePreviewBlob);
    if (!previewBlob) {
      return {
        ok: false,
        error: `Preview look hilang di dalam ZIP (${outfit.compositePreviewBlob.path}).`,
      };
    }
    const { compositePreviewBlob: _cPtr, tryOnResultBlob: tPtr, ...rest } = outfit;
    const restoredOutfit: SavedOutfit = {
      ...rest,
      compositePreviewBlob: previewBlob,
    };
    if (tPtr) {
      const tryOnBlob = readBlob(tPtr);
      if (!tryOnBlob) {
        return { ok: false, error: `Hasil AI Try-On hilang di dalam ZIP (${tPtr.path}).` };
      }
      restoredOutfit.tryOnResultBlob = tryOnBlob;
    }
    restoredOutfits.push(restoredOutfit);
  }

  return {
    ok: true,
    exportedAt: parsed.exportedAt,
    bundle: {
      profile: restoredProfile,
      items: restoredItems,
      outfits: restoredOutfits,
      logs: parsed.logs,
    },
  };
}

export async function packBackupArchive(bundle: BackupBundle): Promise<Uint8Array> {
  const entries = await buildBackupEntries(bundle);
  return zipSync(entries, { level: 6 });
}

export function unpackBackupArchive(zipBytes: Uint8Array): UnpackBackupResult {
  try {
    const entries = unzipSync(zipBytes);
    return parseBackupEntries(entries);
  } catch {
    return {
      ok: false,
      error: 'File bukan arsip ZIP yang valid atau sudah korup. Data lokal Anda tidak berubah.',
    };
  }
}

export function formatBackupFilename(now = new Date()): string {
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `silo-backup-${yyyy}${mm}${dd}.zip`;
}

export async function exportBackupZipFromDb(): Promise<{
  blob: Blob;
  filename: string;
  itemCount: number;
  outfitCount: number;
  logCount: number;
}> {
  const profile = await db.profile.get('me');
  if (!profile) {
    throw new Error('Profil belum tersedia untuk diekspor.');
  }
  const [items, outfits, logs] = await Promise.all([
    db.items.toArray(),
    db.outfits.toArray(),
    db.logs.toArray(),
  ]);

  const entries = await buildBackupEntries({ profile, items, outfits, logs });
  const zipped = await runWorkerZipPack(entries);
  const copy = new Uint8Array(zipped.byteLength);
  copy.set(zipped);

  return {
    blob: new Blob([copy.buffer], { type: 'application/zip' }),
    filename: formatBackupFilename(),
    itemCount: items.length,
    outfitCount: outfits.length,
    logCount: logs.length,
  };
}

export async function inspectBackupZipFile(file: Blob): Promise<UnpackBackupResult> {
  try {
    const buffer = await file.arrayBuffer();
    const entries = await runWorkerZipUnpack(buffer);
    return parseBackupEntries(entries);
  } catch {
    return {
      ok: false,
      error: 'File bukan arsip ZIP yang valid atau sudah korup. Data lokal Anda tidak berubah.',
    };
  }
}

export async function restoreBackupBundleToDb(bundle: BackupBundle): Promise<void> {
  await db.transaction('rw', [db.profile, db.items, db.outfits, db.logs], async () => {
    await db.profile.clear();
    await db.items.clear();
    await db.outfits.clear();
    await db.logs.clear();

    await db.profile.put(bundle.profile);
    if (bundle.items.length > 0) {
      await db.items.bulkPut(bundle.items);
    }
    if (bundle.outfits.length > 0) {
      await db.outfits.bulkPut(bundle.outfits);
    }
    if (bundle.logs.length > 0) {
      await db.logs.bulkPut(bundle.logs);
    }
  });
}
