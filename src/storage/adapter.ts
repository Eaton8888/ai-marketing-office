/**
 * Persistence boundary.
 * Phase 1 uses LocalStorageAdapter only.
 *
 * TODO(phase-3): add a Google Sheets or database adapter behind this interface.
 * Credentials and service accounts must stay on a backend. Do not implement
 * remote access here, and do not put secrets in the frontend.
 */
export interface StorageAdapter {
  load(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  loadSync(key: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  }

  saveSync(key: string, value: string): void {
    localStorage.setItem(key, value);
  }

  async load(key: string): Promise<string | null> {
    return this.loadSync(key);
  }

  async save(key: string, value: string): Promise<void> {
    this.saveSync(key, value);
  }

  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
  }
}

export const localStorageAdapter = new LocalStorageAdapter();

export class GoogleSheetsAdapter implements StorageAdapter {
  constructor(spreadsheetId: string) {
    void spreadsheetId;
  }

  async load(): Promise<string | null> {
    throw new Error('Google Sheets 轉接器尚未實作（第三階段）。');
  }

  async save(): Promise<void> {
    throw new Error('Google Sheets 轉接器尚未實作（第三階段）。');
  }

  async remove(): Promise<void> {
    throw new Error('Google Sheets 轉接器尚未實作（第三階段）。');
  }
}

export class BackendDatabaseAdapter implements StorageAdapter {
  constructor(baseUrl: string) {
    void baseUrl;
  }

  async load(): Promise<string | null> {
    throw new Error('後端資料庫轉接器尚未實作。');
  }

  async save(): Promise<void> {
    throw new Error('後端資料庫轉接器尚未實作。');
  }

  async remove(): Promise<void> {
    throw new Error('後端資料庫轉接器尚未實作。');
  }
}
