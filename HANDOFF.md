# 交接（2026-12-02）

給下一個 session：**只寫現在的狀態和接下來要做的事**。讀的時候比對日期和程式碼，舊的就當假設。
開工前先讀 `PROBLEM_LOG.md`。專案規則在 `CLAUDE.md`，產品計畫在 `docs/PLAN.md`。

## 現在狀態

| 項目 | 狀態 |
|---|---|
| 正式網站 | https://sea-conditions.vercel.app（`main` `665b186`，已確認 HTML 含 `data-dive-exclude`） |
| 正式 API | https://sea-conditions-api.onrender.com，`/health` 回 `commit: 665b186` |
| 排程 | `daily-refresh.yml`；任一地點沒更新到就 exit 1（#8） |
| 主目錄 | `/Users/sdsfg/sea-conditions` 在 `main`，套件已裝。沒有 dev server 在跑；port 3000 是別的專案（Findash） |
| 預覽 | `cd frontend && NEXT_PUBLIC_API_BASE=https://sea-conditions-api.onrender.com pnpm dev -p 3006` |

`docs/PLAN.md` 的階段 0 已完成：`creature-realism`（#10）、`dev-kit`（#8）、`daytime-verdict`（#6）都已合併進 `main`。

### 未合併：PR #9 `p1-features`（worktree `.claude/worktrees/p1-features`）

實測回報、未來 4 天最佳出發日、收藏；修正基隆／高雄潮汐站名；外部 cron runbook。11 個 commit、36 個檔案。
**含兩個 alembic 遷移**（新增 `reports` 表、修潮汐站名），合併後正式 DB 會多一張表並開始收使用者輸入。
從舊的 `main` 開出來，合併前要先併入最新 `main`（#6、#8、#10 都進來了）再跑 CI。

## 接下來（依優先順序）

1. **PR #9 等使用者決定**（見下）。同意後：併入 `main` → `tools/check.sh --build` + pytest → CI 綠 → 合併 →
   確認 Render 遷移有跑（`/health` 的 commit 對上，再打一次 `GET` 回報 API 不是 500）。
2. **清理 worktree**：`.claude/worktrees/agent-ab5f…`（daytime-verdict）、`dev-kit` 已合併，可刪（等使用者同意）。
3. **拆 `frontend/src/components/landing/dive/engine.ts`**（約 2,900 行）：每種生物一個共同介面
   （`kind`、`depthRange`、`bodyLengthM`、`create()`、`update(t, depth)`）加 registry，engine 只管迴圈和光照。
   拆之前用 `/verify-visual --probe "parseFloat(document.querySelector('[data-depth-readout]').textContent)" --targets 5,30,150,600,1000 --gpu --label before` 拍基準，拆完拍 `after` 再 `compare.mjs`。
4. `docs/PLAN.md` P4 的首頁修正（見下面「已知還不夠好」）。

## 要問使用者的

- **PR #9 要不要合併**：會在正式 DB 加新表、對外收使用者輸入（每 IP 每日限次，不需帳號）。
- **排程頻率跟文案不一致**：cron 寫每 3 小時，實際約 5～7 小時一次，首頁寫「每 3 小時更新」。
  PR #9 附了外部 cron runbook；用外部 cron 觸發，還是改文案成「約每 6 小時」？
- **線上 AI 建議是關的**（`USE_LLM: "false"`，沒有 `ANTHROPIC_API_KEY` secret）。要開會花錢。
- 首頁深海段要不要縮短**沒有定案**，不要自己改 `depth.ts` 的捲動節奏。

## 已知還不夠好（首頁 3D，已上線）

- 300～600m 的生物集中在畫面右半邊（避開左邊文字），有點擠。
- 手機版潛水員剛好在 CTA 正下方。
- 淺水海月水母照真實比例約 30px，偏扁。
- **沒量 FPS、沒在真機（尤其手機）跑過**，驗收全是無頭 Chrome 截圖。
- 櫛水母（3×）、燈籠魚（2.5×）、鮟鱇魚（2×）是刻意放大的，程式碼有註解。
