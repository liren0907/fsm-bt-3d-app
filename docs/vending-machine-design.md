# 自動販賣機 — 3D FSM Editor 詳細設計文檔

> 本文件是 [`3d-fsm-editor-plan.md`](./3d-fsm-editor-plan.md) 的伴生文檔。
> 前者談「**怎麼蓋編輯器**」，本文談「**蓋來裝什麼 + 使用者會看到什麼**」。
> 以**自動販賣機**作為貫穿全文的範例，把資料模型、跨層連線、維度切換、UX 流程全部具象化。

---

## §1 為什麼選自動販賣機

自動販賣機是這個編輯器的「Hello World」級範例，原因有三：

1. **天然的三層抽象**
   - 硬體（投幣器、按鍵、馬達、感測器）
   - 邏輯（交易狀態：收錢 → 選貨 → 出貨 → 完成）
   - 體驗（使用者看到的：歡迎 → 選擇 → 感謝）
   這三層恰好對應 hierarchical layers 的核心概念，不需要為了示範而硬湊。

2. **狀態有限但夠複雜**
   每層約 5–8 個狀態，總計約 20 個節點 + 跨層連線，足以展示所有功能但不會壓垮 MVP。

3. **明顯的 happy path + 錯誤路徑**
   - Happy path：投幣 → 選貨 → 出貨 → 感謝
   - 錯誤路徑：投幣失敗、商品缺貨、出貨卡住、退款
   兩條路徑都存在 → 可以用來示範「故障視角」與「劇本播放」。

4. **每個人都用過**
   不需要花篇幅解釋業務邏輯，讀者瞬間就懂。

---

## §2 自動販賣機 — 三層 FSM 規格

### Layer 0：硬體控制層（Hardware Control Layer）

**位置**：`z = 0`（最底層）
**特性**：以**並行子狀態機**表達 — 各個硬體同時運作，互不阻塞。
**節點數**：14 個狀態（分散在 4 個並行區域）

#### 區域 1：投幣器 (CoinAcceptor)
| 狀態 | 進入條件 | 離開條件 |
|---|---|---|
| `Idle`（initial） | 系統啟動 | 偵測到硬幣插入 |
| `Inserted` | 硬幣機械開關觸發 | 開始驗證 |
| `Validating` | 進入驗證程序 | 驗證完成（接受或拒絕） |
| `Accepted` | 硬幣面額有效 | 上報金額後回 `Idle` |
| `Rejected` | 硬幣無效或卡住 | 退幣後回 `Idle` |

#### 區域 2：按鍵面板 (ButtonPanel)
| 狀態 | 進入條件 | 離開條件 |
|---|---|---|
| `Idle`（initial） | 系統啟動 | 任一按鍵被按下 |
| `Pressed` | 按鍵電平變化 | 按鍵釋放 + 上報 button-id |

#### 區域 3：出貨馬達 (DispenserMotor)
| 狀態 | 進入條件 | 離開條件 |
|---|---|---|
| `Idle`（initial） | 系統啟動 | 收到 `dispense(slot)` 命令 |
| `Rotating` | 馬達通電 | 計圈數完成 / 偵測卡住 |
| `Stopped` | 計圈數達標 | 自動回 `Idle` 並上報完成 |
| `Jammed` | 過電流偵測 | 需要外部 reset |

#### 區域 4：商品庫存感測器 (InventorySensor)
| 狀態 | 進入條件 | 離開條件 |
|---|---|---|
| `Available`（initial） | 商品在槽位 | 偵測不到商品 |
| `Empty` | 紅外感測器無回應 | 補貨後回 `Available` |

---

### Layer 1：交易邏輯層（Transaction Logic Layer）

**位置**：`z = 100`（中間層）
**特性**：單一線性狀態機，聚合 Layer 0 的硬體事件，做決策。
**節點數**：8 個狀態

