import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { mergeMembers } from '../domain/members';
import { getSeed } from '../domain/members';
import { buildMeeting, emptyOutput, todosFromMeeting } from '../domain/meeting';
import { buildExternalPrompt } from '../domain/prompt';
import { shouldBlockDuplicate } from '../domain/routing';
import { cacheKey, checkSpend, findCache, planCalls, rememberCache, reserveCalls } from '../domain/quota';
import type { ParsedReply } from '../domain/parseReply';
import { applyImport, type ImportSection } from '../domain/importApply';
import { createInitialState } from '../domain/defaults';
import { executeAnalysis } from './executeAnalysis';
import { readToken, writeToken } from './token';
import { loadState, saveState } from '../storage/repository';
import { uid } from '../utils/id';
import {
  type AppState,
  type Creative,
  type CreativeStatus,
  type Decision,
  type KnowledgeEntry,
  type Meeting,
  type MeetingMode,
  type MeetingOutput,
  type Member,
  type MemberOverride,
  type Settings,
  type Todo,
} from '../types';

export type PanelId = 'members' | 'knowledge' | 'meetings' | 'decisions' | 'todos' | 'creatives' | 'settings';

interface StoreValue {
  state: AppState;
  members: Member[];
  panel: PanelId | null;
  selectedMemberId: string | null;
  activeMeetingId: string | null;
  gatheringIds: string[] | null;
  linkedMeetingId: string | null;
  toast: string | null;
  storageWarning: string | null;
  sending: boolean;
  analysisRunning: boolean;
  accessToken: string;
  togglePanel: (panel: PanelId) => void;
  closePanel: () => void;
  openMember: (id: string) => void;
  openCeo: () => void;
  openMeeting: (id: string) => void;
  dismissWarning: () => void;
  dismissGathering: () => void;
  updateMember: (id: string, patch: MemberOverride) => boolean;
  resetMember: (id: string) => void;
  addKnowledge: (input: { title: string; category: string; content: string }) => string | null;
  updateKnowledge: (id: string, input: { title: string; category: string; content: string }) => string | null;
  deleteKnowledge: (id: string) => void;
  createMeeting: (question: string, mode: MeetingMode) => string | null;
  updateMeeting: (id: string, patch: { question?: string; output?: MeetingOutput }) => string | null;
  deleteMeeting: (id: string) => void;
  addTodosFromMeeting: (meetingId: string) => string | null;
  startDecisionFromMeeting: (meetingId: string) => void;
  addDecision: (input: { title: string; content: string; meetingId: string | null }) => string | null;
  updateDecision: (id: string, input: { title: string; content: string; meetingId: string | null }) => string | null;
  deleteDecision: (id: string) => void;
  addTodo: (text: string) => string | null;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addCreative: (input: Omit<Creative, 'id' | 'updatedAt'>) => string | null;
  updateCreative: (id: string, input: Omit<Creative, 'id' | 'updatedAt'>) => string | null;
  deleteCreative: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => string | null;
  replaceAll: (next: AppState) => void;
  resetAll: () => void;
  setAccessToken: (token: string) => void;
  runAnalysis: (meetingId: string) => Promise<string | null>;
  cancelAnalysis: () => void;
  importExternal: (meetingId: string, parsed: ParsedReply) => void;
  applyScopedImport: (incoming: AppState, how: 'merge' | 'replace', sections: ImportSection[]) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const boot = useMemo(() => loadState(), []);
  const [state, setState] = useState<AppState>(boot.state);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const [gatheringMeetingId, setGatheringMeetingId] = useState<string | null>(null);
  const [linkedMeetingId, setLinkedMeetingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(boot.warning);
  const [sending, setSending] = useState(false);
  const [analysisRunning, setAnalysisRunning] = useState(false);
  const [accessToken, setAccessTokenState] = useState(readToken);
  const lock = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const error = saveState(state);
    if (error) setStorageWarning(error);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const members = useMemo(() => mergeMembers(state.memberOverrides), [state.memberOverrides]);
  const gatheringIds = state.meetings.find((meeting) => meeting.id === gatheringMeetingId)?.participantIds ?? null;

  const value = useMemo<StoreValue>(() => {
    const notify = (message: string) => setToast(message);

    return {
      state,
      members,
      panel,
      selectedMemberId,
      activeMeetingId,
      gatheringIds,
      linkedMeetingId,
      toast,
      storageWarning,
      sending,
      analysisRunning,
      accessToken,
      togglePanel: (next) => {
        setPanel((current) => (current === next ? null : next));
        if (next === 'members') setSelectedMemberId(null);
      },
      closePanel: () => setPanel(null),
      openMember: (id) => {
        setSelectedMemberId(id);
        setPanel('members');
      },
      openCeo: () => {
        setSelectedMemberId('ceo');
        setPanel('members');
      },
      openMeeting: (id) => {
        setActiveMeetingId(id);
        setPanel('meetings');
      },
      dismissWarning: () => setStorageWarning(null),
      dismissGathering: () => setGatheringMeetingId(null),
      updateMember: (id, patch) => {
        const seed = getSeed(id);
        if (!seed) return false;
        if (patch.roleInstructions !== undefined && (patch.roleInstructions.trim().length < 1 || patch.roleInstructions.length > 4000)) {
          notify('角色說明需為 1 到 4000 字');
          return false;
        }
        setState((current) => {
          const prev = current.memberOverrides[id] ?? {};
          const merged: MemberOverride = { ...prev, ...patch };
          if (merged.group === undefined || merged.group === seed.group) delete merged.group;
          if (merged.status === undefined || merged.status === seed.status) delete merged.status;
          if (merged.roleInstructions === undefined || merged.roleInstructions === seed.roleInstructions) delete merged.roleInstructions;
          const memberOverrides = { ...current.memberOverrides };
          if (Object.keys(merged).length === 0) delete memberOverrides[id];
          else memberOverrides[id] = merged;
          return { ...current, memberOverrides };
        });
        return true;
      },
      resetMember: (id) => {
        setState((current) => {
          const memberOverrides = { ...current.memberOverrides };
          delete memberOverrides[id];
          return { ...current, memberOverrides };
        });
        notify('已還原此成員的預設分組、狀態與角色說明');
      },
      addKnowledge: (input) => {
        const error = knowledgeError(input);
        if (error) {
          notify(error);
          return error;
        }
        const entry: KnowledgeEntry = {
          id: uid(),
          title: input.title.trim(),
          category: input.category.trim(),
          content: input.content,
          updatedAt: new Date().toISOString(),
        };
        setState((current) => ({ ...current, knowledge: [entry, ...current.knowledge] }));
        notify('已新增知識庫條目');
        return null;
      },
      updateKnowledge: (id, input) => {
        const error = knowledgeError(input);
        if (error) {
          notify(error);
          return error;
        }
        setState((current) => ({
          ...current,
          knowledge: current.knowledge.map((entry) =>
            entry.id === id
              ? { ...entry, title: input.title.trim(), category: input.category.trim(), content: input.content, updatedAt: new Date().toISOString() }
              : entry,
          ),
        }));
        notify('已儲存知識庫');
        return null;
      },
      deleteKnowledge: (id) => setState((current) => ({ ...current, knowledge: current.knowledge.filter((entry) => entry.id !== id) })),
      createMeeting: (question, mode) => {
        const q = question.trim();
        if (!q) {
          notify('請輸入問題');
          return '請輸入問題';
        }
        if (q.length > 4000) {
          notify('問題超過 4000 字');
          return '問題超過 4000 字';
        }
        if (lock.current) return '正在建立會議紀錄';
        const last = state.meetings[0] ?? null;
        if (shouldBlockDuplicate(last, q, mode, Date.now())) {
          notify('請勿重複送出相同問題');
          return '請勿重複送出相同問題';
        }
        lock.current = true;
        setSending(true);
        const meeting = buildMeeting(q, mode, state.memberOverrides);
        if (mode === 'external') {
          meeting.externalPrompt = buildExternalPrompt({
            question: q,
            members,
            participantIds: meeting.participantIds,
            knowledge: state.knowledge,
            routingNote: meeting.routingNote,
          });
        }
        setState((current) => ({ ...current, meetings: [meeting, ...current.meetings] }));
        setGatheringMeetingId(meeting.id);
        setActiveMeetingId(meeting.id);
        setPanel('meetings');
        notify(mode === 'external' ? '已建立外部分析紀錄。請複製提示詞，這一步不會呼叫模型。' : '已建立會議紀錄。尚未產生分析內容。');
        window.setTimeout(() => {
          lock.current = false;
          setSending(false);
        }, 700);
        return null;
      },
      updateMeeting: (id, patch) => {
        const error = meetingError(patch);
        if (error) {
          notify(error);
          return error;
        }
        setState((current) => ({
          ...current,
          meetings: current.meetings.map((meeting) => {
            if (meeting.id !== id) return meeting;
            return {
              ...meeting,
              question: patch.question !== undefined ? patch.question.trim() : meeting.question,
              output: patch.output ?? meeting.output,
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        notify('已儲存會議紀錄（仍待 AI 分析，內容是人工填寫）');
        return null;
      },
      deleteMeeting: (id) => {
        setState((current) => ({ ...current, meetings: current.meetings.filter((meeting) => meeting.id !== id) }));
        setGatheringMeetingId((current) => (current === id ? null : current));
        setActiveMeetingId((current) => (current === id ? null : current));
      },
      addTodosFromMeeting: (meetingId) => {
        let message: string | null = '找不到會議';
        setState((current) => {
          const meeting = current.meetings.find((item) => item.id === meetingId);
          if (!meeting) return current;
          const made = todosFromMeeting(meeting, current.todos);
          if (made.todos.length === 0) {
            message = made.skipped ? '這些待辦已經加過了' : '請先填寫並儲存「今日最重要的三件事」';
            return current;
          }
          message = null;
          return { ...current, todos: [...made.todos, ...current.todos] };
        });
        if (message) {
          notify(message);
          return message;
        }
        notify('已把今日三件事加入待辦。這是你寫下的內容，不是 AI 產生的結論。');
        setPanel('todos');
        return null;
      },
      startDecisionFromMeeting: (meetingId) => {
        setLinkedMeetingId(meetingId);
        setPanel('decisions');
      },
      addDecision: (input) => {
        const error = textError(input.title, input.content, '決策');
        if (error) {
          notify(error);
          return error;
        }
        const now = new Date().toISOString();
        const decision: Decision = {
          id: uid(),
          title: input.title.trim(),
          content: input.content,
          meetingId: input.meetingId,
          createdAt: now,
          updatedAt: now,
        };
        setState((current) => ({ ...current, decisions: [decision, ...current.decisions] }));
        setLinkedMeetingId(null);
        notify('已記下決策');
        return null;
      },
      updateDecision: (id, input) => {
        const error = textError(input.title, input.content, '決策');
        if (error) {
          notify(error);
          return error;
        }
        setState((current) => ({
          ...current,
          decisions: current.decisions.map((decision) =>
            decision.id === id
              ? { ...decision, title: input.title.trim(), content: input.content, meetingId: input.meetingId, updatedAt: new Date().toISOString() }
              : decision,
          ),
        }));
        notify('已儲存決策');
        return null;
      },
      deleteDecision: (id) => setState((current) => ({ ...current, decisions: current.decisions.filter((decision) => decision.id !== id) })),
      addTodo: (text) => {
        const clean = text.trim();
        if (!clean || clean.length > 200) {
          notify('待辦需為 1 到 200 字');
          return '待辦需為 1 到 200 字';
        }
        const todo: Todo = { id: uid(), text: clean, done: false, meetingId: null, createdAt: new Date().toISOString() };
        setState((current) => ({ ...current, todos: [todo, ...current.todos] }));
        return null;
      },
      toggleTodo: (id) =>
        setState((current) => ({
          ...current,
          todos: current.todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
        })),
      deleteTodo: (id) => setState((current) => ({ ...current, todos: current.todos.filter((todo) => todo.id !== id) })),
      addCreative: (input) => {
        const error = creativeError(input);
        if (error) {
          notify(error);
          return error;
        }
        const creative: Creative = { ...sanitizeCreative(input), id: uid(), updatedAt: new Date().toISOString() };
        setState((current) => ({ ...current, creatives: [creative, ...current.creatives] }));
        notify('已新增素材');
        return null;
      },
      updateCreative: (id, input) => {
        const error = creativeError(input);
        if (error) {
          notify(error);
          return error;
        }
        setState((current) => ({
          ...current,
          creatives: current.creatives.map((creative) =>
            creative.id === id ? { ...sanitizeCreative(input), id, updatedAt: new Date().toISOString() } : creative,
          ),
        }));
        notify('已儲存素材');
        return null;
      },
      deleteCreative: (id) => setState((current) => ({ ...current, creatives: current.creatives.filter((creative) => creative.id !== id) })),
      updateSettings: (patch) => {
        const next = { ...state.settings, ...patch };
        if (!validSettings(next)) {
          notify('設定數值不正確，未儲存');
          return '設定數值不正確，未儲存';
        }
        setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
        return null;
      },
      setAccessToken: (token) => {
        setAccessTokenState(token);
        writeToken(token);
      },
      cancelAnalysis: () => {
        abortRef.current?.abort();
        notify('已要求停止。若請求已經送出，模型供應商仍可能計費。停止只中止這個瀏覽器的等待。');
      },
      importExternal: (meetingId, parsed) => {
        const now = new Date().toISOString();
        setState((current) => {
          const meeting = current.meetings.find((item) => item.id === meetingId);
          if (!meeting) return current;
          const meetings = current.meetings.map((item) =>
            item.id === meetingId
              ? {
                  ...item,
                  output: parsed.output,
                  status: '完成' as const,
                  analysisSource: 'external' as const,
                  errorMessage: parsed.warnings.join(' ') || null,
                  updatedAt: now,
                }
              : item,
          );
          const decisions = parsed.decisionTitle.trim()
            ? [{ id: uid(), title: parsed.decisionTitle.trim(), content: parsed.decision || parsed.output.recommendation, meetingId, createdAt: now, updatedAt: now }, ...current.decisions]
            : current.decisions;
          const made = todosFromMeeting({ ...meeting, output: parsed.output }, current.todos, now);
          return { ...current, meetings, decisions, todos: [...made.todos, ...current.todos] };
        });
        notify('已匯入外部回覆。內容來自你貼上的文字，不是本站呼叫的模型。');
      },
      applyScopedImport: (incoming, how, sections) => {
        setState((current) => applyImport(current, incoming, how, sections));
        setGatheringMeetingId(null);
        notify(how === 'merge' ? '已依勾選區段合併匯入' : '已依勾選區段取代匯入');
      },
      runAnalysis: async (meetingId) => {
        if (analysisRunning) return '已有分析進行中';
        const meeting = state.meetings.find((item) => item.id === meetingId);
        if (!meeting) return '找不到會議';
        if (meeting.mode === 'external') return '外部分析請貼回回覆，不會呼叫後端';
        if (!state.settings.backendUrl.trim() || !accessToken.trim()) return '未設定後端';
        const participants = meeting.participantIds.map((id) => members.find((member) => member.id === id)).filter((member) => !!member);
        const plan = planCalls(meeting.mode, participants.length, state.settings.maxCallsPerMeeting);
        const gate = checkSpend(state.settings, state.usage, plan.calls);
        if (!gate.ok) {
          setState((current) => ({
            ...current,
            meetings: current.meetings.map((item) => (item.id === meetingId ? { ...item, status: '失敗', errorMessage: gate.reason, updatedAt: new Date().toISOString() } : item)),
          }));
          notify(gate.reason || '已停用後端呼叫');
          return gate.reason;
        }
        const key = cacheKey({
          question: meeting.question,
          mode: meeting.mode,
          participantIds: meeting.participantIds,
          knowledge: state.knowledge,
          outputLengthCap: state.settings.outputLengthCap,
          shape: plan.shape,
        });
        const cached = findCache(state.analysisCache, key);
        if (cached) {
          setState((current) => ({
            ...current,
            meetings: current.meetings.map((item) =>
              item.id === meetingId ? { ...item, output: cached.output, status: '完成', analysisSource: 'cache', errorMessage: '使用本機快取，沒有新的模型呼叫。', updatedAt: new Date().toISOString() } : item,
            ),
          }));
          notify('已使用快取，沒有新的模型呼叫。');
          return null;
        }
        const controller = new AbortController();
        abortRef.current = controller;
        setAnalysisRunning(true);
        setState((current) => ({
          ...current,
          usage: reserveCalls(current.usage, plan.calls),
          meetings: current.meetings.map((item) => (item.id === meetingId ? { ...item, status: '分析中', errorMessage: plan.degraded, updatedAt: new Date().toISOString() } : item)),
        }));
        try {
          const result = await executeAnalysis({
            meeting,
            members,
            knowledge: state.knowledge,
            settings: state.settings,
            token: accessToken,
            signal: controller.signal,
          });
          const note = [result.degraded, result.source === 'mock' ? '伺服器回傳的是測試用模擬輸出，不是真實分析。' : null].filter(Boolean).join(' ');
          setState((current) => ({
            ...current,
            analysisCache: rememberCache(current.analysisCache, { key, createdAt: new Date().toISOString(), source: result.source, output: result.output }),
            meetings: current.meetings.map((item) =>
              item.id === meetingId
                ? { ...item, output: result.output, status: '完成', analysisSource: result.source, analysisKind: result.shape === 'single-simulation' && meeting.mode !== 'saver' ? '單次模型多角色模擬' : item.analysisKind, errorMessage: note || null, updatedAt: new Date().toISOString() }
                : item,
            ),
          }));
          notify(result.source === 'mock' ? '收到測試用模擬輸出，不是真實分析。' : '後端分析已寫入會議紀錄。');
          return null;
        } catch (error) {
          const aborted = error instanceof DOMException && error.name === 'AbortError';
          const message = aborted ? '已停止等待。若請求已經送出，模型供應商仍可能計費。' : error instanceof Error ? error.message : '分析失敗';
          setState((current) => ({
            ...current,
            meetings: current.meetings.map((item) => (item.id === meetingId ? { ...item, status: '失敗', output: emptyOutput(), errorMessage: message, updatedAt: new Date().toISOString() } : item)),
          }));
          notify(message);
          return message;
        } finally {
          abortRef.current = null;
          setAnalysisRunning(false);
        }
      },
      replaceAll: (next) => {
        setState(next);
        setGatheringMeetingId(null);
        setActiveMeetingId(null);
        setSelectedMemberId(null);
        setLinkedMeetingId(null);
        setPanel('settings');
        notify('已匯入並覆蓋此瀏覽器的本地資料');
      },
      resetAll: () => {
        setState(createInitialState());
        setGatheringMeetingId(null);
        setActiveMeetingId(null);
        setSelectedMemberId(null);
        setLinkedMeetingId(null);
        notify('已恢復空白範本');
      },
    };
  }, [state, members, panel, selectedMemberId, activeMeetingId, gatheringIds, linkedMeetingId, toast, storageWarning, sending, analysisRunning, accessToken]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const store = useContext(StoreContext);
  if (!store) throw new Error('Store 尚未就緒');
  return store;
}

function knowledgeError(input: { title: string; category: string; content: string }): string | null {
  if (!input.title.trim() || input.title.trim().length > 120) return '標題需為 1 到 120 字';
  if (!input.category.trim() || input.category.trim().length > 40) return '分類需為 1 到 40 字';
  if (input.content.length > 20000) return '內容超過 20000 字';
  return null;
}

function textError(title: string, content: string, label: string): string | null {
  if (!title.trim() || title.trim().length > 160) return `${label}標題需為 1 到 160 字`;
  if (content.length > 8000) return `${label}內容超過 8000 字`;
  return null;
}

function meetingError(patch: { question?: string; output?: MeetingOutput }): string | null {
  if (patch.question !== undefined && (patch.question.trim().length < 1 || patch.question.trim().length > 4000)) return '問題需為 1 到 4000 字';
  if (!patch.output) return null;
  const fields = [patch.output.coreQuestion, patch.output.prosCons, patch.output.planA, patch.output.planB, patch.output.planC, patch.output.costRisk, patch.output.recommendation, patch.output.kpi];
  if (fields.some((field) => field.length > 8000)) return '會議欄位超過 8000 字';
  if (patch.output.top3.length !== 3 || patch.output.top3.some((item) => item.length > 200)) return '今日三件事每一項最多 200 字';
  return null;
}

function creativeError(input: Omit<Creative, 'id' | 'updatedAt'>): string | null {
  if (!input.title.trim() || input.title.trim().length > 160) return '素材標題需為 1 到 160 字';
  if (!input.platform.trim() || input.platform.trim().length > 40) return '請填寫平台';
  if (input.link.length > 500) return '連結過長';
  if (/^\s*javascript:/i.test(input.link)) return '連結不合法';
  if (input.notes.length > 4000) return '備註超過 4000 字';
  return null;
}

function sanitizeCreative(input: Omit<Creative, 'id' | 'updatedAt'>): Omit<Creative, 'id' | 'updatedAt'> {
  return {
    title: input.title.trim(),
    platform: input.platform.trim(),
    link: input.link.trim(),
    notes: input.notes,
    status: input.status,
  };
}

function validSettings(settings: Settings): boolean {
  const ints = [settings.quotaBudget, settings.maxCallsPerMeeting, settings.dailyCallCap, settings.outputLengthCap];
  if (ints.some((value) => !Number.isInteger(value) || value < 0)) return false;
  if (settings.quotaBudget > 10_000_000 || settings.maxCallsPerMeeting > 100 || settings.dailyCallCap > 10_000 || settings.outputLengthCap > 200_000) return false;
  if (settings.backendUrl && !/^https:\/\//.test(settings.backendUrl) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(settings.backendUrl)) return false;
  if (typeof settings.paidApiApproved !== 'boolean') return false;
  return settings.quality === 'auto' || settings.quality === 'high' || settings.quality === 'low';
}

export type { CreativeStatus, Meeting };
