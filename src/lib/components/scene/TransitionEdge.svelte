<script lang="ts">
	import { T } from '@threlte/core';
	import { Vector3 } from 'three';
	import type { Layer, Transition } from '$lib/core/model';

	let { transition, layer }: { transition: Transition; layer: Layer } = $props();

	// Shrink endpoints so the arrow doesn't overlap the node bodies.
	const PADDING_FROM = 70;
	const PADDING_TO = 75;
	const COLOR = 0x94a3b8;
	const HEAD_LENGTH = 18;
	const HEAD_WIDTH = 10;

	const geometry = $derived.by(() => {
		const fromState = layer.states.find((s) => s.id === transition.from);
		const toState = layer.states.find((s) => s.id === transition.to);

		const fromPos = fromState?.projections.A_event ?? { x: 0, y: 0 };
		const toPos = toState?.projections.A_event ?? { x: 0, y: 0 };

		const dx = toPos.x - fromPos.x;
		const dy = toPos.y - fromPos.y;
		const totalLength = Math.hypot(dx, dy);
		const adjustedLength = Math.max(totalLength - PADDING_FROM - PADDING_TO, 12);
		const ux = totalLength === 0 ? 0 : dx / totalLength;
		const uy = totalLength === 0 ? 0 : dy / totalLength;

		return {
			direction: new Vector3(ux, uy, 0),
			origin: new Vector3(
				fromPos.x + ux * PADDING_FROM,
				fromPos.y + uy * PADDING_FROM,
				layer.depth
			),
			length: adjustedLength
		};
	});
</script>

<T.ArrowHelper
	args={[geometry.direction, geometry.origin, geometry.length, COLOR, HEAD_LENGTH, HEAD_WIDTH]}
/>
