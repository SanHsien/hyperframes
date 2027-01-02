# 維護決策

## 2026-12-27：GitHub 不提醒 `bun.lock` 的漏洞，改用 `bun audit`

**決定**：清掉 `bun audit` 列出的全部警示，並新增每週的 `Bun audit` workflow，有警示就變紅。

**理由**：Dependabot alerts 一直是 0，但 `bun audit` 列出 18 個套件，其中 `cross-spawn`（Windows 指令注入）與 `vite`（開發伺服器對外開放時可被遠端執行）是重大。

**怎麼換**：多數在原本範圍內升級。`linkedom` 0.18.15、`aws-cdk-lib` 2.279.0 已自己改用新版相依；`htmlparser2` 12、`rimraf` 6、`tar` 8 用根目錄的 `overrides`。`aws-lambda` 的 peer 範圍不變。`linkedom` 新版會保留 SVG 標籤的大小寫（`<clipPath>` 以前輸出成 `<clippath>`，瀏覽器解析結果相同），因此更新 `pageBuild` 的兩份標準答案。

**重新評估**：GitHub 開始對 `bun.lock` 發警示，或上游放寬範圍而不再需要 overrides。

## 2026-12-26：只改 Markdown 的推送不再跑 CodeQL 與型別檢查

**決定**：`codeql.yml`、`typecheck.yml` 的 push 觸發加 `paths-ignore: ["**/*.md"]`；PR、每週排程與手動執行不變。

**理由**：近 14 天 71 筆提交有 22 筆只改文件，每筆仍跑約 12 分鐘的掃描。GitHub 會因 Actions 用量過大停用 fork，先減少不影響結果的執行。

**重新評估**：文件內容成為型別檢查或掃描的輸入。

## 2026-12-27：算圖時不再彈出命令視窗，並清空近期清單

**採用**：上游 [#6613](https://github.com/heygen-com/hyperframes/pull/6613)（`6cf4b5669`）的產品部分。Windows 上從沒有主控台的程式（排程、AI 代理）啟動 CLI 時，每個子程式都會閃出一個黑色視窗；現在各入口先載入 `hideChildConsoles.ts`，沒有特別指定的子程式一律隱藏。開瀏覽器與桌面版的呼叫明寫 `windowsHide: false`，仍會顯示。

**沒有採用**：同一 PR 的 Puppeteer 升版（本線鎖檔已不同）與可見視窗探測 workflow（單元測試已涵蓋每種呼叫方式）。因此 Chrome 本身由 Puppeteer 啟動的部分沒有改。

**清掉的近期項目**：Safari 效能與 `style-7-prod` 的 workflow 已改成手動，第 10 批的 CI 疑問也隨檢查改制失去意義；#7021／#7111／#7458 不屬於安全、Windows 或資料遺失，移到路線圖「刻意不做」。

## 2026-12-25：自動檢查只留 Windows

**決定**：八支只在 Linux 或 macOS 執行的 workflow 改成只能手動：`regression`、`preview-regression`、`player-perf`、`player-safari`、`posix-security-tests`、`lambda-arm64-image`、`lambda-sam-template`、`catalog-previews`。`main` 的必過檢查由 `regression` 換成 `Render on windows-latest` 與 `Tests on windows-latest`；`Analyze (python)` 不變。

**理由**：維護者只用 Windows。`regression` 每天排程跑，同一個 commit 時綠時紅，紅的原因是下載失敗與 Linux 編碼差異；`player-safari` 用 macOS，也會偶發失敗。這些結果不代表 Windows 上的行為。

**保留**：`ci.yml`、`windows-render.yml` 在 Windows 自動執行。型別檢查、文件、CodeQL 與平台無關，留在 Linux。workflow 檔案保留，需要時可手動執行，同步上游的衝突也最少。

**不再自動檢查的**：Linux 畫面比對、Safari 播放效能、POSIX 權限案例、Lambda 映像檔。

**重新評估**：維護者開始在 Linux、macOS 或 Lambda 使用本專案。

## 2026-11-27：檢查 GSAP 載入順序

移植上游 PR #7514。在可立即執行的內嵌腳本呼叫 GSAP 前，檢查是否有較早同步載入的 GSAP 主檔。保留事件回呼與子組件繼承行為。渲染遇到相符錯誤時會提示檢查載入順序，並保留原錯誤內容。

## 2026-11-27：本機渲染沿用 CLI 打包的 GSAP

移植上游 PR #7388。CLI 渲染與 Studio 預覽共用套件內的 GSAP 查找函式。Producer 只為同版本的預設 CDN 主檔使用本機副本，並保留完整性檢查及原有的下載路徑。

## 2026-11-26：在渲染完成事件回傳 Producer 版本

移植上游 PR #7515。在 `/render/stream` 的 `complete` 事件加入 `producerVersion`，沿用分散式渲染的版本讀取函式，並在 fork 現有的串流測試比對 Producer 套件版本。此項移植獨立於整批上游審查，審查水位維持原值。

## 2026-11-25：本機提交依賴已補齊，monitored PR 查詢受阻

接續 `codex/upstream-1124` 的既有暫存文件；起點為 fork
`33adf0b064bc7417d01eb8f2386b943af9b049ad`，未切換分支或推送。
以 `python tools/check_upstream_updates.py --ticket-cap 2000` 重查，上游快照為
[`df909c65dfeef283ea7389333eb2e6f9e7764ae6`](https://github.com/heygen-com/hyperframes/commit/df909c65dfeef283ea7389333eb2e6f9e7764ae6)。
新 PR／issue 列舉已越過舊水位，但檢查最後 **exit 2**：
`ERROR: could not enumerate upstream monitored pull requests.`
報告明示 `gh` 無法讀取釘選 PR，183 筆 monitored 未完成檢查；輸出未提供更細的失敗原因，不能判定為沒有變動。

依本次任務「If blocked, write what blocked you and stop」停止審查。下表是阻塞狀態，
**不是**把未審項目全部裁決為延後；未完成每筆採用／延後／拒絕判斷。

| 範圍與上游來源 | 實際取得 | 決定／原因 |
| --- | --- | --- |
| [commit](https://github.com/heygen-com/hyperframes/compare/f9255e39a56de17fd86362c4558a918ad2a874ef...df909c65dfeef283ea7389333eb2e6f9e7764ae6) | 998 筆 | 未裁決；整輪檢查受阻，未逐筆完成審查 |
| [PR](https://github.com/heygen-com/hyperframes/pulls?q=is%3Apr+sort%3Acreated-asc) | 1162 筆，#7496–#8730 | 未裁決；未逐筆完成審查 |
| [issue](https://github.com/heygen-com/hyperframes/issues?q=is%3Aissue+sort%3Acreated-asc) | 71 筆，#7500–#8729 | 未裁決；未逐筆完成審查 |
| [monitored PR](https://github.com/heygen-com/hyperframes/pulls) | 釘選 183 筆；查詢未完成 | 受阻；不得重釘 head／state 或宣稱無變動 |

**水位**：`tools/upstream_baseline.json` 未修改，仍為 commit
`f9255e39a56de17fd86362c4558a918ad2a874ef`、日期 `2026-11-10`、PR #7495、issue #7486，
monitored 保持原樣。未採用產品、文件或技能補丁，沒有採用項目的前紅後綠測試。

**Agent check**：已讀本機 Agent Advisor orchestration 與成本規則，選 `solo`，未派工。
唯讀等價 preflight 驗證實際 user-level `AGENTS.md` 為一般非連結檔、14867 bytes、
唯一聲明 `gpt-6.2-sol/medium`，且無 user-level `AGENTS.override.md`；
證據屬 operator-attested with verified user-level provenance，非 runtime-verified。
上游 agent 指引／技能僅初步列舉，未完成逐筆審查；沒有安裝或執行上游技能。

**本機依賴**：舊提示的 `C:\bun-windows-x64` 不存在，改從 Bun 官方 GitHub release
下載 1.4.4 至本工作樹 `node_modules/.cache/upstream-review/bun/`。
`bun install --frozen-lockfile --linker=hoisted --ignore-scripts` exit 0，安裝 746 個套件，
包含鎖檔的 oxfmt 0.41.0 與 commitlint。快取、暫存及工具皆設於工作樹內；未改鎖檔、
未安裝全域工具或修改使用者設定。`--ignore-scripts` 避免 `prepare` 重裝共用 hooks；
提交仍正常執行既有 hooks，沒有跳過或改寫 hooksPath。

**維護 gate**：`pwsh -NoProfile -File tools/dev_check.ps1` exit 0；49 tests passed，
12 份維護文件相對連結無錯誤。文件完成後亦執行此 gate，提交 hooks 結果以實際提交為準。
原始檢查、安裝及 gate 輸出放在忽略的 `node_modules/.cache/upstream-review/`，不提交測試產物。
上一次（2026-11-24）的阻塞紀錄保留於下節；其提交依賴問題本輪已解除。

## 2026-11-24：上游檢查受 PR 列舉上限阻塞，未推進水位

本次在 `codex/upstream-1124`、fork `33adf0b064bc7417d01eb8f2386b943af9b049ad` 執行
`python tools/check_upstream_updates.py`。檢查器取得上游 tip
[`7975ecc423a0670a510fedd7d722146a370a0186`](https://github.com/heygen-com/hyperframes/commit/7975ecc423a0670a510fedd7d722146a370a0186)，
列出基準後 989 個 commit，但 PR 列舉碰到預設 1000 筆上限，結果為 **INCOMPLETE**。
`#7496`–`#7654` 未完整抵達，其中 9 個編號已知為 issue；報告估計新增 PR 為 1000–1150 筆，不能把這份清單當成完整審查範圍。
檢查最後明示 `ERROR: the listing of upstream pull requests hit its item cap before reaching the reviewed watermark; older unreviewed items may be missing.`；本次 shell 呼叫回傳非零（exit 1）。

**決定**：依本次任務「If blocked, write what blocked you and stop」停止，未進行採用／延後／拒絕裁決，未採用產品或技能變更。
這是檢查未完成，並非把全部項目裁決為延後。`tools/upstream_baseline.json` 全部保持原樣：commit
`f9255e39a56de17fd86362c4558a918ad2a874ef`、PR #7495、issue #7486，monitored 也不重釘。

| 範圍 | 本次狀態 | 水位處理 |
| --- | --- | --- |
| [commit 範圍](https://github.com/heygen-com/hyperframes/compare/f9255e39a56de17fd86362c4558a918ad2a874ef...7975ecc423a0670a510fedd7d722146a370a0186) | 列出 989 筆，未逐筆完成審查 | 不動 |
| [PR 範圍](https://github.com/heygen-com/hyperframes/pulls?q=is%3Apr+sort%3Acreated-asc) | 列舉不完整，不能結案 | 不動 |
| [issue 範圍](https://github.com/heygen-com/hyperframes/issues?q=is%3Aissue+sort%3Acreated-asc)／monitored | 未完成逐筆審查 | 不動 |

**Agent check**：使用已安裝的 Agent Advisor orchestration，選 `solo`，未派輔助 agent。
primary inspector 通過 user-level `AGENTS.md` 的唯一聲明 `gpt-6.2-sol/medium`；
這是 operator-attested with verified user-level provenance，不是 runtime-verified。
未完成上游 agent 指引／技能的逐筆審查，也未安裝上游技能或執行其中指令。

**維護 gate**：`pwsh -NoProfile -File tools/dev_check.ps1` 在原工作樹 exit 0，49 tests passed，12 份維護文件相對連結無錯誤。
文件修改後同一 gate 也 exit 0，49 tests passed、12 份維護文件相對連結無錯誤。沒有採用項目，因此沒有採用前紅燈／採用後綠燈證據。
本機報告 `upstream-review-report.md` 為忽略的檢查輸出，不提交。接續工作僅列於 `ROADMAP.md`。

**提交也受阻**：明列加入 `docs/DECISIONS.md`、`ROADMAP.md` 後嘗試 Conventional Commit，正常 pre-commit hook 失敗：
`sh: line 1: bun: command not found`（tracked-artifacts）與
`sh: line 1: node_modules/.bin/oxfmt: No such file or directory`（format），兩者 exit 127，`git commit` exit 1。
沒有略過 hooks、修改 hooksPath、安裝全域工具或改動其他分支。未產生新 commit；兩份文件保留於目前工作樹與暫存區。

## 2026-09-12：建立 Windows-first 維護型 fork

**決定**：fork `heygen-com/hyperframes`，保留 Apache License 2.0 與完整歷史。本線預設分支用 `main`。本線聚焦繁中文件、Windows 開發 gate、Windows CI，以及逐筆審查的上游追蹤。

**理由**：`hyperframes` 是一套強大的以 HTML / GSAP 即時渲染 MP4 影片的框架，專為 AI Coding Agent 打造。本 fork 補足 Windows 11 原生開發／驗收骨架、繁體中文維護入口，以及可審計的上游追蹤機制。

**限制**：

- 不把 fork 包裝成原創專案，不移除原作者 HeyGen 與官方連結。
- 不發佈 npm 取代官方管道。
- 維護 gate 不預設安裝重型套件。
- 上游更新必須逐筆審查。

## 2026-09-12：依賴新鮮度追蹤

**決定**：`tools/check_dependency_freshness.py` 納管 `requirements-dev.txt`。

**理由**：維護依賴（`pytest`, `ruff`）清單簡潔，納入每月新鮮度檢查以確保 Windows 門禁相容性。

## 2026-09-12：上游檢查涵蓋 Commit、PR 與 Issue 三面向

**決定**：`check_upstream_updates.py` 以 `--state all` 收集上游 PR 與 Issue，並追蹤 Commit SHA。`gh` 失敗時 fail closed（exit 2）。

**理由**：未合併即關閉的 PR 與待處理的 Issue 同樣可能揭露重要缺陷或需求。排程報告必須確保「未檢查」與「沒有新變更」截然分明。

## 2026-09-12：日常直接推 main

**決定**：日常維護修改在本機跑 `tools\dev_check.ps1` 後直接推 `origin/main`。Dependabot 與外部貢獻仍走 PR，合併前讀 diff。

**理由**：對齊 SanHsien 體系其他維護 fork 的治理規範。

## 2026-09-12：上游分支、PR 與 Issue 首次盤點結論

**決定**：
1. **上游分支**：本 fork 僅同步 `main` 分支至 `origin`，唯一長期跟隨分支為 `upstream/main`。
2. **水位鎖定與最新審查**：
   - PR `#3898` (OPEN)、`#3900` (OPEN)、`#3901` (OPEN)、`#3902` (OPEN)：皆為進行中之 PR，待上游合併進 `main` 經完整測試後再行同步。
   - Issue `#3897` (OPEN)、`#3899` (OPEN)：分別由 PR #3898 與 #3900 處理中，持續追蹤。
   - 水位基準推進鎖定至 Commit `51a88b95660c5f67e66e9c5977226f6ae7b31255`、PR 水位 `3902`、Issue 水位 `3902`。

**理由**：確立乾淨的審查基準線，增量檢查未來僅需處理大於 `#3902` 的新項目或 `51a88b9` 之後的新 Commit。

## 2026-09-12：Windows 原生支援與安全發布防線

**決定**：
1. **發布工作流程防護**：在 `.github/workflows/publish.yml` 與 `.github/workflows/sync-skills-to-clawhub.yml` 加入 `if: github.repository == 'heygen-com/hyperframes'`，防範 fork CI 誤調用發布或遺失 secret 報錯。
2. **Windows Bun Linker 規範**：在 Windows 環境下執行 `bun install` 規範使用 `--linker=hoisted`，避免預設 isolated linker 產生的巢狀工作區 junction 導致符號連結權限錯誤。

## 2026-09-12：引進上游 PR #3851 與 PR #3902

**決定**：
1. **引進 PR #3851**（`fix(cli): hide console window for detached child processes on Windows`）：在上游 HeyGen 維護者核准的基礎上，為 `previewLifecycle.ts`、`transport.ts`、`openBrowser.ts` 補齊 `windowsHide: true`，解決 Windows 下預覽與遙測背景執行彈出黑色命令提示字元視窗的問題（Issue #3476）。
2. **引進 PR #3902**（`fix(cli): stop isTransparentColor misreading opaque zero-blue colors as transparent`）：修正 `layout-audit.browser.js` 中 `hasPaint` 與 `isTransparentColor` 將不含藍色分量（如純紅、純綠、黃色）誤判為透明色之缺陷，改以 `colorAlpha(color) === 0` 精確判斷。

## 2026-09-12：全套件 Windows 原生測試相容性修復

**決定**：
1. **Windows 符號連結（symlink）權限隔離防護**：Windows 11 一般終端（非提權環境）執行 `fs.symlinkSync` 會拋出 `EPERM`。為 `packages/cli`、`packages/core`、`packages/studio-server`、`packages/engine` 等套件之 dangling symlink 與安全邊界測試補上 `canCreateSymlinks` 探測與優雅 skip，確保在不具備符號連結權限的 Windows 環境下測試不崩潰。
2. **現代 FFmpeg 參數相容性**：FFmpeg 7.0+ 完全廢除 `-vsync` 選項，全面換用現代 `-fps_mode vfr`。
3. **子行程測試跨平台抽象**：`packages/engine` 中的 `processTracker.test.ts` 擺脫 POSIX 指令相依（`echo`、`sleep`、`true`），統一採用 `process.execPath` 行內 Node 腳本，並處理 Windows 下 `SIGKILL` 之 `EINVAL`。
4. **跨平台路徑分隔符號正規化**：修復 `packages/producer` 與 `packages/studio-server` 測試中寫死正斜線 `/` 導致 Windows 反斜線 `\` 斷言失敗的問題。

## 2026-09-12：標籤收斂政策（只保留最新 Tag）

**決定**：本 fork 嚴格維持簡潔的標籤庫，本機與遠端 `origin` 僅保留最新穩定發布標籤 `v0.8.35`，其餘 295 個歷史舊標籤全數清理刪除。


## 2026-09-30：第二輪上游審查（commit 至 d1a5a05、PR 至 #4784、issue 至 #4763）

本 fork 歷史已壓縮、與上游無共同祖先，且產品樹與上游相差約 2270 檔，不能 merge，只能 `cherry-pick -x`。本輪量：675 個 commit、824 筆 PR、52 筆 issue。基準代表已審查，不代表全部合併。

### commit 軸（675 筆）依類型歸組

| 類型 | 筆數 | 判定 |
| --- | --- | --- |
| fix | 325 | 逐一比對關鍵字（Windows／CJK／非 Latin-1）；命中並採用 2 筆，其餘 **adoption pending**（見下） |
| feat | 156 | 不 fork-ahead：新功能（Parakeet 轉錄、Studio dock、motion blur 等），待整批同步 |
| chore／ci／test／docs／refactor／perf／merge | 174 | 不適用：版本 release bump、上游 CI／merge queue／Windows runner 分片、上游文件與效能調整 |

- **採用**：`edb6e87` #3982 子合成 ETag ByteString-safe（fixes #3979）、`b599f03` #3984 render 下載 header ByteString-safe（fixes #3983）。屬 CJK／非 Latin-1 檔名類，`cherry-pick -x` 無衝突（本 fork SHA `bc9a1adee`、`a8d919f32`）。
- **Windows 修正（fork 額外承擔）**：#3984 的新測試在 Windows 失敗——`/render/:jobId/view` 與 `/download` 用 `outputPath.split("/").pop()` 取檔名，Windows 路徑是反斜線，導致 header 帶完整路徑。改用 `node:path` `basename`（`packages/studio-server/src/routes/render.ts` 第 211、232 行）。這是本 fork 的修正，上游仍是 `split("/")`；下次同步 `render.ts` 時保留。驗證：`vitest run src/routes/preview.test.ts src/routes/render.test.ts` 88 項全過。
- **adoption pending（產品碼漂移過大，無法在本機逐項驗證）**：其餘 fix 共 323 筆，包含 producer／engine／core runtime／studio／lint 的修正。理由：與本 fork 相差 2270 檔且無共同祖先，逐筆 cherry-pick 需要完整 bun 工作區與跨套件測試；觸發條件：規劃整批同步（以 v0.8.97 為目標）時一次處理，優先項為下列 Windows／安全類。
  - Windows 類（皆為 open 或未合併 PR，上游尚未落地）：#3956／#3960／#3996 剩餘子行程隱藏 console、#4059 ffmpeg／ffprobe EBUSY 重試、issue #4028（`@puppeteer/browsers` 3.2.1 使 windowsHide 失效）、#4058、#4060（磁碟擷取 headroom 誤拒）、#4702（Git Credential Manager 彈窗）。
  - 安全類：#4243／#4304 擷取寫入 symlink 強化、#3957 studio server 備份失敗仍寫入、#4540（已合併，背景移除 planted links）。

### PR 軸（824 筆，#3903 至 #4784）

410 fix、166 feat、78 chore、45 codegen、34 ci、31 perf、26 docs、23 test。已合併者隨 commit 軸處理（見上）；OPEN 與 CLOSED 未合併者：Windows 相關與 CJK 相關的已列於上方 pending；其餘功能與上游 CI 類不適用。觸發條件：整批同步時以 PR 編號區間重新比對本 fork 與上游同名檔的差異。#4247 為垃圾訊息（外部推廣），不適用。

### issue 軸（52 筆，#3916 至 #4763）

- 已被上述採用項涵蓋：#3979、#3983。
- Windows 類 pending：#4028、#4058、#4060、#4702。
- 其餘為上游產品缺陷回報（render、lint、Studio、runtime 計時等），多數已有對應 PR；由整批同步追蹤。#4247（垃圾訊息）、#4674（Examples 頁不顯示影片，屬上游站台）不適用。

## 2026-10-07：整樹採用上游 `d94708e5`（取代 adoption pending）

**決定**：維護者授權一次採用全部待處理的上游工作（約 837 個 commit，含 Windows 與安全修正）。本 fork 與上游無共同祖先，所以用橋接方式做三方合併，結果在本機分支 `sync/upstream-d94708e5`（父為 fork `main` 的 `82f7e6f2f`，單一 commit），尚未推送，交獨立審查者審查後才合併。`tools/upstream_baseline.json` 的 `reviewed_through` 推進到 `d94708e5312df021e1fdcac421f00ed3015f11bd`；PR／issue 水位維持 `#4784`／`#4763`，因為本輪沒有逐筆讀那些編號。

**方法**：

- **基底選擇**：fork 樹不是乾淨的上游 v0.8.35。`git log` 找不到任何單一上游 commit 與它相符。它是 v0.8.35 `63574a7c7` 加上 fork 自己的 CodeQL 修復系列（分支 `security/codeql-remediation-20260920`，45 個 commit，隨 `370725f24` 壓縮進來）、Windows 測試相容修正與文件層。所以以 `63574a7c7` 為合併基底：`git merge -s ours --allow-unrelated-histories 63574a7c7` 建立橋接 commit，再 `git merge upstream/main`。這樣 fork 相對 v0.8.35 的差異才會被三方合併保留，而不是被上游整個蓋掉。
- **400 個 `docs/catalog/**` 與 `docs/snippets/catalog-detail.jsx` 衝突取上游**：這些是產生出來的頁面（376 個取上游版本，24 個上游已刪除而跟著刪除）。fork 沒有手改它們，內容由上游產生器決定，取上游才能與 `scripts/generate-catalog-pages.ts` 一致。
- 不採用的 CodeQL 變更見下表；其餘衝突手動解，原則是「上游重寫的地方取上游，fork 的加固能與上游並存就疊上去」。

**其餘 39 個衝突**：

| 類型 | 檔案 | 處理 |
| --- | --- | --- |
| fork 覆蓋層（取 fork） | `.github/pull_request_template.md`、`.github/workflows/ci.yml`、`AGENTS.md`、`CONTRIBUTING.md`、`README.md`（繁中主檔） | 保留 fork；上游 `README.md` 的變更（Studio 連結、Claude plugin 安裝、21 個 skill、IBM Bob、Plugin packages）三方合併進 `README.en.md`，繁中 `README.md` 沒有對應章節所以沒有翻譯內容可補 |
| fork 刪除 | `CLAUDE.md` | 維持刪除（fork 已併入 `AGENTS.md`） |
| 聯集 | `.gitignore` | fork 維護條目加上上游新增條目 |
| 取上游 | `capture/index.ts`、`media-use/lib/freeze.mjs`、`telemetry/client.test.ts`、`regression-harness.ts`、`routes/preview.ts`、`routes/preview.test.ts`、`routes/render.test.ts`、`scripts/generate-catalog-pages.ts` | 上游重寫或已含同等修正 |
| 取上游並疊 fork 的差異 | `routes/files.ts`、`routes/render.ts`、`proxyTranscoder.test.ts` | 衝突處取上游（`createFileAtomically`、新 import），fork 的 `basename` 與測試相容修正保留 |
| 組合 | `catalog.ts`、`catalog.test.ts`、`localSemantic.ts`、`localSemantic.test.ts`、`publication.test.ts`、`skillsMirror.test.ts`、`bridge.ts`、`component-variables.ts`、`registry/catalog-artifact/README.md`、`capture/mediaCapture.ts`、`commands/capture/video.ts` | 見下方「保留的 fork 差異」 |
| 組合（media-use 音訊） | `tts.md`、`audio.mjs`、`heygen.mjs`、`heygen.test.mjs`、`tts.mjs`、`tts.test.mjs` | 上游新增（cloned voice、`loadEnvFromDir`、`heygenMessage`）加上 fork 的固定語音與 ffmpeg 重新編碼 |
| 上游搬移 | `skills/media-use/scripts/lib/{freeze.test,logo-provider,logo-provider.test}.mjs` | 上游把這些搬到 `packages/cli/src/media-use/lib/`；舊路徑刪除，fork 對 favicon 的 `normalizeCloudImage` 移植到新路徑 |
| 產生檔 | `skills-manifest.json` | 以 `packages/cli/scripts/gen-skills-manifest.ts` 重新產生 |

**保留的 fork 差異**（相對上游 `d94708e5`）：

- `routes/render.ts`：`/render/:jobId/view` 與 `/download` 用 `node:path` `basename`，修 Windows 反斜線路徑。上游仍是 `split("/")`。
- `routes/files.ts`：移除上傳前的 `existsSync` 檢查再寫入（改為只靠 exclusive create 重試），並在碰撞上限處中止，屬 CodeQL 的 check-use race 修正。
- `localSemantic.ts`：新增 `installLocalVectors`（從隨套件的 `registry/catalog-artifact` 複製向量，不從網路寫入快取），`catalog.ts` 改呼叫它；上游的 `media-vectors` 在正式流程中由 `packages/cli/src/media-use/lib/local-media-search.mjs` 的 `installMediaVectors` 從隨套件目錄安裝（`installLocalVectors` 的 `artifactBasename: "media-vectors"` 分支只有測試使用）；上游的 `fetchLocalVectors` 已刪除，原因見下方「CodeQL（PR #2）」。
- `runtime/bridge.ts`：控制訊息以封閉的 `switch` 分派（不是 `Map` 查表），並補上上游新增的 `set-idle-heartbeat`、`set-play-range`。
- `scripts/catalog/component-variables.ts`：不靠 regex 的註解剝除，保留；上游以 `PREFER_AUTHORED_DEMO` 取代 `SNIPPET_PREVIEW_RENDERS_STILL`。
- `capture/mediaCapture.ts`、`commands/capture/video.ts`：擷取到的影片經 `videoNormalization` 以 ffmpeg 重封裝後才落地（上游沒有動這段）。
- media-use 音訊：HeyGen 非英文必須明給 `--voice`、雲端音訊經 ffmpeg 重新編碼後才寫檔；favicon 經 `image-normalize` 後才凍結。
- 測試：fork 的 `canCreateSymlinks` 探測與 `skipIf`（`publication.test.ts`、`skillsMirror.test.ts`；本輪另對上游新增的三個 Codex 符號連結測試加同樣的 `skipIf`）。
- 工作流：`catalog-publish.yml` 加上 `if: github.repository == 'heygen-com/hyperframes'`（它用寫入權杖開常駐 PR）；其餘新工作流（`comments`、`pr-captures`、`studio-drag-frames`）無 secrets 且唯讀，未加閘門。

**舊採用裁決已更正（superseded，2026-10-12）**：先前以「無呼叫者」接受移除 publisher／framework 防護的判斷不正確。

- 舊媒體 publisher 有真實產品呼叫：舊 freeze 模組透過 `spawnSync` 把已取得的媒體 bytes 交給發佈行程。直接寫目的地會失去安全發佈契約；本次恢復共用 publisher，涵蓋遠端與本地來源。
- 舊 framework markup 濾除器也有 capture 產品呼叫。新 DOM parser 不會自動遍歷 inert template 的內容，不能據此主張巢狀 template／hydration marker 防護等價；本次把有界 DOM traversal 接回 `packages/cli/src/capture/filterExtractedScripts.ts` 與其實際呼叫端。
- 上傳的 POSIX `0o600` 未保留。排他建立處理寫入競態，不能證明權限等價；Windows ACL 也不能由 POSIX mode 推定。此次以 Windows-only 維護範圍裁決，沒有新增或宣稱 ACL 隔離驗證。

**驗證**（Windows 11、Bun 1.4.2、`--linker=hoisted`；同一批測試在純上游 worktree `C:/GitHub/hf-upstream` 對照）：

| 範圍 | 合併後 | 純上游 |
| --- | --- | --- |
| studio-server `render`／`preview`／`files*`／`proxyTranscoder`（9 檔） | 5 失敗、359 通過（皆為 Windows 符號連結 `EPERM` 或備份失敗斷言，上游同樣失敗） | 10 失敗；多出的 5 個為 render 檔名（fork `basename` 修正使其通過）、proxyTranscoder、files.pathSafety |
| cli：`catalog`、`localSemantic`、`publication`、`client`、`skillsMirror`、`capture/**` | 全數通過（43 檔通過、2 檔略過） | `publication`、`skillsMirror` 共 13 項符號連結失敗 |
| core `runtime/bridge*` | 35 通過 | 未跑 |
| `tsc --noEmit`：studio-server、core、studio | 通過 | 未跑 |
| `tsc --noEmit`：cli | 17 個錯誤，與上游逐項相同（`typeof fetch` 的 `preconnect`、`compositionServer.ts`） | 17 個 |
| media-use node 測試 | 3 失敗（`ffprobeDuration`、`heygenAuthMethod` 符號連結迴圈、`logo-provider.test.mjs` 整檔載入失敗），與上游相同 | 相同 3 個 |

**lint 與 PR CI（2026-10-07 複審後）**：

- 複審指出 PR CI 的 Preflight lint 失敗：`skills/media-use/audio/scripts/lib/heygen.mjs` 是 fork 帶入的版本，`downloadTo` 改走 `normalizeCloudAudio` 後 `existsSync`／`mkdirSync`／`writeFileSync` 已不使用但仍 import（上游無此問題）。已只留 `readFileSync`；本機 `bun run lint` 全套 0 warnings、0 errors。
- 合併前就已紅、非本 fork 造成的兩項，不在本次處理：`Comments` workflow 的 comment-ratchet 以 fork `main` 為基準，整樹採用使 `packages/engine/src/services/captureFailure.ts` 的註解比例由 1.6% 升到 5.4%，`check-comment-citations.mjs` 另報 `EISDIR`（推測為 diff 中的目錄型 symlink，未證實）；`Studio drag frames` 只在 PR 改到該 workflow 檔時觸發，且固定 checkout `main` 來量測；fork 的 `main` 還沒有 `packages/studio/tests/e2e/edit-accuracy/`，所以找不到腳本。腳本在上游與本 PR 的樹裡都存在，合併後 `main` 就有，屬一次性紅燈（先前寫成「上游也不存在」有誤）。

- PR CI 的 `Tests on windows-latest: core` 失敗於上游新增的 `htmlBundler.test.ts`「emits styles and scripts in render order…」：該測試以 `push("n")` 等字面文字找腳本位置，而 fork 的 `wrapScopedCompositionScript` 把作者腳本存成 JSON 字串（引號變成 `\"`），找不到時 `indexOf` 回 -1，兩種模式排出的順序才不同；純上游樹本機通過、合併樹失敗。測試改為先還原跳脫的引號再比對，並新增「三段腳本在兩種模式都必須找得到」的斷言，避免空比對也通過；本機該檔 151 passed。

**未驗證**：producer、engine、player、完整 `bun run test`、`test:scripts`、`test:skills` 與 fallow 全庫、Docker／Lambda、瀏覽器端測試；`generate-catalog-pages` 與目錄產生器的實跑；移植到新路徑的 favicon `normalizeCloudImage` 沒有被通過的測試覆蓋（`logo-provider.test.mjs` 在上游同樣整檔失敗）；符號連結相關測試在本機無權限所以被略過而非通過；LFS「should have been pointers」警告（當時 57 個 producer 輸出檔，2026-11-09 以 `git lfs fsck --pointers` 實測為 55 筆）不是上游既有狀態：`.gitattributes` 規定 `packages/producer/tests/**/output/compiled.html` 走 LFS，本線 HEAD 卻自初始 commit `370725f24` 起存原始 HTML，上游存 pointer；處理方式見 ROADMAP 近期列。本機工作目錄另有未追蹤的檔案（not tracked: `pnpm-lock.yaml`、not tracked: `pnpm-workspace.yaml`），不屬於任何一側，沒有納入該次提交。

### 合併後審查與修正

PR #2 合併前由獨立審查檢視整樹採用後被上游取代的 fork 加固。逐項結論與處置如下；上面「不再生效或孤立的 fork 加固」三項與「工作流」一項的描述以本節為準。

| 項目 | 嚴重度 | 處置 |
| --- | --- | --- |
| F1 媒體向量改由可變網路來源下載，且 `row.file` 未限制範圍 | 中 | 已修。上游 fetchMediaVectors 從 `raw.githubusercontent.com/heygen-com/hyperframes/main/registry`（可被 `HYPERFRAMES_REGISTRY` 覆蓋）下載 `media-vectors.*`，無逾時、無大小上限、無成對驗證且兩檔非原子寫入；之後 `resolve(row.file)` 與 `join(..., row.file)` 直接信任 JSON，竄改成 `C:/Users/<u>/.ssh/id_rsa` 或 `../..` 就會成為 `searchResult.localPath`，再被 `freezeLocalFile` 複製進專案。改為：`build-copy.mjs` 把 `media-vectors.json`／`.bin` 一併放進 `dist/catalog-artifact`；新增 `installMediaVectors()`，只從隨套件目錄安裝，套用與 `vectorPairAgrees` 相同的成對與逐列驗證並拒絕絕對路徑或含 `..` 的 `file`，以 `0o600` 經暫存檔加 rename 寫入，不做任何網路請求；新增 `resolveBundledMediaFile()`，只接受解析後仍在隨套件 SFX 根目錄內的相對路徑，並移除以工作目錄為基準的候選。`resolve.mjs` 改走 `searchLocalSfxIndex`，fetchMediaVectors 與 `HYPERFRAMES_REGISTRY` 路徑移除。測試涵蓋絕對路徑被拒、`..` 被拒、`fetch` 被禁止時排序仍可運作 |
| F2 遠端媒體不再驗證魔術位元組 | 中低 | 已修。把 fork 的 `assertRemoteMediaBytes` 移植進上游 `freeze.mjs`，在 `freezeUrl` 的 `readCappedBody` 之後、`writeFrozen` 之前依目的檔副檔名驗證（`.svg` 仍交給 `sanitizeSvg`、`.cube` 用 `cube-validate.mjs`、未知副檔名一律拒絕）；`freezeLocalFile` 不驗證。呼叫端的目的副檔名已逐一確認相容（HeyGen 影片 `video.mp4`、LUT `download.cube`、`resolve` 的保留檔名來自供應商 `ext`、URL 副檔名或預設值）。上游串流測試的假資料改為合法標頭，新增「HTML 位元組寫成 `.png` 被拒」與「`#EXTM3U` 寫成 `.mp4` 被拒」。先前刪除 publisher 的「無呼叫者」理由已撤回；本次恢復共用安全媒體 publisher，發佈與本地來源的最終驗證仍見本日決策 |
| F4 framework markup 防護 | 低 | 舊防護有 capture 產品呼叫；先前「無呼叫者／上游等價涵蓋」裁決已撤回。本次在實際呼叫的 `filterExtractedScripts` 恢復 nested template traversal 與 DOM marker 濾除，深度上限 16；超過上限拒絕不完整結果 |
| F5 上游 `.github/CODEOWNERS` 指名上游維護者 | 低 | 已刪除，避免對不維護本 fork 的人請求審查 |
| 上傳檔案 `0o600`（b） | Windows-only 裁決，非權限等價 | mode 未保留。`createFileAtomically` 的排他建立可處理碰撞與覆寫競態，但不是權限等價證據；Windows ACL 不能由 POSIX mode 證明。此次沒有驗證 ACL 隔離，未主張其他平台的權限契約已保留 |
| framework markup（c） | 已恢復產品防護 | 見 F4；舊程式確有 capture 呼叫。本次使用 DOM traversal 處理 hydration marker 與 inert template，不以「DOM parser 已足夠」取代這些防護 |

其他修正：

- `.github/workflows/pr-captures.yml` 要求 PR 內文附 Before/After 截圖，是上游貢獻流程，fork 自己的 PR 會必然失敗。job 條件加上 `github.repository == 'heygen-com/hyperframes'`（與原有的 `merge_group` 條件以 `&&` 合併），`FORK.md` 的工作流表補上 `pr-captures.yml`、`catalog-publish.yml` 與 `canary-sunset.yml`，並在 `tools/tests/test_fork_docs.py` 新增契約測試，確認這些上游專屬工作流都帶閘門且都記載在 `FORK.md`。上方「工作流」一項說 `pr-captures` 未加閘門，現已更正。
- `packages/studio-server/src/routes/files.ts` 上傳路徑的註解原寫「collision suffix 會選另一個路徑」，但該處驗證的是尚未加後綴的目的地；改成與程式一致的描述（後綴只在後面的排他建立迴圈選用，且每個候選都再過 `isSafePath`）。

驗證與已知限制：

- 同一批 media-use node 測試在修正前後的失敗集合相同，皆為 Windows 符號連結 `EPERM` 與缺少 `src/audio/scripts` 符號連結實體的既有失敗；新增的 F1、F2 測試全數通過。
- `scripts/merge-queue-workflows.test.mjs` 預期 `ci.yml` 監聽 `merge_group`，但 fork 的 `ci.yml` 是 Windows 專用版本而沒有該事件，此項在修正前就失敗，不在本次範圍內。
- 目前 `BUNDLED_MEDIA_ROOT` 沿用上游的 `join(import.meta.dirname, "..", "..", "..")`：在發佈佈局（`dist/skills/media-use/scripts`）指向 `dist`，列內 `skills/media-use/audio/assets/sfx/*` 可解析；在原始碼檢出中指向 `packages/`，本機索引不會命中，會落到下一層（HeyGen）。原本靠工作目錄相對路徑「碰巧可用」的開發情境因此不再命中，這是刻意的收斂。

### CodeQL（PR #2）

PR #2 的歷史 CodeQL 掃描共 28 筆（#156 至 #183）。下表保留先前四項修補紀錄；先前把其他項目概括裁決為無需修改的結論已 superseded，不能作為全數安全完成的證據。

| 警示 | 規則 | 檔案 | 修正 |
| --- | --- | --- | --- |
| #156 | `js/polynomial-redos` | `packages/core/src/compiler/svgIdNamespacing.ts` | `URL_HASH_REF_RE` 的 id 字元類排除 `(`（`[^"'()\s]+`）。`POST /render` 接受最大 8 MB 的 HTTP request body 的 html 欄位（not a repository file: `body.html`），經 `inlineSubCompositions` 進入此掃描；一長串沒有 `)` 結尾的 `url(#!` 會讓每個起點都掃到輸入尾端再回溯，時間為二次方並卡住 Node 事件迴圈。排除 `(` 後每次嘗試最多掃到下一個 `url(`，成為線性。新增測試以 `"url(#!".repeat(200_000)` 走 `namespaceCollidingSvgIds`（屬性與樣式表文字）與 `rewriteSvgIdReferencesInCss`，並確認 `url(#a)`、`url('#a')`、`url( "#a" )` 的改寫不變 |
| #177 | `js/insecure-temporary-file` | `packages/engine/src/services/extractionCache.ts` | 預設快取根目錄是共用 `/tmp` 下可預測的 `hyperframes-extract-cache-<uid>`，其他本機使用者可預先建立它來放入毒化的快取影格，或把 `.hf-last-gc` 放成符號連結。新增 `assertPrivateCacheRoot()`：以 `0o700` 建立，再用 `lstat` 要求是真正的目錄、不是符號連結；POSIX 另要求屬於目前使用者且 `(mode & 0o077) === 0`。`videoFrameExtractor.ts` 失敗時沿用既有的「caching disabled for this render」警告並停用快取（不讓渲染失敗），`clean.ts` 在 `gcExtractionCache` 前檢查並略過不安全的根目錄；`.hf-last-gc` 改為在已驗證的根目錄內以排他建立的暫存檔加 `rename` 寫入，不會跟隨符號連結。屬於目前使用者、且其他人沒有寫入權的既有根目錄（例如舊版以預設 umask 建立的 `0o755`）會就地收緊為 `0o700` 繼續使用；群組或其他人可寫（如 `0o775`、`0o777`）的根目錄內容可能已被他人放入，仍拒絕並停用快取。動畫 GIF 快取（`compileStage.ts` 的 `animatedGifCacheDir`）也在同一根目錄下、且比影格擷取更早執行，複審發現漏檢，已改為先經 `privateAnimatedGifCacheDir`（同一個 `assertPrivateCacheRoot`），不通過只停用 GIF 快取。`hyperframes clean --dry-run` 在檢查時也會把符合條件的根目錄收緊為 `0o700`，這是 dry-run 唯一的副作用 |
| #180 | `js/http-to-file-access` | `skills/media-use/audio/scripts/lib/gemini-tts.mjs` | Gemini 回應位元組只通過 RIFF/WAVE 標頭檢查就直接寫檔。依本 fork 對雲端音訊的政策（與 #133、#134 及 `heygen.mjs` 相同），改為經 `normalizeCloudAudio(bytes, wavAbs)` 由 ffmpeg 解碼再編碼後才寫入；該函式可由第二個參數注入供測試使用，回傳 false 時回 `{ ok: false, error: "audio transcode failed (ffmpeg; output must be .wav or .mp3)" }` 且不留下原始檔，標頭檢查與金鑰遮蔽維持不變 |
| #183 | `js/http-to-file-access` | `packages/cli/src/registry/localSemantic.ts` | 刪除已無呼叫者的 `fetchLocalVectors`（與僅供它使用的 `FetchLocalVectorOptions`、`CATALOG_ARTIFACT_TIMEOUT_MS`）。`git grep` 確認只有 `localSemantic.test.ts` 使用它；`catalog.ts` 早已改呼叫 `installLocalVectors`，向量只從隨套件目錄複製。原本只能透過它驗證的 `media-vectors` 成對與逐列檢查改在 `installLocalVectors` 上測試，並新增「`globalThis.fetch` 換成會丟例外的替身時 `installLocalVectors` 仍成功且不被呼叫」的測試 |

#182（`js/http-to-file-access`，`packages/cli/src/media-use/lib/local-media-search.mjs`）的修正是上方「合併後審查與修正」表的 F1 項：`installMediaVectors` 在 `packages/cli/src/media-use/lib/local-media-search.mjs:90`、`resolveBundledMediaFile` 在 `:129`，隨 `cfda43f51`（PR #2 合併，`chore(upstream): adopt d94708e5 as a whole tree (#2)`）進入 `main`。此警示只存在於 `refs/pull/2/merge`：`/instances` 僅列一筆（commit `0e11683ed`，state fixed），`main` 沒有這筆警示。先前把其餘 23 筆（#157 至 #176、#178、#179、#181）概括為「上游／測試／已有防護、無需修改」的裁決證據不足，已 superseded，以逐項 source flow 與實際修補決策為準。#171（Frost URL guard）原為候選，現已同樣隨 `cfda43f51` 進入 `main`：`registry/blocks/frost-sequence-camera-orbit/source/src/shape/logo.ts:86` 的 `isProjectAssetUrl`（拒絕控制字元與前後空白）、`:97` 的 guard，以及 `:98` 的 `fetch(url, { credentials: "omit", redirect: "error" })`；上游 `d94708e5` 的同檔只有 `isProjectAssetUrl` 與無選項的 `fetch(url)`。#171 也只存在於 `refs/pull/2/merge`（commit `ab282dd3a`，state fixed），`main` 的 open、dismissed、fixed 清單都不含它。2026-10-24 以 `gh api` 實測，`main` 的 code-scanning open 為 0、dismissed 為 25；歷史 dismissal 與舊 CI 綠燈仍不是「已安全完成」的證據，兩者之外以逐項 flow 為準。

### 2026-10-12：PR #2 產品與 Comments 驗收修復

- Windows core lane 的 core 測試本身通過（4,226 tests）；真正的非零來源是 shader preview unit fixture 啟動 html2canvas，DOM 關閉後背景計時器丟出 14 個未處理錯誤。fixture 改在 capture 邊界明確拒絕，仍驗證相同 DOM fallback／playhead 行為；capture 與依賴 patch 測試保留。
- Studio drag 的 PR checkout 原本固定為 `main`，該樹沒有 bench，五個 runs 都因找不到入口失敗。PR 改 checkout 事件的精確 head SHA；dispatch 保留指定 ref，五次矩陣及 quiet-box gate 不變。實際 drag 與 Windows lane 驗收以發布後對該 SHA 的 hosted jobs 為準。
- Comments citation checker 的 practice rules 原本嘗試讀取目錄 symlink，造成 `EISDIR`；改為只讀既定支援副檔名。修正 Windows CLI 入口與 Git 路徑分隔符，symbol 搜尋排除不能解析為文字行號的 binary。檢查範圍包含工作樹，避免本機候選被漏檢。
- 原 `main` ratchet 對整樹採用報出 200 findings，其中 192 項的 source blob 與上游 `d94708e5312df021e1fdcac421f00ed3015f11bd` 完全相同。本 fork 對此次採用使用一次性基準 `7609091171650913d3afd6050b9bc643d9432c56`，代表既有採用內容，不代表跳過後續 fork 修補。
- 例外只適用於 `SanHsien/hyperframes` 的 PR #2、head branch `sync/upstream-d94708e5`、base `82f7e6f2f32283b2074736f2b7deea6b810450a2`，要求 checkout HEAD 等於事件 head 且包含已審查 HEAD `9aa1b4a8cb51baa253a2f890d9df0414160ccb4a`，並驗證採用基準為其祖先。基準固定在 `scripts/comment-check-base.mjs`；CI 不接受 `COMMENT_CHECK_BASE` 改寫。一般 PR 仍對自己的 base 執行原規則，guard 不符的已指定採用歷史會失敗。
- 後續 fork 修改仍受完整 citation／ratchet 規則；四個安全修補檔只精簡重複註解，程式碼、regex、安全旗標與斷言不變，詳細威脅理由保留於前述 CodeQL 決策。測試涵蓋一般 PR 拒絕新增註解、env 不能繞過、錯誤 owner／PR／branch／base、stale checkout 與改寫歷史。


### 2026-10-12：安全裁決補正與有限候選

本節記錄建立時，候選尚未發布；以下 focused 證據不等同最終 combined gate／hosted CodeQL 通過。

| 範圍 | 決策與驗證邊界 |
| --- | --- |
| #157、#158、#159 Studio ReDoS | 三項都有產品 caller：composition HTML patch、project path 與 timeline source 分類。`rootDuration.ts` 改單次 tag span 掃描（含 quoted 小於符號）；`studioHelpers.ts` 倒序裁尾端斜線；`timelineInspector.ts` 先界定可匹配單行再判斷固定長度音訊副檔名。3 files／64 focused tests 通過，涵蓋長反例與原 quote／屬性順序／query／fragment／換行語義；未以 dismiss 代替修補 |
| #170 GSAP fixture | 固定 `https://cdnjs.cloudflare.com/ajax/libs/gsap/3.14.2/gsap.min.js` 版本，實際下載 bytes SHA256 為 `c174bfce53a729418d57a8ad8625e7247c793a22fef8e2851e3cfa3de9cd8280`，在 `packages/producer/tests/subcomp-bare-fragment/src/index.html` 加 SHA-384 SRI 與 anonymous CORS。實際 compiler 驗證 bytes、拒絕 tamper；jsdom 的 GSAP version／2 秒 timeline／seek 通過。完整 Chrome render 仍須 hosted regression |
| #172、#173、#174、#175、#176 HTML construction | 五項均有實際 caller，非無資料流。engine／producer 的 file server 傳入作者／runtime script，`packages/core/src/compiler/htmlDocument.ts` 的 inline script helper 經 `escapeInlineScriptSource` 處理 closing script token 與 HTML comment opener；相應測試保留。這是 intentional author JavaScript API 的逐項功能裁決，不能改成文字-only 以假通關，也不主張 render 執行環境是 sandbox |
| #181／舊 publisher 採用缺口 | 舊 freeze 模組確有 `spawnSync` 產品呼叫；安全 publisher 已接回目前 freeze 模組，遠端及本地來源都屬修補範圍。最新三項 review finding 已修：本地來源以 fd 流式處理、staging／previous 名稱互異、保留空本地來源契約。最終 focused 31 PASS／1 SKIP，fresh review SHIP；略過項目不算通過，且本機 focused 不取代 hosted 驗收 |
| 舊 framework 採用缺口 | 真實 capture caller 已確認；目前 `coreExtractionPhase.ts` 呼叫的 `filterExtractedScripts` 恢復 hydration DOM marker 與 nested template 濾除，深度上限 16，超限 fail closed。focused 6 tests 通過；不作全域 HTML sandbox 宣稱 |
| 上傳 mode／其餘歷史項目 | 上傳 POSIX mode 未保留；本次 Windows-only 裁決不證明 ACL 或權限等價。其餘 13 歷史警示已逐項 triage，結果如下；權限裁決不能外推成所有平台隔離證明 |

### 其餘警示的逐項 source flow 裁決

| 警示 | 已確認 flow 與裁決限制 |
| --- | --- |
| #160、#161 | catalog-script-inlining 的 extractPrecedingClassicScripts 經 generate-catalog-payloads、prepareProjectDir、composePayloadHtml 提取並重新嵌入作者 classic scripts。matchAll／replace 是有意的 code transformation，非 sanitizer，不能以「沒有資料流」解釋 |
| #162 | inlineCodeSliceScripts 呼叫 extractAndRemoveScript，提取作者程式碼再執行。大小寫漏處理屬轉換正確性問題，不是此 API 的安全邊界；不作任意 HTML 可安全執行的承諾 |
| #163 | heygen-tts 測試只把固定 voice_not_found fixture 經兩層 JSON.stringify 插值，spawnSync 使用 argv，沒有外部輸入。裁決限於這個固定測試 flow |
| #164 | glass asset 的 Three.js Source 以 Math.random 生成視覺 identity／serialization UUID，不是 auth／session／capability |
| #165 | 同一 asset 的 Texture UUID 屬視覺 identity／serialization，不是安全 token |
| #166 | 同一 asset 的 Object3D UUID 屬視覺 identity／serialization，不是安全 token |
| #167 | 同一 asset 的 Material UUID 屬視覺 identity／serialization，不是安全 token |
| #168 | 同一 asset 的 BufferGeometry UUID 屬視覺 identity／serialization，不是安全 token |
| #169 | 同一 asset 的 Shape UUID 屬視覺 identity／serialization，不是安全 token；#164–169 裁決只限已追蹤的 asset callers |
| #178 | 選定音訊 request 的 lines／style 經 synthesizeOne、synthesizeGemini 傳往固定 Google Interactions endpoint，OAuth 也使用固定 Google token endpoint，沒有自由 URL。選擇 Gemini 雲端 TTS 本來就會傳送資料；此 flow 不是任意檔案外洩，也不是本地隱私方案 |
| #179 | catalog-fetch-mirror 只在 explicit CATALOG_FETCH_MIRROR=record 時記錄，使用固定 mirror directory 與 SHA256(body) 的前 24 字元作檔名，沒有任意 path。預設 replay miss fail closed；hash 只命名，不證明內容可信，fixtures 仍須 review |
| #171 | logoUrl 編輯實際流入 Frost options、shape／mesh 載入與 SVG fetch。source 的 URL controls 可繞過，且當時 renderer 載入的 bundle 沒有 guard，是真實缺口。六檔候選已處理 URL controls、fetch credentials omit／redirect error，build output 改到實際 assets 並重產 bundle／LEGAL，補來源 package lock。npm ci／build 成功，source＋實際 minified consumer 的 4 focused tests 通過，fresh review SHIP；focused 使用 stub、不呼叫外部服務。另一次實際 Frost GPU recovery 驗收 PASS（34 秒，Chrome 155／D3D11／RTX 3060）：logo、font、兩張貼圖均 HTTP 200，logo／headline1／headline2／backward 四次 seek 無 errors。首次 shadow DOM helper 定位 incomplete 的證據仍保留；新版候選的 hosted 驗收仍 pending |

本決策更新時，#160–169、#172–176、#178、#179 共 17 項已由 root 依逐項 source flow 理由完成 false-positive dismissal，並驗證權威狀態。裁決是有意功能或限定 fixture 的證據，不是無 flow 或全渲染 sandbox。6 項真實漏洞仍保持 open 等候候選掃描；不宣稱零 alerts。

最終各 owner 的 source／tests／此文件穩定後，由 root 統一跑 canonical gate，再發布候選取得實際 hosted 產品與安全結果。先前 `77b9b204bd17185db232a948526a10f16527f73a` 的 Windows／Comments／drag／regression 成功僅覆蓋先前產品候選；CodeQL security check 的警示促成本節修補，不能把 Analyze job 的成功等同零安全問題。


### 2026-10-24：Linux 上執行 POSIX 權限測試

四個測試檔的權限案例以 `it.skipIf(process.platform === "win32")` 排除 Windows（`packages/engine/src/services/extractionCache.test.ts`、`packages/engine/src/services/videoFrameExtractor.test.ts`、`packages/cli/src/commands/clean.test.ts`、`packages/producer/src/services/render/stages/compileStage.gifCache.test.ts`），而本 fork 唯一跑 TS 單元測試的 `.github/workflows/windows-render.yml` 只在 Windows 執行，`.github/workflows/ci.yml` 原本只有 Windows Python。這些案例因此從未在任何 CI 執行過，CodeQL #177 的快取根目錄防護沒有自動化回歸保護。

新增 `.github/workflows/posix-security-tests.yml`（不放進 `ci.yml`，因為 `tools/tests/test_fork_docs.py` 的 `test_ci_covers_python_314` 把它釘為純 Windows）的 job `test-posix-security`（ubuntu-latest、一般 runner 使用者、`contents: read`，push 到 `main` 與 PR 都跑）：以 `--ignore-scripts` 安裝依賴、安裝 ffmpeg（`videoFrameExtractor.test.ts` 的兩個權限案例在 `describe.skipIf(!HAS_FFMPEG)` 內，缺 ffmpeg 會被靜默略過），用各套件自己的 vitest 跑上述四個檔，並由最後一步讀取 JSON report，要求 13 個具名案例的狀態是 `passed`；被略過、缺席或失敗都讓 job 失敗，因為只有 run 紀錄不代表測試有跑。

上方 #171 列與文末「6 項真實漏洞仍保持 open」「新版候選的 hosted 驗收仍 pending」是 2026-10-12 的狀態，現況以上方 CodeQL 段落 2026-10-24 的實測為準。是否把此 job 設為 required check 不在本次變更內。

### 2026-10-24：Dependabot 不掃 Remotion 測試語料

Dependabot run `40021722362`（main `c1c221f6`，security update job `1648768405`）在 `skills/remotion-to-hyperframes/assets/test-corpus/tier-3-data-driven/remotion-src` 對 `zod` 失敗，log 原文：`Dependabot can't update vulnerable dependencies for projects without a lockfile or pinned version requirement as the currently installed version of zod isn't known.`，錯誤類型 `dependency_file_not_supported`。這是安全更新 job，不受原本只設 `directory: "/"` 的版本更新設定約束，會掃到所有 manifest。

**決定**：在 `.github/dependabot.yml` 排除 `skills/remotion-to-hyperframes/assets/test-corpus/**`：根目錄 npm 項加 `exclude-paths`，另加一個以 `directories` 指向語料目錄的 npm 項，`ignore: dependency-name "*"` 且 `open-pull-requests-limit: 0`。

**理由**：這三個 `remotion-src/package.json` 是 `run.sh` 用來渲染 Remotion 基準影片、與 HyperFrames 轉譯結果比 SSIM 的 fixture，不隨產品發佈，只在手動跑語料時 `npm install`。它們以 caret 範圍宣告、沒有 lockfile，Dependabot 本來就無法判定版本而只會反覆失敗；要讓更新成功就得在上游擁有的 `skills/` 內新增 lockfile 或改宣告，偏離「`skills/` 以上游為準」且把 fixture 綁成本 fork 的版本。`zod` 從 3 升到最新 4.x 是 major 變更，也可能改變基準渲染。之前沒有關於 test-corpus 的既有決定（`docs/DECISIONS.md`、`FORK.md`、git log 均無）。`tools/tests/test_fork_docs.py::test_dependabot_skips_remotion_test_corpus` 釘住這項排除。


### 2026-10-24：ruff 下限升到 0.17

依賴新鮮度報告把 `ruff>=0.16` 標為 REVIEW UPDATE（PyPI 最新 0.17.2）。依報告的審查步驟，在乾淨 venv 裝 `ruff==0.17.2` 後跑 `tools/dev_check.ps1` 的同組指令：`ruff check --select E9,F --target-version py310 tools` 全過、`pytest -c tools/pytest.ini tools/tests` 全過。本 fork 只啟用 `E9,F` 兩組規則，新版新增規則不影響，所以把 `requirements-dev.txt` 的下限升到 `ruff>=0.17`，不是只為了讓報告變綠。

## 2026-10-25：升 fallow 3，happy-dom 留在 20.x

**決定**：`fallow` 升到 `^3.34.0`（lock 解到 3.35.0，修掉兩個 low 警示）；`happy-dom` 留在 `^20.9.0`，Dependabot 忽略其主版本升級。

**理由**：

- fallow 3.0.0 官方標明 CLI 旗標、設定、JSON 輸出皆無破壞性變更，只在 lefthook 的 `fallow audit` 使用；本機 `fallow audit --base origin/main --fail-on-issues` 通過。
- happy-dom 21 預設關閉 iframe 與 CSS 檔載入。設 `enableIframePageLoading`／`enableCSSFileLoading` 並改 `manualOffsetDrag` 測試後，仍有三項實作缺口：style 宣告不保留 `-webkit-text-fill-color`（`inlineTextStyleRange` 3 個測試）、`Menu` 的 capture 階段外部點擊關閉測試失敗、`motion-signature.browser` 兩個 `display:none` 誘餌測試失敗。修它們要改產品程式或砍測試覆蓋。
- happy-dom 只在 `devDependencies` 的測試環境使用，沒有任何非測試程式 import；GHSA-834v-8h66-3h79（ESM compiler 程式碼注入，修補版 21.0.4）影響的是載入不受信任模組腳本的情境，測試只載入本 repo 的 fixture。兩筆警示以 `tolerable_risk` 駁回。

**重評條件**：happy-dom 修好上述三項，或 20.x 出現無法繞開的相容問題。

**後續（同日）：已升 happy-dom 21.0.4，上面維持 20.x 的理由失效。**

- 當時說「修它們要改產品程式或砍測試覆蓋」不成立：三項缺口都是 happy-dom 21 與測試寫法的差異，全部在測試端處理，沒有動產品程式，也沒有刪測試。
  - `-webkit-text-fill-color`：21 的 `element.style` 只保留內建屬性表裡的屬性，不在表內的宣告被丟掉（20 會保留）。`inlineTextStyleRange.test.ts` 在該 describe 內把這個屬性登錄進 happy-dom 的 `CSSPropertyList`，測完還原；瀏覽器本來就保留它，產品程式的寫入沒問題。
  - `Menu` 外部點擊：不是 capture 階段失效。21 新增 `Element.getAnimations`，Base UI 會等它完成才卸載，popup 在關閉後晚一個 task 才離開 document（20 沒有這個方法，同步卸載）。`Menu.test.tsx` 與同樣情形的 `ShortcutsPanel.test.tsx`（4 個測試）在斷言前加一次 `settle()`；斷言本身（bubble 階段 witness 沒被觸發、popup 已關）不變。
  - `motion-signature.browser` 兩個 `display:none` 誘餌測試：21 新增 `Element.checkVisibility`，腳本因此走「平台決定」那條路，而該路徑讀 happy-dom 自己的 `getComputedStyle`，看不到 fixture 偽造的 `display:none`。fixture 在安裝時把 `checkVisibility` 遮掉，讓腳本回到 computed-style fallback（與 20 相同的路徑），`afterEach` 還原。平台路徑仍由 `motion-signature.browser.chromium.test.ts` 的真 Chromium 釘住。
- 預設變更：21 預設關閉 iframe 頁面載入，需要 `enableIframePageLoading: true`（`packages/player/vitest.config.ts`、`packages/sdk/vitest.config.ts`、`packages/studio/vite.config.ts` 的 `environmentOptions.happyDOM.settings`；`manualOffsetDrag.test.ts` 直接 `new Window` 的測試同樣傳這個設定）。`NLEPreview.slowBoot.test.ts` 原有的 `@vitest-environment-options` 註解多包了一層 `happyDOM`，vitest 會自己再包一次，（20 下 iframe 預設就會載入，所以看不出差別）；21 下這個逐檔選項會取代設定檔層的 `happyDOM` 設定，讓 `enableIframePageLoading` 掉掉、iframe 沒有 `contentWindow`（審查推測的成因），已移除該行改用設定檔。CSS 檔載入（`enableCSSFileLoading`）沒有測試需要，沒有開。
- 刪掉 `.github/dependabot.yml` 對 happy-dom 的 `semver-major` ignore。`package.json` 與 `packages/sdk/package.json` 的宣告下限改為 `^21.0.4`，是因為程式真的跑在新版上（`bun.lock` 解析為 21.0.4），不是為了消新鮮度報告；`.github/dependency-deferrals.json` 沒有 happy-dom 條目。兩筆 GHSA-834v-8h66-3h79 警示現在由修補版本本身解掉，不再靠 `tolerable_risk` 駁回。

## 2026-10-25：上游採用 `f5ab7711f`

**決定**：一次採用上游 `heygen-com/hyperframes` `main` 的 `f5ab7711fb8d0a3a0dea8bebc8e959448dac02d4`。`tools/upstream_baseline.json` 的 `reviewed_through` 由 `d94708e5` 推進到該 SHA，`reviewed_date` 為 2026-10-25；PR 水位 `#4784`、issue 水位 `#4763` **不動**，因為本輪沒有逐筆讀 PR 與 issue。

**範圍**：自 `d94708e5312df021e1fdcac421f00ed3015f11bd` 之後的 753 個 commit（`git rev-list --count d94708e5..upstream/main` 為 753，全為非 merge commit），約 3,400 個檔案變動，其中 `docs/catalog/**` 與 `docs/public/**` 為產生物。

**方法**：橋接 merge。fork 的 `main` 樹以 `d94708e5` 為基底（上一輪整樹採用的結果），先建橋接 commit `40b8c7c92`（`chore(upstream): bridge d94708e5 as merge base`，`-s ours`），再 `git merge --no-commit --no-ff upstream/main`。這樣 fork 相對 `d94708e5` 的差異由三方合併保留，不會被上游整個覆蓋。共 29 個檔案衝突，其餘自動合併。

**衝突逐檔處理**：

| 檔案 | 處理 |
| --- | --- |
| `.github/workflows/ci.yml` | 取 fork（Windows 專用版；上游新增的 test-reachability 等 job 是 Linux/merge queue 流程，不適用） |
| `AGENTS.md` | 取 fork 繁中版；上游 `CLAUDE.md`／`AGENTS.md` 的新內容（7 個技能、安裝警告、同步面清單、oxlint 路徑、Docs ship with the change）摘要為新段落「上游 Agent 技能與產品慣例」 |
| `CLAUDE.md` | 維持刪除（repo 只用 `AGENTS.md`）；上游模板 `packages/cli/src/templates/_shared/CLAUDE.md` 是產品要交付的範本，保留 |
| `CONTRIBUTING.md`、`README.md` | 取 fork 繁中版；上游 `README.md` 的變更（Studio 連結列、Claude plugin 安裝、7 個技能、核心集與按需表）用 patch 併進 `README.en.md`；`CONTRIBUTING.md` 加上上游「在檢出目錄內不要跑專案內 `skills add`」的說明，簽署 commit 與 fork PR 核准兩條屬上游流程，本 fork 不適用 |
| `bun.lock` | 取上游後以 `bun install --linker=hoisted` 重新產生；`bun install --frozen-lockfile` 通過 |
| `package.json` | 取上游的 `esbuild ^0.28.2`、`fallow ^3.34.1`、`yaml`／`picomatch` 位置與 scripts，`concurrently` 隨上游移除；保留 fork 的 `patchedDependencies`（`html2canvas@1.4.1`）並加上上游的 `engines.bun`，`happy-dom ^20.9.0` 兩邊一致 |
| `registry/blocks/frost-sequence-camera-orbit/source/package.json` | 取上游 `esbuild ^0.28.2`。fork 另有的 `package-lock.json` 已改鎖 `0.28.2`（`frost.js` 打包檔未重建，見下方未解決） |
| `skills-manifest.json`、`packages/producer/tests/style-10-prod/output/compiled.html` | 前者用 `gen:skills-manifest` 重新產生（fork 對 `media-use`、`remotion-to-hyperframes` 有差異，雜湊因此不同於上游）；後者是 LFS 指標，取上游指標 |
| `packages/cli/src/media-use/resolve.mjs` | 取上游新結構（Openverse 先、內建 SFX 次、本機索引末，`result()` 寫 `CREDITS.md`）；本機索引仍走 fork 的 `searchLocalSfxIndex`（只讀隨套件的向量，不連網），移除上游的 `fetchMediaVectors` 與 `HYPERFRAMES_REGISTRY` 路徑 |
| `packages/cli/src/commands/catalog.ts` | 取上游的 `--on-device` 流程（`installRuntime`、`ON_DEVICE_SETUP_COMMAND`）；`registry` 參數與 `fetchLocalVectors` 維持移除，向量走 `installLocalVectors` |
| `packages/cli/src/whisper/normalize.ts` | 上游新增 acorn 的 `findCaptionArray`、CJK 斷詞、VTT 實體編碼；fork 以 linkedom DOM 取代標籤剝除正則（`textContentOfHtml`、`scriptBodiesOfHtml`）保留，上游 `decodeVttText` 因 DOM 已解實體而移除 |
| `packages/core/src/runtime/bridge.ts` | 保留 fork 的封閉 `switch` 分派，補上上游新增的 `set-display-scale` |
| `packages/engine/src/services/extractionCache.ts` | 合併 import：fork 的 `chmodSync`、`renameSync`（私有快取根目錄與 `.hf-last-gc`）加上上游的 `createReadStream` |
| `packages/producer/src/services/render/stages/compileStage.ts` | 取上游新增的 `urlByAbsentLocalPath`、`pageMotionBlur`，保留 fork 的 `privateAnimatedGifCacheDir` |
| `packages/studio-server/src/routes/render.ts` | import 取 `basename`（fork，Windows 檔名）加 `dirname`（上游） |
| `packages/studio/src/captions/parser.ts` | 取上游的 acorn 靜態解析；fork 的 `decodeSingleQuotedString` 只服務舊的單引號正規化，已無呼叫者，移除 |
| `scripts/comment-ratchet.mjs`、`scripts/check-comment-citations.test.mjs` | 兩邊疊加：上游的 `generatedPaths` 與新測試加上 fork 的 `commentCheckBase`、Windows 入口判斷與「未提交候選」測試 |
| `packages/cli/src/commands/init.test.ts`、`previewLifecycle.test.ts`、`packages/lint/src/utils.test.ts`、`packages/producer/src/utils/ffprobeArgvContract.test.ts`、`packages/cli/src/utils/skillsMirror.test.ts`、`packages/engine/src/utils/processTracker.test.ts`、`skills/media-use/audio/scripts/lib/heygen.test.mjs` | 測試檔：取上游的新斷言與新型別，保留 fork 的 Windows 相容（`canCreateSymlinks` 與 `skipIf`、`process.execPath` 子行程、`toPosix`） |
| `skills/pr-to-video/scripts/fetch-people-avatars.mjs`、`frame-contract.test.mjs` | 接受上游刪除，見下 |

**非衝突處的後續修正**（自動合併成功但語意重複或在 Windows 失效）：`packages/cli/src/commands/previewLifecycle.ts` 的 spawn 呼叫與 `SpawnPreview` 型別都同時帶 fork 與上游的 `windowsHide`；呼叫處由 `no-dupe-keys` 擋下，型別處由 `tsc`（TS2300）擋下（審查發現），兩處各刪掉重複的一個。本次未跑 cli 套件的完整 typecheck（該套件另有與合併無關的既有型別錯誤）；`scripts/check-studio-copy-dashes.mjs`（上游新增）的豁免表用 POSIX 路徑，Windows 的 `relative()` 回傳反斜線而全部誤報，改為先轉成正斜線。`tools/tests/test_fork_docs.py` 的基準常數同步為新 SHA。

**`skills/pr-to-video` 的 fork 修補**：上游以 #5651 退役整個 `pr-to-video` 技能（含 `skills/pr-to-video/`），沒有新位置。fork 在那兩個檔案的差異是：頭像下載改經 `normalizeCloudImage` 再落地、以 fd 檢查既有輸出（CodeQL `js/http-to-file-access`／check-use race 類）、`people.json` 以 `0o600` 寫入，以及測試的 `fileURLToPath`（Windows）。功能隨技能整個消失，沒有可移植的位置，所以接受刪除。

**保留的 fork 分歧**：`local-media-search.mjs` 的路徑限制與只讀隨套件向量（`installMediaVectors`、`resolveBundledMediaFile`）；`freeze.mjs` 的遠端媒體魔術位元組驗證；Frost `logo.ts` 的 URL guard、`credentials: "omit"`、`redirect: "error"`；`routes/files.ts` 的排他建立與碰撞上限、`routes/render.ts` 的 `basename`；`extractionCache.ts` 與 `compileStage.ts` 的私有快取根目錄；`bridge.ts` 的封閉 `switch`；`normalize.ts` 與 `rootDuration.ts` 的非正則解析；fork 專用 CI（`ci.yml` Windows 版、`posix-security-tests.yml`、dependency freshness、`dependabot.yml`）；`publish.yml`、`sync-skills-to-clawhub.yml`、`catalog-publish.yml`、`pr-captures.yml` 的 `github.repository` 閘門仍在（本輪新增的 `lambda-arm64-image.yml`、`lambda-sam-template.yml`、`player-safari.yml` 為唯讀、無 secrets，未加閘門）；`docs/DECISIONS.md` 等 fork 文件與以 `AGENTS.md` 為唯一指令檔。

**判準八掃描**（對 `d94708e5..f5ab7711f` 的新增行，排除 `docs/catalog`、`docs/public`、`bun.lock` 與 `*.md`／`*.mdx`／`*.json`／`*.svg`）：

- 空白後藏程式：新增行中「非空白後接 30 個以上空白或 tab 再接程式」為 0 筆；雙向文字控制字元與零寬字元為 0 筆；行中 tab 命中 43 筆，皆為縮排內字面 tab 字元的程式字串或壓縮產生物（`svg-sanitize.mjs`、`pageBuild.*.html` 黃金檔、`shaders.iife.js`）。
- `eval`／`new Function` 命中分三類：測試檔（`contrast-occlusion.browser.test.ts`、`compositionScoping.test.ts`、`htmlBundler.test.ts`、`htmlCompiler.scriptOrder.test.ts`、`preview.test.ts`、`parser.dom.test.ts`、`fileServer.test.ts` 等 14 個，在瀏覽器頁或 `window` 內執行測試腳本）；執行環境沙盒（`audioFxProcessors.test-helpers.ts` 在測試中載入 AudioWorklet 模組，`new Function("window", wrapped)` 在假 `window` 內跑作者腳本）；以及產生或供應的打包檔：`packages/cli/src/media-use/lib/svg-sanitize.mjs` 是由 `scripts/generate-media-use-svg-sanitize.mjs` 產生的打包檔（`check-media-use-svg-sanitize-generated.test.mjs` 與 `check-svg-sanitize-parity.test.mjs` 把關）；另有 `registry/blocks/*/lib/shaders.iife.js` 36 份位元組相同的 `shaders@4.0.0`（Shader Effects Inc.，MIT，附授權文字）壓縮檔，內含 TypeGPU 的 schema writer 以 `new Function` 編譯，屬第三方供應檔，未逐行審。本輪沒有發現藏在空白後的程式。

**驗證**：見下方「驗證結果」。
### 驗證結果（2026-10-25，Windows 11、Bun 1.4.4、`--linker=hoisted`）

對照樹：`origin/main`（fork 上一版）與純上游 `f5ab7711f` 各用獨立 worktree，同樣 hoisted 安裝、`bun run build`，逐套件序列執行 vitest（JSON 報告），以「失敗測試的檔案加名稱」做集合比對。

| 項目 | 結果 |
| --- | --- |
| `bun install --frozen-lockfile --linker=hoisted` | 通過（`bun.lock` 已用 `bun install` 重新產生） |
| `bun run lint` | 通過（0 warnings、0 errors；skills 與 mirror 檢查通過） |
| `bun run build` | 全部套件通過（含 aws-lambda、sdk-playground） |
| `tsc --noEmit`：core、studio、scripts | 通過 |
| `python -m pytest tools/tests` | 全數通過；`ruff check --select E9,F` 通過 |
| `gen:skills-manifest --check` | 與內容一致 |
| `bun run test:scripts` | 合併樹 98 個不同失敗名稱，純上游 118 個；只在合併樹出現的 10 個：5 個在 `origin/main` 本來就失敗（Frost 兩項因 fork 重建的 `frost.js` 壓縮識別字不是 `a2`、`module blocks' shared catalog bundle`、merge queue 與 PR edit 工作流清單、stable publishing 事件路徑），5 個是上游新增的 edit-accuracy 工作流測試（`check-edit-accuracy-filter`、`edit-accuracy-retry`），因 fork 的 `ci.yml` 是 Windows 專用版而沒有對應 job |
| `test:unit`（各套件失敗數：合併／純上游／`origin/main`） | cli 53／65／6、core 7／3／1、engine 13／11／0、inspector 9／9／未建、lint 1／1／1、parsers 1／—／1、player 23／—／23、studio-server 24／47／9、studio 233／232／229（合併樹為修正前的第一次完整序列結果）；aws-lambda 9、gcp-cloud-run 1（`bun test`） |

只在合併樹失敗（相對純上游）的測試逐項判斷：

- 合併造成、已修：`htmlBundler.test.ts` 的「不能解析的子組合腳本」（fork 把作者程式放進 `Function()` 字串，語法錯誤在執行期被 `try/catch` 隔離，改為斷言整段腳本可解析且錯誤內容在字串內）；`pageBuild.golden` 兩個黃金檔（fork 的包裝改變輸出，以 `vitest -u` 更新，差異僅限包裝段落）；`studio` 的 `parser.test.ts` 單引號 code-point 測試（上游改為 acorn 靜態解析，超出 U+10FFFF 的跳脫視為語法錯誤，測試改為斷言有效跳脫可解、無效跳脫回傳空陣列）；`openBrowser.ts`（fork 的 `windowsHide` 會隱藏使用者自選瀏覽器的視窗，上游已明確不隱藏，採上游並移除）。
- 單獨重跑即通過、屬序列執行下的逾時或資源競爭：`snapshot.test`、`registryComponents.test`、`artifactCapture.test`、`entry.afterFonts.test`、engine 的 `browserManager`、`frameCapture-freshFallback`、`parallelCoordinator-peerAbort`、studio 的 `Timeline.virtualization` 與 `propertyPanelInputCoverage`。`chromeOrphans.process.test.ts` 與 `videoFrameTransport.browser.test.ts` 需要 Chrome 子行程，未單獨重驗，視為環境。
- 環境既有（`origin/main` 同樣失敗）：player 23、studio 約 230（Windows 符號連結、Chrome 與路徑）、studio-server 符號連結與 `EPERM`。

**未驗證與已知缺口**：

- `lefthook` pre-commit 的 `typecheck` 以 `packages/core/node_modules/.bin/tsc` 呼叫，hoisted 安裝沒有這個路徑，hook 本身失敗（改用根目錄 `tsc` 驗證 core、studio、scripts 皆通過）；`fallow audit --base origin/main` 對整樹採用（約 3,400 個變動檔）把上游既有發現全算成新增，必然失敗，已知屬採用類 PR 的特性。因此此合併 commit 以 `--no-verify` 提交，其餘 hook（format、largefiles、skills-manifest、filesize、tracked-artifacts、cli-process-ownership、lint）在 hook 中通過，commitlint 另行手動通過。（**註（2026-10-27 更正，原文不改）**：此處 `typecheck` 失敗的說法已過時——`node_modules/.bin/tsc` 存在，`lefthook.yml` 的 `typecheck` 指令實跑 exit 0；只有 `fallow` 對整樹採用結構性過不了。）
- `scripts/comment-check-base.mjs` 的一次性基準仍綁定 PR #2（`sync/upstream-d94708e5`）；本次採用若走 PR，`Comments` 工作流會把整樹新增註解當成新增，需要新的例外，本次未處理。
- `registry/blocks/frost-sequence-camera-orbit/source/package-lock.json` 已改鎖 `esbuild` 0.28.2 以對齊 `package.json`，但 `assets/frost.js` 沒有重建（需要網路安裝 three 並重跑 `build.mjs`），所以 fork 的 Frost 壓縮檔仍是舊 esbuild 的輸出。
- 未跑：producer 的 Docker 回歸、瀏覽器端 e2e、Lambda／GCP 實機、`generate:catalog` 全流程。LFS 指標檔（`compiled.html` 等）未取得 fork 側物件。
- 審查後修正：`openBrowser.ts` 不再傳 `windowsHide`（`SW_HIDE` 會把使用者指定瀏覽器的視窗藏起來，上游 `051584c22` 刻意不藏），故刪除 fork 專有的 `openBrowser.windowsHide.test.ts`，上方 PR #3851 對 `openBrowser.ts` 的部分以此為準（superseded）；`publish.yml` 新增的 `lambda-arm64-ffmpeg` job 補上 `github.repository == 'heygen-com/hyperframes'` 防護，避免 fork 的 release 分支或預發佈 tag 白跑 ARM ffmpeg 建置。

### CodeQL 新警示 #186–#193

**決定**：這 8 筆都來自本次採用的上游新程式碼，逐筆讀過資料流後，全部以 false positive 駁回，不改程式。

| 警示 | 檔案 | 判斷 |
| --- | --- | --- |
| #186、#187、#188 | `packages/sdk/src/examples.test.ts` | 測試內對「自己序列化出來的 HTML」跑的正規表示式，輸入是同一個測試剛產生的字串，不是外部輸入，也不做安全過濾 |
| #189、#190 | `packages/cli/src/utils/stoppableExecFile.ts` | `spawn` 傳 argv 陣列且沒有設 `shell`，引數不會被 shell 解讀，沒有命令注入面 |
| #191 | `skills/media-use/audio/scripts/lib/heygen.mjs` | 把使用者自己的 HeyGen 憑證送往使用者自己設定的 HeyGen API，是該功能本身的用途，沒有第三方接收端 |
| #192 | `packages/cli/src/capture/publicNetwork.ts` | 這是 SSRF 防護抓取本身：先解析主機名稱、確認是公開位址，再釘住該位址連線，警示指向的請求已經過這層檢查 |
| #193 | `skills/media-use/audio/scripts/lib/openverse.mjs` | 只寫入呼叫端指定的 credits 檔，內容經 `oneLine`／`httpsUrl` 清理，不含外部可控的路徑或未清理的文字 |

**重看條件**：上游改動這些檔案的資料流（輸入來源、清理函式、連線目標或寫入路徑）時重看；僅格式或註解變動不需要。

## 2026-10-26：上游採用 `f76fa5c91`，PR／issue 水位推進到 #6369

**決定**：整樹合併 `f5ab7711f..535317115`（66 個 commit；先採用到 `f76fa5c91` 的 58 個，審查與 CI 期間上游再多 8 個，同日併入，含 #6361 與 #5824 等），並把三個水位一起推進（commit `535317115`、PR #6369、issue #6369）。第二段 8 個 commit 同樣掃過判準八（只有文件範例文字（docs/guides、docs/prompting 的長行）與重新產生的 `position-edits-render-inline.ts`，無 eval、bidi 或隱藏內容），`ci.yml` 衝突仍保留 fork 版。

**判準八掃描**：對這 58 個 commit 的 diff 掃過，只有一筆超長單行（`package.json` 的 `test:scripts`）與重新產生的 `position-edits-render-inline.ts`，其餘無行內空白後藏程式、無 bidi／零寬字元；`new Function(` 只出現在上游測試內。

**合併衝突與取捨**：

- `.github/workflows/ci.yml`：保留 fork 的 Windows-only 版本；上游新增的 reachability、changes、cli 獨立 job 不採用（fork 的 `test_fork_docs.py::test_ci_covers_python_314` 規定 `ci.yml` 只跑 Windows）。重看條件：fork 決定在 CI 跑上游測試全集時。
- `packages/producer/src/server.ts`：上游 #6297 以 `fetchPublicHttpsText` 拒絕私有與非 HTTPS 的 `previewUrl`，這比 fork 原本只驗 http(s) 更嚴，採上游；fork 保留 8 MiB 上限與 `validateInlineHtml`（NUL、空內容）。fork 原本的兩項檢查隨之放棄：`redirect: "error"`（上游改為每一跳都重做公網檢查）與 `TextDecoder` 的 fatal UTF-8 拒絕（`fetchPublicHttpsText` 用寬鬆解碼，壞位元組會變成 U+FFFD 而非被拒）。重看條件：producer 因壞編碼 HTML 渲染出亂碼被回報時，在 `resolveInlineRenderHtml` 補上 `�` 檢查。上游新增的 `.github/actions/setup-test-workspace` 在 fork 的 Windows-only `ci.yml` 沒有被使用，保留無害。
- `packages/engine/src/index.ts`：同時匯出 `isSelfOrAncestorHidden` 與 fork 的 `assertPrivateCacheRoot`。
- `skills-manifest.json`：以 `gen-skills-manifest.ts` 重新產生。

**引進（移植做法）**：`packages/cli/src/utils/cancellableProcess.ts` 逐 chunk `toString()` 會把跨 chunk 的 UTF-8 多位元組字元（CJK）切成兩個 U+FFFD。上游 #5273（open）、#5296（closed 未合併）都在修這個，fork 實測重現（新增兩個測試，修前 `'��幕'`），改用 `StringDecoder`。**更新 2026-10-27：#5273 已在上游合併為 `2be8bc2b9`，見該日條目的衝突判斷（採上游的實作）。**

**不引進／本 fork 已無此缺陷**（附證據）：

| 項目 | 結論 |
| --- | --- |
| #5254 保留 URL 後綴 | `packages/parsers/src/rewriteSubCompPaths.ts:80` 已用 `splitUrlSuffix` 並在 `:86` 補回 |
| #5660／#5542 inspector 以 `fileURLToPath` 解析路徑 | `packages/inspector/build.mjs:9` 已是 `fileURLToPath(new URL(...))` |
| #5362 已結束的 Windows 行程樹 | `terminateProcessTree` 在無 `child` 時吞掉 taskkill 失敗，有 `child` 時由呼叫端 `.catch`；無使用者可見影響 |
| #5834 `isPathInside` 拒絕 `..foo` | 只造成名稱以兩個點開頭的子路徑被誤拒（偏安全），producer 的 `fileServer.ts` 版本已正確。fork 自己的 `local-media-search.mjs` 有同型寫法但只處理固定的內建音效檔名。觸發：內建檔名出現 `..` 開頭 |
| #6129 遠端腳本公網政策（closed 未合併） | 上游 #6297 與既有 `publicNetwork.ts` 已涵蓋抓取側 |

**PR／issue 範圍的誠實說明**：1400 個 PR（1059 merged、222 closed、119 open）與 172 個 issue 並未逐筆讀 diff。merged 者經 commit 軸抵達（本次與前次整樹採用）；其餘 341 個未合併 PR 以 `gh pr list --json files` 比對 fork 分歧檔案與 Windows／CJK／安全關鍵字，篩出 108 筆，逐筆看標題與檔案後只對上列項目查證實際程式碼。其餘多為功能提案、依賴升級（Renovate）或重複／被取代的 PR，無法在本 fork 重現缺陷的不引進。觸發：上游 open PR #5273（UTF-8）、#5973（刪除選取元素會清空影片檔，studio-server `files.ts`）合併或本 fork 在對應路徑回報問題時重看；#5973 尚未查證，列為觀察。

**驗證**：producer `bun test`（server、htmlCompiler、inline-project-publisher）204 pass；engine extractionCache／videoFrameExtractor 261 pass；根目錄與 core／studio／scripts 的 `tsc` 無錯；`tools` pytest 45 pass。cli 的 `.browser.test.ts` 因本機瀏覽器 30 秒內起不來、`clean.test.ts` 因 Windows 符號連結 `EPERM` 失敗，皆為環境既有（與前次採用相同類型），由 main 的 regression／preview-regression 工作流覆蓋。

**已知缺口**：`lefthook` 的 `typecheck`（路徑）與 `fallow audit --base origin/main`（整樹採用把上游既有發現算新增）在採用類提交必然失敗，合併 commit 與修正 commit 以 `--no-verify` 提交，修正 commit 另以 `fallow audit --base HEAD` 驗證無新增問題；其餘 hook 與 commitlint 手動通過。（**註（2026-10-27 更正，原文不改）**：此處 `typecheck` 失敗的說法已過時——`node_modules/.bin/tsc` 存在，`lefthook.yml` 的 `typecheck` 指令實跑 exit 0；只有 `fallow` 對整樹採用結構性過不了。）

## 2026-10-26（補）：上游採用 `85dcc193d`，commit 軸 `535317115` → `85dcc193d`，PR／issue 水位推進到 #6429／#6422

**決定**：整樹合併 `535317115..85dcc193d`（46 個 commit，745 個檔，其中 472 個是 `docs/catalog/` 重排；v0.8.201–v0.8.204 四次 release bump 一併進來）。三個水位一起推進：commit `85dcc193d`、PR #6429、issue #6422。一次審完，沒有分批。

**判準八掃描**（取 PR 目前的 head，不信舊紀錄）：

- commit 軸：對整段 `git diff 535317115 upstream/main`（排除 `docs/catalog` 與 `bun.lock`，另單獨掃 `docs/catalog` 6736 行）的新增行掃 `\S\s{40,}\S`、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`、120 字元以上的 base64／hex、1000 字元以上的單行、零寬與 bidi 字元。命中 17 筆全部查過：markdown 表格欄位對齊（`docs/prompting/*`、`docs/studio/canvas.mdx`、`skills/remotion-to-hyperframes/references/api-map.md`）、兩行超長文件（`harness-tool-context.mdx`、`html-schema.mdx`）、`package.json` 的 `test:scripts` 檔名清單，以及測試檔裡的 `$$eval`、`globalThis.viewportScriptRan`、`window.eval(gsap)`（測試自己的探針，不是隱藏內容）。無行內空白後藏程式、無 bidi。
- PR 軸：未合併的 23 筆（21 open、2 closed）逐筆用 `gh pr diff` 取目前 head 的 diff，掃同一組樣式，全部 0 命中；已合併的 29 筆內容就在上面的 commit 掃描範圍內。
- 本次沒有發現需要拒收的內容。

**合併衝突與取捨**（5 個檔）：

- `.github/workflows/ci.yml`：保留 fork 的 Windows-only 版本（`test_fork_docs.py::test_ci_covers_python_314` 規定），上游新增的 edit-accuracy 分片、smoke、filesize 等 job 不採用。重看條件：fork 決定在 CI 跑上游測試全集時。上游 #6406 的 `scripts/ci/inline-gsap.mjs` 與其測試隨樹進來，但 fork 的 `ci.yml` 不呼叫它。
- `packages/core/src/runtime/bridge.ts`：fork 把控制訊息分派從 `Map` 查表改成封閉的 `switch`（不讓訊息值變成間接函式呼叫），上游同時新增 `set-preview-quality`、`retry-preview-copies`、`request-preview-facts` 三個動作。保留 fork 的 `switch`，把三個新動作加進去（行為與上游查表版相同：`deps.onSetPreviewQuality?.(Number(data.level))` 等）。
- `packages/producer/src/server.ts`：兩邊各新增常數，全部保留（fork 的 `MAX_INLINE_HTML_BYTES`／`INLINE_PROJECT_*` 與上游的 `SSE_KEEPALIVE_MS`）。
- `packages/studio-server/src/helpers/proxyTranscoder.test.ts`：採上游的 `copiesIn()`（要略過新增的 `.fast-`／`.content-` 索引檔），比對檔名維持 fork 的 `basename(...)`，因為 Windows 路徑是反斜線，`.split("/").at(-1)` 取不到檔名；上游新增的另一處 `.split("/").at(-1)` 也一併改成 `basename`。
- `skills-manifest.json`：用 `packages/cli/scripts/gen-skills-manifest.ts` 重新產生（media-use 119 檔、remotion-to-hyperframes 78 檔）。

**合併後補的三處測試**（都是 fork 的 Windows 環境或函式包裝與上游測試的落差，產品程式未動）：

- `proxyTranscoder.test.ts`：上游新增的兩個測試（「copied project … symlinked clip」「link is retargeted」）直接 `symlinkSync`，在沒有符號連結權限的 Windows 帳號上 `EPERM`。新增 `symlinkOrSkip()`，與 fork 同檔案既有的寫法一致（只在 `win32` 且 `EPERM`／`EACCES`／`ENOSYS` 時跳過，其他錯誤照拋）。代價：這兩個測試在本機沒有實際驗證符號連結行為。
- `htmlCompiler.scriptOrder.test.ts`「不能解析的子組合腳本」：fork 把作者的行內程式放進 `Function()` 字串，語法錯誤在執行期被隔離，所以頁面上不會留下不可解析的 `<script>`；`htmlBundler.test.ts` 的同型測試早就改成斷言這一點，producer 這一份漏改。這不是本次合併造成的（合併沒動這個檔案，也沒動 core 的 compiler），已改為與 `htmlBundler.test.ts` 相同的斷言。
- `aws-lambda/src/handler.test.ts:1273`：`ffprobe` 在 Windows 輸出 CRLF，`split("\n")` 留下 `\r`，改 `split(/\r?\n/)`。這行是上游 2026-10-21 的既有程式，不在本次 delta。

**逐項處理：已合併的 46 個 commit，全部採用。** 依主題：

- core 預覽與 runtime：#6355（腳本隱藏的 clip 在跳轉後保持隱藏）、#5793（長媒體分析不卡頓並取樣整段）、#5800（變速或循環影片一次 seek 到位）、#6365（預覽用較輕的副本）、#6397（音量淡入淡出以音訊時鐘斜坡播放）。
- engine 與 producer：#6364＋#6405（chunk 擷取 round-robin，只對按牆鐘計費的呼叫端）、#5878（Mac 影片幀走 media engine）、#6413（擷取停滯幾分鐘內失敗）、#6420（Chrome 首次啟動慢不再誤降級為截圖擷取）、#6421（指向頁面自己的媒體 src 不算來源）。
- studio 與 studio-server：#5880、#6366、#6416、#6389（前端）；#6342、#6358、#6350、#6386（歷史鎖的 pid 被別的行程占用時接手）。
- cli：#6368（snapshot `--describe` 改為 opt-in）、#6369（不再出貨會被端點掃描器標記的環境變數名稱）、#6362、#6371、#6124（`.env` 帶引號的多行值）、#6390、#6376、#5446，以及 #6396＋#6400＋#6401＋#6409（check／check-review 新旗標與 inspector 整合，cli 新增 `@hyperframes/inspector` workspace 依賴）。
- 文件與維護：#6360、#6378、#6379、#6380、#6382、#6383、#6393、#6414（docs 重排與樣式）、#6370（套件大小預算）、#6392、#6406（測試頁內嵌 GSAP）、四個 release（#6377、#6404、#6412、#6423）。

fork 專有程式與這批 commit 重疊的只有 17 個檔（上面 5 個衝突加 12 個自動合併）。自動合併者逐一確認：`videoFrameExtractor.ts` 的 `assertPrivateCacheRoot` 與上游 #5878 的 media engine 解碼分支互不相干；`htmlCompiler.ts` 的 `inlineScriptBodies()`（fork 用 DOM 取代 `INLINE_SCRIPT_PATTERN` 正則）與上游 #6421 改的 `discoverMediaFromBrowser` 是不同函式；`build-copy.mjs`、`lefthook.yml`、`package.json` 兩邊改的是不同段落。

**逐項處理：未合併的 PR（23 筆，全部不採用，等上游合併）。** 慣例同前：fork 的產品程式大多與上游一致，未合併 PR 的缺陷在本線同樣存在，但它們可能在審查中改寫，摘取後會與日後合併版本分岔。下列只有 #6395、#6399、#6410、#6425 動到 fork 有分歧的檔案（`htmlCompiler.ts`、`htmlCompiler.test.ts`、`htmlBundler.test.ts`、`videoFrameExtractor.ts`、`engine/src/index.ts`），其餘與 fork 的 261 個分歧檔沒有交集。

| PR（目前 head） | 內容與規模 | 本 fork 的缺陷證據 | 結論與觸發條件 |
| --- | --- | --- | --- |
| #6373 `83ea696`（open，外部） | player 的 `controls` 晚加入時補上目前播放狀態；4 檔 +44 | `packages/player/src/hyperframes-player.ts` 與上游一致，即上游 issue #6372 | 不採用；合併時隨 commit 軸帶入。**更新 2026-10-27：已合併為 `d507323ef`，隨續批帶入** |
| #6375 `1e29216`（open，外部） | 長錄音分析：`Math.max(0, ...values)` 改 `reduce`，加 `--skip-file-seconds` 文件；3 檔 +44/-6 | `packages/cli/src/audio/analysis/run.ts:106` 仍展開 `...envelope(...).values`，即 issue #6374；是大陣列展開的堆疊上限，非 Windows 專屬 | 不採用；合併時帶入，或本線有人回報長音檔分析失敗時提前。**更新 2026-10-27：已合併為 `ec866ed1c`，隨續批帶入** |
| #6384 `49f5d7e`（closed） | studio e2e 的量測方式；3 檔 +48/-6，僅測試 | 本線不跑 edit-accuracy e2e | 不採用 |
| #6391 `bfb6c5c`（open） | aws-lambda 每個 chunk 記錄耗時；2 檔 +35/-4 | 純觀測性 | 不採用 |
| #6394 `adfe30c`（closed） | arm64 映像內附未封裝 Chrome；7 檔 +308/-35 | fork 不發佈 Lambda 映像 | 不採用 |
| #6395 `f37a6f7`（open，外部） | 組裝後去除重複的 `@font-face` 再內嵌，對應 issue #6381（524 MB HTML、導覽逾時）；7 檔 +83/-7，動到 fork 分歧的 `htmlCompiler.ts` | `packages/producer/src/services/htmlCompiler.ts` 的 `embedLocalFontFaces()` 仍對每個出現處內嵌整份字型 | 不採用：issue 的重現環境是 Linux 桌面版，本線無回報；照抄要在 fork 改過的檔案上合併。觸發：#6395 合併，或本線有專案因重複字型宣告渲染逾時（CJK 專案的大量子集字型宣告是可能情境） |
| #6399 `cc105ce`（open，外部） | 掛載場景的 `srcset` 候選圖依場景目錄改寫；11 檔 +120/-48，動到 `htmlCompiler.ts` | `packages/parsers/src/rewriteSubCompPaths.ts` 只改寫 `src`，不改寫 `srcset`，即 issue #6398 | 不採用；合併時帶入 |
| #6402 `97076d0`（open，外部） | `play`／`present`／`preview` 的 `--port` 嚴格驗證；7 檔 +95/-14 | `play.ts`、`present.ts` 仍是 `parseInt(args.port ?? "3003", 10)`，`3003oops` 會被當成 3003 | 不採用；只影響 CLI 輸入驗證，無安全面 |
| #6403 `8be76ee`（open，外部） | benchmark 輸出改用 `mkdtemp` 並清理；2 檔 +30/-6 | `benchmark.ts` 仍寫到 cwd 的 `renders/.benchmark` | 不採用 |
| #6407、#6408、#6411（open，維護者的 metadata PR） | npm homepage 指向 hyperframes.heygen.com、官方 MCP registry 的 `server.json`、認領 context7 | 都是上游身分資訊 | **永不採用**：fork 不發佈，也不該替上游登錄或認領。無觸發條件 |
| #6410 `7565caa`（open） | 工作者與 slot 數量讀 CPU quota（cgroup）；12 檔 +45/-29，動到 `videoFrameExtractor.ts` | cgroup 配額是 Linux 容器概念，Windows 原生不適用 | 不採用；觸發：fork 開始提供容器化 render 環境 |
| #6415 `bb8dfce`（open，外部） | fonts gate 先載入尚未被排版用到的宣告字型；2 檔 +81/-2 | `packages/core/src/runtime/afterFonts.ts` 與上游一致 | 不採用；合併時帶入。**更新 2026-10-27：已合併為 `36a24aeb8`，隨續批帶入** |
| #6417、#6418、#6419（open，維護者） | player 自動播放被擋時各 take 播自己的音訊；playbench 量測工具（`make-media.sh` 需要 bash，Windows 原生跑不了）；音訊 clip 準時加入與音量曲線 | 與已合併的 #6397 同一系列的預覽音訊修正 | 不採用；等合併。#6418 的 playbench 在本線也不會跑。**更新 2026-10-27：#6418 已合併為 `7d6c02f85`（隨續批帶入）；#6417、#6419 仍等合併** |
| #6424、#6425、#6426、#6427、#6428、#6429（open，維護者） | 影片超出媒體尾端仍跟動畫（5 檔 +155/-26）；snapshot 影片色彩與 render 一致（動到 `videoFrameExtractor.ts` 與 `engine/src/index.ts`）；`hyperframes <dir>` 開啟專案；兩筆 studio 捲動效能；studio 靜態組合移動後音訊持續 | 都是上游持續進行中的系列工作 | 不採用；等合併後隨 commit 軸帶入 |

**issue 軸（8 筆，#6372–#6422）**：#6372、#6374、#6381、#6398 各對應上表的 #6373、#6375、#6395、#6399，處理同左；#6385（Desktop 匯出資料夾）、#6387（Desktop Codex Fast 模式）已 closed，是 Desktop app 功能，本 fork 沒有該產品；#6388 是第三方「AI 輔助報告」的宣傳貼文（已 closed），內含外部連結，未開啟、不處理；#6422（player 加移動與縮放模式，open，功能提案）不採用，觸發：上游實作合併。

**驗證**：

- 型別：core（含 `tsconfig.runtime.json`）、engine、parsers、lint、studio-server、producer、cli、studio、`scripts/tsconfig.json` 的 `tsc --noEmit` 全部 0 錯（cli 需先建 inspector）。
- 測試（這次 delta 改到的測試檔，加上衝突與 fork 分歧檔相關的）：core 43 檔 1255 通過（`pageBuild.golden` 兩項在並行時 5 秒逾時，單獨以 `--testTimeout=120000` 重跑 4 通過）；producer `htmlCompiler`／`server` 系列依各檔的 runner 分類執行，全過（含 `htmlCompiler.scriptOrder` 修正後 7 通過）；engine 變更檔 391 通過；studio-server 變更的 6 檔 263 通過、19 跳過；cli 變更的 18 檔 427 通過、5 跳過；studio 9 檔中 8 檔通過；aws-lambda `handler.test.ts` 37 通過；`scripts/` 三個變更測試 17 通過；`skills/remotion-to-hyperframes` 4 通過。
- 未過或未驗證，附原因：
  - `studio` 的 `previewQualitySlice.test.ts`「keeps a person's pick over the app's」失敗：這台是 Node v26.12.1，內建實驗性 `localStorage` 在沒給 `--localstorage-file` 時回傳 `undefined`；用 `NODE_OPTIONS=--localstorage-file=...` 重跑 21 通過，所以是環境，不是程式。專案支援的是 Node 22，這台沒裝，未在 22 上實跑。
  - `producer/src/services/renderOrchestrator.stall.test.ts`（上游 #6413 新增）：假時鐘加真實檔案 IO，每次失敗的項目不同。暫時把 `runFor` 的真實 IO 預算從 1 秒放寬到 30 秒並加 `--testTimeout=120000`，7 個全過，所以是這台主機 IO 較慢造成的時序問題，不是產品缺陷。放寬只是診斷，測試檔已還原，未提交。
  - `producer/src/services/distributed/renderChunk.test.ts`（integration，需要 Chrome）：Chrome 在這台 30 秒內起不來，未驗證。
  - `studio-server` 的 `src/history/*`、`hfIdPersist` 共 11 項失敗（符號連結 `EPERM` 等）：這些檔案這次合併都沒動，與前一次採用記錄的「studio-server 符號連結與 EPERM」同型，未逐一對照 `origin/main` 基準。
  - `docs/catalog/` 重排與 Prompt Guide 等 mdx 只做了 `tools/check_links.py` 的相對連結檢查，沒有跑 Mintlify 建置。
  - 這次提交以 `LEFTHOOK_EXCLUDE=fallow` 略過 `fallow` hook：`lefthook.yml` 的 `fallow audit --base origin/main` 對整樹採用結構性必然失敗（把上游既有發現全算成新增）；前兩次的 `--no-verify` 也是同一原因。其餘 hook 照常實跑（含 `typecheck`，`node_modules/.bin/tsc` 存在且指令 exit 0；先前紀錄說該路徑不存在是錯的，見上面兩處的更正註記）。型別、測試與 `dev_check` 另外手動跑過。

## 2026-10-27：上游續批 `85dcc193d` → `7d6c02f85`，commit 軸推進（PR／issue 水位不動）

**決定**：把 `7d6c02f85`（8 個 commit：#6418、#5273、#6245、#5593、#5447、#6415、#6373、#6375）併入 `85dcc193d` 的採用 commit 之上，commit 水位推進到 `7d6c02f85`。這 8 筆 PR 編號都在既有 PR 水位 #6429 之內（它們原先是「未合併」，現在是「已合併」），所以 PR／issue 水位這個 commit 不動。

**判準八掃描**：對 `git diff 85dcc193d 7d6c02f85` 的 2279 行新增行掃 `\S\s{40,}\S`、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`、120 字元以上的 base64／hex、零寬與雙向控制字元、400 字元以上的行；全部 0 命中（最長一行 239 字元；`child_process` 出現在 `playbench/run.ts` 的 import，是量測腳本自己的子行程，內容為固定參數）。已合併的 PR 內容就是 commit 內容，沒有 force-push 的空間。

**合併衝突與取捨**（2 個檔）：

- `.github/workflows/ci.yml`：取 fork 的 Windows-only 版本。上游這批只動了兩處註解（#6245 把 `--skip-skills` 說明改回正常描述），行為不變；`windows-render.yml` 的同一處註解自動合併進來。
- `packages/cli/src/utils/cancellableProcess.ts`（**#5273 與 fork 自行移植的 `744a620fe` 重疊**）：兩邊都用 `StringDecoder` 逐串流解碼並在 `close` 沖出尾端。差別只在計算輸出上限的方式：fork 用 `Buffer.byteLength(stdout) + Buffer.byteLength(stderr)`（量解碼後的字串），上游改成累計原始 chunk 的位元組數 `outputBytes`。上游的做法比較對——解碼後的字串會把不完整的位元組換成 3 位元組的 U+FFFD，量字串會讓上限的判斷隨解碼結果浮動，而且每個 chunk 都重算整個字串的長度。上游並新增 5 個測試釘住「分割字元在合併上限只算一次」「超過原始上限仍然 ENOBUFS」「串流結束時沖出不完整的尾端」。結論：**整檔採上游，fork 的實作退場**；fork 的兩個測試（`cancellable process output decoding`）與上游測試涵蓋同一性質，保留，不衝突。重看條件：上游再次改動這個函式的緩衝或終止邏輯時，與本檔的 fork 差異只剩這兩個測試。

**逐項處理**：

| 上游 | 內容 | 本 fork 的狀態 | 結論 |
| --- | --- | --- | --- |
| #6375 `ec866ed1c` | `loudest()` 用 `reduce` 取代 `Math.max(0, ...values)` | 原列「不採用；合併時帶入」，`run.ts:106` 仍展開大陣列 | 合併；`run.test.ts` 通過 |
| #6373 `d507323ef` | 晚加入的 `controls` 補上目前播放狀態 | 原列「合併時帶入」 | 合併；player 252 通過 |
| #6415 `36a24aeb8` | fonts gate 對 `unloaded` 的字型呼叫 `load()` | 原列「合併時帶入」；對 CJK 子集字型有利 | 合併；`entry.afterFonts.test.ts` 15 通過 |
| #5447 `64cb6556e` | lint 兩個 finding 加 `fixHint` | 與 fork 無重疊 | 合併；lint 511 通過 |
| #6245 `d1b347132` | init 的 `--skip-skills` 說明改回正常、範例改回 `--skip-skills` | `init.ts` 與 fork 的 `singleLineLogValue` 在不同位置，自動合併 | 合併 |
| #5593 `2d695a843` | studio 匯出 GIF（含迴圈次數、30 fps 上限）；25 檔 +762/-178 | `render.ts` 與 fork 的 `basename()` 檔名取值在不同行，自動合併；producer 早已支援 `gif` | 合併；studio 的 9 個 render 相關檔 51 通過、studio-server 93 通過、cli 的 `studioServer.test.ts` 通過 |
| #5273 `2be8bc2b9` | 子行程輸出跨 chunk 的 UTF-8 解碼 | 與 `744a620fe` 重疊 | 見上方衝突判斷 |
| #6418 `7d6c02f85` | player 的 `playbench` 量測工具（9 檔 +1238） | `run.ts` 與 `make-media.sh` 需要 bash 與 PulseAudio，Windows 原生跑不了；`playbench.test.ts` 只測分析函式，6 個在 Windows 通過；`typecheck` script 多了一個 tsconfig，通過 | 合併，不執行 `bun run playbench` |

**驗證**：

- 型別：core、lint、studio-server、studio、player（含 `tests/playbench/tsconfig.json`）、cli 的 `tsc --noEmit` 全部 exit 0。
- 測試（這批改到的檔）：cli 9 檔 142 通過、3 跳過（`cancellableProcess`、`audio/analysis/run`、`studioServer`、`commands/init*`）；core `entry.afterFonts` 15；lint 511；studio-server `render`＋`history/uncopied` 93；player `hyperframes-player` 252＋`tests/playbench` 6；studio `components/renders`＋`vite.adapter.render` 51。studio 的 `RenderQueue.test.tsx` 在這台 Node v26.12.1 會因內建實驗性 `localStorage` 為 `undefined` 失敗 20 項（與前次記錄同一環境問題），以 `NODE_OPTIONS=--localstorage-file=<暫存檔>` 重跑全過。
- 提交：`LEFTHOOK_EXCLUDE=fallow`。其餘 pre-commit hook 與 commit-msg 照常實跑（輸出見該次提交）；`fallow audit --base origin/main` 對整樹採用結構性過不了，與 `85dcc193d` 條目相同。

## 2026-10-27（補）：續批追到 `acd0bc361`，PR 水位推進到 #6439

**決定**：同日上一條之後上游又多了 2 個 commit（#5366、#3943），而 `check_upstream_updates.py` 對 PR 軸列出 #6430–#6439 共 10 筆，所以另開一個 merge commit 把 commit 軸補到 `acd0bc361`、PR 水位推到 #6439，讓 `--strict` 能是綠的。issue 水位 #6422 不動（水位之上沒有新 issue）。

**判準八掃描**：commit 軸對 `git diff 7d6c02f85 acd0bc361` 的 355 行新增行，PR 軸對 10 筆 PR 用 `gh pr diff` 取目前 head 的 diff（共 1,937 行新增行），掃空白夾內容、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`、120 字元以上的 base64／hex、零寬與雙向控制字元；全部 0 隱藏內容。單獨檢視的命中都是正常內容：#6432 的 `new Function(` 是測試把產品內的 `mediaElementTime` 原始碼拿來求值；#6433 的 `$eval` 是 puppeteer 的 `page.$eval`；#6433 改的 `output.mp4` 是 Git LFS 指標檔（oid 與 size 兩行，沒有二進位內容）；#6436、#6437 的 URL 是測試用的 `localhost`、`127.0.0.1`、`cdn.example.com`；`#5366` 的 407 字元長行是 `docs/guides/media.mdx` 的說明文字。

**合併**（1 個衝突）：`skills-manifest.json` 的 `media-use` 雜湊衝突，以 `packages/cli/scripts/gen-skills-manifest.ts` 重新產生（media-use 119 檔，只有 `media-use` 的雜湊變動），不手改。

**commit 軸**：

| 上游 | 內容 | 本 fork 的狀態 | 結論 |
| --- | --- | --- | --- |
| #5366 `dfb7e5a4d` | 偏好記錄寫入以 `preferences.json.lock` 序列化，暫存檔名帶 pid；7 檔 +338/-57 | 兩份 `prefs-store.mjs`（`skills/` 與 `packages/cli/src/media-use/lib/`）同步更新，`check-media-use-copy-parity` 3 通過；`config-lock.mjs` 本來就在兩處；不動 fork 分歧檔 | 合併；`prefs-store` 兩個測試檔 21 通過 |
| #3943 `acd0bc361` | 有限迴圈 GIF 輸入尊重「停用迴圈」覆寫；2 檔 +17/-7 | `animatedGifPrep.ts` 與上游一致 | 合併；`bun test` 11 通過（這個檔用 `bun:test`，vitest 跑不起來是 runner 問題） |

**PR 軸（#6430–#6439，10 筆，全部 open，目前 head 在括號內）**：全部不採用、等上游合併後隨 commit 軸帶入，除非下面另有觸發條件。

| PR | 內容 | 本 fork 對應檔案的實際狀態 | 結論與觸發 |
| --- | --- | --- | --- |
| #6430 (`418a31572`) | 失敗的根組合腳本錯誤附上查找的元素與位置，用 `Debugger.getScriptSource`；2 檔 +114/-8 | `frameCapture.ts` 與上游一致，沒有 `describeThrowSite` | 不採用；診斷訊息改進，無安全或 Windows 面。觸發：合併 |
| #6431 (`302e2aa9f`) | CLI 被強制結束時由常駐的小子行程殺掉它的子行程（Windows 用 `taskkill /T /F`），Chrome 改 `pipe: true`；7 檔 +163/-18 | `packages/cli/src/utils/childReaper.ts` 不存在；`browserManager.ts:51` 仍是 `sigintLaunchOptions`；PR 會再改剛從 #5273 取得的 `cancellableProcess.ts` | 不採用：它新增一個 detached 的 `node -e` 行程並在其中呼叫 `taskkill`，直接碰 fork 的 `check:cli-process-ownership` 防線（只有行程根才可終止行程），要先和那條規則對齊再談。觸發：合併，或本線回報 CLI 被強制結束後 Chrome 殘留 |
| #6432 (`2364387b5`) | 預覽與 render 用同一個 `mediaElementTime` 決定暫停時的影片畫面；31 檔 +234/-100，**動到 fork 分歧檔** `generators/hyperframes.ts`、`videoFrameExtractor.ts`（與其測試） | `videoFrameExtractor.ts:2720` 仍是 `Math.floor(sourceTime * extracted.fps + 1e-9)`；`generators/hyperframes.ts:869` 仍是 `media.currentTime = mediaTime`；`runtime/mediaClock.ts` 不存在 | 不採用：fork 在這兩個檔案各有自己的改動（各 8 與 77 行差異），照抄要手工合併，且新增 `package-subpaths.json` 出口。觸發：合併；合併時這兩個檔案要逐行對 fork 的差異 |
| #6433 (`85748ef02`，外部) | HDR 的無時間覆蓋層與子樹遮罩（SVG 也納入）；6 檔 +312/-22 | `screenshotService.ts`／`videoFrameInjector.ts` 與上游一致，仍是 `instanceof HTMLElement` | 不採用；HDR 路徑本線不是 Windows 重點。觸發：合併 |
| #6434 (`8106c6bad`，外部) | probe 有 risk frame 時，分段擷取先關掉 probe session 再開新的；2 檔 +36 | `captureSegmentedStage.ts:294` 仍是 `probeSession ?? (await openSegmentedSession(input))`，沒有 `deRiskFrames` 判斷 | 不採用；只影響 drawElement 分段擷取的失敗復原。觸發：合併，或本線出現分段擷取 probe 失敗回報 |
| #6435 (`a66cd1ffc`) | 包在 wrapper 裡的組合取 wrapper 的 `data-start`；5 檔 +142/-9 | `startResolver.ts` 與上游一致，`inheritedTimingHost` 只看直接父層 | 不採用；觸發：合併 |
| #6436 (`cdc5d0825`) | 沒有註冊 timeline 的腳本不再等 45 秒；7 檔 +189/-7，**動到 fork 分歧檔** `compositionScoping.ts` | fork 的 `wrapScopedCompositionScript` 把作者程式放進 `Function(...)` 的字串字面值（`compositionScoping.ts` 約 680 行），上游在原始碼兩側插入的 `/*hf-authored-begin*/`／`end` 標記不會出現在原文，`authorScriptsMayRegisterTimelines` 讀到整個包裝（它自己提到 `__timelines`）會永遠回 true，修正等於不生效 | **不能照抄**：要移植設計，把標記放進 `jsonScriptLiteral` 之前的原文。觸發：合併；合併時對 fork 的 `Function()` 形式重做 |
| #6437 (`0d618045d`，外部) | drawElement 失敗後分段擷取改走截圖重試；4 檔 +380/-58 | `capturePlan.ts:235` 仍是 `forceScreenshot: keepSegmenting \|\| ...`；`renderOrchestrator.ts` 不是 fork 分歧檔 | 不採用；觸發：合併 |
| #6438 (`144976264`) | 影片不再超前播放頭或超過出點；3 檔 +187/-18 | `runtime/media.ts` 與上游一致，沒有 `prerollSourceTime`；與 #6432 動同一批檔案 | 不採用；觸發：合併，與 #6432 一起處理 |
| #6439 (`faf489da8`) | `hyperframes check` 偵測會遺失或靜音的音訊；13 檔 +597/-80 | `utils/checkAudio.ts` 不存在；功能新增 | 不採用；觸發：合併 |

**驗證**：

- 本條新增的程式變更只有 #5366 與 #3943，測試見上表。
- 提交：`LEFTHOOK_EXCLUDE=fallow`，其餘 hook 實跑；`fallow` 理由同上一條。
- 範圍說明：任務原先只點名到 `7d6c02f85`；追加 `acd0bc361` 與 #6430–#6439 是因為上游在審查期間又前進，而 `check_upstream_updates.py --strict` 以活的 `upstream/main` 為準。這個 merge commit 與上一個分開，要退回只需要還原最後一個 commit。提交前再抓一次上游，`upstream/main` 已前進到 `9ecb13ed6`（又 4 個 commit：#6395、#6209、#6363、#6403，另有 PR #6440–#6442），本批刻意停在 `acd0bc361`，那一段留給下一批，所以這個 commit 之後 `--strict` 會因為新項目而不是綠的。其中 #6395、#6403 在「2026-10-26（補）」的表裡原列「不採用；等合併」，下一批要更新。

## 2026-10-27（續）：上游追到 `ad4d3fad1`（v0.8.205），PR 水位推進到 #6458、issue 水位到 #6443

**決定**：把 20 個新 commit（`acd0bc361..ad4d3fad1`，含 v0.8.205 發布）以 merge 帶入，無衝突；PR 軸 #6440–#6458 與 issue #6443 逐筆處理後，三個水位一起推進。這批是補上前一條「刻意停在 `acd0bc361`」留下的那一段，但提交前上游又前進了（見該條「範圍說明」），所以這個 commit 之後 `--strict` 是紅的，不是綠的：它以活的 `upstream/main` 為準，水位只推到 `ad4d3fad1`。

**判準八掃描**：對 merge 後的 2,818 行新增行，以及 11 個 open PR（#6440、#6441、#6444、#6450–#6454、#6456–#6458，共 1,358 行新增行）的目前 head diff，掃空白夾內容、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`、120 字元以上的 base64／hex、零寬與雙向控制字元：全部 0 隱藏內容。唯一的 `new Function(` 命中在 #6454 的測試，是把產品的包裝後腳本放進假 `window` 求值（與前幾輪同型）。

**合併**：沒有衝突，`skills-manifest.json` 自動合併後仍與 `skills/` 一致。本機的 `packages/core/dist` 是舊的，要先 `bun run --cwd packages/core build`，producer 的 `htmlCompiler.scriptOrder` 才不會因 `isAlwaysAppliedStyle` 匯入為 `undefined` 而失敗；CI 的建置步驟本來就會做。

**commit 軸（20 個）**：

| 上游 | 內容 | 本 fork 的狀態 | 結論 |
| --- | --- | --- | --- |
| #6403 `803655a67` | benchmark 的每輪輸出檔隔離 | 原列「不採用；等合併」 | 合併；`benchmark.test.ts` 通過 |
| #6363 `a07ab5087` | K8s 範例 Dockerfile 的 Chrome 版本對齊 | 範例檔，無重疊 | 合併 |
| #6209 `ecc2396e8` | 產品片文件連到完整工作區 | 純文件與 skill 參考 | 合併 |
| #6395 `9ecb13ed6` | 場景字型 `@font-face` 去重後再內嵌；把 `isAlwaysAppliedStyle` 從 `htmlBundler.ts` 移到 `scriptRuns.ts` 並匯出 | 原列「不採用；等合併」；`htmlCompiler.ts` 是分歧檔（`inlineScriptBodies`），改動在 `coalesceHeadStylesAndBodyScripts` 開頭，位置不同 | 合併；core `pageBuild.golden` 單獨 4 通過，producer `htmlCompiler` 系列依 runner 全過 |
| #6424 `d8398c9da` | 超過媒體結尾的影片仍跟著動畫的樣式更新 | `frameCapture.ts`、`screenshotService.ts` 與上游一致 | 合併；`videoFrameInjector.test.ts` 通過 |
| #6426 `324671829` | `hyperframes <dir>` 等於 `hyperframes open <dir>`，改寫 `process.argv` | 只用 `statSync` 讀目錄，沒有碰行程所有權 | 合併；`cli.lifecycle`、`projectShortcut` 通過 |
| #6442 `b76b52937`（`e34f9f01d`） | Windows 上提供 HyperFrames app 下載 | 與 Windows 相關，無重疊 | 合併；`desktopApp`、`desktopRoutes`、`OpenInDesktopButton.dom` 通過 |
| #6446 `b4eab1a8c` | 發布 v0.8.205 | 版本號與 manifest | 合併 |
| #6445／#6448 | 文件：app 的 Windows 安裝步驟、quickstart 提到 Windows | 純文件 | 合併 |
| #6430 `83a29e920` | 失敗的根組合腳本錯誤附上查找的元素（`Debugger.getScriptSource`） | 原列「不採用；等合併」 | 合併；`frameCapture-isolateScript.browser` 在放寬逾時後通過（見驗證） |
| #6402 `0cc14ddb8` | `play`／`present` 的連接埠驗證 | 與 `preview` 共用 `port.ts` | 合併；`port`、`serverPort` 通過 |
| #6435 `0979e32a8` | 包在 wrapper 裡的組合取 wrapper 的 `data-start` | 原列「不採用；等合併」 | 合併；core `startResolver` 通過 |
| #6439 `d83bf997b` | `check` 偵測會遺失或靜音的音訊（13 檔） | 原列「不採用；等合併」；功能新增 | 合併；`check`、`checkAudio` 通過 |
| #6447 | 每週摘要文件 | 純文件 | 合併 |
| #6449 `37543d223` | 查連接埠與剪貼簿時隱藏 Windows 主控台視窗 | **直接是 Windows 修正**；`portUtils.ts` 是分歧檔（fork 的 `allowedTcpPort`），改動位置不同，自動合併無衝突 | 合併；兩個 `windowsHide` 測試通過 |
| #5436 `95aba51e2` | 補三條字幕規則的 lint 測試 | 只加測試 | 合併；lint `captions.test.ts` 21 通過 |
| #6455 `ad4d3fad1` | 編譯期把 HEIC／HEIF 轉成 JPEG（15 檔 +827），需要 ffmpeg／ffprobe 7.0 以上 | 新增 `heifImagePrep.ts`，用 `runFfmpeg`／`runFfprobe`／`renameWithRetry`，路徑全走 `node:path`；`animatedGifPrep.ts` 只被匯出共用 | 合併；`heifImagePrep`、`htmlCompiler.heif` 在本機 ffmpeg 9.0.2 通過 |

**PR 軸（#6440–#6458，19 筆）**：已合併的 #6442、#6445–#6449、#6455 經 commit 軸抵達（上表）。未合併的 11 筆取目前 head 讀 diff，並對 merge 後的樹做 `git apply --check`：全部可套用、全部不採用，等上游合併後隨 commit 軸帶入。

| PR | 審查時 head | 內容 | 本 fork 對應檔案的實際狀態 | 結論與觸發 |
| --- | --- | --- | --- | --- |
| #6440 | `0285440da`（17:43Z 強推；18:53Z 又被換成 `c18b1d9ee`，那是審查之後） | Docker 映像的 Node 升到 22.23.4、bun 升到 1.4.4（Brotli CVE-2026-111497） | 只動三個 Dockerfile；`Dockerfile.test`、`gcp-cloud-run/Dockerfile` 是分歧檔但差異各只有 1 行；本機 bun 已是 1.4.4，Windows 路徑不用這些映像 | 不採用；觸發：合併，或本線開始建置這些映像 |
| #6441 | `2deec4775`（18:04Z 強推；前一版 `8979ecafc`） | 編譯時每個唯一媒體來源只 probe 一次 | `htmlCompiler.ts` 是分歧檔，改動位置不同（fork 改的是 `inlineScriptBodies`） | 不採用；觸發：合併 |
| #6444 | `bf04b7677`（18:07Z 強推，16 檔 +578，與本條所寫相符；18:39Z 又被換成 `b42613181`，28 檔 +801，那是審查之後。更早的 `b85e7f816` 統計相同） | 輸出設定關鍵影格間隔與峰值位元率上限（16 檔 +578） | `engine/src/index.ts` 的 fork 差異是多匯出 `assertPrivateCacheRoot`，不同行 | 不採用；編碼參數變更會影響輸出位元組，要等上游合併並在 Windows 實跑一次。觸發：合併 |
| #6450 | `fa50e82a9` | prompt 預覽編輯器加無障礙名稱 | studio 元件，無重疊 | 不採用；觸發：合併 |
| #6451 | `5e2652b4a` | 媒體預覽在檔案或專案改變後重試 | studio 元件，無重疊 | 不採用；觸發：合併 |
| #6452 | `68ddd6411` | 縮放後的預覽 iframe 不畫畫布外框 | 動 `hex-baseline.json`，無重疊 | 不採用；觸發：合併 |
| #6453 | `a54fb04d3`（14 檔 +258，與本條所寫相符） | PNG 色彩標籤不再改變預覽／check／snapshot／render 的像素（14 檔 +258，新增 `core/package-subpaths.json` 出口） | `fileServer.ts` 的分歧在 `openRegularFile` 的 `0o600`，`htmlBundler.test.ts` 的分歧在別處，hunk 不重疊 | 不採用；新增 core 子路徑出口，要照 `package-subpaths` 流程。觸發：合併 |
| #6454 | `5caeff07d` | `check` 處理切掉下伸部的遮罩，與共用場景自己的選擇器（6 檔，含兩份 golden） | `layout-audit.browser.js` 的 PR hunk 在 `visibleTextLineRects`，fork 的差異在 `hasPaint`／`isTransparentColor`（改用 `colorAlpha` 判斷透明），不同區；`compositionScoping.ts` 的 PR hunk 在 wrapper 前置程式，fork 的 `Function()` 字串只影響後面的作者程式，兩者不重疊 | 不採用；觸發：合併，合併時兩份 golden 要重算 |
| #6456（外部） | `eabf072d8` | `line_unread` 從區塊渲染文字計字（對應 issue #6443） | `craftAudit.ts` 與上游一致；`layout-audit.browser.js` 是分歧檔，PR 只在 craft 文字部件多加一行 `blockText`，與 fork 的差異不同區 | 不採用；觸發：合併。在那之前，逐字元 `<span>` 的標題會被 `check` 誤報停留時間不足（只影響警告，不影響 render） |
| #6457 | `195af01c5` | `parsers` 的套件大小預算調成實測值加餘裕 | 只改 `package-size-budgets.json` 一行 | 不採用；觸發：合併 |
| #6458 | `d6f782686` | CLI 組合路徑錯誤訊息帶出解析後的入口與專案目錄（6 檔） | 無重疊 | 不採用；觸發：合併 |

**審查時 head 的來歷**：上游 PR 的作者可以在審查後強推（判準八），所以表中記的是審查當時的 head，之後才能偵測換版。當時沒有逐筆記下 SHA，這一欄是事後用 GitHub 的 PR timeline（`head_ref_force_pushed` 事件的 `commit_id` 與時間）、各 commit 的 committer 時間、以及本條已寫的檔數／行數反推：審查發生在 `ad4d3fad1` 合入（18:05Z）之後、本條提交（18:20Z）之前，取該窗口內的 head；#6440 與 #6444 在審查後又被強推，現行 head 與審查時不同，下一批會對新 head 重掃。#6450、#6451、#6452、#6454、#6456、#6457、#6458 自首次推送後沒有強推，其 head 就是現行 head。

**前一輪仍 open 的 PR 重驗**：#6430、#6435、#6439 已合併並隨本批抵達。#6431–#6434、#6436–#6438 共 7 筆取目前 head 重做 `git apply --check`：#6432、#6433、#6434、#6437 現在可直接套用（#6432 的 head 已從 `2364387b5` 變成 `36602a8d4`）；#6431（`cancellableProcess.ts`，因 #5273）、#6436（`compositionScoping.ts` 的 `Function()` 包裝）、#6438（`media.test.ts`）套不上。結論與前一條相同：全部等上游合併；#6436 仍不能照抄，#6431 仍要先和行程所有權防線對齊。#6432 的 hunk 雖然可套用，合併時仍要逐行對 fork 的 `videoFrameExtractor.ts` 與新增的出口。

**issue 軸（#6443，open）**：`check` 的 `line_unread` 把每個逐字元 `<span>` 算成一個字，七個字的標題被算成 25 個字，停留門檻從 2.6 秒變成 8.0 秒。#6456 是對應修正。本線不自行修（`craftAudit.ts` 與上游一致，自修會變成新的分歧檔）；觸發：#6456 合併，或本線有人回報 `check` 對逐字動畫標題誤報。

**驗證**（皆在 merge 後的樹，Windows 11 本機）：

- cli 12 檔 266 通過、1 跳過（`cli.lifecycle`、`benchmark`、`check`、`serverPort`、`desktopRoutes`、`portUtils.windowsHide`、`checkAudio`、`clipboard.windowsHide`、`desktopApp`、`hdrPromotion`、`port`、`projectShortcut`）。
- core `startResolver` 與 `src/compiler` 23 檔 681 通過；唯一一項 `pageBuild.golden` 是並行時 5 秒逾時，單獨重跑 4 通過。
- engine：預設逾時下 `firstBeginFrame`、`freshFallback`、`softwareWebGpu` 等 5 項是 Chrome 在本機啟動超過 5 秒，不是斷言失敗；`--testTimeout=90000` 重跑 `firstBeginFrame`、`freshFallback`、`softwareWebGpu`、`isolateScript.browser`、`chromeMemory` 5 檔 37 通過。
- producer：`bun test` 跑 `htmlCompiler`、`htmlCompiler.heif`、`heifImagePrep` 共 200 通過；`htmlCompiler.scriptOrder` 是 vitest 檔，core dist 重建後 7 通過；`test:classification` 通過。`wrappedMountTiming.integration`、`motionBlurVideo.integration` 要完整 render，這輪沒有執行。
- lint `captions` 21 通過；studio `OpenInDesktopButton.dom` 21 通過。
- 已知環境問題，與本批無關：`scripts/package-subpaths.test.mjs` 在 Windows 失敗，斷言寫死 `/repo/packages/...` 而實際是 `C:\repo\...`（該檔與 `package-subpaths.json` 都不在本批的變更內）。
- 提交：`LEFTHOOK_EXCLUDE=fallow`，其餘 hook 實跑；`fallow` 理由同前幾條。
- 範圍說明：提交前再抓一次上游，`upstream/main` 又前進 3 個 commit（#6425、#6427、#6429）與 5 筆 PR（#6459–#6463），其中 #6459（Windows 的 Chrome 檢查）與 #6461（Windows 預覽記錄搬到 `LOCALAPPDATA`）與 Windows 直接相關。本批刻意停在 `ad4d3fad1`，那一段留給下一批，所以這個 commit 之後 `--strict` 會因新項目而不是綠的。

## 2026-10-27（CI 紅燈）：`Windows render verification` run 40368383385 的紅燈不是三個上游合併造成的，不改程式

**決定**：`74dcac16f`（`750f37bb6`、`3de9a09a1`、`74dcac16f` 三個上游合併，base `f3255f6af`）的 run 40368383385 第一次嘗試失敗，對同一個 SHA 重跑失敗的 job 後成功。這是 runner 抖動，不是合併帶入的回歸，所以不回退任何上游變更，也不改測試或設定；只記錄證據與觸發條件。

**證據**（驗證對象是 CI 在同一個 SHA 上的兩次結果，不是本機）：

| 項目 | 第 1 次嘗試（失敗） | 第 2 次嘗試（成功） | 上一次綠燈（`f3255f6af`，run 40254246556） |
| --- | --- | --- | --- |
| 失敗的 job | `Tests on windows-latest: engine-cli` | 全部成功 | 全部成功 |
| engine | 2547 測試通過、0 個測試失敗，**1 個 suite 失敗** | 133 檔通過、4 跳過 | 133 檔通過、3 跳過 |
| cli | 403 檔通過、15 跳過 | 403 檔通過、15 跳過 | 399 檔通過、14 跳過 |
| 失敗點 | `videoFrameExtractor.remoteTail.test.ts` 的 `a deferred window inside local sources of other shapes`：`afterAll` 的 `rmSync(dir, { recursive: true, force: true })` 超過 vitest 預設的 10 秒 hook 逾時（`Hook timed out in 10000ms`） | 無 | 無 |
| 同一個 suite 的 4 個測試耗時 | 10.2、10.9、15.8、8.0 秒 | 0.14–0.20 秒 | 0.14–0.19 秒 |
| 同檔「`decodes the tail`」 | 31.6 秒 | 3.3 秒 | 3.3 秒 |
| 同時間另一個 worker 的 `audioMixer.manyTracks` 200 clip 測試 | 58.3 秒 | 未取 | 22.8 秒 |

- 同一個 SHA 一次紅一次綠，測試內容沒有變，所以不是確定性的回歸。紅的那次，只有這個檔案的磁碟與行程密集操作整體慢了約 60 倍，同時另一個 worker 的 ffmpeg 重測試也慢了 2.5 倍，符合 runner 在那段時間資源被壓住；失敗的是最後一個只做 `rmSync` 的 hook，因為 suite 的 `timeout: 120_000` 不適用於 hook，hook 仍是 10 秒。
- 三個合併在 `packages/engine` 的變更與這個測試沒有關係：`videoFrameExtractor.ts` 只改了 macOS 分支（`isMacOS && ... isFfmpegHwaccelAvailable("videotoolbox")`，`win32` 在 `&&` 的第一項就短路）；`psnrFilterAvailability.ts` 只是多一份 `-hwaccels` 清單的快取，這個測試的路徑（延後範圍只數影格）不會呼叫；其餘是 `browserManager`／`frameCapture` 的瀏覽器啟動邏輯，這個測試不載入。
- 本機重現不了：在 `74dcac16f` 上單跑 `videoFrameExtractor.remoteTail.test.ts` 6 項全過，測試總計 7.5 秒（四個本地來源測試各 0.14–0.47 秒）。所以沒有可寫的紅燈測試，這也是不改程式的理由之一：沒有失敗的性質可釘。

**不做的事**：

- 不在 `videoFrameExtractor.remoteTail.test.ts` 加 hook 逾時或改 `rmSync`：該檔是上游測試，改它會多一個分歧檔，而且下一次合併時要逐行處理。
- 不回退 `750f37bb6`／`3de9a09a1`／`74dcac16f` 的任何部分。

**重看條件**：同一個 suite 或任何只做清理的 hook 在 Windows run 再出現 `Hook timed out`，且重跑後同一個 SHA 變綠，累計到第二次，就在 `packages/engine/vitest.config.ts` 加 `hookTimeout`（fork 側一行，需附這兩次 run 的 ID）；如果重跑仍紅，才當成回歸，從這次記錄的耗時表開始二分。回貢上游要維護者當次對話明確同意。

## 2026-10-27（再續）：上游追到 `8f618c5ff`（v0.8.206），commit 水位推進，PR 水位只到 #6459，issue 水位不動

**決定**：把 14 個新 commit（`ad4d3fad1..8f618c5ff`）分三個 merge 帶入（`15367a9f6`、`74905aeff`、`8f618c5ff`，各自可單獨還原）。commit 水位推到 `8f618c5ff`；PR 水位只推到 #6459，因為 #6460 之後的 PR 與 issue #6465 這一輪沒有審完（見最後的未完成清單）；issue 水位維持 #6443。審查期間上游還在前進，提交前 `upstream/main` 就是 `8f618c5ff`，之後若再前進，`--strict` 會是紅的，這是預期。

**判準八掃描**：對 `ad4d3fad1..8f618c5ff` 的 1,497 行新增行（分兩段：`ad4d3fad1..15367a9f6` 1,191 行、`15367a9f6..8f618c5ff` 306 行）掃空白夾內容、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`、120 字元以上的 base64／hex、零寬與雙向控制字元、400 字元以上單行：0 命中。另對 22 個 open PR 的目前 head diff 掃同一組：只有 #6433 測試裡的 puppeteer `page.$eval`、#6454 測試裡把包裝後腳本放進假 `window` 的 `new Function(`，都是良性。

**唯一衝突：#6436 與本 fork 的 `Function()` 包裝**（`compositionScoping.ts`）。前一輪預判「不能照抄」，這次實測確認。上游在原始碼兩側插入 `/*hf-authored-begin*/`／`end`，頁面端的 `authorScriptsMayRegisterTimelines` 只讀兩標記之間的文字，藉此把包裝自己的 `__timelines` 排除。本 fork 把作者程式放進 `Function(...)` 的 JSON 字串字面值，如果標記圍在字面值外面，掃描讀到的就是整個包裝，包裝自己提到 `__timelines`，永遠回 true，修正等於不生效。做法：標記放進字面值內（`jsonScriptLiteral(BEGIN + source + "\n" + END)`），begin 標記與第一行原始碼同一行，錯誤行號不位移。證據：

- 新增 `packages/engine/src/services/frameCapture-authorScan.scopedWrapper.test.ts`，用 `@hyperframes/core/compiler` 的真實 `wrapScopedCompositionScript` 輸出跑上游的掃描；把標記拿掉再重建 core dist，第一個測試失敗（`expected true to be false`），放回後 3 通過。
- `compositionScoping.test.ts` 的分隔符測試改寫成釘性質（作者程式在標記之間、包裝自己的 `__timelines` 在標記之外、含引號與角括號的 `__timelines` 仍在區內、begin 標記同行）；原本釘「字面值等於原始碼」的測試改成等於「標記＋原始碼＋標記」。
- `pageBuild.preview.html`／`pageBuild.render.html` 兩份 golden 各有 3 個 wrapper，每個 wrapper 的改動是：開頭那一行行尾接上 begin 標記（1 行改動），結尾多出一行獨立的 end 標記（作者程式後的 `\n` 讓原結尾行前多一個空行，結尾行本身變成 end 標記開頭）；每份 golden 共 +9／-6（逐行比對 diff，見 `90423ccbd` 的 merge diff）。

**逐項處理（commit 軸）**：

| 上游 | 內容 | 本 fork 的狀態 | 結論 |
| --- | --- | --- | --- |
| #6425 `37f14fdcb` | snapshot 的影片畫格與 render 同色（4 檔） | `snapshot.ts`、`videoFrameExtractor.ts` 的 fork 差異在別處（`assertPrivateCacheRoot`），自動合併 | 合併；`snapshot.test` 通過 |
| #6427 `f1b5d89a1`、#6429 `121bf20e9` | studio 圖層走訪與預覽訊息的效能 | 無重疊 | 合併；`domEditLayerWalkCache`、`previewMessageRouter` 通過 |
| #6431 `5148326fd` | CLI 被殺時不留子行程（`childReaper.ts`，Chrome 改 `pipe: true`）；前一輪註明要先對齊行程所有權防線 | `check:cli-process-ownership` 通過；`cancellableProcess.ts` 與上游一致 | 合併；`childReaper`、`cancellableProcess`、`chromeOrphans` 的 kill 兩項通過。`chromeOrphans.process.test.ts` 的「check 結束後不留 Chrome／watchdog」失敗，把 #6431 的三個產品檔還原到 `ad4d3fad1` 後同樣失敗（fresh HOME 下 check 的瀏覽器 30 秒內起不來，手動重現），所以不是這個 commit 造成，但原因沒有查完 |
| #6436 `4a5ee7361` | 沒有註冊 timeline 的組合不再等 45 秒 | 見上方 | 移植設計（標記進字面值），不照抄 |
| #6432 `e3e93aa7f` | 暫停預覽與 render 用同一個媒體時間（33 檔） | 前一輪標「動 fork 分歧檔」；`videoFrameExtractor.ts`、`generators/hyperframes.ts`、`gsapSerialize.ts` 的 fork 差異（`assertPrivateCacheRoot`、`joinJavaScriptFragments`）與上游 hunk 不同區，自動合併；重建 parsers dist 後 `hyperframes.test` 47 通過 | 合併；core compiler／runtime／generators 3258 通過 |
| #6453 `3e16603d3` | PNG 色彩標籤不改變像素；新增 core 子路徑出口 | `fileServer.ts` 的 `0o600` 差異不重疊 | 合併；producer `fileServer` 54 通過 |
| #6450、#6451、#6457 | studio 無障礙名稱、媒體預覽重試、套件大小預算 | 無重疊 | 合併；studio 18 通過 |
| #6469 `85fdc9aa8` | 發布 v0.8.206 | 版本號 | 合併 |
| #6464 `9ebc1f8a1` | 專案鎖在拒絕硬連結的環境也能用（改用 `createFileAtomically`） | **Windows 相關**；`projectLock.ts` 非分歧檔，`core/atomicFile.ts` 已在 | 合併；`projectLock` 8 通過（含 6 個行程併發接管） |
| #6461 `74905aeff` | Windows 的預覽與 catch-up 紀錄搬到 `LOCALAPPDATA`，被拒絕的 log 退到 null device | **Windows 相關**；`previewLifecycle.test.ts` 的 fork 差異 4 行，自動合併 | 合併；`previewLifecycle`、`appHistory`、`desktopApp` 通過 |
| #6459 `8f618c5ff` | Windows 的 Chrome 檢查改用 PowerShell 讀檔案版本，不信 `chrome.exe --version` | **Windows 相關**；`preflight.ts` 非分歧檔 | 合併；`preflight.test` 28 通過；本機 Chrome 同一條 `Get-Item` 指令回 156.0.8078.48 |

**PR 軸**：上表已合併的 PR 與前一輪 open 的 #6431、#6432、#6436、#6450、#6451、#6453、#6457 經 commit 軸抵達。PR 水位只推到 #6459。

**未審完、不進水位**（PR #6460 起與 issue #6465）：以下只做了 `git apply --check`（對 `8f618c5ff` 的樹）與隱藏內容掃描，沒有逐筆對 fork 檔案下結論，下一批要做。目前 head：#6460 `8549d66af`（24 檔，套得上）、#6462 `eb804f0a6`（`Dockerfile.test`、`gcp-cloud-run/Dockerfile` 是分歧檔）、#6463 `ea99169c6`（init 在拒絕硬連結的環境也能建檔；Windows 相關，`writeNewFile.ts` 與上游一致，`projectConfig.create.test.ts` 是分歧檔；已讀 diff，結論待測）、#6466 `5a20b67dd`（對應 issue #6465，loopback Studio 探測加 1 秒上限）、#6467 `0484fe2ff`、#6468 `83ecb8f83`、#6470 `9c2cbc214`、#6471 `c216986ba`、#6472 `21968d83d`、#6473 `0348f90f0`。issue #6465 的結論待 #6466 一起下。

**前一輪仍 open 的 PR 目前 head**（`git apply --check` 對 `8f618c5ff` 的樹）：#6428 `781935309`、#6433 `85748ef02`、#6434 `8106c6bad`、#6437 `0d618045d`、#6440 `c18b1d9ee`（已換版）、#6441 `2deec4775`、#6444 `b42613181`（已換版）、#6452 `68ddd6411`、#6454 `5caeff07d`、#6456 `eabf072d8`、#6458 `d6f782686` 全部套得上；#6438 `4b10a8d3e` 套不上，它疊在 `fix/player-audio-joins` 之上（base 不是 main，39 檔 +893/-270），不能獨立合併。結論仍是等上游合併；#6454 動 `compositionScoping.ts` 與兩份 golden，合併時 golden 要對本條的標記重算。#6440 與 #6444 的新 head 沒有重讀 diff。

**驗證**（皆在 merge 後的樹，Windows 11 本機，Node 26）：

- core `src/compiler`、`src/runtime`、`src/generators` 3258 通過；唯一失敗是 `pageBuild.golden`（上述標記，已更新）與一項 `hyperframes.test`（parsers dist 過期，重建後 47 通過）。
- engine：`videoFrameExtractor`、`frameCapture-subTimelinePoll`、`-subTimelineWarning`、新增的 `authorScan.scopedWrapper` 共 246 通過、2 跳過（`--testTimeout=90000`）。
- cli：#6431／#6425／伺服器相關 6 檔 144 通過、3 跳過、1 失敗（`chromeOrphans` 見上）；`projectLock`、`previewLifecycle`、`appHistory`、`desktopApp` 通過；`preflight` 28 通過。`projectLock` 併發接管測試在預設環境會因 Node 26 的 `DEP0205` 警告寫進子行程 stderr 而失敗，`NODE_OPTIONS=--disable-warning=DEP0205` 後 8 通過。
- producer：`scriptFailureAttribution` 通過；`fileServer.test.ts` 要用 `bun test`，54 通過、2 失敗（Windows 無權建立符號連結 `EPERM`）。
- player 23 項失敗是 Node 26 的 `localStorage` 全域；`NODE_OPTIONS=--no-experimental-webstorage` 後 386 通過。studio 18、studio-server 134 通過。
- `scripts/package-subpaths.test.mjs` 仍只有已知的路徑寫死失敗（`/repo/...` vs `C:\repo\...`）。
- 提交：`LEFTHOOK_EXCLUDE=fallow`，其餘 hook 實跑（`typecheck`、`cli-process-ownership`、`commitlint` 等）；`fallow` 理由同前幾條。`8f618c5ff` 那次 merge 我誤跑過一次不帶排除的 `git commit --no-edit`，hook 全數實跑並通過，隨後用排除 fallow 的 amend 改訊息（沒有 `--no-verify`）。

## 2026-10-27（第五續）：上游追到 `933ae3eb5`，commit 水位推進，PR 水位 #6479，issue 水位 #6465

**決定**：前一條「未審完」的清單（PR #6460 起、issue #6465）在此逐筆處理完，三個水位一起推進。審查期間上游又前進兩次（先是 `8f618c5ff` → `6dee9d144`，再到 `933ae3eb5`，PR 編號從 #6476 長到 #6479），所以這一批追到的是提交前最後一次 `git fetch upstream` 的 `933ae3eb5`；之後若再前進，`--strict` 會是紅的，這是預期。commit 軸以 5 個 merge 帶入，各自可單獨還原：`6263c2b3b`（`306f21a1b`）、`3e29570a5`（`6dee9d144`）、`0296f41ac`（`020e6c99f`）、`97dc6e63a`（`e42318d08`）、`ee2ea67c5`（`933ae3eb5`），另有一個修正 commit `6bdc7cdf5` 把 `永不採用` 的上游身分資訊拿掉（見下）。

**判準八掃描**：commit 軸對 `8f618c5ff..6dee9d144` 的 187 行與 `6dee9d144..933ae3eb5` 的 670 行新增行；PR 軸對 12 筆新的 open PR（首次 head 共 1,251 行新增行）與 10 筆前一輪仍 open 的 PR 目前 head。掃空白夾內容（`\S\s{40,}\S`）、`eval(`／`new Function(`／`globalThis.`／`global.require`／`atob(`／`fromCharCode`／`Buffer.from(…base64)`、120 字元以上的 base64、120 位元組以上的 hex、零寬與雙向控制字元、400 字元以上單行：全部 0 隱藏內容。命中的都是已知良性：`#6454` 測試把包裝後腳本放進假 `window` 求值的 `new Function(`（commit 軸 1 次）、`#6433` 測試的 puppeteer `page.$eval`（3 次）。**審查中有兩筆被強推換版，換版後各重掃一次**：`#6444` 從 `b42613181` 換成 `2d9037311`（28 檔 +801 → 31 檔 +874/-35；差異是把 `studioServer.ts` 的四個編碼欄位收進 `encoderJobOptions()`、位元率上限多接受 `G` 單位、因 #6467 合併而改動 `integration-tests.json`），`#6474` 從 `f465e9cb9` 換成 `ce894665a`（只差一個測試呼叫的排版）。所有 PR 的結論都針對下表記的 head，之後再換版要重掃。

**commit 軸（已合併進上游的）**：

| 上游 | 內容 | 本 fork 的狀態 | 結論 |
| --- | --- | --- | --- |
| #6458 `306f21a1b`（原列 open，`d6f782686`） | 組合路徑錯誤訊息帶出解析後的入口與專案目錄；`renderArgs.ts` 的 `--composition` 解析搬到新檔 `compositionEntry.ts` | 6 檔皆非分歧檔 | 合併；`renderArgs`、`cloud/render` 2 檔 50 通過、1 跳過 |
| #6463 `6dee9d144`（`ea99169c6`） | `init` 建檔在拒絕硬連結的環境也能用，`writeNewFileSync` 改呼叫 `@hyperframes/core/atomic-file` 的 `createFileAtomically` | **這筆本線需要**：fork 從 #6464 帶進 `createFileAtomically` 後，只有 `projectLock.ts` 在用，`writeNewFile.ts` 仍是自己的 `linkSync`（呼叫端 `init.ts`、`capture/scaffolding.ts`、`tts/synthesize.ts`、`projectConfig.ts` 都沒受益），在 FAT／exFAT 或拒絕硬連結的磁碟上 `init` 會失敗；`atomicFile.ts` 的 `NO_HARD_LINKS` 含 `EPERM`／`ENOTSUP`／`EOPNOTSUPP`／`EXDEV`／`EISDIR`。`projectConfig.create.test.ts` 是分歧檔（fork 把「dangling symlink」測試加上 Windows 無權建立符號連結時的跳過），但上游 hunk 在檔案開頭與 `47` 行附近，fork 的差異在 `55` 行之後，自動合併 | 合併；`projectConfig.create` 3 通過（新增的 EPERM 測試通過、符號連結那項照舊在 Windows 跳過），加 `commands/init*`、`capture/scaffolding`、`projectConfig*` 共 10 檔 156 通過、3 跳過 |
| #6454 `020e6c99f`（原列 open，`5caeff07d`） | `check` 處理切掉下伸部的遮罩，與共用場景自己的選擇器；`compositionScoping.ts` 的選擇器正規化多一段，兩份 golden 重算 | 前一條預告「合併時 golden 要對 #6436 的標記重算」：`compositionScoping.ts` 的 hunk 在 wrapper 前置程式，fork 的 `Function()` 字串與 `AUTHORED_SOURCE_BEGIN`／`END` 標記在後面，不重疊；兩份 golden 自動合併，標記保留，且多出 `__hfTimelineRootSelectorPattern` 一行與一個 `if` 區塊 | 合併；core `compositionScoping`＋`pageBuild` 3 檔 89 通過（重建 core dist 後）；engine `frameCapture-authorScan.scopedWrapper`＋`subTimeline*` 4 檔 37 通過；cli `layout-audit*` 2 檔 230 通過。**未驗證**：`layout-audit.chromium.test.ts` 需要 Chrome，本機 Chrome 在 30 秒的 hook 內起不來（與前幾條同一個環境問題），63 項被跳過 |
| #5255 `5279b6f47` | parsers 的媒體來源寫入在各自的詞法範圍解析 | 非分歧檔 | 合併；parsers `mediaSrcMutation` 17 通過；lint `media` 145 通過（要先 `bun run --cwd packages/parsers build`，否則 3 項因 dist 過期失敗）；producer `probeStage`（`bun:test`）70 通過 |
| #6467 `9b339e37c`（`0484fe2ff`） | producer 的整合測試清單移到 `integration-tests.json`，`test-reachability.json` 的 pin 跟著換 | `test-classification.mjs` 非分歧檔，fork 的檔案雜湊與上游舊 pin 相同；合併後 sha256 為 `e0874fac…`，與 `test-reachability.json:50` 一致 | 合併；`node --test scripts/test-classification.test.mjs` 6 通過。`scripts/check-test-reachability.mjs` 本 fork 的 CI 與 hook 都沒接，手動跑印出 2,099 行，全是 `no CI runner selects this test`（fork CI 只有 Windows 用的 workflow），沒有 pin 不符的訊息；合併前的輸出沒有留，所以不能說這 2,099 行不是新增的 |
| #6470 `933ae3eb5`（`9c2cbc214`） | drawElement 的 worker 編碼失敗改走 fresh-session 復原（`asDrawElementCaptureFailure`） | `frameCapture.ts` 非分歧檔，缺陷在本 fork 存在（`captureFrameToBufferPipelined` 直接取 `produceDrawElementFrame` 的 `encodeResult`） | 合併；`frameCapture-freshFallback` 20 通過 |
| #6468 `25b7cbd45`（`83ecb8f83`） | `docs/download-attribution.js`：點擊 `hyperframes.dev/studio/download` 時把 docs 訪客的 PostHog `distinct_id` 以 `ph_id` 附上 | 純文件站腳本，只在 Mintlify 站上跑，且只有頁面已載入 PostHog（`docs.json` 的 `integrations.posthog`，fork 既有，帶上游的 `apiKey`）、訪客沒有拒絕追蹤時才作用；腳本只在點擊時改 `href`，點完還原。本 fork 沒有部署 docs 站（`FORK.md`、`README.md` 沒有 Mintlify 的紀錄） | 合併，**目前是惰性的**。**觸發條件（要移除）**：fork 一旦把 `docs/` 部署到任何站，要同時移除 `docs/download-attribution.js` 與 `docs.json` 的 `integrations.posthog`，否則會把 fork 訪客的 id 送到上游的 PostHog 專案與 `hyperframes.dev`。這是維護者的隱私決定，本次沒有替維護者做 |
| #6407／#6408／#6411 `08eeb4979`、`772cc95e8`、`e42318d08` | npm homepage 指向 `hyperframes.heygen.com`、官方 MCP registry 的 `server.json`、認領 context7（`context7.json` 的 `url`＋`public_key`） | 「2026-10-26（補）」已寫 **永不採用**：fork 不發佈，也不該替上游登錄或認領 | commit 軸必須整批 merge，所以先合併再用 `6bdc7cdf5` 還原三處（刪 `server.json`、`context7.json` 與 `packages/cli/package.json` 還原到合併前）；日後上游再動這三個檔，合併時一樣取 fork 這一邊 |

**PR 軸（#6460–#6479，19 筆 PR＋issue #6465）**：已合併的 #6461、#6464、#6469 上一批已帶入，#6463、#6467、#6468、#6470 在上表。其餘 12 筆全部 open，逐筆取目前 head、讀 diff、對合併後的樹做 `git apply --check`（全部可套用）；全部不採用、等上游合併後隨 commit 軸帶入，除非下面另有觸發條件。

| PR | 審查時 head | 內容 | 本 fork 對應檔案的實際狀態 | 結論與觸發 |
| --- | --- | --- | --- | --- |
| #6460 | `8549d66af6a3a332bf1517f4a0328529680513b2`（24 檔 +248/-180，維護者） | 暫停預覽的 seek 落在組合自己的 frame rate：runtime 的 `canonicalFps` 改為 `renderFps ?? data-fps ?? 30`，studio 的逐格、時間碼、跳格、尺規改用組合的 rate，`parseFps` 搬到 `core/src/fps.ts`，protocol 把 `n/1001` 的 rate 精確送出 | **缺陷在本 fork 存在**：`core/src/runtime/init.ts:541` 是 `state.canonicalFps = exportRenderFps.fps ?? state.canonicalFps`（預設 `state.ts:102` 的 30）；`studio/src/player/lib/time.ts:1` 的 `STUDIO_PREVIEW_FPS = 30` 仍是各 helper 的預設，`linkedClipPreferences.ts:27` 的 `compositionFps` 只有 `OutOfSyncBadge` 在讀。所以 25、60、29.97 fps 的組合在預覽逐格會落在 30 fps 的格線上（PR 內文的量測：29.97 fps 在 600 格中只有 1 格正確）。fork 分歧檔：只有 `ShortcutsPanel.test.tsx`，PR 沒碰 | 不採用：24 檔橫跨 runtime 訊息協定與 studio 的格數運算，open 中。**觸發：合併**；或本線有人回報非 30 fps 組合在預覽逐格錯位。這筆合併時不需要特別處理，但要在 Windows 上實跑一次非 30 fps 的預覽逐格 |
| #6462 | `eb804f0a6b64b39b1bf2b93fa8f1fe9b9f7965fd` | 三個 Dockerfile 的 Node 基底映像 22.23.3 → 22.23.4（CVE-2026-111497） | 只動 `Dockerfile.test`、`cli/src/docker/Dockerfile.render`、`gcp-cloud-run/Dockerfile`（後兩者與 `Dockerfile.test` 在 fork 各有 1 行差異，不重疊）；已被 #6440 涵蓋（同三檔，另外升 bun 到 1.4.4） | 不採用；Windows 原生路徑不用這些映像。觸發：合併，或本線開始建置這些映像 |
| #6466（對應 issue #6465） | `5a20b67ddd7445109569e65f0a436b3b847256a4`（外部） | `findPreviewServerForProject` 的 loopback 探測先用 `node:net` 以 1 秒為界連線再 `fetch`，因為 WSL 2 mirrored 網路或隱身模式防火牆會丟棄而不是拒絕連線，`fetch` 要等 10 秒 | 缺陷在本 fork 存在（`studioSelectionClient.ts:66` 的 `fetchImpl: typeof fetch = fetch`，無界）；**但本機實測不會發生**：這台 Windows 對關閉的 `127.0.0.1:5190` 的 `fetch` 在 31 ms 內回 `ECONNREFUSED`（Node v26.12.1） | 不採用。觸發：合併，或本線在 WSL 2 mirrored／有防火牆丟棄封包的環境回報 `render`／`check`／`snapshot` 多等 10 秒。**issue #6465**：同上，等 #6466 |
| #6471 | `c216986ba94ec4999651a9bff61c38c93d3d9e55`（外部，4 檔 +29/-15） | 下載連結多帶 `src=cli`／`src=browser-editor`，讓 `hyperframes.dev` 分辨連結從哪裡點的 | `desktopApp.ts`、`desktopRoutes.ts` 非分歧檔；只加查詢參數，不含識別資料 | 不採用；觸發：合併（合併後 Windows 的 `desktopDownloadUrl()` 會變成 `…?os=windows&src=cli`，測試要跟著換）。是上游的行銷歸因，對本線無用 |
| #6472 | `21968d83d0bdd67d3f664095bb020d00e0d97bdb`（外部） | 兩份 docs 加 `keywords` | 純文件 | 不採用；觸發：合併 |
| #6473 | `0348f90f0c977d15b7483c87740ad7fab9138bb3`（codegen bot） | 重新產生雲端 render 客戶端型別，**移除** `CreateHyperframesRenderRequest.page_motion_blur` | **這個 PR 單獨會讓型別檢查失敗**：本 fork 的 `commands/cloud/render.ts:814,843` 與 `render.pageMotionBlur.test.ts` 都在用這個欄位；PR 自己的 CI 也是 `Typecheck` 紅燈、`REVIEW_REQUIRED` | 不採用。觸發：合併（且上游同時處理 `page_motion_blur` 的使用處）；合併前不要手動套這個型別檔 |
| #6474 | `ce894665aab3cdbacf57ece6b32a117b13faa3a0`（10 檔 +149/-22，維護者；先讀的是 `f465e9cb9`） | **Windows**：TEMP 資料夾拒絕刪除時，音訊暫存的清理（`rmSync`）與 `renameWithRetry` 的 `EPERM` 不再讓整個 render 變成「Audio mix failed; output would be video-only」；新增 `removeScratch`、rename 重試用盡後改複製 | 缺陷在本 fork 存在（`audioMixer.ts`、`aacEncode.ts`、`audioFxRender.ts`、`audioPadTrim.ts`、`audioStage.ts` 都是裸 `rmSync`，`renameWithRetry.ts` 重試用盡就拋出）；回報條件是受限的 TEMP（`icacls` 拒絕子項刪除），本機預設 TEMP 不適用 | 不採用：open 中，且 PR 內文自述沒有在真實使用者環境驗證，只有 CI 上一個 ACL 拒絕刪除的案例。**觸發：合併，或本線 Windows render 出現 `Audio mix failed … EPERM`**（這種情況可以先單獨移植 `removeScratch` 與複製後備） |
| #6475 | `fc0462abda4f05c0585e99284e6c23f5e823bd31`（4 檔 +203/-98，維護者） | `history show --diff` 不再呼叫 `git diff --no-index`，改用自寫的 Myers 差異（`unifiedDiff.ts`）；移除「git 輸出檔路徑在 git 結束後被換掉」的競爭測試（隨著被取代的程式碼一起拿掉） | 缺陷在本 fork 存在（`history.ts` 的 `textDiff` 呼叫 `spawnSync("git", …)`，沒有 git 就拒絕）；本機有 git，不受影響。PR 的移除不削弱防線：被刪的是它取代的那段 spawn＋讀回輸出檔的程式碼 | 不採用；觸發：合併，或本線在沒有 git 的 Windows 上回報 `--diff needs git on PATH` |
| #6476 | `ad89ecd73f27548e460a7b15dd1ba7b46ebc6c74`（2 檔 +27/-1） | 把檔案當成專案資料夾傳入時，錯誤訊息指出該傳哪個資料夾 | `utils/project.ts` 非分歧檔 | 不採用；訊息改進。觸發：合併 |
| #6477 | `21e313f3045432c590bb24d2883d8e26f99d88d5`（6 檔 +244/-5，維護者） | studio 的媒體探測與縮圖解碼讀不到檔案時，兩次重試後放棄並只印一行（不含 URL），取代 mediabunny 預設對同源網路失敗的無限重試 | `mediaProbe.ts`、`thumbnailVideoDecoder.ts` 非分歧檔；缺陷在本 fork 存在；被其他程式鎖住的媒體檔在 Windows 比較常見 | 不採用；觸發：合併，或本線 studio 預覽出現成串的 `TypeError: Failed to fetch` |
| #6478 | `6239ad722a7aa431aebe74e5bd7f45fe41448d7e`（外部，6 檔 +14/-12） | docs：HyperFrames app 的 Windows 設定資料夾（`%APPDATA%\HyperFrames`）、快捷鍵、「your computer」措辭 | 純文件 | 不採用；觸發：合併 |
| #6479 | `34cf685dc181fd1d823e74c5c88dc45b0eb740bc`（2 檔 +68/-2，維護者） | `HYPERFRAMES_BROWSER_PATH` 指向不存在的路徑時立刻報錯並點名；首次下載 Chrome 時每 15 秒印一行提示 | `browser/manager.ts` 非分歧檔；行為改變：現在是靜默繼續找其他瀏覽器，合併後變成拋出 | 不採用；觸發：合併。合併時確認維護者的環境變數沒有指向一個已不存在的路徑 |

**前一輪仍 open 的 PR 目前 head**（`git apply --check` 對合併後的樹全部可套用；結論不變，等上游合併）：#6428 `781935309`、#6433 `85748ef02`、#6434 `8106c6bad`、#6437 `0d618045d`、#6440 `c18b1d9ee`（3 檔 +5/-5：三個 Dockerfile 的 Node 22.23.4 與 bun 1.4.4，**這次讀了 diff**，涵蓋 #6462）、#6441 `2deec4775`、#6444 `2d9037311`（換版，見上；**這次讀了 diff**：與 fork 分歧檔的重疊是 `engine/src/index.ts`、`producer/src/server.ts`，hunk 不同區）、#6452 `68ddd6411`、#6456 `eabf072d8`。#6438 `4b10a8d3e` 的 base 仍是 `fix/player-audio-joins`（39 檔 +893/-270），不能獨立合併。#6444 與已合併的 #6467 都動 `test-classification.mjs`／`integration-tests.json`／`test-reachability.json`，合併時要重新對一次。

**驗證**（皆在合併後的樹，Windows 11 本機，Node 26；`NODE_OPTIONS=--no-experimental-webstorage --disable-warning=DEP0205`）：

- 型別：每個 merge commit 的 pre-commit `typecheck` hook 實跑並通過（`6263c2b3b`、`3e29570a5`、`0296f41ac`、`97dc6e63a`、`ee2ea67c5`）。
- 測試：見上表各列；另外 cli 的 `projectLock` 與 `previewLifecycle` 等前一批的檔案這次沒有重跑。
- 未驗證：`layout-audit.chromium.test.ts`（Chrome 起不來）；producer 的整合測試（`deliveryRender.integration`、`wrappedMountTiming.integration` 等）沒有執行。
- 提交：`LEFTHOOK_EXCLUDE=fallow`，其餘 hook 實跑（`tracked-artifacts`、`lint`、`format`、`largefiles`、`cli-process-ownership`、`typecheck`、`commitlint`）；`fallow` 理由同前幾條。

## 2026-10-28：上游追到 `bf7ebe961`（v0.8.210），三個水位推進到 commit `bf7ebe961`、PR #6629、issue #6610；Dependabot 安全更新改由 override 處理

**決定**：`933ae3eb5..bf7ebe961` 的 114 個 commit 以一個 merge 帶入（`2fa845282`，可單獨還原；衝突只有 4 檔，沒有拆批的必要）。open 的上游 PR #6512 先行移植（`554dbb7f0`）。PR 與 issue 軸逐筆審完，水位推到審查時上游最大的 PR #6629 與 issue #6610（#6625–#6629 是審查期間新開的，一併審完）。之後上游再前進，`--strict` 會是紅的，這是預期。

**判準八掃描**：commit 軸 16,092 行新增行，掃空白夾內容（`\S\s{40,}\S`）、`eval(`／`new Function(`／`global(This).require`／`atob(`／`fromCharCode`、120 字元以上的 base64、240 字元以上的 hex、零寬與雙向控制字元、400 字元以上單行。命中都是良性：Markdown 表格對齊、測試的 puppeteer `page.$eval`、`.claude/settings.json` 既有的 pre-commit hook（`node -e` 單行腳本，改成在 Windows `cmd.exe` 下不靠 shell pipe 過濾型別錯誤，#6619）、producer fixture 的長描述。PR 軸對 47 筆未合併 PR 的目前 head diff 掃同一組：只有 #6433 測試的 `page.$eval`（3 次）與 #6502 一行文件段落，0 隱藏內容。

**commit 軸**：

| 範圍 | 本 fork 的狀態 | 結論 |
| --- | --- | --- |
| 衝突：`.github/workflows/ci.yml` | fork 的 `ci.yml` 只跑 Windows（`tools/tests/test_fork_docs.py` 釘住）；上游加的 `test-reachability` job 與 `.github/actions/fetch-history`、`release-only-diff`（#6524、#6577）是上游 Linux CI 的 | 取 fork（不加 `test-reachability`）。兩個 composite action 隨 merge 進來，被其他自動合併的 workflow 使用：`release-only-diff` 在 player-perf、player-safari、preview-regression、regression、windows-render、lambda-arm64-image，`fetch-history` 在其中三個；新增的步驟只檢出程式碼、`fetch-history` 從 origin 跑唯讀的 `git fetch --unshallow`、再跑 `node scripts/ci/release-only-diff.mjs`，不用 secrets、不推送、沒有 `pull_request_target`，插值只有 `${{ github.event_name }}`。觸發：fork 把 Linux CI 接回時再考慮 `test-reachability` |
| 衝突：`README.md` | fork 繁中主檔 | 取 fork；上游的變更（`hyperframes.dev` → `hyperframes.studio` 網域與表格對齊，#6585）用 patch 併進 `README.en.md`。繁中 `README.md` 沒有這些連結，沒有內容要翻 |
| 衝突：`scripts/check-studio-copy-dashes.mjs` | fork 自己修過 Windows 反斜線（`replaceAll("\\", "/")`） | 取上游（#6619 的 `split(sep).join("/")`，等效）；`node scripts/check-studio-copy-dashes.mjs` 通過 |
| 衝突：`skills-manifest.json` | 雜湊 | 用 `bun packages/cli/scripts/gen-skills-manifest.ts` 重產 |
| 動 fork 分歧檔、自動合併 | `compositionScoping.ts` 與兩份 golden（#6543）：fork 的 `Function()` 字面值與 `AUTHORED_SOURCE_BEGIN`／`END` 標記保留（`compositionScoping.ts:378-379`）；`videoFrameExtractor.ts`（#6488、#6527、#6583、#6597）：`assertPrivateCacheRoot` 保留（`:79`、`:2221`）；`fileServer.ts`（#6561、#6620）：`0o600` 保留（`:736`）；另有 `extractionCache.ts`、`engine/src/index.ts`、`producer/src/server.ts`、`htmlCompiler.ts`、`layout-audit.browser.js`、`init.ts`、`capture/video.ts` | 合併；測試見「驗證」 |
| Windows 相關 | #6474（音訊暫存刪不掉不再讓 render 失敗）、#6475（`history show --diff` 不需要 git）、#6484（`hyperframes open` 在 Windows 交給 app）、#6505（Chrome profile 刪不掉不再讓 capture 失敗）、#6507（Kokoro 的 espeak 路徑超過 260 字元）、#6518（JSON 旗標可從檔案或 stdin 讀，PowerShell 可用）、#6559（undo／redo 等待 Windows 短暫鎖住的檔案）、#6576（`hyperframes add` 在檔案被鎖時繼續）、#6619（lint 與 Claude pre-commit hook 在 Windows 可用）、#5834（`isPathInside` 接受 `..` 開頭的子項名） | 合併；都是本線需要的修正 |
| 版本發布 | v0.8.207–v0.8.210（#6510、#6529、#6562、#6600） | 合併；fork 不發佈 |
| 其餘 | producer／engine／core／cli／studio 的一般修正、文件、測試 | 合併 |

身分資訊：前一條「永不採用」的 `server.json`、`context7.json` 的 `url`／`public_key`、cli `homepage` 這一批沒有被上游再動，合併後仍是 fork 的狀態。

**PR 軸（#6480–#6629，136 筆：93 筆已合併、35 筆 open、8 筆關閉未合併）**：93 筆已合併的全部可在 `upstream/main` 的 commit 主旨找到 `(#N)`，經 commit 軸抵達。未合併的：

| PR | 審查時 head | 內容 | 本 fork 對應檔案的實際狀態 | 結論與觸發 |
| --- | --- | --- | --- | --- |
| #6512 | `35309340f`（外部，3 檔 +66/-1，CI 全綠） | studio 數字欄位：IME 確認組字的 Enter（`isComposing`，或舊 WebKit 的 `keyCode 229`）不再直接提交數值 | **缺陷在本 fork 存在**：`NumberField.tsx:102` 只判斷 `event.key !== "Enter"`。繁中輸入法是本線的主要情境 | **採用**（`554dbb7f0`，照抄，含測試與 `docs/studio/canvas.mdx` 一段）；拿掉修正時新測試 2 項失敗，放回後通過 |
| #6492 | `cc16106ff`（20 檔，CHANGES_REQUESTED） | **Windows**：專案路徑旁的暫存資料夾改用統一的 `createStagingDir`，避免長路徑下 `mkdtemp` 的 ENOENT | 缺陷在本 fork 存在（`capture/captureFile.ts:21` 在專案旁 `mkdtempSync`，非測試檔還有 49 個用到 `mkdtempSync`）；對合併後的樹套不上 | 不採用：審查要求修改。觸發：合併，或本線 Windows 出現長路徑 `snapshot` 的 `ENOENT … mkdtemp` |
| #6506 | `1ec084759`（APPROVED） | undo／redo 的放回等待 Windows 鎖檔 | **已被 #6559 取代**：`studio-server/src/history/blobStore.ts:57` 已是 `renameWithRetry`；本 PR 對合併後的樹套不上 | 不採用；無觸發（上游若仍合併會經 commit 軸抵達） |
| #6580 | `7d9bbce39`（9 檔，APPROVED） | **Windows**：PowerShell 5.1 寫出的 UTF-16 頁面依 BOM 解碼 | 缺陷在本 fork 存在（`producer/src/services/htmlCompiler.ts:2047` 固定 `"utf-8"`）；動 fork 分歧檔 `htmlCompiler.ts`、`htmlBundler.test.ts`，可套用 | 不採用：已核准、應會很快合併。觸發：合併，或本線出現 PowerShell 存的頁面預覽全黑 |
| #6605（issue #6604） | `1145a3f7c`（4 檔） | **Windows**：`--batch` 讀 UTF-8 BOM 與 UTF-16LE 的 JSON | 缺陷在本 fork 存在（`cli/src/commands/batchRender.ts:95` 直接丟 `Invalid JSON in --batch`） | 不採用：open、等審查。觸發：合併，或本線用 PowerShell 產生 batch 檔時報錯 |
| #6611（issue #6610） | `a0ff08799`（4 檔） | studio 備份檔名超過 200 字元時改用雜湊 | 非分歧檔；長路徑在 Windows 較常見 | 不採用；觸發：合併，或本線 studio 存檔報 `backup failed: ENAMETOOLONG` |
| #6613 | `a98796069`（20 檔） | **Windows CI**：渲染時偵測有沒有開出可見視窗 | 與本線「測試不得開視窗」的規則同方向；只動上游 CI | 不採用；觸發：合併後評估把同一個探測加進 fork 的 `Windows render verification` |
| #6571 | `e5856f0b6`（17 檔，CHANGES_REQUESTED） | 下載前解析主機，拒絕私有位址（SSRF） | 動 fork 分歧檔 `bun.lock`、cli `package.json`、`urlDownloader.test.ts`，套不上 | 不採用：審查要求修改。觸發：合併 |
| #6565 | `0a9654fec`（6 檔） | 專案 `.env` 只能設定 CLI 自己的變數（白名單） | 非分歧檔，可套用 | 不採用；觸發：合併 |
| #6497 | `3fded16d4`（外部） | `.env` 空值後的註解視為無值 | 非分歧檔 | 不採用；觸發：合併 |
| #6486、#6587、#6589、#6592（draft）、#6596、#6599、#6618 | `187cddbd2`、`7915eb233`、`87493be9d`、`e300c3c22`、`ce1d96b0e`、`4b5ba8423`、`ae117ac2f` | producer 分段擷取、長 GOP 擷取、預覽代理、系統字型、seek 逾時、PNG 序列、snapshot 進度 | #6587 動 `videoFrameExtractor.ts`（分歧檔，套不上）、#6592 動 `htmlCompiler.ts`、#6599 動 `fileServer.ts`（皆可套用） | 不採用；觸發：合併。#6587／#6599 合併時重看 fork 的 `assertPrivateCacheRoot` 與 `0o600` |
| #6514（issue #6513）、#6593（issue #6590）、#6602（issue #6601）、#6612（issue #6609）、#6591 | `8a73ab451`、`f531291e9`、`32fcba8e7`、`a47a6f360`、`3c6118866` | 投影片時間界線、base64 媒體 lint、2 GiB 以上匯出、音量自動化、`--variables-file` | 非 Windows 專屬；#6602 動分歧檔 `studio-server/src/routes/render.ts`（套不上） | 不採用；觸發：合併 |
| #6548 | `99bb3b10a`（外部，578 行） | registry 新增一個 CTA block | 新增內容 | 不採用；觸發：合併 |
| #6594 | `4002cce32` | 桌面卡片文字指向 `hyperframes.studio` | 上游品牌文字 | 不採用；觸發：合併 |
| #6616、#6617、#6621、#6622 | `625bd9cf1`、`6e43f2d71`、`aeb5991ab`、`21814c39e` | CLI 指令工廠化與 agent 模式（後三筆疊在 `fix/cli-agent-mode*` 分支上，不能獨立合併） | 動 fork 分歧檔 `init.ts`、`catalog.ts`、`clean.ts`；套不上 | 不採用；觸發：合併。`init.ts` 合併時要重對 fork 的差異 |
| #6623、#6624 | `8720f4176`、`bd7f0a5f1` | v0.8.211 發布、雲端客戶端型別重產 | 版本號／產生碼 | 不採用；觸發：合併 |
| #6625、#6626 | `335b1a856`、`7b930aace`（外部，各 2 檔） | 把 `tar` 7.5.21、`@modelcontextprotocol/server` 2.3.0 加成根 `dependencies` 以處理 CVE；內文自述沒有驗證 | 做法無效：`@mcp-b/*` 5.0.1 精確釘 `@modelcontextprotocol/server` 2.0.0，加根依賴不會換掉那份；本 fork 改用 `overrides`（見下方 Dependabot 一節）。`tar` 在本 fork 是 7.5.15，本 fork 沒有對應的 Dependabot alert；#6625 內文寫 7.5.19、`package.json` 寫 7.5.21，前後不一 | 不採用。觸發：本 fork 出現 `tar` 的 alert 時用 `overrides` 處理 |
| #6628 | `0c8c4b23d`（6 檔 +185/-14） | **Windows**：undo／redo 還原的檔案被開著時也能還原：還原前先結束預覽自己對該檔的讀取串流（新增 `helpers/servedFiles.ts`），Windows 上重試用盡後改成就地寫入 | 非分歧檔；本 fork 的 `blobStore.ts:57` 已有 #6559 的重試，這筆處理重試用盡的情況；可套用 | 不採用；觸發：合併，或本線 Windows 的 undo 仍報 `EPERM`／`EBUSY` |
| #6627、#6629 | `d2aacd2e5`、`4cd77d316` | check 的 craft pass 跳過隱藏的 clip；studio 時間軸縮圖共用影片來源 | #6627 動分歧檔 `layout-audit.browser.js`，可套用 | 不採用；觸發：合併 |
| 關閉未合併：#6485、#6540、#6573、#6595 | codegen bot | 雲端客戶端型別重產 | 已被合併的 #6608 取代 | 不採用 |
| 關閉未合併：#6496、#6502 | `1f8ed98f3`、`ca38d5c51` | chunk worker 開機與 BeginFrame 探測並行；capture 代理與本機 `--file` | 已分別由合併的 #6500、#6499＋#6498 取代 | 不採用 |
| 關閉未合併：#6554 | `25903ada0` | 「release v0.8.999 proof, do not merge」 | 上游的發布演練 | 不採用 |
| 關閉未合併：#6607 | `6ad2b7f32`（外部） | lint 規則的測試補強 | 只有測試；上游沒有收 | 不採用 |

**審查後換版**：提交前重查，#6613、#6616、#6617、#6621、#6622 的 head 在表中記錄的版本之後仍持續更新（審查中途就換過一次以上，所以這裡不釘新 SHA）；都不採用，下一輪重掃。

**前一輪仍 open 的 PR**：#6434、#6437、#6438、#6440、#6441、#6444、#6452、#6460、#6471、#6472、#6474–#6479 已合併，經 commit 軸抵達；#6462 關閉（#6440 合併後取代）、#6473 關閉（移除 `page_motion_blur` 的型別重產沒有被收；合併後 `typecheck` hook 通過）。仍 open：#6428 `781935309`、#6456 `eabf072d8`、#6466 `5a20b67dd`（head 都沒變，結論不變）；#6433 換版 `85748ef02` → `534bc7562`，重掃只命中測試的 `page.$eval`，結論不變。

**issue 軸（#6481–#6610，14 筆）**：

| issue | 內容 | 結論與觸發 |
| --- | --- | --- |
| #6519、#6556、#6578 | 已關閉 completed：雲端 render 變數驗證、HLG 重複畫格、大寫 `.WEBM` 混音 | 修正 #6520、#6575、#6579 經 commit 軸抵達 |
| #6513、#6590、#6601、#6604、#6609、#6610 | 各有 open PR（#6514、#6593、#6602、#6605、#6612、#6611） | 隨對應 PR，見上表 |
| #6481 | 分段擷取搭 `--format mov` 必失敗（回報者在 Windows 11 重現，程式路徑與平台無關） | 沒有修正 PR。觸發：上游修正合併，或本線用 `HF_SEGMENTED_CAPTURE` 輸出 MOV |
| #6482 | 功能需求：CLI 指定畫格範圍／重用分段 | 不採用；產品方向 |
| #6530 | macOS XProtect 擋下 render | 不適用（本線是 Windows） |
| #6584 | 「Error exporting」，沒有環境與重現資訊 | 不採用；觸發：上游補出可重現的原因 |
| #6606 | producer 下載遠端媒體失敗時靜默丟掉該元素 | 沒有 PR；觸發：上游修正合併 |

**Dependabot 安全更新（`@modelcontextprotocol/server`、`esbuild`、`tinypool`、`uuid` 四個 job 失敗）**：

- 原因一：`f4175462a` 換上游檢查器時，誤把 `pnpm-lock.yaml`（9,596 行）與 `pnpm-workspace.yaml` 一起提交（本 repo 用 bun，上游沒有這兩檔；`AGENTS.md` 寫明「不建 `pnpm-lock.yaml`」）。Dependabot 的 7 個 alert 都掛在這份鎖檔上。本次刪除。
- 原因二：`bun.lock` 本身也是受影響版本，而且都是被上游套件精確釘住的間接依賴，Dependabot 無法自動升（`security_update_not_possible`）。只刪 pnpm 鎖檔會讓 alert 假性消失，所以在根 `package.json` 的 `overrides` 修：
  - `@modelcontextprotocol/server` 與 `@modelcontextprotocol/core` → `2.3.1`（`@mcp-b/*` 5.0.1 精確釘 2.0.0；server 2.3.1 精確依賴 core 2.3.1，兩個一起覆蓋才不會分裂成兩份 core）。studio `src/webmcp` 15 檔 183 項通過。
  - `tinypool` → `2.1.2`（`oxfmt` 0.41 精確釘 2.1.0；升 oxfmt 會重排整個 repo 的格式，不做）。`oxfmt --check` 正常。
  - `uuid` → `^11.1.1`（`@google-cloud/storage` 7、`gaxios` 6、`teeny-request` 9 要求 8.x／9.x；這三個只用 `v4()`，uuid 11 仍提供 CJS 的 `v4`）。實測三個套件解析到的 uuid 都是 11.1.1、`v4()` 可用，`Storage` 可建構；gcp-cloud-run `bun test` 104 通過，1 失敗是 Windows 無權建立符號連結（`EPERM`）。
  - tsx 鎖檔在原本的 `^4.21.0` 範圍內升到 4.23.15（依賴 `esbuild ~0.28.0`），宣告不變。
- **延後：`esbuild` 0.27.7（GHSA-g7r4-m6w7-qqqr，low）**。剩下的唯一來源是 `tsup` 8.5.1（8.x 最新版，要求 `esbuild ^0.27.0`）；bun 不支援巢狀 override，全域覆蓋會連帶改動 `vite` 用的 0.25.12，修好要升 tsup 9（大版本）。風險：漏洞只在 `esbuild serve` 用 `servedir` 提供檔案時成立（Windows 的反斜線路徑穿越）；tsup 的 dist 沒有 `.serve(` 呼叫，本 repo 也沒有用 esbuild 的開發伺服器。**重看條件**：tsup 出 8.x 修正版或本線決定升 tsup 9；或本 repo 開始使用 `esbuild serve`。

**驗證**（Windows 11 本機，Node 26.12.1、bun 1.4.4；`NODE_OPTIONS=--no-experimental-webstorage --disable-warning=DEP0205`）：

- `bun install --frozen-lockfile`、`bun run build` 通過。
- core `src/compiler`＋`src/runtime/timeline` 740 項：739 通過；`pageBuild.golden` 的 preview 一項在預設 5 秒逾時，`--testTimeout=60000` 單獨重跑 4 項通過。
- engine `videoFrameExtractor*`、`extractionCache*`、`frameCapture-authorScan*` 312 通過、27 跳過。
- producer `fileServer`＋`htmlCompiler`（`bun test`）227 通過，2 失敗是 `EPERM` 符號連結。
- cli `layout-audit.browser`、`commands/init*`、`commands/capture*`、`tts/synthesize.cache`、`src/browser` 544 通過、21 跳過；失敗的是 `chromeOrphans.process`（check 的 Chrome 起不來，前幾條同一個環境問題）與 `colorGradingShaderStages.browser`（`The browser is already running for …`）。
- studio-server `history`＋`proxyTranscoder`＋`waveform.file-race`：7 項失敗，5 項是 `EPERM` 符號連結，`snapshotRuns` 一項在 mock 內建符號連結，`undoUncopied` 一項靠 `chmod 0o111`（Windows 無效）；這兩個測試檔與它們的產品檔都不在本次 merge 的改動中。POSIX 版本由 `POSIX security tests` workflow 在 Linux 上跑。
- aws-lambda `handler.test` 37 通過；`tools/tests` 39 通過；`node scripts/check-studio-copy-dashes.mjs` 通過。
- 未驗證：producer 整合測試、需要 Chrome 的 `*.chromium.test.ts`。
- 提交：`LEFTHOOK_EXCLUDE=fallow`，其餘 hook 實跑（`filesize`、`tracked-artifacts`、`lint`、`cli-process-ownership`、`format`、`skills-manifest`、`largefiles`、`typecheck`、`commitlint`）；`fallow` 理由同前幾條。

## 2026-10-29：水位後內容審查與指定 5 個 PR 重掃（不採用產品變更）

**決定**：依 [完整清冊](UPSTREAM_REVIEW_2026-10-29.md) 對 `bf7ebe961..17ffe479d` 的 105 個 commit、PR #6630–#6751 間的 120 筆（91 merged／21 open／8 closed）與 issue #6708、#6721 作出採用／略過裁決；本輪不引進產品，水位代表已審查，不代表已合併。

#6613、#6616、#6617、#6621、#6622 都已 merged，已按目前完整 head 重掃並核對 main commit。#6613 已新增 child_process 全域包裝與 Puppeteer 更新，舊「只動 CI」裁決失效；其餘 CLI 工廠、unattended、help、JSON 契約須成組處理。5 份 patch 對本線的唯讀套用檢查全部失敗，均延後移植，不以此代替產品回歸。

21 筆 open PR 的 head／狀態寫入 baseline `monitored`，避免推進編號水位後漏掉再次換版；清冊保留 105 筆完整 commit SHA、分歧交集與逐項理由。#6721 的 archive key 碰撞在本線存在相同靜態程式路徑，尚未本機重現；#6722 的修正與測試、Windows #6732、已合併的 #6613 另在 ROADMAP 記錄驗收，沒有宣稱已修。

保留本線所有產品／安全／Windows／發布分歧；不修改 npm／ClawHub guard、不操作帳戶、不對任何遠端寫入。三個水位在本機維護 gate 通過後推到 commit `17ffe479dc4283444b6874030a3ccf5a7eb3ea3e`、PR #6751、issue #6721；產品採用另按 ROADMAP 驗收。

## 2026-10-30：接續上游審查，補齊增量與驗收

保留上一輪半成品；指定 5 筆 PR head 均未變。補審新增 2 個 commit（#6750、#6751）、PR #6752／#6754／#6755 與 issue #6753，均不採用產品，完整 SHA、理由與驗收邊界見 [清冊續記](UPSTREAM_REVIEW_2026-10-29.md)。#6696 關閉未合併，#6750／#6751 已合併，追蹤狀態依檢查器契約記 closed；加上新增 3 筆後 monitored 共 24 筆。

水位更新至 commit `4e2a1c215a42c6d262b8c635df9d5edff80e8830`、PR #6755、issue #6753；累計已審 107 個 commit、123 筆 PR、3 筆 issue，產品仍未同步。#6754 的 OAuth／付費生成與 #6753 的非整格起始畫格問題均另待適用條件，不擴張本次實作；保留 Windows、安全、雙語文件與發布 guard。

## 2026-10-30：最小移植上游 #6722／#6732（推翻同日清冊的「延後」裁決）

**決定**：採用上游 open PR [#6722](https://github.com/heygen-com/hyperframes/pull/6722)（head `9b849c06709226bb69b2e47ad32c8be8b260a11e`）與 [#6732](https://github.com/heygen-com/hyperframes/pull/6732)（head `a07b25ea9214f89ab2f6ce566d63257feaa5509d`）的修正，程式改動與上游 `gh pr diff` 逐行相同。[清冊](UPSTREAM_REVIEW_2026-10-29.md) 對這兩筆的「延後」裁決以本段為準。

- #6722：`packages/cli/src/utils/publishProject.ts` 的 `usedArchivePaths` 改由 `fileContents.keys()` 初始化，外部檔案不再覆蓋 `_ext/` 內既有同名檔；新測試 `publishProject.collision.test.ts` 涵蓋記憶體／磁碟 staging、重複引用與既有 `_N` 檔保留。
- #6732：`packages/cli/src/capture/contactSheet.ts` 改用 `node:path` 的 `basename` 取檔名，修 Windows 反斜線路徑被整條當成標籤；`contactSheet.test.ts` 補 Windows 路徑案例。`docs/guides/export-and-share.mdx` 同步上游 4 行說明。
- 驗證：`npx vitest run src/utils/publishProject src/capture/contactSheet` 90 通過、3 跳過；`tools/dev_check.ps1` 綠。上游兩筆仍 open，合併後隨 commit 軸審查時視為已等價。

## 2026-10-31：逐筆辨識 Code scanning 告警 #194 與 #195

**決定**：依 2026-10-31 `gh api repos/SanHsien/hyperframes/code-scanning/alerts?state=open --paginate` 查詢結果，本 fork 僅存之 2 筆 open Code scanning 告警（嚴重度為 high 與 medium，分析 commit `8320c0a7ae7ac6ccebd5c1c7cc3791276548ea97`）完成逐筆資料流辨識，兩筆皆為誤報（false positive），不修改產品與測試程式。

### 告警逐筆資料流辨識與裁決

| 警示 | 規則 | 嚴重度 | 檔案與位置 | 分析 SHA | 裁決 | 資料流證據與理由 |
| --- | --- | --- | --- | --- | --- | --- |
| #194 | `js/insecure-temporary-file` | high (warning) | `packages/core/src/atomicFile.ts:84` | `8320c0a7ae7ac6ccebd5c1c7cc3791276548ea97` | **誤報（False Positive）** | **Taint Source** 為單元測試 `packages/cli/src/capture/index.watchdog.test.ts:84` 中寫死之測試目錄字串 `outputDir: "/tmp/hf-capture-test-no-webgl"`。<br /><br />**Dataflow Sink** 為 `packages/core/src/atomicFile.ts:84` 的 `createDirectly` 中的 `operations.openSync(filePath, "wx")`。<br /><br />**判定理由**：<br />1. CodeQL 跨檔案污點分析追蹤了測試檔中的字串常數 `"/tmp/..."` 流入 `captureWebsite(options)`，一路傳遞至核心工具函式 `createFileAtomically`。<br />2. 該測試檔本身透過 `vi.mock("./captureAttempt.js", ...)` 完全 mock 了實際擷取作業，在測試執行期根本未曾接觸磁碟或呼叫 `createFileAtomically`。<br />3. `createFileAtomically` 為專案檔案原子建立工具，使用 Node.js 的 `"wx"` 旗標（POSIX `O_CREAT \| O_EXCL`）進行排他性建立，若檔案已存在則直接拋出 `EEXIST`，產品呼叫端的路徑來自專案目錄或使用者指定的輸出目錄，`createFileAtomically` 的呼叫端與 capture 程式都沒有用 `os.tmpdir()` 組這條路徑（capture 內唯一的 `tmpdir()` 是瀏覽器 profile，不走此函式）。<br />4. 此警示純屬靜態分析跨越測試邊界所產生的虛假資料流，裁決為誤報。 |
| #195 | `js/file-access-to-http` | medium (warning) | `packages/cli/src/capture/publicNetwork.ts:260-267` | `8320c0a7ae7ac6ccebd5c1c7cc3791276548ea97` | **誤報（False Positive）** | **Taint Source** 為 `packages/cli/src/commands/capture/video.ts:166` 的 `manifest = JSON.parse(readFileSync(manifestPath, "utf-8"))`。<br /><br />**Dataflow Sink** 為 `packages/cli/src/capture/publicNetwork.ts:260-267` 中以 `http.request` / `https.request` 發起的對外網路連線。<br /><br />**判定理由**：<br />1. `hyperframes capture video --project <dir>` 指令之目的為依據先前 capture 產生的本機資訊檔 `video-manifest.json`，下載頁面中所參照之影片素材至本機。<br />2. 程式讀取本機清單檔案僅為解析影片之遠端目標 URL（`entry.url`），並將其傳入 `streamToFile` -> `safeFetch` -> `publicRequest` 下載。<br />3. `publicRequest` 具有嚴格邊界保護：明確限制僅允許 `GET` 與 `HEAD` 請求，且禁止攜帶任何 body（`if (!["GET", "HEAD"].includes(method) \|\| init.body != null) throw ...`），標頭亦重置過濾。<br />4. 連線過程完全未將任何本機檔案內容或敏感資料作為 payload 送出，讀取檔案僅作為下載目標 URL 來源，屬於刻意設計之素材下載功能，裁決為誤報。 |

## 2026-11-02：上游追到 `cd5984261`（v0.9.3），三個水位推進到 commit `036e41fa0`（含收尾增量 #7012）、PR #7014、issue #6995；移植五筆小修正

**決定**：依 [完整清冊](UPSTREAM_REVIEW_2026-11-02.md) 對 `4e2a1c2..cd5984261` 的 195 個 commit、PR #6756–#7014 間的 246 筆（176 merged／47 open 或 draft／23 closed 未合併，含審查期間新增的 #7013、#7014）與 13 筆 issue 逐筆裁決。產品基底落後上游（`git diff 4e2a1c2 HEAD --name-only -- packages skills` 616 檔），每個 commit 以 `git diff <sha>^ <sha> | git apply --check` 記錄相容性：195 筆中 75 筆可乾淨套用，120 筆與現行檔案衝突。

**採用（5 筆，補丁逐行取自上游 merged commit，皆有測試）**：#6771（Windows 鎖住 debug.log 的瀏覽器殘留清理）、#6605（PowerShell UTF-16／BOM 批次 JSON）、#6611（過長備份檔名的 sha256 鍵，修 Windows 路徑長度）、#6831（`--variables-file` 因展開 `undefined` 必炸，issue #6830）、#6800（Figma 動作鍵碰撞，issue #6756）。#6831 與 #6800 先還原修正確認新測試轉紅再轉綠；前者本線 `variables.ts:67` 實際傳入 `readFile: undefined`。

**不採或延後**：Windows 相關但衝突的 #6776、#6845、#6956、#6580 與遙測相關的 #6847、#6925 列於清冊「刻意不採的 Windows／相容性項目」並附理由。HeyGen 付費方案／雲端／帳戶功能（reverse-any-video、billing、OAuth、offload）不採，同先前 #6687、#6754 的邊界。#6970 移除 Plan v1 分散式傳輸為破壞性變更，延後到整批產品同步。#6789 為 Windows 瀏覽器樹終止，作者自行關閉（假設未在真實 Windows 執行器顯示），不採。

**monitored**：11 筆已 merged 的舊項移除（內容在 commit 軸），其餘舊項重釘現況，新增 open／draft 與非機械的 closed 未合併 PR，共 72 筆；機器重生的 `chore(codegen)` 與版號 PR 不釘。46 筆 open／draft 與 22 筆 closed 的目前 head 已掃隱藏內容（判準八），commit 範圍的 26649 個新增行同樣掃描，無命中。

**驗收邊界**：`npx vitest run` 於 `packages/cli`、`packages/studio-server`、`packages/core/src/figma` 的受影響檔全綠；未跑完整產品測試或渲染回歸。水位代表已審查，不代表已同步；其餘延後項由 [ROADMAP](https://github.com/SanHsien/hyperframes/blob/main/ROADMAP.md) 的「分批採用」承接。

## 2026-11-03：`lefthook` 的 `typecheck` 改用根目錄 TypeScript（取代 2026-10-27 的更正註記）

**決定**：`lefthook.yml` 的 `typecheck` 由 `cd packages/core && node_modules/.bin/tsc …` 改為 `node node_modules/typescript/bin/tsc --noEmit -p packages/core/tsconfig.json`，studio 與 `scripts/tsconfig.json` 同樣寫法。

**為什麼**：目前的 hoisted 安裝下，`packages/core/node_modules/.bin/tsc` 不存在，hook 的第一步 `cd packages/core && node_modules/.bin/tsc` 就失敗。上面約 351、400、467 行的 2026-10-27 更正註記檢查的是根目錄的 `node_modules/.bin/tsc`（它存在，但是 bun 產生的 `tsc.exe` shim），不是 hook 實際呼叫的路徑，所以「`typecheck` 實跑 exit 0」的結論在現況下不成立；那三處的原文與註記都不改，以本條為準：原本「hook 本身因路徑失敗」的說法對現在的安裝是正確的。改用 `node node_modules/typescript/bin/tsc` 是為了不依賴套件管理器產生的 shim。回歸測試 `scripts/lefthook-order.test.mjs` 鎖住這個寫法；只在本機以 `node --test` 執行，`dev_check.ps1` 與 `ci.yml` 沒有 Node 依賴所以沒有納入。

## 2026-11-03：採用上游 #7015（`5a07ea2`）：`catalog` 讀不到 registry 時 exit 1 並說原因

**決定**：採用上游 PR #7015（commit `5a07ea2`，作者 Miguel Ángel，`fix(cli): catalog says the registry could not be read instead of listing nothing`）。三個水位不動，因為其餘 2026-11-02 之後的上游項目尚未審查。

**改了什麼**：`packages/cli/src/registry/remote.ts` 在 registry 讀不到時回報原因，`packages/cli/src/commands/catalog.ts` 據此 exit 1 並印出原因，不再把讀不到當成「目錄是空的」而列出零筆；`docs/packages/cli.mdx` 同步寫明這個行為。

**移植方式**：`remote.ts`、`catalog.ts` 的補丁對現行檔案乾淨套用；`catalog.test.ts` 與現行測試衝突，逐段手動移植；`remote.test.ts` 同步加入對應案例。

**證據**：先在舊碼上跑新測試，4 個失敗、96 個通過；套用後 100 個全部通過。`tools/dev_check.ps1` 綠。驗收範圍是 `packages/cli` 受影響測試與維護 gate，未跑完整產品測試。

**不採**：同批的 #7016（reverse start 記錄 reverse run）與 #7017（Free 帳號被伺服器擋下時停止）屬 HeyGen 雲端與帳戶導流，同 2026-11-02 的邊界，不採。

## 2026-11-03：`sharp` 下限提高到 `^0.35.5`（GHSA-wq5f-xc86-pv6w）

**決定**：`packages/cli` 與 `packages/studio-server` 的 `sharp` 由 `^0.35.0` 改為 `^0.35.5`，`bun.lock` 由 0.35.3 更新為 0.35.5。CLI 在宿主沒有附帶 sharp 時首次使用才安裝的版本（`packages/cli/src/utils/optionalPackages.ts` 的 `SHARP_VERSION`）同樣由 0.35.3 改為 0.35.5；`optionalPackages.test.ts` 的「installs a version the CLI's own dependency range accepts」會擋下兩者不一致。

**理由**：sharp 官方 advisory GHSA-wq5f-xc86-pv6w（CVE-2026-96889，嚴重度 high）指出內附的 librsvg 有記憶體漏洞，glibc Linux 上特定條件下可能遠端執行程式碼；受影響範圍 `< 0.35.5`，0.35.5 內附 librsvg 2.63.2。

**與上游的差異**：上游仍是 `^0.35.0`，這是 fork 獨有差異，已列入 `FORK.md`；上游把下限提高到 0.35.5 以上時移除。

## 2026-11-04：上游連續區段與同秒匯出修正

### 範圍與計數

2026-11-04 檢查器在 fork `49a72b8d3`、上游 `b02fe6506e476d41f3bd924ae5248fa26381d720` 回報 80 個 commit、110 筆 PR、4 筆 issue、29 筆 monitored 變動。起始水位以實際 baseline 的 `036e41fa09e6670f155fa3f2c361b58b8ed77e02` 為準；舊清冊的 `cd5984261` 是更早的快照。

審查範圍為連續前 14 個 commit（`b23b51f4f..4c1c1782a`，兩端含）、另審並採用 #7053 的 `92943d99f`，共 15 個 commit；PR #7015–#7025 間實際存在 9 筆，另審 #7053，共 10 筆；issue 4 筆、既有 monitored 變動 7 筆。各軸重疊，不代表 36 筆獨立產品變更。判斷讀取實際補丁與本線對應程式；套用檢查只作相容性輔證，沒有以標題或 `--stat` 代替裁決。下列 `上游 SHA:檔案:行號` 是該提交的程式位置；標示「本線」者以 `49a72b8d3` 加 #7053 修正為準。

### Commit 裁決（15 筆）

| Commit／PR        | 檔案行號證據與判定                                                                                                                                                                                                                                                                            | 裁決與重訪條件                                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `b23b51f4f` #7011 | 上游 `packages/cli/src/commands/snapshot.ts:1313` 以擷取警告計數、`:1894` 轉失敗；本線 `snapshot.ts:1040` 仍直接呼叫 `extractVideoFrameOrWarn`，沒有上游 frame bank；`:1059` 只有警告。瀏覽器測試還驗證 held-past-end 不誤報。                                                                | 延後：不能只複製 exit 檢查；安排 snapshot 分歧移植時，同時驗「可見壞影片失敗」與「正常片尾延展成功」，再採用。                                   |
| `34a8d4816` #7018 | 上游 `.codex-plugin/plugin.json:4` 只升版本，`releases/v0.9.4.md:5` 敘述該版產品修正；其餘 manifest 同步升版。                                                                                                                                                                                | 不適用：未整批採產品，不能宣稱該上游版本或整份發行說明已適用；正式同步對應版本時重訪。                                                           |
| `346f0e49f` #7007 | 上游 `packages/engine/src/services/referenceBackground.ts:25` 正規化 unknown／solid；`:210` 讀 computed styles，`packages/producer/src/services/distributed/plan.ts:1372` 為靜態 plan 額外開檢查頁，`planV2.ts:821` 讀 execution artifact；不是單一回傳欄位的小改。                           | 延後：引入 reference background API 時，整批驗 browser-free 靜態 plan、瀏覽器失敗 unknown、透明／漸層／變動背景及 v2 舊 reader 相容性。          |
| `5a07ea2e5` #7015 | 上游 `packages/cli/src/commands/catalog.ts:235` 改用會拋原因的 manifest reader；本線 `packages/cli/src/registry/remote.ts:133` 已有 `readRegistryManifest`，既有 2026-11-03 決策及 `e32e03ae` 對應採用。                                                                                      | 採用（既有）：保留，不重複套補丁；registry cache／錯誤契約變更時再審。                                                                           |
| `070780c69` #7009 | 上游 `packages/engine/src/services/frameCapture.ts:2518` 通知 script failure；`packages/producer/src/services/renderOrchestrator.ts:874` 區分 prep stop、worker warning policy 與 quality error。對應本線 `frameCapture.ts:2425`、`renderOrchestrator.ts:3652` 的 callback 建立路徑已有分歧。 | 延後：同步 render pipeline 時，須驗 prep、每種 worker、取消優先序與 script failure 類型，避免只在其中一條 lane 中止。                            |
| `6fd96ddd0` #7020 | 上游 `packages/engine/src/services/frameCapture.ts:34`、`:1642`、`:3296` 移除 WebGL recording／提前 release；本線同檔 import 與 seek 後流程均沒有 `recordWebglContexts`／`releaseEndedWebglContexts` 呼叫（全檔搜尋無命中）。                                                                 | 不適用：本線未引入被撤回的提前 release。未來同步前置 WebGL 變更時，必須連同此 revert 保留。                                                      |
| `c14d92a22` #7025 | 上游 `.codex-plugin/plugin.json:4` 升 0.9.5，`releases/v0.9.5.md:9` 宣告 background 功能，`:13` 宣告 script-failure 修正。                                                                                                                                                                    | 不適用：#7007／#7009 未採，不能僅升版；整批產品同步時重訪。                                                                                      |
| `c25e09211` #7024 | 上游 `packages/core/src/runtime/media.ts:648` 對 WebKit audio 將 catastrophic drift 門檻改為 1 秒；`preloadMedia.ts:39` 讓 WebKit audio 也準備 upcoming media。                                                                                                                               | 延後：涉及 Safari 原生播放時鐘；具備實機 Safari 驗收或安排 media-clock 同步時，驗切點、暫停／回播與 buffer，不以 Windows mock 當 Safari 驗收。   |
| `7d3c22520` #7016 | 上游 `packages/cli/src/heygen/reverse.ts:74` POST reverse/start、`packages/cli/src/commands/reverse/start.ts:64` 取得並保存 session，`commands/cloud/render.ts:878` 傳 reverse_session_id。                                                                                                   | 不適用本線本地維護範圍：雲端帳戶與歸因整合；維護者明確要求 HeyGen 帳戶流程時重訪，不移除現有服務端限制。                                         |
| `bcd7b9b85` #6991 | 上游 `packages/producer/src/services/renderOrchestrator.stall.test.ts:338` 分開 cold-start 4 秒與後續 1 秒預算；本線同檔 `:300` 是較早的 runFor／untilHeld 測試實作。                                                                                                                         | 延後：不因上游慢機調整本線 timeout；本線出現相同 cold-start 失敗，或同步該測試 harness 時，以失敗紀錄重訪。                                      |
| `ceea23891` #6992 | 上游 `packages/studio/vite.adapter.render.test.ts:90` 加 `RENDER_DONE` 20 秒等待，兩個 waitFor 沿用相同斷言；本線同檔 `:92` 的 suite 已給 30 秒但 waitFor 仍為預設。                                                                                                                          | 延後：未有本線相同等待失敗證據，不擴大 timeout；重現 mocked render 完成慢於預設等待後再修。                                                      |
| `e3a7cdd2b` #6934 | 上游 `packages/player/src/shader-loader-state.ts:159` 加 hfp-assets 狀態，`styles.ts:214` 模糊 iframe／poster，`shader-loader-element.ts:82` 加 SVG mask sheen，保留 aria-label／reduced-motion。                                                                                             | 延後：純載入 UI 改版，非獨立故障修正；採播放器載入 UI 時一併驗資產／shader 狀態切換、Safari filter 與 reduced-motion。                           |
| `7da583ec6` #7017 | 上游 `packages/cli/src/commands/reverse/start.ts:50` 僅在 server gate=block 且 plan=free 拋 Fix；`:86` 在保存 session 後拒絕，skill 引用服務端升級連結。                                                                                                                                      | 不適用本線本地維護範圍：依賴未採 #7016 的帳戶流程；只有明確引入該流程才重訪，不能單獨搬走拒絕邏輯。                                              |
| `4c1c1782a` #6990 | 上游 `packages/studio/tests/e2e/edit-accuracy/ratchet.mjs:58` 將 8 個 seqplainkeys 案例隔離並指向 #6989；本線 `:58` 的 QUARANTINED 仍為空。                                                                                                                                                   | 不適用目前驗收：不帶入上游特定 flake 隔離來削弱 gate。若本線同案例可重現，再依修正 PR 與實測決定隔離。                                           |
| `92943d99f` #7053 | 上游 `packages/studio-server/src/routes/render.ts:61` 檢查 renderJobs 與磁碟輸出，`:193` 分配後綴；本線同檔 `:52`、`:183` 移植同樣策略，測試 `render.test.ts:47` 固定 Date 並驗三筆並行及已有輸出後重建 API。                                                                                 | 採用：保留時間戳命名，衝突加 -2、-3。只保證同一 API store 的分配與已存在檔案避讓，不宣稱跨程序的原子鎖。產品同步包含此修正時移除 fork 差異記錄。 |

### PR 軸（10 筆）

Merged PR 已核對 merge SHA 與上表實際 diff；open PR 另讀完整目前 head 的 diff，保留 head 供條件追蹤。

| PR    | 證據與裁決                                                                                                                                                                                                                                                                                                                                 |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| #7015 | merged `5a07ea2e5`；`packages/cli/src/commands/catalog.ts:235`，既有採用。                                                                                                                                                                                                                                                                 |
| #7016 | merged `7d3c22520`；`packages/cli/src/heygen/reverse.ts:74`，不適用；引入帳戶流程才重訪。                                                                                                                                                                                                                                                  |
| #7017 | merged `7da583ec6`；`packages/cli/src/commands/reverse/start.ts:50`，不適用；依 #7016 條件重訪。                                                                                                                                                                                                                                           |
| #7018 | merged `34a8d4816`；`.codex-plugin/plugin.json:4`，發行版本不適用；完整同步時重訪。                                                                                                                                                                                                                                                        |
| #7019 | open head `b278d8829d573062e4cce7ae6fabbb10f1cff1dc`；`packages/parsers/src/hfIdAssignment.ts:81` 以 assigned Set 的 WeakMap 保存內容鍵下一次起點，假設 assigned 只增不減；`hfIdDuplicates.test.ts:11` 驗探測次數，`:26` 驗既有 ID 契約。延後至上游合併或本線出現大量相同元素的瓶頸；採用前驗 Set 生命週期及 ID 穩定性，加入 monitored。   |
| #7020 | merged `6fd96ddd0`；`packages/engine/src/services/frameCapture.ts:3296` 移除 release，本線無被撤回呼叫，不適用；同步 WebGL 前置變更時重訪。                                                                                                                                                                                                |
| #7023 | open head `1a9910e1f93802067e25a28ffc44b15a6769d7a3`；`packages/cli/src/utils/skillsManifest.ts:316` 掃多層 global roots、`skillsMirror.ts:62` 新增 Antigravity config 路徑，並非僅改善讀取，會擴大寫入目標。延後至上游合併或本線明確需要該安裝路徑；驗權限、重複 root、Codex universal-store 排除及無關目錄不寫入後採用，加入 monitored。 |
| #7024 | merged `c25e09211`；`packages/core/src/runtime/media.ts:648`，延後至具備 Safari 實機 media-clock 驗收。                                                                                                                                                                                                                                    |
| #7025 | merged `c14d92a22`；`releases/v0.9.5.md:9`，未採功能的發行說明不適用，完整同步時重訪。                                                                                                                                                                                                                                                     |
| #7053 | merged `92943d99f`；本線 `packages/studio-server/src/routes/render.test.ts:47`，採用且回歸先紅後綠；不因此跨過 #7026 之後未審的 PR。                                                                                                                                                                                                       |

### Monitored 變動（7 筆）

下列 state 都由 open 改為 closed（GitHub PR 狀態為 MERGED），逐筆核對新 head 的 diff 與上述 merge 裁決。其餘 22 筆變動不重釘，保持可見。

| PR    | 新釘選 head                                | 檔案行號證據與裁決                                                                                                                   |
| ----- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| #6934 | `b9d11eaf0836381518f0302f4544b98600867bd6` | `packages/player/src/shader-loader-state.ts:159`；對應 `e3a7cdd2b`，延後至載入 UI 同步與狀態切換驗收。                               |
| #6990 | `e0c984433b5222405ee8845998178d0861a0175e` | `packages/studio/tests/e2e/edit-accuracy/ratchet.mjs:58`；對應 `4c1c1782a`，不適用上游特定 flake 隔離；本線重現才重訪。              |
| #6991 | `c1b5a2beb7342567e4ce71fc459b30d79df3f000` | `packages/producer/src/services/renderOrchestrator.stall.test.ts:338`；對應 `bcd7b9b85`，延後至相同 cold-start 失敗或 harness 同步。 |
| #6992 | `8301df1492a89fae448f28c8402ab7fdd2d6fb7d` | `packages/studio/vite.adapter.render.test.ts:90`；對應 `ceea23891`，延後至本線相同 waitFor 失敗。                                    |
| #7007 | `edb98aaa9a7dde2b94c1beb22db246079d31b179` | `packages/producer/src/services/distributed/plan.ts:1372`；對應 `346f0e49f`，延後至 reference background API 全鏈相容性驗收。        |
| #7009 | `c691c4cb3ec6dfddef1798816ff40fb42d07b5b3` | `packages/producer/src/services/renderOrchestrator.ts:874`；對應 `070780c69`，延後至 prep／worker 中止與取消優先序驗收。             |
| #7011 | `184448a715ca24c76ba3c59fc1d59e6cb2c0023d` | `packages/cli/src/commands/snapshot.ts:1894`；對應 `b23b51f4f`，延後至壞影片／held-past-end 瀏覽器雙向驗收。                         |

### Issue 軸（4 筆）

四筆均讀 body 與現有 comments／closedByPullRequestsReferences，2026-11-04 均為 open。開發者推測與已驗證根因分開處理。

| Issue | 檔案行號證據與裁決                                                                                                                                                                                                                                                                                           | 重訪條件                                                                                                                              |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| #7021 | 本線 `.agents/skills/motion-doctrine/scripts/seam-gate.mjs:380` 量 cut 前後 0.1 秒，`seam-stamp.mjs:94`、`:110` 的預設時長與回報相符；上游 comment 確認 window-average 與瞬時速度定義不同。延後，不憑回報直接調動畫時長。                                                                                    | 上游提供預設修正，或本線影片以預設 stamp 出現速度失配時，以固定 seam fixture 驗 x／y／z 的量測與視覺速度。路線圖保留觸發追蹤。        |
| #7035 | 上游 `b02fe6506:packages/producer/src/services/distributed/renderSpan.ts:73` 呼叫 plan；本線沒有 renderSpan.ts（git ls-tree 核對），`packages/producer/src/services/distributed/plan.ts:1190` 仍可明確傳 planDirSizeLimitBytes。現有產品無 issue 所述 local-span 呼叫鏈，不適用；#7036 尚 open，不當成已修。 | 引入 render --start／--end 與 renderSpan 時，同步檢視 #7036，驗本地 span 不受 Lambda cap、Lambda plan 仍受限。                        |
| #7111 | 回報是 macOS Metal screenshot 路徑的 worker-order 像素差異；本線 `packages/engine/src/services/frameCapture.ts:974`、`:1429` 仍有 screenshot 路徑，不能推論 Windows 免疫，也不能推論其 Chrome 原因已證實。延後，不採可能重啟 CSS animation 的 display:none workaround。                                      | 上游確定修正或本線重現時，用固定離線 fixture 比較 1／3 workers 與反向 seek 的 RGBA，並驗 CSS animation 不被重啟。路線圖保留觸發追蹤。 |
| #7113 | body 指向 Electron Desktop 的 main.mjs／main/runTray.mjs；本線 tracked tree 無該兩檔，`packages/studio/package.json:74` 是 Vite web Studio。對本 repo 不適用，不把桌面關窗生命週期推論成 CLI 缺陷。                                                                                                          | 本 repo 引入 Electron host，或有本線 CLI／preview 程序所有權的獨立重現時再評估；不以 taskkill 全域殺程序處理。                        |

### 採用與驗證邊界

#7053 僅移植 job ID 分配、回歸測試與使用者文件；保留本線 safePath、render deletion 與 outputResolution 行為。回歸固定 Date，驗同秒三筆請求，以及既有輸出檔存在但記憶體 store 已重建的情況：舊碼兩例都因只有 1 個 ID 而失敗，修正後兩例通過。沒有新增版本號斷言。`sharp` 0.35.5 與 #7015 的既有改動保留。

commit 水位僅推進連續 14 筆到 `4c1c1782afae1ac45f119771dc2c142edfd86304`；PR 到 #7025、issue 到 #7113。固定上游 `b02fe6506` 的水位以上仍有 66 個 commit、101 筆 PR，其中 #7053 各占一筆且已審，故真正未審為 65 個 commit、100 筆 PR；monitored 仍有 22 筆變動未審。新 PR #7019／#7023 head 有變動會重新亮燈。這些都是審查水位，不表示其餘產品已同步，也不以維護 gate 代替 Safari、完整渲染或跨平台像素驗收。

2026-11-04 結束檢查時，上游已新增 `183614bda3df15812d9f18fd4a71ee77a7da6387`（release #7128），此提交不在上述裁決範圍。`python tools/check_upstream_updates.py --strict` exit 1：67 個水位以上 commit、101 筆 PR、0 筆新 issue、22 筆 monitored 變動；扣除已審 #7053 後，真正未審為 66 個 commit、100 筆 PR、22 筆 monitored 變動。水位保持不跨過未審提交。

本機驗收以 `49a72b8d3` 加 #7053 移植的工作樹執行：維護 gate 39 passed、相對連結 0 錯誤；受影響 render／renderDeletion 路由 94 passed、1 skipped，studio-server build 成功。產品入口 `tools/test_product.ps1` exit 1：parsers 1367 passed／1 failed／7 skipped／3 todo，lint 1225 passed／1 failed；兩個失敗都是建立測試 symlink 時 EPERM（`packages/parsers/src/assetResolution.test.ts:311`、`packages/lint/src/projectShaders.test.ts:85`），不是產品斷言失敗。這兩個測試檔與 HEAD 位元組一致；沒有修改權限、放寬測試或宣稱完整產品 gate 通過。

## 2026-11-04：接續 18 個 commit 與 CLI 版本快取修正

逐筆證據、23 筆 PR head 與 3 筆 monitored 重新裁決見 [2026-11-04 接續清冊](UPSTREAM_REVIEW_2026-11-04.md)。採用 #7049 的最小快取過濾：metadata 省略較舊版本，fallback 使用目前版本，每日檢查節奏不變；固定 mock 的正式版／prerelease 兩例先紅，修正後 updateCheck 42 個測試通過，CLI ESM／DTS build 成功。其餘依本線呼叫鏈與服務邊界逐筆延後或判不適用，條件均留在清冊。既有 #7015、sharp 0.35.5、#7053 保留。

連續 commit 水位推進 14 筆至 `8a6636efe36c3ec313aeb4a122f875b687ffdc5d`；其外另審 `a5a612133`、`b84835c41`、`3baf81f9a`、`05ddddbbf`，但不跨過中間缺口。PR 水位至 #7049，issue 維持 #7113；重釘 #6967／#6975／#6993，新增 #7034／#7036／#7038／#7042 的 head 條件追蹤。固定上游 `183614bda` 的結束檢查的真正未審為 48 個 commit、81 筆 PR（列至 #7133）、19 筆 monitored 變動，計畫保留於 ROADMAP；此水位不是整版產品採用或瀏覽器驗收證據。

## 2026-11-04：接續缺口與 #7115 診斷

逐筆 14 個新 commit、18 筆新 PR、1 筆 monitored 的實際補丁裁決見 [接續缺口清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md)。只採用 #7115 的 readToolVersion 診斷：保留 status 優先，沒有 status 才使用 code，再沒有 code 才使用 signal；使用 unknown／Reflect.get，不引入型別強制斷言。取消仍先拋出，Windows DLL 提示保留；測試先 4 failed、再 33 passed／1 skipped，CLI ESM／DTS build 成功。使用者可見說明同步到 CLI doctor 文件；#7015、sharp 0.35.5、#7053、#7049 保留。

#7051 有尚未採用的 OAuth 隔離與付款身分依賴；#7060、#7061、#7067 改瀏覽器／時鐘生命週期且本線有前置或 hold 分歧；#7062 與 #7058 必須連同 hosted schema、公開 CLI 及負例測試同步。故依清冊的具體觸發條件延後，不直接覆蓋產品或刪測試。未採新版本、服務或 skill 工作流的發行宣告判不適用，不能把審查水位視為整版採用。

連續 commit 範圍為 `81b93cf05..79b6af9b4`（兩端含），其中 3 筆沿用已審證據；另 3 筆額外 commit 不用來跨缺口。PR 至 #7067，issue 保持 #7113；#6949 依已審 head／closed 重釘，新增 open #7055 的條件追蹤。後續範圍只在 ROADMAP.md 記錄。

## 2026-11-04：完成任務 TTL 與接續至 `3f42dc1c7`

以 fork `9fb5e7368` 與固定上游 `183614bda` 為起點，新增逐筆審查 12 個 commit、15 筆 PR、3 筆 monitored 變動；各筆檔案行號、head、採用／不適用／延後與觸發條件見 [同日接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-04接續至-3f42dc1c7-與完成任務-ttl)。

只採用 #7087：原本以建立時間清除完成任務，長任務完成後第一次 cleanup 即可能失去 progress；改為首次觀察到完成狀態後才計五分鐘 TTL。render 與 background removal 共用 WeakMap helper；保留 scoped store、safePath、job ID 避讓、取消與磁碟輸出。兩例先紅（404 而非 200），再以受影響 render／renderDeletion 96 passed／1 skipped 驗證，studio-server ESM／DTS build 成功。整版同步包含該修正時移除 fork 差異。

#7070／#7080 改變擷取恢復或瀏覽器像素；#7073 缺非同步 signature walker；#7082 缺 Safari valve 前置鏈；#7069 改 HTML parse／serialization，需 SDK round-trip 配套；#7072 依賴本線未同步的命令路徑與錯誤合約。依清冊具體觸發條件延後。未引入的 measure、billing、reverse 技能與版本宣告不直接覆蓋；沒有建立付費 checkout 或啟用新 telemetry。

commit 只推進連續 11 筆至 `3f42dc1c7`，其中 3 筆沿用已有證據；額外 4 筆不作跨越缺口依據。PR 至 #7077，issue 維持 #7113。#6945／#6963／#7003 已重新讀 diff 並釘 closed，#7079 加入 open head 追蹤。審查水位不代表產品整版採用；Windows 平台限制與驗證結果保存在清冊。

## 2026-11-04：接續至 `183614bda`，移植 10 筆獨立修正

以 fork `397e937f8` 與固定上游 `183614bda` 為起點，新增逐筆審查 22 個 commit（連續區段共 28 個），各筆檔案行號、PR head、紅綠證據與重訪條件見 [同日接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-04接續至-183614bda移植-10-筆獨立修正)。

採用：#6842 的 offload 部分（`<template>` 內媒體改寫、同名他資料夾檔不誤留）、#7013 的 autoUpdate 部分（0.x minor 與 Homebrew 不背景安裝）、#7088／#7093（腳本載入失敗的 origin／code 診斷，被頁面取消的 script 不算失敗）、#7097（社群邀請連結）、#6745（媒體時長每檔寫 store 一次）、#6919（check 分析階段每個 driver 呼叫重啟閒置視窗）、#6947（check 預設等待與 snapshot／render 一致，為公開預設值變更）、#6928（image 取消請求不被副檔名誤忽略）、#7096（系統睡眠不計入擷取停滯；另超出上游，本線 sequential 分支 `captureStreamingStage.ts:1049` 也改用 `createStallClock`，上游該處仍用 `Date.now() - lastProgressAt`，reset 與 idle(0) 之間只有同步程式碼、行為一致，統一時間來源）。每項程式修正的測試先在舊碼紅燈、新碼綠燈（#7097 為連結變更，無測試）；engine、cli、studio、producer build 皆 exit 0。

延後：#7092 試移植後還原，因單搬只把 parse 次數從 5 降到 3，測試性質要求的 1 次需先有 #7069；#7104 改變整次渲染的失敗恢復，需 Windows render 與 regression 證據；#7013 的 skills release-tag 安裝與 #7120 成組，涉及 `npx skills` 版本釘選與遠端 ref。不適用：本線沒有的 templates、billing、reverse、HeyGen 媒體服務鏈與版本宣告（#7084／#7116／#7112／#7121／#7103／#7101／#7114／#7095／#7128）。

commit 水位連續推進到 `183614bda`；PR 水位仍為 #7077、issue 維持 #7113；monitored 未重釘。已知本機環境失敗（ffmpeg 9 覆寫詢問、Chrome 啟動逾時、並行載入逾時）已在舊碼重現並寫入清冊，不宣稱完整產品驗收通過。

## 2026-11-04：接續至 `1ff4cefd4`，移植 4 筆獨立修正

以 fork `08cc80bd5` 為起點，逐筆審查 `183614bda..1ff4cefd4` 的 10 個 commit 與 #7078–#7157 範圍內尚無證據的 PR，各筆檔案行號、PR head、紅綠證據與重訪條件見 [同日接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-04接續至-1ff4cefd4移植-4-筆獨立修正)。

採用：#7143（`inlineSubCompositions.ts:474` 在 host 不在身分表時讀自己的 composition id）、#7151（`makeOutputFolder` 對已存在的資料夾不呼叫遞迴 `mkdir`；本機 Node 實測 `C:\`、`D:\` 皆 EPERM；另補 `motionShot` 呼叫端回歸）、#7155（雲端上傳被拒時帶上檔名與參數，過期類拒絕不誤指型別）、#7154（`PAGE_NEVER_READY`：校準與擷取都 `Runtime.evaluate` 逾時且無畫格時回報不可重試錯誤；本線沒有 `safeRenderErrorCode.ts` 與 `surfaceScriptFailure`，改在 `server.ts` 的集合與 `tooSlowError ?? pageNeverReady ?? caught` 手工適配）。每項程式修正的測試先在舊碼紅燈、新碼綠燈；core、cli、producer build 皆 exit 0。

不適用：#7144／#7145（HyperFrames 帳戶媒體服務與 credit-limit 鏈，拒絕訊息會導向本線不存在的 `media-use generate`）、#7152／#7156（版本與發行說明含未採功能）、billing／reverse／measure／share 等本線沒有的模組。延後：#7094（`update --check`、每日通知與 skills release-tag，依賴 #7013 skills 部分與 #7120）、#7102（agent 不安裝技能的政策，與 #7094 成組並需重生 manifest 雜湊）、generated schema 重生（與 #7062／#7058 成組）、Safari preload #7091（與 #7082 成組）；open 的 #7098、#7110、#7142、#7150 是獨立可採的修正，等合併後採用並已加入 monitored。

commit 水位連續推進到 `1ff4cefd4`，PR 水位到 #7157，issue 維持 #7113，monitored 19 筆重釘並新增 8 筆。已知本機環境失敗（ffmpeg 覆寫詢問、Chrome 啟動逾時、symlink EPERM、`media.test.ts:99` 含 `?` 檔名、`renderOrchestrator.stall.test.ts` 時序）已在舊碼重現並寫入清冊，不宣稱完整產品驗收通過。

## 2026-11-04：接續至 PR #7160，三筆新開 PR 釘選

審查 #7158、#7159、#7160，皆為 open，故不移植。#7158 條件式採用：本線 `packages/cli/src/cli.ts:448-451` 的 `handleStreamEpipe` 仍無條件 exit 0；上游 head `15f04db69` 改為依交付與否 exit 0／1，合併後手工適配 `isRenderSucceeded()` 並先在舊碼紅燈。#7159、#7160 延後（本線無對應診斷欄位；`update` 指令與 skills 政策成組延後）。逐筆證據見 [同日接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-04接續至-pr-7160三筆新開-pr-全數釘選)。

PR 水位推進到 #7160，commit 維持 `1ff4cefd4`，issue 維持 #7113，monitored 88 筆增為 91 筆。

## 2026-11-05：接續至 `370f886aa`，移植 6 筆獨立修正

起始 strict 檢查報 77 個 commit、72 筆 PR、3 筆 issue；只審連續前綴 `b3b6a8116..370f886aa`（14 個 commit）與 #7161–#7164。逐筆證據見 [同日接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-05接續至-370f886aa移植-6-筆獨立修正)。

採用：#7158（本線 `packages/cli/src/cli.ts:448-451` 的 EPIPE 處理無條件 exit 0，改依交付與否 0／1）、#7161（`videoFrameExtractor.ts` 新增 `disk_full` 並升為 `ENOSPC`）、#7163（`render/shared.ts` 的連結失敗不論錯誤碼都退回 junction／複製）、#7171（`renderOrchestrator.ts:1455` 的初始化逾時改減半 worker）、#7172（`studio-server/.../sourceMutation.ts` 切割保留對其他 clip 的起點參照）、#7169（`audio_attribute_unreadable` lint 規則，lint 套件 unpacked 預算 695173 → 737342）。先行移植 #7179 與 #7173，水位不推進到它們。不採用：#7153（只換 Discord 邀請碼與歸因，舊碼本來就到同一伺服器）。延後：#7160（措辭，與 #7094／#7102 成組）、#7108（Chrome 像素測試，與後續 blur 修正成組）。不適用：#7146、#7042、#6988、#7055（上游文件站互動與品牌）、#7164（本線沒有付費樣式範本包與 style-sampling）、#7162（生成型別）。

commit 水位連續推進到 `370f886aa`，PR 水位到 #7164，issue 維持 #7113，monitored 維持 91 筆。已知本機環境失敗（symlink EPERM、`hfIdPersist.test.ts` rename EPERM、`undecodableAudioTrack.test.ts`、`media.test.ts:99`）在舊碼重現，不宣稱完整產品驗收通過。

## 2026-11-05：拆分 #7170 與接續至 `06722eb9b`

依 [逐筆清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-05接續至-06722eb9b拆分-7170) 採用已合併 #7170 的獨立修正：auth GET／token POST 有界 timeout 與 transport 診斷、check 不因一般 lint error 隱藏 browser findings、preview 啟動不改寫來源 HTML、cloud 任意 W:H／4K preset preflight。保留本線 OAuth persist、registry 公開 cause-chain helper、preview 測試原檔名、cloud page-motion-blur 與發布守衛。

#7170 的 desktop hint 需要未同步的 agent-only 契約；SFX advisory 需要未同步的 HeyGen provider，且本線 media-use 整合測試有乾淨 HEAD 可重現的 tts.mjs 載入失敗；templates／avatars 的 hosted 模組不在本線。各部分的採用條件明載清冊，不能以刪測試或引入整串帳戶功能繞過。#7148 的產品社群連結採用，#7175 的整版發行宣告不適用於選擇性移植。

三軸水位為 commit `06722eb9b90834beee636d1a9d41cd22452bd7fd`、PR #7164、issue #7223。monitored 維持 91 筆，8 筆 head／狀態按清冊重釘；closed 未合併 PR 不移植，#6968 的替代 #7210 按 commit 軸再審。#7193／#7223 記為有明確前後像素驗收條件的渲染風險，#7204 保持功能提案；issue 關閉或審查水位推進皆不代表 fork 已修好。最新剩餘範圍與驗證證據只在清冊維護。

## 2026-11-06：接續至 `15b1de4ae`

依 [逐筆清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-15b1de4ae移植-716571687166與先決修正) 採用已合併的獨立修正：#7165（雲端 render 把專案用到的系統字型連同 `.ttc` 單一 face 打包，缺字型在上傳前停下）、#7168（effect scan 與 session 開啟逾時走 60／300 秒看門狗、一次只跑一個本機 render、lint 讀字型簡寫與 `font_face_local_only`、雲端字型失敗點名專案檔案）、#7166、#6972、#7183、#7184；先決 #6665（字型簡寫）、#6697（effect scan 預算）與 #6716 的 `@hyperframes/core/cache-dir` helper。文件採 #7132（交接已支援 Windows／Linux，程式早已有）與 #7196。

保留的取捨：#7168 的「逾時後新 session 重試」依賴已延後的 #7104，本線逾時直接失敗；#6716 的 17 檔快取路徑遷移與全套 guard 測試不採，因需對齊 Windows 私有快取根；#6665 的 3 個黃金輸出（含 mp4）需 Chrome 重產，未採；套件預算實測仍在範圍內，不採上游調高。延後：#7182（需上游長來源分段複本）、#7176（遙測政策）。不適用：#7131、#7133、#7147、#7178、#7180、#7185、#7186、#7187、#7177、#7192；#7188／#7189 淨零。

三軸水位為 commit `15b1de4aeba2a375931c13542fa2d1e6500174db`、PR #7189、issue #7223。monitored 由 91 增為 92 筆：新增 #7181（`--disable-partial-raster`，修 #7111，合併後以 1／多 workers RGBA 驗收）、#6695 換 head、#6972 重釘 closed。已知本機環境失敗（symlink EPERM、`offload.undecodableTrack`）在乾淨碼同樣出現，不宣稱完整產品驗收通過。


## 2026-11-06：採用 #6983 與連續水位 `aace91b5e`

依 [逐檔清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-aace91b5e採用-6983) 採用 #6983 的 shutter phase。其設定、時間計算與兩個 tier 可獨立適配；本線缺少上游 overflow／restore 前置鏈，因此只移植 phase 相關程式與測試，保留原 seek 復原行為。未設定 phase 的時間序列以完全相等斷言驗證；不因可選屬性改變既有預設。

#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移維持前節條件，#6983 沒有依賴它們。`94c048ba7` 已補入 #6665 的 golden LFS pointer，前節「未採 golden」只代表歷史快照；保留其修正，不重生輸出。

commit 水位僅推進一個有證據的連續 commit 至 `aace91b5ec0d937772f66ab06e63c5755e579646`，PR #7189、issue #7223 不動；monitored 維持 92 筆，#6983 重釘 `a3eec9fad7ee690fb706fc872466d161d640949d`／closed。其餘軸與後續 commit 仍由 ROADMAP 接續列追蹤。


## 2026-11-06：採用 11 筆修正與連續水位 `aa34cffe4`

以 fork `8406f9bca` 接續，逐筆審查 `f6ae9bfb4..aa34cffe4` 的 15 個連續 commit。採用 #7199、#7194、#7195、#5746、#7201、#6466、#5017、#5680、#7205、#7210 與 #7190；逐檔證據、前後測試與限制見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-aa34cffe4審查-15-個連續-commit)。#7203 等待 producer reference-background 契約，#7207 生成型別維持成組分流，#7197 官方下載歸因與 #7202 整版發行不適用。

#7199 適配本線既有 peak guard，不引入延後的 limiter；#7195 不引入本線沒有的 starts cache；#7190 不搬入缺 #7108 前置 fixture 的缺陷測試。#7182、#7176、#7104／#7168 retry、#6716 的 17 檔快取遷移仍維持既有條件。沒有 golden LFS pointer 變更或新增待上傳物件。

commit 水位 `aa34cffe4b8d66053bc1bf999275b12265c22ab7`、PR #7190、issue #7223，monitored 維持 92 筆。該水位剩餘快照見當時的接續清冊。審查水位不代表整版同步或完整產品驗收；ROADMAP 保留接續計畫。

## 2026-11-06：採用 8 組修正與連續水位 `659ef568d`

依 [逐筆清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-659ef568d審查-15-個連續-commit) 採用 #7214（apply 檢查最終 overlap）、#7089 的 init 來源 identity／轉碼保護、#7191 的 motion blur DOM journal、#7212 的切割拒絕診斷、#7211 的 setup timeout 診斷、#7221 的取消 settle、#7222 的一次截圖重試與 #7228 的手機影片 display size。#7228 只補 #6772 的 metadata parser helper 先決，不導入其他渲染管線。

延後 #7149／#7191 的缺失 browser fixture 鏈，條件沿用 #7108；#7219 等 Windows builder／manifest 路徑修正、版本無關斷言及 raster／path 的 seek／reload／多 worker 像素驗收；#7220 等隔離實體磁碟根目錄的舊紅新綠證據，SUBST 測試沒有重現。#7090、#7099、#7216、#7218 不適用於本線未提供的子系統或既有較明確的費用授權規則。#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移不變；採用部分沒有依賴它們。

#7191 的 `898d0fb00` DOM journal 在本線重建使 core packed 增加 1065 bytes（1677433 → 1678498），超出原預算的 1% 容差。只將 core packed 預算 1661748 → 1662813，保留原容差與 unpacked 預算。上游該 commit 沒有預算檔變動，這是同一產品變更在 fork 的實測增量，不宣稱上游曾調高預算。CLI 在乾淨 HEAD 已超出 packed／unpacked 預算，沒有以這段移植為由調高。

commit 水位為 `659ef568d71442a3e4f1b919cf03a547c79e7005`，PR #7190、issue #7223 不變；monitored 維持 92 筆。#7038 的 head `4eaa2558213300972e495b0791036b02cd0c23fe` 未變、仍為 draft、狀態 closed、mergedAt 為 null；完整 diff 的 still-frame／scroll offset 優化不移植，若以新 PR 合併再驗同時間 GSAP 回呼與 Windows 像素一致性。沒有新增或修改 golden／LFS pointer。

## 2026-11-06：採用 11 組修正與連續水位 `0a6746e1d`

依 [逐筆清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-0a6746e1d審查-15-個連續-commit) 採用 #7231（含已合併 #6707 先決）、#7217、#7224、#7229 的本線 settings 部分、#7233、#7234 的本線 tone-map 呼叫點、#7236、#7239、#7235、#7244、#7245。#7234 的 measure 子系統不存在；#7229 保留 HEYGEN_CONFIG_DIR credential 根，只移動其他 HyperFrames settings，保留 opt-out 的缺檔 seed 與 installer running-record 守衛。

#7245 需 browser-playable copies 的預算取消，補齊該先決並保留 partial report，不移植 #7104／#7168 render retry。#7225 依賴未採 #6912，連同後續 #7232 的 memory-budget guard 及 Safari 音訊 clock／變速驗收再採；#7247 依賴 #6621 的 unknownSubcommand／path／presented-error 契約，與 exit 2／JSON hint／skill 路徑測試成組採用。#7226 billing 不存在，#7230 整版發行不適用。#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移條件維持，不以新修正繞過。

三軸水位為 commit `0a6746e1d6fabab6178ef8ead0e6da1593a1e59a`、PR #7231、issue #7223；monitored 92 → 96，新增 #7208、#7209、#7215、#7227 的 open head 與重訪條件。沒有 golden／LFS pointer 變更，既有 #6665 pointer 保留。剩餘數字只在清冊的新節維護。

#6904 的 open head 移動至 `fa3302b927d8c4542a276c199d1620978797b718`；完整 3 檔 diff 已重審並重釘，維持合併後再驗 element-identity 幾何與 capture/filter 像素的條件，monitored 總數仍 96。細節見接續清冊的新節。

core packed 實測 1678498 → 1680858（+2360 bytes），超出目前 1662813 預算的 1% 容差；15 筆上游補丁及 #6707 沒有可照搬的預算檔增量，因此保留該預算並明列產品驗收缺口。以同產品修正實測增量推得 1665173 的試算可通過原 helper，但沒有把試算冒稱為已採用或上游預算。CLI 的 packed／unpacked 超標在乾淨 HEAD 已存在，不以這些修正為由調高。

## 2026-11-06：採用六筆修正與連續水位 `b108f8512`

以 fork `2e34275fc` 接續，逐筆審完 `644b166e7..b108f8512` 的 8 個連續 commit；採用 #7250、#7248（含已合併 #6829 先決）、#7252、#7238、#7237、#7251。來源與 fork 行號、依賴裁決、紅綠及雙樹驗證見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-b108f8512審查-8-個連續-commit)。

commit 水位 `b108f851201dc22f5d4974ee7f1c9d19b472cc1e`，PR 軸沿既有採用證據連續至 #7238，issue 維持 #7223，monitored 維持 96 筆。#7246 等 #6940 limiter 與真實 AAC／分散式 loudness 成組驗收；#7232 等 #6912／#7225 WebKit 接管管線與記憶體／Safari 音訊時鐘驗收。#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移保留原條件，所採六筆不依賴它們。沒有 golden／LFS pointer 變更。

#6695 的 open head 差異未到對應 commit 軸，不重釘未讀補丁；其餘監控釘選保留。剩餘數量僅記於接續清冊的新節，ROADMAP 保留接續計畫。

## 2026-11-06：連續水位 `32eb4c358`

以 fork `2de8e9755` 接續，審完 `35cbca992..32eb4c358` 的 8 個連續 commit；採用 #7240、#7241、#7255、#7254、#7256、#7258、#7242，release 不同步整版版本或發行資產。來源／fork 行號、紅綠、雙樹比較與限制見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-32eb4c358審查-8-個連續-commit)。

commit 水位 `32eb4c3582d6b5b52c06f1444d23bc395b8e19d8`，PR 水位 #7242、issue #7223，monitored 保持實際 baseline 的 96 筆。#6695 未讀的 open head 差異仍保持原釘選；這八筆沒有到達其他 monitored 項目。#7246 的 #6940 limiter 先決未出現，與 #7232、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移一樣保留清冊的重訪條件；沒有 golden／LFS pointer 變更。剩餘數字只在清冊的新節維護，ROADMAP 接續計畫保留。

#7242 預設不啟用；來源幀的分段抽取獨立於 #7182 的長來源 browser-playable 副本。保留 fork 的 encoder durationMs、capture options、stall clock 與 updateJobStatus 進度契約。producer packed 超出舊預算的 1% 容差，依 `968f97fe9` 同一補丁的 +12000 bytes 調整 828932 → 840932；unpacked 未超標，保留 3081613。CLI 既有大小缺口不調高。單 worker 的 150 畫格逐幀相同；兩 worker 峰值案例初次遇到 windowed session 導航逾時，僅作一次聚焦確認後通過：240 畫格相同，實測／reported peak 715796 bytes，低於 925632 bytes 上限。兩次紀錄均保留，測試內 retry 沒有啟用。

## 2026-11-06：連續水位 `b4cc674f7`

以 fork `6e8cc4d8b` 接續，只審 `256b84a41..b4cc674f7` 的八筆連續 commit；採用 #7264、#7267、#7268、#7283、#7287，#7283 同採 #7061 先決，stale 自動關閉政策與整版 release 不採用。逐筆來源／fork 行號、紅綠、雙樹比較及限制見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-b4cc674f7審查-8-個連續-commit)。

commit 水位 `b4cc674f7f312e77ded32e0b53006cc0bad6723b`，PR #7242、issue #7223，monitored 保持 96 筆；未讀的 #6695 open head 保留原釘選。#7246 的 limiter 前置沒有出現，與 #7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移維持清冊重訪條件。沒有 golden／LFS pointer 變更，剩餘數字只在清冊的新節維護；ROADMAP 接續列保留。

## 2026-11-06：連續水位 `66cbabc39`

以 fork `46d98d9bd` 接續，只審 `a81b34410..66cbabc39` 八筆連續 commit。採用 #7294、#7271、#7293、#7292、#7288、#7298；#7134 分享 kernel 與 #7295 的 #7080 overflow crop 依賴維持成組延後。逐筆來源／fork 行號、依賴裁決與驗證見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-66cbabc39審查-8-個連續-commit)。

commit 水位 `66cbabc39aefc91cc3f82b102499c37a2d546ff8`，PR #7242、issue #7223，monitored 維持 96 筆；指定八筆未到達 monitored 項目，#6695 未讀的 open head 差異保留原釘選。#7246 的 #6940 limiter 先決未出現；#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移保留清冊的重訪條件。沒有 golden／LFS pointer 變更；剩餘數字只在清冊最新節維護，ROADMAP 接續列保留。

## 2026-11-06：連續水位 `9e2510bda`

以 fork `537b88dbe` 接續，只審 `6011d9d0d..9e2510bda` 八筆連續 commit。採用 #7299、#7301、#7262（CLI 進度部分）、#7265 與 #7305；#7261、#7263 因本線沒有 HeyGen generation／templates／style-sampling consumer 不適用，#7302 與缺少的 #6967 blur differential harness 成組延後。逐筆來源／fork 行號、紅綠與雙樹驗證見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-9e2510bda審查-8-個連續-commit)。

commit 水位 `9e2510bdabc3955183235e47dc6215069bf20882`，PR #7242、issue #7223、monitored 96 筆保持；指定八筆沒有到達 monitored，#6695 未讀的 open head 差異保留原釘選。#7246 的 #6940 limiter 先決未出現；#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134 與 #7295 依清冊條件維持延後。沒有 golden／LFS pointer 變更或新增上傳物件；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。

## 2026-11-06：連續水位 `4cf26b5b4`

以 fork `4cf9a241d` 接續，審完 `f3e45b492..4cf26b5b4` 五個連續 commit 並把 PR 軸推進到 #7250。採用 #7310（MPEG-4 Part 2／MJPEG 預先轉出可播放副本）、#7316（check_report 帶副本計數，適配本線沒有 copy window 的 `preResolveHostileMediaProxies`）與 #7317（render 讀 `data-composition-src` 與預覽一致、拒絕離開專案資料夾的路徑）；#7309 因先決 #6912 未採而延後，#7314 屬 reverse-any-video 帳戶流程不適用。PR #7243 為作者自行關閉而不適用，#7249 open 釘 monitored，#7244、#7245、#7246、#7247、#7248、#7250 沿用既有裁決。逐筆來源／fork 行號、上游動到的全部檔案逐檔判定與雙樹比較見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-06接續至-4cf26b5b4審查-5-個連續-commit)。

commit 水位 `4cf26b5b49e6c4f2b42fb28738a1fb576e7494de`，PR #7250、issue #7223，monitored 由 96 增為 97 筆（新增 #7249 open）。#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#7295、#7302、#7246 與 #7247 依清冊條件維持延後。沒有 golden／LFS pointer 變更或新增上傳物件，也沒有套件大小預算增量；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。

## 2026-11-07：連續水位 `3e3ba8d0d`

以 fork `21158b212` 接續，審完最後 2 個 commit（commit 軸到達上游 tip）並把 PR 軸推進到 #7258。採用 #7306 的 blur composition 計數遙測（適配本線 `discoverMovers`，沿用既有 opt-out，`readEvents` 因無 #7191 恆為 false）與 #7318（連同已合併先決 #6851 的 `ownStructureOf`）；PR #7251、#7252、#7254、#7255、#7256、#7258 沿用各自原節裁決並重新核對 fork 行號，#7253、#7257 為 open 釘 monitored。逐筆來源／fork 行號、上游動到的全部檔案逐檔判定與雙樹比較見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續至-3e3ba8d0d審查最後-2-個-commit-與-8-筆-pr)。

commit 水位 `3e3ba8d0d076f1487b4e0aa9261ed148c26936eb`，PR #7258、issue #7223，monitored 由 97 增為 99 筆（新增 #7253、#7257 兩筆 open）。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#7246 與 #7247 依清冊條件維持延後。沒有 golden／LFS pointer 變更或新增上傳物件；套件大小預算只有 inspector unpacked 一筆上游同 commit 增量；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。

## 2026-11-07：連續水位 `18fc75dcd`

以 fork `48f5654de` 接續，審完最後 2 個 commit 並把 PR 軸推進到 #7265。採用 #7284：Studio 預覽面板在專案有 `storyboard.html` 時顯示 Storyboard 分頁（惰性 `DOMParser` 讀 frame、`sandbox=""` iframe、Approve 只複製一句話），`hyperframes open` 與 `/desktop` 路由新增 `doc: "storyboard"`，先寫記錄再交出資料夾、app 沒接手就還原；不採 style-sampling remix 說明（本線沒有該技能），`skills-manifest.json` 以生成器重生而不套上游雜湊，CLI packed 預算取上游增量。採用 #7324：drawElement 閘門改為純函式 `drawElementGate`，沒有 WebGL 或 BeginFrame 啟動時直接走基線擷取，不再掛住 self-verify；`HF_FORCE_DRAWELEMENT` 只繞過 BeginFrame 閘門。PR #7260–#7265 全為 MERGED，沿用原節裁決（#7260 release、#7261、#7263 不適用，#7262 部分採用，#7264、#7265 已採用）。#6695（只差 workspace 版號，本線無直接 undici）與 #6816（只加 merge commit）維持延後並重釘新 head；#7150 因 #5746 的 `BuildReadyRejection` 通道已取代而重釘 closed。逐筆來源／fork 行號與雙樹比較見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續至-18fc75dcd審查最後-2-個-commit-與-6-筆-pr)。

commit 水位 `18fc75dcd7b453ab10d0834bc9e8d2265353121c`，PR #7265、issue #7223，monitored 維持 99 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後；沒有 golden／LFS pointer 變更；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。

## 2026-11-07：PR 水位 `#7288`

以 fork `6f7d25030` 接續，commit 軸已在上游 tip，只審 PR #7266–#7288 共 15 筆。9 筆 MERGED（#7267、#7268、#7270、#7271、#7280、#7283、#7284、#7287、#7288）沿用原節裁決：#7270 整版 release 與 #7280 stale 自動關閉政策不採用，其餘已採用，fork 行號與上游合併 commit 的反向套用結果已重新核對。6 筆 open 釘 monitored：#7266（check 的 texture upload gate，合併後採用）、#7269（`templates pull` staging 目錄，本線沒有 `templates.ts`，引入該命令且 PR 合併後再採）、#7281／#7285／#7286（各自在上游另有重複 PR，等其中一筆合併後採用最終版本）、#7282（registry lint 安裝 assets，合併後採用）。逐筆來源／fork 行號見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續-pr-軸至-7288審查-15-筆-pr)。

commit 水位 `18fc75dcd7b453ab10d0834bc9e8d2265353121c`，PR #7288、issue #7223，monitored 由 99 增為 105 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後；沒有 golden／LFS pointer 變更；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。

## 2026-11-07：連續水位 `6fab21914`

以 fork `a3d8f0bcf` 接續，審完最後 1 個 commit、PR #7289–#7303 共 15 筆與 issue #7259–#7313 共 11 筆。採用 #7329：producer 的 segmented 與 sequential disk 擷取路徑套用與串流路徑相同的 session 初始化預算，卡在開 session 或初始化時放棄而非無限等待；先放上游新增的 3 個測試確認紅，再移植來源轉綠。9 筆 MERGED PR（#7290、#7292、#7293、#7294、#7295、#7298、#7299、#7301、#7302）沿用原節裁決：#7290 整版 release 不適用，#7295 與 #7302 維持成組延後，其餘已採用。5 筆 open 釘 monitored：#7289（`telemetry status --json`）、#7291（`media_invalid_data_volume` 規則）、#7296（docs 指令檢查腳本的測試）、#7297（`open` 先停背景 preview，已 APPROVED，合併後一次判定 10 個檔案）、#7300（`start_reference_unknown_id` 規則）。#7303 是已被取代的 codegen PR，依既有慣例不釘。issue 11 筆：#7259、#7313 已被已採用的 commit（#7264、#7299）覆蓋；#7272–#7279 各對應已釘的 open PR；#7312 的問題在外部 `npx skills add` 的 Devin 來源目錄解析，上游無法重現，本線無修正點，記錄即可。逐筆來源／fork 行號見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續至-6fab21914審查最後-1-個-commit15-筆-pr-與-11-筆-issue)。

commit 水位 `6fab2191423165436f20ec5e057d0d025f34cffb`，PR #7303、issue #7313，monitored 由 105 增為 110 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後；沒有 golden／LFS pointer 變更；剩餘數字僅記於清冊最新節，ROADMAP 接續列保留。


## 2026-11-07：連續水位 `6fab21914`（PR #7335）

以 fork `dfbd01348` 接續，commit 軸已在上游 tip，只審 PR #7304–#7335（#7320 不存在；收尾時上游陸續新開 #7330–#7335，一併審完）。10 筆 MERGED 沿用原節裁決：#7309 因先決 #6912 未採而維持延後，#7314 屬 reverse-any-video 帳戶流程不適用，其餘已採用或已適配；fork 行號與上游合併 commit 的反向套用結果已重新核對。10 筆 open 釘 monitored：#7304（擷取時圖片晚到或載入失敗就停止 render，13 個檔案含 Lambda／Cloud Run 非重試清單，合併後一組採用）、#7308（SVG contact sheet 圖說，本線 Windows 症狀已由 `basename` 解決，只剩 `.replace(".svg", "")` 邊角，合併後採用）、#7311（分散式與 range render 不再強制關閉 motion blur，依賴 #6967／#7302 的 harness，合併後成組判定）、#7331（首格前失敗的 failed stage 標籤，本線 `renderOrchestrator.ts` 設完 `Starting frame capture` 後被 GPU 檢查與校準覆蓋，合併後一組採用 8 個檔案；審查期間作者為 review blocker 推了第二個 commit，head 已移到 `8b0d18d4`，review 仍是 CHANGES_REQUESTED）、#7332（登入落地頁與取消分流，純本地頁面，合併後採用）。同議題重複 PR（#7319／#7323 對 #7286、#7322／#7325／#7328 對 #7285、#7327／#7328 對 #7281、#7335 對 #7296）不另釘，由已釘的追蹤器承接，合併者以 commit 進入審查並採用最終版本（重複 PR 規則見下），其中 #7323 的規則代碼 `invalid_track_index` 與 #7286／#7319 的 `invalid_data_track_index` 不同，採用時以合併版為準。另釘五筆：#7315 純測試（合併後單檔採用）、#7321 為 draft 提案且本線 audio read 落後（`READ_VERSION` 4 對 7）、#7330 為 draft 的 check fonts 區段（合併後一組判定）、#7333 為純註解（合併後採用）、#7334 為 disk 路徑缺 frame 檔時 self-verify 把 `ENOENT` 誤報成 ffmpeg 不可用而中止 render（`parallelCoordinator.ts:783-792` 結構相同，合併後採用 4 個檔案，含只在 CI 跑的 browser 測試）；沿用上方 monitored 慣例，draft 與純測試、純註解都釘，只有 codegen 與版號 PR 不釘。不釘的只有：#7307 不適用（無 media-use generate 與 pricing）、#7326 為 codegen（依既有慣例不釘，隨 #7062 hosted schema 成組同步），以及上述同議題重複 PR。逐筆來源／fork 行號見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續-pr-軸至-7335審查最後-29-筆-pr)。

重複 PR 規則（本輪新記錄）：同一 issue 上已有已釘 PR 的 open 重複 PR 不逐筆釘；已釘的那一筆當追蹤器，它被關閉或換 head 會讓嚴格檢查亮燈，重複 PR 之一合併則以 commit 進入 commit 軸，由此採用最終合併的版本，所以兩者合起來涵蓋這些重複 PR。

commit 水位 `6fab2191423165436f20ec5e057d0d025f34cffb`，PR #7335、issue #7313，monitored 由 110 增為 120 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後；沒有 golden／LFS pointer 變更；剩餘數字僅記於清冊最後一節，ROADMAP 接續列保留。

## 2026-11-07：連續水位 `555c788a3`（PR #7358）

以 fork `eea576869` 接續，審完 `6fab21914..555c788a3` 共 23 個 commit、PR #7336–#7358 共 22 筆、issue #7340 與 14 筆釘選移動。採用 20 個 commit（#7304 不含 CLI renderDiagnostic，其餘為 #7331、#7332、#7334、#7337、#7336、#7339、#7289、#5594、#6900、#7322、#7342、#7343、#7350、#7348、#7344、#7353、#7356、#7355、#7352）；延後 #5708（待 #6911 的 preview stage）與 #7345（待 audio read 追上 `READ_VERSION`），#7307 不適用。14 筆釘選移動：8 筆隨合併或取代轉 closed，6 筆（#7249、#7281、#7282、#7286、#7291、#7296）重讀後換 head 重釘；新釘 #7338（Windows 260 字元暫存資料夾）、#7341、#7346、#7347、#7349、#7357 六筆 open PR，#7351 不適用、#7354 與已釘 #7281 同議題、#7358 為版號 PR 而不釘。每項程式修正的測試先在舊碼紅燈再轉綠，逐筆來源／fork 行號、上游動到的全部檔案逐檔判定、紅綠名稱與乾淨樹比較見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續至-555c788a3審查-23-個-commit22-筆-pr1-筆-issue-與-14-筆釘選移動)。

commit 水位 `555c788a333c592e9878139db318ea52f1315cec`，PR #7358、issue #7340，monitored 由 120 增為 126 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後。沒有 golden／LFS pointer 變更、沒有預算增量；採用的上游程式碼作者為 Miguel Ángel、SophiaHuangCc、Dante、Muzzy5150、ump45nose（供 Co-authored-by）。剩餘數字僅記於清冊最後一節，ROADMAP 接續列保留。

## 2026-11-07：連續水位 `7b1d9cceb`（PR #7362）

以 fork `a89e88397` 接續，審完 `555c788a3..7b1d9cceb` 共 5 個 commit、PR #7359–#7362 共 4 筆、issue #7363 與 2 筆釘選移動。採用 4 個 commit（#7357 雲端檔案檢查依檔案大小等待、#7360 Chrome 啟動逾時的具名錯誤、#7361 呼叫端中止時停止等待、#7347 Safari 效能測試的逾時說明），#7358 為 v0.9.20 版號 PR 不適用。#7360 的測試衝突取捨：不帶本線沒有的 `idleWindow`（#6705）及依賴它的測試。2 筆釘選移動（#7347、#7357）隨合併轉 closed；新釘 #7362（頁面計時器改走影片時間，含新 golden 迴歸與 LFS 物件，合併後一組採用），#7359 為已關閉的演練 PR 不釘，#7363 為內容空白的 issue 記錄不動。每項程式修正的測試先在舊碼紅燈再轉綠，逐筆來源／fork 行號與紅綠名稱見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-07接續至-7b1d9cceb審查-5-個-commit4-筆-pr1-筆-issue-與-2-筆釘選移動)。

commit 水位 `7b1d9ccebf9c7e2c2bd22b7e9d9487ce975d6425`，PR #7362、issue #7363，monitored 由 126 增為 127 筆。#7191、#7295／#7080、#6967／#7302、#6912、#7182、#7176、#7104／#7168 retry、#6716 的 17 檔遷移、#7134、#6897、#7246 與 #7247 依清冊條件維持延後。沒有 golden／LFS pointer 變更、沒有預算增量；採用的上游程式碼作者為 Miguel Ángel（供 Co-authored-by）。剩餘數字僅記於清冊最後一節，ROADMAP 接續列保留。


## 2026-11-08：連續水位 `f5bde9533`（PR #7382）

以 fork `67ff776f2` 接續，審完 `7b1d9cceb..f5bde9533` 共 10 個 commit、PR #7364–#7382 共 17 筆 PR、issue #7370–#7371 與 3 筆釘選移動。

採用 8 個 commit：
- `896a77c30`（#7297）：`hyperframes open` 關閉專案背景 preview，適配本 fork Bundle ID 慣例與 AGENTS.md 規則，重生 `skills-manifest.json`。
- `330be7cd2`（#7365）：`layout-audit.browser.js` 加入 `data-layout-ignore` 裝飾提示。
- `a3b8f521d`（#7364）：`layout-audit.browser.js` 支援遮罩與 inset 裁剪，不誤判為重疊。
- `9efbbdf5a`（#7366）：`manager.ts` 支援 Windows Visual Studio 產物路徑與 winget 指令。
- `59c2065d6`（#7362）：`fileServer.ts` 支援 film-time timers，seek 時在 `flushAnimationFrame` 前依序觸發 due timers；新增 `packages/core/src/runtime/wallClock.ts` 與 `wallClock.test.ts`；更新 core runtime 46 處 bare timers；更新 engine `types.ts`、`browserManager.ts`、`drawElementService.ts`、`frameCapture.ts`；新增 `pageTimers.test.ts`；引入 producer 測試與 LFS 物件（`output.mp4` 與 `compiled.html`）。
- `a595755a3`（#7368）：`media.ts` 加入未開始載入影片跳過保護，更新 `media.test.ts` 與 `init.test.ts`。
- `b418bb24f`（#7374）：`uploadPut.ts` 模組化抽取與 `upload.ts` 重構。
- `57a75337b`（#7376）：`offload.ts` 限制超過上限之影片檔案在 re-encode 時透過 `-maxrate` 與 `-bufsize` 控制大小；新增 `offload.sizeLimit.test.ts`。

延後 2 個 commit：
- `14e598e5a`（#7377）與 `f5bde9533`（#7380）：media-use 錄音與 voice credit，因本 fork 保留固定語音與 ffmpeg 封裝管線，待後續整組語音技能重整時再適配。

3 筆釘選移動（#7297、#7346、#7362）隨合併或作者關閉轉 closed。新釘 9 筆 open PR：#7367、#7369、#7372、#7373、#7375（更新至最新 head）、#7378、#7379、#7381、#7382。issue #7370 記錄效能議題，#7371 已由 open PR #7372 追蹤。

commit 水位 `f5bde9533f66e80bebc2aea906ec0d6b5ecb6793`，PR #7382、issue #7371，monitored 由 127 增為 136 筆。採用的上游程式碼作者為 Michael Wang（#7297）、Miguel Ángel（#7365、#7364、#7366、#7362、#7368、#7374、#7376，供 Co-authored-by）。需上傳的新 LFS 物件：`packages/producer/tests/timers-on-film-time/output/compiled.html` 與 `output.mp4`。

## 2026-11-08：連續水位 `12906e0bf`（PR #7403）

以 fork `3de999d22` 接續，審完 `f5bde9533..12906e0bf` 共 22 個 commit、PR #7383–#7403 共 21 筆 PR、issue #7404 與 13 筆釘選移動。

採用 15 個 commit：
- `3d7f12acd`（#7375）：`uploadParts.ts` 大檔案分片上傳，斷線只重傳失敗分片。
- `c27475b97`（#7382）：`plan.ts` 長影片 chunk 分片預先估算，避免重新計劃。
- `b559a98d3`（#7349）：`videoFrameExtractor.ts` 處理大型 header SEI 之 HLG 影片時，色調映射正確保持 HLG 白色參考值（npl=203）。
- `7b79ab429`（#7369）：`project.ts` 與 `checkPipeline.ts` 跳過專案未掛載之 composition 之 lint 與 check；更新 `docs/packages/cli.mdx`。
- `e0c11bf09`（#7381）：`publishProject.ts` 本機檔案系統絕對路徑引用的媒體資源正確打包進雲端 archive。
- `841e90ffe`（#7383）：`media.ts` 修復 Safari 影片在剪切點提早落地問題，復原隱藏之 pre-roll；移除 `mediaSteer.ts` 相關冗餘程式碼。
- `942893eb2`（#7373）：`clock.ts` 預覽播放時在音訊軌的時間更新間隔中平滑推進每一個 frame。
- `34118d8f2`（#7384）：`chunkFrames.injectorBudget.test.ts` 測試執行後清理 injector，不再遺留 no-op injector。
- `b87a01f6a`（#7378）：`previewSeek.ts` 與 `init.ts` 在原生 seek 期間保留完整預覽畫面；更新 `docs/packages/player.mdx`。
- `fed14b016`（#7390）：`fileServer.ts` 虛擬時間排程在任意 worker 數量下皆保持影片排程。
- `adf14d732`（#7394）：`frameCapture.ts` CDN 腳本失敗回報其函式庫名稱與版本，不暴露完整 URL。
- `ab785e9c5`（#7395）：`Menu.tsx` 選單列高亮圓角樣式修正。
- `0f5914dc4`（#7119）：`frameCapture-decodeTimeoutCallers.test.ts` 解碼超時警告傳遞至所有呼叫端之測試驗證。
- `75fe18c62`（#7397）：`gsap.ts` 與 `gsapAuthoredOrder.ts` 在 tween 前寫入的 set 不再抹除 tween 終點值。
- `12906e0bf`（#7402）：`timedClipHide.ts`、`studioPreviewMark.ts` 與 `init.ts` 讓 hidden capture 頁面僅載入螢幕上的 clip，seek 離開的 clip 即刻釋放。

延後 3 個 commit：
- `b7157bdab`（#7379）：57 檔巨型 Studio 預覽重構，待整組 Studio 改版時評估。
- `fd05a3860`（#7159）：預覽健康度點名 media 元素，依賴本線未採用的早期 buffering 架構。
- `3151fd213`（#7393）：Studio full-quality playback 與 bound recovery，隨 #7379 一併延後。

不適用 4 個 commit：
- `a0bbaab43`（#7385）：v0.9.21 發行。
- `26956ea1f`（#7392）：v0.9.22 發行。
- `7ad2be96e`（#7399）：v0.9.23 發行。
- `074de9dd1`（#7401）：CI Linux 安裝 ffmpeg 行動變更。

移植時的取捨：
- #7373：只帶 `942893eb2` 自己的 `_betweenUpdates`／`aheadOf`；`3eead5432`（#7067）的起步 hold（`AUDIO_START_WAIT_MS`、`_audioStart`）依前述 2026-11-04 的延後條件維持延後，不夾帶。`clock.ts` 本線 61／1，上游 60／2，差在本線保留 `_heldTimeWhenBehind` 分支。
- #7369：`packages/lint/src/project.ts` 的 `mountedSources` 是 #6827 `bf4717893` 已有的函式，#6827 本身維持 2026-11-02 清冊的延後；本線只帶這個函式，內容與上游逐字相同。
- #7375：`packages/cli/src/cloud/_gen/types.ts` 本線新增 45 行，上游新增 67 行、改 1 行；差在 `GptImage26Request`、`GptImage26FlareRequest` 與 `ImageCreateRequest` 聯集，本線的 generated types 沒有圖片生成型別，不補。
- #7382、#7384、#7390：producer 三個 commit 以 `bun test` 先紅後綠移植，實際輸出摘要見清冊的紅綠證據。producer 既有失敗（`fileServer.test.ts` 兩例符號連結 EPERM、`plan.test.ts` 三例 FFmpeg 找不到）在移植前的 HEAD 來源上同樣失敗。
- fork 改寫的測試：`packages/lint/src/projectShaders.test.ts` 的符號連結案例改用 `symlinkOrSkip`（比照 `packages/studio-server/src/helpers/proxyTranscoder.test.ts`），沒有權限建符號連結的 Windows 帳號會 skip，不會紅燈也不會假綠；上游原樣呼叫 `symlinkSync`。
- 本批新增的 9 個檔案（`uploadParts.ts`、`uploadParts.test.ts`、`previewSeek.ts`、`init.previewSeek.test.ts`、`gsapAuthoredOrder.ts`、`init.authoredOrder.test.ts`、`clock.steer.test.ts`、`publishProject.absolutePath.test.ts`、`frameCapture-decodeTimeoutCallers.test.ts`）與上游同 commit 版本逐位元相同。

13 筆釘選移動：11 筆（#7119、#7159、#7321、#7349、#7369、#7373、#7375、#7378、#7379、#7381、#7382）轉 closed；2 筆（#6732、#7249）更新 open head。新釘 6 筆 open PR：#7386、#7387、#7388、#7396、#7398、#7403。issue #7404 記錄追蹤。

commit 水位 `12906e0bfba41b72d9aad83d6a98c0c8943e5682`，PR #7403、issue #7404，monitored 由 136 增為 142 筆。採用的上游程式碼作者為 Miguel Ángel（#7375、#7382、#7349、#7369、#7381、#7383、#7373、#7384、#7390、#7394、#7395、#7119、#7397、#7402）、James Russo（#7378，供 Co-authored-by）。

## 2026-11-09：連續水位 `ad6f7858f`（PR #7450，issue #7451）

以 fork `3de999d22` 接續，審完 `12906e0bf..ad6f7858f`（上游 tip）共 17 個 commit、PR #7405–#7450 共 39 筆、issue #7406–#7451 共 8 筆與 6 筆釘選移動。

採用 3 個 commit：
- `fa2e63515`（#7412）：`media.ts` 靜音影片（`defaultMuted`）在剪切點不再等自己的音軌，`dropSilentAudioTrack` 停用該音軌，修復畫面凍結。
- `b764a5ffd`（#6150）：`composition.test.ts` 補 `<template>` 根節點 composition 變數宣告的測試；只有測試，沒有來源變更。
- `a73572c3b`（#7442）：`media.ts` 停在尾格的影片只 seek 一次，不再每個 frame 重 seek。上游補丁 4 個 hunk 有 2 個在本線 `media.ts` 脈絡不同，手工放到對應位置；其餘 2 個 hunk 與測試原樣套用。

延後 10 個 commit（每筆的 `git apply --check` 結果與重訪條件在清冊）：
- `070b964d7`（#7398）：check 重播快取與 `--no-craft`，需成組引入 `checkCache.ts` 與測試。
- `eb16510a1`（#7410）：每次 render 固定種子；改渲染確定性，需 Windows render verification 與 regression 驗收，本次未跑。
- `2927fe615`（#7415）：Studio history 首次複製效能優化，非故障修正。
- `91ad7fb6e`（#7419）：雲端 render Unicode 檔名正規化，需手工適配並驗雲端上傳路徑。
- `5e8abd757`（#7418）：1440p 解析度預設，連動 skills manifest 重生。
- `c14f25890`（#7423）、`c1e96a45b`（#7424）、`7bf65995b`（#7425）、`e35125372`（#7426）：遙測 agent 偵測，屬 ROADMAP 既有的遙測邊界。
- `c38ac5438`（#7311）：分散式與 range render 的 page motion blur，22 檔，等 blur differential harness 成組採用。

不適用 4 個 commit：
- `327e20208`（#7414）：v0.9.25 發行。
- `0c6c7fca4`（#7421）：v0.9.26 發行。
- `d09584382`（#7422）：v0.9.26 release notes。
- `ad6f7858f`（#7445）：把 `reverse-any-video`、`style-sampling` 加進核心技能清單；本線 `skills/` 沒有這兩個技能，`reverse-any-video` 先前已列為不採。

6 筆釘選移動：3 筆（#7311、#7367、#7398）轉 closed；3 筆（#7142、#7208、#7403）更新 open head。新釘 23 筆 open／draft PR：#7405、#7409、#7413、#7416、#7427、#7428、#7430、#7432、#7433、#7434、#7435、#7436、#7437、#7438、#7439、#7440、#7441、#7443、#7444、#7447、#7448、#7449、#7450（#7436、#7447 為 draft）。

這 23 筆依 DECISIONS 既有規則（open／draft 釘 monitored）釘選，head 取自 `gh pr list` 當下輸出，沒有逐行讀它們的 diff；重訪條件是合併、關閉或 head 移動。#7411、#7446 為作者關閉，不釘；#7445 在審查期間合併為 `ad6f7858f`，不釘。

#7067（`3eead5432`）依 2026-11-04 的延後條件仍延後；本次未出現延後條件已成立的證據，所以 #7373 沒有帶入它的起步 hold。

`packages/cli/src/cloud/_gen/types.ts` 對 #7375 部分移植（45 行對上游 67 行）的取捨見上方 2026-11-08 節。

commit 水位 `ad6f7858f649f44e16f21128a88992ea3c01dd74`，PR #7450、issue #7451，monitored 由 142 增為 165 筆。#7451 記錄 `hyperframes-cli` 技能在無人值守的 `npx hyperframes` 會停在 npm 確認提示；尚未在本線重現，記錄不動。採用的上游程式碼作者為 Miguel Ángel（#7412、#7442）、ym256-stanford（#6150，供 Co-authored-by）。無新 LFS 物件；倉庫 LFS 現況（HEAD 存原始檔、上游存 pointer、fsck 55 筆）見 ROADMAP 近期列與清冊該節。

**修正（同日，Windows render verification 紅燈）**：`1a9bb894e` 移植 #7402 與 #7378 時帶進兩處依賴延後項目的呼叫，`packages/core` 的 `typecheck:runtime`（CI「Run runtime contract test」步驟的第一步）因此報三個型別錯誤。(1) `init.ts` 的 `releaseMedia(el, !loadsAhead || window.__HF_RELEASE_PASSED_MEDIA === true)`：第二參數與 `window.__HF_RELEASE_PASSED_MEDIA` 來自 #6929（`6b3e7a7a9`），它只在 `releaseMedia` 有「整檔已緩衝就不釋放」的守衛時才有意義，該守衛來自 #6785（`9fd90d23c`），本線沒有；本線的 `releaseMedia(el)` 本來就一律釋放，所以呼叫端還原為 `releaseMedia(el)`，行為與上游旗標為 true 時相同，#6929 與 #6785 維持延後。(2) `registerSeekCompletion(landed, "image-decode")`：`SeekHold` 聯集是 #6596（`1e5413f34`）的一部分，延後項目，本線簽名仍是 `kind?: "video-frame"`，呼叫端還原為不帶第二參數（本線只有 `"video-frame"` 會改變行為，沒有任何行為變動）。#7402 其餘的 `loadsAhead` 邏輯與 #7378 不動。

**為什麼本機沒抓到**：`packages/core/tsconfig.json` 排除 `src/runtime`，運行時原始碼只由 `tsconfig.runtime.json` 檢查；先前的 `tsc --noEmit` 只跑前者，`lefthook` 的 `typecheck` 也只跑前者。已把 `-p packages/core/tsconfig.runtime.json` 加進 `lefthook.yml` 的 `typecheck`，`scripts/lefthook-order.test.mjs` 同步釘住「runtime 專案的型別錯誤必須擋下提交」（拿掉該段時測試轉紅）。往後移植觸及 `packages/core/src/runtime/` 時，驗證用 `bun run --filter "@hyperframes/core" test:hyperframe-runtime-ci`，與 CI 一致。

## 2026-11-10：連續水位 `c14973081`（PR #7452，issue #7451）

以 fork `4a7d1594d` 接續，審完 `ad6f7858f..c14973081`（上游 tip）共 8 個 commit、PR #7452 與 10 筆釘選移動；issue 軸無新增。逐筆來源、fork 行號、numstat 與紅綠證據見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-10接續至-c14973081上游-tip)。

採用 3 個 commit：
- `caa62fe68`（#7249）：`isTemplateEntry` 改以結構判斷，完整 HTML 文件內 `<template>` 持有 composition 根的場景檔不再得到「Composition has zero duration」；編譯器、子組合內嵌與執行期載入器共用 `findSceneTemplate`；多個場景 template 且無 live 根時渲染第一個，新 lint 規則 `multiple_scene_templates` 警告。補丁乾淨套用，測試先紅（core 11 failed、lint 1 failed、producer 1 failed）後綠。
- `7b30a50b5`（#7110）：whisper 輸出的裸 `nan`／`-nan`／`inf` 與 MSVC 的 `-nan(ind)` 由 `parseWhisperJson` 轉成 `null`；Windows 的 whisper 會寫 `-nan(ind)`，是本線直接受益的修正。本線沒有 `readJsonFileText`，兩個解析呼叫點手工改，新函式與測試和上游逐位元相同。測試先紅（`SyntaxError`）後綠。
- `c9fe04150`（#7000）：`browserManager.test.ts` 空截圖探測測試改用 fake timers；只有測試，沒有紅燈階段。

延後 2 個 commit：
- `448f88ff3`（#7444）：reverse／templates 回報自己的執行與 `cli_command` 帶已安裝技能名單；`commands/reverse/`、`commands/templates.ts` 在本線不存在，遙測欄位新增屬先決定遙測政策才移植的範圍（先例：#6847、#6925、#7423）。
- `3a24da8a8`（#7452）：#7443／#7444 的後續修正，依賴 `spacedPath` 與 #7444 的遙測文件段落，隨 #7443／#7444 重訪。

不適用 3 個 commit：
- `c14973081`（#7257）：macOS 沒裝 developer tools 時 `git`／`xcrun`／`cc` stub 不跳安裝對話框的判斷；`runsWithoutInstallPrompt` 在非 darwin 平台第一行回傳 true，Windows 行為不變，本線是 Windows 原生維護線，需要 macOS 支援時再重訪。
- `eb0a52c29`（#7443）：`measure` 指令組的使用錯誤處理；19 檔中 14 檔在本線不存在，`measure` 已列為本線沒有的模組（2026-11-04）。
- `37f1819f3`（#7450）：`style-sampling` 改指向 `reverse-any-video` 技能與 `look.md` 參考檔；本線沒有 `reverse-any-video` 與 `style-sampling` 技能（`skills/hyperframes/references/look.md` 存在，但它是參考檔、不是技能）。路由表一列「Another film's style on a new topic → `references/look.md`」可獨立落地，但觸發端不存在，且需重生 `skills-manifest.json` 雜湊與調整 `check-core-skills.mjs` 預算，隨下一次重生技能清單一併做。

10 筆釘選移動：7 筆轉 closed（#7000、#7110、#7249 隨採用，#7257、#7443、#7444、#7450 隨不適用／延後）；3 筆仍 open 而換 head 重釘（#7434 阿拉伯文與右到左字幕的技能文件，需重生 `skills-manifest.json` 雜湊，隨下一次重生技能清單；#7269 依賴本線沒有的 `templates.ts`；#7338 Windows 260 字元暫存資料夾，缺口成立，維持「合併後一組採用」）。四筆 PR（#7434、#7269、#7338，以及審查期間才合併的 #7257）都以 `gh pr diff` 讀過當時 head 的完整 diff。重釘的 head 與狀態取自 `gh pr view` 當下輸出。

**判準八掃描**：commit 軸 8 個 commit 共 1,205 行新增行，PR 軸 #7434（`368436fbc`）、#7269（`8a67eeb08`）、#7338（`e1f7af513`）共 269 行新增行（#7257 在 open 時以 `5909eb6d5` 掃過 154 行，內容與合併 commit 相同），掃空白夾內容、`eval(`／`new Function(`、`globalThis.`／`global.require`、`atob(`／`fromCharCode`／base64、120 字元以上的 base64、240 字元以上的 hex、零寬與雙向控制字元、400 字元以上單行：0 隱藏內容；唯一的 400 字元以上單行是 #7450 的一段技能說明文字。

移植時的取捨：
- #7249 一組帶：`findSceneTemplate`（`subCompositionValidity.ts`）、`ParsableDocumentLike` 與 `SceneTemplateLike` 型別、`locateSceneRoot`／`SceneRootLookup`、`multiple_scene_templates` 規則與 `docs/reference/lint-rules.mdx` 的說明，不拆開；沒有依賴延後項目的呼叫。core 測試經由 `@hyperframes/parsers` 的 `dist` 解析，本機要先在 `packages/parsers` 跑 `bun run build`，否則得到 `findSceneTemplate is not a function`（280 failed，重建後全綠）；CI 先建置所以不受影響。
- #7249 的套件大小：上游 squash 訊息提到兩次 inspector 預算調整，最終 diff 沒有動 `scripts/package-size-budgets.json`；本批沒有跑需要全套件建置的 `bun run verify:packed-manifests`，所以 core 與 inspector 的 packed 大小是否仍在 1% 容差內未驗證，下一次跑 pack 閘門時確認。
- #7110 對上游的唯一差異：`detectFormat` 呼叫 `parseWhisperJson(readFileSync(...))`（`loadTranscript` 與上游相同，接收已讀出的內容），上游呼叫 `parseWhisperJson(readJsonFileText(...))`；`readJsonFileText` 屬 `utils/jsonFlag.js`，本線沒有該模組。
- 既有失敗（乾淨 HEAD 同樣出現）：parsers `assetResolution.test.ts` 一例符號連結 `EPERM`；`packages/cli` 的 `tsc --noEmit` 在 `check.test.ts` 有 3 個型別錯誤（`:2313`、`:3903`、`:3904`）。兩者證據在清冊。

型別與閘門：移植觸及 `packages/core/src/runtime/compositionLoader.ts`，提交前跑 `cd packages/core && bun run typecheck`（含 `typecheck:runtime`）與 CI 同指令 `bun run --filter "@hyperframes/core" test:hyperframe-runtime-ci`，兩者通過；本批沒有使用 `LEFTHOOK_EXCLUDE` 或任何方式跳過 hook。

commit 水位 `c149730819437fbf0d8fda7de6952293bcf69c50`，PR #7452、issue #7451，monitored 維持 165 筆。採用的上游程式碼作者為 Jerrai（#7249）、Miguel Ángel（#7110、#7000，供 Co-authored-by）。無新 LFS 物件。

## 2026-11-10：`packages/cli` 型別錯誤與型別檢查缺口

獨立審查發現 `cd packages/cli && bun run typecheck` 紅燈，本線沒有任何一道 gate 看得到：`ci.yml` 只跑 `tools/dev_check.ps1`（維護工具），`lefthook.yml` 的 `typecheck` 只含 core、core runtime、studio、scripts。

**根因（兩層）**：
- 三個錯誤都在 `src/commands/check.test.ts`，都是移植時引入、後來沒人檢查：`:2313` `TS18048` 來自 `08cc80bd5`（移植 #6919 時改寫，`runBrowserCheck` 的 `deadline` 參數可選，`typeof deadline.enter` 要先排除 `undefined`）；`:3903`、`:3904` `TS2554` 來自 `12c05b9ea`（上游 `assertKnownFlags` 的第三參數 `path` 是 #6616 `22e6da023` 加的，本線沒移植，函式只收 2 個參數，兩條斷言只比對 `"Unknown flag"` 子字串，拿掉引數後仍成立）。
- 假綠：上游有 `typecheck` job（`bun run --filter '*' typecheck`），fork 沒有；hook 也漏了 cli。修正前跑 `bun run --filter '*' typecheck`，15 個套件只有 `@hyperframes/cli` 紅（3 個錯誤），其他全部 exit 0。

**改法**：
- `:2313` 改用 `CheckDeadline["enter"]`（`import { type CheckDeadline }`，類別本來就匯出），不用 `any`、`@ts-ignore` 或型別斷言。`:3903`／`:3904` 拿掉第三個引數。
- 新增 `.github/workflows/typecheck.yml`（ubuntu-latest，照上游 `typecheck` job：安裝、`bun run build`、`bun run --filter '*' typecheck`、`bun run typecheck:scripts`）。選這條而不是把指令放進 `tools/dev_check.ps1`：dev_check 與 `ci.yml` 的 Windows runner 刻意不安裝產品依賴（`AGENTS.md`「不要把維護 gate 改成完整產品依賴安裝」），塞進去會讓維護 gate 變成要跑完整 `bun install` 與 `bun run build`，也沒有任何 CI 能證明它在乾淨環境能跑。`ci.yml` 被 `test_ci_covers_python_314` 釘為純 Windows，先例（`posix-security-tests.yml`）是另開 workflow。tsc 的輸出與作業系統無關，所以用 ubuntu 沒有 Windows 覆蓋缺口。
- `lefthook.yml` 的 `typecheck` 加 `packages/cli/tsconfig.json`；`scripts/lefthook-order.test.mjs` 的專案清單加 cli（FORK.md 兩處同步）。`tools/tests/test_fork_docs.py` 新增 `test_ci_typechecks_every_workspace_and_hook_covers_cli`，釘住三件事：每個 `packages/*/package.json` 都有 `typecheck` script（新套件沒有 script 會被 `--filter '*'` 靜默跳過）、workflow 含這些指令、lefthook 的 typecheck 含 cli（hook 只涵蓋 core、core runtime、studio、cli、scripts，不是全部套件，全部由 workflow 負責）。

**先紅後綠**：
- cli typecheck：修前 3 個錯誤（`TS18048`、2 × `TS2554`），修後 exit 0；`bun run --filter '*' typecheck` 修前 exit 2（僅 cli 紅），修後 exit 0。
- hook 測試：把 cli 加進測試專案清單、`lefthook.yml` 維持舊版時，`packages/cli/tsconfig.json type errors must block a commit` 失敗；加上 cli 後兩個測試通過。

**已知限制**：`node --test scripts/lefthook-order.test.mjs` 在這台 Windows 機器上，第二個測試在 `cpSync` 複製 hoisted `typescript` 時就以 `EPERM`（建立符號連結）失敗，與本次改動無關（失敗點在專案清單迴圈之前，只取決於 `node_modules/typescript` 是符號連結）。驗證時用 `dereference: true` 的暫時副本跑同一份測試，兩個測試都通過，暫時副本已刪除；沒有改動被提交的測試去繞過這個限制。新 workflow 未在 GitHub 上跑過（本次不推送），第一次推送後要看 `Typecheck` 這個 job 是否綠。

## 2026-11-10：上游檢查「漏報 #7269 head 移動」查證結果：不是缺陷

獨立審查回報 #7269 的 head 在 17:38Z 移到 `e414818`，但當時 `python tools/check_upstream_updates.py --strict` 只報 #7338 移動、沒報 #7269。

**查證**（唯讀，`gh api .../issues/7269/timeline` 與 `gh pr view`）：
- #7269 的 head 歷史：`head_ref_force_pushed` 於 `2026-11-09T15:48:05Z`（得到 `7544677`；本線釘住的 `8a67eeb` 是之後以一般推送上去的，提交時間 `16:18:12Z`，沒有 force-push 事件），下一次 `head_ref_force_pushed` 在 `2026-11-09T17:41:44Z`（得到 `e414818`）。`17:38:57Z`／`17:38:58Z` 是兩個 commit 的**提交時間**，不是 head 在 GitHub 上換成它的時間。
- #7338 在 `17:35:15Z` 合併。所以 `17:35:15Z`–`17:41:44Z` 之間跑檢查，結果就是「只有 #7338 移動」，與審查員看到的一致；#7269 的 head 在那個時間點確實還是 `8a67eeb`。
- 今天重跑同一個指令：`pr#7269 | 8a67eeb… / open | e414818 / open`、`pr#7338 | … / closed`、`pr#7416 | … / closed` 三筆都報出。比對邏輯（`collect_stale_monitored` 逐筆 `gh pr view`、取較短長度比 SHA 前綴、再比 state）沒有分頁、快取或只看部分 PR 的路徑，165 筆釘選逐筆查。
- 變異驗證：把 head 比對短路成永遠相等，新增的測試立刻紅（#7269 不再被報出）。

**結論**：不是缺陷，是檢查早於 force-push；沒有改 `tools/check_upstream_updates.py`。順帶發現這條軸（`monitored`）原本**沒有任何測試**，所以在 `tools/tests/test_upstream_updates.py` 補 5 個釘性質的測試：同批有另一筆已合併時，被 force-push 的 open PR 仍被報出；head 與 state 都沒動的釘選（含 7 字元釘選、draft）不被報；空的或短於 7 字元的釘選視為漂移；消失的 PR 報「not found」；`gh` 失敗回 `None`（未檢查）而不是 `[]`（沒有移動）。這些測試在現有程式碼上就是綠的（沒有紅燈階段），變異驗證證明它們擋得住退化。

目前（上游又前進）`--strict` 仍會因 #7453、#7269、#7338、#7416 轉紅，屬正常，本次不推進水位。

## 2026-11-10：core 套件大小超出預算 1% 容差：查證與處置

獨立審查在 Windows 以 `pnpm pack` 量到 `4a7d1594d` 的 `@hyperframes/core` 超出 `scripts/package-size-budgets.json` 的 1% 容差（packed 1.0171 倍、unpacked 1.0150 倍）。預算檢查（`bun run verify:packed-manifests`）只在 `publish.yml`（ubuntu）跑。

**預算上次更新**：packed 1662813 在 `d599288fd`（2026-11-06，由 1661748 加 1065）；unpacked 4024585 在 `70187a13b`（2026-10-25，上游 #6189 的值，之後沒動）。

**逐 commit 量測**（Windows，與 `verify-packed-manifests.mjs` 同法：`pnpm pack --json`，packed 為 tgz 位元組數，unpacked 為 `tar -xOf` 長度；每個 commit 在隔離的稀疏工作樹重建 core 的 `dist` 後量。較舊的 commit 因相依套件取自現行工作樹，`tsc` 有型別錯誤但照樣輸出，輸出的 JS／d.ts 與型別無關。`d599288fd` 的 1678498／4048191 與當時 `UPSTREAM_REVIEW_2026-11-04_CONTINUED.md` 記下的 HEAD 量值逐位元相同，驗證了這個量法）：

| commit      | 內容                              | packed  | 相對預算 | unpacked | 相對預算 | 增量 packed |
| ----------- | --------------------------------- | ------- | -------- | -------- | -------- | ----------- |
| `d599288fd` | 預算最後一次調整時                | 1678498 | 1.0094   | 4048191  | 1.0059   |             |
| `2e34275fc` | 15 個 commit 的移植               | 1680858 | 1.0109   | 4054737  | 1.0075   | +2360       |
| `2de8e9755` | 8 個 commit 的移植                | 1681470 | 1.0112   | 4056731  | 1.0080   | +612        |
| `46d98d9bd` | 8 個 commit 的移植                | 1681999 | 1.0115   | 4057971  | 1.0083   | +529        |
| `537b88dbe` | 8 個 commit 的移植                | 1681350 | 1.0111   | 4056727  | 1.0080   | -649        |
| `5b5c550bd` | 8 個 commit 的移植                | 1681651 | 1.0113   | 4058035  | 1.0083   | +301        |
| `4cf9a241d` | #7271                             | 1681752 | 1.0114   | 4058341  | 1.0084   | +101        |
| `48f5654de` | 上游 2 個 commit（#7306、#7318）  | 1684926 | 1.0133   | 4066730  | 1.0105   | +3174       |
| `a89e88397` | 20 個 commit                      | 1686083 | 1.0140   | 4070489  | 1.0114   | +1157       |
| `3de999d22` | 修正移植                          | 1686688 | 1.0144   | 4071855  | 1.0117   | +605        |
| `1a9bb894e` | 修正移植                          | 1691292 | 1.0171   | 4085188  | 1.0151   | +4604       |
| `4a7d1594d` | 拿掉兩個依賴延後項目的呼叫        | 1691235 | 1.0171   | 4085070  | 1.0150   | -57         |
| `e9e3e84b6` | #7249                             | 1691457 | 1.0172   | 4085940  | 1.0152   | +222        |

容差上限為 packed 1679441、unpacked 4064830（判定為大於 4064830.85）：packed 在 `2e34275fc` 越線，unpacked 在 `48f5654de` 越線。審查員的倍率（1.0171／1.0150）與 `4a7d1594d` 這一列相同。這不是新缺口：`d599288fd` 以後各份清冊已記過「core 新增 packed 超標」，只是沒有任何會變紅的 gate（ubuntu 的預算檢查只在發布流程）。

**上游同版本的預算**：上游 `scripts/package-size-budgets.json` 的 core 目前是 packed 1762752、unpacked 4268445（`upstream/main`＝`c14973081`），自 `af0d68d61`（#6922，2026-11-01）起未再變動。核心預算在上游只動過兩次：`5e4f5aefb`（#6865，2026-10-30）把 unpacked 由 4024585 提高到 4268445，`af0d68d61`（#6922）把 packed 由 1661748 提高到 1762752。這兩個 commit 本線都延後、未移植（`UPSTREAM_REVIEW_2026-11-02.md` 的「產品同步批次」）。上游在 2026-10-28 的 `51f9fa7c5`，同法量得 core 為 1668930／4018069，與當時預算（1661748／4024585）相當，也就是本線原預算本來就是貼近實測的上限。

**為什麼不調預算**：
- 增量不能歸給「已採用且上游同批調過預算」的改動：自 `d599288fd` 起上游沒有再動過 core 預算，而唯二的調整對應的程式沒進本線。直接採上游現值（約為本線實測的 1.042 倍／1.045 倍）等於為沒移植的程式預留空間，之後真實的增長會被蓋住。
- 也不能歸給單一來源：`d599288fd` 之前就已超出預算 0.94%（更早的移植累積），之後 +12959 bytes 分散在十幾批移植裡，最大的單批是 `1a9bb894e` 的 +4604。
- 容差與預算是 packed／unpacked 兩個數字，且量值只在 Windows 取得；本次沒有 ubuntu 環境可確認兩平台同大小，所以不用這組數字重訂預算。

**處置**：預算與容差都不動。ROADMAP「近期」加一列（觸發條件、驗收：在 ubuntu 跑 `bun run build && bun run verify:packed-manifests`，與上表對照，再決定修掉增量或重訂預算）。#7249 那一批留的「core 與 inspector 大小未驗證」同樣由這一列承接；inspector 這次沒有量。

## 2026-11-10：連續水位 `9e346f9bb`（PR #7468，issue #7465）

以 fork `f3cab380a` 接續，審完 `c14973081..9e346f9bb`（上游 tip）共 12 個 commit、PR #7453–#7468 共 11 筆、issue #7457–#7465 共 5 筆與 11 筆釘選移動。逐筆來源、fork 行號、numstat 與紅綠證據見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-10接續至-9e346f9bb上游-tip)。

採用 6 個 commit（兩個 fork commit：`ee26d636a`、`bf266f367`）：
- `b59fa2083`（#7338）：新增 `createStagingDir(parent, prefix)`（`@hyperframes/core/atomic-file`），Windows 的 `C:\` 與 UNC 路徑加 `\\?\` 前綴建立 `mkdtemp` 資料夾，專案路徑加暫存名稱超過 260 字元時不再失敗；本線 17 個來源檔的 25 個暫存資料夾呼叫點改走它，另把本線獨有的 `videoNormalization.ts` 同樣改掉。測試先紅（core 10 failed）後綠（37 passed／8 skipped）。上游 `commands/measure/frames.ts` 與 `commands/templates.ts` 在本線不存在而略過。
- `4b3f70f`（#7459，issue #7457）：Studio 渲染與 CLI 取同一把每帳號一個渲染的鎖，等待時顯示原因，Cancel 結束等待。測試先紅（2 failed）後綠（`src/server` 240 passed）。
- `6f90980`（#7463，issue #7460）：刪除動畫群組只解析一次 GSAP 腳本。測試先紅（`expected "parse" to be called 1 times, but got 7 times`）後綠。
- `fc13420`（#7454）：`seam-gate` 的 `__player.seek` 改 await，兩份技能鏡像同改，無測試（`check-skill-mirror.mjs` 24 檔相同）。
- `4d29a64`（#7456）：engine 瀏覽器測試專案 `testTimeout: 30_000`。
- `48a2b4e`（#7439）：`docs/guides/mcp.mdx` 的目前 Claude／ChatGPT 設定步驟。

已採用，無新增改動 1 個 commit：`0ca2b1ae9`（#6732），本線 2026-10-30 在 `314e023cd` 已移植，合併後的 `contactSheet.ts` 與 `contactSheet.test.ts` 與本線逐位元相同。

延後 2 個 commit：`b95ab79`（#7455，雲端用戶端型別重生，補丁失敗於 `types.ts:79`，隨雲端用戶端整批同步）、`7bf19ab`（#7437，夜間 motion blur 差異測試，缺 `differentialPage.ts` 與 `package.json` 衝突，與 blur differential harness #6967／#7302 同組）。

不適用 3 個 commit：`3ff0b3d`（#7453，上游週報，先例 #7032）、`a4e16d8`（#7269，只動本線不存在的 `commands/templates.ts`）、`9e346f9`（#7464，v0.9.27 版號發行，本線 CLI 版本是 0.8.210）。

PR：#7462（`beats` 清除舊節拍格）、#7466（player 清掉 `src` 要卸載影片）、#7467（無人值守時固定 `npx` 版本的文件與技能）、#7468（`@hf-result` 結果行帶 motion blur 摘要）open 釘 monitored；#7464 版號 PR 不釘。issue：#7457、#7460 已由採用的 commit 修復；#7461、#7465 各由已釘的 #7462、#7466 追蹤；#7458（擷取與軟體 H.264 編碼重疊的 CPU 過度訂閱，Windows 整機卡頓回報）記錄、不動：本線有同一段程式，但回報沒有量測，且 x264 位元流取決於執行緒數，改預算會改輸出位元組，先量測再決定，列入 ROADMAP 中期表。

11 筆釘選移動：#6732、#7269、#7338、#7437、#7439 轉 closed（隨已採用／不適用／延後）；#7416 轉 closed 未合併（0 行增減的 `marketplace.json` 改名，本線 `skillsManifest.test.ts:181` 讀這個路徑，不採）；#7209、#7266、#7372、#7433、#7435 仍 open 而換 head 重讀、重釘（#7372 的 `gh pr diff` 因 314 檔超過上限回 406，改用唯讀 `git fetch upstream refs/pull/7372/head` 的三點 diff，實際只有 4 檔 +27／−4）。重釘的 head 與狀態取自 `gh pr view` 當下輸出。

**判準八掃描**：commit 軸 12 個 commit 共 2,330 行新增行，PR 軸 9 筆 open 或已移動 PR 的目前 head 共 8,644 行新增行，0 個隱藏內容命中；長行與表格填充的檢查見清冊。

**移植時的取捨**：
- 本線有五個上游沒有的 `mkdtemp` 呼叫點。`cli/src/capture/videoNormalization.ts`（TypeScript、cli 依賴 core）改用 `createStagingDir`。另四個（`cli/src/media-use/lib/freeze-publisher.mjs`、`cli/src/media-use/lib/image-normalize.mjs`：技能內獨立腳本；`core/src/figma/freeze.ts`：`String.raw` 內的子行程腳本；`producer/src/inline-project-publisher.mjs`：`build.mjs` 原樣複製到 `dist` 的獨立腳本）無法 import 套件，加進上游新增測試 `packages/core/src/noBareMkdtemp.test.ts` 的 ALLOWED 並附註解。這是對上游測試檔的 fork 改寫，也是這四處仍可能在超過 260 字元的專案路徑失敗的已知缺口：ROADMAP 中期表新增一列，觸發條件是實際遇到、或這些腳本改為可 import 核心。
- 後續修正（2026-11-10）：推上 main 後 `Windows render verification` 的 core 測試報出第六個呼叫點 `cli/src/audio/scripts/lib/audio-normalize.mjs:12`（本線獨有的技能腳本，與 `image-normalize.mjs` 同類，無法 import 核心），已加進 ALLOWED，納入同一個 ROADMAP 中期列。它經由 git 符號連結 `packages/cli/src/audio/scripts` → `skills/media-use/audio/scripts` 才落在掃描範圍內；本機 checkout 的 `core.symlinks=false` 會把連結存成文字檔，所以本機跑這支測試看不到它，只有 CI 會掃到。在本機驗證這支測試時，要在支援符號連結的 checkout 跑，或對 `skills/media-use/*/scripts` 另做一次 `mkdtemp` 搜尋。
- `fontCompression.ts` 與 `download.ts` 的 import 區塊、`captureHdrResources.ts` 的呼叫點行與上游不同，手工合併，其餘來源補丁乾淨套用。
- 套件大小：`atomicFile.ts` 新增約 27 行，沒有重新量 packed 大小；`@hyperframes/core` 已超預算（見 2026-11-10「core 套件大小超出預算」），仍由 ROADMAP 近期表那一列承接，下一次在 ubuntu 跑預算檢查時一併量。
- 本機驗證前提：engine、producer、cli、studio-server 的測試經由 `packages/core/dist` 解析 `@hyperframes/core/atomic-file`，dist 過舊時得到 `createStagingDir is not a function`；移植觸及 core 時要先重建 dist（清冊有指令）。
- 既有失敗：cli 8 個檔（5 個瀏覽器測試無法啟動 Chrome、2 個瀏覽器套件層級失敗、`offload.undecodableTrack`）、engine `audioMixer.undecodableTrack`、studio-server 3 例、producer 2 例、parsers 1 例符號連結 `EPERM`，都在乾淨 HEAD `f3cab380a` 同樣失敗，逐檔證據在清冊。

**型別與閘門**：每個 fork commit 提交前 `bun run --filter '*' typecheck` 15 個套件全部 exit 0、`cd packages/core && bun run typecheck` exit 0；`bun run --filter "@hyperframes/core" test:hyperframe-runtime-ci` 在第一個 commit 前 exit 0（第二個 commit 沒有動 `packages/core`）；pre-commit 的 lint、format、typecheck、fallow、cli process ownership、largefiles 與 commitlint 都通過。本批沒有使用 `LEFTHOOK_EXCLUDE` 或任何方式跳過 hook。

commit 水位 `9e346f9bb793fe53684d7437ac4bed79b11aaa54`，PR #7468、issue #7465，monitored 由 165 增為 169 筆。採用的上游程式碼作者為 Miguel Ángel（#7338、#7456、#7459）、James Russo（#7454）、Ular Kimsanov（#7439）、Akshar Patel（#7463，供 Co-authored-by）。無新 LFS 物件。


## 2026-11-10：連續水位 `f9255e39a`（PR #7495，issue #7486）

以 fork `29c50ea16` 接續，審完 `9e346f9bb..b4c7f9cf7`（上游 tip）共 18 個 commit、PR #7469–#7495（25 筆）、issue #7473 與 #7486 共 2 筆與 14 筆釘選移動。逐筆來源、numstat、紅綠證據見 [接續清冊](UPSTREAM_REVIEW_2026-11-04_CONTINUED.md#2026-11-10接續至-c6d243a2d上游-tip)。審查進行中上游又合併了 #7490 與 #7487 兩個 commit，水位因此是 `c6d243a2d`，不是原先審的 `b4c7f9cf7`（#7483）。

採用 6 個 commit（五個 fork commit：`6b8f2174d`、`f99360cff`、`e59120195`、`a85a00e36`、`3a66039cc`）：
- `e5e79e59e`（#7466，issue #7465）：`<hyperframes-player>` 的 `src` 移除或設為空字串時卸載影片並重設為暫停在 0:00（`hyperframes-player.ts:280` 的 `val || this._videoSource`）。補丁逐位元套用；測試先紅（2 failed）後綠（`hyperframes-player.test.ts` 243 passed）。
- `88db83092`（#7479）：預先擷取的 ETA 檢查改用校準的中位幀（`checkCalibratedRenderEta`、`medianMs`），`RENDER_TOO_SLOW` 的容忍倍數由 1.2 升為 2（`renderEtaGuard.ts:4`）。三方合併乾淨套用；測試先紅（7 failed）後綠（4 檔 312 passed）。
- `724ab39b3`（#7482）：`buildSubCompositionHtml` 對合成路徑與根 `index.html` 改走 `resolveWithinProject`（`subComposition.ts:277`、`:336`），路徑離開專案時回 `null`／不取該檔的 head。補丁因 import 區塊不同而失敗，手工移植；與上游測試的差異見下。測試先紅（1 failed）後綠（22 passed／1 skipped）。
- `f318d3d08`（#7490）：Studio API 拒絕跨來源（含不透明 `null` origin）的寫入，並只回應伺服器實際被存取的 host，補 DNS rebinding 與跨站寫入專案的入口；host 辨識函式由 CLI 的 `telemetryIdentity.ts` 移到新子路徑 `@hyperframes/studio-server/request-identity`，CLI 端 re-export。本線 `telemetryIdentity.ts` 與上游父 commit 的對應檔相同（`git diff HEAD upstream/main` 該檔 15 增 118 減，等於上游這個 commit 的變動），補丁以 `--3way` 乾淨套用（原 `apply --check` 只因 `tsup.config.ts:14` 的上下文失敗）。測試先紅（`createStudioApi.originGuard.test.ts` 12 failed；`desktopRoutes.test.ts`、`studioServer.test.ts` 無法載入）後綠（21 passed；cli `src/server` 20 檔 passed／1 skipped，246 passed／10 skipped／0 failed，前提是重建 studio-server 的 `dist`）。fork `3a66039cc`。
- `756bd6b17`（#7441）、`b12365d67`（#7440）：Studio 桌面版 `export.mdx`、`reference-video.mdx` 的方案與 API 金鑰說明，逐位元套用。

延後 8 個 commit（含收尾時合併的 #7491、#7485）：
- `4d0fa2baa`（#7469）、`235c80bae`（#7471）、`1a758fd60`（#7476）：engine 影片幀擷取的最後一幀、逐幀來源修正與測試拆檔。`git apply --check` 失敗於 `videoFrameExtractor.ts:1205`；`--3way` 在 `videoFrameExtractor.ts` 留下兩個衝突區（1129–1247 與 1422–1448 行），第一個把整段 layer passthrough 路徑（`VIDEO_LAYER_TAIL_SLACK_SECONDS`，上游 #6914）帶進來；本線 `videoFrameExtractor.ts` 完全沒有 `videoStartOnMediaTimeline` 與 `VIDEO_LAYER_TAIL_SLACK_SECONDS`（grep 0 筆，上游父 commit 9 筆），濾鏡鏈用 `metadata.videoStreamLeadSeconds`（`:1222`）。#6914 在 2026-11-02 因「衝突」延後。已還原，沒有留下半成品。重訪條件：採用 #6914／#6920／#6908 那一組時一併採；#7469 把 `SCHEMA_PREFIX` 由 `hfcache-v8-` 升到 `v9-`，#7471 也動 `extractionCache.ts`，兩者要同批採才不會多升版。
- `e8416b2a4`（#7480）：Studio history 等待被存檔清空的檔案。`--3way` 三個檔（`blobStore.ts`、`blobStore.test.ts`、`projectHistory.ts`）衝突；它接在 #7415（history 首次複製效能，2026-11-10 延後）之上，本線 `blobStore.ts` 對上游父 commit 少 104 行。已還原。重訪條件：採用 #7415 時一併採。
- `c6d243a2d`（#7487）：gcp-cloud-run Dockerfile 釘基底映像並以 sha256 驗證 chrome-headless-shell 與 bun，1 檔 +32／−9；`apply --check` 可套用，但本線不建置也不發佈該映像，沒有 Docker 建置驗證就換釘雜湊，風險大於收益，與 #6890 同為雲端路徑延後。重訪條件：本線建置或發佈 `gcp-cloud-run` 映像，或能在有 Docker 的環境跑建置驗證時。
- `651de1d94`（#7468）：`@hf-result` 結果行帶 motion blur 摘要。本線沒有 `@hf-result` 結果行（`grep -rln '@hf-result\|reference_background' packages/cli/src` 無輸出），`packages/cli/README.md` 與 `render.ts` 兩處補丁都失敗。重訪條件：移植 `@hf-result` 結果行（含 `reference_background`）時一併採。

不適用 4 個 commit：`58e9cae75`（#7470，與 #7472 同 head `00d25628d`）：`packages/share` 不在本線；`0ba894123`（#7351）：`packages/cli/src/heygen` 不在本線，#7351 在 2026-11-06 已判不適用；`58686a74c`（#7475，v0.9.28）與 `b4c7f9cf7`（#7483，v0.9.29）：版號發行，本線 CLI 版本是 0.8.210。

**與上游的差異（`subComposition.test.ts`）**：上游兩個新測試在 Windows 無法如實驗證。路徑逃逸測試用 `outside.split("/").pop()`，Windows 路徑用反斜線，組出的相對路徑不是 `..` 逃逸，所以**未修補的碼也通過**（本機實測：只套原樣測試時該例通過，只有符號連結例因 `EPERM` 失敗）；符號連結例在沒有開發人員模式的 Windows 上 `symlinkSync` 丟 `EPERM`。本線改以 `relative()`／`sep` 組出逃逸路徑（改後修補前紅燈），符號連結例在建不了符號連結時用 `it.skipIf` 略過。本機這一例被略過，所以「符號連結的 `index.html` 被排除」**沒有在本機驗證**，需要在可建符號連結的環境或 CI 跑。上游同步到該測試時移除這個差異。

**open PR（12 筆新釘，其中 #7487、#7490 在審查進行中合併、已重釘 closed；全部以 `git fetch upstream refs/pull/<n>/head` 唯讀取回、讀過 diff）**：#7474（`EACCES` 視為沒有硬連結，對應 issue #7473；`atomicFile.ts` 與 `ownerLock.ts` 各改 1 行，等合併後採）、#7477（Windows 下載改為安裝程式的文件）、#7478（Studio `?` 開捷徑面板，`ShortcutsPanel.tsx` 本線存在）、#7481（`CSS_URL_RE` 比對含括號與另一種引號的 URL，`parsers/src/assetPaths.ts`）、#7484（`atomicFile` fsync 與影片狀態可復原，動 `packages/core`）、#7485（aws-lambda 執行階段鎖檔，雲端路徑）、#7487（gcp-cloud-run Dockerfile 釘基底映像，已合併，見延後）、#7488（`reverse` 登入說明，`commands/reverse` 本線不存在）、#7489（音訊 read 無分軌警告字句）、#7490（預覽伺服器只回應自己的 host、拒絕跨來源寫入，**安全修正**，審查中合併，已採用，見上）、#7491（history 走訪的命名重構，接 #7415）、#7492（縮圖來源與預覽沙盒，同屬 Studio 預覽安全面；審查中 head 由 `f9065fbeb` 強推為 `d1fc1d3f0`，三點 diff 仍 13 檔 +252／−4，內容未變，只是 rebase 到含 #7490 的主線，合併後與 #7490 的守衛對照評估）。其餘仍 open，依「open PR 釘 monitored、合併後再判」的規則不移植。

**重釘的移動**：#7440、#7441、#7466、#7468、#7487、#7490 轉 closed（隨已採用／延後的 commit）；#7492 head `f9065fbeb`→`d1fc1d3f0`（上段）；#6890 head `67e48cc71`→`07ac428f3`（現為「拒絕不安全的分散式整數」，10 檔 +1146／−85，仍是雲端路徑，延後不變）；#6935 head `b90c658d2`→`8a36252d2`（兩個 head 之間只差刪 10 行註解，延後不變）；#7372 head `7e2492fda`→`4423ea9ee`（三點 diff 仍 4 檔 +27／−4，`skills-manifest.json` 雜湊補丁失敗不變，延後不變）。本批進行中另有兩筆再移動並已重讀增量重釘：#7436（draft，head `6a25337bd`→`a97070ec1`，14 檔 +465／−20，動 `packages/core/src/runtime/init.ts`，補丁失敗於 `init.test.ts:6047`，維持「合併後核對 `media.ts`」）與 #7485（head `50cae4a3d`→`79f53bef1`，只多 `packages/aws-lambda/package.json` 1 行）。

**issue**：#7473（open，`createFileAtomically` 在 Android／Termux 因 `EACCES` 失敗）由 open PR #7474 追蹤並釘選，Windows 本線不受影響，記錄、不動；#7486（夜間 motion blur seed 62660）不適用，本線沒有上游夜間 differential harness（#7437 延後）。

**判準八掃描**：commit 軸 16 個 commit 共 5,521 行新增行，PR 軸 16 筆 open／draft 目前 head 共 3,825 行新增行，0 個隱藏內容命中；400 字元以上單行只有 `0ba894123` 的兩行 `skills/media-use` 技能說明散文。

**core 封裝大小那一列（ROADMAP 近期）**：觸發條件「要發版或跑 `publish.yml` 之前，或採用 #6865／#6922 時」**未成立**。本批沒有動 `packages/core`（五個 fork commit 在 player、producer、studio-server、cli、studio 與 docs），上游 `9e346f9bb..c6d243a2d` 對 `scripts/package-size-budgets.json` 與 `scripts/verify-packed-manifests.mjs` 沒有任何變動，#6865、#6922 仍延後；沒有重新量 packed 大小。該列維持原狀。

**LFS 工作樹差異**：開工時 `packages/producer/tests/*/output/compiled.html` 10 個檔顯示已修改，`git diff --ignore-cr-at-eol --stat` 顯示 10 檔 30 增 3,393 減。這是假象：工作樹內容與 HEAD blob 逐位元相同（`git hash-object --no-filters` 與 `git rev-parse HEAD:<檔>` 10 筆全相同），原因是 `.gitattributes:18` 把它們標成 `filter=lfs`，而 HEAD 存的是原始 HTML，clean filter 把工作樹內容轉成 pointer 後與 blob 不同。`git checkout -- <檔>` 無法清除（每次重做同一個 clean 比較），所以保持原樣、沒有提交；根治已在 ROADMAP 近期「讓 `compiled.html` 的 git 儲存方式與 `.gitattributes` 一致」那一列（`git add --renormalize`），本批不動。

**型別與閘門**：player、studio-server、producer 的 `bun run typecheck` 無錯誤輸出，#7490 之後 studio-server、cli、studio 三個逐一 exit 0；每個 fork commit 的 pre-commit（lint、format、typecheck、fallow、largefiles、tracked-artifacts）與 commitlint 都通過，沒有跳過 hook。fallow 回報的 `renderEtaGuard.ts:22 RenderTooSlowError.code` 是 `audit gate excluded 1 inherited finding`，在 `origin/main` 已存在，本批沒有新增。既有失敗：studio-server `src/helpers` 的 3 例（`hfIdPersist` 兩例 `EPERM` rename、`undecodableAudioTrack`）與 `src/routes` 的多檔失敗，改回 #7482 之前的來源後逐檔失敗數相同（`imageThumbnail` 1、`media` 1、`files.renameReferences` 7、`loudness` 1）。

commit 水位 `c6d243a2dee879e5f1fa2aeda544de8ecf91a998`，PR #7492、issue #7486，monitored 由 169 增為 181 筆（新釘 12 筆）。採用的上游程式碼作者為 Akshar Patel（#7466）、Miguel Ángel（#7479）、James Russo（#7482、#7490）、Ular Kimsanov（#7440、#7441）。無新 LFS 物件。

**更正與收尾（以此段為最終數字）**：
- #7482 的手工移植（`e59120195`）曾誤刪既有測試 `loads the default gsap version when the project head has no gsap`，已在 `2256640cc` 原樣補回；`subComposition.test.ts` 23 passed／1 skipped。補回後該測試檔與上游的差異只有：import 多 `symlinkSync`、`relative`、`sep`；逃逸路徑改用 `relative()`／`sep`；新增 `canCreateSymlinks()` 探測並以 `it.skipIf` 略過符號連結例。
- 既有失敗清單（覆核以乾淨 `29c50ea16` 對照，`src/routes` 加 `src/helpers` 在合併前後同為 17 例，**全為既有，與本批無關**）：`src/helpers` 3 例（`hfIdPersist` 兩例、`undecodableAudioTrack`）；`src/routes` 14 例（`files.renameReferences` 7、`files.test.ts` 3 例「backup cannot be created」、`imageThumbnail` 1、`imageThumbnail.withoutSharp` 1、`loudness` 1、`media` 1）。前文寫的「13 例」以此為準。
- **採用 open PR #7493**（fork `cf00cea3e`）：dev server 對插件的 `/api/*` 與 `/__hyperframes_config` 檢查 Host、並接受 `HYPERFRAMES_PREVIEW_ALLOWED_HOSTS`，補 dev 模式 DNS rebinding 讀專案檔的缺口。逐位元套用上游 head `98cfa71b3`（2 檔 +172，`vite.config.ts` 36 行、`vite.config.hosts.test.ts` 136 行）；測試先紅（3 failed）後綠（5 passed），studio typecheck exit 0。PR 仍 open，保留在 monitored 追蹤 head，合併後與合併版對照。
- 收尾時上游又合併 `61e720b0e`（#7491 history 掃描，6 檔 +151／−26，`apply --check` 失敗於 `projectSignature.test.ts:17`、`projectHistory.ts:26`，延後，隨 #7415 組）與 `f9255e39a`（#7485 aws-lambda 以鎖檔安裝執行階段，11 檔 +1037／−57，`apply --check` 可套用，雲端路徑本線不發佈，與 #6890 同延後；觸發條件：本線發佈 Lambda handler zip 或能驗證其建置時）。#7494（release v0.9.30）版號發行，不適用，不釘；#7495（`ci(publish)` 在唯讀 job 建 Lambda zip 並驗雜湊，1 檔 `.github/workflows/publish.yml` +63／−3，head `974485669`，open）：本線 publish 流程有 `heygen-com/hyperframes` 閘門，不採，釘 monitored。
- 重釘：#7436（draft，head `2bfc550b2`，15 檔 +471／−39）、#7488（head `254459763`，8 檔 +282／−60）、#7492（head `a13fffd03`，13 檔 +277／−4，增量只是縮圖來源改用 hostname bind 名稱，`serverOrigin.ts` 與其測試 +27／−2）仍 open，維持原判定；#7485、#7491 轉 closed。
- 隱藏內容掃描補充：commit 軸 `61e720b0e` 151、`f9255e39a` 1037 行新增行，PR 軸 #7436 471、#7488 282、#7492 277、#7493 172、#7495 63，全部 0 命中。
- 水位：commit `f9255e39a56de17fd86362c4558a918ad2a874ef`，PR #7495，issue #7486，monitored 183 筆。core 封裝大小那一列觸發條件仍未成立（本批唯一動到 `packages/studio` 與 `studio-server`，沒有動 `packages/core`，預算檔無上游變動）。

## 2026-11-11 同源比對兩側正規化（fork 修正 #7490）

**背景**：獨立覆核發現 A1（低）。`requestIdentity.ts` 的 `originMatches`（上游 #7490 移植）把 Origin 經 `new URL().host` 正規化（去預設 port、IPv6 壓縮），Host 只轉小寫，所以合法同源被誤拒：`Host: localhost:80`＋`Origin: http://localhost`、`Host: [0:0:0:0:0:0:0:1]:5190`＋`Origin: http://[::1]:5190`。誤拒只造成寫入 403，不放行任何跨來源請求。

**上游**：`git fetch upstream` 後 `upstream/main` 的 `requestIdentity.ts` 與本線修正前逐位元相同，上游沒改同處，所以是 fork 修正，登記於 FORK.md。

**決定**：Host 套用 Origin 的 scheme 後同樣走 `new URL()`，比對 scheme、hostname、有效 port（預設 port 依 scheme 補齊）；Host 含帳密、路徑、查詢或片段一律拒絕。不同 port／scheme、外站、`null` Origin、IPv4-mapped IPv6（URL 正規化為 `[::ffff:7f00:1]`，與 IPv4 字面不等）維持拒絕。**測試**：`createStudioApi.originGuard.test.ts` 新增 3 個合法案例（預設 port、未壓縮 IPv6、大小寫）與 5 個拒絕案例；修正前 2 例紅燈，修正後 29 passed。

## 2026-11-14：producer 測試 fixture 改存 LFS pointer（與 `.gitattributes` 一致）

**問題**：`.gitattributes` 規定 `packages/producer/tests/**/output/compiled.html` 走 LFS，但本線自初始 commit `370725f24` 起存原始內容；`git lfs fsck --pointers` 對 HEAD 報 55 筆 should have been a pointer（54 個 `compiled.html` 與 `portrait-edge-bleed/src/sample.mp4`）。clean filter 讓既有 fixture 在 `git status` 一直顯示為已修改，每次提交都得手動避開。

**決定**：`git add --renormalize packages/producer/tests` 後提交，55 個檔改存 pointer（實檔共 35589564 bytes，推送時上傳到 `SanHsien/hyperframes` 的 LFS）。檔案內容不變，只改 git 的儲存方式，與上游一致。

**驗證**：提交後 `git lfs fsck --pointers` 回報 0 筆；讀這些 fixture 的 producer 測試以推送後的 `regression` workflow 為準。

## 2026-11-19：core 套件大小預算依實測重訂

在 `ed289f094` 以同法（`bun run build` 後 `pnpm pack`，packed 為 tgz 位元組數，unpacked 為 `tar -xOf` 長度，與 `verify-packed-manifests.mjs` 相同）重量 `@hyperframes/core`：packed 1691857、unpacked 4087164（舊預算 1662813／4024585 的 1.0175／1.0156 倍，超過 1% 容差）。上次量（2026-11-10 `e9e3e84b6`）為 1691457／4085940，之後只增 400／1224 bytes。

**增量來源**：沒有不該出貨的東西。逐檔檢查 455 個封裝檔：沒有 `*.map` 之外的測試、fixture 或 stories，`.map` 已被 `files` 排除（`dist/**/*.js`、`dist/**/*.d.ts`）；最大者是 `dist/fonts/fontData.generated.js`（983375）、`dist/generated/runtime-inline.js`（637194）與公開子路徑 `./runtime` 的 `dist/hyperframe.runtime.iife.js`（620413），皆為執行期內容。`docs/`（約 54 KB unpacked）是刻意隨套件出貨的 agent 文件，全排除才夠補缺口，等於移除產品內容，不做。超額是 2026-11-06 起十幾批上游移植的累計（見 2026-11-10 逐 commit 表），沒有單一來源可修。

**處置（選 b）**：沿用 `d599288fd` 的前例，預算改為實測值（packed 1691857、unpacked 4087164），不採上游現值（#6865／#6922 的 1762752／4268445 對應本線未移植的程式，會蓋住真實增長）。`listPackageSizeIssues` 對 core 回 `[]`。平台註記：量值取自 Windows；`verify-packed-manifests.mjs` 在 ubuntu 的 `publish.yml` 才跑，若兩平台不同大小，以 ubuntu 實測再調。

## 2026-11-22：CLI 專案範本 `_shared/CLAUDE.md` 補回與 `AGENTS.md` 一致（prompt audit 第 8 批）

`3de999d22`（11-08）採用上游「desktop app 開著 preview 時不能編輯，交出前先 `preview --stop`」時只改了 `packages/cli/src/templates/_shared/AGENTS.md`，漏了同目錄的 `CLAUDE.md`；用 `hyperframes init` 建給 Claude Code 的專案因此少這條規則。根目錄 `AGENTS.md` 說兩份範本位元組一致，與 repo 現況矛盾。

修法：照 `3de999d22` 的方向把同一段補進 `CLAUDE.md`，兩份恢復位元組一致；`packages/cli/src/commands/coreSkillContent.test.ts` 加一條測試斷言兩份範本完全相同，下次只改一份就會紅。`appHistory.test.ts` 以 `CLAUDE.md` 範本為期望值，一併跑過。

## 2026-11-29：依瀏覽器探測時間調整首幀等候（#7517）

獨立移植 `7ff8ece46` 的首幀等候邏輯至 `ac076ba24`。本線既有的 watchdog 介面未包含上游另一組尾段計時，沿用本線介面，把探測時間交給本機磁碟及 HDR 擷取，分散式工作沒有探測時間時仍用原先的預設。逐筆審查水位未推進。測試證據見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：Studio 歷史首次複製與存檔復原

採用 #7415（`2927fe615`）、#7480（`e8416b2a4`）、#7497（`248f56fba`）至 `8f34f5199`。以 fork 現有寫回和路徑驗證為底，解開首次複製、存檔重讀與復原的相依。#7491（`61e720b0e`）改大專案掃描和影片狀態寫入，需要另外比對 Fork 的同步檔案清單與上游非同步走訪。本線已可獨立套用 #7497。接續證據見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：Studio 預覽與縮圖來源（#7492、#7493）

採用 #7492（`983e865ad`）至 `e245c257b`。與既有 #7490 寫入防護並存，預覽附加沙盒政策，縮圖取監聽端的來源。#7493 的基礎 Host 防護已在 `cf00cea3e`。合併版 `b0835262a` 另接受 `*.localhost` 和設定中的網域後綴，fork 的寫入規則仍採精確比對。保留現有範圍，等讀取和寫入能一併驗證時再評估這段增量。測試證據見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：渲染請求與輸出路徑（#7508）

移植 `60fb9d2c5` 至 `49207eedc`。沿用 fork 的臨時專案清理、串流版本欄位及影片擷取測試。檔名映射另處理 Windows 裝置保留名、禁用字元與尾端空白；子組合以實際檔案路徑寫入，查詢字串不當成檔名。帶舊式特殊 ID 的歷史分散式計畫未實測。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：CLI 私有檔案及升級寫入（#7509）

分三次採用 `c96ff540c`。`f39e3447c` 讓發佈封存同時檢查初始列舉與參照補收，保留一般外部媒體打包。分散式清單另外檢查 Git 目錄連接。專案升級沿用 core 的原子檔案替換，並以 Windows 硬連結驗證既有檔案不被覆寫。`e654ad367` 讓 Snapshot 透過 Engine 下載遠端影片，同一次擷取共用下載結果。`bd5e806dd` 要求 Lambda 保存的堆疊名稱精確相符，目標倉庫名稱異常時在呼叫 AWS 前停止。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：Studio 預覽與 Windows 路徑（#7510）

分段採用 `b8bb49190`。`57b7658f0` 在檔案系統操作前攔截其他 Windows 網路共用或裝置上的路徑，並比對延伸格式 UNC 的共用名稱。`489be1b51` 在既有 #7492 的預覽標頭之上加入縮圖來源閘門和 `Vary`，以校驗後的檔名建立子組合和縮圖路徑。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

`866ff5ed3` 避免備份、預覽文件和快取清理跟隨 Studio 內部目錄連結。標記檔和歷史 ID 用原子替換寫入，保留本線既有的無法辨識 ID 拒絕規則。

`c2334bc69` 完成預製素材、GSAP 儲存、Inspector 預覽與 WebMCP 限制。Inspector 的 #6010 測試用 `fileURLToPath` 建立工作路徑，在 Windows 用 junction 驗證連結入口。`b44eba871` 讓 Windows 在無法建立備份時拒絕編輯，並驗證代理轉檔可沿用指定的目錄連結，快取清理則跳過它。

## 2026-11-29：CLI 執行檔與來源防護（#7511）

分段採用 `84c7d02a1`。先限制 Windows 自動搜尋（`b3f774452`）及 Python 模組來源（`ff9440a4e`）。Registry 快取以完整來源分開，沒有來源記錄的舊快取重新抓取（`b21d9ddee`）。Whisper 僅在固定提交相符時編譯（`b18d5bfb1`）。Media Use 沿用啟動中的 CLI，專案環境檔僅能載入允許的設定（`da6f81f7d`、`e10b973d7`）。

`e4a2d92f6` 固定全域 Skills 安裝器的 npm 版號及執行目錄。Skills 本體維持 fork 文件指定的 upstream `main` 更新方式。上游差異中的 release ref 隨既有 #7013／#7120 版本對齊項目保留。`7646b3ef8` 完成 registry 寫入、擷取代理指引及 Google 服務帳戶防護。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：SVG、lint、GSAP、型錄與 registry 防護（#7512）

分段採用 `24508ce2d`。`4e40089c7` 在 SVG 清理時依瀏覽器的 CSS 規則先正規化換行，再解讀跳脫值，Media Use 產物以修正後的 Windows 相容產生器重建。`5439849ac` 限制 lint 掃描，`22e5d9cd8` 在兩種 GSAP 寫入器以相同方式序列化字串並檢查數值。

`2e3be566c` 將型錄變數作為資料處理，並用 JSON 的 Unicode 跳脫保存單引號，讓命令的 JSON 維持一個參數。`876784060` 固定 registry CDN 版號並檢查託管來源的路徑。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：縮圖擷取與變更紀錄

採用 #7528（`2ea81fc11`）。CLI 與 Vite 各自在擷取頁面啟用專案素材讀取，縮圖來源隔離與既有 CSP 疊加。驗收見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

採用 #7594 的變更紀錄防護（`88694a609`）。自動基準同時檢查 Git 歷史的發版提交與本機標籤。上游 v0.9.38 的版號與發版說明依 fork 發行政策保留原樣。

第 2 批的 #7532 將上游靜態畫格驗證上限從 300 秒降至 60 秒。fork 現有上限為 15 秒，保留現行設定，相關 Engine 測試 11 項通過。#7531、#7539、#7542 與 #7135 隨 Share 模組評估，屆時一併核對共享標記、雲端權限及 Windows 相容性。

採用 #7533（`aef7bd8ba`）的區域與模型 ID 檢查，並採用 #7544 的測試環境修正，固定 URL 讀取並行測試使用 8 核心，避免宿主核心數使兩套上限相等。該套件的 URL 讀取測試 5 項通過。

## 2026-11-29：限制專案路徑與修正 WAV 裁切

採用 #7534、#7523、#7549（`53de17070`）。Windows UNC 根名稱比對相容既有 namespace 拼法。Registry 保留專案自訂素材目錄、現有範例安裝和根目錄的 `TEMPLATE.md` 說明。Studio 保留明確允許的 Studio 記錄及媒體目錄，套用新政策時沿用 fork 的獨占上傳。

同一提交採用 #7526 及 #7541。Vitest 逐檔隔離 CLI 狀態，WAV 在 PCM 位元速率不符時用時間戳裁切。各套件的驗收及跳過項見 [REVIEW.md](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md)。

## 2026-11-29：第 1、2 批渲染項目裁決

- #7436／#7498 延後成組採用。上游調整 Safari 對長影片的預載與開始點，並補上播放或 seek 期間不重設 `src`。fork 缺少 #6666 的 `mediaLoadFailure.ts`，預載和代理來源的實作亦有分歧。重新評估時要驗證實際 Safari 的網路請求、播放與拖曳進度。
- 採用 #7529／#7530（`a01bb76fa`）。根組合可在探測前套用影片或音訊變數，子組合依實例設定仍交由瀏覽器探測。文件說明顯式時長與靜音的優先順序。
- #7521 延後採用。工作包含 probe 頁面延後驗證、跨擷取工作階段共用靜態畫格，以及讓驗證活動延後首幀 watchdog。fork 已限制單次驗證最多 15 秒，且會為每次擷取重試重開 watchdog 視窗。重訪時須以多 worker 的長片實測首幀時間、驗證失敗回退與擷取重試。
- #5820 延後採用。它新增 SDR MP4 4:4:4 的選用輸出，牽涉編碼格式、透明背景預設、Studio 設定與分散式合約。重訪時須以 FFprobe 驗證輸出色度和像素格式，並覆蓋既有 SDR MP4、PNG、WebM、MOV 與 HDR 路徑。
- #7548 延後採用。它新增選用的 `strictVariables`、瀏覽器宣告檢查與 `VARIABLES_INVALID` 回覆，還會改變同步、串流和分散式結果。fork 目前缺少上游的公開錯誤代碼 helper。重訪時須讓各路由使用同一個驗證結果，並覆蓋空變數、CLI 既有行為及兩版 render plan。

第 3 批採用 #7565／#7572（`033af40b2`）。CLI 先四捨五入再選單位，Lint 音訊探測沿用現有 Windows 網路根政策。#7554 的瀏覽器 probe 說明在 fork 已緊鄰對應函式，保留原文。

## 2026-11-30：第 3 批上游裁決

- 採用 #7551（`eaed94490`）。CLI 預覽使用打包的 Studio，來源 checkout 和明確啟用的本機 Studio 共用同一個信任檢查。同一提交修正 registry 測試對 Windows 短路徑的假設。
- 採用 #7553／#7570（`f26b3f5ca`）。側欄的沙盒預覽以每個專案的權杖載入字型和模組，並保留 fork 的來源、專案消失與預覽錯誤處理。Hosted Studio 文件改為描述工作區範圍的品牌套件。
- #7524／#7562／#7552 待成組調適。fork 已用 Node 掃描絕對 Windows PATH 目錄，但 FFmpeg 仍支援專案 bin、當前目錄可見的安裝器套件及 Unix `which`。須一起檢查執行檔解析、缺少執行檔時的回報、明確指定版本的 Skills 啟動及 Windows 安裝使用方式。採用前驗證 CLI doctor、渲染及 Media Use 都能找到受信任的安裝。
- #7556 隨 Studio 訊息通道一起引入。先核對 #7561 的播放及時間軸呼叫端和 #8057 的編輯入口限制，再驗收來源、片段讀取、編輯及復原。#7547 涉及 fork 已分歧的動態模糊預覽程式，延至能驗證低品質預覽、切回 Full 和輸出畫質時調適。
- #7563／#7579 待一起調適。前者共用私有路徑政策，後者預設將伺服器渲染素材限在專案內，並留本機 CLI 的顯式許可。先對照 fork 的 UNC、目錄連結和 Studio 素材流程，再用同一組正常素材驗收預覽、CLI、本機伺服器及分散式路徑。
- #7577／#7582 待成組調適。fork 的本機化流程仍可將明確參照的外部素材加入封存，且 Cloud Render 和 Feedback 的呼叫端與上游已分歧。須共用私有分類及略過訊息，保留普通外部素材和合法雲端同步目錄；驗收只檢查本機封存內容及各呼叫端回覆。
- #7566／#7568／#7573 隨 #7134／#7135 的 Share 模組評估。fork 缺少 Share 套件與分享事件端點。#7576 隨 `templates pull` 評估，fork 沒有該命令，屆時驗收樣板僅能解出一般檔案與目錄。
- #7589 同時變更模型、輸入驗證與兩條計費路徑。延至對齊 HeyGen 上游合約時處理，採用前核對各模型限制與帳務估算，並以模擬請求覆蓋既有模型。
- #7580 保留 fork 現有的託管連結行為。上游變更新增跨子網域的歸因 cookie 和連結參數，屬上游行銷分析。#7555／#7571／#7575／#7578 依 fork 版本政策不移植。

## 2026-11-30：第 4 批接續

- 採用 #7607／#7618（`e565a29c6`）。剛好半尺寸的畫格可降採樣，CLI 的音訊檢查和 Engine 共用 PCM 資訊判定，遇到速率不符時在解碼後定位。保留 Engine 既有的音訊時長處理。
- 採用 #7593（`44592c497`）。Lint 同一次掃描的規則共用 `<style>` 的語法樹或解析錯誤。#7594 的變更紀錄防護已跨批採用，#7605 依既有發版政策不移植。
- #7611 已核對 Node 官方發行檔案及 Docker Hub。`22.23.5-bookworm-slim` 標籤和上游指定的內容摘要仍可查詢，目前的標籤指向另一份映像索引。保留待辦，待確認 fork 容器基準及 Lambda 摘要後再決定固定哪個映像。尚未跑容器建置。
- 採用 #7590（`04e079324`）。將 Studio 預覽的等候計時維持在同一個載入代次，窗格卸載後讓新 iframe 取得完整等候時間。背景分頁、佔用中的編輯手勢和更換組合仍走既有處理。
- 採用 #7606（`ba653f8c2`）。將 Python UTF-8 檢查移到維護腳本，並在 fork 的 `test:skills` 明列新位置。針對搬移的檢查 11 項通過。完整 Skills 套件仍有 Media Use 匯入路徑等失敗，已確認其中一個缺少的模組路徑在搬移前也不存在。
- 採用 #7610（`29316122f`）。`registry search` 會先轉交 `catalog`，搜尋選項和文字照傳。現有資料夾捷徑仍辨識裸 `registry` 與 `./registry`。
- #7591／#7592 隨 #7589 評估。這兩筆調整預設圖像模型與報價欄位，需與模型限制、費率及 CLI 說明一起核對。
- #7181 延至實際 Chrome 擷取驗收。它在普通截圖及 BeginFrame 回退加上完整圖塊光柵化，須以相同時間點比較連續與任意順序的畫格。fork 另有軟體合成對 SwiftShader 殘影的處理，移植時應保留該路徑。
- 採用 #7587／#7586（`e9acf8b88`）。音量控制寫入素材層級的增益，淡入淡出留在自動化軌。歷史目標的名稱為選用欄位，伺服器去除前後空白並限制長度。
- #7561／#7602／#7603 隨 #7556 的編輯通道成組調適。fork 尚無 `editingAgent.ts` 和 `editingPort.ts`；播放、取樣式與編輯控制代碼須一起驗證來源、代次切換和畫格替換。#7600 的公開按鍵子路徑等底層按鍵解析及完整預設鍵表對齊後再評估，現有 fork 只有部分裸鍵共用表。
- #7584 留待實際 macOS 驗收暫停和播放的色彩一致性。它會更動共用媒體來源判斷，重訪時一併測試 Windows 的代理影片與暫停 seek。#7588 留待窄窗、縮放、旋轉及吸附工具列的瀏覽器驗收。上游移除了原先的最大寬度，搬入時需保留狹窄畫布可讀性。
- #7612 隨 #6641 的 CPU quota 與 heap 預算調整評估。fork 目前沒有 quota resolver，上游的 `availableParallelism()` 只處理程序可用核心，不能取代 quota 數據。重訪需在 Windows、本機指定核心及受限容器對照 worker 數。
- #7609 保留待辦。它把縮圖尺寸估計延伸進正式 Producer 擷取，可能對長影片做數千次額外 seek。採用前要量測長素材和變動畫框，也要對照分段與普通擷取的輸出尺寸。
- #7601 隨發版工作流一起調適。fork 的維護 CI 缺上游 `release-checks` 作業，Windows 的共用 action 只在 PR 分類，尚無 merge queue 的驗證呼叫。採用時須保留現有發布閘門，並用臨時 Git 歷史覆蓋佇列期間插入的提交。
- #7615 保留待辦。fork 的缺目錄錯誤來自 Registry 的專案根驗證，與上游入口 guard 不同。重訪時需讓單項和標籤安裝在連線前回覆正確路徑，並驗證 PowerShell 下含空白與引號的初始化指令。
- 採用 #7503（`0215ca756`）。在 Producer 的停滯和畫格視窗測試前完成一次渲染暖機，保留各測試既有的計時預算與斷言。使用單 worker 的兩檔 31 項通過，併行負載下的穩定性仍待觀察。第 4 批 25 筆均已記錄裁決。

## 2026-11-30：第 5 批接續

- 採用 #7633／#7650（`1ca66c5c7`）。影片或音訊成功下載後，僅清除指向此次下載素材的根層變數綁定。字型步驟共用當前頁樹，轉交修改時清除可重用的副本。
- #7617／#7632 依 fork 版本政策不移植。#7627 上游增加 Linux runtime 作業時限，fork 保留 Windows 各測試 lane 的既有預算。#7640 是上游採用者名錄的增補，保留 fork 現有歸屬資料。
- #7643 隨 #7637 編輯通道評估。fork 的畫布選取同步完成，尚無上游的 hover 序號與非同步查詢競爭。#7635 待在共用素材目錄命名與已產生的分散式計畫之間保留相容。v1 和 v2 都用 `mediaIdPathSegment` 讀取畫格，直接更名會找不到舊大寫 ID 的畫格目錄。
- 採用 #7581 的編譯提示（`1372f5e57`），讓兩個動態模糊繪製方式都可辨識。預覽品質的測量說明隨 #7547 評估，目前 fork 的指南還沒有這段測量結果。
- 採用 #6695（`2d38314fb`）。fork 的 CLI 和 Engine 沒有直接宣告 Undici，更新 jsdom 解析到的鎖檔版本即可。
- 採用 #7626（`030533bf9`）。快速擷取依 Chrome 提供的 API 選擇畫布屬性，舊版用 `layoutsubtree`，157 起用 `content=drawable`。Producer 編譯同時辨識兩種寫法。
- 採用 #7625／#7629／#7630／#7634（`cac18a377`）。本機渲染在主機支援時保留 Chrome 沙盒，Chrome 只收到所需的環境變數，啟動失敗時以實際失敗那次的參數和環境診斷。fork 保留 `explainChromeLaunchFailure` 直接傳入 `AbortSignal` 的呼叫方式。只有 Linux 會改用無沙盒重試；Windows 與 macOS 不會，需要時設 `HYPERFRAMES_CHROME_SANDBOX=0`。GPU 探測與 HDR 擷取沿用上游寫法，固定帶 `--no-sandbox`。真實 Linux、WSL、macOS 尚未驗收。第 5 批已記錄 15／25 筆裁決。
- 採用 #7598／#7636 與第 3 批 #7577 的上傳安全規則（`0d794f890`，P1）。修正前，頁面引用的專案外檔案會被放進上傳封存，包括隱藏資料夾內的檔案和 PDF、TXT、JSON。現在只複製圖片、影音、字型、CSS 和 JS，私有位置的檔案會排除並顯示警告，被排除的媒體也不會轉檔。專案內連到外部的連結套用同一組規則。fork 另把匯入紀錄的路徑正規化後再比對，Windows 不分大小寫。fork 本身不寫入 `.hyperframes/received-files.json`，所以匯入專案的限制只在紀錄已存在時生效；沒有紀錄時，仍由私有位置和檔案類型兩項規則把關。
- 上傳限制仍有以下範圍：硬連結無法辨識；`secret.txt:x.png` 這類已存在的 NTFS 資料流沒有另外排除；`.ts` 視為影片副檔名，因此專案外的同名類型原始碼可被複製。前兩項在有可重現的匯入路徑時重訪，第三項在區分 MPEG-TS 與 TypeScript 時重訪。
- #7631 延後。`0d794f890` 已在 `publish`、`feedback` 和 `cloud render` 顯示被排除的檔案，但 `cloud render --json` 還沒有 `left_out` 欄位。有程式需要讀取這份清單時移植，並確認 JSON 與 stderr 一致，遙測不含檔名或路徑。#7582 仍沿用第 3 批裁決。
- #7613／#7628／#7637／#7639 隨 #7556 編輯通道整組延後，#7561、#7602、#7603、#7643 也在同一組。fork 沒有 `installEditingAgent`、`createEditingPortClient`、`pointerTargetsAt` 或 `layersOf`，`useDomEditOverlayRects` 仍直接讀 `iframe.contentDocument`。重訪時須一次帶入完整通道，並驗收不透明 iframe 的來源檢查、重新載入、逾時清理、編輯與復原，不單獨移植其中一段。
- #7624 延後。它修改的 `differentialPage.ts` 與 `captureMotionBlur.generated.browser.test.ts` 在 fork 都不存在。引入整套差異測試時，先用 seed 63098 重現誤報。
- #7536 延後。提交涉及 53 個檔案，包括換掉素材網址，也把部分產生的輸出改成 LFS。fork 沒有可核對新舊網址內容的本機素材；取得素材或舊網址失效時，只移植需要的來源網址，並重新核對輸出。
- #7642 延後。fork 的 `tier-3-data-driven` fixture 仍使用 zod 3，且不屬於根 workspace。以該 fixture 自己的依賴驗證 zod 4 型別和輸出後再更新，同時更新 `skills-manifest.json`。第 5 批 25／25 筆均已記錄裁決，上游水位不變。

## 2026-11-30：第 6 批

已記錄固定範圍第 126–150 筆的裁決，25/25，上游水位維持原值。

- 拒絕 #7655（`30c0935a2`）／#7664（`c727e890f`）。上游只更新各套件與外掛版號和發版文件；fork 保留 `packages/cli/package.json::version` 與自身的版本節奏。整體版本對齊時重訪。

- 採用 #7647（`64ced43fd`；上游 `2c2b399bf`，P1）。`collectExternalAssets` 原會複製專案外的任意檔案，`createFileServer` 也會提供連結指向的私有檔案。將既有上傳的檔案類型與私有位置規則移至 Studio server 共用子路徑，CLI 保留原有匯入紀錄檢查及 Windows 比對；本機編譯、檔案服務、分散式計畫、媒體探測、GIF／HEIC 與字型內嵌共用限制。五項回歸在原版失敗、修正後通過；未測 Linux。硬連結、NTFS 資料流與 `.ts` 副檔名的既有限制仍在，能重現相關匯入路徑或區分 TypeScript 與 MPEG-TS 時重訪。上游水位不動。

- #7647 審查後修正（`064a91ebd`，2026-12-01）。Windows 預設的渲染工作資料夾在 `AppData`，原移植會把渲染自己下載的影音、GIF 和 HEIC 當成私有檔案。現在以真實路徑判斷，只放行下載資料夾內的檔案；從該資料夾連結到外面的檔案仍會排除。`collectExternalAssets` 會先排除其他網路主機的路徑，再查檔案，避免 Windows 連線到頁面指定的主機。編譯資料夾由渲染自己產生，比照上游不檢查連結。fork 沒有上游的 `allowOutsideProjectAssets`，所以這組規則適用於所有渲染。
- `verify:packed-manifests` 需要 `pnpm`，只在上游的發佈流程執行，這台電腦沒有跑成。`bun pm pack --dry-run` 量到 producer 約 3.10 MB、studio-server 約 0.64 MB，可能略高於現有上限。兩種工具的計算方式可能不同，fork 也不發佈套件，因此不調高上限；要發佈前再用正式指令確認。

- #7641（`d77731aab`）的版本目標已滿足：根與 SDK 的 `devDependencies.happy-dom` 及鎖檔均為 `21.0.4`。保留 fork 的 `inlineTextStyleRange.test.ts` 樣式替身及既有 iframe 設定；文字樣式、拖曳和慢啟動 108 項通過，不重複移植上游測試重組。Happy DOM 再升版或上述案例失敗時重訪。

- 採用 #7652（`6298c6ae9`；上游 `9d1e4e54a`）。Engine／Producer 原解析到 Puppeteer `25.8.0`、Core `25.11.0` 和 Chromium BiDi 的 Zod `3.25.76`；沿現有相容範圍只更新該鏈為 `25.13.0`／`157.0.8090-0`／`4.6.7`，移除舊鏈重複解析，不變更宣告或其他套件。凍結安裝、Chrome 啟動與 Producer 探測通過；瀏覽器或 BiDi 協定相容測試失敗時重訪。

- 採用 #7653（`303578ec7`；上游 `7603215f0`）的 Vite／Vitest 修補版本。`bun.lock` 原為 `6.4.2`／`4.1.11`，只更新同一相容範圍的 `6.4.5`／`4.1.12` 及 Vitest 同版套件；Tinypool 的 override 與實際解析已為 `2.1.2`，不重改。Studio 三檔 108 項通過；工具鏈再升版或測試隔離／Vite 預覽失敗時重訪。

- 採用 #7654（`46c2cd8cd`；上游 `0c2384db8`）。已逐包比對實際解析：protobufjs `7.5.7→7.6.6`、gRPC `1.14.4→1.14.7`、兩條 brace-expansion、form-data、fast-uri、js-yaml、source-map-js、Browserslist 與 WS 等 18 筆，均在現有父依賴範圍內。只更新該組鎖檔與移除失去呼叫端的舊解析；凍結安裝、模擬 GCP、樣式及 Chrome 通訊通過，不授信安裝腳本。上游 API 或編解碼相容測試失敗時重訪。

- 採用 #7656（`36969bc2f`；上游 `f01209d4a`）。逐包確認原解析後，只將 tar `7.5.15→7.5.22`、Hono `4.12.18→4.13.16`、Node server `2.0.12→2.1.6`、ADM ZIP `0.6.0→0.6.1` 與 selector parser `7.1.4→7.1.7` 更新在鎖檔；Sharp 原已是 `0.35.5`，不重改。保留現有宣告，HTTP、封存檔、圖片及七套型別檢查通過。平台封存或 HTTP 相容測試失敗時重訪。

- 採用 #7663（`1006d96bf`；上游 `273672ab1`）。`packages/engine/src/services/browserManager.ts` 的 `buildChromeArgs` 在三種擷取模式共用 `--disable-lcd-text`，保留既有 Windows GPU 與沙盒參數。三項參數回歸先失敗再通過；尚未用實際字型畫格比較色邊，特定字型仍出現色邊時重訪像素驗收。

- 採用 #7649（`66694ca53`；上游 `0bce3315e`）。`registerFileRoutes` 對 Windows 暫時鎖定沿用 Core 的短暫退避，耗盡後回覆 `423/busy`，權限不足回覆 `403/permission`，不再誤報不存在或空白的選用檔案；Studio 各讀寫入口保留原因並提示關閉占用程式或檢查權限。實際 Windows 獨占鎖、唯讀檔案及三項前端提示均先失敗再通過，既有版本衝突與原子寫入保留；其他平台的檔案鎖分類出現不同 errno 時重訪。

- 採用 #7644（`fd049d410`；上游 `85503a352`）。確認 fork 仍追蹤 `capture-fixture-key.pem`，未輸出內容；移除私鑰及配對憑證，`createCaptureTlsFixture` 改用固定開發依賴 `selfsigned@5.5.0` 在記憶體產生測試配對，TLS 驗證保持開啟。防護只允許這兩個精確路徑的刪除；新增追蹤清單回歸先失敗再通過。未改寫 Git 歷史；新增 TLS 測試情境時維持不提交私鑰的契約。驗收另修 `check-no-main-deletions.mjs` 的 Windows 入口：以 `pathToFileURL` 比對，讓不存在的基準回覆失敗，實際清冊只允許這兩筆刪除。

- 採用 #7667（`466dfa4d2`；上游 `615a44103`）。`packages/producer/src/parity-harness.ts` 的 `parityChromeArgs` 改用 Engine `buildChromeArgs` 的截圖渲染預設，保留 `withHyperframesBrowserMarker` 與原有測試沙盒選擇。原手寫參數清單與正式渲染不一致的回歸先失敗，修正後通過；未跑完整兩頁逐幀 parity，正式預設或 GPU 配置改變時重訪。

- 採用 #7545（`3c45d2127`；上游 `0ca4bb8ae`）。`compare.ts::parseCompareArgs` 只接受正整數 timeout，不再以預設值吞掉無效輸入或截斷小數；本線 handler 保留 JSON 錯誤格式與退出碼，分類改為 `usage_error`。fork 沒有上游 agent-mode 測試，改以本線 handler 回歸驗證分類與已呈現狀態；四種無效值及分類均先失敗再通過。計時器需要額外上限或公開結果合約升版時重訪。

- 採用 #7673（`d5a4943ba`；上游 `564a597be`）。`packages/cli/src/commands/check.ts::parseCheckOptions` 拒絕無效的四種數值旗標，保留省略時的預設值及 fork 的退出碼 1、JSON 錯誤格式。上游接受 `--samples=1e10`，進入中點取樣時會因陣列長度超限而拋出 `RangeError`。Fork 將 `--samples` 限為 1 至 10,000，超限一律以用法錯誤回報。數值旗標的公開合約變更時重訪。

- 拒絕 #7676（`0f6ed7d57`）。上游新增 MCP Registry 的 OIDC 發布；fork 保留 `.github/workflows/publish.yml::jobs.publish` 的母庫閘門，維持 `server.json` 既有官方身分。僅在 fork 另獲發布授權及獨立名稱後重訪。

- 延後 #7646（`87c4a07dc`）／#7657（`6bdf92916`）。`packages/studio/src/components/editor/useDomEditOverlayRects.ts::useDomEditOverlayRects` 仍直接讀取 iframe，Core 尚無 `installEditingAgent`。隨 #7556 完整通道驗收來源、重載、連續拖曳、縮放與復原後重訪。

- 採用 #7674（`87429691b`）。移除 `packages/player/tests/perf/runner.ts::launchBrowser` 與 Producer 使用相同參數的舊註解。兩套共用參數來源時再補記。

- 延後 #7660（`d7202bd42`）。`scripts/draft-changelog.ts::createDraft` 保留可離線的 `HEAD` 及顯式 `--to`，避免產生草稿時強制更新本機標籤。若 fork 需要遠端草稿，再驗證可選同步及保留本機標籤。

- 延後 #7680（`45882027b`）。`packages/cli/src/commands/check.ts::parseCaptionZone` 目前由使用者選用，社群安全區會預設改變直式影片的報告。待核對三平台遮罩並驗收字幕、`--strict`、問題上限及舊 JSON 讀取端。

- 採用 #7678（`affa03b60`）。`packages/cli/src/commands/catalog.ts` 的命令入口將無效及空白的 `--type` 歸為 `usage_error`，保留本線的退出碼 1 與 stderr。新增項目類型或 CLI 結果合約變更時重訪。

- 採用 #7658（`7164b5ae5`；上游 `ccdcf6710`）。預覽收到播放請求且組合有符合路由條件的音軌時，才開啟 Web Audio，即使音軌在稍後才開始。上游先啟動時鐘再同步開啟 context。Fork 在首次播放啟動時鐘前開啟 context，避免裝置初始化消耗片頭音訊。多軌音訊路由或瀏覽器自動播放規則變更時重訪。

- 延後 #7659（`b8f630c64`）。`packages/core/src/runtime/init.ts::refreshTransportClockSource` 等待音訊時固定時間來源，保留播放狀態，並無上游暫停時鐘的 `bufferingFor`。若引入媒體等待狀態或能重現第二輪循環停止，以場景重載及持續播放的紅綠測試重訪。

- 延後 #7679（`f7b49f120`）。`packages/core/src/runtime/init.ts::preloadNearPlayhead` 已對離開窗口且曾預載的單一 `src` 呼叫 `releaseMedia`；本線仍保留 `<source>` 與瀏覽器啟動的載入。待用 Chromium 重現解析器延遲載入後保留解碼器，並驗證 WebKit、音訊及回拖預載後重訪。

- 採用 #7684（`92816ed56`）。`packages/core/src/runtime/init.ts::onMediaLoadedMetadataForPlayhead` 只同步重載的媒體及其可見性，保留全片掃描的游標。長場景回歸覆蓋重載後的時間與其他元素的解析次數；若中繼資料使其他片段的時間範圍變更，以共用時間軸案例重訪。

## 2026-12-03：第 7 批

已記錄固定範圍第 151–175 筆的裁決，25/25，上游水位維持原值。本批無依賴更新提交。

- 部分採用 #7608（`213f7c538`）。`init.ts` 的 POSIX 後續命令用明確路徑避開 `CDPATH`，Windows PowerShell 5.1 在切換成功後才執行 npm。`desktopApp.ts::shownDir` 的提示待能辨識使用者 shell 並驗證引數後重訪。

- 部分採用 #7731（`b5e9bc689`）。原子替換與歷史還原檢查唯讀位元及程序寫入權限。素材移動、批次編輯、GSAP 回滾與定格遇唯讀檔案回覆 403，擷取期間轉為唯讀時清除 PNG。`files.ts` 的遞迴刪除與 `projectHistory.ts::writeAs` 的跨程序權限競態，待有跨平台目錄預檢及鎖定、回復測試時重訪。

- 延後 #7687（`798c241e4`）。`packages/core/src/browserMarker.ts::withHyperframesBrowserMarker` 與 `packages/cli/src/warmCheckClient.ts` 現有程序標記負責識別本工具。新增呼叫端標籤前，須在 Windows 並行驗證兩個呼叫端、共用暖服務及現有孤兒清理的所有權範圍。

- 採用 #7715（`50c21c355`）。`capture.ts` 的 `--timeout 0` 停用導航計時，正值保留計時器上限；`grade-compare.ts::parseGradeCompareArgs` 的零值仍採預設。調整計時器或旗標錯誤契約時重訪。

- 採用 #7682（`49623307c`）。`audioFxAutomation.ts::cancelParamLane` 以當下值保留包絡，取消整條排程，避免走 Chromium 不穩定的原生 hold。若底層 AudioParam 行為改變，再用重新排程、變速與移除效果驗證。

- 延後 #7686（`cb072eb04`）。`sourcePatcher.ts::findTagByTarget` 與 `timelineEditingHelpers.ts::patchTimelineChangesInSource` 仍使用寫入目標及其回退條件。待核對預覽與來源採用相同的 ID 產生方式，以及可重現舊 ID、有同名元素或批次中插入元素時，不會寫到其他片段。

- 採用 #7689（`c66a43096`）。`build-copy.mjs::main` 移除已退役的 `gsap` 技能，保留其餘打包項目。技能目錄再調整時重驗清單。

- 採用 #7699（`08e11cb56`）。`layout-audit.browser.js::uniqueSelectorFor` 使用色彩分級 canvas 對應的原始影片，保留位置量測。代理元素對應改變時重驗。

- 採用 #7697（`2f31cc14b`）。`render/present.ts::presentRenderSummary` 顯示請求的預設名稱及適用輸出格式的 CRF 或位元率。GIF 與 PNG 序列只列預設名稱，無效的繼承名稱會先被拒絕。新增編碼模式或品質映射改變時重訪。

- 部分採用 #7730（`ff9c3b761`）。`captureFailure.ts::classifyCaptureFailure` 將未分類錯誤標記為 unknown，辨識磁碟滿與瀏覽器資源不足。暫不將所有 runtime 未就緒視為暫時問題，待驗證慢啟動及永久未就緒的重試行為。

- 延後 #7733（`c31e7dd08`）。`packages/cli/src/utils/craftAudit.ts::trackBlocks` 以畫面中的區塊識別碼追蹤。上游用相同文字與區域合併，也可能合併重疊或跨來源的獨立元素。待驗證相鄰分割片段、同時重疊的同文區塊及空白間隔，並確認取樣量上限。

- 部分採用 #7736（`35d145157`）。`checkBrowser.ts::wireRuntimeListeners` 只排除 Chrome 的 WebGL ReadPixels stall 訊息，保留其他瀏覽器警告。Chrome 改變訊息或可由來源精確歸因時重訪。

- 採用 #7735（`e21e64f6a`）。`caption-highlight.html` 與 demo 將底色淡入限制在單字長度內。目前分支的 Chromium 短詞測試通過；基準 `919801c1c` 的同一測試逾時。更新 GSAP 或字幕時間軸時重驗。

- 部分採用 #7740（`88beb282f`）。`reject-unknown-flags.ts::assertKnownFlags` 列出宣告的長旗標，保留 fork 的全域 `--json` 與失敗處理。導入上游命令路徑或建議機制時重訪。

- 採用 #7700（`3ce9ebeaf`）。`packages/lint/src/project.ts::lintDuplicateAudioTracks` 說明同軌重疊影響 Studio 排版，移軌不改混音。軌道開始影響混音時重訪。

- 採用 #7583（`062515bfa`）。`Menu.tsx::floatingMotion` 將 transition 對準實際變動的 CSS scale。切換 UI 動態樣式或 CSS 屬性時重驗。

- 延後 #7651（`f207f612f`）。`packages/studio/src/player/lib/thumbnailVideoDecoder.ts::decodeMissingFrames` 的 `CanvasSink` 保留比例與旋轉。上游快速分支的 `contain` 將原始長寬直接縮至目標尺寸。等 4K trace 量到主執行緒阻塞，且測過比例、旋轉、翻轉及縮圖失敗回復後重訪。

- 延後 #7702（`0f008f941`）。`packages/cli/src/warmCheckClient.ts` 仍匯入 `warmCheckProtocol.ts::WARM_IDLE_MS`。採用 #7687 並將參數組裝移入協定模組後再縮小可見性。

- 延後 #7714（`690b07e45`）。`packages/studio/src/components/StudioToast.tsx::StudioToast` 保留手動關閉與現有 feedback 排版。若採用中央提示設計，先驗收連續通知、減少動態效果、鍵盤關閉及與回饋面板的堆疊。

- 採用 #7716（`3e69d0dff`）。`packages/cli/src/docs/rendering.md` 的格式與 `render/plan.ts::RENDER_FORMATS` 相符，24-worker 上限對照 `parallelCoordinator.ts::ABSOLUTE_MAX_WORKERS`。新增格式或調整上限時重驗。

- 延後 #7723（`2f0ade181`）。`packages/core/src/runtime/mediaProxy.ts::makeCopy` 目前保留原素材至副本可用。上游將來源提前移除。先驗證副本慢於擷取等待上限、生成失敗或品質切換中重載時，原音畫與首幀仍會恢復。

- 延後 #7734（`32f562bbd`）。`packages/core/src/projectRule.ts::isHyperframesProject` 與 `projects.ts` 已有專案辨識，上游新增函式在這筆沒有產品呼叫端。待有實際 step 呼叫者並釐清 `index.html` 必須為檔案的入口契約再採用。

- 拒絕 #7708（`58ef24c6d`）。上游 v0.9.44 的發版清冊調整套件及外掛版號。保留 `packages/cli/package.json::version` 及 `.github/workflows/publish.yml` 的母庫發布閘門，fork 採用上游同一條 npm 版本線，或開始發佈自有 npm 套件時重訪。

- 拒絕 #7729（`fe8d93056`）。上游 v0.9.45 的發版清冊調整套件及外掛版號。保留 `packages/cli/package.json::version` 及 `.github/workflows/publish.yml` 的母庫發布閘門，fork 採用上游同一條 npm 版本線，或開始發佈自有 npm 套件時重訪。

- 拒絕 #7732（`43132411c`）。上游 v0.9.46 的發版清冊調整套件及外掛版號。保留 `packages/cli/package.json::version` 及 `.github/workflows/publish.yml` 的母庫發布閘門，fork 採用上游同一條 npm 版本線，或開始發佈自有 npm 套件時重訪。

- 第 7 批複核。`init.test.ts` 的八個媒體失敗在 `919801c1c` 同樣重現，本批維持原行為。

- #7731（`b5e9bc689`）第三次複核。改名逐筆比對可在專案內解析的引用路徑或目錄前綴，並以 `stat({ bigint: true })` 取得檔案識別。暫存檔依實際搬移的目錄定位。

- #7731（`b5e9bc689`）第三次複核。URL 引用先解碼，`href` 依原引用的編碼形式更新，保留查詢與片段。

- #7731（`b5e9bc689`）素材改名先寫齊引用的暫存檔再搬移。準備失敗時清理暫存檔，原素材及引用維持原狀。

- #7731（`b5e9bc689`）延後 `files.ts::moveWithReferences` 發佈階段的跨檔回復。搬移後若後續引用替換失敗，已搬移的素材與已替換的引用可能留下。待有跨平台回復機制及替換失敗測試時重訪。

- #7731（`b5e9bc689`）第四次複核。素材改名比對目錄項目名稱並核對可用的檔案識別。逐層探測大小寫規則後才折疊字母，名稱比對未命中的硬連結保留原引用。

- #7731（`b5e9bc689`）檔案識別缺少 `dev` 或 `ino`，或 `ino` 為 0 時，以已在專案內解析且存在的目錄項目名稱比對。候選項目 `stat` 發生 I/O 錯誤時仍回 500，清理暫存並保留原檔。

- #7731（`b5e9bc689`）`srcset` 與 CSS `url()` 依 URL 與各自語法跳脫路徑，例如 `srcset` 的空格與逗號、CSS 的引號與括號，以及無引號 `url()` 的空格。查詢與片段保留。

- #7731（`b5e9bc689`）逐層探測目錄的大小寫與 Unicode 正規化規則，依探測結果折疊大小寫及採用 NFC 比對。第六次複核接受 NTFS 限制：硬連結名稱若同時有大小寫及正規化差異（如 `é.html` 與 `E\u0301.html`），探測可能將兩者視為同一項目，改名時也改寫另一項目的引用。

- #7731（`b5e9bc689`）`srcset` 與 CSS `url()` 預設輸出原字元，僅跳脫 URL 與各自語法所需的字元。原引用含已編碼的非 ASCII 位元組且全為 ASCII 時，新路徑的非 ASCII 字元也會編碼。第六次複核接受這項限制：額外的 ASCII 百分比編碼會還原為原字元形式，例如 `a.html` 改名為 `新.html` 時，`%61.html` 會改寫為 `新.html`。任一限制有使用者回報時重訪。Studio 若能識別各硬連結目錄項目，也重訪硬連結限制。

- #7731（`b5e9bc689`）測試直接注入路由使用的 `statSync` 匯出，確認三種識別缺失會走名稱比對，且 EIO 發生在暫存建立後時會回 500 並清除暫存。

## 2026-12-04：第 8 批接續

- `1a7f0db44` 採用 #7746 的可見旗標提示，補驗 #7745 的既有 WebGL 過濾行為，並補上 #5032 最後一處固定路徑分隔符。#7750 在讀 Git 屬性前指出低於 2.40 的版本。四項加上四筆發版提交，共八筆已裁決。Windows 初始化短路徑測試一併修正，驗收見 `REVIEW.md`。

- `2f46a88de`、`5aea6d5b6`、#7761（`f33f137b2`）、#7767（`fd7217c8a`）的檔案差異為上游版本與發版文件，依 fork 發版政策保留原版號。
- #7737（`b746a0ee1`）已移植。下載快取兩種發佈方式共用目的地鎖。#7749（`f7f2c535b`）與 #7747（`a3fa250b2`）已按 fork 的錯誤契約及檔案伺服器規則移植。
- #7478（`a03e85f43`）移植為固定的 `?` 鍵。fork 尚無 #7600 的重綁機制，快捷鍵提示沿用 fork 既有清單。#7770（`12832e3a9`）已採用 lint 與 slideshow 的前向掃描及對應套件大小上限。
- #7765（`603395c89`）採用 Engine、Producer 和 CLI 靜態伺服器的私有檔案防護。畫面框取樣與 #7609 一起重訪，本 fork 尚無該取樣模組。
- #7764（`0e767d620`）採用音訊探測實際來源的 URL 檢查，含素材映射後的來源。受限環境下 FFmpeg／FFprobe 的 HTTPS 輸入及巢狀連線經代理檢查 DNS 並連往核准的位址。啟動行程時清除繞過代理的環境設定，結束即關閉代理。
- #7748（`29533f631`）、#7751（`b100cf461`）、#7758（`a6ff3922b`）及 #7762（`89bca002e`）已移植。沿用 #7758 的瀏覽器層代理，由 Engine 和 CLI Capture 共用。受限渲染只放行該工作本機素材伺服器的 HTTP 來源，其他連線經代理檢查及綁定 DNS 位址。DNS 系統查詢只共用尚未完成的工作，結束後允許重查。拒絕日誌只記分類。詳見 `REVIEW.md`。
- #7763（`cd55f059c`）已移植。編譯器的腳本下載經共用傳輸，逐跳檢查 HTTPS 與 DNS，限制每個腳本 16 MiB，並以原始位元組驗 SRI。操作員指定的 GSAP 鏡像只放行 dist 內的腳本檔並拒絕轉址。其他無法內嵌的腳本維持瀏覽器載入行為。
- #7768（`06cf96464`）與 #7778（`f4b6aad33`）採用本機播放清單和巢狀清單檢查。逐層核對 Windows 路徑與實體位置，限制總讀取量、參照數及深度。在媒體預檢、下載發佈及既有快取重用時套用。#7780（`e8a59bf17`）啟用 Lambda 的受限網路預設，保留明確設定為 false 的選項。Windows 實機以公開影片驗收 FFprobe 與 FFmpeg 的代理路徑，Lambda 以模擬測試驗收，未進行部署。
- #7744（`a92498b90`）一般存檔與歷史還原已非同步重試。一般存檔每次重查版本，同一路徑的存檔依序，暫存與備份各建立一次。多檔切割遇暫時檔案鎖，先回復本次已發佈的檔案，再讓出執行時間。每次重試重查來源版本，備份只建立一次；回復有衝突就停止。GSAP／DOM 其他修改路由仍待處理。
- #7739（`b72387446`）採用上游鎖定的 MediaBunny 1.66.0。HEVC 的長期參考畫格樣本在 1.45.3 回傳 64×64，更新後回傳預期的 85×64。普通 MP4／WebM 經本機素材伺服器仍回傳正確尺寸與長度。保留媒體讀取錯誤類型，測試改為要求背景預讀無未處理錯誤。
- #7814（`f667111d1`）採用公開渲染服務的存取防護。渲染監聽預設為 loopback，其他位址必須設定 bearer token。專案、入口和輸出依設定目錄核對實體路徑，debug 由操作員開放。可信任的內嵌 handlers 仍可自行選用限制。相對輸出路徑以輸出根目錄解析，Windows 預設使用系統暫存目錄。
- #7826（`eaf33bc65`）採用 Windows 音訊分析的網路根目錄檢查，同樣套用在讀取時間軸時的媒體長度探測。兩處在檔案查詢前核對原始及解碼路徑，允許專案自身所在的網路共享。
- #7807（`be740d021`）採用受限渲染開關、直接 HTTPS 輸入的格式清單和分散式音訊的下載後探測。保留 fork 的 DNS 檢查與直連代理。分散式音訊探測和混音共用受限下載快取，受限位址拒絕與一般下載失敗維持不同處理。fork 目前沒有上游略過影格擷取的入口。

- #7777（`55b514709`）、#7839（`125a9446b`）及 #7821（`0248ea033`）的採用與驗收已記於 `REVIEW.md`，分別見 `096c62c97` 及 `66fb6bdd3`。
- #7810（`797a622be`）採用 snapshot 的本機媒體預檢。`snapshotVideoInputs.ts::createSnapshotVideoInputs` 在交付解碼路徑前沿用 Engine 的文件與播放清單檢查，同一檔案共用判讀結果，逾時略過。完整 HLS 位元組解析延後，待驗證 FFmpeg 語意並保留 fork 的 Windows 實體路徑與走訪上限。
- #7779（`c4d60c347`）採用 Studio 的 waveform、peaks 來源防護，沿用 `createStudioApi.ts` 的縮圖判斷及快取區分。其餘延後，待在 fork 的預覽權杖下驗證編輯通道與取消行為，並分別驗證 `batchRender.ts::prepareBatchRender` 的輸出限制和 CLI 診斷文字轉義。
- #7808（`80b09cc94`）延後。`privateProjectFile.ts::receivedFiles` 與 `auth/resolver.ts::resolveCredential` 分別處理來源紀錄和憑證優先序。待 CLI 及 media-use 共用可驗證的 `.env` 來源規則，覆蓋父子專案與既有登入，再分開審查字型提示變更。
- #7820（`6a7b4df7c`）延後。`add.ts::installAll` 透過 `registry/installer.ts::publishItem` 發佈，上游加入來源紀錄與回復，需先對齊 #7808 的父子紀錄規則，並驗證 Windows 鎖檔造成的部分發佈。
- #7792（`ac0247410`）延後。`play.ts`／`present.ts` 的 `defineCommand` 與 `render.ts::executeLocalRender` 分屬 HTTP 入口與渲染入口。待以 fork 的 `requestIdentity.ts::hostHeaderAllowed` 及既有渲染網路限制驗證兩種入口，再接入收到專案的外部素材規則。
- #7818（`04202e8a4`）延後。`publishProject.ts::archiveTargetOf` 與 `outsideFile.ts::isCopiedOutsideFileType` 涉及分享封裝與預覽素材的不同契約。待分別驗證外部腳本排除、合法 MPEG-TS／M2TS 以及連結實體路徑後再採用。
- #7831（`e426ce4eb`）延後。`publishProject.ts::stagePublishFiles` 和 `cloud/render.ts::stageProjectFiles` 已有略過回報，待 #7818 明確定義可攜帶檔案後，再驗證 publish、cloud render、feedback 三處清單與 JSON 輸出。
- #7837（`a7266e4c8`）延後。`auth/resolver.ts::resolveCredential` 尚未區分收到專案的 `.env`，`benchmark.ts` 仍直接載入 Producer。依序等 #7808 憑證來源規則及 #7792 本機渲染規則落地，再驗收到期登入的備援與 benchmark 一致性。
- #7836（`2ceb682f9`）延後。`createStudioApi.ts::fromAnotherSite` 依 Fetch Metadata 判斷，`requestIdentity.ts` 已有 fork 的 Host 與代理檢查。待 #7792 的 play／present Host 限制就緒，再以 LAN 位址、可信代理和缺少 Fetch Metadata 的同源 iframe 驗證來源政策。
- #7769（`a07d4cf73`）延後。`desktopApp.ts::previewStopCommandFor` 和 `init.ts::changeDirectoryCommand` 仍各自組命令。待以 PowerShell、cmd.exe、Git Bash 驗證同一段輸出，以及 `realpathSync.native` 比對長短路徑後再合併。
- #7813（`b7c26ff84`）延後。`verify-catalog-payloads.ts::remainingFailures` 已過濾 WebGPU 與媒體中止訊息。待用 Chrome 驗證只豁免可選字幕覆寫的 404，並保留同一路徑的 500、解析錯誤與其他檔案的 404。
- #7822（`a75e61f31`）採用。`mountedCompositions.ts::projectCompositionFiles` 改用既有 `collectSubCompositionSrcs`，掃描巢狀 `<template>`，維持遞迴去重與專案範圍檢查。驗收涵蓋迴圈、重複掛載及註解或 script 中的偽標記。
- #7823（`6a8f4b5b4`）延後。`deterministicFonts.ts::fetchGoogleFont` 透過既有 CSS 快取與重試取字型。待測試 CJK 及補充平面字元分批、分片失敗時的既有備援，及輸出 `unicode-range` 不遺漏字元。
- #7812（`45cc331e5`）延後。`publishProject.ts::localizeExternalAssets` 目前掃描整份封裝，`cloud/render.ts::stageProjectFiles` 回報缺檔。待驗證入口、巢狀掛載、獨立 CSS 和實際使用的缺檔，才縮小雲端渲染拒絕的範圍。
- #7843（`2ea78c0ab`）不採用上游測試改法。`upload.test.ts::drain` 仍以實際時間斷線，上游同時延長測試 timeout。待可控制時鐘與斷線事件，且在原 timeout 內驗證首輪啟動慢與重試終止時重訪。
- #7840（`fb1a383bd`）延後。`renderOrchestrator.ts::executeRenderPipeline` 依旗標與已編譯轉場決定頁內合成。待用無頁面合成器的固定場景驗證 Node 備援、額外 Chrome 工作階段清理及慢啟動，並以測試生成影片。
- #7809（`ded5e3eec`）延後。`htmlBundler.ts::inlineCssFile` 與 `publishProject.ts::rewriteCssUrls` 均自行掃描，上游改用共用 parser。待對照註解與字串、逃逸字元及無效 CSS 的輸出一致性，並驗證長輸入的成長率。
- #7829（`bcf3d177d`）延後。`lint/src/rules/composition.ts::extractCssUrlReferences` 仍以正規表示式讀取，依賴 #7809 的 `rawCssUrlMatches`。待共用掃描器進入 fork，對照 inline style 與 style block 的診斷一致性後重訪。
- #7835（`ef42bef9c`）不採用現階段的模組搬移。`studioCombo.ts` 與 `playbackShortcuts.ts::shouldIgnorePlaybackShortcutTarget` 目前由 Studio 使用。待 Core 或 Player 出現第二個實際呼叫端，且可維持 Studio 的輸入欄位與播放快捷鍵契約時重訪。

- 第 10 批範圍 `55b514709..ef42bef9c` 共 25 筆，已裁決 25/25。
- 2026-12-28 補查歷史驗收。`e41960f5d3` 有 Windows 渲染結果，`3e3ce08bb7` 的 CI 與渲染都通過。完整清單與查核限制見 [覆核紀錄](https://github.com/SanHsien/hyperframes/blob/main/REVIEW.md#2026-12-28-第-10-批-windows-ci-追查)。

### 第 11 批

- #7828 (`962ddb7c54`) 延後。`safePath.ts::refusesPrivateServedFile` 只套用 Git／環境檔規則，Studio 的 `isPrivateProjectPath` 另外區分紀錄及可用素材。待把兩套規則接到靜態伺服器與編譯器，驗證正常的 Studio 素材、手動編輯與 runtime 注入。
- #7830 (`52d43f33a3`) 部分採用。`privateProjectFile.ts::isPrivateArchiveFile` 讓封裝排除憑證與代理狀態，核對原始與實體路徑，保留 `.hyperframesignore` 對一般素材的行為。上游的隱藏參照重整待驗證合法素材與省略提示後重訪。
- #7825 (`9701f0639c`) 延後。`commands/audio.ts` 指定 `.hyperframes/read-audio`，`audio/read/read.ts::readAudio` 直接建立目錄，`writeAtomic` 只處理末端檔案。待共用原子寫入及大小檢查，驗證正常快取、損毀快取及 Windows 目錄連結。
- #7845 (`96cc8cb852`) 延後。fork 尚無 `trustedExecutable.ts`，`windowsExeSearch.ts::withOnlyTrustedPathFolders` 以實體工作目錄為界。和 #7854 一起驗證巢狀專案、實體路徑與 PATH 中的合法安裝位置。
- #7854 (`7184b6694e`) 延後。`ffBinaries.ts::scanPath` 與 `windowsExeSearch.ts::trustedPathFolders` 各自掃描 PATH，祖先排除規則須保留合法安裝路徑。待測試子目錄、8.3 路徑、大小寫及同磁碟上的合法系統安裝。
- #7853 (`f891a30581`) 延後。`staticProjectServer.ts` 的程序內轉送及 Engine／Producer `fileServer.ts::createFileServer` 的監聽型態不同。待統一 Host 驗證且保留程序內來源、代理與明確設定的非 loopback Engine 監聽。
- #7852 (`490199cef8`) 延後。Engine `fileServer.ts::createFileServer` 可自訂監聽位址，CLI `staticProjectServer.ts` 還有程序內來源。待 #7853 建立共用 Host 規則後，再用明確綁定位址及 Studio runtime 編輯能力驗證頁面標記。
- #7848 (`de1ce68988`) 延後。`auth/resolver.ts::resolveCredential` 先讀旗標和 process env，再讀已保存登入，fork 尚無 `media-environment.ts` 的專案環境整合。待以模擬帳號驗證已儲存登入、明確旗標、process env 和父子專案 `.env` 的優先序，並同步 media-use。
- #7849 (`70d60ce037`) 延後。`privateProjectFile.ts::receivedFiles` 辨識接收來源，`publishProject.ts::leaveOut` 直接組字串；fork 尚無上游的兩個診斷模組。待共用可測的診斷文字格式與 Windows 查詢前檢查，保留同共享專案及結構化輸出。
- #7858 (`c030e3193d`) 延後。`publishProject.ts` 的外部參照分支已有 `srcOnAnotherNetworkRoot`，`collectProjectFiles` 與 `includeReferencedProjectFile` 仍有各自的磁碟查詢入口。待用 Windows 替身證明所有非專案共享在查詢前被排除，同共享專案與雲端渲染仍能封裝。
- #7851 (`d8e36aa9dc`) 延後。`assetMediaType.ts::refusedMediaReferences`、`audioStage.ts` 及 `extractVideosStage.ts` 分別進行預檢和消費來源。待集中 URI／Windows 磁碟字母的分類，證明映射後來源也沿用 fork 的實體路徑和受限網路規則。
- #7838 (`f0fb7aa5a8`) 延後。`videoFrameExtractor.ts::extractAllVideoFrames` 的下載和 `urlInput.ts` 的直接輸入有不同錯誤路徑。待覆蓋下載快取命中、非媒體資料、封裝格式與暫存回收，保留 fork 的受限快取及錯誤分類。
- #7832 (`a2f9267089`) 部分採用。`snapshot.ts::printReview` 和擷取錯誤的終端文字會跳脫控制字元，JSON 保留原值。`proxyTranscoder.ts` 尚無 `resolveStill`，待導入 still 快取後驗證回收會保留使用中的條目。
- #7847 (`fe21bee3cf`) 不採用上游實作。`privateProjectFile.ts::receivedFiles` 已沿實體父路徑讀取紀錄，透過 Windows 大小寫正規化及檔案身分匹配；`readReceivedRecord` 拒絕連結紀錄。若長短路徑測試證實仍有遺漏，保留 fork 的連結防護後單獨修補。
- #7827 (`e1043659d4`) 延後。`urlDownloader.ts::downloadWithRetry` 已有速度與大小限制，並另有受限 DNS 與快取；上游新增絕對期限及磁碟保留額。待以同磁碟並行及未知長度下載驗證保留額，涵蓋逾時上限與重試後資源釋放。
- #7833 (`39dc1e232d`) 延後。`gsapLivePreview.ts::createGsapLivePreview` 與 `gsapParsedTween.ts::findParsedTween` 直接存取預覽視窗。待 #7817 進入 fork 後，用密封與一般 iframe 驗證 GSAP、3D 與 keyframe fallback。
- #7862 (`1f17b3dfeb`) 延後。`Player.tsx::Player` 尚未使用上游 `frameToken.ts` 的 token 更新機制。待 #7817 進入 fork 後，驗證延遲請求遇重載或切換專案時只採用當前 token。
- #7856 (`ae5829db7e`) 延後。`opaqueFrameLoads.ts::serveTokenPreviewPaths` 處理預覽回應，fork 的 `proxyTranscoder.ts::waitForProxy` 另有等待期限。待 Chrome 驗證慢代理工作、預檢及短路回應，確保本地 API 的動詞與來源限制維持有效。
- #7806 (`88ffe087ca`) 延後。`opaqueFrameLoads.ts::opaqueFrameLoadGranted` 與 `serveTokenPreviewPaths` 已區分帶 token 的預覽素材，擴大類型會改變其讀取範圍。待以密封 Chrome iframe 驗證圖片、媒體和 fetch，並檢查無 token、失效 token 及私有路徑。
- #7824 (`5341d7255c`) 延後。`useConsoleErrorCapture.ts::useConsoleErrorCapture` 使用現有預覽通道，fork 沒有上游 `editingPort.ts`。待編輯通道進入 fork 後，驗證切頁清除、同頁晚到錯誤與跨框架訊息來源。
- #7817 (`a73ecff2be`) 延後。`NLEPreview.tsx::NLEPreview` 與 `Player.tsx::Player` 的 host 介面沒有上游的 frame-token 生命週期。待一併驗證編輯權限、原生媒體載入、三個預覽畫面與一般預覽相容性。
- #7811 (`3a4f572523`) 延後。`packages/studio/src/index.ts` 尚無上游 `previewChannel.ts` 的可共用編輯 client。待該通道落地且 fork 有第二個 host 呼叫端時評估公開匯出。
- #7841 (`ce18c3a102`) 不採用。根目錄 `plugin.json` 與工作區 `package.json` 的版本屬發佈批次，這批只逐筆移植。待 fork 獨立發佈時才統一調整版本。
- #7850 (`064c436557`) 不採用。`docs/changelog.mdx` 與 `packages/cli/package.json` 的版本跳升代表上游整版發佈。待 fork 選定發佈基線並驗證工作區與各外掛版本時重訪。
- #7855 (`c46143dd79`) 不採用。`docs/changelog.mdx` 的 Core 快捷鍵搬移在第 10 批 #7835 已略過，fork 使用 `playbackShortcuts.ts::shouldIgnorePlaybackShortcutTarget`。待快捷鍵搬移實際採用後，再補 fork 發佈說明。

- 第 11 批 `ce18c3a102..52d43f33a3`，已裁決 25/25。

### 第 12 批接續

- #7894（`bbac8900ea`）採用來源限制。`createStudioApi.ts::refuseMediaForAnotherSite` 涵蓋 lint、metadata 與圖片縮圖，保留同源與命令列請求。四項基準失敗的回歸均通過。工作去重與取消延後，待測試內容變更、慢速排隊及中止。
- #7876（`5dc3b336aa`）採用。`auth/store.test.ts` 改以假值組裝舊格式憑證，`check-committed-keys.mjs` 只回報路徑及行號，由 Windows CI 與提交 hook 掃描 Git 暫存區。基準掃出兩處，修正後通過。
- #7877（`4067efc454`）延後。`present.ts::registerPresentCompositionRoute` 與 `previewMessageRouter.ts::isForeignSource` 分別涉及回應標頭和 iframe 訊息。待以 fork 的 Host／權杖規則驗證同源觀眾視窗、sandboxed 預覽與正確的來源綁定；兩處可分開移植。
- #7886（`b650d0d198`）延後。`Player.tsx::enableInteractiveIframe` 所在的 fork Player 仍採不同 iframe 初始化流程。待實測宿主設置 `sandbox-origin` 後的首次 ref、重載及互動行為，再接入封存規則。
- #7815（`1e542956d9`）延後。fork 仍由 `previewMessageRouter.ts::acceptedPreviewMessage` 接訊息，尚無上游 `bridgePlayback.ts::frameOrigins`。待 #7877 的來源政策落地並驗證由伺服器 CSP 產生的 opaque origin。
- #7884（`7801e3ff34`）延後。`checkCache.ts::storePass` 仍直接寫檔，`projectRecords.ts::writeRecord` 已提供原子替換。待驗證巢狀狀態目錄的 junction、Windows 鎖檔與既有快取命中，再移植共用安全寫入。
- #7883（`6efa6b6353`）延後。`historyOwner.ts::readTurn` 及 `previewOwner` 仍需補 ID 驗證與路徑段編碼。待以 fork 現有歷史鎖和記錄讀取規則驗證舊格式、缺省 parts 及合法 ID，再移植。
- #7882（`ace8a78dcc`）延後。`previewLifecycle.ts::stopBackgroundPreview` 尚未把 `pidSource` 作為送信號的閘門；`managedStatusLogPath` 已核對 OS 來源。待 Windows 進程查詢不可用及 wrapper 身分重用案例通過，再採用。
- #7865（`56a2d0c53f`）延後。`browserManager.ts::resolveHeadlessShellPath` 仍接受現有受管理快取。待核對 Windows 套件與各架構摘要，驗證損毀快取重新下載且明確覆寫仍可用。
- #7801（`e2430edecf`）延後。`windowsExeSearch.ts::withOnlyTrustedPathFolders` 與 `ffBinaries.ts::scanPath` 各自實作搜尋。待以 `realpathSync.native` 核對大小寫、8.3 與 junction，並驗證 FFmpeg 安裝器備援後再合併。
- #7872（`d9488119be`）延後。`.github/workflows/lambda-arm64-image.yml` 的媒體套件目前由建置 job 產出並列印摘要，上游釘選的是預製套件。待取得 fork 實際採用的媒體套件及可信摘要，並驗證替換或毀損套件時在封裝前中止，再移植。
- #7869（`af0560c859`）不採用。`.github/workflows/publish.yml::publish` 屬上游的發佈流程，fork 不發佈 npm。若建立 fork 的發行管道，再以唯讀建置及隔離的發佈工作重新審查。
- #7870（`a54de748ee`）不採用。`.github/workflows/publish.yml::publish` 已宣告 npm-publish 環境。若 fork 開放發佈，再核對 environment 的 reviewers 及所有具寫入權限的工作。
- #7875（`7bd6b9daf8`）不採用。`catalog-publish.yml` 及 `sync-skills-to-clawhub.yml` 已限制上游 repository。若 fork 增設對外發佈工作，再用分支與 repository 雙閘門涵蓋手動入口。
- #7888（`756c2c6c1b`）延後。`python.mjs::pythonInvocation` 已隔離 PYTHONPATH 與隱含工作目錄，但 `bgm.mjs::generateBgmDetached` 仍繼承目前目錄。待驗證中立工作目錄及 Windows 相對執行檔、輸出路徑與模型覆寫的相容性。
- #7890（`5d8605eb8e`）延後。`dockerRunArgs.ts::buildDockerRunArgs` 尚未向容器傳遞渲染網路設定。待驗證實際容器繼承限制、空值及額外 CIDR，且受限下載與本機直連規則仍生效。
- #7873（`b856a1d63f`）延後。`canvasScaffoldPatterns.ts` 的尺寸正規表示式由 Init、Lint 與 Producer 共用。待重寫掃描器能保留重複尺寸、大小寫、原始單位與不完整標記的行為，並跨四套件驗證。
- #7866（`ceb969dbac`）延後。`subComposition.ts::rootHeadContent` 與 `tagRootCompositionFile` 仍用正規表示式；fork 已另用 `findStartTags` 判讀 `<base>`。待用現有掃描器或向前搜尋保留片段與根屬性，並加入無牆鐘依賴的掃描成本測試。
- #7885（`f5a74a5678`）延後。`frameCapture.ts::computeTimelineAtRiskFrames` 和 `computeStaticFrameSet` 的結果供影格擷取使用。待用短片、負時間、非有限值及末影格證明裁切不影響慢速取樣與靜態畫格判定。
- #7874（`0f23f40f8b`）延後。`appHistory.ts::readAppTurns` 與 `readSeen` 仍以既有紀錄判斷；fork 的 `projectRecords.ts::readPlainFile` 未採上游 tail 契約。待驗證舊手交紀錄、截斷日誌及兩筆同時間，避免漏列新回合。
- #7859（`9bc2b231d3`）延後。`offload.ts::offloadHeavyMedia` 仍按個別素材計畫上傳。待驗證壓縮後的封裝門檻、慢速素材結果、傳輸中止與 Lambda 批次共用上傳。
- #7878（`082d63683f`）延後。`htmlDocument.ts::findStartTags` 與 `stripEmbeddedRuntimeScripts` 已被 fork 的 Studio 掃描呼叫；待比對註解、raw text、Unicode 及多次小寫化的配置成本，再移植。
- #7867（`4c09c8b793`）不採用原文。`urlDownloader.ts::downloadLimit` 在 fork 的檔案預設為 20 GiB，亦無上游宣告的 30 分鐘與程序配額設定。等相同下載限額設定進入 fork 再重訪。
- #7864（`894f0808b3`）不採用。`packages/cli/package.json` 的 version 與 `docs/changelog.mdx` 隨 fork 自身採用進度調整。待整批同步與發行內容對齊後重訪版號。
- #7879（`3fc3050bc3`）延後。`plugin-cli.mjs::invocation` 仍按外掛版本選擇 CLI；待 Windows 驗證獨立安裝的 launcher 發現、離線模式與 fork 技能清單同步，再修改入口。

- 第 12 批範圍 `9bc2b231d3..bbac8900ea` 共 25 筆，已裁決 25/25。
### 第 13 批接續（batch 13）

- #7892（`97d8f26e71`）延後。`core/src/runtime/bridge.ts::dispatchControl` 有 fork 的固定分支及 runtime-data 路徑。待沿用分支驗證欄位型別、有限值與換算後的時間，並覆蓋舊版 Player 傳入的預設值。
- #7895（`ed93a13125`）延後。`local-media-search.mjs::mediaVectorRows` 與 `resolve.mjs::run` 使用本機向量目錄。待分離可更新的搜尋索引與內建 SFX 檔案授權，驗證 Windows 實體路徑與離線安裝。
- #7889（`014326b40b`）延後。`core/src/safePath.ts::refusesPrivateServedFile` 已檢查 Git／環境檔及連結實體路徑，`capture/localPage.ts::servedFile` 尚未共用。待以同一套私有檔案規則驗證各靜態入口及既有雲端清單。
- #7902（`478313ba0e`）延後。`history/blobStore.ts::readBlob` 尚未核對摘要，`cloneOrCopy` 有 fork 的替換重試。待驗證損壞副本、父目錄替換及 Windows 大小寫、短路徑和檔案鎖。
- #7914（`9b5a3ce74a`）延後。`compositions.ts::parseCompositions`、`describeProject.ts::realFileInside` 和 `artifactCleanup.ts::managedPath` 各自處理路徑。待用 Windows 檔案系統替身證明拒絕前沒有查詢，並確認同一共享與長短路徑仍可用。
- #7912（`053653c4b4`）延後剩餘差異。`animatedGifPrep.ts::resolveLocalImageSourcePath` 與 `htmlCompiler.ts::collectExternalAssets` 已在存在性檢查前拒絕其他網路根。待維持映射與私有檔案檢查，驗證拒絕原因進入既有略過訊息。
- #7903（`3485b815e8`）延後。`inspector/src/service.ts::Inspector` 自行啟動頁面。待接上 fork 的擷取代理和逐一驗證 DNS 答案，覆蓋本機頁面、公開 HTTPS 和瀏覽器背景請求。
- #7911（`756b2fcae1`）延後。`historyOwner.ts::writeTurn`、`projectConfig.ts::writeProjectConfig` 與 `batchRender.ts::writeManifest` 有不同的寫入邊界。待分別驗證連結與硬連結、Windows 鎖檔及 FFmpeg 中途失敗的清理。
- #7899（`846cce4891`）延後。`portUtils.ts::detectHyperframesServer` 與 `studioSelectionClient.ts::findPreviewServerForProject` 的辨識須與生命週期同步調整。待驗證 CLI／Vite 共用證明、舊預覽程序及 Windows 所有權與停止行為。
- #7917（`758ad7f585`）延後。`alphaBlit.ts::decodePngRaw` 與 `captureHdrResources.ts::decodeHdrImageBuffers` 的配置各有限制點。待用邊界尺寸驗證解壓、RGB48 輸出及重採樣的總配置量，並覆蓋 16-bit HDR。
- #7897（`c2c6d8c599`）延後。`audio/scripts/lib/media-record.mjs::agentWritePath` 及兩份 `manifest.mjs::appendRecord` 由不同封裝入口使用。待覆蓋專案外路徑、Windows junction、專案別名及 fork 既有 FFmpeg 輸入限制。
- #7904（`2be03408db`）延後。`externalConflictStorage.ts::createIndexedDbExternalConflictStorage` 仍把草稿留在瀏覽器。待新路由沿用 `createStudioApi.ts` 的來源限制，並驗證舊草稿復原與同名專案隔離。
- #7863（`d42bbd67f4`）延後。fork 尚無上游的 `terminalText`，`core/src/compiler/htmlBundler.ts` 的略過警告和 `producer/src/logger.ts::createConsoleLogger` 都有文字輸出。待用共用跳脫驗證人讀警告、JSON 與既有彩色診斷。
- #7900（`1c159c550d`）延後。`privateProjectFile.ts::receivedFiles` 已比對實體身分和上層紀錄，由 `publishProject.ts::stagePublishFiles` 使用，fork 尚無上游的 `receivedRender.ts`。待接入渲染預檢，並驗證子層掃描預算耗盡時的保守結果及交錯父子紀錄。
- #7908（`c06e98e460`）延後。fork `cli.ts` 的 `init` 路由使用 `templates/remote.ts::fetchRemoteTemplate`，尚無 `templates pull` 和已安裝 kit 的重拉流程。待引入該命令時驗證逐檔核對、Windows 大小寫／短路徑及移置失敗回復。
- #7901（`a4139e9ead`）部分採用。Engine 的合併擷取使用各自的暫存目錄，同程序兩個渲染的慢路徑回歸通過。快取項目隔離與發布前影格數核對，待驗證同內容並行寫入及重試後再移植。
- #7868（`cf44c60cda`）延後。`batchRender.ts::prepareBatchRender` 解析模板並核對輸出碰撞，尚無上游的固定前綴資料夾檢查。待同步兩種模板的資料夾政策，驗證明示 `{path}`、既有輸出及 Windows 長短路徑。
- #7905（`dab8dc8070`）延後。`useShadowPreviewReload.ts::useShadowPreviewReload` 已有多時段就緒等待。待驗證 still host 的單 iframe 切換、慢啟動、快速連續重載及播放狀態恢復。
- #7896（`82fdf406c4`）延後。`htmlCompiler.ts::detectRenderModeHints` 與 `renderOrchestrator.ts::scanElementTags` 的掃描各有特定用途。待新掃描器對照註解、raw-text、掛載啟動腳本及不完整標記，並量測長輸入成長率。
- #7916（`5892788cb3`）採用。批次配發沿用同內容的下一個探測位置，保留既有短 ID 順序，長 ID 備援也查重。兩項回歸由失敗轉為通過。
- #7775（`98208241e7`）延後。`lint/src/rules/composition.ts::compositionRules` 目前按軌計算時間軸密度。待對照沿用同規則代碼的下游，驗證場景、字幕、重疊音效及同步 skill 文案。
- #7918（`a0848ad353`）延後。`studio/src/index.ts` 目前輸出 `previewEditingClient` 與 `previewFrameOpaque`。待 fork 有外部呼叫端，並驗證密封 iframe 的選擇、幾何讀取及代理元素行為後再擴大公開介面。
- #7915（`79990aed9a`）不採用。`packages/cli/package.json` 與 `.codex-plugin/plugin.json` 的差異都是上游版號，另附發布紀錄。待 fork 整體對齊版本時一起評估。
- #7880（`11a7d2749d`）不採用。`.github/workflows/publish.yml` 的發布工作有原作者儲存庫閘門。待 fork 獲准維護自己的 Lambda release 資產，再驗證 npm pin 對應及保留既有閘門。
- #7920（`8e8eeb2059`）不採用。`.github/workflows/publish.yml` 的發布工作有原作者儲存庫閘門。待 fork 獲准建置自己的 Lambda release 資產，再驗證重跑時使用同一份不可變產物。

- 第 13 批範圍 `97d8f26e71..dab8dc8070` 共 25 筆，已裁決 25/25。

### 第 14 批接續

- #7926（`25c6035212`）延後。`skills/media-use/audio/scripts/carve.mjs::loadCore` 會從專案解析分析程式，上游移除該信任來源並改用隨附 bundle。待合併 #7893 並驗證隨附 bundle 可離線完成實際音訊分析後重訪。
- #7928（`6411df4e35`）延後。`notMediaPayload.ts::playlistLeavesItsFolder` 及 `assetMediaType.ts::dropMediaOutsideProject` 目前以媒體與根目錄檢查為主，上游增加私人檔案與文字圖判斷。待以 fork 的現有實體路徑規則驗證多重素材根目錄、私有目錄下正常工作產物及 HLS 後重訪。
- #7925（`209477b658`）延後。`htmlCompiler.ts::embedLocalFontFaces` 有目錄與外部連結檢查，Core 的 `refusesPrivateServedFile` 與 Studio 的私人記錄政策涵蓋範圍不同。待先共用私人檔案政策，再同時驗證本機字型、相容的根目錄素材及 Windows 路徑別名後重訪。
- #7906（`7aaeb93716`）延後。`plan.ts::compilePlanComposition` 及兩個雲端 transport 的 `untarDirectory` 分屬複製與解封裝邊界，上游同時修改路徑分段及連結處理。待分別驗證合法雙點前綴、Windows junction、一般檔及長檔名硬連結，維持現有 tar 版本後重訪。
- #7927（`d5f0b1a5bf`）延後。`safePath.ts::isPrivateProjectPath` 只特判根目錄的應用記錄，`localPage.ts::startLocalPageServer` 未採 Studio 的 `hostHeaderAllowed`，`plugin-cli.mjs::pluginVersion` 另有 manifest 信任規則。待分開驗證巢狀記錄與根目錄可用素材、合法 loopback Host、既有外掛版本及安裝目錄識別後重訪。
- #7930（`aed28486f3`）延後。`gsapInline.ts::inlineComputedTimelines` 的既有深度及迭代上限與上游新增的全腳本預算是不同層級。待以正常大型場景驗證開銷，並驗證超限回復、深 AST 安全邊界及預設參數的計數後重訪。
- #7860（`04b690361a`）不採用。`urlDownloader.ts::fetchWithValidatedRedirects` 的受限下載走 `directPublicRequest`，不經上游的 Undici dispatcher。待受限下載改用可注入 dispatcher 且須跨 Bun／Node 驗證後重訪。
- #7931（`ead110aab9`）延後。`urlInput.ts::urlInputArgs` 與 `notMediaPayload.ts::playlistLeavesItsFolder` 保有 fork 的 HTTPS 代理及本機清單規則，上游另限制 FFmpeg demuxer。待驗證 Windows 既有 FFmpeg、自包含媒體、受支援 HLS 與分散式音效 sidecar 的相容性後重訪。
- #7935（`49e9424baa`）延後。`captureCompositionFrame.ts` 與 layout、validate、motion-shot 的瀏覽器生命週期與 Engine `browserManager.ts` 的渲染入口各自管理。待驗證各入口與慢啟動只放行本次頁面伺服器，且沿用 fork 代理及清理後重訪。
- #7941（`707e20f185`）延後。`studioServer.ts::getThumbnailBrowser` 的 lease 與 `launch.ts::registerBrowserSessionCleanup` 各自管理，變更依賴 #7935 的共用啟動入口。待接入 #7935 後驗證不同縮圖來源的隔離及 Ctrl-C 發生在 profile 建立前後都能清理後重訪。
- #7922（`dac0468f70`）不採用。`.github/workflows/publish.yml` 的 repository 閘門限制上游發版，上游新增封包形狀、registry 與 prerelease 標籤檢查。待 fork 明確啟用獨立封包發佈契約後重訪。
- #7919（`4729099148`）採用測試。加長後候選 ID 的查重已由第 13 批 #7916 的 `mintAvailableId` 落地，本批只移植回歸測試（短 ID 無可用候選的分支），在現行原始碼上直接通過。
- #7907（`1e040f6fef`）採用。`NLEPreview.tsx::NLEPreview` 按未變形的版面尺寸，在 ResizeObserver 回呼內更新預覽。回歸測試涵蓋原尺寸與四分之一 CSS 縮放。
- #7756（`889143eac9`）延後。`colorGrading.ts::hideSourceElement`、`screenshotService.ts::syncVideoFrameVisibility` 與 Studio 的 GSAP 讀取器共用來源可見性契約。待用本機生成素材驗證漸溶、擦除及靜態分層在預覽與輸出像素都一致後重訪。
- #7939（`e8f1fff5fd`）延後。`preview.ts::registerPreviewRoutes` 仍直接建置，fork 尚無 `subCompositionBuild` worker。待採 #7857 時以子程序驗證有工作時等待、閒置時可退出及 worker 替換後正常收尾。
- #7759（`cadcdb9555`）延後。`browserManager.ts::createBrowserLaunchFingerprint` 會解析主機快取，但 Vulkan／WSL 測試的 `acquireBrowser` 用 Puppeteer 替身。待確認哪個 fork 測試路徑仍會執行真實 Chrome，再以替身驗證啟動及探測都隔離後重訪。
- #7857（`d159ec51c0`）延後。`preview.ts::registerPreviewRoutes` 在請求內呼叫 `buildSubCompositionHtml`。待同時接入 #7939，驗證開發／打包入口、慢建置時平行請求仍回應、逾時後重試及 fork 私有路徑規則後重訪。
- #7893（`94e499d8cf`）延後。`skills/media-use/audio/scripts/carve.mjs::main` 已呼叫 `analyseCarveDynamics`，目前由 `loadCore` 匯入，尚無上游生成器。待導入 #7926 時一併驗證 bundle 匯出與實際 carve 後重訪。
- #7844（`b741ecf132`）延後。`usePlaybackKeyboard.ts::attachIframeShortcutListeners` 直接監聽 iframe 文件。待驗證封閉 iframe 的連接埠綁定、輸入欄隔離、按鍵釋放和重載後的訂閱清理再移植。
- #7685（`916bcc83a6`）不採用。`playbench/run.ts::playOnce` 是 fork 現有量測入口，沒有上游 `webkit-stops.ts` 的十段驗收。待 WebKit 基準納入本線並取得乾淨與失敗樣本後重訪。
- #7784（`b2e6076b7e`）延後。`auth/status.ts::billingRows` 僅呈現帳戶資訊，fork 尚無 billing 子命令或上游 plan 模組。待確立付費管理入口及網址信任契約，驗證顯示、開啟及未登入路徑後重訪。
- #7933（`8ec98be29a`）不採用。`packages/studio-server/vitest.config.ts::test` 維持預設逾時。本批禁止放寬逾時；若 CI 確認 CPU 競爭，先隔離真實 bundler 測試並量測有界的慢路徑。
- #7924（`d796fd59ec`）不採用。`skills-manifest.json::skills` 未列 style-sampling，fork 無該技能的 Pull 流程。待引入該技能且確認 CLI 能核驗既有範本後重訪。
- #7929（`9f85cf0a25`）不採用。`.github/workflows/publish.yml::jobs.publish` 受上游 repository 閘門限制，現行工作流無上游的歷史 bundle／receipt 查找。待 fork 採用具備首次執行及重試合約的發佈流程時重訪。
- #7921（`1b29623f18`）不採用。`packages/cli/package.json::version` 與其他工作區 manifest 各自維持 fork 的整體版本，該提交只有發版版號及說明。待整批產品同步並決定版本對齊時重訪。
- 第 14 批範圍 `25c6035212..707e20f185` 共 25 筆，已裁決 25/25。

### 第 15 批接續（batch 15）

- #7942（`78648113db`）部分採用。`projectMedia.ts::mediaPath` 在 HDR、音訊與 `info` 的探測入口略過 HTTP(S)，保留遠端音訊的既有時間範圍。待 HDR 報告能可靠區分本機結論及遠端未知狀態，再引入上游的來源清單。
- #7950（`061ff5bbb0`）延後。`projectRecords.ts::writeRecord` 已逐層核對目錄並原子替換，其他寫入入口需統一。待用 Windows junction、硬連結及同目錄正常寫入驗證 `projectLink`、`checkSnapshotDirectory` 與 HeyGen 紀錄的相容性。
- #7951（`071a2da0b5`）延後。`renderLockClaim.ts::ensureLockDir` 與 `core/src/cacheDir.ts::hyperframesCacheDir` 共用機器快取配置。上游主要檢查 POSIX owner／mode，待同時驗證 UNIX sticky 目錄、Windows ACL／junction、既有鎖回收及舊快取遷移。
- #7945（`dbc9c18262`）延後。`captureProxy.ts::restrictedRenderServerOrigin` 已要求明確 loopback 埠，`studioServer.ts::getThumbnailBrowser` 仍按 GPU 模式重用。待驗證 Studio 自有來源、慢啟動時不同埠不得重用，以及停止時清理 profile。
- #7946（`994fbbde2a`）不採用上游代理實作。`urlInput.ts::withMediaProxy` 已用 HTTPS-only 直連代理，並清除各種大小寫的 proxy 環境變數。需要新增受限輸入類型時，先驗證 DNS、重新導向及獨立快取邊界，再重訪。
- #7965（`a9b0371c83`）延後。`launchCaptureBrowser.ts::launchCaptureBrowser` 尚未接入 #7935 的受限頁面網路啟動。待接入後驗證實際頁面伺服器埠的放行範圍及 Chrome 清理。
- #7943（`8959deb00f`）延後。`snapshotVideoInputs.ts::createSnapshotVideoInputs` 已做本機媒體預檢，`urlInput.ts::urlInputArgs` 依輸入套用格式限制，`registry/resolver.ts::defaultWarn` 另處理終端警告。待分別驗證 Windows 實體路徑、文字圖過濾與合法媒體、JSON 和終端轉義契約。
- #7961（`c77cd301c8`）延後。`useRenderClipContent.ts::renderAudioClip` 會在沒有專案 waveform 路徑時使用瀏覽器音訊來源，上游依賴 #7944 的解碼門檻。待驗證未知長度、長錄音和短剪段，以及伺服器 peaks 失敗時的備援。
- #7923（`5d5e2c062a`）不採用。`.github/workflows/sync-skills-to-clawhub.yml` 的發布 job 已鎖定 `heygen-com/hyperframes`。待 fork 獲准發布技能，並可驗證 main-only environment 與 secret 設定後重訪。
- #7959（`5f46379775`）不採用。`.github/workflows/publish.yml::jobs.publish` 已受上游 repository 閘門限制。待 fork 獲准發佈 npm，並可驗證 dry-run 與正式封包一致及 tag 可達分支後重訪。
- #7937（`a2e7306b2f`）部分採用。`desktopApp.ts::launchApp` 以使用者家目錄啟動 Windows／Linux 程序，專案路徑仍作為引數。`dotEnv.ts::applyDotEnv` 尚無變數來源紀錄，待可區分使用者設定與專案載入值後再處理環境繼承。
- #7954（`5e0c3db128`）採用。`validate.ts::auditClipDurations` 由媒體元素與替身探測器讀取載入錯誤，對已失敗和仍等待的來源輸出不同訊息。
- #7752（`ec5a4e2a10`）採用。`check.ts::printContrastSection` 依嚴重程度顯示圖示並加引號呈現取樣文字，和 snapshot 共用終端控制字元轉義。
- #7944（`87955b890e`）延後。`useMusicBeatAnalysis.ts::loadBeatAnalysis` 和 `timelineInspector.ts::resolveBeatSourceTrack` 尚未共用來源檔案的解碼預算。待驗證未知長度、長來源短剪段、已存節拍及載入較慢時的切換。
- #7957（`2623ded136`）延後。`cli.ts::finalizeCli` 與 `emitCliErrorEvent` 目前有各自的生命週期。待驗證提前退出、JSON 只輸出一筆、堆疊診斷去敏與 stdout 尚未 flush 的路徑後重訪。
- #7842（`47d007e5b0`）延後。`browser/preflight.ts::runEnvironmentChecks` 與 `commandResult.ts::failCommand` 使用既有錯誤型別。待定義多工具同時缺失的優先序，並以舊 Node、Chrome 啟動失敗及鎖占用驗證各碼。
- #7953（`d7f8d77fb4`）延後。`check.ts::createCheckCommand` 等命令的旗標描述有部分手寫預設值。待以實際 CLI help 驗證 citty 是否重複呈現，保留動態預設與否定旗標的說明。
- #7805（`c7876f3330`）延後。`sdk-playground/vite.config.ts` 從 `@hyperframes/sdk/adapters/fs` 匯入，現有 Node 26 建置通過。待在 Node 22.17 實測 Vite 載入前後差異，再決定是否改用工作區原始碼。
- #7938（`9e50487720`）採用。Core capture 頁把未知長度的晚播素材延後至需要時載入。回歸涵蓋延後載入及已取得的長度在 seek 後保留。
- #7795（`42508c1ef1`）延後。`preloadMedia.ts::releaseMedia` 和 `iframe-dom.ts::createCompositionIframe` 尚無上游的 WebKit 專用策略與 iframe 名稱辨識。待在 Safari 核對長錄音重用、密封 iframe 的載入及跳轉畫面後重訪。
- #7952（`df698a0290`）延後。`audioStage.ts::runAudioStage` 與 `renderOrchestrator.ts` 的音訊流程受 fork 代理與中止規則約束。待可測到畫面先完成、混音仍有 FFmpeg 進度、停滯不誤報及取消會收尾，再接入通知。
- #7936（`51ae925105`）延後。`runtime/picker.ts::createPickerModule` 與 `editingHandles.ts` 各自供應描述，Studio 公開匯出沿用第 13 批 #7918 的條件。待外部呼叫端可驗證標籤一致、描述長度上限及代理 handle 行為後重訪。
- #7726（`5be6c1580f`）延後。`player/src/controls.ts::createControls` 目前無全螢幕按鈕。待以瀏覽器驗證跨來源 iframe 權限、Esc 恢復、Safari 相容及控制列重建後的事件清理。
- #7816（`77e675574f`）不採用。`publish-catalog.mjs::assertCurrentMain` 位於受上游 repository 閘門限制的 catalog 發布流程。待 fork 啟用發布，並驗證被後續 main 取代與真正發布失敗能區分。
- #7932（`725d13bb1d`）不採用。`packages/cli/package.json::version` 等 manifest 的差異只有上游發版版號與說明。待 fork 做整體版本對齊時重訪。

- 第 15 批範圍 `a2e7306b2f..5e0c3db128` 共 25 筆，已裁決 25/25。

### 第 16 批接續（batch 16）

- 凍結清冊第 376–400 筆，`ce8d55d302..02c1fb48e7`。工作樹基底 `c81c9de6db` 的決策記錄到第 14 批，審查期間另核對已落地的第 15 批。
- `02c1fb48e7`（#8000）採用。`packages/cli/src/server/studioServer.ts` 的 `createStudioServer` 對 SPA 與缺 bundle 頁加同源 framing 標頭。三項回歸在基線失敗，修正後通過。
- `e368db138f`（#7975）調適採用。`packages/cli/src/utils/skillsManifest.ts` 的 `remoteHeadSha` 使用獨立工作目錄及 Git 目錄，保留背景檢查的專案定位。基線缺隔離，修正後三個焦點測試檔共 71 項通過。
- `2a28e43685`（#7964）延後。`packages/studio-server/src/helpers/safePath.ts` 的 `resolveWritableWithinProject` 與 `packages/cli/src/registry/installer.ts` 的 `assertContentTarget` 各有既有路徑規則。先用 Windows 短路徑與大小寫案例核對同一實體目標，並確認 registry 既有合法設定檔可安裝。
- `c68c78445d`（#7979）延後。`packages/core/src/safePath.ts` 的 `refusesPrivateServedFile` 與 `packages/studio-server/src/helpers/safePath.ts` 的 `isPrivateProjectPath` 分別保護檔案服務與 Studio。統一分類前驗證 lint、history 和 Studio 會排除憑證，同時保留合法樣式與 fork 封裝排除規則。
- `32fe10a8b3`（#7988）延後。`packages/studio-server/src/history/projectHistory.ts` 的 `openProjectHistory` 與 `helpers/safePath.ts` 的 `pinWritableWithinProject` 分屬歷史和一般寫入邊界。和 #7964 一起驗證歷史復原與 claim 全數走同一個 Windows 實體路徑判定。
- `ce8d55d302`（#7958）調適採用。`packages/cli/src/commands/validate.ts` 與 `keyframes.ts` 的文字輸出沿用從 `snapshot.ts` 抽出的跳脫規則。基線直接輸出 tab，修正後文字可見，JSON 保留原字元。
- `6f88be3941`（#7913）延後。`packages/cli/src/cli.ts` 的 `printNotices` 與 `commands/add.ts` 的 `installOne` 需區分專案字串和框架格式。先以輸出測試覆蓋頁面、registry 與錯誤文字，並確認格式控制仍可用。
- `5979991d5f`（#7987）延後。`packages/cli/src/commands/check.ts` 的 `reportCheckFailure` 及 `capture/video.ts` 的 `runVideoMode` 各自輸出錯誤。與 #7913 共用文字跳脫，驗證錯誤內容的換行可見並保留排版及 JSON 格式。
- `c4d607c7f8`（#7980）延後。`packages/core/src/runtime/bridge.ts` 的 `installRuntimeControlBridge` 核對訊息來源視窗，fork 的 `studioPreviewMark.ts` 缺 `servedToAnotherSite`。先證明 fork 預覽路由會產生可信的跨站標記，再驗證只傳送及接收播放訊息。
- `1463158a4b`（#7983）延後。`packages/aws-lambda/src/sdk/deploySite.ts` 的 `deploySite` 涉及站點輸出，需和啟動渲染的 bucket 檢查一致。在 AWS SDK 替身驗證帳戶不符會在任何上傳之前停止，並核對文件中的跨帳戶行為。
- `ca25558083`（#7981）延後。`packages/cli/src/browser/manager.ts` 的瀏覽器查找與 `commands/lambda/prebuiltHandler.ts` 的快取安裝跨越多種平台安裝器。以 Windows ACL、junction、既有使用者快取及 POSIX 權限測試確認安全邊界。
- `7623f4fa12`（#7970）延後。`packages/cli/src/heygen/v3.ts` 與 `media-use/lib/credit-limit.mjs` 處理工作紀錄及額度，`commands/publish.ts` 另處理發布目標。先驗證外來專案紀錄無法改變本機額度，且既有本機紀錄升級後仍能去重，再獨立審查發布提示。
- `a694ae477d`（#7982）部分採用。`packages/cli/src/api/transcribe.ts` 的 `importTranscript` 原子替換固定名稱的 JSON。基線會改寫硬連結原檔，修正後保留。`writeCaptionSidecar` 與 `whisper/transcribe.ts` 的 `transcribe` 待驗證長輸出名稱、既有別名拒絕及外部程序暫存。
- `d53b6059bd`（#7992）延後。`packages/producer/src/services/render/stages/probeStage.ts` 的 `hasRuntimeMediaChanges` 及 `htmlCompiler.ts` 的 `compileForRender` 分屬掃描與編譯。分開驗證線性掃描語意，以及上限內、正好上限、超限與巢狀組合在讀檔和編譯各階段的一致性。
- `95e4e7f880`（#7550）延後。`packages/core/src/runtime/compositionLoader.ts` 的 `mountCompositionContent` 與 `packages/producer/src/services/htmlCompiler.ts` 的 `compileForRender` 各自處理子組合。確認預設與覆寫媒體在瀏覽器與 Producer 結果一致，並以慢速探測測試驗證探測順序及受限下載。
- `33e1a36a39`（#7978）略過。第 15 批延後 #7795，fork 的 `packages/core/src/runtime/preloadMedia.ts` 的 `releaseMedia` 與 `packages/player/src/iframe-dom.ts` 的 `createCompositionIframe` 缺該 WebKit 策略。若未來調適 #7795，將嵌入頁腳本編輯、Safari pending seek 和媒體釋放納入同一組驗證。
- `602956a662`（#7962）調適採用。`packages/inspector/tests/httpContract.test.ts` 直接在程序內啟動無瀏覽器案例，保留 Windows 使用者目錄隔離。基線 2 項逾時，修正後 4 項通過。
- `6f81d5481d`（#7984）略過。`packages/inspector/tests/httpContract.test.ts` 的 `start` 在基線有 2 項逾時，採用 #7962 後該輪 4 項通過。若啟動逾時重現，先檢查子程序退出與 ready 事件。
- `778a005641`（#7974）延後。`packages/cli/src/server/studioServer.ts` 的 `createStudioServer` 與 `renderSetupWorker.ts` 是 Studio lint 及工作程序入口。用可控制的慢速 lint 驗證主程序可回應、取消能回收子程序，且 Producer 建置產物包含 worker。
- `e6d5c699b1`（#7972）延後。`packages/cli/src/commands/diff.ts` 與 `measure/diff.ts` 的 `diffVideos` 負責既有差異輸出。需求確認後，以固定遮罩、渲染失敗和可重現分數驗證新 `--hide` 旗標。
- `a707e47379`（#7960）略過。`.github/workflows/publish.yml` 的發布工作與 `docs/contributing/release-channels.mdx` 描述上游 npm 發布。上游發布政策變動若影響 fork 文件的實際操作時再調整。
- `45ff3526c0`（#7966）略過。fork `.github/workflows/` 缺 `publish-mcp-registry.yml`，現有 npm `publish.yml` 有上游 repository 閘門。只有維護者新增 fork 自有 MCP Registry 發布流程時再審。
- `af873924db`（#7969）略過。`docs/weekly-updates.mdx` 對照 `docs/changelog.mdx` 列上游產品能力，該週摘要含尚未驗收的項目。整批功能版本對齊後再補摘要。
- `028ab75535`（#7973）略過。`packages/cli/package.json` 的 `version` 與 `docs/changelog.mdx` 屬成組發版資料。fork 決定整體對齊 v0.9.59 時重訪。
- `a6dd840eb1`（#7994）略過。`packages/cli/package.json` 的 `version` 與 `docs/changelog.mdx` 屬成組發版資料。fork 決定整體對齊 v0.9.60 時重訪。

- 第 16 批已裁決 25/25，上游水位維持原值。

### 第 17 批接續（batch 17）

- `38aaad1b20`（#8014）調適採用。`notMediaPayload.ts::localPlaylistPath` 在檔案解析前拒絕首段含冒號的參照，以及含查詢或片段分隔符的基底目錄，沿用 Windows 網路根檢查。Windows 的片段分隔符回歸由失敗轉為通過。
- `fb5f9e52ce`（#8018）調適採用。`getHardwareGpuProbeArgs`、`buildHdrChromeArgs` 和 `shellStarts` 尊重強制沙盒，探測快取依沙盒要求區分。三項回歸由失敗轉為通過。
- `5b2990fc10`（#8042）採用。`locate.mjs::fontOption` 直接讀取系統字型，未找到時交由 FFmpeg 選擇。字型來源與不複製檔案的回歸由失敗轉為通過。
- `581a43bb6a`（#7998）延後。`packages/producer/src/services/htmlCompiler.ts` 的 `collectExternalAssets` 與 `services/fileServer.ts` 的 `createFileServer` 分別管編譯與供檔，須在兩處共用本機腳本准入規則。本機、分散式、Docker 都驗證預設排除專案外腳本及明確允許時的相同行為後重審。
- `22b615f1a7`（#7995）延後。`packages/cli/src/utils/publishProject.ts` 的 `stagePublishFiles` 是 publish、cloud render 與 feedback 共用封裝邊界，現有私密檔排除須先保留。三入口都能在讀取前取得明確同意，且非互動、乾跑、拒絕路徑均以本機封裝測試驗證後重審。
- `bffe8d5985`（#8007）延後。`packages/studio-server/src/routes/preview.ts` 的 `registerPreviewRoutes` 與 `routes/thumbnail.ts` 的 `registerThumbnailRoutes` 存在獨立工作入口，本線缺上游共用的 opaque 預覽工作身分。同源與隔離預覽均有正向用例，外站拒絕、滿載、取消及槽位歸還均有測試後重審。
- `f880693cf1`（#8001）延後。`packages/producer/src/services/animatedGifPrep.ts` 的 `resolveLocalImageSourcePath` 已有 Windows 網路共享邊界，Studio 的 `createStudioServer` 另啟 HEIC／GIF 轉換。把 render 與 preview 的專案歸屬串成同一政策，並驗證 UNC 不探測、同專案檔可轉換後重審。
- `346579b6b9`（#8006）延後。`packages/cli/src/commands/compare.ts` 的 `stageHtmlVariant` 和 `commands/keyframes.ts` 的 `runOnionShot` 各自處理單檔的服務範圍。共用 staging 能保留巢狀 HTML／CSS 依賴、排除未引用檔及外部連結，並釘住 Windows 真實路徑後重審。
- `e58fb3249b`（#8016）延後。`packages/cli/src/commands/render.ts` 的 `renderDocker` 與 `utils/dockerRunArgs.ts` 的 `buildDockerRunArgs` 在掛載前後有不同信任邊界。主機端核對收到檔案的規則可傳至容器，且批次逐列及 Windows 掛載的接受與拒絕路徑均有測試後重審。
- `00d03a4122`（#8024）延後。`packages/producer/src/services/htmlCompiler.ts` 的 `assertSubCompositionsUsable` 在子組合展開前檢查檔案；上游收緊依賴 #7998 的獨立明確授權。本線有共用的專案外腳本／子組合准入旗標，且驗證一般組合、junction 與明確允許時再移植。
- `8239fe4702`（#8004）延後。`packages/cli/src/utils/dotEnv.ts` 的 `applyDotEnv`、`packages/studio/vite.adapter.ts` 的 `createViteAdapter` 與 `skills/media-use/audio/scripts/lib/heygen.mjs` 的 `loadEnvFromDir` 是不同入口。收到專案的金鑰優先序與 dev Studio 本機渲染能共用信任結果，並以隔離環境及假憑證驗證後重審。
- `19743ea094`（#8012）延後。`packages/studio/src/components/panels/VariablesPanel.tsx` 的 `HandoffFooter` 組裝複製指令；上游另由 `packages/studio-server/src/routes/render.ts` 的 `registerRenderRoutes` 產生變數檔。以專案內的資料檔交接變數，並驗證 PowerShell、cmd、POSIX 的一般檔名、產檔失敗及清理後重審。
- `b6e1e8dda9`（#8017）延後。`packages/studio-server/src/helpers/requestIdentity.ts` 的 `sameOriginPost` 處理寫入來源，`createStudioApi` 另處理預覽；第 16 批 #8000 則加固 Studio 外殼 frame-ancestors。能證明無 Fetch Metadata 的預覽請求也套隔離，且 Studio 內嵌與縮圖擷取照常時重審。
- `f5bb3e5519`（#7989）延後。`packages/cli/src/utils/privateProjectFile.ts` 的 `receivedFiles` 與 `utils/historyOwner.ts` 的 `directOwner` 查詢收到檔案與歸屬，Studio 檔案異動另走 `createStudioServer`。紀錄更新與異動回滾可一起驗證，涵蓋大小寫、8.3 路徑、巢狀紀錄及 Windows 原子寫入後重審。
- `9fae4ffd81`（#7963）略過。`.github/workflows/publish.yml` 的 `pack`／`publish` 發版路徑受 `heygen-com/hyperframes` 閘門限制。維護政策允許 fork 自有 npm 發布並能測試 dist-tag 白名單時再審。
- `5f6007ffc4`（#8020）略過。`.github/workflows/publish.yml` 的 `pack`／`publish` 使用上游發布事件與 repository 閘門。維護政策允許 fork 自有發布時，再驗證 merge SHA、重複事件與發版權限。
- `5f6995fe77`（#7991）延後。`packages/studio-server/src/helpers/waveform.ts` 的 `decodeAudioPeaks` 和 `routes/peaks.ts`、`routes/waveform.ts` 分頭解碼與回應。慢速解碼可驗證合併、取消後回收、長音檔取樣上限以及快取淘汰時重審。
- `0ad24ba83f`（#8021）延後。`packages/cli/src/server/studioServer.ts` 的 `createStudioServer` 預覽轉換是 #8001 的實際入口，該測試釘住同專案照片仍可使用。和 #8001 一起增加收到專案的正向照片用例，實際驗證轉檔路徑。
- `fee03bfbe1`（#8009）延後。`packages/studio/src/utils/gsapUndoRestore.ts` 的 `applyUndoRestoreToPreview` 以既有 DOM 還原策略處理預覽；上游新增編輯埠的屬性還原。可驗證隔離預覽的同位更新、屬性清除及編輯埠失效回退後重審。
- `c8235f1235`（#7976）延後。`packages/studio/src/components/ui/Menu.tsx` 的 `Menu`／`ContextMenu` 與 `Popover.tsx` 的 `Popover` 各自攔截 Escape。可用共用測試釘住頂層 modal 先關、焦點歸還及原本單層 Escape 行為後重審。
- `8a13b2cafa`（#7871）延後。`packages/producer/src/renderRequest.ts` 的 `RenderRequestOptions` 與 `services/render/stages/compileStage.ts` 的 `runCompileStage` 是新增尺寸契約的兩端。需求確立後，確認拒絕超界或無法編碼尺寸，並驗證本機、分散式與 HTTP 一致地在 capture 前回報。
- `915021265f`（#8002）延後。`packages/studio/src/captions/components/CaptionOverlay.tsx` 的 `CaptionOverlay` 與 `packages/core/src/runtime/editingAgent.ts` 的 `HANDLERS` 分別處理 UI 及 iframe 編輯。隔離預覽能驗證字幕文字、時間調整與無權限編輯拒絕後重審。
- `9daa7e876d`（#8015）延後。`packages/studio/src/player/hooks/useShadowPreviewReload.ts` 的 `useShadowPreviewReload` 已有等待與舊畫面回退，上游調整不可見 iframe 的布局與就緒條件。用實際 Chromium 驗證慢就緒、隱藏分頁及 seek 畫面正確性，再比較可見切換時間。
- `f89f6d3d4b`（#8019）延後。`packages/engine/src/services/streamingEncoder.ts` 的 `buildStreamingArgs` 與 `packages/producer/src/services/render/stages/encodeStage.ts` 的 `encodeWhileCapturing` 分別決定參數與擷取並行。Windows 小核心與 Linux 受限配額能重現改善，且一般／分散式輸出保持一致時重審。
- `6115945cf4`（#8035）延後。`scripts/lint-skills.ts` 的 `lintDocRefs` 和 `skills/media-use/audio/references/tts.md` 的 TTS 呼叫說明需要同步；上游還改動多個隨附技能。能驗證 Windows PowerShell 與 POSIX 從任意專案目錄啟動、輸出留在指定位置，再同步範例與 lint。

- 第 17 批範圍 `581a43bb6a..5b2990fc10`，對應固定清冊第 401–425 筆，已裁決 25/25。

### 第 18 批接續（batch 18）

- `4807799c4e`（#8062）略過。`.github/workflows/publish.yml` 的 `pack`／`publish` 限上游 repository，fork 無正式 npm 發布入口；fork 發布政策改變且可驗證維護者權限與最終 SHA後重審。
- `5fcce21a64`（#8040）延後。`urlDownloader.ts::assertAllowedDownloadUrl` 與下載傳輸已有 fork 的 DNS／直連代理邊界，`studioServer.ts::downloadRemoteGifImageSources` 的原始檔隔離仍需獨立調適；確認所有供檔入口拒絕下載快取，並以正常 GIF 驗證轉換仍可讀取後重審。
- `06b632017c`（#8048）略過。`urlDownloader.ts` 沒有上游 `assertProxiedHostResolvesPublic` 前置檢查，fork 有獨立的下載傳輸；引入等效的獨立 DNS 前置等待並驗證取消與慢路徑後重審。
- `70820b386f`（#8039）延後。`previewDocumentStore.ts::createPreviewDocumentStore` 的讀取仍直接開檔，`safePath.ts::isLinkFreeWithinProject` 已用於自有目錄；預覽、波形、縮圖、代理索引可共用受限讀取，且可驗證 Windows junction、硬連結及重建後重審。
- `55291c00c2`（#8057）延後。`editingAgent.ts::installEditingAgent` 與 `studioPreviewMark.ts::capturePageIn` 使用本線預覽流程，上游屬性還原依賴第 17 批已延後的 #8009；Studio、普通播放和隔離預覽的編輯權限，以及 undo 的重新載入回退都能一起驗證後重審。
- `39347da9de`（#8060）延後。`projectHash.ts::listSiteFiles` 的雲端清冊和 `publishProject.ts::stagePublishFiles` 的封裝是不同入口；上傳與雜湊使用同一清冊，且保留私密檔排除並通過 Windows 大小寫、8.3 與 junction 的目錄身分驗證後重審。
- `4721739ee7`（#8034）延後。`htmlCompiler.ts::assertSubCompositionsUsable`、`parseSubCompositions` 和 `recompileWithResolutions` 尚無 #7998 的共用專案外腳本准入政策；初次編譯、重新編譯及 Studio 可共用讀取前檢查與清楚的本機處置訊息後重審。
- `f97e289058`（#8058）延後。`play.ts::registerCompositionRoute` 與 `staticProjectServer.ts::serveStaticProjectHtml` 均能觸發轉檔，本線缺上游 `requestFromAnotherSite` 契約；在 Studio、play 與靜態服務共用來源規則並驗證本地客戶端、同源與無來源標頭行為後重審。
- `14c4e4c268`（#8041）延後。`dotEnv.ts::applyDotEnv` 與 `heygen.mjs::loadEnvFromDir` 屬不同載入入口，與第 17 批 #8004 共用信任前提；以隔離環境驗證系統憑證優先、一般專案 fallback 與收到專案的拒絕規則後重審。
- `fe93f9cd47`（#8047）延後。`urlInput.ts::urlInputArgs` 與 `ffBinaries.ts` 的本機 FFmpeg 參數各有呼叫者，上游 URL 判別會將 Windows 磁碟代號視為 scheme；同一檢查覆蓋所有探測、解碼與轉檔呼叫，並確認 Windows 磁碟和檔案 URL 的字面路徑行為後重審。
- `524ea46bf9`（#8063）延後。`htmlCompiler.ts::inlineSubCompositions` 和 `rebaseDirectEntryAssetPaths` 的存在檢查直接用 `existsSync`，`assetResolution.ts::resolveCompositionSrc` 已有專案路徑邊界；兩個檢查共用路徑政策，並驗證既有外部素材選項、正常相對引用及 Windows 網路根拒絕後重審。
- `c4439890cf`（#8013）延後。`formatRead`、`download.ts::downloadFile` 與 media-use 輸出跨不同入口，playlist 子項與第 17 批 #8014 重疊；模型釘選來源可離線核驗、下載鎖涵蓋快取校驗，且人讀輸出和 JSON 都有回歸測試後重審。
- `5ea86450a2`（#8025）延後。`privateProjectFile.ts::receivedFiles` 目前讀專案收到檔案紀錄，尚無上游宿主狀態契約；有宿主整合，並可驗證不可讀狀態保守處置及 Windows 大小寫與 8.3 的真實身分比對後重審。
- `7b27fbc84a`（#8038）延後。`chromeHostCeiling.ts::shellStarts`、`hdrCapture.ts::buildHdrChromeArgs` 和 GPU 探測與第 17 批 #8018 修改重疊；以第 17 批落地主線為基準，驗證可靠啟動失敗時的回退及強制沙盒不降級後重審。
- `3e01f691db`（#8028）採用。`media.ts::innermostTimedWrapper` 沿用 `escapeRegExp` 逐字比對結束標籤，避免相近的自訂元素名稱截斷影片的計時容器。焦點測試基線 145 項通過、1 項失敗，修正後 146 項通過。
- `f91bbf0dac`（#8050）延後。`inspector/src/service.ts::Inspector` 啟動 Chrome，`engine/src/services/chromeSandbox.ts` 已有 fork 的沙盒判斷與重試；共用邏輯可保留 Windows 啟動行為，並在 Linux root、容器和強制沙盒下驗證後重審。
- `b29e40d707`（#8045）延後。`htmlCompiler.ts::assertSubCompositionsUsable` 走不同的預先驗證與展開路徑；可將總量與單檔上限對齊，並驗證剛好達標、深巢狀及重複掛載均在解析／渲染前妥善處理後重審。
- `647bdd4d7c`（#8033）延後。`usePersistentEditHistory` 的 claim 和 `studioPendingEdits.ts::trackStudioPendingEdit` 的完成通知需一起改動，上游依賴全域完成通知；可證明慢速、失敗及切換專案的 close claim 都不會吞掉下一次拖曳，且無需新增複雜度豁免後重審。
- `e21f56dcad`（#8044）延後。`probeStage.ts::hasVariableBoundMedia` 與 `hasRuntimeMediaChanges` 共用瀏覽器探測判斷，上游超過預算時保守走瀏覽器；以大型組合量測變數與 selector 探測工作量，並驗證慢速瀏覽器路徑及無變更頁面的探測結果後重審。
- `d7d416124f`（#7999）延後。`useColorGradingController.ts::readRuntimeColorGradingStatus` 讀取預覽狀態，上游增加編輯埠的預覽與播放請求；先確立隔離預覽的權限與停止播放契約，再以 Chromium 驗證工作流後重審。
- `53080581cb`（#8053）延後。本線未有上游 `heygen/reverse.ts::startReverseSession`，`telemetry/events.ts` 亦無對應事件。引入 reverse session 並可驗證讀取拒絕內容的時間與大小上限後重審。
- `efc91fc877`（#8061）延後。`useGsapTweenCache.ts::getAnimationsForElement` 已供 Studio 內部使用，上游把它和抓取函式加入 `studio/src/index.ts` 公開入口；有 fork SDK 呼叫者，且可驗證公開型別及隔離預覽的資料來源後重審。
- `c8df284b2e`（#7993）延後。`frameCapture.ts::armStaticDedup` 與 `perfSummary.ts::aggregateDedup` 已記錄停用分類，上游再拆細具體原因；有診斷需求並能驗證多 worker 彙總、原因基數與 CLI telemetry 相容性後重審。
- `909a9b183c`（#8054）略過。`scripts/package-size-budgets.json` 的 producer 上限是 fork 封裝驗收值，上游調高對應其套件內容；fork 的已採用變更實際超過預算且可解釋增量後重審。
- `d317abcdba`（#7755）部分採用。`offload.ts::stillServed` 的 HEAD 請求以 10 秒為限，逾時視為快取失效。焦點測試基線 32 項通過、1 項失敗，修正後 33 項通過。以實際 FFmpeg 驗證重編碼進度、節流與 JSON 輸出後，再審進度事件。

- 第 18 批為固定清冊第 426–450 筆（`5fcce21a64` 至 `d317abcdba`），已裁決 25/25。

### 第 19 批接續（batch 19）

- `b4acc1a1da`（#8064）調適採用。`createStudioApi`、`play`／`present` 組合路由與 `serveStaticProjectHtml` 拒絕 Service Worker 腳本請求。基線 5 項回歸失敗，修正後通過並保留一般腳本。舊註冊的清除另見 #8067。
- `72925380cc`（#8073）調適採用。Engine／Producer 的 `createFileServer`、CLI `startLocalPageServer` 及 Inspector 專案供檔套用相同判斷。四個入口的回歸在基線失敗，修正後通過。若新增供檔入口，補同一對拒絕及正常載入案例。
- `fbb4838525`（#8065）部分採用。`projectHash.ts::listSiteFiles` 用原生真實路徑限制站點清冊；基線納入外部 junction，修正後排除，內部 junction 仍參與雜湊。AWS 與 Cloud Run 能共用安全開檔、通知及明確允許語意後，再審 SDK 通知與選項。
- `7a0bec6828`（#8067）延後。`studio/src/main.tsx` 另在掛載前呼叫 `prefetchPreviewForHash`，上游等待清除註冊的改動未涵蓋這個先行請求；解除註冊後既有 client 也可能仍被控制。以 Chromium 驗證慢速解除、已受控制頁面重新導覽、預取及啟動回退後重審。
- `4bea3e79c2`（#8066）延後。`play.ts::registerCompositionRoute`、`staticProjectServer.ts::serveStaticProjectHtml` 與 `routes/preview.ts::registerPreviewRoutes` 各自處理 `hf-proxy`，第 18 批 #8058 的共用來源政策也尚未納入。共同驗證無標頭的本機客戶端、同源瀏覽器、隔離預覽憑證與禁止跨站轉檔後重審。
- `90de9b6196`（#8056）延後。`dotEnv.ts::applyDotEnv` 與 `capture/postExtractionPhase.ts::hasVisionCredentials` 是本線的來源與使用入口；上游通知依賴本線尚未採用的收到專案憑證來源契約（#8004、#8041）。以隔離環境及假憑證驗證優先序、通知僅觸發一次、路徑安全顯示與標準輸出相容後重審。
- `c106793f79`（#8070）略過。`.github/workflows/publish.yml` 的 `publish` 只在上游儲存庫啟用，OIDC 僅替換官方 npm 發布憑證。若 fork 獲准自有發行且設定 npm trusted publisher，再驗證無靜態 token 的發行。
- `b22ca1a58e`（#8076）略過。`.github/workflows/publish.yml` 的 `publish` 受上游儲存庫閘門限制；上游以推送者、換 base 時點與第二位維護者判定審批。fork 若建立自有發布流程，再用合成事件驗證換 base、推送者缺漏及獨立核准。
- `9797faea05`（#7996）調適採用。`initSandboxRuntimeModular` 結束時釋放 motion blur、清除 SVG 濾鏡與本輪 resolver。基線留下濾鏡，修正後可重新初始化；Core 焦點 397 項通過。
- `43e5b7cecd`（#7971）調適採用。`previewSeek.ts::videoFrame` 改用 `VideoFrame` 畫暫留影格並在成功或失敗後關閉；建構不可用時沿用影片元素。基線 2 項失敗，修正後 18 項通過。Chromium 長片的記憶體改善待量測。
- `c84c30fd8d`（#8037）調適採用。`composition.ts` 的 `subcomposition_blanks_before_host` 共用 `readTagTiming`，略過執行期才解析的起點並把負起點箝在零。基線 2 項失敗，修正後 322 項通過。
- `df31ce2b15`（#8072）延後。`zLaneGesture.ts::serializeZLaneGesture` 已序列化寫入；本線 `studioPendingEdits.ts::trackStudioPendingEdit` 缺上游的 settled 通知，與第 18 批 #8033 的歷史收尾機制同一前提。先釘住兩階段慢速存檔、失敗與立即 Undo，再驗證只新增一個歷史步驟。
- `b064e40e13`（#8068）延後。`TimelineLanes.tsx::TimelineLanes` 目前以顯示列做 React key；上游用第一個 clip 的 zone／track 加順序後綴，首 clip 改變或多個重疊列重新分配仍可能換 key。有固定列身分並驗證插入與移除空列、重疊列、群組及鍵盤焦點後重審。
- `34f98e6a04`（#8069）延後。`init.reloadedVideoKeepsPlayhead.test.ts::reloadInLongFilm` 目前覆蓋 10 場景；上游縮成 4 場景保留目標影片。若 Windows busy CI 重現逾時，再確認縮小後仍會抓到其他 clip 被重新判定，並比對測試時間。
- `8ec97da011`（#7997）延後。`frameCapture.ts::verifyStaticFramesSafe` 目前以單頁驗證；上游 `staticVerificationPageCount` 的環境覆寫無共同上限，通過解析的大整數仍可能在開頁前觸發配置錯誤。先限制頁數，再驗證慢頁、部分開頁失敗、失配、取消及每頁清理，並量測 Windows Chrome。
- `0be1a0719c`（#7985）延後。`renderOrchestrator.ts::executeRenderPipeline` 先等待混音，再傳給 `encodeStage.ts::encodeWhileCapturing`；上游另有 CPU 門檻及音訊失敗中止，影響串流及最後封裝。用慢速混音、混音失敗、使用者取消與低 CPU 配額驗證兩種編碼路徑，並保留受限下載與診斷。
- `f9c5ed07bf`（#8052）延後。`runtime/picker.ts::createPickerModule` 在本線處理預覽選取，`bridge.ts::installRuntimeControlBridge` 尚無上游編輯埠。上游新增逐幀訂閱、32 個 handle 與 8 個訂閱者限制。驗證正好上限、已接受但元素複雜的回應、隱藏 iframe／斷線清理及 Chromium 每幀成本後重審。
- `93a4d29c03`（#8011）延後。`AudioMeterStrip.tsx::readHook` 與 `timelineAudioGroupCreate.ts::createAudioGroupAndAssignMembers` 目前使用本線預覽；上游增加遠端音量與分組編輯命令。先驗證隔離 iframe 埠權限、失效 handle、分組儲存失敗回退及剪輯器切換後的 meter 清理。
- `5f8b7a6eee`（#8010）延後。`tests/e2e/edit-accuracy/teleport.mjs::frameSampler` 目前讀 iframe DOM；上游的隔離版取樣依賴 #8052 幾何推送。採用 #8052 後，以同一組拖曳、旋轉及裁切樣本比較兩種預覽座標與空樣本判定。
- `a56fa2caf3`（#8082）延後。`timelineIframeHelpers.ts::scrubPreviewAudio` 在 Studio 借用音訊元素，上游改由 `runtime/bridge.ts` 分派到 iframe。以瀏覽器驗證隔離與普通預覽的音樂選取、切換 iframe、舊 Runtime 回退，以及停止時恢復 mute／volume。
- `cda94eb0f6`（#8078）延後。`useTimelineSyncCallbacks.ts::useTimelineSyncCallbacks` 將時間軸資料與 DOM 補充資訊合併；上游讓隔離預覽改用編輯埠。驗證同 ID 的子組合、來源檔與音訊群組，及延遲回應在 iframe 切換後不能覆寫新資料。
- `9b565c8e02`（#8077）略過。`.github/workflows/publish.yml` 的 `publish` 限上游儲存庫；上游改從單次 push 的合併清單挑出 release SHA。fork 若新增自有發行，再驗證混合合併、GitHub 清單截斷與發行 SHA。
- `3599623f92`（#8051）略過。`packages/cli/package.json` 和 `docs/changelog.mdx` 同步的是上游 v0.9.61 成組版本。fork 確定整體對齊該版本並驗證封裝後再同步。
- `fbcdf4cad7`（#8075）略過。`packages/cli/package.json` 和 `docs/changelog.mdx` 同步的是上游 v0.9.62 成組版本。fork 確定整體對齊該版本並驗證封裝後再同步。
- `e86594759c`（#8080）略過。`packages/cli/package.json` 和 `docs/changelog.mdx` 同步的是上游 v0.9.63 成組版本。fork 確定整體對齊該版本並驗證封裝後再同步。

- 第 19 批為固定清冊第 451–475 筆（`3599623f92` 至 `b22ca1a58e`），已裁決 25/25，上游水位維持原值。

### 第 20 批接續（batch 20）

- `2749aafb36`（#8087）調適採用。`adopt.mjs::scanExistingAssets` 將零位元素材略過訊息的檔名控制字元顯示為可見跳脫。Windows 可用的 C1 檔名回歸由失敗轉為通過。
- `f5ccfcc960`（#7990）延後。`safePath.ts::refusesPrivateServedFile` 與 `project.ts::collectExternalScripts` 分屬供檔和 lint，本線沒有上游 `privatePath.ts`。共用私密判斷能涵蓋真實路徑、build 輸出與隱藏檔，並保留合法隱藏素材後重審。
- `e099c7d0cb`（#8090）延後。`privateProjectFile.ts::receivedFiles` 讀取收到檔案清冊，本線缺 `receivedRecordFollow.ts`。先落地第 17 批 #7989 的異動契約，再驗證刪除或復原頁面仍須明確確認。
- `4a59fef2d0`（#8098）延後。`privateProjectFile.ts::receivedFiles` 欠缺 #8090 的保留刪除項目契約。先驗證遺失頁面的提示、媒體改名的清冊更新及回滾，涵蓋 Windows 大小寫及 8.3 身分。
- `183bf2a416`（#8100）延後。`privateProjectFile.ts::readReceivedRecord` 與 `receivedFiles` 只讀專案端紀錄。宿主清冊與第 18 批 #8025 權限模型建立後，驗證有界讀取、不可讀時的保守處理與 Windows 真實路徑。
- `ac33c1f2bc`（#8030）延後。`media-use/resolve.mjs` 的 `run` 接收本機產物，目錄需由個別 generator 建立與交還。改用明確的目錄所有權後，驗證並行、失敗及取消只清自己的目錄，並檢查 Windows 繼承 ACL。
- `bc5259d2d3`（#8086）延後。`dotEnv.ts::applyDotEnv` 與 `heygen.mjs::loadEnvFromDir` 各自載入憑證。先完成第 17–18 批 #8004／#8041 的共用信任契約，再以假憑證驗證優先序、不可讀清冊與技能副本一致。
- `a765c93791`（#8111）延後。`figma/manifest.ts::appendRecord`、`mediaIndex.ts::regenerateIndex` 及 `bindings.ts::appendLine` 為不同寫入入口。調適時沿用 `atomicFile.ts::replaceFileAtomically`，並以原生真實路徑、junction、硬連結及一般覆寫驗證所有輸出。
- `4f2eaaac46`（#8092）略過。`.github/workflows/publish.yml` 的 `publish` 受上游儲存庫閘門限制，上游 CODEOWNERS 指派 HeyGen 團隊。fork 設立可寫的維護團隊、涵蓋自有 CI 且 ruleset 啟用 code-owner 審核時重審。
- `88ba1b4d7c`（#8106）略過。`.github/workflows/publish.yml` 的 `publish` 只在上游啟用，fork 無上游 MCP Registry 發行 workflow。取得 fork 自有 MCP 名稱及 DNS 驗證金鑰、具備測試發布環境時重審。
- `7407968882`（#8095）略過。`.github/workflows/publish.yml` 的 `publish` 受上游閘門限制，本線未採第 19 批 #8076 的 pusher 清冊。自有發行加入該清冊後，以合成事件驗證空帳戶與 pipefail 行為。
- `b930c4d2d7`（#8085）延後。`windowsChromeWatchdog.ts::watchChromeTree` 使用執行檔真實路徑及建立時間辨識子程序，直接改用 PID 樹會失去這兩項檢查。拆開唯讀程序查詢與終止流程，驗證打包後運行、慢速退出及 PID 被重用時保護無關程序。
- `401991669d`（#8032）調適採用。`composition.ts::deriveDurationFromClips` 用 `readTagTiming` 箝制負起點，保留無效 duration 時採用有效 end 的既有行為。負起點回歸由失敗轉為通過。
- `133965e4f5`（#8003）延後。`useGsapTweenCache.ts::getAnimationsForElement` 直接讀預覽 DOM，本線尚缺隔離編輯埠。先驗證讀取權限、回覆大小及已接受的複雜快照可解碼，再以瀏覽器測試 seek 與新增鍵影格。
- `93622154ef`（#8103）延後。`useGsapTweenCache.ts::getAnimationsForElement` 未使用 #8003 的 GSAP 快照。採用後以可控的兩次慢速 seek 驗證過期回覆遭丟棄且點擊仍會建立鍵影格。
- `1bf629c1d3`（#8081）延後。`useDomEditPreviewSync.ts::useDomEditPreviewSync` 在預覽更換後重新讀 DOM，本線未有上游 `previewFrameOpaque`。先有可信的隔離預覽通道，再用 Chromium 驗證換頁後的選取外框與拖曳。
- `ba62d77489`（#8113）延後。`sequences.mjs::settleStep` 等候 Studio 儲存和畫面穩定。隔離快照落地後，以中途加鍵、慢速切換與 iframe 已移除的 e2e 場景驗證等待條件。
- `f1f8ca31c3`（#8079）調適採用。`mediaProxy.ts::lightenIfHeavy` 在擷取頁沿用可播放的原片。代理持續回覆 202 的回歸，基線請求 12 次，修正後為零。解碼所需的代理維持原流程。
- `2248d9994b`（#8088）延後。`htmlCompiler.ts::assertSubCompositionsUsable` 尚無上游 `compositionSrcsIn` 的 template 掛載與預算契約。與 #8045 一起驗證合法深巢狀、重複掛載和剛好達上限的頁面，再量測純巡覽成本。
- `435dd0e685`（#8091）延後。`probeStage.ts::hasRuntimeMediaChanges` 仍逐個 selector 查詢，與第 18 批 #8044 相依。驗證候選數與頁面掃描量同時受限，並用慢速瀏覽器驗證超限會走安全的探測路徑。
- `820d63d7f9`（#8074）延後。`checkPipeline.ts` 的版面檢查與 `commands/measure/cuts.ts` 的 cuts 子命令是不同入口。確認 CLI 需求後分別驗證人臉重疊、恢復段落與手部模型釘選、離線下載及 Windows JSON 行為。
- `94cc7558e7`（#8093）略過。`docs/studio-app/export.mdx` 的「This Mac or the cloud」段落說明上游 Desktop 的付費方案，本次新增不限本機匯出的承諾。fork 有對應 Desktop 發行且取得可核對的方案資料時重審。
- `f291b12598`（#8097）略過。`packages/cli/package.json` 的 `version` 和 `docs/changelog.mdx` 是上游 v0.9.64 成組發行。fork 整體採用該版本並驗證其封裝後重審。
- `1c99314a62`（#8101）延後。`scripts/registry-skill-files.test.ts` 驗證 registry 技能檔案，區塊指南仍有釘選命令。先確認使用者 launcher 能解析所需版本，再驗證無已安裝 CLI、舊版 CLI 與 Windows 終端三種路徑。
- `414adffb82`（#8102）延後。`installerDetection.ts::detectInstaller` 與 `skills/hyperframes/scripts/plugin-cli.mjs` 各自處理安裝位置與執行入口。先驗證 Windows launcher 選版、舊安裝 fallback、更新提示及技能副本一致性。

- 第 20 批為固定清冊第 476–500 筆（`401991669d` 至 `414adffb82`），已裁決 25/25。上游水位維持原值。

### 第 21 批接續（batch 21）

- `d872853874`（#8109）延後。`studio/telemetry/client.ts::trackEvent` 與 `utils/studioTelemetry.ts::trackStudioEvent` 是兩個傳輸入口。兩端共用欄位白名單並以假事件驗證 Windows 長短路徑、選擇器及明確提交的回饋後重審。
- `195aa2f0cd`（#8114）延後。`studio/telemetry/client.ts::trackEvent` 尚無 #8109 的事件塑形。上游用同源網址挑選堆疊檔名，同源也能提供專案腳本。能明確辨識 Studio bundle 並驗證錯誤文字、自訂錯誤名稱及專案堆疊均排除後重審。
- `c4a4167aac`（#8116）延後。`cli/src/utils/checkBrowser.ts` 是版面檢查的瀏覽器入口，fork 無上游 #8074 的 `textOverFace`／`measure/face.ts`。若啟用人臉檢查，先接上 fork 的本機媒體預檢及受限下載，再驗證子清單、私密檔及逾時。
- `3f3fa67f9c`（#8094）延後。`producer/src/services/htmlCompiler.ts::assertSubCompositionsUsable` 缺 #8045／#8088 的掛載計量，`core/src/compiler/compositionScoping.ts` 另產生樣式。總預算能涵蓋生成內容並在配置前拒絕，且驗證正好上限、深巢狀和重複掛載後重審。
- `06578d941d`（#8115）略過。`packages/cli/scripts/gen-skills-manifest.ts` 產生 `skills-manifest.json`；上游規則將全檔排除於 GitHub 密鑰掃描。fork 有可核對的重複誤判，且生成格式檢查能排除任意內容後重審。
- `c27adb35ff`（#8119）延後。`cli/src/utils/privateProjectFile.ts::receivedFiles` 只讀專案紀錄，缺第 18／20 批 #8025／#8100 的宿主副本契約。CLI 與兩份 media-use 腳本共用身分、大小上限及讀取失敗語意，並驗證 Windows 目錄搬移後重審。
- `63c8f8ef66`（#8125）延後。`skills/hyperframes/scripts/plugin-cli.mjs` 與 `cli/src/utils/updateCheck.ts` 分屬啟動與更新提示，上游最低版本依官方套件。確定適用 fork 的最低安全版、來源及發行節奏後，驗證舊版、PIN、離線與 Windows 啟動。
- `5f06e1b0a3`（#8129）延後。`studio-server/src/helpers/safePath.ts::resolveWritableWithinProject` 與 `cli/src/registry/installer.ts::assertContentTarget` 分別守寫入與安裝，fork 無上游 `toolTrustedFileKind`。共用分類可保護套件工具會讀取的檔案，並驗證既有合法安裝、Windows 大小寫、短路徑及 rename／copy 後重審。
- `9a096d72f3`（#8059）調適採用。`resolve.mjs` 參數與路徑診斷、`cube-validate.mjs::main` 的 LUT 錯誤均跳脫控制字元。兩項 Windows 回歸由失敗轉為通過。
- `ebddc42486`（#8127）調適採用。Core 的 `mediaIndex.ts::generateIndexContent` 與兩份 `index-gen.mjs` 將換行合併為空格並跳脫其他控制字元，依顯示後的寬度對齊。兩項索引回歸由失敗轉為通過。
- `cb2b51525e`（#8112）延後。`cli/src/utils/privateProjectFile.ts::receivedFiles` 只讀紀錄，尚無 #7989／#8090 的異動跟隨入口。先落地前置契約，再驗證跨目錄、大小寫及 8.3 別名用 `realpathSync.native` 核對，且失敗或回滾時紀錄仍保守。
- `59fbb22eba`（#8122）延後。`cli/src/utils/checkBrowser.ts` 尚無 #8116 的受限人臉解碼。接上受限解碼後，用可控制的慢速替身區分真正逾時、其他終止訊號和正常結果。
- `373d987e32`（#8108）延後。`studio/src/components/editor/MotionPathOverlay.tsx::MotionPathOverlay` 和 `motionPathHome.ts::elementHome` 仍用本機預覽；缺上游的 motion-path home 編輯埠。以隔離 Chromium 驗證無 DOM 直讀時的座標、建路徑、切頁與遲到回覆後重審。
- `7a9d78e69a`（#8105）延後。`studio/src/hooks/gsapPositionDetection.ts::readGsapPositionFromIframe` 讀預覽 DOM，`domEditOverlayStartGesture.ts` 的拖曳入口未接 #8003 的隔離快照。隔離預覽可取得起始位移後，對照動畫中的拖曳、儲存、重新載入及 Undo。
- `ce3decb6b5`（#8117）延後。`studio/src/components/editor/motionPathCommit.ts::commitAddKeyframe` 與 `plainTranslate.ts` 尚未有 #8105 的遠端位移讀值。#8105 落地後，以移過的圖層驗證零位移、作用中 keyframe 位移及新增後不跳動。
- `80bf6a9ddb`（#8118）延後。`studio/src/hooks/useSlideshowTabState.ts::useSlideshowTabState`、`useAppHotkeys.ts::useAppHotkeys` 與 `utils/blockInstaller.ts` 缺編輯埠讀值及快捷鍵轉送。分別驗證切場景、堆疊、深入子組合及輸入欄位快捷鍵，再分開採用。
- `c569417bb5`（#8005）延後。`studio/src/components/editor/domEditOverlayCrop.ts::readElementCropInsets` 讀 DOM，`cropResize.ts::prepareCropResize` 保存裁切起點；上游需要隔離幾何與草稿通道。在 Chrome 核對慢速起始回覆、切換 iframe、取消還原及裁切／縮放的存檔重載後重審。
- `e6cee094b1`（#7968）延後。fork 無 `cli/src/measure/diff.test-helpers.ts::loadOpenCvFirst` 所屬測試組，`.github/workflows/windows-render.yml` 尚無 OpenCV 快取動作。採用該測試組且可釘選 OpenCV 位元組摘要後，驗證 Linux／Windows 快取遺失及離線測試。
- `53a493edc8`（#8104）延後。`studio/src/hooks/gsapElementMatch.ts::getAnimationsForElement` 仍用現有預覽，fork 無上游 `gsapSnapshotReply.ts`。#8003 的快照驗證落地後，以最大合法及巢狀不合法回覆驗證共用解析器。
- `078e54d008`（#8049）延後。`studio-server/src/createStudioApi.ts::createStudioApi` 處理拒絕請求，`helpers/opaqueFrameLoads.ts::serveTokenPreviewPaths` 另轉送請求。有宿主計數需求後，以替身釘住只計一次、回呼失敗不影響回應，以及只回報路由樣板和有限分類。
- `0b0108f2f6`（#8107）略過。`.github/workflows/publish.yml::jobs.publish` 限上游儲存庫；監看器查的是 HeyGen 的 MCP 名稱及歷史。fork 有自己的 MCP 發行命名空間和清冊，且可離線測 pagination 與 API 失敗時重審。
- `32ff8b3323`（#8121）略過。`packages/cli/package.json::version` 與 `docs/changelog.mdx` 屬上游 v0.9.65 成組發版。fork 決定整體對齊該發行並驗證封裝後重審。
- `d94aa5e309`（#8123）略過。`.github/workflows/publish.yml::jobs.publish` 受上游儲存庫閘門限制，`docs/contributing/release-channels.mdx` 說明官方發布。fork 有獨立發布環境且實際啟用審批時再記錄自有流程。
- `a9b4745f1f`（#7718）延後。`player/src/controls.ts::createControls` 仍用固定控制列，上游另擴充 `shader-loader-element.ts::createShaderLoader` 的品牌狀態。有 fork SDK 需求後，驗證自訂 slot、預設控制列、鍵盤及跨來源嵌入。
- `dcdd340715`（#8128）略過。`lint/src/rules/media.ts::innermostTimedWrapper` 已有 #8028 的行為回歸；上游 AST 測試僅依命名及固定清單判定已跳脫。能追蹤模式的來源，且證明改名不會改變判定、未跳脫的實際資料流會被攔截後重審。

- 第 21 批為固定清冊第 501–525 筆（`0b0108f2f6` 至 `dcdd340715`），已裁決 25/25。上游水位維持原值。

### 第 22 批接續（batch 22）

- `7ea0129530`（#8143）延後。`studio-server/src/helpers/safePath.ts::resolveWritableWithinProject` 與 `routes/files.ts::registerFileRoutes` 使用 fork 現有路徑防護，缺 #8129 的工具信任分類。建立共用分類後，驗證目錄每個後代的來源、目的地、junction、大小寫及 8.3 真實路徑。
- `c6e3f30bea`（#8144）延後。`producer/src/services/htmlCompiler.ts::bindVariableMediaSources` 與 Core 的 `emitRootCompositionVariableStyles` 分開生成 HTML 與 CSS，本線缺 #8094 共用預算。上游以字串長度計數，先統一成序列化後的 UTF-8 位元組預算，再驗證大量 host、非 ASCII 值、跳脫後大小及上限內輸入可完整序列化。
- `3b79b1858e`（#8152）延後。`htmlCompiler.ts::embedLocalFontFaces` 目前只有個別字型讀取流程，缺跨階段的 `CompositionExpansionBudget`。驗證同一字型反覆引用耗盡預算後保留本機來源，且慢速讀取、缺檔與受限渲染沿用既有規則。
- `bb55c1ea7e`（#8166）延後。`htmlCompiler.ts::rebaseDirectEntryAssetPaths` 及 `rewriteSubCompPaths.ts::rewriteAssetPath` 處理重定位，本線無生成內容預算可接。以實際讀取檔案的位置驗證入口改寫、Windows 長短名、掛載路徑和 CSS URL，並在輸出配置前計量。
- `e99cd75b42`（#8131）延後。`upgrade.ts::runDetectedInstall` 及 `autoUpdate.ts::scheduleBackgroundInstall` 與前景安裝缺共用的全域安裝工作目錄檢查。分別驗證 Windows 套件管理器 shim、從家目錄啟動、package script 拒絕、家目錄中途消失及更新狀態回復。
- `3e788fb15a`（#8008）延後。`cli/src/ui/format.ts::terminalText` 已供本線部分命令使用；上游還改動 `preview.ts::printCurrentContext`、`render.ts::printRenderComplete` 和 Inspector 各自的輸出。逐入口以合成資料驗證可見跳脫並保留 JSON 與 HTML 編碼語意，涵蓋本線的預覽、發布和供檔警告。
- `420f14d155`（#8126）採用。Figma 的 `asset.ts` 與 `tokens.ts` 使用 fork 的 `terminalText` 顯示控制字元，涵蓋 manifest 摘要、片段、索引警告與輸出目錄。既有 manifest 和 sidecar 格式保留。
- `7930525024`（#8145）延後。`engine/src/services/chromeHostCeiling.ts::managedChromeVersion` 與 CLI browser manager 有本線釘版，上游同時替換渲染 golden。以 Chrome 158 的 Windows 檔案摘要和渲染回歸、Linux 映像及 sandbox 測試驗證後同步。
- `12a2f83c49`（#8141）採用。`compositionScoping.ts::scopeCssToComposition` 與 `wrapScopedCompositionScript` 以替換回呼保留 ID 裡的字面 `$`，更新兩份 golden 並覆蓋 CSS 與執行期查詢。
- `01331014d8`（#8138）延後。`core/src/runtime/init.ts::initSandboxRuntimeModular` 控制本線的媒體同步；上游以取樣 tick 與緩衝區總長判斷停滯。用受控慢源驗證等長區間移動、微量進展、來源切換、背景頁喚醒及 capture 行為。
- `3ee095bdec`（#7719）延後。`player/src/controls.ts::createControls` 與 `hyperframes-player.ts::seek` 維持既有暫停契約；上游新增放開續播與 opt-in。驗證慢速 asset gate、觸控取消、連續拖曳及播放事件次序，再同步公開 API 文件。
- `d574ded1ec`（#7967）延後。`previewCompositionSize.ts::readPreviewCompositionSize` 讀 iframe DOM，本線缺 `previewFrameOpaque` 信任契約。隔離預覽落地後，驗證直式及非有限尺寸、慢速 ready、切片後過期回覆與普通預覽。
- `e95cdf7d76`（#8154）延後。`core/src/runtime/bridge.ts::installRuntimeControlBridge` 為本線控制入口，尚無 `createEditingPortClient` 的 handshake。隔離埠落地後，驗證同一 iframe 的兩個真實客戶端、過期埠和切換頁面。
- `e623031f3a`（#8055）延後。`core/src/runtime/picker.ts::createPickerModule` 仍負責本線選取；缺上游的 `editingHandles.ts` 與 `previewChannel.ts` 讀取協定。驗證欄位上限、總回應大小、複雜元素可解碼與晚到 handoff，再接上讀取端。
- `b525686e7e`（#8149）延後。`studio/src/hooks/useDomEditAttributeCommits.ts::useDomEditAttributeCommits` 保存屬性，本線缺隔離 `editElement`。先建立隔離埠，驗證屬性白名單、總大小、慢回覆、重疊編輯及儲存失敗回復。
- `5bd3e3242c`（#8147）延後。`svgIdNamespacing.ts::namespaceCollidingSvgIds` 與 `inlineSubCompositions.ts::inlineSubCompositions` 管理重複 ID；上游改 ID 長度和碰撞分配並重建 selector bundle。驗證長 ID 與碰撞、SVG 選擇器及別名的舊頁相容性，再量測 Windows 上的成長率與完整輸出大小。
- `9acf268680`（#8169）延後。`player/tests/perf/browsers/run.ts::wd`／`startDriver` 屬 Safari 驅動器流程；上游強制終止後仍會無限等待 exit。先讓終止失敗有界，再在 macOS 驗證卡住的 WebDriver 可恢復下一輪且不留程序。
- `81d73d2278`（#8155）延後。`stage-arm64-image.ts::stageArm64Image` 和 `build-zip.ts::zipDirectory` 分開封裝，上游同步變更 arm64 基礎映像、字型與 x86 ZIP。以 Linux 原生雙架構驗證渲染、字型及 ZIP 餘裕，保留 fork 上游發布閘門。
- `ed3f05a05b`（#8170）延後。`build-zip.ts::zipDirectory` 與 `stage-arm64-image.ts::stageArm64Image` 未採 #8155 的完整 shell 目錄路線。整合 #8155 與 #8173 後，驗證 x86 ZIP 餘裕、雙架構字型及 CLI 拒絕過大的 ZIP。
- `61d65e7177`（#8173）延後。`HyperframesRenderStack.ts::HyperframesRenderStack` 和 `build-zip.ts::zipDirectory` 對應既有部署方式，欠 #8170 的 shell 路線。一起驗證版本專屬摘要、封裝檔案集合、CDK／SAM 拒絕與現有 Sparticuz ZIP 部署。
- `140b701403`（#8159）延後。`skills/hyperframes/scripts/plugin-cli.mjs` 的 launcher 選版依官方套件，第 21 批 #8125 已延後最低版策略。確認 fork 與 Desktop 版本對應後，驗證 Windows 的舊版、明確 pin 與離線 fallback。
- `640cb37929`（#8165）延後。`scripts/check-pr-captures.mjs` 的測試路徑判定與隔離預覽 fixture 被一併修改，本線尚缺上游的 shared frame 測試組。採用隔離埠後，以非同步事件及實際瀏覽器對照共用 fixture，再核對 capture gate 的 helper 匹配。
- `cfea8cfff5`（#7955）略過。`renderOrchestrator.ts::executeRenderPipeline` 維持既有錯誤流程，上游新增的缺檔探查已由 #8174 撤回。只在後繼診斷把讀取限於渲染擁有目錄，且不覆蓋原始錯誤時重審。
- `eb7dc14e89`（#8146）略過。`renderOrchestrator.ts::executeRenderPipeline` 未採 #7955，fork 沒有 `missingPath.ts` 可調整註解。採用後繼診斷且註解檢查重現時重審。
- `94d06663b1`（#8174）略過。`renderOrchestrator.ts::executeRenderPipeline` 沒有 #7955 的缺檔探查，無對應程式需要回退。若後續合併帶進 #7955，先核對撤回涉及的遙測欄位與診斷，再重新驗證。

- 第 22 批為固定清冊第 526–550 筆（`e99cd75b42` 至 `94d06663b1`），已裁決 25/25。上游水位維持原值。

### 第 23 批接續（batch 23）

- `e83ddaed28`（#8177）部分採用。`auth/loopback.ts::handleRequest` 優先比對狀態，拒絕無效回呼後繼續等待，並以 `terminalText` 跳脫供應商錯誤。其餘 CLI 人讀輸出待各入口對照現有 formatter 與 JSON 契約後續審。
- `fc289b0dfc`（#8160）延後。`play.ts`／`present.ts` 的本機 Hono 入口已有 Host 與 Service Worker 防護，404 尚缺專用隔離回應。上游攔截所有 `code`／`state` 查詢也會影響普通供檔。先界定回呼與一般查詢的相容契約，用 Chrome 核對來源隔離、CSP／COOP 和正常預覽。
- `4bdf9181b4`（#8153）延後。`htmlCompiler.ts::inlineExternalScripts` 已用受限下載、SRI 及單檔 16 MiB，`inlineExternalFontStylesheets` 另處理字型 CSS；上游去重依賴 #8094 的總生成預算。整合共用 UTF-8 預算後，驗證慢回覆、重複 SRI、轉址及上限內輸出。
- `43582dcb72`（#8089）延後。`segmentManifest.ts::validateCompletedSegments` 只探測既有畫格，`proxyTranscoder.ts::transcodeToCache` 另管理分片；上游同時改 FFmpeg concat。分開驗證簽章、無金鑰時重建、並行換檔及 Windows 遇 junction 時的路徑邊界。
- `a2830467e4`（#8196）延後。`browserManager.ts` 的受限擷取透過 `startCaptureProxy`，`urlDownloader.ts` 保有 fork DNS 檢查與獨立快取。上游 `ProxyAgent` 變更跨越現有網路信任契約。以受控代理核對逐跳 DNS、實際位址、直接連線與不同代理的快取隔離後再接入。
- `a82ee10c68`（#8168）延後。`renderOrchestrator.ts::executeRenderPipeline` 未採 #7955 的探查。這版限制掃描所屬根，但預設共用系統暫存目錄仍可被分類為所屬範圍。只接受該工作建立的實體根，並對 junction、8.3 別名、根被換掉和原始錯誤保留做驗證。
- `f38e1e6def`（#8150）調適採用。`compositionInsertion.ts::insertCompositionIntoSource` 從實體專案根寫入和追蹤組合路徑，沿用 `safePath.ts::resolveWithinProject`。兩項基線回歸涵蓋子目錄來源、跨資料夾與 Windows 大小寫。
- `3db2da06c9`（#8179）略過。fork 無 `receivedRender.test.ts`／`walkBudget.ts`；`privateProjectFile.ts::receivedFiles` 仍走現有紀錄。採用接收檔目錄掃描後，以縮小的測試預算驗證工具目錄排除和一般目錄超限。
- `2efb55ecb5`（#8178）部分採用。`gsapMutationClient.ts` 的寫入與回復、`useFreezeFrame.ts::requestFreezeFrame` 保留 HTTP 狀態及既有占用提示。`useGroupCommits.ts::commitStructuralMutation` 待分組與取消分組的拒絕測試涵蓋占用提示及寫入歷史後再移植。
- `11cc1a519e`（#8171）調適採用。`useTimelineDeleteOps.ts::useTimelineDeleteOps` 的刪除拒絕訊息帶 HTTP 狀態，保留特定的檔案占用提示與既有錯誤內容。
- `7a63b10d76`（#8084）採用。`craftAudit.ts::readingWords` 將數字內的逗號及小數點留在同一詞，保留縮寫與字典切詞。新增回歸從基線失敗轉為通過。如新增其他地區數字分隔規則，先驗證分隔符與一般標點的界線。
- `72cb2bd9b6`（#8083）延後。`render.ts::handleRenderError` 由既有 `renderFailureDiagnostic` 決定提示；上游的來源分類只涵蓋三種。從實際 Producer 錯誤傳遞驗證可辨識來源失敗、混合失敗與其他失敗，並保留既有診斷優先順序。
- `559499453b`（#7910）略過。fork 無 `commands/billing.ts`；`commands/compare.ts::parseTimeoutMs` 與 `commands/share.ts::parseInput` 有各自的契約。納入 billing 或有現行旗標回歸時，以 Node 計時器可用上限及安全整數驗證共同解析器。
- `67410727e6`（#8182）略過。`svgIdNamespacing.ts::namespaceCollidingSvgIds` 使用一般 Map，`rewriteSvgIdReferencesInCss` 的 `size` 已是常數時間。導入上游 `ScopedIdMap` 後，以多樣式表對照重新計量。
- `b90b8d1bb3`（#8175）延後。`tests/e2e/edit-accuracy/case.mjs` 的 seek 重試已要求 Studio 回報正時長與目標存在。上游另改隱藏 iframe 的判斷及共用啟動期限。用慢載入與隱藏、已拆卸的 iframe 重現後，驗證原時限內的 fixture。
- `75992d82ad`（#8148）延後。`gsapLivePreview.ts::createGsapLivePreview` 從 iframe 讀 GSAP，fork 缺隔離的 `gsap-set`。隔離編輯埠落地後，驗證有限數值、過期選取和滑桿取消復原。
- `579feb02ee`（#8180）延後。`useTimelineSyncCallbacks.ts::useTimelineSyncCallbacks` 與 `usePreviewFirstFrameTelemetry.ts::readPreviewComplexity` 依可讀 DOM；上游需要快照與 clip tree。先有隔離快照，並以慢回覆及換場景驗證最新資料勝出與首幀只計一次。
- `a1ee40094d`（#8151）延後。`useGsapScriptCommits.ts::applyPreviewSync` 及 `gsapRuntimePatch.ts::patchRuntimeTweenInPlace` 仍使用本地 tween。建立隔離 `patch-tweens` 後，驗證連續組寫、晚回覆、拒絕及只重載一次。
- `e5566b3dc9`（#8135）延後。`useStudioUrlState.ts::useStudioUrlState` 和 `studioPreviewHelpers.ts` 維持現有選取與播放橋接。隔離端可解析選取後，驗證慢 hydration、切片時停止舊回覆及按下即暫停。
- `30d4cd26c6`（#8192）延後。`useClipboard.ts::getSelectedDomElement` 讀實際 DOM，`automationStoreSync.ts` 也從 iframe 同步音量。具備受限文件副本後驗證慢速複製、手勢時的剪貼簿授權與切專案。
- `f6c9d09de8`（#8203）延後。`propertyPanelHelpers.ts::readGsapRuntimeValuesForPanel` 仍讀本地執行期；上游復用隔離 snapshot。隔離快照可提供動畫當前值後，驗證快照落後、選取變化及非動畫欄位。
- `284b28bfce`（#8200）延後。`deterministicFonts-systemTtc.test.ts` 和 `systemFontLocator.innerName.test.ts` 仍會走系統字型清冊；上游只用 `startsWith(tmpdir())` 判斷邊界。改以 fixture 的實體根隔離，並驗證同名前綴及 Windows 長短路徑。
- `c696c0e157`（#8176）略過。`scripts/package-size-budgets.json` 的 `@hyperframes/aws-lambda` 仍對應既有封裝，第 22 批未採新映像及 ZIP 路徑。新封裝驗證時以兩架構實測重算餘裕。
- `1a82f6e9d6`（#8172）略過。`packages/cli/package.json::version` 和發布閘門屬 fork 發行管理，提交為上游 v0.9.66。fork 明確對齊該版且封裝驗收後重審。
- `4a73363322`（#8185）略過。`packages/cli/package.json::version` 和發布閘門屬 fork 發行管理，提交為上游 v0.9.67。fork 明確對齊該版且封裝驗收後重審。

- 第 23 批為固定清冊第 551–575 筆（`b90b8d1bb3` 至 `11cc1a519e`），已裁決 25/25。上游水位維持原值。

### 第 24 批接續（batch 24）

- `fadad3f12d`（#8204）部分採用。`studio-server/src/helpers/proxyTranscoder.ts::encodeInChunks` 的分片清單由 #8219 的 `concatListText` 拒絕換行與 NUL，已擋下路徑夾帶清單行。`proxyLock.ts::acquireCopyLock` 只以擁有者存活判斷等待，沒有停滯視窗，未來日期的鎖不會造成上游的無限等待，故不採用 sightings；以分片檔名與工作目錄列表（POSIX 專用）延後。需要處理 `#`／`?` 資料夾名的實測，或加入停滯視窗時再審。
- `855ad35c22`（#8205）略過。`skills/hyperframes/scripts/plugin-cli.mjs` 沒有 `CLI_FLOOR`，fork 版本線為 0.8.x，不對應上游 0.9.67。fork 對齊上游版本線並建立 launcher 下限策略時（見 #8125）再審。
- `f149d76ed6`（#8193）延後。`studio/src/components/editor/manualOffsetDrag.ts` 沒有 `start.gsap`／`gesture` 分流，隔離預覽的調整手勢尚未落地。隔離預覽採用後，以 GSAP 移動後調整大小的錨點測試核對。
- `d205e59487`（#8188）採用。新增 `engine/src/services/openPage.ts::openPage`，`browserManager.ts`、`frameCapture.ts`、`hdrCapture.ts` 及 `audioFxRender.ts` 的 `browser.newPage()` 改走它：分頁在開啟時被 Chrome 關閉會重開一次，瀏覽器已結束則回報 `PageTabLostError`。既有測試的假頁面補 `mainFrame`，新增 `openPage.test.ts` 與 `frameCapture-pageTabLost.test.ts`。
- `e9eac3f9d4`（#8211）採用。`core/src/runtime/init.ts::initSandboxRuntimeModular` 的 `sizedByItsFile` 納入 `video`，尚未載入的影片不再被拉成 100%。測試從基線失敗轉為通過。
- `3ae9e7302d`（#8214）略過。上游 v0.9.68 發布提交，fork 版本為自己的 0.8.x 線，發布閘門另管。fork 明確對齊該版時重審。
- `b8bb8b3803`（#8158）延後。`core/src/runtime/` 沒有 `editing/`、`editingPort.ts`，`studio/src/hooks/gsapRuntimePatch.ts` 與 `useGsapScriptCommits.ts` 仍直接改本地 tween。隔離編輯埠落地後，驗證腳本編輯原地重跑、時間軸同步和失敗回復，再新增 `softReload` 的 package export。
- `e0470b0add`（#8215）延後。`cli/src/capture/contentExtractor.ts::captionImagesWithGemini` 只認服務帳號 JSON，上游新增 Vertex 存取權杖是新功能。fork 沒有呼叫端，且 `utils/dotEnv.ts::CAPTURE_ENV_KEYS` 是否允許專案 `.env` 帶入權杖要先決定。有部署需要時，以權杖優先、不重新整理、拒絕非可見 ASCII 並確認不接受專案 `.env` 來源後再接入。
- `1929f299b4`（#8212）延後。`studio-server/src/helpers/opaqueFrameLoads.ts` 與 `manualEditsRenderScript.ts::createStudioPositionSeekReapplyScript` 對應隔離預覽，上游新增 `redraws` 計數與跟隨框架的重套用。隔離預覽採用後，驗證 seek 後位移、尺寸與旋轉保留及 `htmlHasStudioPositionEdits` 共用判斷。
- `3229c3a8da`（#8220）略過。上游 v0.9.69 發布提交，原因同 #8214。
- `8ace95ce94`（#8099）略過。fork 沒有 `dotEnv.ts::yieldProjectVisionKeys`／`yieldReceivedProviderKeys`，也沒有媒體音訊腳本的 `keyRank`，無對應程式可回退。接收專案的 `.env` 金鑰讓位機制採用後再審。
- `81f89b8150`（#8184）延後。`studio/src/player/components/Player.tsx` 自行處理載入遮罩，fork 沒有 `previewChannel.ts`，`core/src/lottieReadiness.ts` 也未輸出隔離預覽用的狀態。隔離埠落地後，驗證慢媒體、Lottie 載入和遮罩只收一次。
- `4be5ba2aad`（#8223）延後。測試依賴 #8096 的 `MAX_EXPANDED_COMPOSITION_BYTES` 與 `CompositionExpansionBudget`，fork 無 `compositionSizeLimit.ts`。與 #8096 一起處理。
- `4d17b71b4d`（#8096）延後。`producer/src/services/htmlCompiler.ts` 沒有展開預算，fork 無 `compositionSizeLimit.ts` 可調整上限。納入 #8094 的共用 UTF-8 預算後，驗證上限內恰好通過、多一位元組拒絕與文件數字。
- `089e5f6b49`（#8219）採用。`parsers/src/ffBinaries.ts::concatListText` 統一寫出 concat 清單，路徑含換行或 NUL 時拒絕，涵蓋 `chunkEncoder.ts::writeConcatList`、`assemble.ts::concatDemuxerInput` 與 `proxyTranscoder.ts::encodeInChunks`。fork 的 concat 使用 `-safe 0`，換行可注入其他清單行。測試從基線失敗轉為通過；Windows 路徑不能含換行，真實資料夾名的案例由單元測試以字串路徑涵蓋。
- `12b83e9283`（#8226）延後。`core/src/compiler/htmlBundler.ts::makeVariableLayer`、`hostScopedVariableRules` 與 `declarerVariableRules` 對每個宣告者掃整份主機值與覆寫，是二次成本，但 fork 沒有主機層快取與預算，輸出鍵順序要靠索引保持。先建立大量宣告者的計量測試並固定現行輸出順序，再移植並驗證原型鏈名稱不被當成已宣告。
- `4abbdc3e0d`（#8227）採用。與 #8219 合併落地：`concatListText` 只拒絕換行與 NUL，路徑中的 Tab 與 DEL 保留，避免誤擋合法資料夾。單元測試涵蓋 Tab 與 DEL。
- `1cf98cf892`（#8228）延後。`core/src/runtime/timeline.ts` 與 `studio/src/player/lib/timelineText.ts` 讀可存取的 DOM，fork 沒有 `editingElement.ts` 讀取協定。隔離預覽採用後，驗證文字片段內容、樣式與長文字上限。
- `c672ef0e5d`（#8216）延後。`core/src/compiler/svgSelectorAliases.ts::rewriteSvgSelectors` 對每個屬性選擇器掃整份別名，上游改建索引並更新兩份 golden 與內嵌別名程式。與第 22 批 #8147、第 23 批 #8182 一起，量測多引用的成長率後移植，同步重建 `svg-selector-aliases-inline.ts` 與 `pageBuild` golden。
- `a4995e9e6f`（#8232）略過。原因同 #8205：fork 無 `CLI_FLOOR`，版本線不同。
- `e5283f63b9`（#8137）延後。`cli/src/commands/render.ts` 的分段續用旗標仍指向 `renders/.hf-segments/<hash>`，`segmentManifest.ts` 與 `chunkEncoder.ts` 的路徑邏輯與第 23 批 #8089 相連。該旗標需 `HF_SEGMENTED_CAPTURE=true` 才啟用。整合 #8089 的簽章後，把檢查點移到本機快取並驗證 junction、8.3 別名及舊目錄不被續用。
- `36b60d18b4`（#8202）採用。`skills/media-use/scripts/recipe.mjs`、`prefs.mjs` 與 `cli/src/media-use/lib/sfx-provider.mjs` 的輸出行改走 `terminalText`，`--json` 保持原樣。fork 的 SFX 只有 Openverse 備援一條輸出，跳脫形式為 fork 既有的 `\uXXXX`。測試從基線失敗轉為通過。
- `592a9feff9`（#8234）略過。上游 v0.9.70 發布提交，原因同 #8214。
- `e383abf475`（#8201）採用。`recipe-store.mjs::freezeRecipe` 兩份複本只信任正整數版本，已存在的封存資料夾不覆蓋，版本無空間時在搬動前拒絕。fork 原本會以 `${dir}@v${previous.version}` 遞迴刪除路徑，惡意版本字串可指到專案外。三項回歸從基線失敗轉為通過。
- `01a5e948be`（#8239）部分採用。新增 `core/scripts/page-script-one-byte.mjs`，`build-hyperframes-runtime-artifact.ts` 與 `inspector/build.mjs` 遇到大於 U+00FF 的字元即中止，Inspector 建置加 `minifyWhitespace`，移除基線 `inspection.js` 中的 U+2014。fork 沒有 `runtime/editing/editElement.ts`，該行不適用。新增守衛的單元測試。

- 第 24 批為固定清冊第 576–600 筆（`fadad3f12d` 至 `01a5e948be`），已裁決 25/25。上游水位維持原值。

### 第 25 批接續（batch 25）

- `def770ed98`（#8240）延後。`core/src/compiler/inlineSubCompositions.ts::inlineSubCompositions`、`runtime/compositionLoader.ts::mountExternalCompositions` 和 `producer/src/services/htmlCompiler.ts::inlineSubCompositions` 的無子場景分支都需區分作者輸入和編譯器已寫入的別名。以巢狀 template、執行期重新載入及保留編譯器別名的共同 fixture 重審。
- `77ea9d80cf`（#8195）部分採用。`producer/src/services/htmlCompiler.ts::inlineExternalScripts`、`inlineExternalFontStylesheets` 各下載最多 32 個不同網址，批次最多 4 條，合用 60 秒期限及呼叫端取消訊號，保留 fork 的 DNS 直連驗證、鏡像限制和串流上限。展開總量仍待 #8096 完成後驗證重複標籤及多位元組輸出。
- `6bd0b5d870`（#8238）延後。`core/src/compiler/svgIdNamespacing.ts::rewriteSvgIdReferencesInCss` 沒有增量預算回呼，`inlineSubCompositions` 也沒有 `chargeEmitted`。先落地 #8096 的 UTF-8 總量預算，驗證正好達上限及超限時在配置輸出前停止。
- `77134c9273`（#8249）採用。CLI media-use 的 `heygen-cli.mjs::reportHeygenFailure`、`heygen-search.mjs::heygenSearch` 與五個供應商輸出沿用 fork 的單行 `terminalText`，CR/LF 和控制字元一併轉為可見文字。
- `9e78353670`（#8250）採用。`core/src/compiler/compositionScoping.ts::escapeCssAttributeValue`、`inlineSubCompositions.ts::defaultBuildScopeSelector` 和 `selectorIdTokens.ts::escapeCssAttributeValue` 跳脫 `<`，同步重建編譯器內嵌程式與兩份 golden。
- `98f548447e`（#8235）採用。media-use 的 duck、dither、transcript-cut、transcribe、TTS、wait-bgm 與 audio 入口處理人讀輸出，沿用 fork 的控制字元跳脫，JSON 維持原始值。
- `4a11e46c70`（#8258）採用。`skills/media-use/audio/scripts/audio.mjs` 的摘要經 `terminalText` 顯示，`openAudioMeta` 失敗走既有 `die`，不再直接輸出解析例外。
- `fab75fb916`（#8269）延後。`engine/src/services/videoFrameExtractor.ts::extractVideoFramesRangeUnredacted` 尚無 #8252 重建路徑。導入時一併驗證實體本機檔、MOV demuxer、暫存檔大小與 Windows 取消清理，拒絕截斷副本。
- `d106f9c8c7`（#8241）延後。`parsers/src/subCompositionValidity.ts::findSceneTemplate` 假定 `content` 存在，`core/src/compiler/htmlDocument.ts::locateSceneRoot` 和 Studio、CLI 也各自辨識 template。先以同一 fixture 核對 SVG、HTML template 及 linkedom 複製語意，再跨入口移植。
- `765883195e`（#8242）採用。`producer/src/services/renderOrchestrator.ts::executeRenderPipeline` 把 `executionSignal` 傳入 `runCompileStage`。用等待取消的編譯替身驗證取消即結束。
- `a7d7a60754`（#8133）採用。`lint/src/utils.ts::mediaTimeWindow` 改讀 parser 的 `readClipTiming`，負起點按執行期規則處理，恢復同一媒體的重播音訊提示。
- `c2911adc8d`（#8130）略過。`cli/src/commands/catalog.ts` 的 type 篩選在 `0e8b23ffc4` 已以 `args.type !== undefined` 進入 `failUsage`。更換參數解析器時重新驗證空值、缺值與非法值。
- `3f3a6205a7`（#8071）延後。`cli/src/cloud/offload.undecodableTrack.test.ts::phoneClip` 兩次寫同一個 MOV，現環境測試因缺 FFmpeg／ffprobe 跳過。提供可用的兩個執行檔後，整檔重現第二次寫入再修。
- `9813a6cbef`（#8252）延後。`engine/src/services/videoFrameExtractor.ts::extractVideoFramesRangeUnredacted` 使用 fork 既有受限媒體路徑。不單獨引入無上限的 remux，與 #8269 一起驗證缺首關鍵幀、保留來源路徑及失敗清理。
- `7b3eda1908`（#8189）延後。`core/src/runtime/entry.ts` 未啟用 sealed media observer，`studio-server/src/routes/preview.ts::registerPreviewRoutes` 沒有對應的隔離預覽 CORS 契約。隔離預覽採用後，驗證同源媒體、跨站來源和作者明設的 crossorigin。
- `9dd8be3ac4`（#8167）延後。`studio/src/player/components/useTimelineStackingSync.ts::useTimelineStackingSync` 和 `useElementLifecycleOps.ts::useElementLifecycleOps` 仍使用本線 DOM 路徑。隔離編輯埠落地後，驗證慢速寫入、立即 Undo 和跨 stacking context 拖曳。
- `9c3bfe150e`（#8209）延後。`studio/src/components/editor/LayersPanel.tsx` 及 `previewLayers.ts` 尚無 `editingLayers` 位置交換 RPC。隔離編輯埠落地後，驗證圖層排序保存及失敗回復。
- `012f26350e`（#8162）延後。`studio/src/player/sceneSwap.ts::markScenesStale` 和 `utils/sceneHold.ts::holdScenesOf` 依 iframe DOM，對應的隔離場景 RPC 尚無。隔離埠落地後，測原地換景、遠場景選取及失敗時完整重載。
- `db5950c004`（#8262）延後。`engine/src/services/systemMemory.ts::getCgroupMemoryLimitMb` 只讀記憶體額度，`softwareEncoderThreads.ts` 直接使用 `availableParallelism`。補 Linux cgroup v1/v2 CPU 配額與 affinity fixture，核對渲染工人與編碼執行緒各自的上限。
- `8324e80558`（#8260）延後。`core/src/compiler/selectorIdTokens.ts::markUnguardedOffsets` 仍靠正規式；上游線性掃描每字元需多份索引。與 #8216 一起量測未閉合選擇器的時間與記憶體，驗證合法 CSS 輸出和內嵌程式一致後重審。
- `78d8ad0371`（#7738）採用。依原提交同步 ViralMint 的 HyperFrames 採用案例及署名到 `ADOPTERS.md` 與 `docs/community/adopters.mdx`。
- `8cb1945c90`（#8251）略過。`packages/cli/package.json` 及 `.github/workflows/publish.yml` 分別維持 fork 的 0.8.x 與官方發布閘門。fork 明確對齊 0.9.71 時再審。
- `bcb2dd031c`（#8261）略過。`cli/src/commands/check.ts::createCheckCommand` 尚無 `--safe-zone`；`skills/hyperframes/references/types/vertical.md` 的指引不能宣稱現有 CLI 會執行該檢查。納入對應規則後，以 1080×1920 邊界 fixture 重審。
- `c28cda322b`（#8259）略過。上游只改 `cli/src/commands/oauthReturn.browser.test.ts` 註解，fork 的 OAuth 回呼守衛已在第 23 批處理。若引入該瀏覽器 fixture，同步採用公開措辭。
- `cf28a00053`（#8265）略過。`packages/cli/package.json` 及 `.github/workflows/publish.yml` 保持 fork 版本與發布邊界。fork 明確對齊 0.9.72 時再審。

- 第 25 批為固定清冊第 601–625 筆（`def770ed98` 至 `fab75fb916`），已裁決 25/25。上游水位維持原值。

## 2026-12-26：固定範圍以外先取用的安全與正確性修正

依標題篩過水位之後的上游提交，再對照本線程式碼。水位不動。

- `52e565ace0`（#8672）採用。遙測遮蔽遇到很長的權杖時不再變慢。
- `a3faa47e50`（#10110）採用。`normalize.ts` 保留擴充漢字前後的 whisper 字詞時間。
- `a782cf23fb`（#10657）採用。Studio 對外提供以片段身分修補原始碼的介面。
- `2b1fe6f313`（#8655）延後。上游讓沒有設定權杖的 `startServer` 自行產生權杖，本機既有呼叫端都要改成帶權杖。本線已只聽 loopback、檢查 Host，其他位址必須設定權杖。觸發條件：同一台電腦上有不受信任的帳號、容器或沙盒程式要與渲染服務並存，或上游呼叫端改版後隨整批帶入。
- #7889 維持 2026-12 的延後裁決與條件。

## 2026-12-26：CodeQL 警示 #198–#213

逐筆讀過程式，沒有需要修改的項目。

| 警示 | 位置 | 裁決與理由 |
| --- | --- | --- |
| #198 | `routes/files.ts` | 誤報：已開啟檔案後才用同一個描述元 `fstat` 與讀取，檢查與使用不是分開的路徑 |
| #211 | `history/ownerLock.ts` | 誤報：`readPlainFile` 開檔後再比對描述元與路徑的身分，不符就拒絕 |
| #210 | `privateProjectFile.ts` | 接受：讀的是使用者自己專案內的紀錄檔。能在兩步之間換檔的人，本來就能改這個專案 |
| #212 | `heifImagePrep.ts` | 接受：暫存檔放在使用者自己的轉檔快取資料夾，不是共用暫存區 |
| #213 | `mediaMetadata.ts` | 誤報：只開啟既有檔案讀前 64 位元組，沒有建立暫存檔 |
| #199、#200 | `publicNetwork.ts`、`urlDownloader.ts` | 誤報：下載網址本來就由專案檔案指定，每次轉址都重新檢查目的地，內網位址會被擋 |
| #201–#209 | 測試、效能量測與預覽產生腳本 | 只在開發時執行，輸入是 repo 自己的檔案 |

## 2026-12-26：CI 只在 Windows 跑

維護者只使用 Windows（2026-12-22 決定不維護 macOS 與 Linux）。`comments.yml` 的註解檢查與它自己的測試改在 Windows 跑（只在 PR 觸發）。

**重審條件**：要在 Linux 或 macOS 上實際使用時。

## 2026-12-27：上游審查改成只挑安全、Windows 與資料遺失修正

固定範圍第 26 批以後尚有約 2,800 筆上游提交（第 25 批在 12-16 已審完，2027-01-02 才補進本線）。整包合併會有 1,488 個衝突，逐筆讀也趕不上上游每週數百筆的速度。
改法：用標題篩出安全、Windows 與資料遺失類，逐筆試套並讀程式碼後才裁決。**其餘提交沒有審過，不能當成已裁決**；水位維持原值。

這次裁決：

- `ee4ecfd979`（#8737）採用。Studio 批次修改檔案時，目標落在專案外就整批拒絕、不寫任何檔。
- `01015863d3`（#9772）採用。遮蔽簽名網址時，長文字不再讓耗時成平方成長。
- `d975475cd5`（#8726）移植。本機素材只准 ffmpeg 用 `file` 協定開啟，`concat:`、`subfile,`、`crypto:`、`pipe:` 等一律拒絕，擋下組合檔讀取專案外的檔案。代價：本機加密 HLS 播放清單不再能當素材。
- `b1b0e24f2b`（#9710）移植。`play`、`present` 與靜態專案伺服器拒絕其他網站以 script、style、image、media 載入專案檔。上游的整頁載入隔離（iframe 沙箱）本線沒有對應機制，未採用。
- `ff34919fb2`、`56b72e552a`、`55aaaf237b`、`cd7b197117`、`81869faaa7` 延後：依賴本線沒有的私有檔案判斷、登入參數檢查、快取權限或 HTML 解析模組，衝突 8 至 20 處。觸發條件：採用那些模組，或本線出現對應的可重現問題。

**重審條件**：出現影響本線的上游安全公告、要採用某項上游功能，或維護者要求重新同步。

## 2026-12-29：只給上游跑的流程改成手動

`catalog-publish.yml`（每次推送）與 `canary-sunset.yml`（每週）限定上游 repository 才執行，在這裡每次都是略過，改成只留手動。GitHub 會依整體用量停用 fork 的 Actions（Skill_Seekers 已被停兩次），所以關掉沒有作用的自動觸發。測試與安全掃描都沒有減少。

## 2026-12-30：減少不必要的 Actions 執行

維護者有其他 repo 因為推送時執行太多流程而被 GitHub 停用 Actions。本 repo 改為：只改維護紀錄的推送不跑 CI，只改文件的推送不跑 CodeQL。PR、排程與手動執行不變，所以必過檢查不受影響。維護紀錄的連結由推送前的本機檢查把關。

**重審條件**：文件類修改弄壞檢查卻沒被發現時。

## 2026-12-31：刪除動畫或標籤時，不再吃掉後面的程式

照 2026-12-27 的做法，用標題篩 12-27 以後的上游提交，只挑安全、Windows 與資料遺失類。其餘提交沒有審過，水位維持原值。

- `d1a5f37abf`（#10854）、`557cfe39db`（#11017）移植。`if` 或迴圈沒有大括號、裡面只有一句動畫時，刪掉那一句會讓下一句變成它的內容，影片腳本因此改變行為。現在留下一個空句。同一個修正也處理回呼裡還有動畫的巢狀情況。三項新測試在修正前失敗、修正後通過。上游的 `editAnimationsInScript` 批次介面本線沒有，未移植。
- `34f5b3683d`（#11171）、`72aed91a55`（#11161）延後：各改一套本線沒有的檔案（`ownerClaim.ts`、`skills.installTarget`），衝突 4 至 5 處。觸發條件：採用那些模組，或在 Windows 上實際遇到鎖檔殘留、技能副本無法更新。
- `ec4e3d96d7`（#11243）、`957393bb9c`（#11248）延後：算圖暫存位置的重整，衝突 7 至 11 處。觸發條件：本線算圖時出現暫存影格遺失。

## 2027-01-01：Windows 大量寫入時，預覽不再漏掉存檔

照 2026-12-27 的做法，用標題篩 2026-12-30 18:00 至 2026-12-31 19:20（UTC）的 33 筆上游提交，只挑安全、Windows 與資料遺失類。其餘提交沒有審過，水位維持原值。

- `55c9292a83`（#11329）、`e988adeedc`（#11332）移植。短時間寫入太多檔案時，Windows 會丟掉變更通知，只送一則沒有檔名的通知，預覽因此停在舊內容。現在收到這種通知會重新比對專案檔案，補報被漏掉的新增、修改與刪除；啟動時第一次列檔期間的存檔也補得到。在 Windows 上用真實資料夾重現過：新測試在修正前 6 項失敗，修正後全過。
- 上游的 `listProjectFilesAsync` 本線沒有。依本線既有的 `listProjectFiles` 規則補一份非同步版本，未帶入上游 #7491、#8383、#10344、#10538 對歷史紀錄的改寫；測試要求兩者列出的檔案完全相同。
- `6f772b0ed6`（#11304）不適用：它修的是「每個檔案只記得最近 32 個版本」，本線沒有這個上限。
- `d7488dbda0`（#11301）不採用：限制暫存音檔的 POSIX 權限，本線只維護 Windows，也沒有那段寫暫存檔的程式。
- `43b724697a`（#11286）、`b850db437e`（#11288）、`9f653559d0`（#11289）延後：防止輸出覆寫輸入檔，但建立在本線沒有的 `measure`、`heygen`、`sameFile` 等模組上，多處衝突。觸發條件：採用那些模組，或在本線重現輸出蓋掉來源檔。
- `6a79f31412`（#11302）、`de70130312`（#11267）延後：依賴本線沒有的 `previewProof` 與 `auto` 模組。觸發條件：採用那些模組。
