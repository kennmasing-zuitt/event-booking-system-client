import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
    // GitHub Pages serves the site under /<repo>/; dev stays at /
    base: command === "build" ? "/event-booking-system-client/" : "/",
    plugins: [vue()],
}));
