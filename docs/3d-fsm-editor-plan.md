# 3D Multi-Layer State Machine Editor — 技術規劃

## 一、專案定位

個人專案，目標是打造一個可互動的 3D 狀態機編輯/視覺化工具，支援：
- **Hierarchical layers**：不同抽象層級的狀態機疊在一起
- **維度切換**：同一狀態機可切換不同視角/維度
- **跨層互動**：狀態機之間可以跨層連線

---

## 二、技術選型

| 層級 | 選擇 | 理由 |
|------|------|------|
| 語言 | **TypeScript** | 型別安全，FSM 資料結構複雜，TS 會救你很多次 |
| 框架 | **SvelteKit** | 輕量、反應式語法簡潔、編譯時優化 |
| 3D 引擎 | **Threlte**（Svelte 版 R3F） | Three.js 的 Svelte wrapper，宣告式 3D，跟 Svelte 生態無縫整合 |
| 狀態管理 | **Svelte Stores + XState** | Svelte stores 管 UI 狀態；XState 管 FSM 資料模型（吃自己的狗糧） |
| 2D 備用 | **Svelvet** 或自製 SVG | 當需要純 2D 平面檢視時切換 |
| 樣式 | **Tailwind CSS** | 快速開發 UI 面板 |
| 持久化 | **IndexedDB**（Dexie.js） | 離線存取，未來可加雲端同步 |
| 匯出 | **JSON + Mermaid + DOT** | 標準格式互通 |

### 為什麼是 Threlte 而不是原生 Three.js？

```
原生 Three.js    → 命令式，要手動管場景生命週期
React Three Fiber → 宣告式但綁 React
Threlte           → 宣告式 + Svelte 反應性 = 最少膠水程式碼
```

---

## 三、核心資料模型

```typescript
// 最小可行資料結構
interface FSMProject {
  id: string;
  name: string;
  layers: Layer[];
  crossLayerEdges: CrossEdge[];  // 跨層連線
  camera: CameraState;
}

interface Layer {
  id: string;
  name: string;
  depth: number;          // z-axis 位置（3D 空間中的層級）
  opacity: number;
  visible: boolean;
  states: StateNode[];
  transitions: Transition[];
  parentLayerId?: string; // hierarchical 關係
}

interface StateNode {
  id: string;
  label: string;
  position: { x: number; y: number };  // 層內 2D 座標
  type: 'initial' | 'normal' | 'final' | 'composite';
  meta?: Record<string, unknown>;       // 自訂資料
  childLayerId?: string;                // composite → 展開成子層
}

interface Transition {
  id: string;
  from: string;   // stateId
  to: string;     // stateId
  event: string;
  guard?: string;
  actions?: string[];
}

interface CrossEdge {
  id: string;
  fromLayer: string;
  fromState: string;
  toLayer: string;
  toState: string;
  label?: string;
}

interface CameraState {
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
  activeLayerId?: string;  // 聚焦在哪一層
}
```

---

## 四、架構分層

```
src/
├── lib/
│   ├── core/                  # 純邏輯，無 UI 依賴
│   │   ├── model.ts           # 上面的 interfaces + validation
│   │   ├── fsm-engine.ts      # FSM 操作（CRUD nodes/edges/layers）
│   │   ├── layout.ts          # 自動佈局演算法（force-directed）
│   │   ├── serializer.ts      # JSON / Mermaid / DOT 匯出入
│   │   └── history.ts         # undo/redo（command pattern）
│   │
│   ├── stores/                # Svelte stores
│   │   ├── project.ts         # 當前專案狀態
│   │   ├── selection.ts       # 選取的 node/edge
│   │   ├── camera.ts          # 相機控制
│   │   └── ui.ts              # 面板開關、模式切換
│   │
│   ├── components/
│   │   ├── scene/             # 3D 場景（Threlte）
│   │   │   ├── Scene.svelte         # 主場景容器
│   │   │   ├── LayerPlane.svelte    # 單一層級的平面
│   │   │   ├── StateNode3D.svelte   # 3D 節點
│   │   │   ├── TransitionEdge.svelte # 層內連線
│   │   │   ├── CrossEdge.svelte     # 跨層連線
│   │   │   └── CameraRig.svelte     # 相機控制器
│   │   │
│   │   ├── ui/                # 2D UI 面板（HTML overlay）
│   │   │   ├── Toolbar.svelte
│   │   │   ├── LayerPanel.svelte    # 圖層管理器
│   │   │   ├── Inspector.svelte     # 屬性編輯面板
│   │   │   ├── Minimap.svelte
│   │   │   └── CommandPalette.svelte
│   │   │
│   │   └── shared/            # 通用元件
│   │       ├── ContextMenu.svelte
│   │       └── Modal.svelte
│   │
│   └── utils/
│       ├── three-helpers.ts   # Three.js 工具函式
│       ├── raycaster.ts       # 3D 拾取
│       └── keyboard.ts        # 快捷鍵
│
├── routes/
│   ├── +page.svelte           # 主編輯器頁面
│   └── +layout.svelte
│
└── app.css
```

