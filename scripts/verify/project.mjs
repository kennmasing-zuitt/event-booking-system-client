// verify project layer: Event Booking System client (Vue 3 + Vite, served under the GitHub
// Pages base path). The shared half is core.mjs + cli.mjs (Hermes skill `verify-core`). This
// file says how to build, serve, move around and run whole journeys, and holds map-check.
// Keep selectors here, not in the skill text.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
    VerifyError,
    freePort,
    sleep,
    slug,
    sourceRevision,
    waitForHttp,
    widths,
} from "./core.mjs";

// vite.config.js builds for GitHub Pages, so the built app lives under this path.
const BASE_PATH = "/event-booking-system-client/";
const SKILL = join(".agents", "skills", "verify-ebs");
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
// The API the build talks to when mocks are off (README's local server address).
const DEFAULT_API = "http://localhost:3000/api/v1";

// How the running build was made (`up --mocks on|off --api <url>`), kept next to state.json.
const buildFile = (root) => join(root, ".verify", "build.json");
function readBuild(root) {
    const file = buildFile(root);
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

// A second DevTools connection that pauses the page's XHR/fetch calls whose URL has "events"
// in it, so a flow can hold, empty or fail them. Works the same with mocks on (the mock file
// is fetched over HTTP) and off. Interception stops when close() runs.
async function intercept(state) {
    const list = await (await fetch(`http://127.0.0.1:${state.chrome.port}/json/list`)).json();
    const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((done, fail) => {
        ws.onopen = done;
        ws.onerror = () => fail(new VerifyError("Interception connection failed."));
    });
    let nextId = 0;
    const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++nextId, method, params }));
    const net = { mode: "pass", held: [], seen: [] };
    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.method !== "Fetch.requestPaused") return;
        const { requestId, request } = msg.params;
        net.seen.push({ mode: net.mode, url: request.url });
        if (net.mode === "hold") net.held.push(requestId);
        else if (net.mode === "empty")
            send("Fetch.fulfillRequest", {
                requestId,
                responseCode: 200,
                responseHeaders: [{ name: "Content-Type", value: "application/json" }],
                body: Buffer.from("[]").toString("base64"),
            });
        else if (net.mode === "fail")
            send("Fetch.fulfillRequest", {
                requestId,
                responseCode: 500,
                responseHeaders: [{ name: "Content-Type", value: "application/json" }],
                body: Buffer.from('{"message":"verify-ebs: simulated server error"}').toString(
                    "base64",
                ),
            });
        else send("Fetch.continueRequest", { requestId });
    };
    send("Fetch.enable", {
        patterns: ["XHR", "Fetch"].map((resourceType) => ({
            urlPattern: "*events*",
            resourceType,
        })),
    });
    await sleep(100);
    net.release = () => {
        for (const requestId of net.held.splice(0)) send("Fetch.continueRequest", { requestId });
    };
    net.close = () => {
        net.release();
        ws.close();
    };
    return net;
}

// The example page's state, read from what a user sees.
const EXAMPLE_STATE = `(() => {
    const main = document.querySelector("main");
    if (main.querySelector("[aria-busy=true]")) return "loading";
    if (main.querySelector("[role=alert]")) return "error";
    if (main.querySelector(".example-list")) return "ready";
    if (main.querySelector("[role=status]")) return "empty";
    return "none";
})()`;

// The app's router, reached through the mounted Vue app.
const APP = `document.querySelector("#app").__vue_app__`;
const ROUTER = `${APP}.config.globalProperties.$router`;

// Waits for loading states to go and images and fonts to load, then a short pause.
async function settle(page) {
    await page.until(`!document.querySelector("[aria-busy=true]")`, "loading to finish", 15000);
    await page.run(`Promise.all([...document.images].filter((i) => !i.complete).map((i) =>
        new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); })))`);
    await page.run(`document.fonts.ready.then(() => true)`);
    await sleep(300);
}