| 狀態 | 進入條件 | 離開條件 | 備註 |
|---|---|---|---|
| `Idle`（initial） | 系統啟動 / 上一筆完成 | 收到第一筆 `coin-accepted` | 待機 |
| `CollectingMoney` | 第一枚硬幣被接受 | 累計金額 ≥ 任一商品價格 | 持續累計 |
| `AwaitingSelection` | 金額足夠 | 收到 `button-pressed(slot)` | 顯示「請選擇」 |
| `Validating` | 使用者按了按鍵 | 庫存檢查完成 | 短暫狀態 |
| `Dispensing` | 庫存有貨 | 收到 `motor-stopped` | **composite** — 展開即 Layer 0 的馬達+感測器協同 |
| `Refunding` | 取消 / 庫存不足 | 退幣完成 | 退所有累積金額 |
| `Error` | 收到 `motor-jammed` | 維修人員 reset | 終止狀態（需人工） |
| `Completed`（final） | 出貨成功 | 自動回 `Idle` | 短暫狀態，僅作為事件節點 |

#### 主要 transition

| From | Event | Guard | To |
|---|---|---|---|
| `Idle` | `coin-accepted` | — | `CollectingMoney` |
| `CollectingMoney` | `coin-accepted` | `total < maxPrice` | `CollectingMoney` (self) |
| `CollectingMoney` | `coin-accepted` | `total ≥ minPrice` | `AwaitingSelection` |
| `AwaitingSelection` | `button-pressed` | — | `Validating` |
| `AwaitingSelection` | `cancel` | — | `Refunding` |
| `Validating` | `inventory-ok` | `total ≥ price` | `Dispensing` |
| `Validating` | `inventory-empty` | — | `Refunding` |
| `Validating` | `insufficient-funds` | — | `AwaitingSelection` |
| `Dispensing` | `motor-stopped` | — | `Completed` |
| `Dispensing` | `motor-jammed` | — | `Error` |
| `Refunding` | `refund-done` | — | `Idle` |
| `Completed` | `auto` | — | `Idle` |

---

### Layer 2：使用者體驗層（UX Layer）

**位置**：`z = 200`（最上層）
**特性**：面向使用者的抽象視角 — 每個狀態對應螢幕上一個畫面。
**節點數**：6 個狀態

| 狀態 | 顯示內容 | 觸發來源 |
|---|---|---|
| `Welcome`（initial） | 待機畫面、廣告輪播 | 系統啟動 |
| `Browsing` | 商品清單 + 價格 | 偵測到使用者接近 |
| `Paying` | 「請投幣」+ 已投入金額 | L1 進入 `CollectingMoney` |
| `Selecting` | 「請選擇商品」+ 高亮可購買商品 | L1 進入 `AwaitingSelection` |
| `Thanks` | 「感謝惠顧」+ 出貨提示 | L1 進入 `Completed` |
| `Sorry` | 「退款中 / 故障，請洽服務人員」 | L1 進入 `Refunding` 或 `Error` |

UX 層大部分狀態是被動的 — 它們是 L1 狀態的「鏡像投影」。這也是為什麼它們之間的跨層連線類型叫做 `projection`（見 §3）。

---

## §3 跨層連線目錄（CrossEdge Catalog）

每條跨層連線都帶有**類型**，類型決定視覺呈現：

| 類型 | 視覺 | 意義 |
|---|---|---|
| `report-up` | 藍色，粒子由下往上流動 | 下層硬體事件回報給上層邏輯 |
| `command-down` | 橙色，粒子由上往下流動 | 上層邏輯命令下層硬體執行 |
| `projection` | 灰白色虛線，雙向呼吸光 | 上層 UX 對下層邏輯狀態的鏡像反映 |

### 完整連線清單

