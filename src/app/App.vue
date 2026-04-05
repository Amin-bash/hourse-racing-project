<template>
    <div class="app">
        <AppHeader :is-running="isRunning" />

        <main class="app-main">
            <section class="case-section">
                <CaseStudyRacing />
            </section>

            <section class="track-section">
                <RaceView />
            </section>
        </main>

        <AppFooter />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from "vue";
import { useStore } from "vuex";
import AppHeader from "@/components/layout/AppHeader.vue";
import AppFooter from "@/components/layout/AppFooter.vue";
import RaceView from "@/features/racing/components/race-view/RaceView.vue";

import CaseStudyRacing from "@/features/racing/components/case-study/CaseStudyRacing.vue";
import { readE2eSimScale } from "@/lib/dev";
import { createSimulationLoop } from "@/services";

const store = useStore();
const isRunning = computed(() => store.state.isRunning);

const simLoop = createSimulationLoop(store, { e2eSimScale: readE2eSimScale() });

onMounted(() => {
    simLoop.start();
});

onUnmounted(() => {
    simLoop.stop();
});
</script>

<style>
@import url("https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Space+Mono:wght@400;700&display=swap");

*,
*::before,
*::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

:root {
    --bg: #0a0e1a;
    --surface: #111827;
    --surface2: #1a2236;
    --border: rgba(255, 255, 255, 0.08);
    --text: rgba(255, 255, 255, 0.88);
    --accent: #f97316;
    --accent2: #facc15;
}

html,
body {
    background: var(--bg);
    color: var(--text);
    font-family: "Space Mono", monospace;
    min-height: 100vh;
}

.app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    max-width: 1320px;
    margin: 0 auto;
    padding: 0 16px 32px;
}

.app-main {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.case-section {
    margin-bottom: 4px;
}

input[type="range"] {
    cursor: pointer;
}

input:focus,
select:focus {
    outline: none;
    border-color: rgba(249, 115, 22, 0.5) !important;
}

select option {
    background: #1a2236;
    color: #fff;
}

@media (max-width: 600px) {
    .stats-row {
        grid-template-columns: repeat(2, 1fr) !important;
    }
}
</style>
