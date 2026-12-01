export interface ModelMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ModelRequest {
  model?: string;
  messages: ModelMessage[];
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface ModelResponse {
  text: string;
  inputTokens?: number;
  outputTokens?: number;
  mock?: boolean;
}

/**
 * Swappable model backend.
 * Phase 2 must call a server you control (for example a serverless function).
 * That server holds API keys. The browser never receives them.
 * Paid APIs stay off until the user explicitly approves them.
 * The stop button should abort via ModelRequest.signal.
 */
export interface ModelProvider {
  complete(request: ModelRequest): Promise<ModelResponse>;
}

export class DisabledModelProvider implements ModelProvider {
  async complete(): Promise<ModelResponse> {
    throw new Error('AI 尚未連接（第二階段）。前端沒有模型金鑰，也不會呼叫付費 API。');
  }
}

export function getModelProvider(): ModelProvider {
  return new DisabledModelProvider();
}

export function describeProvider(): { id: 'disabled'; label: string } {
  return { id: 'disabled', label: '未設定後端' };
}
