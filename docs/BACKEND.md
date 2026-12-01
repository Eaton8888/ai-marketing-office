# 後端（尚未替你部署）

程式在 `backend/cloudflare/worker.js`。這個倉庫的 GitHub Pages 工作流程不會部署它，也不含任何 API 金鑰。

付費供應商預設關閉。`AI_PROVIDER=mock` 時，回應會標成測試用模擬輸出，不是真實分析。只有你同時把伺服器的 `PAID_ENABLED` 設為 `true`，而且在網站的資料頁核准付費呼叫，Worker 才會轉送到 OpenAI、Anthropic 或 xAI。

## 環境變數

| 名稱 | 用途 |
| --- | --- |
| `OWNER_TOKEN` | 擁有者通行碼。前端用 `Authorization: Bearer` 送出。這不是廠商金鑰。 |
| `AI_PROVIDER` | `mock`、`openai`、`anthropic` 或 `xai`。預設應保持 `mock`。 |
| `PAID_ENABLED` | 只有字串 `true` 才允許付費供應商。 |
| `DAILY_CAP` | 每個 IP 與每個通行碼的每日請求上限。預設 30。 |
| `ALLOWED_ORIGINS` | CORS 允許來源，逗號分隔。預設含 `https://eaton8888.github.io` 與本機 Vite。 |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `XAI_API_KEY` | 只放在 Worker secret。 |
| `OPENAI_MODEL` / `ANTHROPIC_MODEL` / `XAI_MODEL` | 可選模型名稱。 |

每分鐘每個 IP、每個通行碼最多 10 次。請求本文上限 20000 字元。速率計數存在該次 Worker isolate 的記憶體，重啟後會歸零；這不是跨節點的精確帳本。

## 自己部署

```bash
cd backend/cloudflare
cp wrangler.toml.example wrangler.toml
npx wrangler secret put OWNER_TOKEN
npx wrangler deploy
```

把部署後的 `https://<name>.workers.dev` 填進網站「資料」頁的後端網址，並填同一組通行碼。未填之前，畫面上是「未設定後端」。

本機可用 `npx wrangler dev`，網址類似 `http://127.0.0.1:8787`。
