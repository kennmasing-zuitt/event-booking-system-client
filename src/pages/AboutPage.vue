<script setup>
    import { storeToRefs } from "pinia";
    import { useCounterStore } from "../stores/counter.js";

    const { count } = storeToRefs(useCounterStore());
</script>

<template>
    <section class="stage-section">
        <div class="label-lg">Shared store /</div>
        <h1 class="display hollow">About</h1>
        <p class="mono">The store still remembers: {{ count }}</p>
    </section>
</template>
