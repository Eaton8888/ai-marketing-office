import type { CacheEntry, KnowledgeEntry, MeetingMode, MeetingOutput, Settings, UsageCounter } from '../types';

export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function callsOnDay(usage: UsageCounter, date = new Date()): number {
  return usage.day === dayKey(date) ? usage.calls : 0;
}

export function reserveCalls(usage: UsageCounter, count: number, date = new Date()): UsageCounter {
  const day = dayKey(date);
  const calls = usage.day === day ? usage.calls : 0;
  return { day, calls: calls + count };
}

export interface SpendCheck {
  ok: boolean;
  reason: string | null;
}

export function checkSpend(settings: Settings, usage: UsageCounter, needed: number, date = new Date()): SpendCheck {
  if (!Number.isInteger(needed) || needed < 1) return { ok: false, reason: '這次不需要呼叫模型。' };
  if (settings.maxCallsPerMeeting <= 0) {
    return { ok: false, reason: '每次會議呼叫上限尚未設定（目前是 0，不代表剩餘 0%）。請先在資料頁設定上限，或改用外部 AI 分析。' };
  }
  if (needed > settings.maxCallsPerMeeting) {
    return { ok: false, reason: `這次需要 ${needed} 次呼叫，超過每次會議上限 ${settings.maxCallsPerMeeting}。` };
  }
  if (settings.dailyCallCap <= 0) {
    return { ok: false, reason: '每日呼叫上限尚未設定（目前是 0，不是剩餘額度）。請先設定，或改用外部 AI 分析。' };
  }
  const used = callsOnDay(usage, date);
  if (used + needed > settings.dailyCallCap) {
    return { ok: false, reason: `此瀏覽器今日已送出 ${used} 次，再送 ${needed} 次會超過每日上限 ${settings.dailyCallCap}。` };
  }
  return { ok: true, reason: null };
}

export interface CallPlan {
  calls: number;
  degraded: string | null;
  shape: 'single-simulation' | 'independent';
}

export function planCalls(mode: MeetingMode, participantCount: number, maxCalls: number): CallPlan {
  if (mode === 'external') return { calls: 0, degraded: null, shape: 'single-simulation' };
  if (mode === 'saver' || mode === 'quick') return { calls: 1, degraded: null, shape: mode === 'saver' ? 'single-simulation' : 'independent' };
  if (maxCalls <= 1) {
    return {
      calls: 1,
      degraded: `已降級：每次會議上限只允許 ${maxCalls} 次呼叫，這場改為單次模型多角色模擬，不再逐一獨立呼叫。`,
      shape: 'single-simulation',
    };
  }
  const calls = Math.min(participantCount, maxCalls);
  const degraded = calls < participantCount ? `已降級：出席 ${participantCount} 人，這次只獨立呼叫 ${calls} 位（含上限）。未呼叫的成員不會有模型意見。` : null;
  return { calls, degraded, shape: 'independent' };
}

export function cacheKey(input: {
  question: string;
  mode: MeetingMode;
  participantIds: string[];
  knowledge: KnowledgeEntry[];
  outputLengthCap: number;
  shape: CallPlan['shape'];
}): string {
  const kb = input.knowledge
    .map((entry) => `${entry.id}\u001f${entry.updatedAt}\u001f${entry.content}`)
    .sort()
    .join('\u001e');
  return hash(`${input.mode}|${input.shape}|${input.outputLengthCap}|${[...input.participantIds].sort().join(',')}|${input.question.trim()}|${kb}`);
}

export function findCache(entries: CacheEntry[], key: string): CacheEntry | null {
  return entries.find((entry) => entry.key === key) ?? null;
}

export function rememberCache(entries: CacheEntry[], entry: CacheEntry): CacheEntry[] {
  return [entry, ...entries.filter((item) => item.key !== entry.key)].slice(0, 30);
}

export function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = (h * 33) ^ text.charCodeAt(i);
  return (h >>> 0).toString(16);
}

export function mockMeetingOutput(question: string): MeetingOutput {
  return {
    coreQuestion: `【測試用模擬輸出，不是真實分析】${question}`,
    prosCons: '【測試用模擬輸出，不是真實分析】此段只用來確認流程。',
    planA: '模擬方案 A',
    planB: '模擬方案 B',
    planC: '模擬方案 C',
    costRisk: '模擬風險',
    recommendation: '模擬不提供真實建議',
    kpi: '模擬 KPI',
    top3: ['檢查這是模擬', '不要當成結論', '改接正式後端前先核准'],
    memberViews: [],
    opposition: '【測試用模擬輸出，不是真實分析】Zero 的反方在正式回答才會出現。',
    risksToVerify: '這不是模型分析。',
  };
}
