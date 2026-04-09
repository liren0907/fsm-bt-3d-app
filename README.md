# 3D FSM Editor

> 一個可互動的 **3D 多層狀態機編輯/視覺化工具**。
> 把傳統 2D 的有限狀態機（FSM）搬到三維空間，支援階層圖層、跨層連線、多維度視角切換。
> 未來會延伸到 behavior tree。

目前處於 **Phase 1**（單層渲染 + 互動）狀態，以**自動販賣機**作為貫穿全文的範例。

---

## 核心概念

- **Hierarchical Layers**：不同抽象層級的狀態機在 z 軸上疊起來（硬體 → 邏輯 → 使用者體驗）
- **Cross-Layer Edges**：層與層之間的因果關係，視覺上用發光曲線穿越 z 軸
- **Dimension Switching**：同一份資料用不同投影呈現（事件驅動 / 資料流 / 時序播放 / 故障視角）
- **Composite States**：點擊 composite 節點 → z 軸下墜展開成下一層

詳細設計請看 [`docs/vending-machine-design.md`](./docs/vending-machine-design.md)。
高階技術規劃請看 [`docs/3d-fsm-editor-plan.md`](./docs/3d-fsm-editor-plan.md)。

---

## 技術棧

| 層 | 技術 |
|---|---|
| 框架 | SvelteKit 5（runes mode） |
| 語言 | TypeScript |
| 3D 引擎 | Three.js + [Threlte](https://threlte.xyz)（Svelte wrapper） |
| 套件管理 | yarn |

---

## 開發

```sh
yarn install
yarn dev
```

> ⚠️ Dev server **強制使用 `localhost:3000`**（`vite.config.ts` 已設定 `strictPort: true`）。

打開 <http://localhost:3000/> 即可看到自動販賣機的 Layer 1（交易邏輯層）渲染。

### 互動

| 操作 | 行為 |
|---|---|
| 滑鼠左鍵拖曳 | 旋轉相機 |
| 滾輪 | 縮放 |
| 滑鼠右鍵拖曳 | 平移 |
| 點擊節點 | 選取，右上 Inspector 顯示細節 |

### 型別檢查

```sh
yarn run check
```

---

## 專案結構

```
src/
├── lib/
│   ├── core/
│   │   └── model.ts                  # FSMProject / Layer / StateNode / Transition / CrossEdge
│   ├── samples/
│   │   └── vending-machine.ts        # 內建範例資料（Phase 1 含 Layer 1 完整 8 狀態）
│   ├── stores/
│   │   └── selection.svelte.ts       # Svelte 5 runes 選取狀態
│   └── components/
│       └── scene/
│           ├── Scene.svelte          # Threlte Canvas 根容器
│           ├── CameraRig.svelte      # PerspectiveCamera + OrbitControls
│           ├── LayerPlane.svelte     # 半透明玻璃面板
│           ├── StateNode3D.svelte    # HTML overlay 狀態節點
│           └── TransitionEdge.svelte # ArrowHelper 箭頭
└── routes/
    └── +page.svelte                  # 主編輯器頁面（場景 + Inspector overlay）
```

---

## 開發階段

| Phase | 內容 | 狀態 |
|---|---|---|
| **Phase 1** | 單層渲染 + 相機 + 點擊選取 | ✅ 完成 |
| Phase 2 | 拖拽編輯、新增/刪除 transition、Inspector 編輯、Undo/Redo | ⏳ 待開發 |
| Phase 3 | 多層渲染、跨層連線、Composite 展開 | ⏳ 待開發 |
| Phase 4 | 自動佈局、四維度切換、劇本播放、匯出入 | ⏳ 待開發 |

詳見 [`docs/3d-fsm-editor-plan.md`](./docs/3d-fsm-editor-plan.md) §五。

---

## 自動販賣機範例

Phase 1 載入的範例是 Layer 1（交易邏輯層），包含 8 個狀態：

```
Idle (initial)
  ↓ coin-accepted
CollectingMoney
  ↓ coin-accepted [total ≥ minPrice]
AwaitingSelection ⇄ Validating
  ↓                  ↓ inventory-ok
  cancel             Dispensing (composite)
  ↓                    ↓ motor-stopped
Refunding              Completed (final)
  ↓ refund-done        ↓ auto
Idle ←─────────────────┘
```

完整三層 FSM 規格與跨層連線設計，請見設計文檔。
