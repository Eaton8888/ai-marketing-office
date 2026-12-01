import { useState } from 'react';
import { parseModelReply } from '../domain/parseReply';
import { callsOnDay } from '../domain/quota';
import { describeBackend } from '../ai/backendProvider';
import { useStore } from '../state/store';
import type { Meeting } from '../types';

export function ExternalWorkbench({ meeting }: { meeting: Meeting }) {
  const store = useStore();
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ReturnType<typeof parseModelReply> | null>(null);

  async function copyPrompt() {
    const text = meeting.externalPrompt ?? '';
    try {
      await navigator.clipboard.writeText(text);
      setError(null);
    } catch {
      setError('瀏覽器未允許複製。請手動選取提示詞。');
    }
  }

  return (
    <div className="stack card">
      <p className="tag">外部 AI 分析</p>
      <p className="muted">這段提示詞不會送出。複製後貼到你自己的 ChatGPT、Claude 或 Grok，再把回覆貼回。</p>
      <label className="field">
        <span>提示詞</span>
        <textarea readOnly rows={8} value={meeting.externalPrompt ?? ''} />
      </label>
      <button type="button" className="btn" onClick={() => void copyPrompt()}>
        複製提示詞
      </button>
      <label className="field">
        <span>貼上外部回覆</span>
        <textarea rows={8} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="貼上 JSON 或含標題的回覆" />
      </label>
      <div className="row">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            const parsed = parseModelReply(reply, meeting.participantIds);
            setPreview(parsed);
            setError(parsed.ok ? null : parsed.error);
          }}
        >
          解析並預覽
        </button>
      </div>
      {error ? <p className="error">{error} 可改貼 JSON，或在下方會議欄位手動填寫。</p> : null}
      {preview?.ok ? (
        <div className="stack">
          <p className="muted">{preview.value.warnings.join(' ') || '解析完成。匯入前請確認這不是你不想保存的內容。'}</p>
          <p>
            <b>核心問題</b> {preview.value.output.coreQuestion || '（空）'}
          </p>
          <p>
            <b>反方</b> {preview.value.output.opposition || '（空）'}
          </p>
          <p>
            <b>最推薦方案</b> {preview.value.output.recommendation || '（空）'}
          </p>
          <p>
            <b>今日三件事</b> {preview.value.output.top3.filter(Boolean).join('、') || '（空）'}
          </p>
          <button type="button" className="btn primary" onClick={() => store.importExternal(meeting.id, preview.value)}>
            匯入會議、決策與待辦
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function BackendActions({ meeting }: { meeting: Meeting }) {
  const store = useStore();
  const backend = describeBackend(store.state.settings.backendUrl, store.state.settings.paidApiApproved);
  const used = callsOnDay(store.state.usage);
  if (meeting.mode === 'external') return null;
  return (
    <div className="stack">
      <p className="tag">{meeting.analysisKind}</p>
      <p className="muted">
        {backend.label}
        {store.state.settings.dailyCallCap > 0 ? `。此瀏覽器今日已送出 ${used} 次（上限 ${store.state.settings.dailyCallCap}）。` : '。每日上限尚未設定，因此不會呼叫後端。'}
      </p>
      {meeting.errorMessage ? <p className="error">{meeting.errorMessage}</p> : null}
      {meeting.analysisSource === 'mock' ? <p className="banner">測試用模擬輸出，不是真實分析。</p> : null}
      {meeting.analysisSource === 'cache' ? <p className="muted">這筆來自本機快取，沒有新的呼叫。</p> : null}
      <div className="row">
        <button type="button" className="btn primary" disabled={store.analysisRunning || backend.id === 'unconfigured'} onClick={() => void store.runAnalysis(meeting.id)}>
          {store.analysisRunning ? '分析中…' : '向後端請求分析'}
        </button>
        <button type="button" className="btn" disabled={!store.analysisRunning} onClick={store.cancelAnalysis}>
          停止
        </button>
      </div>
      {store.analysisRunning ? <p className="muted">已送出的請求可能仍會計入模型費用。停止只中止這個瀏覽器的等待。</p> : null}
      {backend.id !== 'configured' ? <p className="muted">後端不可用時，請改選「外部 AI 分析」，或把這筆紀錄留在離線人工填寫。</p> : null}
    </div>
  );
}
