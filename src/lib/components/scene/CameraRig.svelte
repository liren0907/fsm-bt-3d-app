<script lang="ts">
	import { T } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
</script>

<T.PerspectiveCamera makeDefault position={[100, 0, 1600]} fov={45} near={1} far={6000}>
	<OrbitControls
		enableDamping
		dampingFactor={0.08}
		target={[100, 0, 100]}
		minDistance={200}
		maxDistance={3500}
	/>
</T.PerspectiveCamera>
