# UNIT 2 網站稽核｜2026-12-26

基準 3c8e2b8。P0 會阻斷交易、危及住客或誤導到第三方，P1 影響信任、權限或主要流程，P2 影響使用體驗或維護，P3 屬後續改善。行號以基準版為準。fixed 僅指本機修補，正式站未更新。

共 44 項，P0 有 6 項、P1 有 21 項、P2 有 15 項、P3 有 2 項。已在本機修正 29 項，11 項需業主確認，4 項延後。跨多個問題的項目即使已修補一部分，仍以未完成狀態計算。上線前優先核實寄件人、正式網址、鎖盒與帳號安全，再驗證正式環境需要的服務設定。

## E2E 追查與無障礙複驗

[逐案分類 CSV](site-audit-2026-12/e2e-classification.csv) 依瀏覽器、原始檔案、案例名稱列出兩輪曾失敗或需重試的全部 70 項，含原結果、主因及證據。每項只計第一個阻斷原因。ea42c1a 的 50 failed、8 flaky 之中，產品缺陷 5 項、測試缺陷 27 項、環境或負載 26 項。兩輪聯集依序為 5、29、36 項。環境類指當時的載入、操作或測試執行逾時，無法單靠計時證明 CPU 飽和。

### 為什麼從 40 增至 50

- 34 項持續失敗，16 項新增失敗，5 項恢復通過，1 項桌面訂房寬度檢查轉為 flaky。新增的是 Safari 活動 7 項、Safari 訂房 4 項、三個專案的首頁名稱各 1 項及手機 Chrome 頁尾 2 項。
- 兩輪 Safari 都用 3 個 worker。活動頁 7 項失敗及簡中 1 項重試都卡在 page.goto，還沒執行內容斷言。開發伺服器紀錄顯示英文活動頁請求最長達 36,807 ms，超過 30 秒，前輪為 1,055 至 4,359 ms。以 d3cf2da 的程式快照（a03edb5 至該版只差文件與忽略規則）和 ea42c1a 各自建置，修補前以相同本機 HTTPS、mobile-safari、3 個 worker 跑 events.spec.ts，分別為 9 passed (7.1s) 與 9 passed (6.2s)。未重現活動頁功能退步，較符合開發時即時編譯及併發影響。
- 原兩輪 Chrome 分別用 4 與 5 個 worker。另以相同正式建置方式、2 個 worker 跑兩種 Chrome 的首頁名稱、頁尾連結、版權年份、訂房載入及房型選單。前版 10 passed (52.6s)，Maps 版 2 failed、8 passed (32.0s)。只有名稱可重現，舊測試要求 UNIT 和 2 中間有空格。這是針對疑點的同條件比較，沒有重跑兩版所有案例。

### 修補與證據

- `5bd7b4a` 將本機和 CI 的 E2E 改用正式建置。WebKit 會依正式 CSP 將本機 HTTP 資源升級為 HTTPS，故以暫時憑證服務 localhost。CI 先在一次性 PostgreSQL 16 建表並載入種子。沿用原逾時及重試次數。
- `9c94066` 將選單序號從無障礙名稱排除，保留 Tours 精確比對。隱藏的訂房按鈕使用布林 inert。訂房連結依曼谷日期和既有 1 至 30 晚規則檢查，過期日期顯示錯誤，網址無法直接跳過選床。
- SSE 持續更新床位，原本等 networkidle 可能永不結束。改驗畫面可操作、日期預填、八個床位及性別限制。實際操作 Cookie 選項後再點選按鈕。導覽列測試捲過 2.8 倍視窗門檻，首頁驗正式全名，Escape 驗對話框收合及焦點歸還。
- `b03fb0d` 使用既有色票提高對比，沒有變更品牌色。搭配前一筆的標題層級、具名星等圖像及可用鍵盤捲動的 Cookie 表格，公開頁測試等待字型及動畫穩定後執行 axe，保留 critical 門檻並強制檢查第 24 項四類規則。星等以元件原始碼測試驗證，未連線至正式 Places API，沒有將評論或分數寫死在網站。
- 先跑失敗案例再修補。英文 20 條路徑各兩個尺寸，修補前共 1,704 個對比、12 個標題順序、1 個鍵盤捲動違規節點，修補後同樣 40 個樣本為 0。三專案導覽與無障礙重測 18 passed。

### 畫面複核

在 b03fb0d 本機正式建置以 Chromium 跑完整 axe，英、泰、簡中各 20 條路徑（含旅客登入、驗證及無效確認碼），每條測 390×844 與 1366×844。120 個樣本均無 axe 回報的違規。首屏掃描阻擋外部請求及 Service Worker，無法涵蓋所有互動、第三方內容、圖片背景及真實讀屏器體驗。

