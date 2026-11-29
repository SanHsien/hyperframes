# Repository review（Windows-only）

- Review date: 2026-09-12
- Review baseline: `51a88b95660c5f67e66e9c5977226f6ae7b31255`
- Remediation: 同日 fork-local overlay（不回貢）
- Upstream reviewed through: `51a88b95660c5f67e66e9c5977226f6ae7b31255`
- Primary environment: Windows 11、PowerShell、Python 3.14.7、Bun 1.4.0、Node v26.7.0
- Status: 維護骨架與產品相依環境全面可用。已完成建立 Windows 原生門禁與驗收。

## 結論

這個 fork 適合作為 Windows 本機、給 AI Agent 維護的 HyperFrames 影片渲染框架線。產品行為跟隨 `heygen-com/hyperframes` `51a88b9`，再加上本線維護骨架：繁體中文維護入口、Windows 原生 1-click gate、純 Windows 原生維護 CI、每週上游水位追蹤（commit、PR、issue）以及每月依賴新鮮度檢查。

上游發布工作流已加入 `github.repository` 機械防線，遠端分支已完成精簡僅保留 `main`，確保所有對外 PR/push/release 絕不污染上游。

## 本輪實證

### 審查當下（`51a88b9`）

```text
git rev-parse HEAD
→ 51a88b95660c5f67e66e9c5977226f6ae7b31255

gh repo set-default --view
→ SanHsien/hyperframes
```

實查結果：

- 上游 repository 為 `heygen-com/hyperframes`，採 Apache License 2.0。
- 上游 PR 與 Issue 水位鎖定為 `#3896`。
- 上游工作流 `publish.yml` 與 `sync-skills-to-clawhub.yml` 已配置 repository 隔離防護。
- 維護工具無 `os.system`／`shell=True`／`eval(`／`exec(`。

## 已修 findings

| ID   | 嚴重度 | 做了什麼                                                                                                                                                      |
| ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | P2     | `.gitignore` 加入 `.env`、`.venv`、`upstream-review-report.md`、`dependency-freshness-report.md`、`.ruff_cache/`、`tools/.pytest_cache/`                      |
| R-02 | P2     | 建立獨立維護測試目錄 `tools/tests/` 與獨立 `tools/pytest.ini`，避免產品環境污染                                                                               |
| R-03 | P2     | 建立 `FORK.md`、`NOTICE.md`、`LICENSE`、`SECURITY.md`、`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`，寫明對外邊界與安全性                                            |
| R-04 | P3     | `README.md`（繁體中文）與 `README.en.md`（英文鏡像）雙向互指，並標明 upstream 與 Apache-2.0 條款                                                              |
| R-05 | P2     | 建立 `tools/dev_check.ps1` 與 `tools/bootstrap_dev.ps1`，規範 Windows 11 原生 PowerShell 驗收門禁                                                             |
| R-06 | P2     | 建立 `tools/test_product.ps1` 支援 Windows 原生 Monorepo 建置與測試                                                                                           |
| R-07 | P2     | 建立純 Windows 原生 CI（`ci.yml`、`upstream-check.yml`、`dependency-freshness.yml`、`dependabot.yml`）                                                        |
| R-08 | P2     | 建立上游追蹤水位防重複巡檢機制，鎖定 PR `#3896`、Issue `#3896`                                                                                                |
| R-09 | P2     | 上游工作流防護：在 `publish.yml` 與 `sync-skills-to-clawhub.yml` 注入 `if: github.repository == 'heygen-com/hyperframes'` 機械閘門，防止 fork CI 誤觸對外發布 |
| R-10 | P2     | 遠端分支精簡：修剪 fork 預設複製的數百個上游分支，保持 `origin` 僅有純淨 `main` 維護主線                                                                      |

## 2026-11-27 本機渲染回註

上游 #7388 的預設 GSAP 離線渲染問題已於 `35db9a1e6`（2026-11-27）修復。封鎖 jsDelivr 後，Windows 打包版仍輸出 320×180 的 MP4，共 30 個不同畫格。測試涵蓋指定鏡像及完整性不符時的原下載路徑。

## 2026-11-27 文件展示回註

上游 #7507 已於 `9705b96e3`（2026-11-27）移植。Chrome 本機測試以合成影片驗證，畫面外六支影片的初始請求從六支降為零。另驗證捲近載入、離開暫停、捲回續播、減少動態效果及手動播放。

## 2026-11-27 GSAP 載入順序回註

