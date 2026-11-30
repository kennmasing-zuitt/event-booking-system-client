<script setup>
import { ref } from 'vue';
const count = ref(0)
</script>

<template>
    <h1>Vue boilerplate</h1>
    <button type="button" @click="count++">
        Clicked {{ count }} times
    </button>
</template>
