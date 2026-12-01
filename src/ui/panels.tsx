import { useEffect, useState } from 'react';
import { describeBackend } from '../ai/backendProvider';
import { parseImport, serializeState } from '../domain/validate';
import { IMPORT_SECTIONS, type ImportSection } from '../domain/importApply';
import { BackendActions, ExternalWorkbench } from './externalFlow';
import { KB_CATEGORIES, type AppState } from '../types';
import { DECK, LAYOUT } from '../scene/layout';
import { useStore } from '../state/store';
import { readCorrupt, STORAGE_KEY } from '../storage/repository';
import {
  CREATIVE_STATUS_META,
  STATUS_META,
  groupLabel,
  modeLabel,
  statusLabel,
  type Creative,
  type CreativeStatus,
  type Meeting,
  type MeetingOutput,
} from '../types';
import { downloadText, fileStamp } from '../utils/download';

function seatFloor(id: string): 1 | 2 {
  return (LAYOUT[id]?.desk.y ?? 0) >= DECK.topY - 0.01 ? 2 : 1;
}

export function Drawer() {
  const store = useStore();
  return (
    <aside className="drawer" aria-label="資料面板">
      <div className="drawer-head">
        <strong>{titleOf(store.panel)}</strong>
        <button type="button" className="ghost" onClick={store.closePanel}>
          關閉
        </button>
      </div>
      {store.panel === 'members' ? <MembersPanel /> : null}
      {store.panel === 'knowledge' ? <KnowledgePanel /> : null}
      {store.panel === 'meetings' ? <MeetingsPanel /> : null}
      {store.panel === 'decisions' ? <DecisionsPanel /> : null}
      {store.panel === 'todos' ? <TodosPanel /> : null}
      {store.panel === 'creatives' ? <CreativesPanel /> : null}
      {store.panel === 'settings' ? <SettingsPanel /> : null}
    </aside>
  );
}

function titleOf(panel: string | null): string {
  switch (panel) {
    case 'members':
      return '成員';
    case 'knowledge':
      return '知識庫';
    case 'meetings':
      return '會議紀錄';
    case 'decisions':
      return '決策紀錄';
    case 'todos':
      return '待辦';
    case 'creatives':
      return '廣告素材庫';
    case 'settings':
      return '資料與設定';
    default:
      return '';
  }
}

function MembersPanel() {
  const store = useStore();
  const selected = store.members.find((member) => member.id === store.selectedMemberId);
  if (store.selectedMemberId === 'ceo') return <CeoCard />;
  if (!selected) {
    const core = store.members.filter((member) => member.group === 'core');
    const advisors = store.members.filter((member) => member.group === 'advisor');
    return (
      <div className="stack">
        <p className="muted">分組存在成員設定裡，可以改。核心 {core.length} 位，支援顧問 {advisors.length} 位。</p>
        <GroupList title="核心成員" ids={core.map((member) => member.id)} />
        <GroupList title="支援顧問" ids={advisors.map((member) => member.id)} />
      </div>
    );
  }
  return <MemberDetail id={selected.id} />;
}

