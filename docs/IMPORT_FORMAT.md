# JSON 匯入格式

可匯入版本是 `1` 或 `2`。版本 1 會被讀成目前的狀態，缺的欄位用預設值補上。完整舊範例仍是 [`sample-import.json`](sample-import.json)，裡面沒有公司內部資料。

匯入時會先顯示各區段筆數。你可以選「取代」或「合併」，並勾選要寫入的區段。未勾選的區段保持現況。合併時相同 `id` 以後來的為準。付費核准 `paidApiApproved` 一律維持關閉。呼叫次數與分析快取不會從檔案帶入。

## 根物件

| 欄位 | 說明 |
| --- | --- |
| `app` | 可省略。若有，必須是 `ai-marketing-office` |
| `phase` | 可省略。若有，必須是 `1` 或 `2` |
| `version` | `1` 或 `2` |
| `exportedAt` | 可省略 |
| `memberOverrides` | 物件 |
| `knowledge` | 陣列 |
| `meetings` | 陣列 |
| `decisions` | 陣列 |
| `todos` | 陣列 |
| `creatives` | 陣列 |
| `settings` | 物件 |
| `usage` | 可省略。匯入時捨棄 |
| `analysisCache` | 可省略。匯入時捨棄 |

## 知識庫分類

分類是可自填的文字（1–40 字）。空白範本使用這些分類：

- 我的工作背景
- 公司背景
- 行銷目標
- 廣告預算
- 廣告渠道
- KPI 標準
- 既有工作流程
- 歷史決策
- 已完成專案
- 進行中專案

每筆還要有 `id`、`title`（1–120）、`content`（最多 20000）、`updatedAt`（ISO 時間）。

## 會議

`mode`：`quick`、`brief`、`full`、`saver`、`external`。

- `quick`：1 位。`modeTag` 是 `null` 或 `多次獨立模型分析`
- `brief`：3 位且含 `zero`
- `full`：現有 8 位全部
- `saver`：1–8 位。`modeTag` 是 `單次模型多角色模擬`，舊檔的 `單次模型多角色分析` 仍可讀
- `external`：1–8 位。`modeTag` 必須是 `外部 AI 分析`

`routingMethod` 必須是 `rule-based-keywords`。

`status`：`待 AI 分析（第二階段開放）`、`待分析`、`分析中`、`完成`、`失敗`、`待外部回覆`、`離線人工`。

可省略、省略時使用預設的欄位：

- `analysisKind`：`單次模型多角色模擬`、`多次獨立模型分析` 或 `外部 AI 分析`
- `analysisSource`：`none`、`manual`、`external`、`backend`、`mock`、`cache`
- `errorMessage`：字串或 `null`
- `externalPrompt`：字串或 `null`

`output`：

| 欄位 | 說明 |
| --- | --- |
| `coreQuestion` | 核心問題 |
| `memberViews` | 可省略。`{ memberId, view, reasons }`，最多 8 筆，id 必須是成員 id |
| `opposition` | 可省略。反方，預期來自 Zero |
| `risksToVerify` | 可省略。風險與待驗證 |
| `prosCons` | 正方與反方觀點 |
| `planA` `planB` `planC` | 建議方案 |
| `costRisk` | 成本及風險 |
| `recommendation` | 最推薦方案 |
| `kpi` | KPI 及驗證方式 |
| `top3` | 剛好 3 個字串 |

外部回覆若要直接被解析，也可以用這個 JSON，再加 `decisionTitle` 與 `decision`。

## 設定

整數欄位與第一階段相同。另可有：

- `backendUrl`：空字串，或 `https://` 開頭，或 `http://127.0.0.1` / `http://localhost`
- `paidApiApproved`：布林值。匯入後仍會被關掉
- `quality`：`auto`、`high`、`low`

通行碼不要寫進這個檔。

## 限制

單檔約 5MB。知識庫 500、會議 300、決策 500、待辦 1000、素材 500。
