<script lang="ts">
	import Scene from '$lib/components/scene/Scene.svelte';
	import { selection } from '$lib/stores/selection.svelte';
	import { vendingMachineProject } from '$lib/samples/vending-machine';

	const layer1 = vendingMachineProject.layers.find((l) => l.id === 'layer_1_logic')!;
	const selectedState = $derived(
		selection.selectedStateId
			? layer1.states.find((s) => s.id === selection.selectedStateId)
			: null
	);
</script>

<svelte:head>
	<title>3D FSM Editor — Vending Machine</title>
</svelte:head>

<Scene />

<header class="overlay top-left">
	<h1>3D FSM Editor</h1>
	<p>{vendingMachineProject.name} · Phase 1: Layer 1 (交易邏輯層)</p>
	<p class="hint">拖曳：旋轉相機 · 滾輪：縮放 · 右鍵拖曳：平移 · 點擊節點：選取</p>
</header>

{#if selectedState}
	<aside class="overlay top-right">
		<div class="kicker">SELECTED</div>
		<h2>{selectedState.label}</h2>
		<dl>
			<dt>id</dt>
			<dd>{selectedState.id}</dd>
			<dt>type</dt>
			<dd>{selectedState.type}</dd>
			{#if selectedState.meta?.entry}
				<dt>進入條件</dt>
				<dd>{selectedState.meta.entry}</dd>
			{/if}
			{#if selectedState.meta?.exit}
				<dt>離開條件</dt>
				<dd>{selectedState.meta.exit}</dd>
			{/if}
		</dl>
	</aside>
{/if}

<style>
	:global(html),
	:global(body) {
		margin: 0;
		padding: 0;
		overflow: hidden;
		font-family:
			-apple-system,
			BlinkMacSystemFont,
			'Inter',
			system-ui,
			sans-serif;
		background: #020617;
		color: #e2e8f0;
	}

	.overlay {
		position: fixed;
		z-index: 10;
		padding: 16px 18px;
		background: rgba(15, 23, 42, 0.78);
		backdrop-filter: blur(8px);
		border: 1px solid rgba(125, 211, 252, 0.25);
		border-radius: 10px;
		pointer-events: none;
	}

	.top-left {
		top: 16px;
		left: 16px;
		max-width: 420px;
	}

	.top-right {
		top: 16px;
		right: 16px;
		min-width: 260px;
		pointer-events: auto;
	}

	h1 {
		margin: 0 0 4px;
		font-size: 16px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	h2 {
		margin: 4px 0 12px;
		font-size: 18px;
		color: #fbbf24;
	}

	p {
		margin: 2px 0;
		font-size: 12px;
		color: #94a3b8;
	}

	.hint {
		margin-top: 8px;
		color: #64748b;
	}

	.kicker {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.12em;
		color: #7dd3fc;
	}

	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 4px 12px;
		font-size: 12px;
	}

	dt {
		color: #64748b;
		font-weight: 500;
	}

	dd {
		margin: 0;
		color: #e2e8f0;
	}
</style>