| # | From | → To | 類型 | 觸發語意 |
|---|---|---|---|---|
| 1 | `L0.CoinAcceptor.Accepted` | `L1.CollectingMoney` | report-up | 硬體：「我收到一枚有效硬幣」 |
| 2 | `L0.CoinAcceptor.Rejected` | `L2.Sorry` | report-up | 硬體：「硬幣被退」→ 直接通知 UX 顯示提示 |
| 3 | `L0.ButtonPanel.Pressed` | `L1.AwaitingSelection` | report-up | 硬體：「使用者按了按鍵 N」 |
| 4 | `L0.InventorySensor.Empty` | `L1.Validating` | report-up | 硬體：「該槽位空了」 |
| 5 | `L1.Dispensing` | `L0.DispenserMotor.Idle` | command-down | 邏輯：「啟動 N 號槽位的馬達」 |
| 6 | `L0.DispenserMotor.Stopped` | `L1.Dispensing` | report-up | 硬體：「出貨完成」 |
| 7 | `L0.DispenserMotor.Jammed` | `L1.Error` | report-up | 硬體：「馬達卡住」 |
| 8 | `L1.Idle` | `L2.Welcome` | projection | UX 鏡像：邏輯閒置 → 顯示歡迎 |
| 9 | `L1.CollectingMoney` | `L2.Paying` | projection | UX 鏡像：收錢中 → 顯示金額 |
| 10 | `L1.AwaitingSelection` | `L2.Selecting` | projection | UX 鏡像：等選擇 → 顯示選擇畫面 |
| 11 | `L1.Completed` | `L2.Thanks` | projection | UX 鏡像：完成 → 顯示感謝 |
| 12 | `L1.Refunding` | `L2.Sorry` | projection | UX 鏡像：退款 → 顯示退款訊息 |
| 13 | `L1.Error` | `L2.Sorry` | projection | UX 鏡像：故障 → 顯示故障訊息 |

### 為什麼要這樣分類

- **報告 vs 命令的非對稱性**：自動販賣機是一個「上層下命令、下層回報」的典型分散式系統，這個分類讓使用者瞬間看出資訊流方向。
- **Projection 自成一類**：UX 層幾乎不發出命令，它只是反映 L1 的當前狀態。把它跟主動的 command/report 區分開，可以避免視覺雜訊。

---

## §4 維度切換規格（Dimension Switching Spec）

### 核心設計原則

> **同一份底層資料（節點 + 邊），用不同的「投影」與「視覺規則」呈現。**

維度切換不是「載入不同檔案」，而是「對同一份資料套不同的鏡頭」。實作上：

```typescript
interface StateNode {
  id: string;
  label: string;
  layerId: string;
  // 每個維度有自己的位置投影
  projections: {
    A_event: { x: number; y: number };
    B_data: { x: number; y: number };
    C_time: { x: number; y: number };
    D_failure: { x: number; y: number };  // 通常 = A_event
  };
  // 每個維度可標記是否屬於「主角」
  emphasis: Record<Dimension, 'primary' | 'secondary' | 'dimmed'>;
}

interface Transition {
  id: string;
  from: string; to: string;
  // 不同維度下的標籤與可見度
  labelByDimension: Partial<Record<Dimension, string>>;
  visibleIn: Dimension[];  // 例如資料流維度可能藏掉純事件邊
}
```

### 四個維度

#### Dimension A：事件驅動視角（Event-Driven View）— 預設

- **這是什麼**：經典的 FSM 圖。節點 = 狀態，邊 = transition。
- **邊的標籤**：event 名稱（例：`coin-accepted`、`motor-stopped`）
- **佈局演算法**：`dagre` 有向圖佈局（層次化、最少交叉）
- **跨層邊**：全部顯示，依類型上色
- **視覺強調**：所有節點等權重
- **使用情境**：「我想看清楚哪些事件會觸發狀態轉移」

#### Dimension B：資料流視角（Data Flow View）

- **這是什麼**：保留同一批節點，但邊改成「資料/物理實體的移動路徑」。
- **三種資料流**（用三種顏色區分）：
  - 💰 **金錢流（綠色）**：`CoinAcceptor → CashSafe → ChangeReturn`
  - 📦 **商品流（橙色）**：`Inventory → DispenserMotor → ProductTray`
  - 📡 **訊號流（藍色）**：`Sensors → Controller → Display`
- **節點重新角色化**：
  - 部分原本的「狀態」節點變成「資料中繼點」
  - 例如 `CoinAcceptor.Accepted` 在這個維度下扮演「金錢入口」
- **佈局**：以資料源（左側）→ 處理（中間）→ 出口（右側）的左右流式佈局
- **跨層邊**：通常只顯示 command/report，projection 隱藏
- **使用情境**：「我想看清楚錢和商品實際在系統中怎麼流動」

> 註：MVP 階段資料流可以是「概念性」而非完全自動推導 —
> 部分資料流邊允許在範例 JSON 裡手寫（屬於 sample 資料的一部分）。

#### Dimension C：時序播放視角（Temporal / Playback View）

