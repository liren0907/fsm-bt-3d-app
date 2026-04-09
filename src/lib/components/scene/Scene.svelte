<script lang="ts">
	import { Canvas, T } from '@threlte/core';
	import CameraRig from './CameraRig.svelte';
	import LayerPlane from './LayerPlane.svelte';
	import StateNode3D from './StateNode3D.svelte';
	import TransitionEdge from './TransitionEdge.svelte';
	import { vendingMachineProject } from '$lib/samples/vending-machine';
	import { selection } from '$lib/stores/selection.svelte';

	const project = vendingMachineProject;
	const visibleLayers = project.layers.filter((l) => l.visible);

	function clearSelectionOnBackground() {
		selection.clear();
	}
</script>

<div class="scene-root" onclickcapture={clearSelectionOnBackground} role="presentation">
	<Canvas>
		<CameraRig />

		<T.AmbientLight intensity={0.6} />
		<T.DirectionalLight position={[300, 300, 600]} intensity={0.9} />

		{#each visibleLayers as layer (layer.id)}
			<LayerPlane {layer} />
			{#each layer.transitions as transition (transition.id)}
				<TransitionEdge {transition} {layer} />
			{/each}
			{#each layer.states as state (state.id)}
				<StateNode3D {state} layerDepth={layer.depth} />
			{/each}
		{/each}
	</Canvas>
</div>

<style>
	.scene-root {
		position: fixed;
		inset: 0;
		background: radial-gradient(ellipse at center, #0f172a 0%, #020617 100%);
	}
</style>
