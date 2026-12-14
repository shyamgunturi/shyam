// SHYAM·OS 2090: interface logic. Content comes from ../src/data.js, the same source as the classic site.
import { FILTERS, PROFILE, PROJECTS, SKILLS, TIMELINE } from "../src/data.js";
import { filterProjects, mailtoLink, validateContact } from "../src/logic.js";
import { ask, SUGGESTIONS } from "./echo.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const byId = (id) => PROJECTS.find((p) => p.id === id);
const shot = (p) => (p.shot ? `../assets/shots/${p.shot}.jpg` : "");
const CV = "../assets/cv/Shyam-Gunturi-CV-AI-Engineering.pdf";

/* ---------- boot ---------- */
const BOOT = [
  "<b>SHYAM·OS 2090.1</b>  · cold start",
  `> mounting ${PROJECTS.length} artifacts ............ <em>live</em>`,
  "> verifying figures against tests ......... <em>ok</em>",
  "> waking ECHO (answers from real data only) <em>ok</em>",
  `> subject: ${PROFILE.name.toUpperCase()} · status <em>AVAILABLE JUNE 2027</em>`,
];
let booted = false;
function finishBoot() { if (booted) return; booted = true; document.body.classList.remove("booting"); glitch(); }
function boot() {
  const seen = sessionStorage.getItem("os2090");
  if (reduce || seen) { $("boot-log").innerHTML = BOOT.join("\n"); setTimeout(finishBoot, reduce ? 50 : 500); return; }
  sessionStorage.setItem("os2090", "1");
  let i = 0;
  const step = () => { if (booted) return; $("boot-log").innerHTML = BOOT.slice(0, ++i).join("\n"); if (i < BOOT.length) setTimeout(step, 260); else setTimeout(finishBoot, 650); };
  setTimeout(step, 250);
  const skip = () => finishBoot();
  addEventListener("keydown", skip, { once: true }); $("boot").addEventListener("pointerdown", skip, { once: true });
}
try { boot(); } catch { finishBoot(); }

/* ---------- static content ---------- */
const featured = PROJECTS.filter((p) => p.featured);
$("art-count").textContent = PROJECTS.length;
$("vitals").innerHTML = [
  [`${PROJECTS.length}`, "live, tested projects"],
  ["50 / 50", "AI-agent runs, 0 data lost"],
  ["R² 0.85", "house-price model, test set"],
  ["Jun 2027", "available to start"],
].map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join("");
$("rail").innerHTML = PROJECTS.map((p) => `<li><button data-open="${p.id}" style="--acc:${p.accent}">${esc(p.name)}<small>${esc(p.metric)}</small></button></li>`).join("");

let filter = "all";
$("filters").innerHTML = FILTERS.map(([k, l]) => `<button data-filter="${k}" aria-pressed="${k === filter}">${l}</button>`).join("");
$("tiles").innerHTML = PROJECTS.map((p) => `
  <button class="tile" data-open="${p.id}" style="--acc:${p.accent}">
    <div class="shot">${p.shot ? `<img src="${shot(p)}" alt="" loading="lazy">` : ""}</div>
    <div class="body"><h3><i></i>${esc(p.name)}</h3><p>${esc(p.tagline)}</p><span class="metric">${esc(p.metric)}</span></div>
  </button>`).join("");
$("filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-filter]"); if (!b) return;
  filter = b.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  const keep = new Set(filterProjects(PROJECTS, filter).map((p) => p.id));
  document.querySelectorAll(".tile").forEach((t) => (t.hidden = !keep.has(t.dataset.open)));
});
$("chrono").innerHTML = TIMELINE.map((t) => `<li><time>${esc(t.when)}</time><h3>${esc(t.what)}</h3><div class="where">${esc(t.where)}</div><p>${esc(t.note)}</p></li>`).join("");
$("skillmap").innerHTML = Object.entries(SKILLS).map(([g, l]) => `<div><h3>${esc(g)}</h3><div class="chips">${l.map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>`).join("");
$("ch-mail").href = `mailto:${PROFILE.email}`; $("ch-li").href = PROFILE.linkedin; $("ch-gh").href = PROFILE.github;

/* ---------- clock and role ---------- */
const tick = () => { const d = new Date(); $("clock").textContent = `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} · ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`; };
tick(); setInterval(tick, 1000);
if (!reduce) {
  let r = 0;
  setInterval(() => { r = (r + 1) % PROFILE.roles.length; const el = $("role"); el.animate([{ opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "none" }], 500); el.textContent = PROFILE.roles[r]; }, 3200);
}
function glitch() { if (reduce) return; const h = document.querySelector(".holo"); h.classList.add("glitch"); setTimeout(() => h.classList.remove("glitch"), 180); }
if (!reduce) setInterval(() => { if (Math.random() < 0.5) glitch(); }, 4200);

