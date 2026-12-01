/**
 * Cloudflare Worker for AI Marketing Office phase 2.
 * Do not put vendor API keys in the repo. Set them with `wrangler secret put`.
 * Paid providers stay off unless PAID_ENABLED is exactly "true".
 * This file is not deployed by the Pages workflow.
 */

const PROVIDERS = {
  mock: async (_body, _env) => ({
    mock: true,
    text: JSON.stringify({
      coreQuestion: '【測試用模擬輸出，不是真實分析】',
      memberViews: [],
      opposition: '【測試用模擬輸出，不是真實分析】',
      risksToVerify: '這不是模型分析。',
      prosCons: '【測試用模擬輸出，不是真實分析】',
      planA: '模擬方案 A',
      planB: '模擬方案 B',
      planC: '模擬方案 C',
      costRisk: '模擬風險',
      recommendation: '模擬不提供真實建議',
      kpi: '模擬 KPI',
      top3: ['確認這是模擬', '不要當成結論', '核准前不要打開付費供應商'],
      decisionTitle: '模擬紀錄',
      decision: '這不是真實決策。',
    }),
  }),
  openai: (body, env) => vendor(env.OPENAI_API_KEY, 'https://api.openai.com/v1/chat/completions', env.OPENAI_MODEL || 'gpt-4o-mini', body, 'openai'),
  anthropic: (body, env) => anthropic(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest', body),
  xai: (body, env) => vendor(env.XAI_API_KEY, 'https://api.x.ai/v1/chat/completions', env.XAI_MODEL || 'grok-2-latest', body, 'xai'),
};

const buckets = new Map();

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return cors(env, origin, new Response(null, { status: 204 }));
    if (new URL(request.url).pathname !== '/v1/complete' || request.method !== 'POST') {
      return cors(env, origin, json({ error: 'not_found' }, 404));
    }
    if (!allowedOrigin(env, origin)) return json({ error: 'origin_denied' }, 403);
    const header = request.headers.get('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!env.OWNER_TOKEN || token !== env.OWNER_TOKEN) return cors(env, origin, json({ error: 'unauthorized' }, 401));
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const limited = rateLimit(ip, token, Number(env.DAILY_CAP || 30));
    if (limited) return cors(env, origin, json({ error: limited }, 429));
    const raw = await request.text();
    if (raw.length > 20000) return cors(env, origin, json({ error: 'payload_too_large' }, 413));
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return cors(env, origin, json({ error: 'invalid_json' }, 400));
    }
    const providerName = env.AI_PROVIDER || 'mock';
    if (providerName !== 'mock' && env.PAID_ENABLED !== 'true') {
      return cors(env, origin, json({ error: 'paid_disabled', message: '付費供應商未在伺服器啟用。' }, 403));
    }
    if (providerName !== 'mock' && body.paidApproved !== true) {
      return cors(env, origin, json({ error: 'paid_not_approved', message: '前端尚未核准付費呼叫。' }, 403));
    }
    const provider = PROVIDERS[providerName];
    if (!provider) return cors(env, origin, json({ error: 'unknown_provider' }, 400));
    try {
      const result = await provider(body, env);
      return cors(env, origin, json(result, 200));
    } catch (error) {
      return cors(env, origin, json({ error: 'upstream_failed', message: error instanceof Error ? error.message : 'upstream_failed' }, 502));
    }
  },
};

function allowedOrigin(env, origin) {
  const list = (env.ALLOWED_ORIGINS || 'https://eaton8888.github.io,http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return list.includes(origin);
}

function rateLimit(ip, token, dailyCap) {
  const now = Date.now();
  const day = new Date().toISOString().slice(0, 10);
  for (const key of [`ip:${ip}`, `user:${token.slice(0, 12)}`]) {
    const bucket = buckets.get(key) || { stamps: [], day, count: 0 };
    bucket.stamps = bucket.stamps.filter((stamp) => now - stamp < 60_000);
    if (bucket.day !== day) {
      bucket.day = day;
      bucket.count = 0;
    }
    if (bucket.stamps.length >= 10) return 'rate_limited';
    if (bucket.count >= dailyCap) return 'daily_cap';
    bucket.stamps.push(now);
    bucket.count += 1;
    buckets.set(key, bucket);
  }
  return null;
}

async function vendor(key, url, model, body, name) {
  if (!key) throw new Error(`${name} key missing`);
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: Array.isArray(body.messages) ? body.messages.slice(0, 20) : [],
      max_tokens: Math.min(Number(body.maxOutputTokens) || 1200, 4000),
    }),
  });
  if (!response.ok) throw new Error(`${name} ${response.status}`);
  const data = await response.json();
  return { mock: false, text: data.choices?.[0]?.message?.content || '', provider: name };
}

async function anthropic(key, model, body) {
  if (!key) throw new Error('anthropic key missing');
  const messages = (Array.isArray(body.messages) ? body.messages : []).filter((item) => item.role !== 'system').slice(0, 20);
  const system = (Array.isArray(body.messages) ? body.messages : []).filter((item) => item.role === 'system').map((item) => item.content).join('\n');
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: Math.min(Number(body.maxOutputTokens) || 1200, 4000), system, messages }),
  });
  if (!response.ok) throw new Error(`anthropic ${response.status}`);
  const data = await response.json();
  return { mock: false, text: data.content?.map((item) => item.text || '').join('\n') || '', provider: 'anthropic' };
}

function cors(env, origin, response) {
  const headers = new Headers(response.headers);
  if (allowedOrigin(env, origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  return new Response(response.body, { status: response.status, headers });
}

function json(payload, status) {
  return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
}
