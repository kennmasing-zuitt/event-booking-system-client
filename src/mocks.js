import axios from "axios";

// Mock mode (VITE_USE_MOCKS=true): the shared api instance reads JSON files from
// src/mods/<module>/mocks/ instead of the server. GET /events reads mocks/events.json,
// GET /events/pick reads mocks/events.pick.json. The file is fetched over HTTP after a short
// delay, so the loading state shows and the browser (and verify-ebs) sees a real request.
const files = import.meta.glob("./mods/*/mocks/*.json", {
    query: "?url&no-inline",
    import: "default",
    eager: true,
});
const DELAY_MS = 400;

export async function mockAdapter(config) {
    await new Promise((done) => setTimeout(done, DELAY_MS));
    const path = config.url.split("?")[0].replace(/^\/+|\/+$/g, "");
    const name = `/mocks/${path.replaceAll("/", ".")}.json`;
    const url = Object.entries(files).find(([file]) => file.endsWith(name))?.[1];
    if (!url) {
        const response = {
            status: 404,
            statusText: "No mock file",
            data: null,
            headers: {},
            config,
        };
        throw new axios.AxiosError(
            `No mock file for ${config.method.toUpperCase()} /${path}`,
            "ERR_BAD_REQUEST",
            config,
            null,
            response,
        );
    }
    return axios.getAdapter(axios.defaults.adapter)({ ...config, baseURL: "", url, params: {} });
}