人工核對[英文 FAQ 修正前](site-audit-2026-12/before-faq.png)仍發現紋理背景上的小標不清楚。底色 charcoal (#5A4A33) 搭配 brown (#7B5E1A) 的色票對比只有 1.40:1，改搭 cream (#FDF8EF) 為 8.06:1。先確認回歸測試 1 failed、3 passed，修正七頁後 4 passed，提交於 `364afa7`。色票比值未計入紋理。

七頁修正後三語雙尺寸共 42 個樣本再次跑完整 axe，42 個都沒有回報違規或執行錯誤。畫面紀錄見[英文 FAQ 修正後](site-audit-2026-12/a11y-en-faq-390.png)、[簡中桌面聯絡頁](site-audit-2026-12/a11y-zh-contact-1366.png)及[泰文手機 Cookie 頁](site-audit-2026-12/a11y-th-cookies-390.png)。截圖仍可看到部分聯絡說明與法律內文沿用英文，這輪未改動文案或法律條款。

### 頁尾連結複測

b03fb0d 全套為 345 passed (3.8m)。364afa7 複跑為 344 passed、1 failed (3.9m)。手機 Chrome 的 footer.spec.ts:22 在同一分頁反覆導頁，首次於 /en/location、重試於 /en/contact 出現 ERR_TOO_MANY_RETRIES，屬瀏覽器導頁環境問題，未取得 HTTP 回應，不能判定網址失效。這和較早的開發環境 30 秒逾時不同。

`c67ff24` 改驗頁尾實際輸出的 10 個導覽連結、順序及每個目的地的 GET 結果。原本只巡訪預設網址、要求狀態小於 400，目前每筆都須為 200。三個專案單跑為 3 passed (14.8s)。

### 最終檢查（本機 c67ff24）

前四項並行，完成後建置一次，再以兩個 worker 跑完整三專案。每個專案各 115 項，含新增的 Cookie 表格鍵盤測試。沒有失敗、重試或跳過。未觸發遠端 CI，未部署。

|指令|實際輸出摘要|exit|
|---|---|---|
|pnpm typecheck|tsc --noEmit，無診斷|0|
|pnpm lint|✔ No ESLint warnings or errors（另有 next lint 淘汰提示）|0|
|pnpm translate:check|✅ All 498 EN keys are present in TH and ZH|0|
|pnpm test:run|Test Files 33 passed (33) · Tests 331 passed (331) · Duration 7.23s|0|
|pnpm build|✓ Compiled successfully in 5.2s · ✓ Generating static pages (68/68)|0|
|pnpm test:e2e --workers=2|345 passed (3.5m)|0|

## 檢查範圍與實測

正式站只讀取公開頁面，未送表單、登入、寄信、觸發後台或排程，也未造訪已失控的舊網域。Chromium 分別以 390×844 和 1366×844 開啟 en、th、zh 的首頁、男女房、book、tours、events、plan-around、coworking、location、about、contact、faq、self-checkin、terms、privacy、refund、cookies、guest/login。共 108/108 回應 200，另測無語系的 offline 兩次皆 404。逐頁擷取 title、description、canonical、hreflang、OG 圖網址、站內連結、圖片解碼、橫向溢位、console 與完整 axe。108 頁皆有標題與描述，未見整頁橫向溢位、壞圖或未涵蓋的站內頁面連結。僅檢查已渲染連結與圖片，外站、地圖、第三方圖片與 API 請求受限，未驗證每一個外部目的地。攔截 SW 時 106 次出現 waiting 錯誤，不能直接歸因正式環境。

本機 PostgreSQL 16，127.0.0.1:56471/unit2_test，僅本工作樹使用 CI 假值。無工作階段時 /admin、/en/guest/profile、未設定 Google 的 /api/auth/google 回 307，登入與缺 token 的 guest/verify 回 200，三支 cron 未授權均 401，無效確認碼 500，SSE 200 但先送 snapshot_error。未用真實 OAuth、Resend、Anthropic 或活動供應商金鑰。截圖及逐頁 JSONL 位於 /tmp/unit2-906dda/live*。

[逐頁檢查表](site-audit-2026-12/pages.csv) 收錄正式站與本機修補過程中首輪完整掃描的 110 組對照，axe 欄列規則與節點數。另以三語及兩種尺寸檢查 guest/profile、guest/verify 及無效確認碼，合計 128 組本機檢查，其中 122 次 200（含未登入轉址後頁面）、6 次預期的 404，無整頁溢位或壞圖。102 個 sitemap 樣本的 canonical 路徑正確數由 6 增為 102，登入頁移除 canonical。第一次修補後仍有低對比、標題順序和橫向捲動區鍵盤問題。以瀏覽器封鎖 SW 會引出額外 console 訊息，因此另用正常 SW 設定檢查代表頁。

## 發現

|ID|等級|頁面／檔案與行號|證據與影響|狀態|
|---|---|---|---|---|
|01|P0|src/app/[locale]/page.tsx:33、tours/page.tsx:325、opengraph-image.tsx:102、terms:54、privacy:58、guest/profile:60、src/app/api/calendar/saved-flights/[token]/route.ts:2|依委託方通報，舊網域現為賭場。結構化資料、分享圖、法務與行事曆仍引用它。|fixed|
|02|P0|src/app/robots.ts:3、sitemap.ts:3、layout.tsx:33、src/lib/env.ts:14|線上 robots、sitemap、canonical、OG 實見 http://localhost:3001。相同來源流向 email-tasks:181、sendMagicLink:27、sendGuestMagicLink:41、api/admin/auth:35、google-oauth:37、確認頁與訂閱網址，可能使憑證連結無法使用。|fixed|
|03|P0|src/lib/resend.ts:33|From 固定使用失控網域，無法保證授權或投遞。寄件人須通過 Resend 驗證。|needs owner|
|04|P0|src/lib/db.ts:1–11、db/seed.ts:1、createPendingReservation.ts:167|neon-http 的 transaction 直接拋出 No transactions support；建立、確認、取消、清理都依賴互動交易。測試替身掩蓋問題。一般 PostgreSQL 還會被轉為無效的 https://api.0.0.1/sql，導致 build 與 SSE 失敗。|fixed|
|05|P0|db/seed.ts:71、src/server/actions/confirmReservation.ts:58、confirmation/[code]/page.tsx:56|範例鎖盒碼可預測，核准時沒依預訂床位選碼，多床只取一碼，未見退房換碼。確認頁僅憑預訂碼顯示信箱及入住前 24 小時的密碼，14:00 後看不到。實體安全須先核對。|needs owner|
|06|P0|package.json:62、pnpm-lock.yaml:1|pnpm 10 audit 102 筆（9 critical、50 high、37 moderate、6 low），Next 15.5.18 含圖片最佳化重大公告。PR #2 OPEN、MERGEABLE，共 18 項含 Next 15.5.29、AI 5、Zod 4，不能直接視為已修。第二階段把正式依賴的 high 由 25 降為 3，剩餘 3 件須跨主版，見「第二階段修補」。|deferred|
|07|P1|src/emails/ReservationConfirmed.tsx:84,164|純文字指向不存在的 reservations 路由，實際為 confirmation。|fixed|
|08|P1|src/lib/reviews.ts:9、messages/en.json:621、ReviewsStrip.tsx:39|找不到六則署名評價的原文來源、授權或日期，提交 3f2a823 也不是證明。無 Places 快取時以真實住客口吻展示，TH/ZH 同樣英文。不能判定真偽。|needs owner|
|09|P1|src/lib/pricing.ts:106、book/page.tsx:132,235,430、messages/en.json:171,204、BookingRequestReceived.tsx:24、terms:71|伺服器七晚起每床每晚 300，一般 350，StickyBookBar 有折扣，兩個摘要、確認頁、通知信沒有完整說明，部分固定寫 350。|needs owner|
|10|P1|messages/en.json:337、ReservationConfirmed.tsx:148、refund:53、cancelReservation.ts:73|FAQ 三語承諾退訂金，確認信顯示已付 0；現金入住未預收。登入本人距入住至少 48 小時可自助取消，管理員例外。法務未涵蓋剛好 48 小時，承諾取消信但動作未寄。|needs owner|
|11|P1|vercel.ts:12、api/cron/housekeeping/route.ts:1、messages/en.json:203、BookingRequestReceived.tsx:19|文案 24h，條款及 TTL 48h，實際每天曼谷 10:00 才刪床夜，正常可近 72h，排程失敗更久，管理端仍可能核准過期單。|needs owner|
|12|P1|src/app/[locale]/guest/verify/page.tsx:22、admin/verify/page.tsx:14、src/server/guest-auth.ts:85、auth.ts:34|驗證頁在 Server Component 消耗單次 token 後嘗試寫 cookie，Next 限定在 Route Handler 或 Server Action 寫入。|fixed|
|13|P1|src/middleware.ts:39、next.config.ts:18、src/app/layout.tsx:68|後台被排除在 nonce middleware 外，預設 CSP 擋 Next 行內腳本，本機登入頁顯示 Application error；admin 缺 html/body 版型。|fixed|
|14|P1|src/app/api/owner-approval/[token]/route.ts:103、confirmReservation.ts:1|GET 直接核准、耗用 token，郵件預覽可能誤觸。內部確認函式標為 server action 卻未自行授權，應限伺服器呼叫。|fixed|
|15|P1|src/server/actions/updateReservationStatus.ts:54、email-tasks.ts:265|通用狀態更新略過釋床或配碼。失敗重寄只依取消狀態及決策時間猜測拒絕或逾期，可能寄錯通知。第二階段新增 email_kind 欄位記錄通知種類，重試只重寄同一封，種類不明者改由人工處理。|fixed|
|16|P1|src/app/[locale]/events/page.tsx:20,276、page.tsx:506、db/seed.ts:155,299,342|空資料時自動推算下一年節日，農曆、每週及每日活動套固定日期，無來源且標 admin。快取可能多留一小時。基準 E2E 出現 thumb.wikimedia.org 未允許的圖片錯誤。|needs owner|
|17|P1|src/server/actions/createPendingReservation.ts:22,182、book/page.tsx:27|日期只驗格式與夜數，未擋過去或不存在日期。床號固定 1–8。未驗證信箱即更新既有住客姓名、性別等，既有測試明訂覆寫，需重訂身分合併規則。|needs owner|
|18|P1|src/sw.ts:30,85、api/calendar/booking/[code]/route.ts:36|離線策略未明確排除 guest、confirmation、私人日曆，ICS 路由有讀取姓名，但產出的 ICS 僅含代碼及行程，無姓名；共用裝置有殘留風險。|fixed|
|19|P1|src/app/[locale]/layout.tsx:112|102 個非首頁樣本（含登入）的 canonical 與語系連結回到首頁，可能合併索引；登入與個人頁應限制索引。|fixed|
|20|P2|messages/th.json:470–471、zh.json:470–471|活動、航班空狀態顯示翻譯標記，鍵名檢查沒有抓到。|fixed|
|21|P2|src/app/[locale]/{privacy,terms,cookies,refund}/page.tsx:14–21|四頁仍為 2025-05-01 英文版，泰中附翻譯中提示；日期較早不代表失效。|needs owner|
|22|P2|src/app/[locale]/page.tsx:37,94,352、contact/page.tsx:54、messages/th.json:93、db/seed.ts:94、tours/page.tsx:37|地址拼寫、IG 帳號不一致。首頁備援 499/599/799、seed 450/350/280、行程頁 1490/2190/1690，品項也不同。|needs owner|
|23|P2|src/middleware.ts:44、src/sw.ts:103|offline 被改寫為 /en/offline；sw.js、manifest、icons 也未排除，開發瀏覽器報 script behind a redirect。|fixed|
|24|P2|ReviewsStrip.tsx:10、events/page.tsx:290、cookies/page.tsx:48、tests/e2e/helpers.ts:10|完整 axe 的 108 個成功樣本都有對比違規，27 個標題跳級，6 個星等 ARIA 錯誤，6 個捲動區不能鍵盤操作。已修正四類問題，公開頁測試重新啟用對比並驗這四類規則。|fixed|
|25|P2|src/app/[locale]/page.tsx:740、book/page.tsx:38|TH 首頁及訂房兩種尺寸共 4 次 React #418。強制載入延遲圖的 zh 首頁資源最大 3,540,320 bytes，不代表首屏或實際 LCP。第二階段查明為 React 重播延遲節點時未還原比對位置，已改版面結構，並縮小首頁地球貼圖。|fixed|
|26|P2|CLAUDE.md:66,156、AGENT.md:28、PLAN.md:5、docs/v1.1-backlog.md:10、.env.example:17、.github/workflows/verify.yml:71|Stripe、測試工具、排程、翻譯、功能清單過時；原 verify 無 Lighthouse 或 build，現含 build，Lighthouse 獨立執行。CI 只裝 Chromium 卻含 WebKit。pnpm 11 忽略 overrides 導致 frozen 安裝失敗。|fixed|
|27|P3|src/app/api/admin/chat/route.ts:82|[Anthropic 模型表](https://platform.claude.com/docs/en/models/haiku-4-5/overview)仍列 claude-haiku-4-5-20251001，[退役清單](https://platform.claude.com/docs/en/about-claude/model-deprecations)未見停用證據，保留現有版本；未測帳戶權限。|deferred|
|28|P3|docs/v1.1-backlog.md:5、PLAN.md:13|團體訂房、多幣別、行程結帳、繁中、改版與跨主版升級另案。|deferred|
|29|P1|src/app/admin/(protected)/calendar/page.tsx:9|12 月傳 2026-13-31 到 PostgreSQL，1 月也會算出第 0 月。改用 UTC 年月進位，測試跨年與閏年。|fixed|
|30|P1|src/lib/ratelimit.ts:42|缺少 Upstash 時第一次拒絕，第二次回傳 success=true。回歸測試證實，修後兩次均拒絕。|fixed|
|31|P1|src/app/api/owner-approval/[token]/route.ts:200|郵件拒絕路徑只改狀態，未釋出唯一床夜。合併至後台共用交易並驗證床夜清空。|fixed|
|32|P2|src/server/auth.ts:14、admin/login/LoginForm.tsx:18、src/emails/AdminMagicLink.tsx:23、cookies/page.tsx:76|後台連結實際 15 分鐘，畫面及信件原稱 24 小時，已修正。法律頁仍稱後台 cookie 24 小時，實作為 30 天，待審。|needs owner|
|33|P1|src/app/api/admin/chat/route.ts:27|提示詞仍教店員退訂金且只列 350。已改述目前現金流程與週價，保留模型。|fixed|
|34|P2|src/app/[locale]/book/page.tsx:149、tests/e2e/booking-flow.spec.ts:19|原本僅羅馬數字，沒有宣告步驟變更。已加翻譯、aria-live 和 aria-current。|fixed|
|35|P2|package.json:6、src/app/[locale]/layout.tsx:6|Turbopack 基準高併發時 prerender-manifest.json 損毀，更新後開發模式遇到 Google 字型模組解析錯誤。獨立以 Webpack 重跑，保留預設開發指令。|deferred|
|36|P2|src/components/admin/CalendarGrid.tsx:64、src/app/admin/(protected)/calendar/page.tsx:25|伺服器只取前後各一個月，元件可繼續翻頁，超出範圍的空白不代表有空床。第二階段改為依網址月份載入當月資料，並補上原本漏查的待核准訂單。|fixed|
|37|P1|src/app/api/availability/stream/route.ts:91|日期範圍無上限，建立每床每日矩陣可能耗盡資源。加上 366 日保護，現行訂房仍限 30 晚。|fixed|
|38|P1|src/components/marketing/AvailabilitySection.tsx:34|一床有任一晚可用就被列為整段可訂。改計每晚都可用的床，測試含缺夜與部分已訂。|fixed|
|39|P2|src/components/booking/DateRangePicker.tsx:23,78、NavAvailabilityDot.tsx:7|UTC 午夜與住宿地日期相差七小時。泰語星期一伺服器與瀏覽器分別顯示「จั」及「จ.」，造成文字不符。統一曼谷日界及三語星期標籤。|fixed|
|40|P1|src/lib/google-events.ts:159、events/page.tsx:23,35|停用第三方網路後，本機排程仍寫入五筆 static- 節慶。已停用此來源、排除舊快取推算資料，並檢查快取活動與航班過期時間。既有人工種入的 admin 資料仍待老闆逐筆核對。|fixed|
|41|P2|src/components/marketing/HeroBookCta.tsx:24、src/components/booking/StickyBookBar.tsx:62|React 開發模式警告 inert 空字串會被視為 false。已改用布林值並驗證隱藏按鈕的 inert 狀態。|fixed|
|42|P2|src/components/legal/CookieConsentBanner.tsx:52、book/page.tsx:149|390×844 首訪泰文訂房頁 Cookie 橫幅遮住部分繼續按鈕。可先選擇同意或拒絕。應檢查底部留白及鍵盤焦點。第二階段依橫幅高度保留空間，繼續按鈕、底部訂房列與鍵盤焦點都不再被遮住。|fixed|
|43|P2|tests/e2e/booking-flow.spec.ts:34、i18n.spec.ts:27、pages.spec.ts:71、navigation.spec.ts:61,94,103|公開頁含長連線，等待 networkidle 逾時。SiteNav.tsx:34 等到捲動 2.8 倍視窗高度才變色，測試只捲 100 px。NavMobile.tsx:149 的序號進入連結名稱，實查文字 04Tours，精確名稱 Tours 匹配零項，測試在 Escape 前失敗。已隱藏裝飾序號，改檢查實際可操作狀態及導覽語意。|fixed|
|44|P1|src/app/[locale]/terms/page.tsx:108、messages/en.json:288、src/lib/calendar.ts:74|條款第 5 節退房寫 11:00，其他頁和行事曆寫 12:00。業主指定 Google Maps 為商家事實依據，已按商家頁統一為 12:00，未更改法務生效日期。|fixed|

## Google Maps 商家資料核對

2026-12-26 在 Chrome 無痕視窗、未登入狀態核對 [Google Maps 英文商家頁](https://www.google.com/maps/place/Unit2+Hostel+Ayutthaya/data=!4m10!3m9!1s0x311d891c4981db6f:0xdd43a9183e5a59a0!5m2!4m1!1i2!8m2!3d14.3570115!4d100.5777252!16s%2Fg%2F11yw4t636m!19sChIJb9uBSRyJHTERoFlaPhipQ90?hl=en) 與[泰文商家頁](https://www.google.com/maps/search/?api=1&query=Unit2+Hostel+Ayutthaya&query_place_id=ChIJb9uBSRyJHTERoFlaPhipQ90&hl=th)。電話完整相符，門牌數字 77、5 與 Ho Rattanachai、府名及郵遞區號也相符。地址沿用 Maps 畫面中的空格。中文頁採英文郵寄地址，避免自行翻譯地名。座標取自商家連結的地點欄位，搜尋畫面中心另有不同座標。

|項目|原網站|核對結果及處理|
|---|---|---|
|商家名稱、分類|UNIT 2 Hostel Ayutthaya、LodgingBusiness|Unit2 Hostel Ayutthaya，Hotel（โรงแรม）。正式名稱用於結構化資料、標題和聯絡資料，保留 UNIT 2 短版品牌字樣。|
|英文地址|77/5 Ho Rattanachai, Ayutthaya 13000，部分拼成 Ratthanachai|77 5, Ho Rattanachai, Phra Nakhon Si Ayutthaya District, Phra Nakhon Si Ayutthaya 13000, Thailand|
|泰文地址|ถ.โฮรัตนาคาร、โฮ รัตนาชัย 等不同寫法|77 5 ตำบลหอรัตนไชย อำเภอ พระนครศรีอยุธยา จังหวัดพระนครศรีอยุธยา 13000 ไทย|
|座標和地圖|14.3570, 100.5777；PLAN 另列 14.3569, 100.5680|14.3570115, 100.5777252。Place ID 為 `ChIJb9uBSRyJHTERoFlaPhipQ90`。站內連結、圖釘、搜尋基點及範本已更新。|
|電話|+66 990022486、+66 990 022 486|+66 99 002 2486，撥號數字不變。|
|官網、營業時間|網站列有櫃台及共同工作區時段|官網連結與營業時間均為「Google Maps 未提供」。商家頁顯示 Add website，未據此變更網站來源、時段或社群帳號。|
|入住、退房|14:00、11:00 或 12:00|當地時間 14:00 入住、12:00 退房。信件、日曆和條款採相同時間。|
|設施|有 Wi-Fi 和空調，首頁未列免費停車|列有免費 Wi-Fi、免費停車、空調。首頁、結構化資料及兩間房的 seed 已對齊，未改正式資料。|
|未提供設施|房規禁止室內吸菸，JSON-LD 曾延伸成全館禁菸|Maps 標為不可用的有早餐、無障礙設施、泳池、寵物友善、餐廳、機場接駁、健身房及全館禁菸。移除全館推論，保留室內禁菸規則。不可用標記不代表允許吸菸。|
|評分、評論數|曾有六則備援文案|查詢時為 4.0／5、3 則。數字只作本次稽核快照，頁面仍只讀既有 Places 快取。未複製評論、作者或 Google 照片。|
|住宿報價|每床每晚 350 THB，七晚起 300 THB|Maps 比價區在 2026-12-26 至 27 日、兩位住客顯示須聯絡旅宿。另提示 2027-01-02 至 03 日 AU$36，訂房合作方與每床拆價皆為「Google Maps 未提供」。幣別、人數和計價單位不同，無法算出可靠差額，未改 350／300。|

## 需要老闆確認

1. 正式鎖盒碼是否已逐床更換，且與訂單床號相符（05）？
2. 多人及 14:00 後抵達的住客應如何取碼（05，自助入住頁與條款第 5 節）？
3. 未驗證的訂房可否覆寫同信箱舊客資料（17）？
4. Resend 已驗證的寄件地址是哪一個（03，RESEND_FROM）？
5. 正式網址和 Google 回呼是否都要用 annhostelinayutthaya.vercel.app（02）？
6. 哪些舊登入信及核准信需要補寄（02）？
7. 管理與回信是否都使用 unittwo.ayu@gmail.com（03）？
8. 正式環境的限流、Places 和資料庫連線設定是否已備妥（04、30）？
9. 現金入住、一般 350 THB、七晚起 300 THB 是否仍適用（09）？
10. 訂單承諾回覆期限是 24 還是 48 小時（11）？
11. 保留滿 48 小時要立即釋床，還是維持每日 10:00 清理（11）？
12. 距入住剛好 48 小時是否可自助取消（10）？
13. 取消、拒絕和逾時各須寄哪一封通知（10、15）？
14. 22:00 未到店如何處理（10）？
15. 櫃台 09:00–21:00、自助入住全天是否仍適用（22）？
16. 共同工作區週一至六 09:00–20:00、每人每小時 69 THB 與日票方案是否仍適用（22）？
17. 哪些社群、LINE 和 WhatsApp 帳號可公開（22，聯絡頁及頁尾）？
18. 男女各四床、套房衛浴、「唯一」及步行距離等宣稱有哪些可證實（22）？
19. 行程應採首頁、種子資料或行程頁的哪一組品項與價格（22）？
20. 哪些既有活動有可公開的日期與票價依據（16）？
21. 六則停用的備援評論有無來源與授權紀錄（08）？
22. 後台登入 cookie 應保留 24 小時或 30 天（32）？
23. 回覆時間要寫聯絡頁的數小時，還是自助入住頁的 15 分鐘（messages/en.json:352、554）？
24. 四份法律文件的 2025-05-01 生效日和泰中譯稿是否可核定（21）？

## 計畫核對

PLAN 第 1、2 階段已具備相片、圖庫、房型及自助入住頁，第 3 階段 location 有 GoogleMapEmbed，首頁小地圖未見。第 4 階段已具備快取、供應商、排程、活動與航班分頁，非原訂頻率。第 5 階段已有桌面雙月、摘要、房型與關於／位置分欄，首頁改用地球視覺，仍需逐項驗收。backlog 的跳至主內容已做，Places 評論已接入，axe 已跑但不等於讀屏驗收，行程有 bookTour 動作而無完整線上結帳。其他項目見更新後清單。


## 修補與待辦對照

|本機提交|變更及限制|
|---|---|
|56fb517|先保存稽核基準，後續發現再補到本報告。|
|1bff138、296c0f5|更新同主版 Next、PostCSS、Vitest、Vite 與工具依賴，CI 安裝 Chromium 及 WebKit。PR #2 未動。|
|4b24a95|Drizzle 採 node-postgres 交易，seed 不再寫入可猜測的密碼或未驗證節慶，日期擋過去與無效值，過期單不得核准，逐床分配鎖盒。既有資料、實體換碼、每日釋床時間與匿名合併規則均未變動。|
|cbb11bf、52beeb6|集中處理正式網址、寄件人及信件連結。三語按既有程式說明一般與週價、現金及取消操作，移除誤導的已付訂金欄。保留未核實評論原文但不公開顯示，無資料時不再推算活動日期。|
|28a3bde、cc83b5d、d8e1829、caffa5d|後台 CSP、登入 cookie、站內轉址、訂房信箱及鎖盒存取、離線資源、語系中繼資料、管理員提示與簽署決策。持預訂代碼者仍可看行程與金額；不要公開分享代碼。GET 不核准，POST 只能使用一次。|
|995c94e、7e01ce6|修補重複請求時限流未啟用問題，以及管理員月曆跨年查詢。|
|ee2f305、a03edb5|修正排程重新帶入未核實活動、過期快取、跨日床數與泰語星期。|
|f0be671|更新 CLAUDE、AGENT、PLAN、環境範本與 backlog。|
|cd04e65、d3cf2da|保留工作樹自動產生的本機 HANDOFF.md，納入忽略清單；提交第一輪完整報告及畫面證據。|
|ea42c1a|依業主指定的 Maps 商家頁集中資料至 src/lib/hostel.ts，修正 22 的地址與 44 的退房時間。保留未列出的商業規則。|

### 尚未結案

- 03 必須由業主提供已驗證信箱。正式 build 缺少 RESEND_FROM 會明確失敗。本機僅用 ci@example.com 作格式測試。05 在實際核對鎖盒、帳號及資料庫前不能宣告安全。06 的其餘風險見下表。
- 08–11、16–17、22、32 的保守處理請對照上表及老闆確認清單。法律條款與生效日、真實訂價、開放時間、帳號和實體服務均未自行定案。未修改正式資料或把日期全部延到明年。
- 15、25、36、42 已於第二階段完成。35 的開發工具問題不影響已驗證的正式 build。
- 06 全部依賴的 2 件 critical 都在 Vitest 間接使用的 tinypool 1.1.1，公告要求至少 2.1.2。跨主版不強制覆蓋。正式依賴 0 critical、3 high，可利用性見「第二階段修補」。

## 第二階段修補（2026-12-26）

處理不需業主決定的 06、15、25、36、42。僅本機提交，未推送、未部署、未寄信，也未動 PR #2。

> **部署順序：先套用 migration `0014_email_kind`，再部署程式。** 新程式讀寫 reservations.email_kind，欄位不存在時，所有寄信流程和每日清理的重寄都會失敗。migration 只新增 enum 與可為空的欄位，現行版本可在新結構上繼續運作。vercel.ts 沒有自動執行 migration。

|項目|提交|原因|修正|
|---|---|---|---|
|25|ce80e07|泰文星期文字不符已於 a03edb5 修正，餘下的 #418 是另一個時序問題。伺服器內容超過約 3 KB 會拆成延遲節點，泰文位元組較多，較常發生。延遲節點直接放在 HTML 元素下時，React 重播該元素卻未還原比對位置。實際位置為 main-content 與頁尾。Next 15.5.29 與 15.5.31 內建的 React 相同，沒有修補版可升。|main-content 內以具 key 的 Fragment 承接，頁尾改為 client component，沒有使用 suppressHydrationWarning。地球貼圖改為 WebP，桌面 2.79 MB 降為 0.72 MB，手機 0.74 MB 降為 0.29 MB。|
|42|81b2dc4|橫幅固定於底部，頁面沒有保留空間。|橫幅開啟時公布高度，頁面保留底部空間，焦點捲動停在橫幅上方，底部訂房列與首頁訂房按鈕上移，選完日期會捲到繼續按鈕。直接開啟已帶日期的網址時不自動捲動，按鈕仍可能在橫幅後，需捲動或以鍵盤移入。|
|36|ebe3082|翻頁只改畫面狀態，伺服器僅載入三個月。另發現查詢漏掉 pending_owner_approval，即每筆新訂單的初始狀態，所以當月已保留的床也顯示為空。|月份寫入網址，每頁載入該月資料，待核准訂單以 Pending 顯示。|
|06|0237a0a|間接依賴鎖在舊的修補版。|以 overrides 在現有主版內更新，正式依賴 high 由 25 降為 3。|
|15|3469b27|重寄依訂單狀態與決策時間猜測信件種類。|每次寄信記錄種類，重寄同一封。舊資料種類為空時不寄送，標為 stuck 並記錄 EMAIL_RETRY_KIND_UNKNOWN。訂單狀態已改變的舊通知也不再寄出。|

### 06 剩餘 3 件 high

|套件|公告|修補版|本站是否會執行到|
|---|---|---|---|
|zod 3.25.76|GHSA-mrhx-c7xc-m3w5|4.6.6|會。公開的訂房動作在限流前解析 bedIds，1.47 MB 測試輸入產生 490,001 筆錯誤並耗時 240 ms。已改為先檢查長度再檢查元素，同樣輸入只產生 1 筆。後台聊天的 messages 同樣處理。其他 schema 沒有陣列。|
|domutils 3.2.2|GHSA-42h4-gpjh-8xhf|4.1.0|不會。removeSubsets 由 css-select 等套件呼叫，本站的正式依賴沒有使用。|
|domutils 3.2.2|GHSA-67qx-9g9r-35qr|4.1.0|不會。getFeed 只在解析 RSS 或 Atom 時使用，html-to-text 僅處理本站自己的信件範本。|

sharp 改用 0.35，在 Next 15.5.29 宣告的 `^0.34.3 \|\| ^0.35.5` 範圍內。更新前自行以 next start 執行的公開圖片最佳化會用到舊版解碼器，已確認更新後仍正常輸出 AVIF。

與 PR #2 比較：engine.io、nanoid、socket.io-parser、sharp 已達或超過該 PR 的版本，Next 與 PostCSS 先前已更新。該 PR 的 ai 5、zod 4、vitest 4 為跨主版，未採用。它的清單沒有 browserslist、brace-expansion、source-map-js、ws，且會把 glob 由 13.0.6 降為 10.3.4、esbuild 由 0.25.12 降為 0.18.20，不宜直接合併。開發依賴的 2 件 critical（tinypool）仍須升級 Vitest 主版。

### 第二階段驗證

一次性本機 PostgreSQL 16，全部使用 CI 假值。migration 分別在空資料庫與含四筆舊訂單的資料庫套用成功，舊欄位內容不變，新欄位皆為空，重跑無變更。再以替身寄件器對真實 PostgreSQL 執行重寄，三筆種類不明的失敗通知都標為 stuck，只寄出一封種類明確的逾期通知。

|指令|實際輸出摘要|exit|
|---|---|---|
|pnpm typecheck|tsc --noEmit，無診斷|0|
|pnpm lint|✔ No ESLint warnings or errors|0|
|pnpm translate:check|✅ All 498 EN keys are present in TH and ZH|0|
|pnpm test:run|Test Files 37 passed (37) · Tests 366 passed (366)|0|
|pnpm build|✓ Generating static pages (68/68)|0|
|pnpm test:e2e（三專案各一個 worker 同時執行）|手機 Chrome 126 passed、桌面 Chrome 126 passed、手機 Safari 126 passed，合計 378，無失敗或重試|0|

第一次建置因下載 Google 字型失敗而中止，未改程式重跑即成功。正式建置仍依賴 Google Fonts 連線。

## 第一輪驗證紀錄

使用 Node 22 與 pnpm 10.34.10 完成修後檢查。系統 pnpm 11 初次 frozen 安裝回 ERR_PNPM_LOCKFILE_CONFIG_MISMATCH，改用 CI 的 pnpm 10，未更改基準 lockfile。基準最早的一輪瀏覽器測試中止後，改用 3c8e2b8 的獨立快照與自己的 .next 完整重跑。基準第一次編譯與初步檢查使用系統 Node 26，完整 E2E 及後續修補驗證採 CI 的 Node 22。

|命令|基準實際輸出|修後實際輸出|
|---|---|---|
|pnpm install --frozen-lockfile|Done in 4.5s using pnpm v10.34.10|Done in 21.2s using pnpm v10.34.10|
|pnpm typecheck|tsc --noEmit，exit 0|tsc --noEmit，exit 0|
|pnpm lint|✔ No ESLint warnings or errors|✔ No ESLint warnings or errors|
|pnpm translate:check|✅ All 492 EN keys are present in TH and ZH|✅ All 495 EN keys are present in TH and ZH|
|pnpm test:run|Test Files 23 passed (23) · Tests 270 passed (270)|Test Files 31 passed (31) · Tests 320 passed (320)|
|pnpm build|Export encountered an error on /admin/(protected)/calendar/page: /admin/calendar, exiting the build. exit 1|✓ Compiled successfully in 3.8min · ✓ Generating static pages (68/68)，exit 0|
|pnpm audit --json|critical 9 / high 50 / moderate 37 / low 6，exit 1|critical 2 / high 39 / moderate 21 / low 5，exit 1|
|pnpm audit --prod --json|未單獨跑正式相依|critical 0 / high 25 / moderate 14 / low 4，exit 1|
|pnpm test:e2e|Running 342 tests using 10 workers · 266 failed, 2 flaky, 74 passed (14.3m)|Chrome 4 workers · 28 failed, 200 passed (11.6m)；Safari 3 workers · 12 failed, 8 flaky, 94 passed (12.6m)；合計 40 failed, 8 flaky, 294 passed，兩組 exit 1|

### 瀏覽器複查

- 最新程式 a03edb5 另以 390×844、1366×844 載入英泰首頁、英文聯絡與住客登入、中文活動、泰文訂房、離線與後台登入，共 16 次回應 200，無整頁水平溢位。泰文星期差異已排除。英文桌面首頁及住客登入各一次 React #418，隨後兩輪重查英泰四頁共八次未重現。保留 25 待查。未做 Lighthouse 或模擬實際行動網路。
- 截圖可見[英文桌面首頁](site-audit-2026-12/released-en-1366.png)、[泰文手機訂房](site-audit-2026-12/released-th-book-390.png)、[中文手機活動](site-audit-2026-12/released-zh-events-390.png)和[本機登入後的後台月曆](site-audit-2026-12/admin-calendar.png)。後台截圖為修正跨年後的中間版本，使用測試資料。
- 基準開發伺服器在並行測試中出現 prerender-manifest.json 損毀。修後的開發模式初次重試同樣遇到此問題，已終止該次執行，改用分離的快照、埠和建置目錄。Chrome 採本機 production build，WebKit 會把本機 HTTP 升級至 HTTPS，故採預熱過的 Webpack 開發伺服器。版本、負載及伺服器模式不同，不能把通過數的差額全部算成已修正的缺陷。沒有修改測試的逾時、重試或驗收條件。
- 中間版 caffa5d Chrome 全跑為 28 failed、200 passed (10.4m)，22 個等待網路閒置逾時，6 個為導覽預期不符。完成 a03edb5 後另跑全套，Chrome 結果相同。Safari 12 項失敗分布為訂房 1、頁尾 1、導覽 6、頁面 3、行程 1，含頁面逾時、找不到元素及 URL 不符。暫存日誌 /tmp/unit2-906dda/ 下 baselineE2E、latestChrome、safariE2E、released-log、repeat-log 僅供本機查閱。

### 流程驗證

- 獨立測試資料庫實跑 Drizzle migration 與 seed，兩房各四床。另用臨時 Vitest 診斷程式配合真實 PostgreSQL 和替身寄件器，七晚一床共 2100，實際完成建立、預覽、核准、住客取消、拒絕和逾期釋放，逐案查驗床夜清空。九次寄件呼叫未對外送出。兩個正式回歸測試另外驗證 GET 只顯示表單、POST 核准或拒絕、第二次 POST 回 400。
- 本機實際簽發測試連結，admin login 307 /admin unit2_admin_token，guest login 307 /zh/guest/profile unit2_guest_token，登入後月曆及個人頁皆 200。重播兩者皆 307 且未發出新 cookie。外部 OAuth 僅測未設定及錯誤路徑。
- 三個排程缺憑證均 401。有測試憑證並封鎖外部網路時，housekeeping 釋出一筆，Places 207、events-flights 200（此時發現 40，後續以測試驗證無憑證時不再提供假資料）。不代表外部同步成功。SSE 第一次通知測試等待逾時，重測先確認 PostgreSQL LISTEN，再送本機 NOTIFY，取得 availability_reset、connected、availability_reset，兩晚各八床。過大區間 400。
- 以本機 production server 重查 robots、sitemap，兩者皆 200 並使用正式備援網址。三種語言 opengraph-image 皆為 200 image/png，offline、manifest 與 sw.js 均 200。未對正式站執行這些登入或資料操作。

## 商家資料更新後完整驗證（修復 E2E 前）

在 ea42c1a 重新執行。測試先驗出舊地址、商家資料、條款和 seed 不符。開發伺服器另發現頁尾首頁連結缺少 hostelName，補上回歸測試後修正。當時執行中的 Chrome 已中止（130），修正後完整重跑。以下為最後結果，未把局部重試合併進通過數。

|指令|實際輸出摘要|結束碼|
|---|---|---|
|pnpm install --frozen-lockfile|Done in 1.1s using pnpm v10.34.10|0|
|pnpm typecheck|tsc --noEmit|0|
|pnpm lint|✔ No ESLint warnings or errors|0|
|pnpm translate:check|✅ All 496 EN keys are present in TH and ZH|0|
|pnpm test:run|Test Files 32 passed (32) · Tests 327 passed (327)|0|
|pnpm build|✓ Compiled successfully in 11.2s · ✓ Generating static pages (68/68)|0|
|pnpm test:e2e --project=mobile-chrome --project=desktop-chrome --workers=5|29 failed · 3 flaky · 196 passed (12.5m)|1|
|pnpm test:e2e --project=mobile-safari --workers=3|21 failed · 5 flaky · 88 passed (13.1m)|1|
|pnpm audit --json|critical 2 / high 39 / moderate 21 / low 5|1|
|pnpm audit --prod --json|critical 0 / high 25 / moderate 14 / low 4|1|

- E2E 合計 342 項，284 passed、8 flaky、50 failed。Chrome 失敗分布為訂房 11、導覽 6、頁面 6、語系 4、頁尾 2。Safari 為活動 7、導覽 6、訂房 5、頁尾 1、頁面 1、行程 1。包含 networkidle 與 page.goto 30 秒逾時、找不到元素、樣式及 URL 不符，另有一筆追蹤檔 ZIP 格式錯誤。頁尾連結、版權年份在單一 mobile-chrome worker 原測試重跑為 2 passed (5.0s)。三個專案的 About page shows contact info 都通過。不能據此判定整站通過。日誌在 /tmp/unit2-906dda/ 的 verifiedChrome、mapsSafari 和 footerVerify。
- 另外在本機 127.0.0.1:56471 新建 unit2_maps_check，pnpm exec drizzle-kit migrate、pnpm exec tsx db/seed.ts 皆 exit 0，查詢兩房均回 Free Wi-Fi、Free parking。未更新線上資料。
- 本機 production build 三語、雙尺寸檢查首頁、位置、聯絡、關於、自助入住、共同工作區、FAQ、條款，48/48 回 200，頁尾首頁無障礙名稱、地址及電話正確，無未替換欄位或整頁水平溢位。6 個首頁 JSON-LD 與 6 個地圖 marker 座標一致，18 個位置、聯絡及關於頁面的連結均含正確 Place ID。外部地圖圖磚未載入。英文手機自助入住、泰文桌面位置和 FAQ 各出現一次 React #418，仍列 25 待追查。完整紀錄為 /tmp/unit2-906dda/verifiedproof-log。
- 最新畫面為[泰文手機地址](site-audit-2026-12/facts-th-390.png)、[英文桌面電話](site-audit-2026-12/facts-en-1366.png)及[簡中手機自助入住](site-audit-2026-12/facts-zh-390.png)。全部取自本機網站。