- **這是什麼**：節點不再依拓樸佈局，而是排在一條**時間軸**上。
- **動態維度**：這個維度有播放控制列（▶ ⏸ ⏹ ⏪ ⏩）。
- **劇本（Scenario）**：一個 JSON 檔，描述「事件序列 + 時間戳」。
  ```json
  {
    "name": "happy-path",
    "events": [
      { "t": 0,    "fire": "coin-accepted",  "amount": 10 },
      { "t": 800,  "fire": "coin-accepted",  "amount": 10 },
      { "t": 1500, "fire": "button-pressed", "slot": "A1" },
      { "t": 1700, "fire": "inventory-ok" },
      { "t": 1900, "fire": "motor-stopped" }
    ]
  }
  ```
- **視覺**：
  - 節點水平排列在時間軸上，依「進入時間」決定 x 座標
  - 同一狀態被多次進入時，產生分裂節點（例如 `CollectingMoney` 投兩次硬幣會出現兩次）
  - 播放時當前活躍節點發光
  - 已過去的節點半透明
  - 未來的節點預先顯示但暗色
- **佈局演算法**：x = `event.t / scale`，y = `node.layerId * layerHeight`
- **使用情境**：「我想實際看一筆交易從頭到尾怎麼跑」

#### Dimension D：故障視角（Failure Mode View）

- **這是什麼**：對 Dimension A 套用「故障濾鏡」。
- **節點佈局**：與 A 完全相同
- **強調規則**：
  - 所有錯誤路徑相關節點：紅色發光、不透明度 100%
    - `Rejected`、`Jammed`、`Empty`、`Refunding`、`Error`、`Sorry`
  - 通往錯誤的 transition：紅色粗線
  - 其他節點與邊：灰色、不透明度 30%
- **跨層邊**：只顯示有錯誤語意的（`motor-jammed`、`inventory-empty` 等）
- **使用情境**：「我想審查所有可能出錯的地方與恢復路徑」

### 切換 UX

右上角有維度選擇器：

```
┌─────────────────────────┐
│  [A]  [B]  [C]  [D]    │
│  事件 資料 時序 故障    │
└─────────────────────────┘
```

或快捷鍵 `1` / `2` / `3` / `4`。

切換動畫（總時長約 800ms）：
1. **0–200ms**：相機 dolly-out（拉遠 1.3 倍），全場景輕微 fade
2. **200–600ms**：節點同時做兩件事
   - 位置：tween 從舊 projection 到新 projection
   - 視覺強調：emphasis 等級 lerp
   - 邊：路徑 morph（用 cubic bezier 控制點插值）
3. **600–800ms**：相機 dolly-in 並繞 Y 軸轉到該維度的「正面」角度
   - A：正面 (Z 軸正向)
   - B：左前 45°
   - C：俯視 60°（看到時間軸延伸）
   - D：與 A 相同，但相機略略震一下表達「警報感」

實作工具：
- 節點位置 tween：`@threlte/extras` 的 `<Tween>` 或自寫 lerp loop
- 相機動畫：`@threlte/extras` 的 `<TransformControls>` + 手動 tween
- Bezier morph：直接內插控制點即可，不需要外部函式庫

---

## §5 Composite State 展開互動

### 設計原則：**z 軸下墜**

點擊一個 composite 節點時，該節點不是「在原地炸開」，而是「**掉下去**」變成下一層的內容。這符合 hierarchical 立體感，也讓使用者理解「composite = 一個被收摺的子層」。

### 以 `L1.Dispensing` 為例

**收合狀態（預設）**：
```
Layer 1:    ●──→●──→[Dispensing]──→●  ← 一個普通節點，但有四角標記表示「可展開」
```

**點擊後動畫（約 1200ms）**：
1. 相機 dolly-in 對準 `Dispensing` 節點
2. 該節點外框「裂開」並向 z 軸負方向下墜
3. 下墜過程中分裂成 Layer 0 中跟出貨相關的 4 個子狀態：
   - `DispenserMotor.Idle`
   - `DispenserMotor.Rotating`
   - `DispenserMotor.Stopped`
   - `InventorySensor.Available`
4. 這 4 個子狀態落定在 Layer 0 的子集區域，並自動連線
5. 相機停在介於 L0 和 L1 之間，可以同時看到「父節點外框（半透明）」和「展開的子節點」

