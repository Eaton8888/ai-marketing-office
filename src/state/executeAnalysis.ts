import { BackendModelProvider } from '../ai/backendProvider';
import { emptyOutput } from '../domain/meeting';
import { parseMemberJson, parseModelReply } from '../domain/parseReply';
import { buildMemberPrompt, buildSimulationPrompt, stitchMemberViews } from '../domain/prompt';
import { planCalls, type CallPlan } from '../domain/quota';
import type { KnowledgeEntry, Meeting, MeetingOutput, Member, Settings } from '../types';

export async function executeAnalysis(input: {
  meeting: Meeting;
  members: Member[];
  knowledge: KnowledgeEntry[];
  settings: Settings;
  token: string;
  signal: AbortSignal;
}): Promise<{ output: MeetingOutput; source: 'backend' | 'mock'; calls: number; degraded: string | null; shape: CallPlan['shape'] }> {
  const participants = input.meeting.participantIds
    .map((id) => input.members.find((member) => member.id === id))
    .filter((member): member is Member => !!member);
  const plan = planCalls(input.meeting.mode, participants.length, input.settings.maxCallsPerMeeting);
  const provider = new BackendModelProvider(input.settings.backendUrl, input.token, input.settings.paidApiApproved);
  let mock = false;
  const call = async (content: string) => {
    const response = await provider.complete({
      messages: [{ role: 'user', content }],
      maxOutputTokens: input.settings.outputLengthCap > 0 ? input.settings.outputLengthCap : 1500,
      signal: input.signal,
    });
    if (response.mock) mock = true;
    return response.text;
  };
  if (plan.shape === 'single-simulation') {
    const text = await call(buildSimulationPrompt(input.meeting.question, participants, input.knowledge));
    const parsed = parseModelReply(text, participants.map((member) => member.id));
    if (!parsed.ok) throw new Error(parsed.error);
    return { output: parsed.value.output, source: mock ? 'mock' : 'backend', calls: 1, degraded: plan.degraded, shape: plan.shape };
  }
  const views = [];
  const limit = Math.min(plan.calls, participants.length);
  for (let index = 0; index < limit; index += 1) {
    const member = participants[index];
    if (!member) continue;
    if (input.signal.aborted) throw new DOMException('已停止', 'AbortError');
    const text = await call(buildMemberPrompt(input.meeting.question, member, input.knowledge));
    const view = parseMemberJson(text, member.id);
    if (!view) throw new Error(`${member.name} 的回覆無法解析，已停止，不填入假結論。`);
    views.push(view);
  }
  const stitched = stitchMemberViews(views);
  const output: MeetingOutput = {
    ...emptyOutput(),
    ...stitched,
    coreQuestion: input.meeting.question,
    recommendation: '',
    risksToVerify: plan.degraded ?? '這次沒有另做彙整呼叫。最推薦方案請人工填寫。',
  };
  return { output, source: mock ? 'mock' : 'backend', calls: views.length, degraded: plan.degraded, shape: plan.shape };
}
