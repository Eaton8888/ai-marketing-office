import { useEffect, useMemo, useState } from 'react';
import { routeParticipants } from '../domain/routing';
import { useStore, type PanelId } from '../state/store';
import { DEFAULT_MODE, MEETING_MODES, groupLabel, modeLabel, type MeetingMode } from '../types';

const TABS: { id: PanelId; label: string }[] = [
  { id: 'members', label: '成員' },
  { id: 'knowledge', label: '知識庫' },
  { id: 'meetings', label: '會議' },
  { id: 'decisions', label: '決策' },
  { id: 'todos', label: '待辦' },
  { id: 'creatives', label: '素材' },
  { id: 'settings', label: '資料' },
];

export function TopBar({ low }: { low: boolean }) {
  const store = useStore();
  const openTodos = store.state.todos.filter((todo) => !todo.done).length;
  return (
    <header className="topbar">
      <div className="brand">
        <p className="eyebrow">AI MARKETING OFFICE · PHASE 1</p>
        <h1>AI 行銷策略指揮中心</h1>
        <p className="tagline">點成員或名牌可編輯角色。牆面圖表都是示意資料。</p>
      </div>
      <nav className="nav" aria-label="功能">
        {TABS.map((tab) => (
          <button key={tab.id} type="button" className={store.panel === tab.id ? 'active' : ''} onClick={() => store.togglePanel(tab.id)}>
            {tab.label}
            {tab.id === 'todos' && openTodos > 0 ? <span className="count">{openTodos}</span> : null}
          </button>
        ))}
      </nav>
      <div className="top-actions">
        <span className="chip">{low ? '畫質：省電' : '畫質：高'}</span>
        <button type="button" className="ghost" onClick={() => window.dispatchEvent(new CustomEvent('amo-floor', { detail: 'all' }))}>
          全棟
        </button>
        <button type="button" className="ghost" onClick={() => window.dispatchEvent(new CustomEvent('amo-floor', { detail: '2' }))}>
          2F
        </button>
        <button type="button" className="ghost" onClick={() => window.dispatchEvent(new CustomEvent('amo-floor', { detail: '1' }))}>
          1F
        </button>
        <button type="button" className="ghost" onClick={() => window.dispatchEvent(new Event('amo-reset-camera'))}>
          重設視角
        </button>
      </div>
    </header>
  );
}

export function MeetingDock() {
  const store = useStore();
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<MeetingMode>(DEFAULT_MODE);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const openDock = () => setOpen(true);
    window.addEventListener('amo-open-meeting', openDock);
    return () => window.removeEventListener('amo-open-meeting', openDock);
  }, []);
  const preview = useMemo(() => {
    const trimmed = question.trim();
    if (!trimmed) return null;
    return routeParticipants(trimmed, store.members, mode);
  }, [question, mode, store.members]);

  function submit() {
    const error = store.createMeeting(question, mode);
    if (!error) setQuestion('');
  }

  return (
    <section className={open ? 'dock' : 'dock collapsed'} aria-label="會議輸入">
      <div className="dock-head">
        <strong>會議輸入</strong>
        <button type="button" className="ghost" onClick={() => setOpen((value) => !value)}>
          {open ? '收合' : '展開'}
        </button>
      </div>
      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className="banner">
            {mode === 'external'
              ? '外部 AI 分析不會呼叫 API。建立紀錄後可複製提示詞，貼到 ChatGPT、Claude 或 Grok，再把回覆貼回。'
              : store.state.settings.backendUrl.trim()
                ? '後端網址已填。未核准付費時，伺服器若不是模擬模式會拒絕。失敗不會改寫成假結論。'
                : '未設定後端。可先用外部 AI 分析，或在資料頁填你自己的後端。0 次上限代表尚未設定，不是剩餘 0%。'}
          </p>
          <div className="modes" role="radiogroup" aria-label="會議模式">
            {MEETING_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={mode === item.id}
                className={mode === item.id ? 'mode active' : 'mode'}
                onClick={() => setMode(item.id)}
              >
                {item.label}
                <small>{item.hint}</small>
              </button>
            ))}
          </div>
          <label className="field">
            <span>想討論的問題</span>
            <textarea
              value={question}
              maxLength={4000}
              rows={3}
              placeholder="例如：這個月的短影音主題可以怎麼測？不會自動產生分析。"
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
          </label>
          <div className="preview">
            {preview ? (
              <>
                <p className="muted">
                  {preview.modeTag ? <b className="tag">{preview.modeTag}</b> : null} {preview.note}
                </p>
                <div className="chips">
                  {preview.ids.map((id) => {
                    const member = store.members.find((item) => item.id === id);
                    const hit = preview.hits.find((item) => item.id === id);
                    return (
                      <span key={id} className="chip-person" style={{ borderColor: member?.accent }}>
                        <b>{member?.name ?? id}</b>
                        <small>
                          {member ? groupLabel(member.group, true) : ''}
                          {hit?.keywords.length ? ` · 命中 ${hit.keywords.slice(0, 3).join('、')}` : ' · 預設加入'}
                        </small>
                      </span>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="muted">輸入問題後，會用{modeLabel(mode)}的規則預覽出席者。這不是 AI 判斷。</p>
            )}
          </div>
          <div className="row">
            <button className="btn primary" type="submit" disabled={store.sending || !question.trim()}>
              {store.sending ? '建立紀錄中…' : mode === 'external' ? '建立外部提示' : '建立會議紀錄'}
            </button>
            <button
              className="btn"
              type="button"
              disabled={!store.analysisRunning}
              title="已送出的請求可能仍會計入模型費用。停止只中止這個瀏覽器的等待。"
              onClick={store.cancelAnalysis}
            >
              停止
            </button>
            {store.gatheringIds ? (
              <button className="btn" type="button" onClick={store.dismissGathering}>
                成員返回工位
              </button>
            ) : null}
          </div>
          <p className="muted">Ctrl/⌘ + Enter 建立紀錄。動畫與待命狀態都在瀏覽器裡，不消耗模型。</p>
        </form>
      ) : null}
    </section>
  );
}

export function StorageBanner() {
  const store = useStore();
  if (!store.storageWarning) return null;
  return (
    <div className="storage-warn" role="alert">
      <p>{store.storageWarning}</p>
      <button type="button" className="ghost" onClick={store.dismissWarning}>
        關閉
      </button>
    </div>
  );
}
