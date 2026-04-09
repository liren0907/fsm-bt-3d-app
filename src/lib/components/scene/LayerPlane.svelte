<script lang="ts">
	import { T } from '@threlte/core';
	import { DoubleSide } from 'three';
	import type { Layer } from '$lib/core/model';

	let { layer }: { layer: Layer } = $props();

	// Glass panel dimensions — large enough to contain Phase 1's 8 nodes.
	const WIDTH = 1400;
	const HEIGHT = 600;
	const CENTER_X = 100;
	const CENTER_Y = 0;
</script>

<!-- Glass background -->
<T.Mesh position={[CENTER_X, CENTER_Y, layer.depth]}>
	<T.PlaneGeometry args={[WIDTH, HEIGHT]} />
	<T.MeshBasicMaterial color="#7dd3fc" transparent opacity={0.06} side={DoubleSide} />
</T.Mesh>

<!-- Border (4 thin boxes around the edge for clean visible frame) -->
{#each [
	{ pos: [CENTER_X, CENTER_Y + HEIGHT / 2, layer.depth], size: [WIDTH, 4, 4] },
	{ pos: [CENTER_X, CENTER_Y - HEIGHT / 2, layer.depth], size: [WIDTH, 4, 4] },
	{ pos: [CENTER_X - WIDTH / 2, CENTER_Y, layer.depth], size: [4, HEIGHT, 4] },
	{ pos: [CENTER_X + WIDTH / 2, CENTER_Y, layer.depth], size: [4, HEIGHT, 4] }
] as edge}
	<T.Mesh position={edge.pos as [number, number, number]}>
		<T.BoxGeometry args={edge.size as [number, number, number]} />
		<T.MeshBasicMaterial color="#7dd3fc" transparent opacity={0.7} />
	</T.Mesh>
{/each}
