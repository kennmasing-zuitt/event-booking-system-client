// verify project layer: Event Booking System client (Vue 3 + Vite, served under the GitHub
// Pages base path). The shared half is core.mjs + cli.mjs (Hermes skill `verify-core`). This
// file says how to build, serve, move around and run whole journeys, and holds map-check.
// Keep selectors here, not in the skill text.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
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
        about: "Header links (phone menu below 768 px), brand link back home, Not found's Back to home.",
        async run(page, shot, { base }) {
            const steps = [];
            const step = async (name, at, ok, file, extra = {}) =>
                steps.push({ step: name, ...at, ok, ...extra, files: await shot(file) });

            let at = await open(page, base, "/");
            await step("start on Home", at, at.path === "/", "nav-1-home");

            await useNav(page, "About");
            at = await where(page);
            const closed = !(await page.run(menuOpen));
            await step("About link", at, at.path === "/about" && closed, "nav-2-about", {
                menuClosed: closed,
            });

            await useNav(page, "Home");
            at = await where(page);
            await step(
                "Home link",
                at,
                at.path === "/" && !(await page.run(menuOpen)),
                "nav-3-home",
            );

            await go(page, "/about");
            await click(page, `document.querySelector(".navbar-brand")`, "the brand link");
            await settle(page);
            at = await where(page);
            await step("brand link", at, at.path === "/", "nav-4-brand");

            at = await open(page, base, "/this-page-does-not-exist");
            await step("unknown address", at, at.h1 === "404", "nav-5-not-found");
            await click(
                page,
                byText("a", "Back to home", "document.querySelector('main')"),
                "Back to home",
            );
            await settle(page);
            at = await where(page);
            await step("Back to home", at, at.path === "/", "nav-6-back-home");

            return { ok: steps.every((s) => s.ok), steps };
        },
    },
};

// One stop per router path (the catch-all through an unknown address), for `flow tour` and
// map-check. `h1` is the heading the page must show.
export const TOUR = [
    { path: "/", h1: "Home" },
    { path: "/about", h1: "About" },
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
        if (!args["no-build"]) {
            try {
                execFileSync(join("node_modules", ".bin", "vite"), ["build"], {
                    cwd: instance.root,
                    stdio: "pipe",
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
        return {
            ...proc,
            base,
            revision: args["no-build"] ? `${revision} (not rebuilt)` : revision,
        };
    },

    async doctor(page) {
        const mounted = await page.run(`Boolean(document.querySelector("#app")?.__vue_app__)`);
        const checks = [{ check: "Vue app mounted", ok: mounted }];
        if (mounted) {
            checks.push({
                check: "current page",
                ok: true,
                detail: await page.run(`${ROUTER}.currentRoute.value.fullPath`),
            });
        }
        return { checks };
    },

    help: [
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
                    const result = await flow.run(page, shot, { base: state.base, width });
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
