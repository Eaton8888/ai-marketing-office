import { createInitialState } from '../domain/defaults';
import { validateState } from '../domain/validate';
import type { AppState } from '../types';
import { localStorageAdapter } from './adapter';

export const STORAGE_KEY = 'ai-marketing-office.v1';
export const CORRUPT_KEY = 'ai-marketing-office.v1.corrupt';

export function loadState(): { state: AppState; warning: string | null } {
  let raw: string | null;
  try {
    raw = localStorageAdapter.loadSync(STORAGE_KEY);
  } catch {
    return {
      state: createInitialState(),
      warning: '無法讀取 localStorage。這次工作階段會使用空白範本。',
    };
  }
  if (!raw) return { state: createInitialState(), warning: null };
  try {
    const result = validateState(JSON.parse(raw) as unknown);
    if (!result.ok) {
      preserveCorrupt(raw);
      return {
        state: createInitialState(),
        warning: `本地資料無法通過驗證（${result.error}）。原始文字已另外保留，目前改用空白範本。`,
      };
    }
    return { state: result.state, warning: null };
  } catch {
    preserveCorrupt(raw);
    return {
      state: createInitialState(),
      warning: '本地資料不是有效 JSON。原始文字已另外保留，目前改用空白範本。',
    };
  }
}

export function saveState(state: AppState): string | null {
  try {
    localStorageAdapter.saveSync(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch {
    return '寫入 localStorage 失敗，可能已超過瀏覽器容量。請立刻匯出 JSON，否則後續變更可能無法保存。';
  }
}

export function readCorrupt(): string | null {
  try {
    return localStorageAdapter.loadSync(CORRUPT_KEY);
  } catch {
    return null;
  }
}

function preserveCorrupt(raw: string): void {
  try {
    localStorageAdapter.saveSync(CORRUPT_KEY, raw);
  } catch {
    // The browser refused even the backup write. The warning still tells the user to export.
  }
}
