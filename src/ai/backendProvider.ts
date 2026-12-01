import type { ModelProvider, ModelRequest, ModelResponse } from './ModelProvider';

export class BackendModelProvider implements ModelProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    private readonly paidApproved: boolean,
  ) {}

  async complete(request: ModelRequest): Promise<ModelResponse> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/v1/complete`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: request.messages,
        maxOutputTokens: request.maxOutputTokens,
        paidApproved: this.paidApproved,
      }),
      signal: request.signal,
    });
    const payload = (await response.json().catch(() => null)) as { text?: string; mock?: boolean; error?: string; message?: string } | null;
    if (!response.ok) {
      const code = payload?.error || `http_${response.status}`;
      throw new Error(payload?.message || code);
    }
    if (!payload || typeof payload.text !== 'string' || !payload.text.trim()) throw new Error('empty_response');
    return { text: payload.text, mock: payload.mock === true };
  }
}

export function describeBackend(url: string, approved: boolean): { id: string; label: string } {
  if (!url.trim()) return { id: 'unconfigured', label: '未設定後端' };
  if (!approved) return { id: 'locked', label: '後端已填網址，付費呼叫尚未核准' };
  return { id: 'configured', label: '後端已設定。是否為模擬由伺服器回應決定。' };
}
