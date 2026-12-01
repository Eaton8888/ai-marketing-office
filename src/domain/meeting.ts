import { mergeMembers } from './members';
import { routeParticipants } from './routing';
import { uid } from '../utils/id';
import {
  EXTERNAL_TAG,
  MULTI_TAG,
  SAVER_TAG,
  type AnalysisKind,
  type Meeting,
  type MeetingMode,
  type MeetingOutput,
  type MemberOverride,
  type Todo,
} from '../types';

export function emptyOutput(): MeetingOutput {
  return {
    coreQuestion: '',
    prosCons: '',
    planA: '',
    planB: '',
    planC: '',
    costRisk: '',
    recommendation: '',
    kpi: '',
    top3: ['', '', ''],
    memberViews: [],
    opposition: '',
    risksToVerify: '',
  };
}

export function analysisKindFor(mode: MeetingMode): AnalysisKind {
  if (mode === 'external') return EXTERNAL_TAG;
  if (mode === 'saver') return SAVER_TAG;
  return MULTI_TAG;
}

export function buildMeeting(
  question: string,
  mode: MeetingMode,
  overrides: Record<string, MemberOverride>,
  now = new Date(),
): Meeting {
  const members = mergeMembers(overrides);
  const routed = routeParticipants(question, members, mode);
  const iso = now.toISOString();
  return {
    id: uid(),
    question,
    mode,
    participantIds: routed.ids,
    routingMethod: 'rule-based-keywords',
    routingNote: routed.note,
    modeTag: routed.modeTag,
    keywordHits: routed.hits,
    status: mode === 'external' ? '待外部回覆' : '待分析',
    analysisKind: analysisKindFor(mode),
    analysisSource: 'none',
    errorMessage: null,
    externalPrompt: null,
    output: emptyOutput(),
    createdAt: iso,
    updatedAt: iso,
  };
}

export function todosFromMeeting(meeting: Meeting, existing: Todo[], now = new Date().toISOString()): {
  todos: Todo[];
  skipped: number;
} {
  const have = new Set(existing.filter((todo) => todo.meetingId === meeting.id).map((todo) => todo.text));
  const todos: Todo[] = [];
  let skipped = 0;
  for (const raw of meeting.output.top3) {
    const text = raw.trim();
    if (!text) continue;
    if (have.has(text)) {
      skipped += 1;
      continue;
    }
    have.add(text);
    todos.push({
      id: uid(),
      text: text.slice(0, 200),
      done: false,
      meetingId: meeting.id,
      createdAt: now,
    });
  }
  return { todos, skipped };
}
