export const APP_FORMAT_VERSION = 1 as const;

export const MEETING_STATUS = '待 AI 分析（第二階段開放）' as const;

export const RULE_LABEL = '規則式關鍵字路由（非 AI 判斷）';

export const SAVER_TAG = '單次模型多角色分析';

export const AI_NOT_CONNECTED =
  'AI 分析尚未連接。送出會議只會建立紀錄與空白模板，不會產生分析內容，也不會呼叫任何模型。';

export type MemberGroup = 'core' | 'advisor';

export type MemberStatus = 'standby' | 'thinking' | 'offline';

export type MeetingMode = 'quick' | 'brief' | 'full' | 'saver';

export type CreativeStatus = 'draft' | 'review' | 'live' | 'paused';

export type QualityMode = 'auto' | 'high' | 'low';

export interface MemberSeed {
  id: string;
  name: string;
  title: string;
  group: MemberGroup;
  floor: 1 | 2;
  zone: string;
  accent: string;
  responsibilities: string[];
  roleInstructions: string;
  status: MemberStatus;
  keywords: string[];
}

export type Member = MemberSeed;

export interface MemberOverride {
  group?: MemberGroup;
  status?: MemberStatus;
  roleInstructions?: string;
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: string;
  content: string;
  updatedAt: string;
}

export interface MeetingOutput {
  coreQuestion: string;
  prosCons: string;
  planA: string;
  planB: string;
  planC: string;
  costRisk: string;
  recommendation: string;
  kpi: string;
  top3: [string, string, string];
}

export interface KeywordHit {
  id: string;
  keywords: string[];
}

export interface Meeting {
  id: string;
  question: string;
  mode: MeetingMode;
  participantIds: string[];
  routingMethod: 'rule-based-keywords';
  routingNote: string;
  modeTag: string | null;
  keywordHits: KeywordHit[];
  status: typeof MEETING_STATUS;
  output: MeetingOutput;
  createdAt: string;
  updatedAt: string;
}

export interface Decision {
  id: string;
  title: string;
  content: string;
  meetingId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  meetingId: string | null;
  createdAt: string;
}

export interface Creative {
  id: string;
  title: string;
  platform: string;
  link: string;
  notes: string;
  status: CreativeStatus;
  updatedAt: string;
}

export interface Settings {
  quotaBudget: number;
  maxCallsPerMeeting: number;
  dailyCallCap: number;
  outputLengthCap: number;
  quality: QualityMode;
}

export interface AppState {
  version: typeof APP_FORMAT_VERSION;
  memberOverrides: Record<string, MemberOverride>;
  knowledge: KnowledgeEntry[];
  meetings: Meeting[];
  decisions: Decision[];
  todos: Todo[];
  creatives: Creative[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  quotaBudget: 0,
  maxCallsPerMeeting: 1,
  dailyCallCap: 0,
  outputLengthCap: 1500,
  quality: 'auto',
};

export const MEETING_MODES: { id: MeetingMode; label: string; hint: string }[] = [
  { id: 'quick', label: '快速諮詢', hint: '1 位最相符的專家' },
  { id: 'brief', label: '精簡策略會議', hint: '3 位，其中 1 位是反方' },
  { id: 'full', label: '完整八人會議', hint: '8 位全部出席' },
  { id: 'saver', label: '省額度會議', hint: '單次模型多角色分析' },
];

export const DEFAULT_MODE: MeetingMode = 'saver';

export const STATUS_META: { id: MemberStatus; label: string }[] = [
  { id: 'standby', label: '待命' },
  { id: 'thinking', label: '思考中' },
  { id: 'offline', label: '離線' },
];

export const CREATIVE_STATUS_META: { id: CreativeStatus; label: string }[] = [
  { id: 'draft', label: '草稿' },
  { id: 'review', label: '審核中' },
  { id: 'live', label: '使用中' },
  { id: 'paused', label: '暫停' },
];

export function groupLabel(group: MemberGroup, short = false): string {
  if (group === 'core') return short ? '核心' : '核心成員';
  return short ? '顧問' : '支援顧問';
}

export function statusLabel(status: MemberStatus | 'meeting'): string {
  switch (status) {
    case 'standby':
      return '待命';
    case 'thinking':
      return '思考中';
    case 'offline':
      return '離線';
    case 'meeting':
      return '會議中';
  }
}

export function modeLabel(mode: MeetingMode): string {
  return MEETING_MODES.find((item) => item.id === mode)?.label ?? mode;
}
