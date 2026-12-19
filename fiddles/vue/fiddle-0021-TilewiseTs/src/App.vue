<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { mountTilewise } from './scene/mount'
import type { Scene } from './scene/mount'
import './scene/scene.css'

// Vue only HOSTS the scene: mount it into a div when the component mounts, dispose it when it unmounts, and keep one ref, `maxed`, so the hint line
// hides while the panel is maximized. The game, the stage and the clock are framework-free (src/scene/).
const host = ref<HTMLDivElement>()
const maxed = ref(false)
let scene: Scene | undefined
onMounted(() => { scene = mountTilewise(host.value!, { onMaxedChange: (m) => { maxed.value = m } }) })
onBeforeUnmount(() => scene?.dispose())
</script>

<template>
  <div ref="host" class="tw-stage"></div>
  <div v-if="!maxed" class="tw-hud">Tilewise · Drop · START, read the story, then PLAY · the row falls: PLAY early for a bonus, or wait for a better row · type or tap tiles · Enter plays · ◀ ▶ change page</div>
</template>
