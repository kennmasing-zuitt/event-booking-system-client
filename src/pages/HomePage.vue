<script setup>
    import { storeToRefs } from "pinia";
    import { useCounterStore } from "../stores/counter.js";
    const counter = useCounterStore();
    const { count, double } = storeToRefs(counter);

    function handleClick() {
        counter.increment();
    }
</script>

<template>
    <h1>Home</h1>
    <p>Count: {{ count }} (double: {{ double }})</p>
    <button type="button" class="btn btn-primary" @click="handleClick">Add One</button>
</template>
