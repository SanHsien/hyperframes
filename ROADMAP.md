# 路線圖

> 本 repo 後續工作的單一真相源。做完一項，就在同一個 commit 刪掉那一列；新工作只加在這裡。
> 上游審查於 2026-11-10 接續到 commit `f9255e39a56de17fd86362c4558a918ad2a874ef`（PR #7495、issue #7486）；逐筆裁決見 [接續缺口清冊](docs/UPSTREAM_REVIEW_2026-11-04_CONTINUED.md)。現況段的數字是 2026-12-09 依 `main` `e41960f5d` 查的快照，開工前先重查。

## 現況

HyperFrames 將 HTML、CSS 與動畫渲染為影片，本線是 Windows 原生維護的 fork：保留 Windows 渲染驗收與已登記的安全強化（[README](README.md)、[FORK](FORK.md)）。上游審查的逐筆裁決與紅綠證據都在 [維護決策](docs/DECISIONS.md)、[接續缺口清冊](docs/UPSTREAM_REVIEW_2026-11-04_CONTINUED.md) 與各日期清冊，本檔不重抄。

- **審查水位（`tools/upstream_baseline.json`，2026-11-10）**：commit `f9255e39a56de17fd86362c4558a918ad2a874ef`、PR #7495、issue #7486、monitored 183 筆。之後全部採用的修正都在固定範圍的接續審查裡，**水位要等該範圍完整核對才推進**，所以 `check_upstream_updates` 現在仍會報落後，這是預期。
- **審查方式（2026-12-27 起）**：只挑安全、Windows 與資料遺失類修正，不再逐筆審固定範圍；第 25 批以後沒有審過。理由與重審條件見 [維護決策](docs/DECISIONS.md)。
- **固定範圍接續審查（2026-11-25 起）**：範圍是 `f9255e39a..024d0637d`（上游固定提交，共 1179 筆，每批最多 25 筆、48 批；`git rev-list --reverse f9255e39a56de17fd86362c4558a918ad2a874ef..024d0637da09afc4823f64ddecb7a4f66bc47194` 可重建）。第 1 至 24 批已裁決（第 16 至 24 批見維護決策）。第 11 批 `ce18c3a102..52d43f33a3` 的 25 筆裁決見 [維護決策](docs/DECISIONS.md#第-11-批)，移植修正見 [REVIEW](REVIEW.md)。第 20 批 25 筆見 [第 20 批維護決策](docs/DECISIONS.md#第-20-批接續batch-20)。 第 21 批 25 筆見 [第 21 批維護決策](docs/DECISIONS.md#第-21-批接續batch-21)，第 22 批 25 筆見 [第 22 批維護決策](docs/DECISIONS.md#第-22-批接續batch-22)，第 23 批 25 筆見 [第 23 批維護決策](docs/DECISIONS.md#第-23-批接續batch-23)。第 24 批 25 筆見 [第 24 批維護決策](docs/DECISIONS.md#第-24-批接續batch-24)。
- **第 13 批**（`97d8f26e71` 至 `dab8dc8070`）已完成 25 筆裁決，逐筆結果見 [維護決策](docs/DECISIONS.md)。
- 第 14 批已裁決 25/25，採用 #7919、#7907。逐筆結論見 [維護決策](docs/DECISIONS.md#第-14-批接續)。
- 第 18 批已裁決 25/25，採用 #8028 與 #7755 的快取探測逾時修正。逐筆結論見 [維護決策](docs/DECISIONS.md#第-18-批接續batch-18)。
- 第 19 批（`3599623f92` 至 `b22ca1a58e`）已裁決 25/25，逐筆結論見 [維護決策](docs/DECISIONS.md)。
- **之前一輪（2026-10-30 至 2026-11-10）** 已把 `f9255e39a` 以前的上游逐筆審完並移植最小修正，各輪範圍見 [2026-10-29](docs/UPSTREAM_REVIEW_2026-10-29.md)、[2026-11-02](docs/UPSTREAM_REVIEW_2026-11-02.md)、[2026-11-04 接續](docs/UPSTREAM_REVIEW_2026-11-04_CONTINUED.md) 清冊。
- **CI**：自動檢查只有 Windows（`CI`、`Windows render verification`）加上型別、文件與 CodeQL；Linux 畫面比對與 Safari 效能只能手動執行，理由見 [維護決策](docs/DECISIONS.md)「2026-12-25：自動檢查只留 Windows」。
- 2026-12-30 Windows 擷取與軟體編碼已用固定雙場景量測，詳見 [覆核紀錄](REVIEW.md)。引擎與 CLI 測試分開執行，各自保留 16 分鐘上限，驗收仍要求所有 Windows 分組通過。
- **已知環境失敗**：產品完整套件在本機仍有乾淨 HEAD 可重現的失敗（ffmpeg 覆寫詢問、Chrome 啟動逾時、Windows symlink `EPERM`、含 `?` 的檔名 fixture 等），逐名差集比對見接續清冊；不宣稱完整產品驗收通過。
- Code scanning 的 #194、#195 兩筆誤報裁決見 [維護決策](docs/DECISIONS.md)（2026-10-31）。

2026-12-28 補查第 10 批的 15 個 fork 提交，查得 3 個有執行紀錄、12 個沒有獨立紀錄。詳見 [Windows CI 追查](REVIEW.md#2026-12-28-第-10-批-windows-ci-追查)。現有自動檢查與延後條件維持不變。

2027-01-02，根目錄的 Bun 工作區將 `js-yaml` 從 4.3.2 修補至 4.3.3，處理 [GHSA-2xrw-5p2q-h55j](https://github.com/advisories/GHSA-2xrw-5p2q-h55j)。僅更新 `bun.lock` 中這一項套件，保留原本的相容範圍。

2027-01-02，更新 `ws` 到 8.23.4、`tar` 到 8.2.3。兩份 Bun 鎖檔稽核都已通過。Studio 縮圖測試改為模擬瀏覽器版本查詢，保留原有逾時與重試斷言。

## 近期：可以直接動手

目前沒有。2026-12-27 清掉的六列與理由見 [維護決策](docs/DECISIONS.md)。

## 中期：等條件成立再做

| 項目                                                                                                                                                                   | 觸發條件                                                                                                  | 驗收方式                                                                                                                                                                                                                                                                                                           | 建議執行者  | 證據                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------- |
| 成組採用 blur differential harness 與 CI fail-closed（#6967／#7302）                                                                                                   | 採用缺少的 differential／callback／crop fixtures，或擴大 blur CI 驗收時                                   | 同採 Chrome／drawElementImage／ffmpeg 缺失負例、inside blur 非空、held-card slide-out 與 serial producer lane；Windows／CI、逐幀結果及 producer 雙樹全套比對通過                                                                                                                                                   | Codex       | docs/UPSTREAM_REVIEW_2026-11-04_CONTINUED.md 水位 9e2510bda                                   |
| 分批採用 2026-10-30 已審上游內容                                                                                                                                       | 需要本輪延後功能／修正，或安排下一批產品同步                                                              | 以兩份清冊（2026-10-29 的 107 個 commit、2026-11-02 的 195 個 commit，後者標明各筆補丁對現行工作樹是否衝突）的採用／略過裁決為起點，產品基底落後上游 616 檔；先處理 CLI 工廠相依、安全與遙測邊界、Windows 分歧及已撤回 #6736，保留發布 guard；產品 build、受影響測試、渲染與維護 gate 通過，不以審查水位代替已同步 | Codex       | docs/UPSTREAM_REVIEW_2026-11-02.md；tools/upstream_baseline.json                              |
| 消除 tsup 帶入的 esbuild 延後風險                                                                                                                                      | tsup 相容線有修正版、維護者決定升主版本，或本線開始使用 esbuild serve                                     | 用 bun 重解受影響鏈，核對 bun.lock 中實際版本與 serve 呼叫；build、受影響套件測試通過，不只看 GitHub 依賴圖                                                                                                                                                                                                        | Codex       | docs/DECISIONS.md「Dependabot 安全更新」esbuild 延後；GHSA-g7r4-m6w7-qqqr                     |
| 處理 freeze 鎖殘留與 junction 使用需求                                                                                                                                 | 實際遇到被終止後 EEXIST，或維護者要求專案位於 junction                                                    | 先重現，再定義 stale lock 所有權與安全解除條件；不可刪除仍運作程序的鎖，junction 不能造成專案外寫入，相關安全回歸通過                                                                                                                                                                                              | Claude Opus | 深掃報告（2026-10-2x）「觀察」；packages/cli/src/media-use/lib/freeze-publisher.mjs           |
| 讓本線獨有的四個獨立腳本也走長路徑暫存資料夾（`freeze-publisher.mjs`、`image-normalize.mjs`、`core/src/figma/freeze.ts` 的子行程腳本、`inline-project-publisher.mjs`） | 實際在超過 260 字元的專案路徑遇到 `mkdtemp` 失敗，或這些腳本改為可 import `@hyperframes/core/atomic-file` | 先在 Windows 用 280 字元以上的專案路徑重現四處之一失敗，再改用 `createStagingDir`（或腳本內複製同一段長路徑前綴邏輯）並從 `noBareMkdtemp.test.ts` 的 ALLOWED 移除該檔；該測試與受影響腳本的既有測試通過                                                                                                            | Codex       | docs/DECISIONS.md 2026-11-10「連續水位 `9e346f9bb`」；packages/core/src/noBareMkdtemp.test.ts |
| 重建 Frost 產物與調整 PR／edit-accuracy 配套                                                                                                                           | 需要改該區塊打包檔，或維護流程改走相關 PR／CI job                                                         | Frost 依鎖檔重建且產物檢查通過；PR 基準不再釘舊 PR；只在啟用對應 job 時採其測試，不改測試消除差異                                                                                                                                                                                                                  | Codex       | docs/DECISIONS.md:340、353；scripts/comment-check-base.mjs                                    |
| 驗證分段 MOV 與媒體下載失敗行為                                                                                                                                        | 使用 HF_SEGMENTED_CAPTURE 輸出 MOV，或上游合併 #6481／#6606 對應修正                                      | 單一固定素材重現，MOV 可讀且時長／畫格符合設定；下載失敗有明確錯誤，不靜默少元素；正常 render 與 preview 回歸通過                                                                                                                                                                                                  | Codex       | docs/DECISIONS.md「issue 軸」#6481、#6606                                                     |

## 刻意不做

| 不做什麼                                                                                           | 理由                                                                                                        | 什麼情況下重新考慮                                                          |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 因舊 Dependabot job 失敗重建 pnpm 鎖檔                                                             | 本 repo 使用 bun，依賴圖與 bun.lock 的差異已有裁決                                                          | 專案正式更換套件管理器並有完整遷移計畫                                      |
| 為告警歸零全域覆蓋 esbuild 或全面升格式工具                                                        | 會改不相關依賴與全 repo 格式，見 docs/DECISIONS.md「Dependabot 安全更新」                                   | 相容修補可用，或維護者批准獨立遷移                                          |
| 自動發布 npm、同步 ClawHub、改 branch protection                                                   | 發布守衛與治理權限見 FORK.md；不屬一般產品維護                                                              | 維護者另行授權自己的發布或保護規則                                          |
| 追 `style-7-prod` 片頭偏移、seam 速度與畫格確定性（#7021／#7111）、軟體 H.264 的 CPU 搶用（#7458） | 2026-12-29 已取得代表性 Windows 數據，但合成 hard-cut fixture 不是上游重現；原 issue 裁決與品質門檻維持不變 | 取得對應上游 fixture，或在 Windows 出現同樣的錯位、非確定像素差異或整機卡頓 |

## 維護方式

每週按 [上游流程](docs/UPSTREAM.md) 與水位審 commit／PR／issue；上游快照與 workflow 成功各有時間，採用以實際 diff、分歧保留與裁決為準。
每月檢視依賴，安全公告即查；先跑 `pwsh -NoProfile -File tools/dev_check.ps1`，產品變更按 [開發指引](docs/DEVELOPMENT.md) 跑 bun build 與受影響測試，渲染改動以 Windows render verification、regression／preview-regression 驗收，POSIX 安全測試不可用 Windows skip 代替。
