import type { AppState } from '../types';

export const IMPORT_SECTIONS = ['knowledge', 'meetings', 'decisions', 'todos', 'creatives', 'settings', 'memberOverrides'] as const;

export type ImportSection = (typeof IMPORT_SECTIONS)[number];

export function applyImport(current: AppState, incoming: AppState, how: 'merge' | 'replace', sections: ImportSection[]): AppState {
  const next: AppState = { ...current, version: 2, usage: current.usage, analysisCache: current.analysisCache };
  for (const section of sections) {
    if (section === 'settings') {
      next.settings =
        how === 'replace'
          ? { ...incoming.settings, paidApiApproved: false }
          : { ...current.settings, ...incoming.settings, paidApiApproved: false };
      continue;
    }
    if (section === 'memberOverrides') {
      next.memberOverrides = how === 'replace' ? { ...incoming.memberOverrides } : { ...current.memberOverrides, ...incoming.memberOverrides };
      continue;
    }
    if (how === 'replace') {
      next[section] = incoming[section] as never;
      continue;
    }
    const merged = new Map<string, { id: string }>();
    for (const item of current[section] as { id: string }[]) merged.set(item.id, item);
    for (const item of incoming[section] as { id: string }[]) merged.set(item.id, item);
    next[section] = [...merged.values()] as never;
  }
  return next;
}
