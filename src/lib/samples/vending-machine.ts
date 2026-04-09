/**
 * Vending machine sample FSM project.
 *
 * Phase 1 scope: only Layer 1 (Transaction Logic Layer) is populated with
 * states and transitions. Layers 0, 2 and cross-layer edges are stubbed.
 *
 * See docs/vending-machine-design.md §2 for the full spec.
 */

import type { FSMProject, Layer } from '$lib/core/model';

const layer1: Layer = {
	id: 'layer_1_logic',
	name: '交易邏輯層',
	depth: 100,
	opacity: 0.9,
	visible: true,
	states: [
		{
			id: 'l1.idle',
			label: 'Idle',
			layerId: 'layer_1_logic',
			type: 'initial',
			projections: { A_event: { x: -400, y: 0 } },
			meta: { entry: '系統啟動 / 上一筆完成', exit: '收到第一筆 coin-accepted' }
		},
		{
			id: 'l1.collecting_money',
			label: 'CollectingMoney',
			layerId: 'layer_1_logic',
			type: 'normal',
			projections: { A_event: { x: -200, y: 0 } },
			meta: { entry: '第一枚硬幣被接受', exit: '累計金額 ≥ minPrice' }
		},
		{
			id: 'l1.awaiting_selection',
			label: 'AwaitingSelection',
			layerId: 'layer_1_logic',
			type: 'normal',
			projections: { A_event: { x: 0, y: 0 } },
			meta: { entry: '金額足夠', exit: '收到 button-pressed(slot)' }
		},
		{
			id: 'l1.validating',
			label: 'Validating',
			layerId: 'layer_1_logic',
			type: 'normal',
			projections: { A_event: { x: 200, y: 0 } },
			meta: { entry: '使用者按了按鍵', exit: '庫存檢查完成' }
		},
		{
			id: 'l1.dispensing',
			label: 'Dispensing',
			layerId: 'layer_1_logic',
			type: 'composite',
			projections: { A_event: { x: 400, y: 130 } },
			meta: { entry: '庫存有貨', exit: '收到 motor-stopped' },
			childLayerId: 'layer_0_hardware',
			childStateIds: [
				'l0.motor.idle',
				'l0.motor.rotating',
				'l0.motor.stopped',
				'l0.inventory.available'
			]
		},
		{
			id: 'l1.completed',
			label: 'Completed',
			layerId: 'layer_1_logic',
			type: 'final',
			projections: { A_event: { x: 620, y: 130 } },
			meta: { entry: '出貨成功', exit: '自動回 Idle' }
		},
		{
			id: 'l1.refunding',
			label: 'Refunding',
			layerId: 'layer_1_logic',
			type: 'normal',
			projections: { A_event: { x: 400, y: -130 } },
			meta: { entry: '取消 / 庫存不足', exit: '退幣完成' }
		},
		{
			id: 'l1.error',
			label: 'Error',
			layerId: 'layer_1_logic',
			type: 'normal',
			projections: { A_event: { x: 620, y: -130 } },
			meta: { entry: '收到 motor-jammed', exit: '需要人工 reset' }
		}
	],
	transitions: [
		{
			id: 't1',
			from: 'l1.idle',
			to: 'l1.collecting_money',
			event: 'coin-accepted'
		},
		{
			id: 't2',
			from: 'l1.collecting_money',
			to: 'l1.awaiting_selection',
			event: 'coin-accepted',
			guard: 'total ≥ minPrice'
		},
		{
			id: 't3',
			from: 'l1.awaiting_selection',
			to: 'l1.validating',
			event: 'button-pressed'
		},
		{
			id: 't4',
			from: 'l1.awaiting_selection',
			to: 'l1.refunding',
			event: 'cancel'
		},
		{
			id: 't5',
			from: 'l1.validating',
			to: 'l1.dispensing',
			event: 'inventory-ok',
			guard: 'total ≥ price'
		},
		{
			id: 't6',
			from: 'l1.validating',
			to: 'l1.refunding',
			event: 'inventory-empty'
		},
		{
			id: 't7',
			from: 'l1.validating',
			to: 'l1.awaiting_selection',
			event: 'insufficient-funds'
		},
		{
			id: 't8',
			from: 'l1.dispensing',
			to: 'l1.completed',
			event: 'motor-stopped'
		},
		{
			id: 't9',
			from: 'l1.dispensing',
			to: 'l1.error',
			event: 'motor-jammed'
		},
		{
			id: 't10',
			from: 'l1.refunding',
			to: 'l1.idle',
			event: 'refund-done'
		},
		{
			id: 't11',
			from: 'l1.completed',
			to: 'l1.idle',
			event: 'auto'
		}
	]
};

// Layer 0 & 2 are stubbed for Phase 1; will be populated in Phase 3.
const layer0Stub: Layer = {
	id: 'layer_0_hardware',
	name: '硬體控制層',
	depth: 0,
	opacity: 0.8,
	visible: false,
	states: [],
	transitions: []
};

const layer2Stub: Layer = {
	id: 'layer_2_ux',
	name: '使用者體驗層',
	depth: 200,
	opacity: 0.85,
	visible: false,
	states: [],
	transitions: []
};

export const vendingMachineProject: FSMProject = {
	id: 'sample_vending_machine',
	name: '自動販賣機（範例）',
	layers: [layer0Stub, layer1, layer2Stub],
	crossLayerEdges: [],
	scenarios: [],
	camera: {
		position: [0, 0, 800],
		target: [100, 0, 100],
		zoom: 1,
		activeLayerId: 'layer_1_logic'
	}
};