function GroupList({ title, ids }: { title: string; ids: string[] }) {
  const store = useStore();
  return (
    <section>
      <h3>{title}</h3>
      <ul className="list">
        {ids.map((id) => {
          const member = store.members.find((item) => item.id === id);
          if (!member) return null;
          const gathered = store.gatheringIds?.includes(member.id);
          return (
            <li key={id}>
              <button type="button" className="item" onClick={() => store.openMember(id)}>
                <i style={{ background: member.accent }} />
                <span>
                  <b>
                    {member.name} · {member.title}
                  </b>
                  <small>
                    {seatFloor(member.id)}F {member.zone} · {gathered ? '會議中' : statusLabel(member.status)}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CeoCard() {
  const store = useStore();
  return (
    <div className="stack">
      <button type="button" className="ghost" onClick={() => store.openMember('')}>
        返回名單
      </button>
      <h2>柴 · CEO</h2>
      <p>這是你的座位，在全息策略桌前方。會議由你主持，八位成員不會代你做決定。</p>
      <p className="muted">此座位不是 AI 成員，沒有角色說明，也不會被規則式路由選入出席名單。</p>
    </div>
  );
}

function MemberDetail({ id }: { id: string }) {
  const store = useStore();
  const member = store.members.find((item) => item.id === id);
  const [draft, setDraft] = useState(member?.roleInstructions ?? '');
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setDraft(member?.roleInstructions ?? '');
    setDirty(false);
  }, [member?.id, member?.roleInstructions]);
  if (!member) return null;
  const gathered = store.gatheringIds?.includes(member.id);
  return (
    <div className="stack">
      <button
        type="button"
        className="ghost"
        onClick={() => {
          if (dirty && !window.confirm('角色說明尚未儲存，要離開嗎？')) return;
          store.togglePanel('members');
          store.openMember('');
        }}
      >
        返回名單
      </button>
      <h2 style={{ color: member.accent }}>{member.name}</h2>
      <p>{member.title}</p>
      <p className="muted">
        {seatFloor(member.id)}F · {member.zone}
      </p>
      <label className="field">
        <span>分組</span>
        <select value={member.group} onChange={(event) => store.updateMember(member.id, { group: event.target.value as 'core' | 'advisor' })}>
          <option value="core">核心成員</option>
          <option value="advisor">支援顧問</option>
        </select>
      </label>
      <p>
        目前顯示：<b>{groupLabel(member.group)}</b>
        {gathered ? ' · 動畫狀態：會議中（純前端，未呼叫 AI）' : ''}
      </p>
      <label className="field">
        <span>狀態</span>
        <select value={member.status} onChange={(event) => store.updateMember(member.id, { status: event.target.value as 'standby' | 'thinking' | 'offline' })}>
          {STATUS_META.map((status) => (
            <option key={status.id} value={status.id}>
              {status.label}
            </option>
          ))}
        </select>
      </label>
      <p className="muted">「思考中」只是你可以手動標的顯示狀態，不會呼叫模型。離線也不影響出席名單。</p>
      <h3>職責</h3>
      <ul className="pills">
        {member.responsibilities.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <label className="field">
        <span>角色說明</span>
        <textarea
          rows={8}
          value={draft}
          maxLength={4000}
          onChange={(event) => {
            setDraft(event.target.value);
            setDirty(true);
          }}
        />
      </label>
      <p className="muted">建議保留「不可盲從」：每位成員要維持獨立觀點。</p>
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const error = store.updateMember(member.id, { roleInstructions: draft });
            if (error) setDirty(false);
          }}
        >
          儲存角色說明
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (!window.confirm('還原此成員的預設分組、狀態與角色說明？')) return;
            store.resetMember(member.id);
          }}
        >
          還原預設
        </button>
      </div>
      {dirty ? <p className="muted">角色說明尚未儲存</p> : null}
    </div>
  );
}

function KnowledgePanel() {
  const store = useStore();
  const blank = { id: '', title: '', category: '一般', content: '' };
  const [editing, setEditing] = useState(blank);
  const [dirty, setDirty] = useState(false);
  function load(entry: typeof blank) {
    if (dirty && !window.confirm('知識庫內容尚未儲存，要離開嗎？')) return;
    setEditing(entry);
    setDirty(false);
  }
  return (
    <div className="stack">
      <button type="button" className="btn" onClick={() => load(blank)}>
        新增條目
      </button>
      <ul className="list">
        {store.state.knowledge.map((entry) => (
          <li key={entry.id}>
            <button type="button" className="item" onClick={() => load({ id: entry.id, title: entry.title, category: entry.category, content: entry.content })}>
              <span>
                <b>{entry.title}</b>
                <small>
                  {entry.category} · {formatTime(entry.updatedAt)}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {store.state.knowledge.length === 0 ? <p className="muted">知識庫是空的。</p> : null}
      <label className="field">
        <span>標題</span>
        <input value={editing.title} maxLength={120} onChange={(event) => { setEditing({ ...editing, title: event.target.value }); setDirty(true); }} />
      </label>
      <label className="field">
        <span>分類</span>
        <input list="kb-cats" value={editing.category} maxLength={40} onChange={(event) => { setEditing({ ...editing, category: event.target.value }); setDirty(true); }} />
        <datalist id="kb-cats">
          {KB_CATEGORIES.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </label>
      <label className="field">
        <span>內容</span>
        <textarea rows={6} value={editing.content} maxLength={20000} onChange={(event) => { setEditing({ ...editing, content: event.target.value }); setDirty(true); }} />
      </label>
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const error = editing.id ? store.updateKnowledge(editing.id, editing) : store.addKnowledge(editing);
            if (!error) {
              setDirty(false);
              if (!editing.id) setEditing(blank);
            }
          }}
        >
          儲存
        </button>
        {editing.id ? (
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              if (!window.confirm('刪除這筆知識庫？')) return;
              store.deleteKnowledge(editing.id);
              setEditing(blank);
              setDirty(false);
            }}
          >
            刪除
          </button>
        ) : null}
      </div>
    </div>
  );
}

function MeetingsPanel() {
  const store = useStore();
  const [dirty, setDirty] = useState(false);
  const meeting = store.state.meetings.find((item) => item.id === store.activeMeetingId) ?? null;
  function select(id: string | null) {
    if (dirty && !window.confirm('會議內容尚未儲存，要離開嗎？')) return;
    setDirty(false);
    if (id) store.openMeeting(id);
    else store.openMeeting('');
  }
  return (
    <div className="stack">
      <p className="banner">AI 分析尚未連接。下面的欄位是空白模板，只接受人工填寫。</p>
      <ul className="list">
        {store.state.meetings.map((item) => (
          <li key={item.id}>
            <button type="button" className="item" onClick={() => select(item.id)}>
              <span>
                <b>{item.question}</b>
                <small>
                  {modeLabel(item.mode)} · {formatTime(item.createdAt)} · {item.status}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {store.state.meetings.length === 0 ? <p className="muted">還沒有會議紀錄。用下方輸入框建立，不會產生分析。</p> : null}
      {meeting ? <MeetingDetail meeting={meeting} dirty={dirty} setDirty={setDirty} onBack={() => select(null)} /> : null}
    </div>
  );
}

function MeetingDetail({
  meeting,
  dirty,
  setDirty,
  onBack,
}: {
  meeting: Meeting;
  dirty: boolean;
  setDirty: (value: boolean) => void;
  onBack: () => void;
}) {
  const store = useStore();
  const [question, setQuestion] = useState(meeting.question);
  const [output, setOutput] = useState<MeetingOutput>(meeting.output);
  useEffect(() => {
    setQuestion(meeting.question);
    setOutput(meeting.output);
    setDirty(false);
  }, [meeting.id, meeting.updatedAt, meeting.output, meeting.question, setDirty]);
  function patchOutput(partial: Partial<MeetingOutput>) {
    setOutput({ ...output, ...partial });
    setDirty(true);
  }
  return (
    <div className="stack card">
      <button type="button" className="ghost" onClick={onBack}>
        返回列表
      </button>
      <p className="tag">{meeting.status}</p>
      <p className="muted">分析類型：{meeting.analysisKind}。來源：{sourceLabel(meeting.analysisSource)}</p>
      {meeting.mode === 'external' ? <ExternalWorkbench meeting={meeting} /> : <BackendActions meeting={meeting} />}
      {meeting.modeTag ? <p className="tag">{meeting.modeTag}</p> : null}
      <p className="muted">{meeting.routingNote}</p>
      <div className="chips">
        {meeting.participantIds.map((id) => {
          const member = store.members.find((item) => item.id === id);
          const hit = meeting.keywordHits.find((item) => item.id === id);
          return (
            <span key={id} className="chip-person">
              {member?.name ?? id}
              <small>{hit?.keywords.length ? `命中 ${hit.keywords.join('、')}` : '預設'}</small>
            </span>
          );
        })}
      </div>
      <label className="field">
        <span>問題（修改不會重算出席名單）</span>
        <textarea
          rows={3}
          value={question}
          maxLength={4000}
          onChange={(event) => {
            setQuestion(event.target.value);
            setDirty(true);
          }}
        />
      </label>
      <OutputField label="核心問題" value={output.coreQuestion} onChange={(coreQuestion) => patchOutput({ coreQuestion })} />
      <OutputField label="正方與反方觀點" value={output.prosCons} onChange={(prosCons) => patchOutput({ prosCons })} />
      <h3>建議方案 A/B/C</h3>
      <OutputField label="建議方案 A" value={output.planA} onChange={(planA) => patchOutput({ planA })} />
      <OutputField label="建議方案 B" value={output.planB} onChange={(planB) => patchOutput({ planB })} />
      <OutputField label="建議方案 C" value={output.planC} onChange={(planC) => patchOutput({ planC })} />
      <OutputField label="成本及風險" value={output.costRisk} onChange={(costRisk) => patchOutput({ costRisk })} />
      <OutputField label="最推薦方案" value={output.recommendation} onChange={(recommendation) => patchOutput({ recommendation })} />
      <OutputField label="KPI 及驗證方式" value={output.kpi} onChange={(kpi) => patchOutput({ kpi })} />
      <h3>今日最重要的三件事</h3>
      {output.top3.map((item, index) => (
        <label className="field" key={index}>
          <span>第 {index + 1} 件</span>
          <input
            value={item}
            maxLength={200}
            placeholder="（空白，可人工填寫）"
            onChange={(event) => {
              const top3: MeetingOutput['top3'] = [...output.top3];
              top3[index] = event.target.value;
              patchOutput({ top3 });
            }}
          />
        </label>
      ))}
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const error = store.updateMeeting(meeting.id, { question, output });
            if (!error) setDirty(false);
          }}
        >
          儲存人工填寫
        </button>
        <button type="button" className="btn" onClick={() => store.addTodosFromMeeting(meeting.id)}>
          把今日三件事加入待辦
        </button>
        <button type="button" className="btn" onClick={() => store.startDecisionFromMeeting(meeting.id)}>
          記一筆決策
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            if (!window.confirm('刪除這筆會議紀錄？')) return;
            store.deleteMeeting(meeting.id);
          }}
        >
          刪除
        </button>
      </div>
      {dirty ? <p className="muted">尚未儲存</p> : null}
    </div>
  );
}

