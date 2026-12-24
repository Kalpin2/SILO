import { useEffect } from 'react';
import type { AppTab } from '../components/layout/AppShell';

export interface GlobalShortcutsOptions {
  onTogglePalette: () => void;
  onSelectTab: (tab: AppTab) => void;
  paletteOpen: boolean;
}

const NUMBER_TAB_MAP: Record<string, AppTab> = {
  '1': 'closet',
  '2': 'studio',
  '3': 'foryou',
  '4': 'looks',
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object' || !('tagName' in target)) {
    return false;
  }
  const tag = String(target.tagName).toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return 'isContentEditable' in target && target.isContentEditable === true;
}

export function useGlobalShortcuts({
  onTogglePalette,
  onSelectTab,
  paletteOpen,
}: GlobalShortcutsOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onTogglePalette();
        return;
      }

      if (paletteOpen || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (isEditableElement(event.target)) {
        return;
      }

      const tab = NUMBER_TAB_MAP[event.key];
      if (tab) {
        event.preventDefault();
        onSelectTab(tab);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onTogglePalette, onSelectTab, paletteOpen]);
}
