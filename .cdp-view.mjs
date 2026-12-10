// Temporary CDP inspection helper (not part of the app).
// Usage: node .cdp-view.mjs <width> <height> <route-name> <outfile>
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROUTES = {
  home: "/",
  login: "/login",
  subjects: "/subjects",
  lessons: "/all-lessons",
  quizzes: "/quizzes",
  meetings: "/meetings",
  assignments: "/assignments",
  profile: "/profile",
  upload: "/upload",
  admin: "/admin",
  adduser: "/add-user",
};

const args = process.argv.slice(2);
const WIDTH = parseInt(args[0] || "1440", 10);
const HEIGHT = parseInt(args[1] || "900", 10);
const ROUTE = ROUTES[args[2] || "home"];
const OUT = args[3] || "/tmp/shot.png";

const list = await (await fetch("http://127.0.0.1:9333/json")).json();
const page = list.find((t) => t.type === "page");
if (!page) throw new Error("no page target");

const ws = new WebSocket(page.webSocketDebuggerUrl);
let msgId = 0;
const pending = new Map();
const eventResolvers = {};
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id !== undefined) {
    const p = pending.get(m.id);
    if (p) {
      pending.delete(m.id);
      p.resolve(m.result ?? null);
    }
  } else if (m.method) {
    if (eventResolvers[m.method]) {
      const r = eventResolvers[m.method];
      delete eventResolvers[m.method];
      r(m);
    }
  }
};

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

const evalExpr = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r && r.error) throw new Error(JSON.stringify(r.error));
  const robj = r && r.result;
  if (!robj) return null;
  if (robj.type === "undefined") return null;
  return robj.value !== undefined ? robj.value : JSON.stringify(robj);
};

await new Promise((r) => (ws.onopen = r));
await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
await send("Page.enable");
await send("Runtime.enable");
await send("Page.navigate", { url: "http://localhost:5199/" });
await sleep(1200);
await evalExpr("localStorage.setItem('user', JSON.stringify({ id: 1, userId: 1, role: 'guest', name: 'Guest User', email: 'guest@otu.eg' }))");
await send("Page.navigate", { url: "http://localhost:5199" + ROUTE });
await sleep(1800);

const expr = `(() => {
  const vw = window.innerWidth;
  const d = document.documentElement;
  const shell = document.querySelector('.page-shell');
  const main = document.querySelector('main');
  const footer = document.querySelector('footer');
  const info = { vw, scrollWidth: d.scrollWidth };
  for (const pair of [['shell', shell], ['main', main], ['footer', footer]]) {
    const el = pair[1];
    if (!el) { info[pair[0]] = null; continue; }
    const r = el.getBoundingClientRect();
    info[pair[0]] = { left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1) };
  }
  let maxRight = null;
  if (main) {
    for (const el of main.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (!maxRight || r.right > maxRight.right) maxRight = { right: +r.right.toFixed(1), tag: el.tagName, cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 40) };
    }
  }
  info.maxRight = maxRight;
  const overflows = [];
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      overflows.push({ tag: el.tagName, cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 60) });
    }
  }
  info.overflowEls = overflows.slice(0, 10);
  return JSON.stringify(info);
})()`;

const info = await evalExpr(expr);
console.log("=== " + ROUTE + " @ " + WIDTH + "x" + HEIGHT);
console.log(info);
await sleep(500);
await send("Page.captureScreenshot", { format: "png", path: OUT });
console.log("saved " + OUT);
process.exit(0);
