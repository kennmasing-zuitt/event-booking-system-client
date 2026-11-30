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
    <section class="stage-section">
        <div class="label-lg">Pinia counter /</div>
        <h1 class="display hollow">Home</h1>
        <p class="mono">Count: {{ count }} (double: {{ double }})</p>
        <button type="button" class="btn btn-primary" @click="handleClick">Add One</button>
    </section>
</template>
