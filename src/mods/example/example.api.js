import { api } from "../../api.js";

// GET /api/v1/events (public). Real API after BE-008. The API reference leaves the response
// body TBD, so this accepts an array or { items: [...] } and rejects anything else.
export async function listEvents() {
    const { data } = await api.get("/events");
    const items = Array.isArray(data) ? data : data?.items;
    if (!Array.isArray(items)) throw new Error("GET /events returned an unexpected body.");
    return items;
}
