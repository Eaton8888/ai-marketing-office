import type { KnowledgeEntry, MeetingOutput, Member, MemberView } from '../types';

export const REPLY_SCHEMA = {
  coreQuestion: 'string',
  memberViews: [{ memberId: 'atlas', view: 'string', reasons: 'string' }],
  opposition: 'string，必須由 Zero 提出，不可附和',
  risksToVerify: 'string',
  prosCons: 'string',
  planA: 'string',
  planB: 'string',
  planC: 'string',
  costRisk: 'string',
  recommendation: 'string',
  kpi: 'string',
  top3: ['string', 'string', 'string'],
  decisionTitle: 'string',
  decision: 'string',
} as const;

export function selectKnowledge(question: string, entries: KnowledgeEntry[], limit = 8): KnowledgeEntry[] {
  const q = question.toLowerCase();
  const scored = entries
    .map((entry) => {
      const hay = `${entry.category}\n${entry.title}\n${entry.content}`.toLowerCase();
      let score = 0;
      if (entry.category.length >= 2 && q.includes(entry.category.toLowerCase())) score += 6;
      const parts = q.split(/[^\p{Script=Han}a-z0-9]+/u).filter((part) => part.length >= 2);
      for (const part of parts) if (hay.includes(part)) score += Math.min(part.length, 8);
      if (q && hay.includes(q.slice(0, 12))) score += 4;
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score);
  const hit = scored.filter((item) => item.score > 0).slice(0, limit).map((item) => item.entry);
  if (hit.length > 0) return hit;
  return entries.filter((entry) => entry.content.trim().length > 0).slice(0, 3);
}

export function buildExternalPrompt(input: {
  question: string;
  members: Member[];
  participantIds: string[];
  knowledge: KnowledgeEntry[];
  routingNote: string;
}): string {
  const people = input.participantIds
    .map((id) => input.members.find((member) => member.id === id))
    .filter((member): member is Member => !!member);
  const knowledge = selectKnowledge(input.question, input.knowledge);
  const blocks = people
    .map((member) => {
      const oppose = member.id === 'zero' ? '\n你必須提出反方，不可附和其他成員。' : '\n請維持獨立觀點，不可盲從。';
      return `### ${member.name}｜${member.title}（${member.id}）\n職責：${member.responsibilities.join('、')}\n${member.roleInstructions}${oppose}`;
    })
    .join('\n\n');
  const kb =
    knowledge.length === 0
      ? '（知識庫沒有可用內容。請明確寫資料不足，不可捏造公司數字。）'
      : knowledge.map((entry) => `## ${entry.category}｜${entry.title}\n${entry.content}`).join('\n\n');
  return [
    '你正在協助一場行銷決策會議。這份提示由「AI 行銷策略指揮中心」產生，模式是「外部 AI 分析」。請只根據下面的上下文回答，不可捏造未提供的預算、庫存或廣告帳號數據。',
    '',
    `問題：${input.question}`,
    `出席路由（規則式，非你自行挑人）：${input.routingNote}`,
    `出席成員 id：${input.participantIds.join(', ')}`,
    '',
    '知識庫（可能是空白範本）：',
    kb,
    '',
    '成員角色：',
    blocks,
    '',
    '請先給一段人可讀的會議紀錄，標題依序包含：核心問題、每位成員觀點、反方（Zero）、風險與待驗證、建議方案 A/B/C、成本及風險、最推薦方案、KPI、今日三件事。',
    '接著只輸出一個 JSON 物件，不要加 Markdown 圍欄。結構如下：',
    JSON.stringify(REPLY_SCHEMA, null, 2),
    '',
    'JSON 規則：memberViews 每位出席者一筆，memberId 必須使用上面的 id。opposition 必須是 Zero 的反方，不能附和。top3 剛好 3 個字串。沒有證據就寫「資料不足」。',
  ].join('\n');
}

export function buildSimulationPrompt(question: string, members: Member[], knowledge: KnowledgeEntry[]): string {
  return buildExternalPrompt({
    question,
    members,
    participantIds: members.map((member) => member.id),
    knowledge,
    routingNote: '單次模型多角色模擬：請在同一次回答裡扮演下列所有角色，Zero 必須獨立反對。',
  });
}

export function buildMemberPrompt(question: string, member: Member, knowledge: KnowledgeEntry[]): string {
  const kb = selectKnowledge(question, knowledge, 4)
    .map((entry) => `${entry.category}｜${entry.title}：${entry.content}`)
    .join('\n');
  const oppose = member.id === 'zero' ? '你必須質疑假設並提出反方，不可附和。' : '維持獨立觀點，不可盲從。';
  return [
    `你只扮演 ${member.name}（${member.id}，${member.title}）。${oppose}`,
    member.roleInstructions,
    `問題：${question}`,
    kb ? `相關筆記：\n${kb}` : '知識庫沒有可用內容。',
    '只輸出 JSON：{"memberId":"' + member.id + '","view":"...","reasons":"..."}',
    '沒有證據就寫資料不足，不可捏造數字。',
  ].join('\n');
}

export function stitchMemberViews(views: MemberView[]): Pick<MeetingOutput, 'memberViews' | 'opposition' | 'prosCons'> {
  const opposition = views.find((view) => view.memberId === 'zero');
  const pros = views.filter((view) => view.memberId !== 'zero');
  return {
    memberViews: views,
    opposition: opposition ? `${opposition.view}\n${opposition.reasons}` : '',
    prosCons: [
      ...pros.map((view) => `${view.memberId}：${view.view}`),
      opposition ? `反方 Zero：${opposition.view}` : '尚未取得 Zero 的反方。',
    ].join('\n'),
  };
}
