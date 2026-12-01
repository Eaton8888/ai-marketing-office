import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import knowledgeSeed from '../data/knowledge-seed.json';
import { createInitialState } from './defaults';
import { buildMeeting, todosFromMeeting } from './meeting';
import { MEMBER_SEEDS, mergeMembers } from './members';
import { routeParticipants, shouldBlockDuplicate } from './routing';
import { parseImport, serializeState, validateState } from './validate';
import { MEETING_STATUS, SAVER_TAG } from '../types';

const members = mergeMembers({});

describe('roster', () => {
  it('keeps the confirmed eight and no Leo', () => {
    expect(MEMBER_SEEDS.map((member) => member.id)).not.toContain('leo');
    expect(members.filter((member) => member.group === 'core').map((member) => member.id)).toEqual(['atlas', 'ace', 'muse', 'nova', 'zero']);
    expect(members.filter((member) => member.group === 'advisor').map((member) => member.id)).toEqual(['morgan', 'byte', 'hunter']);
    for (const member of members) expect(member.roleInstructions).toContain('不可盲從');
  });

  it('ships only generic knowledge templates', () => {
    for (const entry of knowledgeSeed) {
      const blob = `${entry.title}\n${entry.content}`;
      expect(blob.toLowerCase()).not.toContain('leo');
      expect(blob).not.toMatch(/\d{5,}/);
      expect(blob).not.toMatch(/NT\$|新台幣/);
    }
  });
});

describe('routing', () => {
  it('picks Ace for an ads question and keeps Zero in a brief meeting', () => {
    const quick = routeParticipants('Meta 廣告預算要不要調', members, 'quick');
    expect(quick.ids).toEqual(['ace']);
    const brief = routeParticipants('Meta 廣告預算要不要調', members, 'brief');
    expect(brief.ids).toEqual(['ace', 'morgan', 'zero']);
  });

  it('routes content to Muse and partnerships to Hunter', () => {
    expect(routeParticipants('短影音腳本', members, 'quick').ids).toEqual(['muse']);
    expect(routeParticipants('異業合作怎麼談', members, 'quick').ids).toEqual(['hunter']);
    const saver = routeParticipants('短影音腳本', members, 'saver');
    expect(saver.ids).toEqual(['muse', 'zero']);
    expect(saver.modeTag).toBe(SAVER_TAG);
  });

  it('does not convene everyone unless the mode says so', () => {
    const saver = routeParticipants('你好', members, 'saver');
    expect(saver.ids).toEqual(['atlas']);
    const full = routeParticipants('你好', members, 'full');
    expect(full.ids).toHaveLength(8);
  });

  it('blocks a duplicate submit for three seconds', () => {
    const now = Date.parse('2026-01-01T00:00:02.000Z');
    expect(shouldBlockDuplicate({ question: '腳本', mode: 'saver', createdAt: '2026-01-01T00:00:00.000Z' }, '腳本', 'saver', now)).toBe(true);
    expect(shouldBlockDuplicate({ question: '腳本', mode: 'saver', createdAt: '2026-01-01T00:00:00.000Z' }, '腳本', 'quick', now)).toBe(false);
  });
});

describe('meetings and import', () => {
  it('creates an empty template and round-trips', () => {
    const meeting = buildMeeting('短影音腳本', 'saver', {});
    expect(meeting.status).toBe(MEETING_STATUS);
    expect(meeting.output.planA).toBe('');
    expect(meeting.output.top3).toEqual(['', '', '']);
    expect(meeting.routingMethod).toBe('rule-based-keywords');
    const state = { ...createInitialState('2026-01-01T00:00:00.000Z'), meetings: [meeting] };
    const parsed = validateState(JSON.parse(serializeState(state)) as unknown);
    expect(parsed.ok).toBe(true);
    const todos = todosFromMeeting({ ...meeting, output: { ...meeting.output, top3: ['寫標題', '', '寫標題'] } }, []);
    expect(todos.todos.map((todo) => todo.text)).toEqual(['寫標題']);
  });

  it('accepts the documented sample and rejects fake AI status', () => {
    const sample = JSON.parse(readFileSync(resolve('docs/sample-import.json'), 'utf8')) as unknown;
    const parsed = parseImport(JSON.stringify(sample));
    expect(parsed.ok).toBe(true);
    const bad = JSON.parse(JSON.stringify(sample)) as { meetings: { status: string }[] };
    bad.meetings[0].status = '已完成';
    expect(validateState(bad).ok).toBe(false);
  });
});