**收合互動**：
- 點擊任意空白處 → 子節點重新「飄起」聚合回 Dispensing 節點
- 或點父節點外框上的 `[×]` 圖示
- 或快捷鍵 `Esc`

### 資料模型對應

```typescript
interface StateNode {
  // ...
  type: 'initial' | 'normal' | 'final' | 'composite';
  childLayerId?: string;  // composite 時指向子層
  childStateIds?: string[];  // composite 時指向哪些子狀態屬於它
}
```

`Dispensing.childLayerId = "layer_0_hardware"` 且 `childStateIds = ["motor_idle", "motor_rotating", "motor_stopped", "inventory_available"]`。

---

## §6 編輯器使用情境（User Stories）

打開編輯器時，預設載入 `vending-machine.fsm.json`。使用者看到三層半透明玻璃板漂浮在 3D 空間中。

### Story 1：探索整體結構

> 「我從來沒看過這個系統，先繞一圈。」

1. 滑鼠左鍵拖曳 → 相機環繞旋轉
2. 滾輪 → 縮放
3. 右鍵拖曳 → 平移
4. 看到三層之間有藍色/橙色粒子在跨層連線上流動
5. 按 `F` → 相機自動 fit 全場景

### Story 2：聚焦單一層

> 「我想專心看交易邏輯。」

1. 點擊 Layer 1 的標籤（在玻璃板邊緣）
2. 相機平滑飛到該層正面（約 600ms）
3. 其他層降低不透明度到 20%
4. 跨層連線變細
5. 按 `Esc` → 回到全景

### Story 3：編輯狀態屬性

> 「我想改 `Validating` 的 guard 條件。」

1. 雙擊 `Validating` 節點
2. 右側 Inspector 滑出
3. 看到欄位：`label`、`type`、`meta`、所屬 transitions
4. 修改某條 transition 的 guard 字串
5. 按 `Cmd+S`（或自動存檔）→ IndexedDB 寫入

### Story 4：展開 composite

> 「`Dispensing` 是什麼意思？讓我看看裡面。」

1. 點擊 `Dispensing` 節點上的 `[+]` 圖示（或按 `Enter`）
2. z 軸下墜動畫播放（§5）
3. 展開後看到 L0 的馬達 + 感測器子狀態
4. 按 `Esc` → 收合

### Story 5：切換維度看資料流

> 「我想知道錢進去後到底跑去哪裡。」

1. 按 `2` → 切到 Dimension B
2. 切換動畫（§4）播放
3. 看到綠色金錢流：`CoinAcceptor → CashSafe → ChangeReturn`
4. 滑鼠 hover 一條綠色邊 → tooltip 顯示「10 元硬幣，每秒 0–N 枚」

### Story 6：播放劇本

> 「演一遍給我看正常交易怎麼跑。」

1. 按 `3` → 切到 Dimension C
2. 下方出現播放控制列
3. 從劇本下拉選單選 `happy-path`
4. 按 ▶
5. 節點依序高亮（投幣 → 投幣 → 按鍵 → 庫存OK → 出貨完成 → 完成）
6. 進度條隨時間移動
7. 按 ⏸ 暫停 → 可以拖進度條手動 scrub

### Story 7：審查故障路徑

> 「萬一馬達卡住會怎樣？退款機制完整嗎？」

1. 按 `4` → 切到 Dimension D
2. 大部分節點變灰，紅色節點與邊跳出
3. 一眼看到 `Jammed → Error → Sorry` 的路徑
4. 注意到從 `Error` 沒有自動恢復路徑 → 標記為待改進

### Story 8：匯出

> 「這份設計要 share 給同事。」

1. 按 `Cmd+E`
2. 彈出格式選擇：JSON / Mermaid / DOT / PNG
3. 選 Mermaid → 自動複製到剪貼簿
4. 貼到 GitHub PR 描述裡 → 自動渲染

---

## §7 預載專案資料檔

MVP 啟動時應內建一個 `vending-machine.fsm.json`，路徑：

```
src/lib/samples/vending-machine.fsm.json
```

### 內容結構

