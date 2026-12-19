<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createEngine, handleKey, rackTiles, storyView, totalScore, wellRows } from './tilewise/engine'
import './tilewise/tilewise.css'

// The engine is plain TypeScript. A composable would do the same job; here the whole "binding" is one ref that goes up when the engine changes.
const e = createEngine()
const tick = ref(0)
const unsubscribe = e.subscribe(() => { tick.value = e.version })
// every derived value reads `tick.value` first, so Vue re-evaluates it when the engine says something changed
const rows = computed(() => (tick.value, wellRows(e)))
const tiles = computed(() => (tick.value, rackTiles(e)))
const story = computed(() => (tick.value, storyView(e)))
const total = computed(() => (tick.value, totalScore(e)))
const game = computed(() => (tick.value, e.session.game))
const log = computed(() => (tick.value, e.session.entries.slice(-6)))
const briefing = computed(() => (tick.value, e.briefing))
const falling = computed(() => (tick.value, e.drop.falling && !e.briefing))
const progress = computed(() => (tick.value, e.drop.progress * 100))
const round = computed(() => (tick.value, e.session.round))
const BUTTONS = ['play', 'undo', 'clear', 'shuffle', 'hint'] as const

const onKey = (ev: KeyboardEvent) => { if (handleKey(e, ev)) ev.preventDefault() }
onMounted(() => { e.start(); window.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); e.stop(); unsubscribe() })
</script>

<template>
  <main class="tw">
    <div class="tw-top">
      <h1>TILEWISE</h1>
      <div class="tw-stats">round {{ round }} · {{ game.maxPlays - game.guesses.length }} plays left<br /><b>{{ total }}</b> pts</div>
    </div>

    <section class="tw-story" aria-label="the story the word came from">
      <small>{{ story.source ? `${story.source} · ${story.date}` : 'Your clue' }}<template v-if="story.status"> · {{ story.status }}</template></small>
      <p>{{ story.sentence }}</p>
      <button v-if="briefing" class="tw-go" @click="e.begin()">PLAY</button>
    </section>

    <div class="tw-well" role="grid" aria-label="the well">
      <div v-for="(r, i) in rows" :key="i" :class="['tw-row', r.kind]" role="row">
        <div v-for="(c, j) in r.cells" :key="j" :class="['tw-cell', c.state]" :data-p="c.premium ?? undefined" role="gridcell">{{ c.ch }}</div>
        <span class="tw-pts">{{ r.pts !== undefined ? `+${r.pts}` : '' }}</span>
      </div>
    </div>
    <div v-if="falling" class="tw-bar"><i :style="{ width: progress + '%' }"></i></div>

    <p :class="['tw-msg', game.tone]" aria-live="polite">{{ game.message }}</p>
    <div v-if="game.over" class="tw-end">
      <p>{{ game.won ? 'Solved!' : `It was ${game.secret.toUpperCase()}.` }}</p>
      <button class="tw-go" @click="e.session.submit()">Play again</button>
    </div>

    <div class="tw-rack">
      <button v-for="t in tiles" :key="t.id" :class="['tw-tile', t.status]" :disabled="t.used || briefing || game.over" @click="e.session.act({ type: 'tile', id: t.id })">{{ t.ch }}</button>
    </div>
    <div class="tw-btns">
      <button v-for="n in BUTTONS" :key="n" :class="['tw-btn', n]" :disabled="briefing" @click="e.session.act({ type: 'btn', name: n })">{{ n.toUpperCase() }}</button>
    </div>
    <ul class="tw-log"><li v-for="(l, i) in log" :key="i">{{ l.text }}</li></ul>
  </main>
</template>
