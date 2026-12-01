import { emptyOutput } from './meeting';
import type { MeetingOutput, MemberView } from '../types';

export interface ParsedReply {
  output: MeetingOutput;
  decisionTitle: string;
  decision: string;
  warnings: string[];
}

const OUTPUT_KEYS = ['coreQuestion', 'prosCons', 'planA', 'planB', 'planC', 'costRisk', 'recommendation', 'kpi'] as const;

export function parseMemberJson(text: string, fallbackId: string): MemberView | null {
  const jsonText = extractJson(text);
  if (!jsonText) return null;
  try {
    const value = JSON.parse(jsonText) as Record<string, unknown>;
    if (typeof value.view !== 'string') return null;
    return {
      memberId: typeof value.memberId === 'string' ? value.memberId : fallbackId,
      view: value.view.slice(0, 4000),
      reasons: typeof value.reasons === 'string' ? value.reasons.slice(0, 4000) : '',
    };
  } catch {
    return null;
  }
}

export function parseModelReply(text: string, allowedIds: string[]): { ok: true; value: ParsedReply } | { ok: false; error: string; partial: MeetingOutput } {
  const raw = text.trim();
  if (!raw) return { ok: false, error: '回覆是空的', partial: emptyOutput() };
  const jsonText = extractJson(raw);
  if (jsonText) {
    try {
      return normalize(JSON.parse(jsonText) as unknown, allowedIds, []);
    } catch {
      return { ok: false, error: '找到類似 JSON 的內容，但無法解析', partial: emptyOutput() };
    }
  }
  const headed = parseHeadings(raw);
  if (headed) {
    const result = normalize(headed, allowedIds, ['不是 JSON，已依標題對應欄位，請先預覽再決定是否匯入。']);
    return result;
  }
  return { ok: false, error: '沒有可解析的 JSON 或標題。請改貼 JSON，或改用下方欄位手動對應。', partial: emptyOutput() };
}

function extractJson(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced?.[1] ?? text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  return body.slice(start, end + 1);
}

function normalize(value: unknown, allowedIds: string[], warnings: string[]): { ok: true; value: ParsedReply } | { ok: false; error: string; partial: MeetingOutput } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'JSON 根節點必須是物件', partial: emptyOutput() };
  }
  const record = value as Record<string, unknown>;
  const output = emptyOutput();
  for (const key of OUTPUT_KEYS) {
    if (typeof record[key] === 'string') output[key] = (record[key] as string).slice(0, 8000);
  }
  if (Array.isArray(record.top3)) {
    const items = record.top3.filter((item): item is string => typeof item === 'string').map((item) => item.slice(0, 200));
    while (items.length < 3) items.push('');
    output.top3 = [items[0] ?? '', items[1] ?? '', items[2] ?? ''];
  } else {
    warnings.push('top3 不是 3 個字串，已留空。');
  }
  if (Array.isArray(record.memberViews)) {
    output.memberViews = record.memberViews
      .map((item) => readView(item, allowedIds))
      .filter((item): item is MemberView => item !== null)
      .slice(0, 8);
  }
  if (typeof record.opposition === 'string') output.opposition = record.opposition.slice(0, 8000);
  if (typeof record.risksToVerify === 'string') output.risksToVerify = record.risksToVerify.slice(0, 8000);
  if (!output.opposition && output.memberViews.some((view) => view.memberId === 'zero')) {
    const zero = output.memberViews.find((view) => view.memberId === 'zero');
    output.opposition = `${zero?.view ?? ''}\n${zero?.reasons ?? ''}`.trim();
  }
  const decisionTitle = typeof record.decisionTitle === 'string' ? record.decisionTitle.slice(0, 160) : '';
  const decision = typeof record.decision === 'string' ? record.decision.slice(0, 8000) : '';
  if (!output.coreQuestion && !output.recommendation && output.memberViews.length === 0) {
    return { ok: false, error: 'JSON 裡沒有核心問題、建議或成員觀點', partial: output };
  }
  return { ok: true, value: { output, decisionTitle, decision, warnings } };
}

function readView(value: unknown, allowedIds: string[]): MemberView | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.memberId !== 'string' || !allowedIds.includes(record.memberId)) return null;
  if (typeof record.view !== 'string') return null;
  return {
    memberId: record.memberId,
    view: record.view.slice(0, 4000),
    reasons: typeof record.reasons === 'string' ? record.reasons.slice(0, 4000) : '',
  };
}

function parseHeadings(text: string): Record<string, unknown> | null {
  const map: Record<string, keyof MeetingOutput | 'decision'> = {
    核心問題: 'coreQuestion',
    正方與反方觀點: 'prosCons',
    建議方案A: 'planA',
    建議方案B: 'planB',
    建議方案C: 'planC',
    成本及風險: 'costRisk',
    最推薦方案: 'recommendation',
    KPI: 'kpi',
    風險與待驗證: 'risksToVerify',
    反方: 'opposition',
  };
  const found: Record<string, unknown> = {};
  const lines = text.split(/\n/);
  let current: string | null = null;
  const buf: string[] = [];
  const flush = () => {
    if (!current) return;
    const value = buf.join('\n').trim();
    if (current === 'top3') {
      found.top3 = value.split('\n').map((line) => line.replace(/^[-*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 3);
    } else found[current] = value;
    buf.length = 0;
  };
  for (const line of lines) {
    const heading = line.replace(/^#+\s*/, '').replace(/[【】:：]/g, '').trim();
    const key = map[heading] ?? (heading.includes('今日') ? 'top3' : null);
    if (key) {
      flush();
      current = key === 'opposition' ? 'opposition' : key;
      continue;
    }
    if (current) buf.push(line);
  }
  flush();
  return Object.keys(found).length >= 2 ? found : null;
}
