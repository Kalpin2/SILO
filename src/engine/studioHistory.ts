import type { HairConfig, OutfitLayerPlacement } from '../db/schema';

export const MAX_STUDIO_HISTORY = 30;

export interface StudioSnapshot {
  layers: Array<OutfitLayerPlacement>;
  hairConfig: HairConfig;
}

export interface StudioHistoryState {
  entries: Array<StudioSnapshot>;
  cursor: number;
  snapshotA: StudioSnapshot | null;
}

export function cloneStudioSnapshot(snapshot: StudioSnapshot): StudioSnapshot {
  return {
    layers: snapshot.layers.map((layer) => ({ ...layer })),
    hairConfig: { ...snapshot.hairConfig },
  };
}

export function createStudioHistory(initial: StudioSnapshot): StudioHistoryState {
  return {
    entries: [cloneStudioSnapshot(initial)],
    cursor: 0,
    snapshotA: null,
  };
}

export function getCurrentSnapshot(history: StudioHistoryState): StudioSnapshot {
  const current = history.entries[history.cursor];
  if (current) {
    return current;
  }
  const fallback = history.entries[0];
  if (fallback) {
    return fallback;
  }
  return {
    layers: [],
    hairConfig: {
      mode: 'custom_overlay',
      styleId: 'm_two_block',
      colorHex: '#181818',
      shoulderFall: 'front',
      scaleOffset: 0,
    },
  };
}

export function canUndo(history: StudioHistoryState): boolean {
  return history.cursor > 0;
}

export function canRedo(history: StudioHistoryState): boolean {
  return history.cursor < history.entries.length - 1;
}

export function pushStudioState(
  history: StudioHistoryState,
  next: StudioSnapshot,
): StudioHistoryState {
  const truncated = history.entries.slice(0, history.cursor + 1);
  truncated.push(cloneStudioSnapshot(next));
  const bounded =
    truncated.length > MAX_STUDIO_HISTORY
      ? truncated.slice(truncated.length - MAX_STUDIO_HISTORY)
      : truncated;

  return {
    entries: bounded,
    cursor: bounded.length - 1,
    snapshotA: history.snapshotA,
  };
}

export function undoStudioState(history: StudioHistoryState): StudioHistoryState {
  if (!canUndo(history)) {
    return history;
  }
  return {
    ...history,
    cursor: history.cursor - 1,
  };
}

export function redoStudioState(history: StudioHistoryState): StudioHistoryState {
  if (!canRedo(history)) {
    return history;
  }
  return {
    ...history,
    cursor: history.cursor + 1,
  };
}

export function captureCompareSlotA(history: StudioHistoryState): StudioHistoryState {
  return {
    ...history,
    snapshotA: cloneStudioSnapshot(getCurrentSnapshot(history)),
  };
}

export function clearCompareSlotA(history: StudioHistoryState): StudioHistoryState {
  return {
    ...history,
    snapshotA: null,
  };
}
