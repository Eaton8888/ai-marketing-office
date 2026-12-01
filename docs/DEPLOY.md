# 部署到 GitHub Pages

網站位址預期為：

<https://eaton8888.github.io/ai-marketing-office/>

Vite 的 `base` 已設成 `/ai-marketing-office/`。資源路徑會帶這個前綴。不要改成 `/`，否則 Pages 上的 JS 與 CSS 會 404。

## 流程

1. 工作流程檔是 `.github/workflows/pages.yml`。
2. 它只在推送到 `main`，或手動 `workflow_dispatch` 時執行。
3. CI 使用 Node 22，執行 `npm ci`、`npm test`、`npm run build`。
4. `dist` 上傳為 Pages artifact，再由 `actions/deploy-pages` 發布。
5. 倉庫的 Pages 來源必須是 **GitHub Actions**（`build_type: workflow`），不是 `main` 分支的根目錄或 `/docs`。

2026-12-01 這次沒有權限幫你打開。建立 Pages 的 API 回 HTTP 403 `Resource not accessible by integration`。工作流程的建置與測試已通過，`actions/deploy-pages` 則回 HTTP 404，因為 Pages 還沒啟用。

若有權限，可用：

```bash
gh api --method POST /repos/Eaton8888/ai-marketing-office/pages -f build_type=workflow
```

若 Pages 已經存在，改用 PUT 更新 `build_type`。沒有管理員權限時，到倉庫 Settings → Pages → Build and deployment → Source，選 GitHub Actions。

## 本地對照

```bash
npm ci
npm test
npm run build
npm run preview
```

打開 <http://127.0.0.1:4173/ai-marketing-office/>。若首頁空白，先確認網址有 `/ai-marketing-office/`。

## 常見問題

- 404 在 JS：`base` 與倉庫名稱不一致。倉庫名是 `ai-marketing-office`。
- Actions 沒跑：這次推送不在 `main`。
- Pages 仍指向舊的分支部署：把 Source 改成 GitHub Actions 後再推一次 `main`。
- 這是公開網站。建置產物不該含有公司內部 JSON。
