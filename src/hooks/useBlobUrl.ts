import { useCallback, useSyncExternalStore } from 'react';

interface BlobUrlEntry {
  url: string;
  refs: number;
}

const blobUrlCache = new WeakMap<Blob, BlobUrlEntry>();

function acquireBlobUrl(blob: Blob): string {
  const existing = blobUrlCache.get(blob);
  if (existing) {
    existing.refs += 1;
    return existing.url;
  }
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(blob, { url, refs: 1 });
  return url;
}

function releaseBlobUrl(blob: Blob): void {
  const existing = blobUrlCache.get(blob);
  if (!existing) {
    return;
  }
  existing.refs -= 1;
  if (existing.refs <= 0) {
    blobUrlCache.delete(blob);
    URL.revokeObjectURL(existing.url);
  }
}

export function useBlobUrl(blob: Blob | null | undefined): string | undefined {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!blob) {
        return () => {};
      }
      acquireBlobUrl(blob);
      onStoreChange();
      return () => {
        releaseBlobUrl(blob);
      };
    },
    [blob],
  );

  const getSnapshot = useCallback(() => {
    if (!blob) {
      return undefined;
    }
    return blobUrlCache.get(blob)?.url;
  }, [blob]);

  return useSyncExternalStore(subscribe, getSnapshot, () => undefined);
}
