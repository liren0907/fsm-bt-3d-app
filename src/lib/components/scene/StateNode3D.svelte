<script lang="ts">
	import { HTML } from '@threlte/extras';
	import type { StateNode } from '$lib/core/model';
	import { selection } from '$lib/stores/selection.svelte';

	let { state, layerDepth }: { state: StateNode; layerDepth: number } = $props();

	const pos = $derived(state.projections.A_event ?? { x: 0, y: 0 });
	const isSelected = $derived(selection.isSelected(state.id));

	function handleClick(e: MouseEvent) {
		e.stopPropagation();
		selection.toggle(state.id);
	}
</script>

<HTML position={[pos.x, pos.y, layerDepth]} center pointerEvents="auto">
	<button
		type="button"
		class="node"
		class:selected={isSelected}
		class:initial={state.type === 'initial'}
		class:final={state.type === 'final'}
		class:composite={state.type === 'composite'}
		onclick={handleClick}
	>
		<span class="label">{state.label}</span>
		{#if state.type === 'composite'}
			<span class="badge">+</span>
		{/if}
	</button>
</HTML>

<style>
	.node {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 120px;
		justify-content: center;
		padding: 8px 14px;
		font-family: 'Inter', system-ui, -apple-system, sans-serif;
		font-size: 13px;
		font-weight: 500;
		color: #e2e8f0;
		background: #1e293b;
		border: 1.5px solid #475569;
		border-radius: 8px;
		cursor: pointer;
		user-select: none;
		white-space: nowrap;
		transition:
			border-color 120ms ease,
			background 120ms ease,
			transform 120ms ease,
			box-shadow 120ms ease;
	}

	.node:hover {
		border-color: #94a3b8;
		background: #243044;
		transform: translateY(-1px);
	}

	.node.initial {
		border-color: #10b981;
	}

	.node.final {
		border-color: #94a3b8;
		border-style: double;
		border-width: 3px;
	}

	.node.composite {
		border-color: #a78bfa;
		border-style: dashed;
	}

	.node.selected {
		background: #fbbf24;
		color: #1e293b;
		border-color: #f59e0b;
		box-shadow:
			0 0 0 3px rgba(251, 191, 36, 0.25),
			0 0 24px rgba(251, 191, 36, 0.45);
		transform: translateY(-1px) scale(1.04);
	}

	.badge {
		display: inline-block;
		min-width: 16px;
		height: 16px;
		line-height: 16px;
		text-align: center;
		font-size: 11px;
		background: rgba(167, 139, 250, 0.25);
		border: 1px solid #a78bfa;
		border-radius: 50%;
		color: #ddd6fe;
	}

	.node.selected .badge {
		background: rgba(30, 41, 59, 0.2);
		border-color: #1e293b;
		color: #1e293b;
	}

	.label {
		pointer-events: none;
	}
</style>
