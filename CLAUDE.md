# boxed-pigs-strategy — 智豬賽局策略台

智豬賽局：市場教育、研發、廣告該自己出錢還是搭便車？算收益矩陣與均衡，給大小廠改變賽局的策略（2026-12-02 由 tool-scaffold 建立骨架）

- 純靜態：`index.html`（CSS）＋`data.js`（計算引擎 `window.BPS`，node 可 require）＋`app.js`（畫面）＋`watermark.js`（`TOOL_WATERMARK` 馬克老師浮水印，列印用）＋`manual.html`＋PWA。
- 本機預覽 port **8920**（`.claude/launch.json` 的 `boxed-pigs-strategy`）。visitor-badge `m255525.boxedpigsstrategy`（手冊 `.manual`）。
- **2026-12-02 已上線** <https://m255525.github.io/boxed-pigs-strategy/>（`publish.mjs`：建 repo＋push → 開 Pages → 補 master 部署規則 → workflow_dispatch）。程式牆 `REPO_META`、github-dashboard、AI 工具導航已登記。改版後升 `service-worker.js` 的 `CACHE_NAME` 再 push。

## 規則（`data.js`）
- 模型：大豬（大廠）／小豬（小廠）各選「按踏板」（市場教育／研發／廣告）或「等」。收益：按的人付成本 cB／cS；市場餅 V 依三種情況的小豬份額 shBig（大豬按小豬等）、shSmall（小豬按大豬等）、shBoth（都按）分配，N 家小廠平分；都不按＝0（原本生意四格相同，不計入）。
- `analyze()`：2×2 矩陣（key 第一字大豬、第二字小豬）、最佳回應、嚴格優勢、純策略奈許均衡、混合策略、帕雷托、重複刪去劣勢步驟 → 類型 `pig／reverse／both／none／multi／cycle`。經典數字 BASE＝教科書 ×10（PP 50,10／PW 40,40／WP 90,-10／WW 0,0）。
- 9 個槓桿 `LEVERS` 的幅度是**自訂示意值**；`recommend()`、`nextSteps()` 是規則式。8 個範本全虛構，各對應一種結局（測試有鎖）。
- 改了 `data.js` 跑 `node tools/test_engine.mjs`（含 4000 組亂數驗證均衡格真的互為最佳回應）。

## 上下游
- 上游 `fromImport()`：AI 電商競品分析系統匯出 JSON（`records[0].input.me/comps`，評論數最多的當大豬）、商業模式組合工作室歷史 JSON（`items[0].state.ctx.product`）、自己的備份。只取白名單欄位。
- 下游 `toOgsm()／ogsmUrl()`：產生 `ogsm-strategy-planner/#s=j.<base64url JSON>`（OGSM 的不壓縮格式，OGSM 端 `sanitizePlan()` 再過濾，**OGSM 不用改**；id 要符合 `^[gska][a-z0-9]{1,12}$`）。OGSM 改了 `#s=` 格式或欄位時這裡要跟著改。其他下游只是連結卡片（`NEXT`）。
- 自己的分享 `#s=<base64url {v:1,p,l}>`，開啟時先把原設定存到 `bps.prev`（⚙ 可復原）。

## 架構
- localStorage 前綴 `bps.`：`state`（`{input,levers,guess,src}`）、`prev`、`tab`、`yKey`、`fold`、`fsize`、`warnSeen`、`marquee`。
- 輸入只呼叫 `refresh()`，不重繪表單（焦點才不會跑掉）；欄位 change 時**只有數值真的被修正才重繪**，否則會吃掉使用者的下一次點擊。
- 備份 JSON `app:'boxed-pigs-strategy'`。測試掛鉤 `window._tool`。
- 畫風：牧場木板告示牌（稻草底、穀倉紅、原木頁籤、釘子）＋**3D 豬圈 `pen3d.js`**（ES module，Three.js 0.160.0 鎖版本 jsdelivr，MIT；豬由球／圓柱／圓錐組成朝 +x，`PEN3D.attach(#pen)`＋`update({bigAt,smallAt,…})`，按踏板的豬去踏板踩、飼料從管子掉進食槽，都不按時食槽空的；可左右拖曳；載入成功觸發 `pen3d-ready`，`#pen.has3d` 隱藏 SVG）。載入失敗／沒有 WebGL／列印時用 2D SVG 豬圈（`penHTML()`／`pigSVG()`）。圖示是 `tools/make_icons.py` 自繪豬臉。

## AI（BYOK）
- `ai.js`：7 家 `callLLM`＋`geminiModelFix` 複製自 `政府補助認證產生器/shop-opening-checklist/ai.js`（正本改了這裡也要改）。金鑰存 `bps.ai`，只在這台瀏覽器。⚙「🤖 AI 設定」。
- 原則：AI 只做解說與文字，數字與判斷一律由 `data.js` 規則決定；每個 AI 功能都要有「📋 複製提示詞」（沒金鑰也能用）。

## 標準配備
跑馬燈（工作區公告 GAS，滑鼠移入暫停，不可關）、⚙ 常用設定（收合式：資料／顯示／關於本工具）、首訪警語＋頁面入口、`manual.html#creator` 完整版（改 `tools/manual_body.html` 後跑 `python tools/build_manual.py`，創作者區塊從賞鳥地圖範本複製）、PWA、訪客計數器、列印浮水印。

## 測試
- `node tools/test_engine.mjs`：經典數字、8 範本結局、混合策略手算（寵物鮮食 44.44%）、N 家平分、槓桿、OGSM 格式、分享、匯入、一句話、亂數。
- `python tools/e2e_bps.py [截圖資料夾]`（Playwright，自己在 port 8930 起伺服器）：標準配備（警語、跑馬燈、收合設定、關於本工具、大字、備份還原、SW、manifest、手冊創作者、列印浮水印、390px）＋主功能（範本結局、一句話、貼回 AI、競品匯入、矩陣、地圖點擊、槓桿、OGSM 連結、分享連結、Markdown、備份還原）。

## AI 備援
**AI 備援共用檔 `ai-backup.js`**（2026-12-30 加，正本在 `小工具/tool-scaffold/template/`，改正本後跑 `node ai-backup-sync.mjs --write`，不要直接改這份）：攔截送往 6 家 AI 官方網址的請求——停用的舊模型名稱自動換新、額度用完／忙碌／下架時換同一家其他模型（Gemini 都有免費額度的全試，其他家只往更便宜的換）、失敗時丟出中文原因與處理方法；要在其他程式之前載入。
