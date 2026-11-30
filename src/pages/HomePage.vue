<script setup>
    import { Notyf } from "notyf";
    import { storeToRefs } from "pinia";
    import { useCounterStore } from "../stores/counter.js";

    const notyf = new Notyf();
    const counter = useCounterStore();
    const { count, double } = storeToRefs(counter);

    function handleClick() {
        counter.increment();
        notyf.success(`Count is now ${count.value}`);
    }
</script>

<template>
    <h1>Home</h1>
    <p>Count: {{ count }} (double: {{ double }})</p>
    <button type="button" class="btn btn-primary" @click="handleClick">Add One</button>
</template>