上游 #7514 已於 `e82c88961`（2026-11-27）移植。Lint 會回報在 GSAP 就緒前執行的呼叫，並保留事件回呼和子組件的既有規則。渲染保留原始錯誤，遇到相符訊息時提示檢查 GSAP 載入順序。Lint 套件 1,267 項通過、1 項跳過，Engine 相關 14 項通過。

## 2026-11-29 渲染首幀等候回註

上游 #7517 的首幀等候修正已移植至 `ac076ba24`（2026-11-29）。本機磁碟與 HDR 擷取按探測到的瀏覽器啟動時間調整首幀等候，倍增值最多 900 秒。有進度後的卡住判斷和沒有啟動資料的分散式擷取沿用既有規則。首幀回歸測試先重現 304 秒探測仍只等 300 秒，修正後通過。分散式擷取相關測試及 Windows 維護 49 項測試通過。慢啟動的實際瀏覽器渲染未執行。

## 2026-11-29 Studio 歷史復原回註

`8f34f5199`（2026-11-29）移植上游 #7415、#7480、#7497。首次複製採限量並行。存檔期間仍在變更的檔案會重新讀取，有編輯要寫入紀錄時會等首次完整副本，讓復原能回到編輯前的內容。Windows 測試涵蓋複製中止後重開、目錄替換、檔案暫時清空及復原。相關 5 個檔案共 169 項通過、6 項跳過，維護檢查 49 項通過。全歷史套件另有符號連結與 POSIX 權限案例未通過。

## 2026-11-29 Studio 預覽來源回註

`e245c257b`（2026-11-29）移植上游 #7492。縮圖優先使用伺服器監聽的來源。未提供該來源的呼叫端只接受本機 Host。從不同來源開啟的 Studio 預覽會附加限制同源存取的沙盒政策，並按 `Sec-Fetch-Site` 區分快取。4 項回歸案例先重現舊版缺少政策，修正後 Studio 37 項、CLI 51 項及 Windows 維護 49 項通過。以 Chrome 和兩個本機連接埠驗證，直接開啟預覽可讀取本機儲存，跨來源嵌入仍能執行預覽腳本，且無法讀取本機儲存。

## 2026-11-29 渲染請求與輸出路徑回註

`49207eedc`（2026-11-29）移植上游 #7508。Producer 在分配渲染名額前驗證工作，拒絕跨來源瀏覽器 POST；Engine 檔案服務預設綁本機。媒體 ID 映射成可攜的單層檔名，子組合輸出在解碼前後都須留在工作目錄。分散式計畫與片段讀取使用同一映射。Windows 上 Producer／Engine 446 項相關測試通過，另有 Windows 維護 49 項及 Producer 測試分類 7 項通過。

## 2026-11-29 CLI 私有檔案與升級寫入回註

`f39e3447c`（2026-11-29）採用 #7509 的檔案防護及專案升級修正。Play、Present 與發佈封存排除環境檔、Git 資料與工具私有紀錄。分散式上傳清單也排除環境檔與 Git 資料，含 Windows 目錄連接指向的私有資料。專案升級改以原子替換寫入 `package.json`，避免重用可預測的暫存檔。CLI 123 項通過、1 項跳過，Producer 清單與雜湊 3 項通過，Windows 維護 49 項通過。未實際上傳或部署。

`e654ad367`（2026-11-29）接續 #7509 的 Snapshot。遠端影片經 Engine 公開 HTTPS 下載器寫入每次擷取專用的暫存目錄，從該目錄交給 FFmpeg。下載失敗時只記主機名稱。CLI Snapshot 121 項及 Engine 下載器 85 項通過。驗收使用模擬下載。

`cd8571367`（2026-11-29）補上 Snapshot 拼圖測試缺少的下載器替身。GitHub Windows 測試抓到的 18 項失敗已在本機重現，補修後 CLI Snapshot 147 項通過。

`bd5e806dd`（2026-11-29）接續 #7509 的 Lambda。堆疊名稱須精確符合，已存影片映像倉庫須與堆疊對應。套件版使用獨立的 SAM 暫存目錄，成功或失敗都會清理。部署、銷毀、狀態與 SAM 相關 30 項通過，驗收使用模擬 AWS 呼叫。

## 2026-11-29 Windows 網路路徑回註

`57b7658f0`（2026-11-29）採用 #7510 的路徑檢查。在首次存取檔案系統之前就排除其他 UNC 共用與裝置根目錄，保留專案所在共用的相對路徑。也比對延伸格式 UNC 的伺服器與共用名稱。Core 路徑測試 28 項通過、1 項跳過，以模擬檔案系統確認檢查順序。

