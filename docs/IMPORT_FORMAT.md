# JSON 匯入格式

版本為 `1`。完整可匯入範例是 [`sample-import.json`](sample-import.json)。那個檔案只有格式範例，沒有公司內部資料。

在應用程式的「資料」頁匯入。匯入會覆蓋這個瀏覽器裡的全部本地資料，程式會先要求確認。

## 根物件

| 欄位 | 說明 |
| --- | --- |
| `app` | 可省略。若有，必須是 `ai-marketing-office` |
| `phase` | 可省略。若有，必須是 `1` |
| `version` | 必須是 `1` |
| `exportedAt` | 可省略，匯入時不使用 |
| `memberOverrides` | 物件。鍵是成員 id |
| `knowledge` | 陣列 |
| `meetings` | 陣列 |
| `decisions` | 陣列 |
| `todos` | 陣列 |
| `creatives` | 陣列 |
| `settings` | 物件 |

不認識的根欄位會被拒絕。

## 成員覆寫

合法 id：`atlas`、`ace`、`muse`、`nova`、`zero`、`morgan`、`byte`、`hunter`。

每個覆寫只能有：

- `group`：`core` 或 `advisor`
- `status`：`standby`、`thinking`、`offline`
- `roleInstructions`：1 到 4000 字

姓名、職責、關鍵字與座位不在匯入覆寫裡，避免公開檔改掉程式裡的名冊。

## 知識庫

`id`、`title`（1–120）、`category`（1–40）、`content`（最多 20000）、`updatedAt`（ISO 時間）。

## 會議

`mode` 是 `quick`、`brief`、`full`、`saver` 之一。

- `quick`：剛好 1 位出席者
- `brief`：剛好 3 位，且包含 `zero`
- `full`：剛好現有的 8 位
- `saver`：1 到 8 位，且 `modeTag` 必須是 `單次模型多角色分析`

其他模式的 `modeTag` 必須是 `null`。

`routingMethod` 必須是 `rule-based-keywords`。`status` 必須是 `待 AI 分析（第二階段開放）`。這樣才不會把別的狀態誤認為模型已經寫完。

`output` 的文字欄位可以是空字串，也可以是你自己寫的內容：

- `coreQuestion` 核心問題
- `prosCons` 正方與反方觀點
- `planA`、`planB`、`planC`
- `costRisk` 成本及風險
- `recommendation` 最推薦方案
- `kpi` KPI 及驗證方式
- `top3` 剛好 3 個字串，每項最多 200 字

`keywordHits` 是 `{ id, keywords }` 陣列，用來說明規則命中了哪些詞。

## 決策、待辦、素材

- 決策：`title`、`content`、`meetingId`（`null` 或本檔案裡存在的會議 id）、`createdAt`、`updatedAt`
- 待辦：`text`、`done`、`meetingId`、`createdAt`
- 素材：`title`、`platform`、`link`、`notes`、`status`（`draft`、`review`、`live`、`paused`）、`updatedAt`
- `link` 不可使用 `javascript:`

## 設定

全部是整數，外加 `quality`（`auto`、`high`、`low`）：

- `quotaBudget` 0–10000000
- `maxCallsPerMeeting` 0–100
- `dailyCallCap` 0–10000
- `outputLengthCap` 0–200000

這些額度數字在第一階段只被保存。

## 限制

單檔最大約 5MB。知識庫 500 筆、會議 300 筆、決策 500 筆、待辦 1000 筆、素材 500 筆。id 只能是英數、底線與連字號。