```jsonc
{
  "id": "sample_vending_machine",
  "name": "自動販賣機（範例）",
  "layers": [
    {
      "id": "layer_0_hardware",
      "name": "硬體控制層",
      "depth": 0,
      "opacity": 0.8,
      "visible": true,
      "states": [ /* 14 個 */ ],
      "transitions": [ /* ... */ ]
    },
    {
      "id": "layer_1_logic",
      "name": "交易邏輯層",
      "depth": 100,
      "opacity": 0.9,
      "visible": true,
      "states": [ /* 8 個，含 Dispensing 為 composite */ ],
      "transitions": [ /* ... */ ]
    },
    {
      "id": "layer_2_ux",
      "name": "使用者體驗層",
      "depth": 200,
      "opacity": 0.85,
      "visible": true,
      "states": [ /* 6 個 */ ],
      "transitions": [ /* ... */ ]
    }
  ],
  "crossLayerEdges": [ /* §3 的 13 條 */ ],
  "scenarios": [
    {
      "id": "happy-path",
      "name": "正常購買流程",
      "events": [ /* 投幣 → 選貨 → 出貨 → 完成 */ ]
    },
    {
      "id": "coin-rejected-retry",
      "name": "硬幣被退後重試",
      "events": [
        { "t": 0,    "fire": "coin-inserted" },
        { "t": 200,  "fire": "coin-rejected" },
        { "t": 1500, "fire": "coin-inserted" },
        { "t": 1700, "fire": "coin-accepted" }
        /* ... */
      ]
    }
  ],
  "camera": {
    "position": [400, 200, 600],
    "target": [0, 100, 0],
    "zoom": 1,
    "activeLayerId": null
  }
}
```

### 兩個內建劇本

#### Scenario A：`happy-path`（正常流程）
1. 投入 10 元 → `L0.CoinAcceptor.Accepted` → `L1.CollectingMoney`
2. 投入 10 元 → `L1.CollectingMoney`（金額累計到 20）
3. 按 A1 鍵 → `L0.ButtonPanel.Pressed` → `L1.AwaitingSelection → Validating`
4. 庫存 OK → `L1.Validating → Dispensing`
5. `L1.Dispensing` 命令下行 → `L0.DispenserMotor.Rotating`
6. 馬達轉完 → `L0.DispenserMotor.Stopped` → `L1.Dispensing → Completed`
7. `L1.Completed → L2.Thanks` projection → `L1.Idle`

#### Scenario B：`coin-rejected-retry`（硬幣被退後重試）
1. 投入假幣 → `L0.CoinAcceptor.Validating → Rejected`
2. `L0.CoinAcceptor.Rejected → L2.Sorry`（顯示「不接受此硬幣」）
3. 1.5 秒後使用者重投真幣 → `L0.CoinAcceptor.Accepted`
4. 後續同 happy-path

---

## §8 與既有技術規劃的對應

對應 [`3d-fsm-editor-plan.md`](./3d-fsm-editor-plan.md) §五的四個 Phase，每階段在自動販賣機範例上能做到什麼：

### Phase 1：能看到東西
- ✅ 載入 `vending-machine.fsm.json`
- ✅ **只渲染 Layer 1**（交易邏輯層）作為單層 demo
- ✅ 8 個節點 + 線性 transition 用 dagre 自動佈局
- ✅ 滑鼠 orbit / pan / zoom
- ✅ 點選節點高亮

→ 此階段不需要實作多層、跨層邊、Inspector、維度切換。

### Phase 2：能編輯
- ✅ 在 Layer 1 上拖曳節點
- ✅ 從 `AwaitingSelection` 拖一條新邊到 `Refunding`（測試 transition 建立）
- ✅ Inspector 編輯 label / event / guard
- ✅ Undo / Redo

### Phase 3：多層
- ✅ 三層全部呈現，半透明玻璃面板
- ✅ §3 的 13 條跨層邊全部繪製，依類型上色
- ✅ 點 Layer 標籤聚焦該層
- ✅ Dispensing composite 展開（§5 的 z 軸下墜）

### Phase 4：打磨
- ✅ Dimension A 已是預設 → 加入 Dimension B、C、D 的切換
- ✅ 維度切換動畫（§4）
- ✅ Scenario 播放控制列
- ✅ 匯出 JSON / Mermaid / DOT
- ✅ 鍵盤快捷鍵：`1234` 切維度、`F` fit、`Cmd+E` 匯出、`Esc` 退出
- ✅ IndexedDB 自動存檔

