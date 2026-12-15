# 新竹 3D 城市迷宮 (Hsinchu 3D City Maze)

這是一個以新竹市為背景，由真實 OSM 數據驅動的 3D 城市探索遊戲。支援手機與 PC 跨平台操作，具備單機探索與多人連線模式。

## 快速啟動

### 1. 本地開發環境 (需開啟 2-3 個終端機)

若要進行完整的本地多人開發測試，請分別開啟多個終端機視窗執行以下指令：

**終端機 A：啟動前端 (Vite)**
```bash
# 提供網頁前端內容
npm run dev
```
前端運行於 5173 埠。存取地址：http://localhost:5173。

**終端機 B：啟動後端 (多人遊戲伺服器)**
```bash
# 負責處理玩家位置與通訊同步
node server.js
```
預設監聽 8888 埠。

**終端機 C：啟動模擬機器人 (選配)**
```bash
# 生成智慧導航機器人進行壓力測試
node scripts/simulate_bots.js
```
依據設定檔生成指定數量的智慧導航機器人。

---

## 遠端部署與線上遊玩

### 1. 快速部署到 GitHub Pages
如果您修改了地圖資料（如 landmarks.json）或程式碼，只需在專案根目錄執行以下指令即可完成線上更新：
```bash
npm run deploy
```
該指令會自動完成打包、清理並將 dist/ 內容推送到 gh-pages 分支。

### 2. 線上遊玩模式 (Single vs. Multi)
*   單人模式 (預設)：直接造訪 https://chihhsiangchien.github.io/hsinchu-maze-3d/。系統偵測到 GitHub 環境且無參數時，會自動關閉連線模組以避免報錯。
*   多人模式 (手動指定)：若要讓遠端玩家連回您的伺服器，請在網址後加上 server 參數：
    https://chihhsiangchien.github.io/hsinchu-maze-3d/?server=您的公網IP

> 重要提示：若要在 HTTPS (GitHub) 下連線到不具備 SSL 的 HTTP 伺服器，請在瀏覽器網址列左側點擊「鎖頭/網站設定」，將「不安全的內容 (Insecure content)」設為「允許」。

---

## 中央設定化系統 (settings.json)
修改 public/data/settings.json 即可同步更新全系統：
*   origin: 地圖投影原點 [緯度, 經度]。
*   spawn: 玩家與機器人出生點 [緯度, 經度]。
*   serverHost: 預設伺服器位址 (如 localhost)。
*   serverPort: 伺服器通訊埠口 (預設 8888)。
*   botCount: 測試機器人數量。
*   treeCount: 環境樹木生成總數。
*   fogDistance: 迷霧能見度（影響遠景渲染效能）。

---

## 遊戲操作與設計

### 玩家模式 (Player Mode)
*   視覺設計：採用簡約可愛的「浮空頭像」設計，移除身體以優化效能。
*   水汪汪大眼：角色具備層次感的眼白與黑瞳，眼距寬大呆萌。
*   動態標籤：姓名標籤位於頭頂 4.5 米高處，隨距離自動縮放並補償高度，確保遠處亦可辨識。
*   視距剔除：僅渲染周邊 600 米內的隊友，極大化行動裝置運算效能。

### 管理員模式 (Admin Mode)
*   上帝視角：完全隱身，不受地圖邊界限制，具備 4000 米超遠視距。
*   相機鎖定：強制限制視角於地平面以上，防止穿透地底。
*   N 鍵指北：按鍵盤 N 鍵快速重設為正北朝前，同時保留當前縮放與仰角。
*   智慧召喚：傳送功能支援「馬路吸附」，自動將玩家安置於最近的街道。
*   雷達系統：專屬的亮黃色發光環與高空定位柱，追蹤目標時變更為電光粉紅。

### 操作方式
*   電腦 (PC)：W/A/S/D 或方向鍵移動，滑鼠拖曳旋轉視角。
*   手機 (Touch)：右下角搖桿移動，左下角感應區旋轉視角。
*   管理員：在網址加入 ?admin=true 進入上帝視角，具備管理員監控面板。

---

## 開發技術備註
*   座標格式：landmarks.json 與 settings.json 均已統一支援 Google Maps 格式：[緯度, 經度]。
*   旋轉邏輯：地標使用角度量 (Degrees) 單位，以北方為 0 度，順時針方向增加。
    *   0: 北方 (-Z)
    *   90: 東方 (+X)
    *   180: 南方 (+Z)
    *   270: 西方 (-X)
    *   方位範例：東北 (45)、西北 (315)、東南 (135)、西南 (225)。
*   效能優化：內建網路節流 (15Hz)、UI 更新防抖與自動記憶體釋放機制。

---

## 光華國中校園整合（實心外觀版）

出生點旁的光華國中已換成真實校園 3D 模型（方案 B：實心外觀版）：

*   模型：`public/models/guanghua_campus_solid.glb`，Blender 程序化建模匯出，
    只含校園本體（不含周邊街廓），依材質合併 mesh。建築輪廓來自
    OpenStreetMap（© OpenStreetMap contributors, ODbL）；綜合大樓與警衛室為
    簡老師 2014 年自製 SketchUp 模型（含照片貼圖）；樹木依教育部校園樹木
    資訊平臺座標種植。
*   座標：校園模型以校地中心 (24.81864, 120.97328) 為原點、1:1 公尺，
    平移至迷宮座標約 (230, 0, -1960)，不旋轉；校門對齊出生點與
    landmarks 的「光華國中」地標。整合程式在 `src/core/GuanghuaCampus.js`。
*   玩法：校門伸縮門為開啟狀態（菱形格收縮在東側柵欄機旁），可從校門
    走入校園，操場、光華園、校園地面可走，忠孝樓穿堂可穿越；建築與圍牆
    有碰撞（`public/data/campus_collision.json`，圓形推擠滑動），不可穿牆。
    校地內的 OSM 灰色方塊建築以 `public/data/campus_buildings_exclude.json`
    在程式過濾移除（不改 buildings.json 原始資料）；隨機樹不撒進校地。
*   載入：玩家靠近校園 2500m 內才載入 GLB（非阻擋，失敗不影響遊戲），
    超過 2500m 隱藏；管理員模式恆顯示。
*   限制：實心版不可進教室（室內空間為遊戲簡化、與實際不同，不入此版；
    忠孝樓穿堂為實際構造，兩版都開口可穿越）。
    想進教室玩，請到《光華國中史萊姆大作戰》：
    https://chihhsiangchien.github.io/guanghua-campus-game/

---
Map Data © OpenStreetMap contributors.
