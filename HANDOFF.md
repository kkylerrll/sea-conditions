# 交接（2026-12-02 晚）

給下一個 session：**只寫現在的狀態和接下來要做的事**。讀的時候比對日期和程式碼，舊的就當假設。
開工前先讀 `PROBLEM_LOG.md`。專案規則在 `CLAUDE.md`，產品計畫在 `docs/PLAN.md`。

## 現在狀態

| 項目 | 狀態 |
|---|---|
| 正式網站 | https://sea-conditions.vercel.app（`main`，含 #9 回報／最佳日／收藏、#10 首頁生物、#11 登入程式碼） |
| 正式 API | https://sea-conditions-api.onrender.com，`/health` 回 `commit` 與 `auth` |
| 登入 | **程式已上線但未啟用**：`/health` 的 `auth: false`，`/api/me/favorites` 回 503，首頁沒有登入按鈕 |
| 排程 | `daily-refresh.yml`，cron 每 3 小時但實測中位數約 9 小時；對外文案「每天自動更新多次」；不接外部 cron |
| 主目錄 | `/Users/sdsfg/sea-conditions` 在 `main`，前後端套件已裝。沒有 worktree、沒有 dev server |
| 預覽 | `cd frontend && NEXT_PUBLIC_API_BASE=https://sea-conditions-api.onrender.com pnpm dev -p 3006` |

## 接下來（依優先順序）

1. **使用者做 `DEPLOY.md`「帳號登入設定」5 步**（Supabase 金鑰、Google OAuth、Vercel／Render 環境變數）。
   做完後驗收：`/health` 的 `auth: true`；正式首頁右上角出現「登入」；實際用 Google 登入一次，
   收藏一個潛點 → 換無痕視窗再登入 → 收藏還在；首頁第一章出現「歡迎回來」與收藏捷徑。
2. 登入 UI 都還沒在瀏覽器看過：對話框（Esc、焦點）、手機 Header 寬度、首頁右上角位置、歡迎回來區塊版面。啟用後請使用者看一輪。
3. **拆 `frontend/src/components/landing/dive/engine.ts`**（約 2,900 行）：每種生物一個共同介面加 registry。
   拆前用 `/verify-visual --probe ... --targets 5,30,150,600,1000 --gpu --label before` 拍基準。
4. `docs/PLAN.md` 的「待辦（2026-11-19 回饋）」：衝浪燈號可信度最優先（`rating.py`）。
5. 首頁 P4 修正（見下面）。

## 要問使用者的

- Email 登入用 PKCE：連結要在寄出的同一個瀏覽器開，手機信箱 App 內建瀏覽器會失敗。
  要不要改成寄 6 位數驗證碼（要改 Supabase 信件範本）？Supabase 內建寄信也有每小時上限，量大要接自己的 SMTP。
- 線上 AI 建議是關的（`USE_LLM: "false"`）。要開會花錢。
- 首頁深海段要不要縮短**沒有定案**，不要自己改 `depth.ts` 的捲動節奏。

## 已知還不夠好

- 收藏同步是聯集：離線時取消的收藏，下次登入合併會被補回來；合併進行中剛好點收藏，那一下可能被覆蓋。
- 回訪者的首頁按鈕在 hydration 後才從「開始使用」換成「歡迎回來」，會閃一下。
- 首頁 3D：300～600m 生物擠右半邊；手機潛水員在 CTA 正下方；淺水海月水母偏扁；**沒量 FPS、沒在真機跑過**。