`489be1b51`（2026-11-29）採用 #7510 的縮圖來源檢查和子組合路徑處理。縮圖拒絕其他來源的瀏覽器請求，並用 `Vary` 區分請求來源。子組合使用已驗證的相對路徑、跳脫 HTML 屬性並更新快取版本。Studio 245 項通過、7 項跳過。

`866ff5ed3`（2026-11-29）接續 #7510 的快取與內部紀錄。跳過連結指向的備份、預覽文件與縮圖目錄，代理快取清理也跳過連結目錄。ID 標記與歷史 ID 改由原子替換寫入。快取、縮圖及 Windows junction／硬連結 43 項通過，另有歷史儲存及目錄切換 16 項通過。

`c2334bc69`（2026-11-29）接續 #7510 的預覽轉檔、GSAP 儲存、Inspector 與 WebMCP。預覽略過連結指向的預製素材目錄。GSAP 儲存會跳脫指令碼結束標籤，Inspector 預覽只接受 loopback Host，WebMCP fallback 限同來源並停用 iframe 傳輸。也採用 #6010 的 Inspector Windows 測試路徑修正。CLI 51 項、Inspector 6 項、WebMCP 8 項通過。WebMCP 以 Node 24 執行，Node 26 的測試環境未提供 `localStorage`。

`b44eba871`（2026-11-29）補修 Windows 遇到備份目錄被一般檔案阻擋時仍繼續編輯的問題，並在備份路徑由目錄連結代替時拒絕編輯。檔案路由、連結防護和歷史儲存 134 項通過。代理轉檔仍可使用明確連結的快取目錄，清理會跳過該目錄，Windows junction 回歸通過。

## 2026-11-29 CLI 執行檔搜尋回註

`b3f774452`（2026-11-29）接續 #7511。Windows CLI 與工具行程停用隱含的工作目錄執行檔搜尋，FFmpeg／FFprobe 的 `PATH` 掃描只讀絕對路徑。CLI 16 項及解析器 13 項通過，共 5 項跳過。

`ff9440a4e`（2026-11-29）移植 #7511 的 Python 防護。Windows 自動搜尋跳過工作目錄中的 Python，CLI 音訊探測移除隱含工作目錄與 `PYTHONPATH`。Media Use 的 `-c` 和 `-m` 模式也隔離搜尋。CLI 67 項及技能 15 項通過，共 7 項跳過。本機 Python 另驗證引數傳遞與 `pip --version`。

`b21d9ddee`（2026-11-29）移植 #7511 的 registry 快取隔離。快取檔名取完整來源網址的 SHA-256，讀取時核對檔內來源。registry 與傳輸測試 39 項通過，包含網址舊檔名衝突及離線回退。舊快取會在下次連線後重建。

`b18d5bfb1`（2026-11-29）移植 #7511 的 whisper.cpp 來源固定。Git 遠端標籤 `v1.9.5` 指向 `d1be6fde11ac6e0407606b4e42fe72d34add8037`。8 項管理測試通過，包含提交不符時在 CMake 啟動前停止。未執行實際編譯。

`da6f81f7d`（2026-11-29）讓 Media Use 的語音與轉錄呼叫沿用啟動中的 CLI。CLI 指令 7 項及模擬套件目錄的內部呼叫 8 項通過。未執行外部語音服務。

`e10b973d7`（2026-11-29）限制 Media Use 音訊從專案 `.env` 可以載入的設定，保留供應商 API 金鑰和偏好，執行檔、憑證路徑及 API 主機由主機環境提供。HeyGen 測試 18 項通過。

`e4a2d92f6`（2026-11-29）從使用者目錄執行固定版本的全域 Skills 安裝器，專案目錄只供檢查使用。Skills 指令、npm 呼叫與清單 105 項通過。驗收用模擬程序，未修改全域 Skills。

`7646b3ef8`（2026-11-29）拒絕 registry 安裝寫入專案設定與隱藏目錄，並在發佈前重查連結指向。擷取保留既有代理指引、限制頁面文字格式，Vertex 只接受 Google 服務帳戶金鑰與允許的權杖端點。Registry 安裝、擷取與 Vertex 模擬測試 82 項通過、1 項跳過。

`4e40089c7`（2026-11-29）接續 #7512，SVG 清理先依 CSS 規則正規化換行，再處理跳脫字元。另修正 Windows 上產物產生器的檔案網址。SVG 57 項、產物重生及 Media Use 一致性 43 項通過。

`5439849ac`、`22e5d9cd8`（2026-11-29）限制 lint 掃描，並讓 GSAP 寫入器將文字保留為字串，拒絕不支援的方法及非有限路徑座標。Lint 1,268 項通過、1 項跳過。GSAP 895 項通過、4 項跳過，解析器建置成功。

