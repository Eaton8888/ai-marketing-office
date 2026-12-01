import { MEMBER_SEEDS } from './members';
import { analysisKindFor } from './meeting';
import { EXTERNAL_TAG, LEGACY_MEETING_STATUS, LEGACY_SAVER_TAG, MULTI_TAG, SAVER_TAG, type AnalysisKind, type AnalysisSource, type AppState, type CreativeStatus, type Meeting, type MeetingMode, type MeetingStatus, type MemberGroup, type MemberOverride, type MemberStatus, type QualityMode, type Settings } from '../types';

const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const SEED_IDS = new Set(MEMBER_SEEDS.map((member) => member.id));
const ALL_IDS = MEMBER_SEEDS.map((member) => member.id);
const MODES = new Set<MeetingMode>(['quick', 'brief', 'full', 'saver', 'external']);
const MEETING_STATUSES = new Set<MeetingStatus>([LEGACY_MEETING_STATUS, '待分析', '分析中', '完成', '失敗', '待外部回覆', '離線人工']);
const SAVER_TAGS = new Set([SAVER_TAG, LEGACY_SAVER_TAG]);
const GROUPS = new Set<MemberGroup>(['core', 'advisor']);
const STATUSES = new Set<MemberStatus>(['standby', 'thinking', 'offline']);
const CREATIVE = new Set<CreativeStatus>(['draft', 'review', 'live', 'paused']);
const QUALITY = new Set<QualityMode>(['auto', 'high', 'low']);
const TOP_KEYS = new Set([
  'app',
  'phase',
  'exportedAt',
  'version',
  'memberOverrides',
  'knowledge',
  'meetings',
  'decisions',
  'todos',
  'creatives',
  'settings',
  'usage',
  'analysisCache',
]);

function isPlain(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function parseImport(text: string): { ok: true; state: AppState } | { ok: false; error: string } {
  const cleaned = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  if (cleaned.length > 5_000_000) return { ok: false, error: '檔案超過 5MB' };
  try {
    return validateState(JSON.parse(cleaned) as unknown);
  } catch {
    return { ok: false, error: '檔案不是有效的 JSON' };
  }
}

export function validateState(input: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  const errors: string[] = [];
  if (!isPlain(input)) return { ok: false, error: '根節點必須是 JSON 物件' };
  if (input.app !== undefined && input.app !== 'ai-marketing-office') errors.push('app 必須是 ai-marketing-office');
  if (input.phase !== undefined && input.phase !== 1 && input.phase !== 2) errors.push('phase 必須是 1 或 2');
  if (input.version !== 1 && input.version !== 2) errors.push('需要 version: 1 或 2');
  for (const key of Object.keys(input)) {
    if (!TOP_KEYS.has(key)) errors.push(`不認識的欄位 ${key}`);
  }
  if (errors.length) return { ok: false, error: errors.slice(0, 3).join('；') };

  const memberOverrides = readOverrides(input.memberOverrides, errors);
  const knowledge = readKnowledge(input.knowledge, errors);
  const meetings = readMeetings(input.meetings, errors);
  const meetingIds = new Set((meetings ?? []).map((meeting) => meeting.id));
  const decisions = readDecisions(input.decisions, meetingIds, errors);
  const todos = readTodos(input.todos, meetingIds, errors);
  const creatives = readCreatives(input.creatives, errors);
  const settings = readSettings(input.settings, errors);
  if (errors.length || !memberOverrides || !knowledge || !meetings || !decisions || !todos || !creatives || !settings) {
    return { ok: false, error: errors.slice(0, 3).join('；') || '格式不正確' };
  }
  return {
    ok: true,
    state: {
      version: 2,
      memberOverrides,
      knowledge,
      meetings,
      decisions,
      todos,
      creatives,
      settings,
      usage: { day: new Date().toISOString().slice(0, 10), calls: 0 },
      analysisCache: [],
    },
  };
}

export function serializeState(state: AppState, now = new Date().toISOString()): string {
  return JSON.stringify(
    {
      app: 'ai-marketing-office',
      phase: 1,
      exportedAt: now,
      ...state,
    },
    null,
    2,
  );
}

function readOverrides(value: unknown, errors: string[]): Record<string, MemberOverride> | null {
  if (!isPlain(value)) {
    errors.push('memberOverrides 必須是物件');
    return null;
  }
  const out: Record<string, MemberOverride> = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!SEED_IDS.has(id)) {
      errors.push(`未知的成員 ${id}`);
      continue;
    }
    if (!isPlain(raw)) {
      errors.push(`${id} 的覆寫必須是物件`);
      continue;
    }
    for (const key of Object.keys(raw)) {
      if (key !== 'group' && key !== 'status' && key !== 'roleInstructions') errors.push(`${id} 含有不支援的欄位 ${key}`);
    }
    const override: MemberOverride = {};
    if (raw.group !== undefined) {
      if (!GROUPS.has(raw.group as MemberGroup)) errors.push(`${id} 的 group 不正確`);
      else override.group = raw.group as MemberGroup;
    }
    if (raw.status !== undefined) {
      if (!STATUSES.has(raw.status as MemberStatus)) errors.push(`${id} 的 status 不正確`);
      else override.status = raw.status as MemberStatus;
    }
    if (raw.roleInstructions !== undefined) {
      const text = asString(raw.roleInstructions, 1, 4000, `${id} 的角色說明`, errors);
      if (text !== null) override.roleInstructions = text;
    }
    if (Object.keys(override).length) out[id] = override;
  }
  return out;
}