async function where(page) {
    return {
        path: await page.run(`${ROUTER}.currentRoute.value.fullPath`),
        h1: await page.run(`document.querySelector("h1")?.textContent.trim() ?? null`),
    };
}

// Moves inside the app with its router (no reload). Paths are router paths, without the base.
async function go(page, path) {
    await page.until(ROUTER, "the app to mount");
    await page.run(`${ROUTER}.push(${JSON.stringify(path)}).then(() => true)`);
    await settle(page);
    return where(page);
}

// Loads a router path as a fresh page, like a user typing the address.
async function open(page, base, path) {
    await page.navigate(base + path.replace(/^\//, ""));
    await page.until(ROUTER, "the app to mount");
    await page.run(`${ROUTER}.isReady().then(() => true)`);
    await settle(page);
    return where(page);
}

async function click(page, expression, label) {
    await page.until(`(${expression}) && !(${expression}).disabled`, label);
    await page.run(`(${expression}).click()`);
    await sleep(150);
}

// Text is uppercased with CSS in places: match on textContent, case-insensitive.
const byText = (selector, text, scope = "document") =>
    `[...${scope}.querySelectorAll(${JSON.stringify(selector)})].find((e) =>
        e.textContent.trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())})`;
const navLink = (text) => byText("nav a", text);
const menuOpen = `document.querySelector("#main-nav").classList.contains("show")`;
const togglerShown = `getComputedStyle(document.querySelector(".navbar-toggler")).display !== "none"`;

// Opens the phone menu when the toggler is showing (below 768 px), then clicks a nav link.
async function useNav(page, text) {
    if (await page.run(togglerShown)) {
        if (!(await page.run(menuOpen))) {
            await click(page, `document.querySelector(".navbar-toggler")`, "the menu button");
            await page.until(menuOpen, "the menu to open");
        }
    }
    await click(page, navLink(text), `the "${text}" nav link`);
    await settle(page);
    // The menu closes after a route change; wait for Bootstrap's collapse to finish.
    await page.until(
        `!document.querySelector("#main-nav").classList.contains("collapsing")`,
        "the menu animation",
    );
}

const flows = {
    example: {
        about: "Example page: loading, empty, error, Try again. Mocks on: requests held/emptied/failed on purpose. Mocks off: the real error against the missing API.",
        async run(page, shot, { base, state, build }) {
            const net = await intercept(state);
            const steps = [];
            const look = async () => ({
                state: await page.run(EXAMPLE_STATE),
                text: await page.run(`document.querySelector("main").innerText.trim()`),
            });
            // Push the route without settle(): the loading state must stay on screen.
            const visit = async () => {
                await page.run(`${ROUTER}.push("/").then(() => true)`);
                await page.run(`${ROUTER}.push("/example").then(() => true)`);
            };
            // Waits until the events request is really paused, not just the mock delay.
            const held = async () => {
                for (let i = 0; i < 100 && !net.held.length; i++) await sleep(100);
                if (!net.held.length)
                    throw new VerifyError("The events request never reached the network.");
            };
            const until = (want, label) =>
                page.until(`${EXAMPLE_STATE} === ${JSON.stringify(want)}`, label, 15000);
            const step = async (name, want, file) => {
                const seen = await look();
                steps.push({
                    step: name,
                    expect: want,
                    ...seen,
                    ok: seen.state === want,
                    files: await shot(file, { wait: want !== "loading" }),
                });
            };
            try {
                await open(page, base, "/");
                if (build.mocks) {
                    net.mode = "hold";
                    await visit();
                    await held();
                    await until("loading", "the loading state");
                    await step("loading (request held)", "loading", "example-1-loading");
                    net.mode = "pass";
                    net.release();
                    await until("ready", "the mock events");
                    await step("data from the mock file", "ready", "example-2-ready");

                    net.mode = "empty";
                    await visit();
                    await until("empty", "the empty state");
                    await step("empty (server sends [])", "empty", "example-3-empty");

                    net.mode = "fail";
                    await visit();
                    await until("error", "the error state");
                    await step("error (server sends 500)", "error", "example-4-error");

                    net.mode = "hold";
                    await click(
                        page,
                        byText("button", "Try again", "document.querySelector('main')"),
                        "Try again",
                    );
                    await held();
                    await until("loading", "loading after Try again");
                    await step("Try again shows loading", "loading", "example-5-retry-loading");
                    net.mode = "pass";
                    net.release();
                    await until("ready", "the events after Try again");
                    await step("Try again loads the events", "ready", "example-6-retry-ready");
                } else {
                    await visit();
                    await until("error", "the error state");
                    await step("error (no API at the build's URL)", "error", "example-1-error");
                    const before = net.seen.length;
                    await click(
                        page,
                        byText("button", "Try again", "document.querySelector('main')"),
                        "Try again",
                    );
                    for (let i = 0; i < 100 && net.seen.length === before; i++) await sleep(100);
                    await until("error", "the error state after Try again");
                    await step(
                        "Try again asks again, still no API",
                        "error",
                        "example-2-retry-error",
                    );
                }
            } finally {
                net.close();
            }
            return {
                ok: steps.every((s) => s.ok),
                build,
                requests: net.seen,
                steps,
            };
        },
    },
    tour: {
        about: "Opens every route in TOUR as a fresh page load and checks where it lands.",
        async run(page, shot, { base }) {
            const steps = [];
            for (const stop of TOUR) {
                const at = await open(page, base, stop.path);
                const ok = at.path === stop.path && at.h1 === stop.h1;
                steps.push({
                    step: stop.path,
                    expect: stop.h1,
                    ...at,
                    ok,
                    files: await shot(`tour-${slug(stop.path)}`),
                });
            }
            return { ok: steps.every((s) => s.ok), visited: steps.length, steps };
        },
    },
    nav: {
        about: "Header Home link (phone menu below 768 px), brand link, the old /about address, Back to home.",
        async run(page, shot, { base }) {
            const steps = [];
            const step = async (name, at, ok, file, extra = {}) =>
                steps.push({ step: name, ...at, ok, ...extra, files: await shot(file) });

            let at = await open(page, base, "/example");
            const links = await page.run(
                `[...document.querySelectorAll("nav .navbar-nav a")].map((a) => a.textContent.trim())`,
            );
            await step("start on Example", at, at.path === "/example", "nav-1-example", { links });

            await useNav(page, "Home");
            at = await where(page);
            const closed = !(await page.run(menuOpen));
            await step("Home link", at, at.path === "/" && closed, "nav-2-home", {
                menuClosed: closed,
            });

            await go(page, "/example");
            await click(page, `document.querySelector(".navbar-brand")`, "the brand link");
            await settle(page);
            at = await where(page);
            await step("brand link", at, at.path === "/", "nav-3-brand");

            at = await open(page, base, "/about");
            await step("old /about address", at, at.h1 === "404", "nav-4-about-not-found");
            await click(
                page,
                byText("a", "Back to home", "document.querySelector('main')"),
                "Back to home",
            );
            await settle(page);
            at = await where(page);
            await step("Back to home", at, at.path === "/", "nav-5-back-home");

            return { ok: steps.every((s) => s.ok), steps };
        },
    },
};

// One stop per router path (the catch-all through an unknown address), for `flow tour` and
// map-check. `h1` is the heading the page must show.
export const TOUR = [
    { path: "/", h1: "Home" },
    { path: "/example", h1: "Events" },
    { path: "/about", h1: "404", note: "About was removed in FE-026: Not found" },
    { path: "/this-page-does-not-exist", h1: "404", note: "catch-all: Not found page" },
];

// ---------- map-check: the feature map and the tour cover every route ----------

const SECTIONS = [
    "Sub-features",
    "How to get to it (user POV)",
    "Driving it with verify-ebs",
    "What proves it works",
    "Gotchas",
];

function routeFiles(root) {
    const files = ["src/router.js", "src/router/index.js"].filter((f) => existsSync(join(root, f)));
    const mods = join(root, "src", "mods");
    if (existsSync(mods)) {
        for (const entry of readdirSync(mods, { recursive: true })) {
            if (String(entry).endsWith(".routes.js"))
                files.push(join("src", "mods", String(entry)));
        }
    }
    return files;
}

// "/events/:id/:step(details|tickets)" -> /^\/events\/[^/]+\/(details|tickets)$/
function pattern(route) {
    const source = route
        .split("/")
        .map((part) => {
            const param = part.match(/^:\w+(\((.*)\))?$/);
            if (param) return param[2] ? `(${param[2]})` : "[^/]+";
            return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("/");
    return new RegExp(`^${source}$`);
}

export function mapCheck(root) {
    const files = routeFiles(root);
    const routes = [];
    for (const file of files) {
        const text = readFileSync(join(root, file), "utf8");
        for (const m of text.matchAll(/path:\s*"([^"]+)"/g)) routes.push({ route: m[1], file });
    }
    const readme = join(root, SKILL, "features", "README.md");
    const map = existsSync(readme) ? readFileSync(readme, "utf8") : "";
    // Table rows: | `route` | [Feature](file.md) | tickets |
    const rows = map
        .split("\n")
        .map((line) => line.match(/^\|\s*`([^`]+)`\s*\|\s*\[[^\]]*\]\(([^)]+)\)/))
        .filter(Boolean)
        .map((m) => ({ route: m[1].replaceAll("\\|", "|"), file: m[2] }));
    const mapped = new Set(rows.map((r) => r.route));
    const known = new Set(routes.map((r) => r.route));
    const problems = [];
    if (!files.length) problems.push("no router file found (src/router.js or src/router/index.js)");
    if (!map) problems.push(`missing ${relative(root, readme)}`);
    for (const { route, file } of routes) {
        if (!mapped.has(route)) problems.push(`${route} (${file}) is not in the feature map`);
        if (route.startsWith("/:pathMatch")) {
            if (!TOUR.some((s) => s.h1 === "404"))
                problems.push(`${route}: flow tour has no unknown-address stop`);
        } else if (!TOUR.some((s) => pattern(route).test(s.path.split("?")[0]))) {
            problems.push(`${route} (${file}) is not opened by flow tour`);
        }
    }
    for (const { route } of rows) {
        if (!known.has(route))
            problems.push(`${route} is in the feature map but not in the router`);
    }
    // Every linked file must exist; every feature file (linked or not) needs the five sections.
    const dir = join(root, SKILL, "features");
    const onDisk = existsSync(dir)
        ? readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md")
        : [];
    const featureFiles = [...new Set([...rows.map((r) => r.file), ...onDisk])].sort();
    for (const f of featureFiles) {
        const path = join(root, SKILL, "features", f);
        if (!existsSync(path)) {
            problems.push(`feature file ${f} is linked but missing`);
            continue;
        }
        const h2 = readFileSync(path, "utf8")
            .split("\n")
            .filter((l) => l.startsWith("## "))
            .map((l) => l.slice(3).trim());
        for (const s of SECTIONS) if (!h2.includes(s)) problems.push(`${f} has no "## ${s}"`);
    }
    return {
        ok: problems.length === 0,
        routeFiles: files,
        routes: routes.map((r) => r.route),
        mapRows: rows.length,
        featureFiles,
        tourStops: TOUR.map((s) => s.path),
        problems,
        ...(problems.length
            ? { hint: `Update ${SKILL}/features/ and TOUR in scripts/verify/project.mjs.` }
            : {}),
    };
}

export default {
    name: "event-booking-system-client",
    defaultWidths: "390,1440",
    settle,
    go,

    // Builds (unless --no-build) and serves dist/ with vite preview on a free port.
    async startApp(instance, args) {
        const revision = sourceRevision(instance.root);
        const mocks = String(args.mocks ?? "on");
        if (!["on", "off"].includes(mocks))
            throw new VerifyError(`Bad --mocks "${mocks}".`, "Use --mocks on or --mocks off.");
        const build = { mocks: mocks === "on", api: String(args.api ?? DEFAULT_API) };
        if (!args["no-build"]) {
            try {
                execFileSync(join("node_modules", ".bin", "vite"), ["build"], {
                    cwd: instance.root,
                    stdio: "pipe",
                    // Process env beats .env.local, so the flags decide.
                    env: {
                        ...process.env,
                        VITE_USE_MOCKS: String(build.mocks),
                        VITE_API_URL: build.api,
                    },
                });
            } catch (err) {
                throw new VerifyError(
                    `vite build failed: ${String(err.stderr ?? err.message).slice(-600)}`,
                    "Fix the build (npm run build), then run `up` again.",
                );
            }
        }
        const port = await freePort();
        const proc = instance.start("app", join("node_modules", ".bin", "vite"), [
            "preview",
            // vite.config.js sets the base for `build` only; preview needs it too.
            "--base",
            BASE_PATH,
            "--host",
            "127.0.0.1",
            "--port",
            String(port),
            "--strictPort",
        ]);
        const base = `http://127.0.0.1:${port}${BASE_PATH}`;
        await waitForHttp(base, "vite preview");
        writeFileSync(
            buildFile(instance.root),
            JSON.stringify(args["no-build"] ? { ...build, note: "not rebuilt" } : build) + "\n",
        );
        return {
            ...proc,
            base,
            revision: args["no-build"] ? `${revision} (not rebuilt)` : revision,
        };
    },

    async doctor(page) {
        const build = readBuild(ROOT);
        const mounted = await page.run(`Boolean(document.querySelector("#app")?.__vue_app__)`);
        const checks = [{ check: "Vue app mounted", ok: mounted }];
        if (mounted) {
            checks.push({
                check: "current page",
                ok: true,
                detail: await page.run(`${ROUTER}.currentRoute.value.fullPath`),
            });
        }
        checks.push({
            check: "build mode",
            ok: Boolean(build),
            detail: build
                ? `mocks ${build.mocks ? "on (src/mods/*/mocks/)" : "off"}, API ${build.api}${build.note ? ` (${build.note})` : ""}`
                : "unknown: run `down` then `up`",
        });
        return { checks };
    },

    help: [
        "up options: --mocks on|off (default on: VITE_USE_MOCKS) --api <url> (default http://localhost:3000/api/v1: VITE_API_URL)",
        "flow <name> [--width 390,1440]     run a whole journey once per width, a screenshot per step; `flow --list` names them",
        "map-check                          the feature map and flow tour cover every router path (no browser needed)",
    ],

    commands: {
        flow(args, { withPage, root, rel }) {
            if (args.list || !args._[0]) {
                return {
                    ok: true,
                    flows: Object.fromEntries(Object.entries(flows).map(([k, f]) => [k, f.about])),
                };
            }
            const flow = flows[args._[0]];
            if (!flow)
                throw new VerifyError(
                    `No flow "${args._[0]}".`,
                    `Flows: ${Object.keys(flows).join(", ")}.`,
                );
            return withPage(async (page, state) => {
                const started = Date.now();
                const runs = [];
                for (const width of widths(args.width, "390,1440")) {
                    await page.setWidth(width);
                    const shot = async (name, { wait = true } = {}) => {
                        if (wait) await settle(page);
                        const file = join(root, state.evidence, `${name}-${width}.png`);
                        return (await page.screenshot(file)).map(rel);
                    };
                    const result = await flow.run(page, shot, {
                        base: state.base,
                        width,
                        state,
                        build: readBuild(root),
                    });
                    runs.push({ width, ...result });
                }
                return {
                    ok: runs.every((r) => r.ok),
                    flow: args._[0],
                    seconds: Math.round((Date.now() - started) / 100) / 10,
                    runs,
                };
            });
        },

        "map-check"(args, { root }) {
            return mapCheck(root);
        },
    },
};