`2e3be566c`、`876784060`（2026-11-29）限制型錄範例的預覽變數及訊息來源，固定 registry CDN 版號，並拒絕託管項目外或經過連結的來源。Windows 同時修正依項目名稱選取資源。文件腳本 38 項、Studio 檔案路由 114 項、registry 16 項及 Windows 維護 49 項通過。Registry 有 1 項因 Windows 檔案符號連結權限而跳過。型錄剪貼簿的實際 shell 貼上及 AWS 上傳尚未驗收。

`c11369e2a`（2026-11-29）移植 #6011，修正 Studio 文字欄位攔截輸入法的 Enter／Escape，以及完成或取消後失焦仍寫回草稿。4 項回歸案例在修正前失敗，修正後欄位測試 20 項全數通過。輸入法按鍵使用合成事件測試。

`629ce4312`（2026-11-29）移植 #7474 的 Core 原子寫入與 Studio 歷史鎖修正。建立硬連結遇到 `EACCES` 時改用既有的獨占檔案建立流程。兩套測試在修正前各重現一次失敗，修正後合計 43 項通過、18 項跳過。Windows 以替身模擬系統錯誤，Android 實機及尚未引入的 Share 模組未驗收。

`22be28eea`（2026-11-29）移植 #7522。Studio 組合卡片的懸停預覽使用 `allow-scripts` 沙盒，透過該 iframe 的 runtime 訊息取得尺寸並先靜音再播放。修正前 3 項失敗，修正後卡片元件 10 項、共用預覽協定 21 項通過。Chrome 端到端測試在本機 Vite 啟動階段逾時，尚未取得實際播放證據。

`2ea81fc11`（2026-11-29）移植 #7528。縮圖文件進入隔離來源，沿用 fork 附加 CSP 的方式。CLI 與 Vite 只在各自的擷取頁面授予同專案預覽素材的讀取。後端 73 項、CLI 60 項、Studio 14 項、Shader 11 項通過。本機 Chrome 對合成專案測得頁面來源為 `null`，仍能載入 ES 模組並讀取同專案文字檔。真實影片畫素及完整 Studio UI 未以此 smoke 驗收。

`88694a609`（2026-11-29）移植 #7594 的變更紀錄產生器修正。變更紀錄與 release prepare 共 26 項通過。另以臨時 Git repo 驗證，漏掉已發版標籤時自動基準由結束碼 0 改為 1，顯式 `--from` 仍以 0 結束。

`aef7bd8ba`（2026-11-29）移植 #7533。Vertex 區域與 Vertex／Gemini 模型 ID 在載入 SDK 前驗證，保留 fork 的服務帳戶檢查。2 項新增回歸案例原先失敗，修正後圖像說明相關測試 29 項通過。測試使用 SDK 替身。

`53de17070`（2026-11-29）調適 #7534、#7523、#7549。CLI、Lint 與 Producer 共用組合路徑解析，對受影響的媒體探測先檢查 Windows 網路根。Registry 安裝限制目的資料夾及保留檔名，Studio 普通寫入與上傳重試使用同一份可寫路徑政策。Parser 38 項通過、2 項跳過；Lint 82 項、CLI 組合路徑 42 項、CLI registry 61 項、Producer 217 項通過。Studio 195 項通過、17 項跳過。另靜態檢查 repo 內 456 份 registry 清單的 1,225 筆目標相容於目錄、代理指引檔名及可執行副檔名規則。未發出真實網路分享查詢。

同一提交採用 #7526 的 CLI 逐檔測試目錄，保留主程序的環境清理，CLI 相關測試 117 項通過。#7541 對 PCM 標頭速率與取樣不符的音訊使用時間戳裁切。修正前，合成 WAV 的一組案例跳到錯誤位置並在後半段靜音。修正後，實際 FFmpeg 音訊與 FFprobe 相關測試共 129 項通過。

`a01bb76fa`（2026-11-29）採用 #7529／#7530。Producer 對根組合的影片、音訊先套用變數來源，再讀取素材時長與音軌。兩項以 FFmpeg 合成素材的回歸案例原先都選到 3 秒佔位檔，修正後選到 13 秒素材且只有一條音軌。Producer 編譯 3 項、Core 變數 50 項通過。本機 Chrome 的 10 fps 既有整合測試超過 180 秒；同一情境改用 2 fps 後跑完，16 個畫格及第 6 秒的亮畫面斷言均通過。

