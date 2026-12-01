import { mergeMembers } from './members';
import { routeParticipants } from './routing';
import { uid } from '../utils/id';
import {
  MEETING_STATUS,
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
  };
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
    status: MEETING_STATUS,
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