function OutputField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea rows={3} value={value} maxLength={8000} placeholder="（空白。可人工填寫，不會自動生成）" onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function DecisionsPanel() {
  const store = useStore();
  const blank = { id: '', title: '', content: '', meetingId: store.linkedMeetingId };
  const [editing, setEditing] = useState(blank);
  useEffect(() => {
    setEditing((current) => ({ ...current, meetingId: current.id ? current.meetingId : store.linkedMeetingId }));
  }, [store.linkedMeetingId]);
  return (
    <div className="stack">
      <button type="button" className="btn" onClick={() => setEditing({ id: '', title: '', content: '', meetingId: store.linkedMeetingId })}>
        新增決策
      </button>
      <ul className="list">
        {store.state.decisions.map((decision) => (
          <li key={decision.id}>
            <button type="button" className="item" onClick={() => setEditing(decision)}>
              <span>
                <b>{decision.title}</b>
                <small>{formatTime(decision.updatedAt)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {store.state.decisions.length === 0 ? <p className="muted">還沒有決策。決策不會由 AI 自動寫入。</p> : null}
      <label className="field">
        <span>標題</span>
        <input value={editing.title} maxLength={160} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
      </label>
      <label className="field">
        <span>內容</span>
        <textarea rows={5} value={editing.content} maxLength={8000} onChange={(event) => setEditing({ ...editing, content: event.target.value })} />
      </label>
      <label className="field">
        <span>關聯會議（可空）</span>
        <select value={editing.meetingId ?? ''} onChange={(event) => setEditing({ ...editing, meetingId: event.target.value || null })}>
          <option value="">無</option>
          {store.state.meetings.map((meeting) => (
            <option key={meeting.id} value={meeting.id}>
              {meeting.question.slice(0, 40)}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const payload = { title: editing.title, content: editing.content, meetingId: editing.meetingId };
            if (editing.id) store.updateDecision(editing.id, payload);
            else store.addDecision(payload);
          }}
        >
          儲存
        </button>
        {editing.id ? (
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              if (!window.confirm('刪除這筆決策？')) return;
              store.deleteDecision(editing.id);
              setEditing({ id: '', title: '', content: '', meetingId: null });
            }}
          >
            刪除
          </button>
        ) : null}
      </div>
    </div>
  );
}

function TodosPanel() {
  const store = useStore();
  const [text, setText] = useState('');
  return (
    <div className="stack">
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          const error = store.addTodo(text);
          if (!error) setText('');
        }}
      >
        <input value={text} maxLength={200} placeholder="新增待辦" onChange={(event) => setText(event.target.value)} />
        <button className="btn primary" type="submit">
          加入
        </button>
      </form>
      <ul className="list">
        {store.state.todos.map((todo) => (
          <li key={todo.id} className="todo">
            <label>
              <input type="checkbox" checked={todo.done} onChange={() => store.toggleTodo(todo.id)} />
              <span className={todo.done ? 'done' : ''}>{todo.text}</span>
            </label>
            {todo.meetingId ? <small className="muted">來自會議的今日三件事</small> : null}
            <button type="button" className="ghost" onClick={() => store.deleteTodo(todo.id)}>
              刪除
            </button>
          </li>
        ))}
      </ul>
      {store.state.todos.length === 0 ? <p className="muted">沒有待辦。</p> : null}
    </div>
  );
}

function CreativesPanel() {
  const store = useStore();
  const blank: Omit<Creative, 'updatedAt'> = { id: '', title: '', platform: 'Meta', link: '', notes: '', status: 'draft' };
  const [editing, setEditing] = useState(blank);
  return (
    <div className="stack">
      <button type="button" className="btn" onClick={() => setEditing(blank)}>
        新增素材
      </button>
      <ul className="list">
        {store.state.creatives.map((creative) => (
          <li key={creative.id}>
            <button type="button" className="item" onClick={() => setEditing(creative)}>
              <span>
                <b>{creative.title}</b>
                <small>
                  {creative.platform} · {labelStatus(creative.status)} · {formatTime(creative.updatedAt)}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {store.state.creatives.length === 0 ? <p className="muted">素材庫是空的。這裡只記標題、連結與備註，不會上傳檔案。</p> : null}
      <label className="field">
        <span>標題</span>
        <input value={editing.title} maxLength={160} onChange={(event) => setEditing({ ...editing, title: event.target.value })} />
      </label>
      <label className="field">
        <span>平台</span>
        <input list="platforms" value={editing.platform} maxLength={40} onChange={(event) => setEditing({ ...editing, platform: event.target.value })} />
        <datalist id="platforms">
          {['Meta', 'ChatGPT Ads', 'LINE', '網站', '其他'].map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </label>
      <label className="field">
        <span>連結</span>
        <input value={editing.link} maxLength={500} placeholder="https://" onChange={(event) => setEditing({ ...editing, link: event.target.value })} />
      </label>
      <label className="field">
        <span>狀態</span>
        <select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as CreativeStatus })}>
          {CREATIVE_STATUS_META.map((status) => (
            <option key={status.id} value={status.id}>
              {status.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>備註</span>
        <textarea rows={4} value={editing.notes} maxLength={4000} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} />
      </label>
      {editing.link.startsWith('http') ? (
        <a href={editing.link} target="_blank" rel="noreferrer">
          開啟連結
        </a>
      ) : null}
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const payload = { title: editing.title, platform: editing.platform, link: editing.link, notes: editing.notes, status: editing.status };
            if (editing.id) store.updateCreative(editing.id, payload);
            else store.addCreative(payload);
          }}
        >
          儲存
        </button>
        {editing.id ? (
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              if (!window.confirm('刪除這筆素材？')) return;
              store.deleteCreative(editing.id);
              setEditing(blank);
            }}
          >
            刪除
          </button>
        ) : null}
      </div>
    </div>
  );
}

function SettingsPanel() {
  const store = useStore();
  const [draft, setDraft] = useState(store.state.settings);
  const [token, setToken] = useState(store.accessToken);
  const [importError, setImportError] = useState<string | null>(null);
  const [preview, setPreview] = useState<AppState | null>(null);
  const [importHow, setImportHow] = useState<'merge' | 'replace'>('replace');
  const [sections, setSections] = useState<ImportSection[]>([...IMPORT_SECTIONS]);
  useEffect(() => setDraft(store.state.settings), [store.state.settings]);
  const provider = describeBackend(store.state.settings.backendUrl, store.state.settings.paidApiApproved);
  const bytes = storageSize();
  const corrupt = readCorrupt();
  return (
    <div className="stack">
      <div className="banner warn">
        資料存在這台瀏覽器的 localStorage（鍵名 {STORAGE_KEY}）。更換裝置、更換瀏覽器，或清除瀏覽器資料，內容就會消失。此網站與版本庫是公開的，請不要把公司內部預算、庫存或廣告帳號提交進 Git。請定期匯出 JSON。
      </div>
      <p className="muted">目前本地資料約 {bytes} KB。這是儲存大小，不是 AI 額度，也不會顯示剩餘百分比。</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={() => downloadText(`ai-marketing-office-${fileStamp()}.json`, serializeState(store.state))}>
          匯出 JSON
        </button>
        <label className="btn">
          匯入 JSON
          <input
            className="file"
            type="file"
            accept="application/json,.json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              const text = await file.text();
              const result = parseImport(text);
              if (!result.ok) {
                setImportError(result.error);
                return;
              }
              setImportError(null);
              setPreview(result.state);
            }}
          />
        </label>
      </div>
      {importError ? <p className="error">{importError}</p> : null}
      {preview ? (
        <div className="stack card">
          <p>預覽：知識庫 {preview.knowledge.length}、會議 {preview.meetings.length}、決策 {preview.decisions.length}、待辦 {preview.todos.length}、素材 {preview.creatives.length}。付費核准不會跟著匯入。</p>
          <label className="field">
            <span>寫入方式</span>
            <select value={importHow} onChange={(event) => setImportHow(event.target.value as 'merge' | 'replace')}>
              <option value="replace">取代勾選的區段</option>
              <option value="merge">合併勾選的區段（相同 id 以後來的為準）</option>
            </select>
          </label>
          {IMPORT_SECTIONS.map((section) => (
            <label key={section} className="todo">
              <input
                type="checkbox"
                checked={sections.includes(section)}
                onChange={(event) => setSections((current) => (event.target.checked ? [...current, section] : current.filter((item) => item !== section)))}
              />
              <span>{sectionLabel(section)}</span>
            </label>
          ))}
          <div className="row">
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                if (!window.confirm(importHow === 'replace' ? '確定用檔案取代勾選的區段？未勾選的區段會保留。' : '確定把勾選的區段合併進來？')) return;
                store.applyScopedImport(preview, importHow, sections);
                setPreview(null);
              }}
            >
              確認匯入
            </button>
            <button type="button" className="btn" onClick={() => setPreview(null)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
      {corrupt ? (
        <button type="button" className="btn" onClick={() => downloadText('ai-marketing-office-corrupt.txt', corrupt, 'text/plain')}>
          下載先前無法讀取的原始資料
        </button>
      ) : null}
      <h3>模型後端</h3>
      <p>
        目前：{provider.label}。供應商介面在 <code>src/ai/ModelProvider.ts</code> 與 <code>backend/cloudflare/worker.js</code>。金鑰只放在你自己的 Worker 環境變數。這裡的通行碼不是廠商金鑰，也不會寫進匯出的 JSON。
      </p>
      <label className="field">
        <span>後端網址</span>
        <input value={draft.backendUrl} placeholder="https://your-worker.example.workers.dev" onChange={(event) => setDraft({ ...draft, backendUrl: event.target.value.trim() })} />
      </label>
      <label className="field">
        <span>擁有者通行碼</span>
        <input type="password" value={token} autoComplete="off" onChange={(event) => setToken(event.target.value)} />
      </label>
      <label className="todo">
        <input
          type="checkbox"
          checked={draft.paidApiApproved}
          onChange={(event) => {
            if (event.target.checked && !window.confirm('核准後，後端才可以轉呼叫付費模型。伺服器還要另外把 PAID_ENABLED 設為 true。確定核准？')) {
              event.target.checked = false;
              return;
            }
            setDraft({ ...draft, paidApiApproved: event.target.checked });
          }}
        />
        <span>我核准付費模型呼叫</span>
      </label>
      <h3>呼叫上限</h3>
      <p className="muted">0 代表尚未設定，不是剩餘 0%，也不會顯示剩餘百分比。未設定上限時不會呼叫後端。此瀏覽器今日已送出的次數只計算實際送出的請求。</p>
      <label className="field">
        <span>手動額度預算（第二階段生效）</span>
        <input type="number" min={0} step={1} value={draft.quotaBudget} onChange={(event) => setDraft({ ...draft, quotaBudget: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>每次會議最多呼叫次數（第二階段生效）</span>
        <input type="number" min={0} step={1} value={draft.maxCallsPerMeeting} onChange={(event) => setDraft({ ...draft, maxCallsPerMeeting: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>每日呼叫上限（第二階段生效）</span>
        <input type="number" min={0} step={1} value={draft.dailyCallCap} onChange={(event) => setDraft({ ...draft, dailyCallCap: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>輸出長度上限（第二階段生效）</span>
        <input type="number" min={0} step={1} value={draft.outputLengthCap} onChange={(event) => setDraft({ ...draft, outputLengthCap: Number(event.target.value) })} />
      </label>
      <label className="field">
        <span>3D 畫質</span>
        <select
          value={draft.quality}
          onChange={(event) => {
            const quality = event.target.value as typeof draft.quality;
            setDraft({ ...draft, quality });
            store.updateSettings({ quality });
          }}
        >
          <option value="auto">自動（手機省電）</option>
          <option value="high">高畫質</option>
          <option value="low">省電（關閉後製、降低像素比）</option>
        </select>
      </label>
      <button
        type="button"
        className="btn primary"
        onClick={() => {
          store.updateSettings({
            quotaBudget: draft.quotaBudget,
            maxCallsPerMeeting: draft.maxCallsPerMeeting,
            dailyCallCap: draft.dailyCallCap,
            outputLengthCap: draft.outputLengthCap,
            quality: draft.quality,
            backendUrl: draft.backendUrl,
            paidApiApproved: draft.paidApiApproved,
          });
          store.setAccessToken(token);
        }}
      >
        儲存設定
      </button>
      <div className="danger-zone">
        <h3>清除本地資料</h3>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            if (!window.confirm('這會清除此瀏覽器上的全部本地資料並恢復空白範本。建議先匯出。確定嗎？')) return;
            store.resetAll();
          }}
        >
          恢復空白範本
        </button>
      </div>
    </div>
  );
}

function sourceLabel(source: string): string {
  switch (source) {
    case 'external':
      return '外部貼上';
    case 'backend':
      return '後端';
    case 'mock':
      return '測試模擬';
    case 'cache':
      return '本機快取';
    case 'manual':
      return '人工';
    default:
      return '尚未分析';
  }
}

function sectionLabel(section: ImportSection): string {
  switch (section) {
    case 'knowledge':
      return '知識庫';
    case 'meetings':
      return '會議';
    case 'decisions':
      return '決策';
    case 'todos':
      return '待辦';
    case 'creatives':
      return '素材';
    case 'settings':
      return '設定（不含付費核准）';
    case 'memberOverrides':
      return '成員覆寫';
  }
}

function storageSize(): number {
  try {
    return Math.round((localStorage.getItem(STORAGE_KEY)?.length ?? 0) / 1024);
  } catch {
    return 0;
  }
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-TW', { hour12: false });
}

function labelStatus(status: CreativeStatus): string {
  return CREATIVE_STATUS_META.find((item) => item.id === status)?.label ?? status;
}
