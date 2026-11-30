<script setup>
    import { storeToRefs } from "pinia";
    import { useCounterStore } from "../stores/counter.js";

    const { count } = storeToRefs(useCounterStore());
</script>

<template>
    <h1>About</h1>
    <p>The store still remembers: {{ count }}</p>
</template>
