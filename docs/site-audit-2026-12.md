# UNIT 2 網站稽核｜2026-12-26

基準 3c8e2b8。P0 會阻斷交易、危及住客或誤導到第三方，P1 影響信任、權限或主要流程，P2 影響使用體驗或維護，P3 屬後續改善。行號以基準版為準。fixed 僅指本機修補，正式站未更新。

共 43 項，P0 有 6 項、P1 有 20 項、P2 有 15 項、P3 有 2 項。已在本機修正 21 項，11 項需業主確認，11 項延後。跨多個問題的項目即使已修補一部分，仍以未完成狀態計算。上線前優先核實寄件人、正式網址、鎖盒與帳號安全，再驗證正式環境需要的服務設定。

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
|06|P0|package.json:62、pnpm-lock.yaml:1|pnpm 10 audit 102 筆（9 critical、50 high、37 moderate、6 low），Next 15.5.18 含圖片最佳化重大公告。PR #2 OPEN、MERGEABLE，共 18 項含 Next 15.5.29、AI 5、Zod 4，不能直接視為已修。|deferred|
|07|P1|src/emails/ReservationConfirmed.tsx:84,164|純文字指向不存在的 reservations 路由，實際為 confirmation。|fixed|
|08|P1|src/lib/reviews.ts:9、messages/en.json:621、ReviewsStrip.tsx:39|找不到六則署名評價的原文來源、授權或日期，提交 3f2a823 也不是證明。無 Places 快取時以真實住客口吻展示，TH/ZH 同樣英文。不能判定真偽。|needs owner|
|09|P1|src/lib/pricing.ts:106、book/page.tsx:132,235,430、messages/en.json:171,204、BookingRequestReceived.tsx:24、terms:71|伺服器七晚起每床每晚 300，一般 350，StickyBookBar 有折扣，兩個摘要、確認頁、通知信沒有完整說明，部分固定寫 350。|needs owner|
|10|P1|messages/en.json:337、ReservationConfirmed.tsx:148、refund:53、cancelReservation.ts:73|FAQ 三語承諾退訂金，確認信顯示已付 0；現金入住未預收。登入本人距入住至少 48 小時可自助取消，管理員例外。法務未涵蓋剛好 48 小時，承諾取消信但動作未寄。|needs owner|
|11|P1|vercel.ts:12、api/cron/housekeeping/route.ts:1、messages/en.json:203、BookingRequestReceived.tsx:19|文案 24h，條款及 TTL 48h，實際每天曼谷 10:00 才刪床夜，正常可近 72h，排程失敗更久，管理端仍可能核准過期單。|needs owner|
|12|P1|src/app/[locale]/guest/verify/page.tsx:22、admin/verify/page.tsx:14、src/server/guest-auth.ts:85、auth.ts:34|驗證頁在 Server Component 消耗單次 token 後嘗試寫 cookie，Next 限定在 Route Handler 或 Server Action 寫入。|fixed|
|13|P1|src/middleware.ts:39、next.config.ts:18、src/app/layout.tsx:68|後台被排除在 nonce middleware 外，預設 CSP 擋 Next 行內腳本，本機登入頁顯示 Application error；admin 缺 html/body 版型。|fixed|
|14|P1|src/app/api/owner-approval/[token]/route.ts:103、confirmReservation.ts:1|GET 直接核准、耗用 token，郵件預覽可能誤觸。內部確認函式標為 server action 卻未自行授權，應限伺服器呼叫。|fixed|
|15|P1|src/server/actions/updateReservationStatus.ts:54、email-tasks.ts:265|通用狀態更新略過釋床或配碼。失敗重寄只依取消狀態及決策時間猜測拒絕或逾期，可能寄錯通知。|deferred|
|16|P1|src/app/[locale]/events/page.tsx:20,276、page.tsx:506、db/seed.ts:155,299,342|空資料時自動推算下一年節日，農曆、每週及每日活動套固定日期，無來源且標 admin。快取可能多留一小時。基準 E2E 出現 thumb.wikimedia.org 未允許的圖片錯誤。|needs owner|
|17|P1|src/server/actions/createPendingReservation.ts:22,182、book/page.tsx:27|日期只驗格式與夜數，未擋過去或不存在日期。床號固定 1–8。未驗證信箱即更新既有住客姓名、性別等，既有測試明訂覆寫，需重訂身分合併規則。|needs owner|
|18|P1|src/sw.ts:30,85、api/calendar/booking/[code]/route.ts:36|離線策略未明確排除 guest、confirmation、私人日曆，ICS 路由有讀取姓名，但產出的 ICS 僅含代碼及行程，無姓名；共用裝置有殘留風險。|fixed|
|19|P1|src/app/[locale]/layout.tsx:112|102 個非首頁樣本（含登入）的 canonical 與語系連結回到首頁，可能合併索引；登入與個人頁應限制索引。|fixed|
|20|P2|messages/th.json:470–471、zh.json:470–471|活動、航班空狀態顯示翻譯標記，鍵名檢查沒有抓到。|fixed|
|21|P2|src/app/[locale]/{privacy,terms,cookies,refund}/page.tsx:14–21|四頁仍為 2025-05-01 英文版，泰中附翻譯中提示；日期較早不代表失效。|needs owner|
|22|P2|src/app/[locale]/page.tsx:37,94,352、contact/page.tsx:54、messages/th.json:93、db/seed.ts:94、tours/page.tsx:37|地址拼寫、IG 帳號不一致。首頁備援 499/599/799、seed 450/350/280、行程頁 1490/2190/1690，品項也不同。|needs owner|
|23|P2|src/middleware.ts:44、src/sw.ts:103|offline 被改寫為 /en/offline；sw.js、manifest、icons 也未排除，開發瀏覽器報 script behind a redirect。|fixed|
|24|P2|ReviewsStrip.tsx:10、events/page.tsx:290、cookies/page.tsx:48、tests/e2e/helpers.ts:10|完整 axe 的 108 個成功樣本都有對比違規，27 個標題跳級，6 個星等 ARIA 錯誤，6 個捲動區不能鍵盤操作。既有測試停用對比且僅查 critical。|deferred|
|25|P2|src/app/[locale]/page.tsx:740、book/page.tsx:38|TH 首頁及訂房兩種尺寸共 4 次 React #418。強制載入延遲圖的 zh 首頁資源最大 3,540,320 bytes，不代表首屏或實際 LCP。|deferred|
|26|P2|CLAUDE.md:66,156、AGENT.md:28、PLAN.md:5、docs/v1.1-backlog.md:10、.env.example:17、.github/workflows/verify.yml:71|Stripe、測試工具、排程、翻譯、功能清單過時；verify 無 Lighthouse 或 build。CI 只裝 Chromium 卻含 WebKit。pnpm 11 忽略 overrides 導致 frozen 安裝失敗。|fixed|
|27|P3|src/app/api/admin/chat/route.ts:82|[Anthropic 模型表](https://platform.claude.com/docs/en/models/haiku-4-5/overview)仍列 claude-haiku-4-5-20251001，[退役清單](https://platform.claude.com/docs/en/about-claude/model-deprecations)未見停用證據，保留現有版本；未測帳戶權限。|deferred|
|28|P3|docs/v1.1-backlog.md:5、PLAN.md:13|團體訂房、多幣別、行程結帳、繁中、改版與跨主版升級另案。|deferred|
|29|P1|src/app/admin/(protected)/calendar/page.tsx:9|12 月傳 2026-13-31 到 PostgreSQL，1 月也會算出第 0 月。改用 UTC 年月進位，測試跨年與閏年。|fixed|
|30|P1|src/lib/ratelimit.ts:42|缺少 Upstash 時第一次拒絕，第二次回傳 success=true。回歸測試證實，修後兩次均拒絕。|fixed|
|31|P1|src/app/api/owner-approval/[token]/route.ts:200|郵件拒絕路徑只改狀態，未釋出唯一床夜。合併至後台共用交易並驗證床夜清空。|fixed|
|32|P2|src/server/auth.ts:14、admin/login/LoginForm.tsx:18、src/emails/AdminMagicLink.tsx:23、cookies/page.tsx:76|後台連結實際 15 分鐘，畫面及信件原稱 24 小時，已修正。法律頁仍稱後台 cookie 24 小時，實作為 30 天，待審。|needs owner|
|33|P1|src/app/api/admin/chat/route.ts:27|提示詞仍教店員退訂金且只列 350。已改述目前現金流程與週價，保留模型。|fixed|
|34|P2|src/app/[locale]/book/page.tsx:149、tests/e2e/booking-flow.spec.ts:19|原本僅羅馬數字，沒有宣告步驟變更。已加翻譯、aria-live 和 aria-current。|fixed|
|35|P2|package.json:6、src/app/[locale]/layout.tsx:6|Turbopack 基準高併發時 prerender-manifest.json 損毀，更新後開發模式遇到 Google 字型模組解析錯誤。獨立以 Webpack 重跑，保留預設開發指令。|deferred|
|36|P2|src/components/admin/CalendarGrid.tsx:64、src/app/admin/(protected)/calendar/page.tsx:25|伺服器只取前後各一個月，元件可繼續翻頁，超出範圍的空白不代表有空床。|deferred|
|37|P1|src/app/api/availability/stream/route.ts:91|日期範圍無上限，建立每床每日矩陣可能耗盡資源。加上 366 日保護，現行訂房仍限 30 晚。|fixed|
|38|P1|src/components/marketing/AvailabilitySection.tsx:34|一床有任一晚可用就被列為整段可訂。改計每晚都可用的床，測試含缺夜與部分已訂。|fixed|
|39|P2|src/components/booking/DateRangePicker.tsx:23,78、NavAvailabilityDot.tsx:7|UTC 午夜與住宿地日期相差七小時。泰語星期一伺服器與瀏覽器分別顯示「จั」及「จ.」，造成文字不符。統一曼谷日界及三語星期標籤。|fixed|
|40|P1|src/lib/google-events.ts:159、events/page.tsx:23,35|停用第三方網路後，本機排程仍寫入五筆 static- 節慶。已停用此來源、排除舊快取推算資料，並檢查快取活動與航班過期時間。既有人工種入的 admin 資料仍待老闆逐筆核對。|fixed|
|41|P2|src/components/marketing/HeroBookCta.tsx:24、src/components/booking/StickyBookBar.tsx:62|React 開發模式警告 inert 空字串會被視為 false。需再驗證隱藏 CTA 的焦點和鍵盤行為。|deferred|
|42|P2|src/components/legal/CookieConsentBanner.tsx:52、book/page.tsx:149|390×844 首訪泰文訂房頁 Cookie 橫幅遮住部分繼續按鈕。可先選擇同意或拒絕。應檢查底部留白及鍵盤焦點。|deferred|
|43|P2|tests/e2e/booking-flow.spec.ts:34、i18n.spec.ts:27、pages.spec.ts:71、navigation.spec.ts:61,94,103|公開頁含長連線，等待 networkidle 逾時。SiteNav.tsx:34 等到捲動 2.8 倍視窗高度才變色，測試只捲 100 px。NavMobile.tsx:149 的序號進入連結名稱，實查文字 04Tours，精確名稱 Tours 匹配零項，測試在 Escape 前失敗。需保留原驗收意圖，改檢查實際可操作狀態及導覽語意。|deferred|

## 需要老闆確認

- **網域與寄信（01–03）** 正式公開網址目前輸出 localhost:3001，預設採 https://annhostelinayutthaya.vercel.app 。請確認 Vercel 正式環境 NEXT_PUBLIC_URL、Google 回呼 /api/auth/google/callback、Resend 已驗證寄件信箱 RESEND_FROM、管理收件信箱與回覆地址 unittwo.ayu@gmail.com。先前已寄失效連結需重發。
- **入住安全（05、17、18）** 核對正式資料的床號、每床鎖盒、密碼是否已輪替、多人入住指示及 14:00 後取碼方式。自助入住頁 messages/en.json:537 寫六碼、提前一天寄信，條款第 5 節寫確認信，系統只在頁面揭露。確認是否允許未驗證訂房覆寫歷史資料及私人頁可見範圍。
- **金額與時限（09–11、15）** 請核定一般 350、七晚起 300、現金無預付、回覆 24h 或 48h、保留釋出時間、取消 48h 邊界、取消通知、22:00 未到店處理及是否提高排程頻率。條款與退款頁待核稿。
- **地址和設施（22）** 首頁 JSON-LD 與聯絡頁採 77/5 Ho Rattanachai 13000，CLAUDE 寫 Ratthanachai，泰文首頁與聯絡頁不同。請核對門牌、地圖 14.3570/100.5777、+66 990022486、WhatsApp、IG 的 unit2hostelayutthaya、unit2hostel.ayutthaya 或 src/lib/nav.ts:49 的 unit2_hostel_ayutthaya、Facebook 的 61586497850461 或 Unit2HostelAyutthaya。seed 與首頁均為男女各四床，入住 14:00、退房 12:00；「唯一」、套房衛浴、Wi-Fi、步行距離與行程各組價格需要實證。
- **內容授權（08、16、21）** 請提供六則評論原始來源與刊登同意、Google Place ID、正式活動排期及票價，並確認四份法律文件生效日與泰中譯文。未直接查正式資料庫，不能確認其中是否留有 seed 資料。
- **營業與隱私（21、22、32）** messages/en.json 的共同工作區每小時 69 THB，週一到六 09:00–20:00，櫃台 09:00–21:00，自助入住全天，支援頁稱 15 分鐘內回覆。請確認時段、日票及回覆時間。核對後台 cookie 應採 24 小時或 30 天及應修改的法務版本。
- **正式設定（03、06、30）** 確認正式 Upstash URL 與 token、Neon 連線容量及是否已有服務金鑰。不要將金鑰寫進報告。基準和修補後均未讀取主工作樹的設定。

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

### 尚未結案

- 03 必須由業主提供已驗證信箱。正式 build 缺少 RESEND_FROM 會明確失敗。本機僅用 ci@example.com 作格式測試。05 在實際核對鎖盒、帳號及資料庫前不能宣告安全。06 的其餘風險見下表。
- 08–11、16–17、22、32 的保守處理請對照上表及老闆確認清單。法律條款與生效日、真實訂價、開放時間、帳號和實體服務均未自行定案。未修改正式資料或把日期全部延到明年。
- 15 已把後台核准與取消導回既有動作，但通知重試需要持久化通知種類以免猜錯，另案設計 schema 及 Drizzle Kit migration。36 翻頁超出資料範圍可能誤判，需另做跨月份查詢。35 的開發工具問題不影響已驗證的正式 build。
- 06 全部依賴的 2 件 critical 都在 Vitest 間接使用的 tinypool 1.1.1，公告要求至少 2.1.2。跨主版不強制覆蓋。正式依賴 0 critical，但仍有 25 high，含 sharp、engine.io、nanoid 等，應追蹤相依套件的相容更新。這次未評估每則公告在此部署的可利用性。

## 驗證紀錄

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