function readKnowledge(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('knowledge 必須是陣列');
    return null;
  }
  if (value.length > 500) {
    errors.push('知識庫超過 500 筆');
    return null;
  }
  return value.map((item, index) => {
    if (!isPlain(item)) {
      errors.push(`知識庫第 ${index + 1} 筆不是物件`);
      return null;
    }
    const id = asId(item.id, `知識庫第 ${index + 1} 筆`, errors);
    const title = asString(item.title, 1, 120, `知識庫第 ${index + 1} 筆標題`, errors);
    const category = asString(item.category, 1, 40, `知識庫第 ${index + 1} 筆分類`, errors);
    const content = asString(item.content, 0, 20000, `知識庫第 ${index + 1} 筆內容`, errors);
    const updatedAt = asDate(item.updatedAt, `知識庫第 ${index + 1} 筆`, errors);
    if (!id || title === null || category === null || content === null || !updatedAt) return null;
    return { id, title, category, content, updatedAt };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
}

function readMeetings(value: unknown, errors: string[]): Meeting[] | null {
  if (!Array.isArray(value)) {
    errors.push('meetings 必須是陣列');
    return null;
  }
  if (value.length > 300) {
    errors.push('會議超過 300 筆');
    return null;
  }
  const seen = new Set<string>();
  return value.map((item, index) => {
    const label = `會議第 ${index + 1} 筆`;
    if (!isPlain(item)) {
      errors.push(`${label} 不是物件`);
      return null;
    }
    const id = asId(item.id, label, errors);
    if (id && seen.has(id)) errors.push(`${label} id 重複`);
    if (id) seen.add(id);
    const question = asString(item.question, 1, 4000, `${label} 問題`, errors);
    const mode = MODES.has(item.mode as MeetingMode) ? (item.mode as MeetingMode) : null;
    if (!mode) errors.push(`${label} 模式不正確`);
    const participantIds = asIdList(item.participantIds, label, errors);
    const routingMethod = item.routingMethod === 'rule-based-keywords' ? ('rule-based-keywords' as const) : null;
    if (!routingMethod) errors.push(`${label} 必須標示 rule-based-keywords`);
    const routingNote = asString(item.routingNote, 1, 1200, `${label} 路由說明`, errors);
    const modeTag = item.modeTag === null || typeof item.modeTag === 'string' ? (item.modeTag as string | null) : undefined;
    if (modeTag === undefined) errors.push(`${label} modeTag 不正確`);
    if (mode === 'saver' && (typeof modeTag !== 'string' || !SAVER_TAGS.has(modeTag))) errors.push(`${label} 省額度會議標記不正確`);
    if (mode === 'external' && modeTag !== EXTERNAL_TAG) errors.push(`${label} 必須標記「${EXTERNAL_TAG}」`);
    if (mode && mode !== 'saver' && mode !== 'external' && modeTag !== null && modeTag !== MULTI_TAG) {
      errors.push(`${label} 的模式標記不正確`);
    }
    if (participantIds && mode === 'quick' && participantIds.length !== 1) errors.push(`${label} 快速諮詢只能有 1 位`);
    if (participantIds && mode === 'brief' && (participantIds.length !== 3 || !participantIds.includes('zero'))) {
      errors.push(`${label} 精簡策略會議必須是 3 人且包含 Zero`);
    }
    if (participantIds && mode === 'full' && [...participantIds].sort().join() !== [...ALL_IDS].sort().join()) {
      errors.push(`${label} 完整會議必須包含全部 8 位`);
    }
    if (participantIds && (mode === 'saver' || mode === 'external') && (participantIds.length < 1 || participantIds.length > 8)) {
      errors.push(`${label} 出席人數不正確`);
    }
    const keywordHits = readHits(item.keywordHits, label, errors);
    const status = MEETING_STATUSES.has(item.status as MeetingStatus) ? (item.status as MeetingStatus) : null;
    if (!status) errors.push(`${label} 的狀態不正確`);
    const output = readOutput(item.output, label, errors);
    const createdAt = asDate(item.createdAt, label, errors);
    const updatedAt = asDate(item.updatedAt, label, errors);
    if (!id || question === null || !mode || !participantIds || !routingMethod || routingNote === null || modeTag === undefined || !keywordHits || !status || !output || !createdAt || !updatedAt) {
      return null;
    }
    return {
      id,
      question,
      mode,
      participantIds,
      routingMethod,
      routingNote,
      modeTag,
      keywordHits,
      status,
      analysisKind: readAnalysisKind(item.analysisKind, mode),
      analysisSource: readSource(item.analysisSource),
      errorMessage: typeof item.errorMessage === 'string' ? item.errorMessage.slice(0, 2000) : null,
      externalPrompt: typeof item.externalPrompt === 'string' ? item.externalPrompt.slice(0, 30000) : null,
      output,
      createdAt,
      updatedAt,
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
}

function readHits(value: unknown, label: string, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push(`${label} 缺少 keywordHits`);
    return null;
  }
  if (value.length > 8) {
    errors.push(`${label} 關鍵字命中過多`);
    return null;
  }
  const hits = [];
  for (const item of value) {
    if (!isPlain(item) || typeof item.id !== 'string' || !SEED_IDS.has(item.id) || !Array.isArray(item.keywords)) {
      errors.push(`${label} 的關鍵字命中不正確`);
      return null;
    }
    const keywords = item.keywords.filter((keyword): keyword is string => typeof keyword === 'string' && keyword.length > 0 && keyword.length <= 40);
    if (keywords.length !== item.keywords.length || keywords.length > 12) {
      errors.push(`${label} 的關鍵字不正確`);
      return null;
    }
    hits.push({ id: item.id, keywords });
  }
  return hits;
}

function readOutput(value: unknown, label: string, errors: string[]) {
  if (!isPlain(value)) {
    errors.push(`${label} 缺少 output`);
    return null;
  }
  const keys = ['coreQuestion', 'prosCons', 'planA', 'planB', 'planC', 'costRisk', 'recommendation', 'kpi'] as const;
  const output: Record<string, string | [string, string, string]> = {};
  for (const key of keys) {
    const text = asString(value[key], 0, 8000, `${label} ${key}`, errors);
    if (text === null) return null;
    output[key] = text;
  }
  if (!Array.isArray(value.top3) || value.top3.length !== 3) {
    errors.push(`${label} 的今日三件事必須是 3 列`);
    return null;
  }
  const top3 = value.top3.map((item, index) => asString(item, 0, 200, `${label} 今日事項 ${index + 1}`, errors));
  if (top3.some((item) => item === null)) return null;
  return {
    coreQuestion: output.coreQuestion as string,
    prosCons: output.prosCons as string,
    planA: output.planA as string,
    planB: output.planB as string,
    planC: output.planC as string,
    costRisk: output.costRisk as string,
    recommendation: output.recommendation as string,
    kpi: output.kpi as string,
    top3: top3 as [string, string, string],
    memberViews: readMemberViews(value.memberViews),
    opposition: typeof value.opposition === 'string' ? value.opposition.slice(0, 8000) : '',
    risksToVerify: typeof value.risksToVerify === 'string' ? value.risksToVerify.slice(0, 8000) : '',
  };
}

function readMemberViews(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => isPlain(item) && typeof item.memberId === 'string' && SEED_IDS.has(item.memberId) && typeof item.view === 'string')
    .slice(0, 8)
    .map((item) => ({
      memberId: item.memberId as string,
      view: (item.view as string).slice(0, 4000),
      reasons: typeof item.reasons === 'string' ? item.reasons.slice(0, 4000) : '',
    }));
}

function readAnalysisKind(value: unknown, mode: MeetingMode): AnalysisKind {
  if (value === SAVER_TAG || value === MULTI_TAG || value === EXTERNAL_TAG) return value;
  if (value === LEGACY_SAVER_TAG) return SAVER_TAG;
  return analysisKindFor(mode);
}

function readSource(value: unknown): AnalysisSource {
  if (value === 'manual' || value === 'external' || value === 'backend' || value === 'mock' || value === 'cache' || value === 'none') return value;
  return 'none';
}

function readDecisions(value: unknown, meetingIds: Set<string>, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('decisions 必須是陣列');
    return null;
  }
  if (value.length > 500) {
    errors.push('決策超過 500 筆');
    return null;
  }
  return value.map((item, index) => {
    const label = `決策第 ${index + 1} 筆`;
    if (!isPlain(item)) {
      errors.push(`${label} 不是物件`);
      return null;
    }
    const id = asId(item.id, label, errors);
    const title = asString(item.title, 1, 160, `${label} 標題`, errors);
    const content = asString(item.content, 0, 8000, `${label} 內容`, errors);
    const meetingId = asOptionalId(item.meetingId, meetingIds, label, errors);
    const createdAt = asDate(item.createdAt, label, errors);
    const updatedAt = asDate(item.updatedAt, label, errors);
    if (!id || title === null || content === null || meetingId === undefined || !createdAt || !updatedAt) return null;
    return { id, title, content, meetingId, createdAt, updatedAt };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
}

function readTodos(value: unknown, meetingIds: Set<string>, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('todos 必須是陣列');
    return null;
  }
  if (value.length > 1000) {
    errors.push('待辦超過 1000 筆');
    return null;
  }
  return value.map((item, index) => {
    const label = `待辦第 ${index + 1} 筆`;
    if (!isPlain(item)) {
      errors.push(`${label} 不是物件`);
      return null;
    }
    const id = asId(item.id, label, errors);
    const text = asString(item.text, 1, 200, `${label} 內容`, errors);
    const meetingId = asOptionalId(item.meetingId, meetingIds, label, errors);
    const createdAt = asDate(item.createdAt, label, errors);
    if (typeof item.done !== 'boolean') errors.push(`${label} 的 done 必須是布林值`);
    if (!id || text === null || meetingId === undefined || !createdAt || typeof item.done !== 'boolean') return null;
    return { id, text, done: item.done, meetingId, createdAt };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
}

function readCreatives(value: unknown, errors: string[]) {
  if (!Array.isArray(value)) {
    errors.push('creatives 必須是陣列');
    return null;
  }
  if (value.length > 500) {
    errors.push('素材超過 500 筆');
    return null;
  }
  return value.map((item, index) => {
    const label = `素材第 ${index + 1} 筆`;
    if (!isPlain(item)) {
      errors.push(`${label} 不是物件`);
      return null;
    }
    const id = asId(item.id, label, errors);
    const title = asString(item.title, 1, 160, `${label} 標題`, errors);
    const platform = asString(item.platform, 1, 40, `${label} 平台`, errors);
    const link = asString(item.link, 0, 500, `${label} 連結`, errors);
    const notes = asString(item.notes, 0, 4000, `${label} 備註`, errors);
    const updatedAt = asDate(item.updatedAt, label, errors);
    if (link && /^\s*javascript:/i.test(link)) errors.push(`${label} 的連結不合法`);
    if (!CREATIVE.has(item.status as CreativeStatus)) errors.push(`${label} 狀態不正確`);
    if (!id || title === null || platform === null || link === null || notes === null || !updatedAt || !CREATIVE.has(item.status as CreativeStatus) || (link && /^\s*javascript:/i.test(link))) {
      return null;
    }
    return { id, title, platform, link, notes, status: item.status as CreativeStatus, updatedAt };
  }).filter((item): item is NonNullable<typeof item> => item !== null);
}

function readSettings(value: unknown, errors: string[]): Settings | null {
  if (!isPlain(value)) {
    errors.push('settings 必須是物件');
    return null;
  }
  const quotaBudget = asInt(value.quotaBudget, 0, 10_000_000, '手動額度', errors);
  const maxCallsPerMeeting = asInt(value.maxCallsPerMeeting, 0, 100, '每次會議呼叫上限', errors);
  const dailyCallCap = asInt(value.dailyCallCap, 0, 10_000, '每日呼叫上限', errors);
  const outputLengthCap = asInt(value.outputLengthCap, 0, 200_000, '輸出長度上限', errors);
  const quality = QUALITY.has(value.quality as QualityMode) ? (value.quality as QualityMode) : null;
  if (!quality) errors.push('畫質設定不正確');
  if (quotaBudget === null || maxCallsPerMeeting === null || dailyCallCap === null || outputLengthCap === null || !quality) return null;
  const backendUrl = value.backendUrl === undefined ? '' : asString(value.backendUrl, 0, 300, '後端網址', errors);
  if (backendUrl === null) return null;
  if (backendUrl && !/^https:\/\//.test(backendUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(backendUrl)) {
    errors.push('後端網址必須是 https，或本機 http://127.0.0.1 / localhost');
    return null;
  }
  const paidApiApproved = value.paidApiApproved === undefined ? false : value.paidApiApproved === true;
  if (value.paidApiApproved !== undefined && typeof value.paidApiApproved !== 'boolean') {
    errors.push('paidApiApproved 必須是布林值');
    return null;
  }
  return { quotaBudget, maxCallsPerMeeting, dailyCallCap, outputLengthCap, quality, backendUrl, paidApiApproved };
}

function asString(value: unknown, min: number, max: number, label: string, errors: string[]): string | null {
  if (typeof value !== 'string') {
    errors.push(`${label} 必須是文字`);
    return null;
  }
  if (value.length < min || value.length > max) {
    errors.push(`${label} 長度需介於 ${min} 與 ${max}`);
    return null;
  }
  return value;
}

function asId(value: unknown, label: string, errors: string[]): string | null {
  if (typeof value !== 'string' || !ID_RE.test(value)) {
    errors.push(`${label} 的 id 不正確`);
    return null;
  }
  return value;
}

function asIdList(value: unknown, label: string, errors: string[]): string[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) {
    errors.push(`${label} 的出席名單不正確`);
    return null;
  }
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !SEED_IDS.has(item) || ids.includes(item)) {
      errors.push(`${label} 的出席者不正確`);
      return null;
    }
    ids.push(item);
  }
  return ids;
}

function asOptionalId(value: unknown, allowed: Set<string>, label: string, errors: string[]): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== 'string' || !ID_RE.test(value)) {
    errors.push(`${label} 的關聯 id 不正確`);
    return undefined;
  }
  if (!allowed.has(value)) {
    errors.push(`${label} 指向不存在的會議`);
    return undefined;
  }
  return value;
}

function asDate(value: unknown, label: string, errors: string[]): string | null {
  if (typeof value !== 'string' || value.length > 40 || !DATE_RE.test(value)) {
    errors.push(`${label} 的時間格式不正確`);
    return null;
  }
  return value;
}

function asInt(value: unknown, min: number, max: number, label: string, errors: string[]): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    errors.push(`${label} 必須是 ${min} 到 ${max} 的整數`);
    return null;
  }
  return value;
}
