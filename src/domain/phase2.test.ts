import { describe, expect, it } from 'vitest';
import { createInitialState } from './defaults';
import { buildExternalPrompt, selectKnowledge } from './prompt';
import { parseModelReply } from './parseReply';
import { cacheKey, checkSpend, findCache, planCalls, rememberCache } from './quota';
import { mergeMembers } from './members';
import { routeParticipants } from './routing';
import { EXTERNAL_TAG } from '../types';

const members = mergeMembers({});
const knowledge = createInitialState('2026-01-01T00:00:00.000Z').knowledge;

describe('external prompt and parsing', () => {
  it('builds a prompt that names the route, Zero, and the JSON schema', () => {
    const routed = routeParticipants('短影音腳本', members, 'external');
    expect(routed.modeTag).toBe(EXTERNAL_TAG);
    expect(routed.ids).toContain('muse');
    const prompt = buildExternalPrompt({
      question: '短影音腳本',
      members,
      participantIds: routed.ids,
      knowledge,
      routingNote: routed.note,
    });
    expect(prompt).toContain('外部 AI 分析');
    expect(prompt).toContain('規則式');
    expect(prompt).toContain('zero');
    expect(prompt).toContain('不可附和');
    expect(prompt).toContain('"top3"');
    expect(prompt).not.toContain('NT$');
  });

  it('parses fenced JSON and rejects an empty reply', () => {
    const raw = '說明\n```json\n{"coreQuestion":"主題","recommendation":"先小測","top3":["寫腳本","拍一條","看完播"],"memberViews":[{"memberId":"muse","view":"先講痛點","reasons":"比較好懂"}],"opposition":"沒有受眾證據","decisionTitle":"先測","decision":"只拍一條"}\n```';
    const parsed = parseModelReply(raw, ['muse', 'zero']);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.output.coreQuestion).toBe('主題');
      expect(parsed.value.output.top3[0]).toBe('寫腳本');
      expect(parsed.value.output.memberViews[0]?.memberId).toBe('muse');
      expect(parsed.value.decisionTitle).toBe('先測');
    }
    expect(parseModelReply('   ', ['muse']).ok).toBe(false);
    const bad = parseModelReply('{"hello":1}', ['muse']);
    expect(bad.ok).toBe(false);
  });

  it('selects a knowledge entry when the question shares its category words', () => {
    const picked = selectKnowledge('廣告預算怎麼分配', knowledge);
    expect(picked.some((entry) => entry.category === '廣告預算')).toBe(true);
  });
});

describe('caps and cache', () => {
  it('blocks calls when caps are still zero and counts a real daily total', () => {
    const settings = { ...createInitialState().settings, maxCallsPerMeeting: 0, dailyCallCap: 0 };
    expect(checkSpend(settings, { day: '2026-01-01', calls: 0 }, 1, new Date('2026-01-01T00:00:00Z')).ok).toBe(false);
    const ready = { ...settings, maxCallsPerMeeting: 2, dailyCallCap: 3 };
    expect(checkSpend(ready, { day: '2026-01-01', calls: 2 }, 2, new Date('2026-01-01T00:00:00Z')).ok).toBe(false);
    expect(checkSpend(ready, { day: '2026-01-01', calls: 1 }, 1, new Date('2026-01-01T00:00:00Z')).ok).toBe(true);
  });

  it('degrades a full meeting to one simulation when the per-meeting cap is 1', () => {
    const plan = planCalls('full', 8, 1);
    expect(plan.calls).toBe(1);
    expect(plan.shape).toBe('single-simulation');
    expect(plan.degraded).toContain('已降級');
  });

  it('keeps the same cache key for the same input and misses when knowledge changes', () => {
    const base = {
      question: '短影音腳本',
      mode: 'saver' as const,
      participantIds: ['muse', 'zero'],
      knowledge,
      outputLengthCap: 1500,
      shape: 'single-simulation' as const,
    };
    const key = cacheKey(base);
    expect(cacheKey(base)).toBe(key);
    const changed = cacheKey({ ...base, knowledge: knowledge.map((entry, index) => (index === 0 ? { ...entry, content: '改過' } : entry)) });
    expect(changed).not.toBe(key);
    const stored = rememberCache([], { key, createdAt: '2026-01-01T00:00:00.000Z', source: 'mock', output: { ...knowledge[0] } as never });
    expect(findCache(stored, key)?.source).toBe('mock');
  });
});
