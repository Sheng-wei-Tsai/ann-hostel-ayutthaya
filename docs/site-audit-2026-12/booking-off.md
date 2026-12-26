# 關閉線上訂房的上線設定

`ONLINE_BOOKING_ENABLED` 只有值完全等於 `true` 才開啟。未設定時 /book 改為 WhatsApp 與電話聯絡頁，伺服器在寫入資料庫或寄信前拒絕訂房，`RESEND_FROM` 可以不設定。

畫面（390×844）：[英文](booking-off-en-390.png)、[泰文](booking-off-th-390.png)、[簡中](booking-off-zh-390.png)

## 上線前要知道

- 沒有 `RESEND_FROM` 時，後台信箱登入不能用。屋主只能用 Google 登入，正式環境必須已設定 `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET`，否則沒有人能進後台。
- 透過 WhatsApp 或電話接的訂房不會自動進系統。屋主要在後台把床位設為封鎖，首頁的即時床位才會正確。
- 取得已驗證的寄件地址後，設定 `RESEND_FROM` 和 `ONLINE_BOOKING_ENABLED=true` 再重新部署，即可恢復線上訂房。

## 法律頁面與現況的衝突（未修改，待屋主決定）

- `/terms` 第 1 節：在網站送出訂房申請、保留床位 48 小時、核准或逾時以電子郵件通知。
- `/terms` 第 3 節：核准前的保留會在 48 小時後自動失效。
- `/terms` 第 4 節：拒絕時會寄出電子郵件。
- `/terms` 第 5 節：密碼箱密碼隨確認信寄出。
- `/refund`：取消確認和拒絕通知以電子郵件寄出。
- `/privacy`：寄送訂房確認與密碼、以 Resend 寄信、以電子郵件通知重大變更。

## 未更動的回覆時間說法

以下原有文案承諾回覆時間，不屬於線上訂房或等信，因此保留。WhatsApp 現在是主要訂房管道，請屋主確認能否做到。

- `contact.subtitle`：營業時間內幾小時內回覆。
- `about.contact.subtitle`：幾小時內回覆。
- `selfCheckin.helpBody`：通常 15 分鐘內回覆。