`033af40b2`（2026-11-29）採用 #7565／#7572，修正秒數與檔案大小的進位顯示，並在 Lint 查找音訊檔之前辨識其它 Windows 網路分享。CLI 格式化 26 項、Lint 82 項、Parser 39 項通過，Parser 2 項因平台或符號連結權限跳過。網路根測試只解析路徑，未連線實際 Windows 分享。同一提交保留無媒體變數項目的快速路徑，以及上述 2 fps 整合測試。

`eaed94490`（2026-11-30）採用 #7551。CLI 預覽優先使用打包的 Studio。自用 checkout 可繼續使用同一份來源，其他專案須以 `HYPERFRAMES_LOCAL_STUDIO=1` 啟用本機 Studio。Registry 回歸測試用正規路徑比對解開後的 Windows 暫存目錄，涵蓋 GitHub runner 曾回報的 `RUNNER~1` 路徑差異。CLI 預覽及 registry 安裝共 85 項測試通過。

`f26b3f5ca`（2026-11-30）採用 #7553。具專案權杖的沙盒預覽可載入允許的字型或模組，既有來源和路徑閘門仍適用。Studio server 路由 33 項、Studio 側欄 26 項通過，兩套件通過型別檢查。側欄使用 DOM 模擬器，本輪尚無實際瀏覽器驗收。

`e565a29c6`（2026-11-30）採用 #7607／#7618。顯示框恰為來源的一半時，第一次擷取回歸由 64×36 改為 32×18，FFmpeg 擷取測試 16 項通過。`check` 與渲染共用 PCM 位元速率比較，偵測到不符時解碼後才定位。CLI 音訊檢查 11 項、Engine WAV 混音 2 項、Parser 音軌判定 3 項通過。本機 FFprobe 9.1 未對合成 WAV 回報不符的位元速率，該狀況用模擬 probe 欄位覆蓋。

`44592c497`（2026-11-30）採用 #7593。每份 `<style>` 的語法樹或解析錯誤由 Lint 規則共用，保留內嵌 `style` 屬性原有的處理。Lint 1,270 項通過、1 項跳過，涵蓋共用同一份解析結果以及語法錯誤只報一次。

`04e079324`（2026-11-30）採用 #7590。預覽 iframe 從 DOM 移除後暫停等候，重新掛載時從完整時間開始；新 iframe 仍未就緒時維持原本的失敗處理。兩項回歸在原程式均提前逾時，修正後 5 個 Studio 套件檔共 118 項測試通過。測試使用 Happy DOM，本機 Node 26 以 `--no-experimental-webstorage` 讓 Happy DOM 提供儲存功能。

`29316122f`（2026-11-30）採用 #7610 的明確 `registry search` 指令。轉換在專案目錄捷徑之前，讓 repo 有 `registry` 目錄時仍能搜尋，並保留裸目錄參數。參數解析 22 項通過，在 repo 根目錄執行 `registry search --help` 與 `catalog --help` 得到相同輸出。

`f0c263e8a`（2026-11-30）補修 Registry 的 Windows 測試。上輪 runner 的 `realpathSync` 仍保留 `RUNNER~1`，本次用 `realpathSync.native` 解析已寫檔案，再以專案相對路徑比對。Registry 及 CLI 參數測試共 48 項在本機通過。本機暫存目錄未使用 DOS 短路徑，runner 結果以新 CI 為準。

## 接受、不改契約

| ID  | 嚴重度 | 處理                                   |
| --- | ------ | -------------------------------------- |
| -   | -      | （無。所有已識別項目皆已妥善處理完畢） |

## 尚未宣稱範圍

- **不宣稱** 已將任何修改提交回原作者上游（依 fork 維護政策，所有 PR/commit 僅限於 `SanHsien/hyperframes`）。

## 2026-10-29 上游巡檢回註

本段補充風險，不重寫上方 2026-09-12 歷史快照。本輪未採用產品變更；逐項裁決見 [上游清冊](docs/UPSTREAM_REVIEW_2026-10-29.md)。#6721 的封裝路徑碰撞在本線有相同空 Set 初始化，尚未本機重現或修復；#6613 已合併且實際涉及 child_process 全域包裝，不能再視為只動 CI。既有 Windows／安全防線與發布 guard 未改；產品採用驗收以 [ROADMAP](ROADMAP.md) 為準。

## 2026-10-30 上游巡檢續記

接續半成品，產品與發布 guard 未改。新增 #6754 是依賴 OAuth 改版的付費生成草稿，涉及 mock plan 與方案／費用邊界，延後採用；#6753 回報非整格起始時間的 render 畫格錯位，本線尚未重現，不宣稱已修。累計審查與驗收邊界見 [清冊續記](docs/UPSTREAM_REVIEW_2026-10-29.md)。
