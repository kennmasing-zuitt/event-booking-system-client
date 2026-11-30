<script setup>
    import { useTemplateRef, watch } from "vue";
    import { RouterLink, RouterView, useRoute } from "vue-router";

    const route = useRoute();
    const menu = useTemplateRef("menu");
    const toggler = useTemplateRef("toggler");

    watch(
        () => route.fullPath,
        () => {
            if (menu.value?.classList.contains("show")) toggler.value.click();
        },
    );
</script>

<template>
    <nav class="navbar navbar-expand-md ah-nav" aria-label="Main">
        <RouterLink class="navbar-brand ah-brand" to="/">
            <span class="ah-brand-name">Hollow Hall</span>
            <span class="ah-brand-tagline">Live · Events · Tickets</span>
        </RouterLink>
        <button
            ref="toggler"
            class="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#main-nav"
            aria-controls="main-nav"
            aria-expanded="false"
            aria-label="Toggle navigation"
        >
            <span class="navbar-toggler-icon"></span>
        </button>
        <div id="main-nav" ref="menu" class="collapse navbar-collapse justify-content-end">
            <div class="navbar-nav">
                <RouterLink class="nav-link" to="/">Home</RouterLink>
                <RouterLink class="nav-link" to="/about">About</RouterLink>
            </div>
        </div>
    </nav>
    <main class="page"><RouterView /></main>
</template>
