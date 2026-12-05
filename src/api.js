import axios from "axios";

// The only Axios instance. VITE_API_URL ends with /api/v1, e.g. http://localhost:3000/api/v1.
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// VITE_USE_MOCKS=true: read local mock files (src/mocks.js) instead of the server.
if (import.meta.env.VITE_USE_MOCKS === "true") {
    api.defaults.adapter = (config) => import("./mocks.js").then((m) => m.mockAdapter(config));
}
