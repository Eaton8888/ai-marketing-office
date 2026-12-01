# AI 行銷策略指揮中心

第一階段的互動式 3D 虛擬行銷辦公室。八位成員、會議紀錄、知識庫與本機資料都在瀏覽器裡運作。**還沒有連接 AI，也不會產生分析內容。**

預期的 GitHub Pages 網址：<https://eaton8888.github.io/ai-marketing-office/>

## 本地執行

需要 Node.js 22。

```bash
npm install
npm test
npm run dev
```

開發網址含有專案路徑：<http://127.0.0.1:5173/ai-marketing-office/>

```bash
npm run build
npm run preview
```

預覽網址：<http://127.0.0.1:4173/ai-marketing-office/>

## 這階段有什麼

- 兩層等距 3D 指揮中心（Three.js）。手機自動降低像素比並關閉後製。
- 5 位核心成員與 3 位支援顧問。點人物或名牌可看職責、改分組、改狀態、改角色說明。
- 會議四種模式，預設是【省額度會議】。出席者由關鍵字規則決定，畫面上會寫明這不是 AI 判斷。
- 送出只建立會議紀錄與空白模板，狀態固定為「待 AI 分析（第二階段開放）」。
- 知識庫、會議紀錄、決策、待辦、廣告素材庫。
- 資料存在此瀏覽器的 localStorage。可匯出 / 匯入 JSON。

## 資料與限制

這個倉庫和 Pages 網站是公開的。預設知識庫只有空白範本，例如「公司背景（請填寫或匯入）」。不要把公司預算、庫存、廣告帳號或金鑰提交進 Git。私人內容請在自己的瀏覽器匯入。

localStorage 綁在「這台裝置的這個瀏覽器」。換裝置、換瀏覽器，或清除網站資料，內容就會消失。請定期按「資料」裡的匯出。

格式說明：[`docs/IMPORT_FORMAT.md`](docs/IMPORT_FORMAT.md)。範例檔：[`docs/sample-import.json`](docs/sample-import.json)。

沒有後端。付費 API 金鑰不在前端。第二階段若要呼叫模型，必須改由你自己的後端持有金鑰。見 `src/ai/ModelProvider.ts`。

## 部署

推送到 `main` 會走 GitHub Actions，建置後發佈到 GitHub Pages。Vite 的 `base` 是 `/ai-marketing-office/`。細節在 [`docs/DEPLOY.md`](docs/DEPLOY.md)。

## 進度

- 操作說明與已知限制：[`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md)
- 階段清單：[`docs/PROGRESS.md`](docs/PROGRESS.md)
- 第二到第四階段：[`docs/TODO.md`](docs/TODO.md)
- 第二階段可直接貼上的指示：[`docs/NEXT_PHASE_PROMPT.md`](docs/NEXT_PHASE_PROMPT.md)
