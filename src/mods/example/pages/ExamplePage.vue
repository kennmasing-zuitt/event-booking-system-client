<script setup>
    import { onMounted, ref } from "vue";
    import { listEvents } from "../example.api.js";

    // loading | empty | error | ready
    const state = ref("loading");
    const events = ref([]);

    async function load() {
        state.value = "loading";
        try {
            events.value = await listEvents();
            state.value = events.value.length ? "ready" : "empty";
        } catch {
            state.value = "error";
        }
    }

    onMounted(load);
</script>

<template>
    <section class="stage-section">
        <div class="label-lg">Example module /</div>
        <h1 class="display hollow">Events</h1>
        <p v-if="state === 'loading'" class="mono" role="status" aria-busy="true">
            Loading events…
        </p>
        <p v-else-if="state === 'empty'" class="mono" role="status">No events yet.</p>
        <div v-else-if="state === 'error'" role="alert">
            <p class="mono">The events did not load.</p>
            <button type="button" class="btn btn-primary" @click="load">Try again</button>
        </div>
        <ul v-else class="mono example-list">
            <li v-for="event in events" :key="event.id">{{ event.title }}</li>
        </ul>
    </section>
</template>

<style scoped>
    .example-list {
        margin: 48px 0 0;
        padding: 0;
        list-style: none;
        color: var(--ah-bone);
    }
</style>