---

## 五、MVP 開發階段

### Phase 1：能看到東西（1-2 週）
- [ ] SvelteKit + Threlte 專案初始化
- [ ] 資料模型定義 + JSON 序列化
- [ ] 3D 場景：渲染單層狀態機（節點 + 邊）
- [ ] 基本相機控制（orbit / pan / zoom）
- [ ] 點選節點高亮

### Phase 2：能編輯（2-3 週）
- [ ] 新增/刪除/移動節點（拖拽）
- [ ] 新增/刪除 transition（從 A 拖到 B）
- [ ] 屬性面板（Inspector）：編輯 label、event、guard
- [ ] Undo/Redo

### Phase 3：多層（2-3 週）
- [ ] 多層渲染（半透明平面 + z-axis 分離）
- [ ] 圖層管理面板（新增、隱藏、排序、調透明度）
- [ ] 跨層連線繪製與互動
- [ ] 相機動畫：點擊圖層 → 平滑飛到該層
- [ ] Composite state → 展開/收合子層

### Phase 4：打磨（2 週）
- [ ] 自動佈局（d3-force 或 dagre）
- [ ] 匯出 JSON / Mermaid / DOT / PNG
- [ ] 匯入 XState JSON
- [ ] 鍵盤快捷鍵 + Command Palette
- [ ] IndexedDB 自動存檔
- [ ] 維度切換動畫

---

## 六、3D 多層視覺策略

```
    ┌─────────────────────┐  ← Layer 2 (z=200): Application State
    │  ●─────→●─────→●    │
    │         ↓            │
    │         ●            │
    └────────╂────────────┘
             ┃  ← 跨層連線（發光虛線）
    ┌────────╂────────────┐  ← Layer 1 (z=100): Auth Module
    │  ●═══→●╋═══→●       │
    │        ┃     ↓       │
    │        ┃     ●       │
    └────────╂────────────┘
             ┃
    ┌────────╂────────────┐  ← Layer 0 (z=0): Network Layer
    │  ●───→●╋───→●───→●  │
    └─────────────────────┘
```

### 視覺設計原則
- **每層是一個半透明玻璃面板**，帶微妙的邊框發光
- **當前聚焦層**：全彩 + 不透明；其他層降低飽和度 + 半透明
- **跨層連線**：用曲線貝茲穿越 z 軸，帶流動粒子動畫
- **維度切換**：相機繞 Y 軸旋轉 90°，展示同一狀態機的不同面向
- **Composite 展開**：點擊後該節點「炸開」成下一層

---

## 七、關鍵技術決策 FAQ

### Q: 為什麼用 Svelte 而不是 React？
個人專案追求開發速度，Svelte 的反應性語法（`$:`、`$state`）比 React hooks 寫起來更快，bundle 也更小。Threlte 的 DX 跟 R3F 同等級。

### Q: 節點在 3D 裡用什麼表示？
用 `<HTML>` component（Threlte 的 `@threlte/extras`），讓每個節點是真實的 HTML/CSS 渲染在 3D 空間中。好處是文字清晰、可以用 Tailwind、支援所有 DOM 事件。

### Q: 大量節點效能怎麼辦？
MVP 先不管（幾十到幾百個節點沒問題）。未來可以：
- 用 InstancedMesh 批量渲染
- 離屏層不渲染（frustum culling + visibility flag）
- 虛擬化：只渲染視野內的節點

### Q: 自動佈局演算法？
Phase 4 用 `dagre`（有向圖佈局）做層內佈局，跨層用自訂 z-spacing。如果想更花俏可以換 `d3-force-3d`。

---

## 八、快速啟動指令

```bash
# 建立專案
npx sv create fsm-3d-editor
# 選擇：SvelteKit, TypeScript, Tailwind CSS

cd fsm-3d-editor

# 安裝 3D 相關
npm install three @threlte/core @threlte/extras @types/three

# 安裝工具
npm install xstate           # FSM 資料模型
npm install dagre @types/dagre  # 自動佈局
npm install dexie            # IndexedDB

# 開發
npm run dev
```

---

## 九、風險與替代方案

| 風險 | 應對 |
|------|------|
| Threlte 文件不足 / 遇到 bug | 直接退回原生 Three.js，Threlte 底層就是 Three |
| 3D 裡文字渲染模糊 | 用 HTML overlay 而非 3D text geometry |
| 拖拽在 3D 空間計算複雜 | 限制拖拽在當前聚焦層的 2D 平面上 |
| XState v5 API 變動大 | 自己寫輕量 FSM model，只在匯出時轉 XState 格式 |
