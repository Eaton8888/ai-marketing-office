import knowledgeSeed from '../data/knowledge-seed.json';
import { DEFAULT_SETTINGS, type AppState, type KnowledgeEntry } from '../types';

interface SeedEntry {
  title: string;
  category: string;
  content: string;
}

export function createInitialState(now = new Date().toISOString()): AppState {
  const entries = knowledgeSeed as SeedEntry[];
  const knowledge: KnowledgeEntry[] = entries.map((entry, index) => ({
    id: `seed-${index + 1}`,
    title: entry.title,
    category: entry.category,
    content: entry.content,
    updatedAt: now,
  }));
  return {
    version: 2,
    memberOverrides: {},
    knowledge,
    meetings: [],
    decisions: [],
    todos: [],
    creatives: [],
    settings: { ...DEFAULT_SETTINGS },
    usage: { day: now.slice(0, 10), calls: 0 },
    analysisCache: [],
  };
}
