<script setup>
    import { RouterLink, RouterView } from "vue-router";
</script>

<template>
    <nav class="navbar navbar-expand bg-body-tertiary px-3">
        <RouterLink class="navbar-brand" to="/"><i class="bi bi-house"></i>Home</RouterLink>
        <RouterLink class="nav-link" to="/about">About</RouterLink>
    </nav>
    <main class="container py-4"><RouterView /></main>
</template>