/* ---------- modes ---------- */
let mode = "orbit", world = null;
function setMode(m, { focus = true, fromEcho = false } = {}) {
  mode = m;
  document.querySelectorAll(".modes [data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  document.querySelectorAll(".mode").forEach((s) => s.classList.toggle("is-on", s.id === `m-${m}`));
  document.body.classList.toggle("sheet-open", m !== "orbit");
  world?.setDim(m === "orbit" ? 0 : 1);
  if (focus && m !== "orbit") $(`m-${m}`).focus({ preventScroll: true });
  history.replaceState(null, "", m === "orbit" ? location.pathname : `#${m}`);
  if (!fromEcho) $("echo-log").replaceChildren(); // a fresh view starts with a clear console
}
document.addEventListener("click", (e) => {
  const m = e.target.closest("[data-mode]"); if (m) { e.preventDefault(); setMode(m.dataset.mode); return; }
  const o = e.target.closest("[data-open]"); if (o) openDossier(o.dataset.open);
});

/* ---------- dossier ---------- */
const order = PROJECTS.map((p) => p.id);
function openDossier(id) {
  const p = byId(id); if (!p) return;
  const i = order.indexOf(id), prev = byId(order[(i - 1 + order.length) % order.length]), next = byId(order[(i + 1) % order.length]);
  const d = $("dossier");
  d.style.setProperty("--acc", p.accent);
  d.innerHTML = `
    <div class="d-top"><button data-nav="${prev.id}" aria-label="Previous project">←</button><button data-nav="${next.id}" aria-label="Next project">→</button><button data-close aria-label="Close">✕</button></div>
    <div class="d-shot">${p.shot ? `<img src="${shot(p)}" alt="${esc(p.name)} screenshot">` : ""}</div>
    <div class="d-body">
      <p class="kicker">Artifact ${String(i + 1).padStart(2, "0")} / ${PROJECTS.length} · ${p.tags.map((t) => FILTERS.find(([k]) => k === t)[1]).join(" · ")}</p>
      <h2 id="d-title">${esc(p.name)}</h2><p class="d-tag">${esc(p.tagline)}</p>
      <p class="d-metric">${esc(p.metric)}</p>
      <div class="d-actions"><a class="btn primary" href="${p.live}" target="_blank" rel="noopener">${esc(p.liveLabel || "Open live")} ↗</a>${p.v2090 ? `<a class="btn" href="${p.v2090}" target="_blank" rel="noopener">2090 version ↗</a>` : ""}<a class="btn" href="${p.repo}" target="_blank" rel="noopener">View code</a></div>
      <h3>The problem</h3><p class="txt">${esc(p.problem)}</p>
      <h3>What was built</h3><ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <h3>Results</h3><ul class="res">${p.results.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <h3>Role</h3><p class="txt">${esc(p.role)}</p>
      <h3>Tech</h3><div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
      <div class="d-nav"><button data-nav="${prev.id}">← previous<b>${esc(prev.name)}</b></button><button data-nav="${next.id}">next →<b>${esc(next.name)}</b></button></div>
    </div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  world?.focus(id);
}
$("dossier").addEventListener("click", (e) => {
  const n = e.target.closest("[data-nav]"); if (n) { openDossier(n.dataset.nav); return; }
  if (e.target.closest("[data-close]") || e.target === $("dossier")) $("dossier").close();
});
$("dossier").addEventListener("close", () => world?.focus(null));
$("dossier").addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const b = $("dossier").querySelectorAll(".d-top [data-nav]")[e.key === "ArrowRight" ? 1 : 0]; b?.click(); }
});

/* ---------- 3D world ---------- */
const tip = $("tip"), reticle = $("reticle");
let mouse = [innerWidth / 2, innerHeight / 2];
addEventListener("pointermove", (e) => {
  mouse = [e.clientX, e.clientY];
  if (fine) reticle.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  if (!tip.hidden) { tip.style.left = `${e.clientX}px`; tip.style.top = `${e.clientY}px`; }
});
function hover(id) {
  document.querySelectorAll(".rail button").forEach((b) => b.classList.toggle("hot", b.dataset.open === id));
  reticle.classList.toggle("lock", !!id);
  if (!id || mode !== "orbit") { tip.hidden = true; return; }
  const p = byId(id);
  tip.innerHTML = `<b>${esc(p.name)}</b>${esc(p.tagline)}<br><span>${esc(p.metric)} · select to open</span>`;
  tip.style.left = `${mouse[0]}px`; tip.style.top = `${mouse[1]}px`; tip.hidden = false;
}
document.querySelectorAll(".rail button").forEach((b) => {
  b.addEventListener("pointerenter", () => world?.focus(b.dataset.open));
  b.addEventListener("pointerleave", () => { if (!$("dossier").open) world?.focus(null); });
  b.addEventListener("focus", () => world?.focus(b.dataset.open));
});
(async () => {
  try {
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) throw new Error("no webgl");
    const { createWorld } = await import("./world.js");
    world = await createWorld($("world"), PROJECTS, { reduce, onHover: hover, onSelect: openDossier });
    world.setDim(mode === "orbit" ? 0 : 1);
  } catch (err) {
    console.warn("3D view unavailable, showing the archive instead:", err?.message);
    document.body.classList.add("no-3d");
    if (mode === "orbit") setMode("archive", { focus: false });
  }
})();

/* ---------- ECHO ---------- */
const log = $("echo-log"), input = $("echo-q");
let speak = false;
$("echo-chips").innerHTML = SUGGESTIONS.map((s) => `<button type="button">${esc(s)}</button>`).join("");
$("echo-chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) askEcho(b.textContent); });
$("echo-form").addEventListener("submit", (e) => { e.preventDefault(); askEcho(input.value); input.value = ""; });
addEventListener("keydown", (e) => {
  if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
  if (e.key === "Escape" && mode !== "orbit" && !$("dossier").open) setMode("orbit");
});
function addMsg(cls, html) {
  const m = document.createElement("div"); m.className = `msg ${cls}`; m.innerHTML = html; log.append(m);
  while (log.children.length > 6) log.firstChild.remove();
  log.scrollTop = log.scrollHeight; return m;
}
async function askEcho(q) {
  q = q.trim(); if (!q) return;
  addMsg("me", esc(q));
  const { text, actions } = ask(q);
  const m = addMsg("ai", "");
  document.body.classList.add("thinking");
  if (reduce) m.textContent = text;
  else {
    await new Promise((r) => setTimeout(r, 280));
    const words = text.split(" ");
    for (let i = 1; i <= words.length; i++) { m.innerHTML = esc(words.slice(0, i).join(" ")) + '<span class="caret"></span>'; log.scrollTop = log.scrollHeight; await new Promise((r) => setTimeout(r, 22)); }
    m.textContent = text;
  }
  document.body.classList.remove("thinking");
  if (speak && "speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.02; u.lang = "en-GB"; speechSynthesis.speak(u); }
  for (const a of actions) {
    if (a.type === "open") {
      // don't cover the answer with a pop-up: light the node up and offer a button instead
      const p = byId(a.id); world?.focus(a.id);
      m.insertAdjacentHTML("beforeend", `<br><button class="go" data-open="${p.id}" style="--acc:${p.accent}">Open ${esc(p.name)} →</button>`);
      log.scrollTop = log.scrollHeight;
    }
    if (a.type === "mode") setMode(a.id, { focus: false, fromEcho: true });
    if (a.type === "cv") { const l = document.createElement("a"); l.href = CV; l.download = ""; l.click(); }
  }
}
$("echo-voice").addEventListener("click", (e) => { speak = !speak; e.currentTarget.setAttribute("aria-pressed", String(speak)); e.currentTarget.textContent = speak ? "🔊" : "🔈"; if (!speak) speechSynthesis?.cancel(); });
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const mic = $("echo-mic"); mic.hidden = false;
  let rec = null;
  mic.addEventListener("click", () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = "en-GB"; rec.interimResults = true;
    mic.classList.add("listening");
    rec.onresult = (e) => { const r = e.results[e.results.length - 1]; input.value = r[0].transcript; if (r.isFinal) { askEcho(input.value); input.value = ""; } };
    rec.onend = rec.onerror = () => { mic.classList.remove("listening"); rec = null; };
    rec.start();
  });
}

/* ---------- transmit (same relay as the classic site) ---------- */
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${PROFILE.email}`;
$("transmit").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, data = Object.fromEntries(new FormData(f));
  f.querySelectorAll(".field-err").forEach((x) => x.remove()); f.querySelectorAll(".bad").forEach((x) => x.classList.remove("bad"));
  if (data._honey) return;
  const errs = validateContact(data);
  if (Object.keys(errs).length) {
    for (const [k, msg] of Object.entries(errs)) { const el = f.elements[k]; el.classList.add("bad"); el.insertAdjacentHTML("afterend", `<span class="field-err">${esc(msg)}</span>`); }
    f.querySelector(".bad").focus(); return;
  }
  const status = $("form-status"), btn = f.querySelector("button");
  btn.disabled = true; status.className = "form-status"; status.textContent = "Transmitting…";
  try {
    const r = await fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name: data.name, email: data.email, message: data.message, _subject: `Portfolio (2090) message from ${data.name}`, _template: "table", _captcha: "false" }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === "false") throw new Error();
    status.className = "form-status ok"; status.textContent = "Received. Shyam will reply by email."; f.reset();
  } catch {
    status.className = "form-status err";
    status.innerHTML = `Couldn't send from here. <a href="${mailtoLink(PROFILE.email, data)}">Open it in your email app instead</a>.`;
  } finally { btn.disabled = false; }
});

/* ---------- deep links ---------- */
const start = location.hash.slice(1);
if (["archive", "chrono", "link"].includes(start)) setMode(start, { focus: false });
else if (byId(start)) setTimeout(() => openDossier(start), 900);