---

## §9 已確認的設計決策

| # | 決策 | 結論 |
|---|---|---|
| 1 | 維度切換要做幾個？ | **四個全做**：A 事件 + B 資料流 + C 時序 + D 故障 |
| 2 | 新文檔要合併到既有計畫嗎？ | **新檔伴生**，不合併 |
| 3 | Composite 展開動畫風格？ | **z 軸下墜**：節點掉下去變成子層 |

---

## §10 待討論項目（不擋住開發）

以下項目可以在實作過程中決定，先記錄不阻塞 Phase 1：

### 視覺風格
- 錯誤節點的視覺：紅色發光？破碎玻璃紋理？跳動？
- Glass panel 的邊框：細線發光？厚度？是否要有 grid 紋理？
- 跨層粒子流動的密度與速度

### 跨層邊的視覺差異化
- 目前計畫用「顏色 + 粒子方向」區分 report-up / command-down / projection
- 替代方案：邊的粗細、虛線樣式、動畫節奏
- 需要實際渲染後 A/B 看哪個直覺

### Dimension C 劇本格式
- MVP：純 JSON 陣列即可
- 未來：是否要支援分支劇本（if/else）？probabilistic events？
- 是否要支援錄製模式（在 Dimension A 操作時自動產生劇本）？

### 範例擴充
- MVP 只做自動販賣機
- 之後可加：紅綠燈（最簡單）、ATM（更複雜的多層）、訂單流程（電商）
- 每個範例都應該展示一個獨特的設計挑戰

### 編輯器之外的事
- 是否要做一個「觀眾模式」URL，可以分享給人看而不能編輯？
- 是否要支援多人協作？（可能 over-engineering，先不做）

---

## 附錄 A：節點命名規範

為了讓跨層邊好寫，所有節點 ID 都用 `<layerId>.<region>.<state>` 命名：

- `layer_0_hardware.coin_acceptor.idle`
- `layer_0_hardware.dispenser_motor.rotating`
- `layer_1_logic.dispensing`
- `layer_2_ux.thanks`

## 附錄 B：顏色系統（建議起始值）

| 元素 | 色碼 | 用途 |
|---|---|---|
| Glass panel 邊框 | `#7dd3fc` | 預設層 |
| Glass panel 邊框（聚焦） | `#fbbf24` | 當前聚焦層 |
| 普通節點 | `#1e293b` 背景 + `#e2e8f0` 文字 | |
| Initial 節點 | 邊框 `#10b981` | 綠色 |
| Final 節點 | 邊框 `#94a3b8` 雙線 | 灰色 |
| Composite 節點 | 邊框 `#a78bfa` 虛線 | 紫色 |
| Error 節點（D 維度） | 邊框 `#ef4444` 發光 | 紅色 |
| Cross-edge: report-up | `#3b82f6` | 藍色 |
| Cross-edge: command-down | `#f97316` | 橙色 |
| Cross-edge: projection | `#cbd5e1` | 灰白 |
| Data flow: 金錢 | `#10b981` | 綠 |
| Data flow: 商品 | `#f59e0b` | 橙 |
| Data flow: 訊號 | `#3b82f6` | 藍 |

這些色碼正好對應 Tailwind CSS 的預設色票，方便在 component 內直接用 class 名稱。

---

## 完成檢查清單

當以下項目全部勾選時，本文檔即可作為 Phase 1 開發的依據：

- [x] 三層 FSM 每個狀態有名字、進入條件、離開條件（§2）
- [x] 13 條跨層連線完整列出 + 類型分類（§3）
- [x] 四個維度都有：定義、邊的意義、佈局規則、切換行為（§4）
- [x] Composite 展開的視覺與資料模型對應（§5）
- [x] 八個 user story 涵蓋編輯器主要功能（§6）
- [x] 兩個內建劇本（happy-path + coin-rejected-retry）有文字描述（§7）
- [x] 與既有 Phase 規劃對應 — 每個 Phase 在範例上能做什麼明確定義（§8）

✅ 文檔達成「可開發」狀態，等待使用者最後確認後即可開始 Phase 1。
