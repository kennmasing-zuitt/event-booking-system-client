import { createRouter, createWebHistory } from "vue-router";
import exampleRoutes from "../mods/example/example.routes.js";
import HomePage from "../pages/HomePage.vue";
import ErrorPage from "../pages/ErrorPage.vue";

// Each module exports its routes from src/mods/<module>/<module>.routes.js. Add them here,
// before the catch-all.
export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: "/", name: "Home", component: HomePage },
        ...exampleRoutes,
        { path: "/:pathMatch(.*)*", name: "NotFound", component: ErrorPage },
    ],
});
