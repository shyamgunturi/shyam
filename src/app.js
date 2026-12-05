import { FILTERS, PROFILE, PROJECTS, SKILLS, TIMELINE } from "./data.js";
import { filterProjects, mailtoLink, searchCommands, validateContact } from "./logic.js";
import { MotionCapture } from "./mocap.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- content ---------- */
$("summary").textContent = PROFILE.summary;
$("year").textContent = new Date().getFullYear();
$("mail-link").href = `mailto:${PROFILE.email}`;
$("li-link").href = PROFILE.linkedin;
$("gh-link").href = PROFILE.github;
const words = [...new Set(PROJECTS.flatMap((p) => p.stack))];
$("marquee").innerHTML = [...words, ...words].map((w) => `<span>${esc(w)}</span>`).join("");
$("skills").innerHTML = Object.entries(SKILLS).map(([g, list]) => `<div class="skill-group"><h3>// ${esc(g)}</h3><div class="chips">${list.map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>`).join("");
$("timeline").insertAdjacentHTML("beforeend", TIMELINE.map((t, i) => `<li class="reveal" style="--d:${i * 0.08}s"><time>${esc(t.when)}</time><h3>${esc(t.what)}</h3><div class="where">${esc(t.where)}</div><p>${esc(t.note)}</p></li>`).join(""));

/* ---------- projects ---------- */
let tag = "all";
$("filters").innerHTML = FILTERS.map(([k, l]) => `<button role="tab" data-tag="${k}" aria-selected="${k === tag}">${l}</button>`).join("");
const thumb = (p) => p.shot
  ? `<img src="assets/shots/${p.shot}.jpg" alt="${esc(p.name)} screenshot" loading="lazy">`
  : `<div class="ph"><div>${esc(p.name)}<small>${esc(p.tagline)}</small></div></div>`;
$("grid").innerHTML = PROJECTS.map((p, i) => `
  <button class="card reveal ${i === 0 ? "featured" : ""}" data-id="${p.id}" style="--accent:${p.accent};--d:${(i % 3) * 0.08}s" data-tilt-card>
    <span class="glare"></span>
    <div class="thumb">${thumb(p)}</div>
    <div class="card-body"><h3><i></i>${esc(p.name)}</h3><p>${esc(p.tagline)}</p><div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div></div>
  </button>`).join("");

function applyFilter() {
  const keep = new Set(filterProjects(PROJECTS, tag).map((p) => p.id));
  // FLIP animation: record positions, toggle, then animate from old to new.
  const cards = [...document.querySelectorAll(".card")];
  const first = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
  cards.forEach((c) => c.classList.toggle("out", !keep.has(c.dataset.id)));
  if (reduce) return;
  cards.filter((c) => keep.has(c.dataset.id)).forEach((c) => {
    const a = first.get(c), b = c.getBoundingClientRect();
    if (!a.width) return;
    c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
  });
}
$("filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tag]"); if (!b) return;
  tag = b.dataset.tag;
  document.querySelectorAll("[data-tag]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  applyFilter();
});

function openCase(id) {
  const p = PROJECTS.find((x) => x.id === id);
  const d = $("case");
  d.style.setProperty("--accent", p.accent);
  d.innerHTML = `<button class="close" aria-label="Close" data-close>✕</button>
    <div class="thumb">${thumb(p)}</div>
    <div class="case-body"><p class="eyebrow">${p.tags.map((t) => FILTERS.find(([k]) => k === t)[1]).join(" · ")}</p>
      <h2 id="case-title">${esc(p.name)}</h2><p class="sub">${esc(p.tagline)}</p>
      <ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
      <div class="case-actions"><a class="btn primary" href="${p.live}" target="_blank" rel="noopener">Open live ↗</a><a class="btn ghost" href="${p.repo}" target="_blank" rel="noopener">View code</a></div></div>`;
  d.showModal();
}
$("grid").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) openCase(c.dataset.id); });
$("case").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target === $("case")) $("case").close(); });

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ---------- counters ---------- */
const countIO = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (!en.isIntersecting) return;
  const el = en.target, to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
  countIO.unobserve(el);
  if (reduce) { el.textContent = to.toFixed(dec); return; }
  const t0 = performance.now();
  const tick = (t) => { const k = Math.min(1, (t - t0) / 1400), e = 1 - (1 - k) ** 3; el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));

/* ---------- role scramble ---------- */
const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
let roleIdx = 0;
function scrambleTo(el, text) {
  if (reduce) { el.textContent = text; return; }
  const from = el.textContent, len = Math.max(from.length, text.length), start = performance.now();
  const frame = (t) => {
    const k = (t - start) / 700; let out = "";
    for (let i = 0; i < len; i++) {
      const done = k > (i / len) * 0.7 + 0.3;
      out += done ? (text[i] ?? "") : (i < len * k + 2 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : (from[i] ?? ""));
    }
    el.textContent = out;
    if (k < 1) requestAnimationFrame(frame); else el.textContent = text;
  };
  requestAnimationFrame(frame);
}
setInterval(() => { roleIdx = (roleIdx + 1) % PROFILE.roles.length; scrambleTo($("role"), PROFILE.roles[roleIdx]); }, 2800);

/* ---------- particle field (follows pointer or motion capture) ---------- */
const canvas = $("field"), ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = Math.min(2, devicePixelRatio || 1), pts = [];
const attractor = { x: -1e4, y: -1e4, strength: 0, source: "pointer" };
function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * DPR; canvas.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = Math.round(Math.min(140, (W * H) / 9000));
  pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r: Math.random() * 1.6 + 0.6 }));
}
addEventListener("resize", resize); resize();
function step() {
  ctx.clearRect(0, 0, W, H);
  const ax = attractor.x, ay = attractor.y, s = attractor.strength;
  for (const p of pts) {
    const dx = ax - p.x, dy = ay - p.y, d2 = dx * dx + dy * dy;
    if (s > 0 && d2 < 260 * 260) { const f = (s * 0.06) / Math.max(30, Math.sqrt(d2)); p.vx += dx * f * 0.02; p.vy += dy * f * 0.02; }
    p.vx *= 0.985; p.vy *= 0.985;
    p.vx += (Math.random() - 0.5) * 0.02; p.vy += (Math.random() - 0.5) * 0.02;
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
    p.x = Math.max(0, Math.min(W, p.x)); p.y = Math.max(0, Math.min(H, p.y));
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 120 * 120) { ctx.strokeStyle = `rgba(110,150,255,${(1 - Math.sqrt(d2) / 120) * 0.28})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
  }
  for (const p of pts) {
    const near = s > 0 && (p.x - ax) ** 2 + (p.y - ay) ** 2 < 140 * 140;
    ctx.fillStyle = near ? "#9ec5ff" : "rgba(160,185,255,0.7)";
    ctx.beginPath(); ctx.arc(p.x, p.y, near ? p.r + 1 : p.r, 0, Math.PI * 2); ctx.fill();
  }
  if (attractor.source === "camera" && s > 0) {
    ctx.strokeStyle = "rgba(74,222,128,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 26 + Math.sin(performance.now() / 200) * 4, 0, Math.PI * 2); ctx.stroke();
  }
  attractor.strength *= attractor.source === "camera" ? 0.97 : 0.995;
  requestAnimationFrame(step);
}
if (!reduce) requestAnimationFrame(step); else { step(); }
const hero = document.querySelector(".hero");
hero.addEventListener("pointermove", (e) => {
  if (attractor.source === "camera") return;
  const r = canvas.getBoundingClientRect();
  attractor.x = e.clientX - r.left; attractor.y = e.clientY - r.top; attractor.strength = 1;
});

/* ---------- motion capture (camera, on-device frame differencing) ---------- */
const mocap = new MotionCapture($("cam"), $("cam-preview"));
mocap.onMotion = ({ x, y, energy }) => {
  // Mirror x so moving your hand right moves the field right, like a mirror.
  attractor.source = "camera"; attractor.x = (1 - x) * W; attractor.y = y * H; attractor.strength = Math.min(1.6, 0.6 + energy * 8);
};
$("mocap").addEventListener("click", async () => {
  const on = $("mocap").getAttribute("aria-pressed") === "true";
  if (on) {
    mocap.stop(); attractor.source = "pointer";
    $("mocap").setAttribute("aria-pressed", "false"); $("mocap-label").textContent = "Wave to interact: motion capture";
    $("mocap-note").textContent = "Camera off.";
    return;
  }
  $("mocap-label").textContent = "Starting camera…";
  try {
    await mocap.start();
    $("mocap").setAttribute("aria-pressed", "true"); $("mocap-label").textContent = "Motion capture on: wave your hand";
    $("mocap-note").textContent = "Tracking movement on this device. Click again to turn the camera off.";
  } catch (err) {
    $("mocap-label").textContent = "Wave to interact: motion capture";
    $("mocap-note").textContent = err.name === "NotAllowedError" ? "Camera permission was declined, so the field follows your mouse instead." : "No camera found. The field follows your mouse or finger instead.";
  }
});

/* ---------- 3D tilt + glare ---------- */
function tilt(el, max = 10) {
  el.addEventListener("pointermove", (e) => {
    if (reduce || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)`;
    el.style.setProperty("--gx", `${px * 100}%`); el.style.setProperty("--gy", `${py * 100}%`);
  });
  el.addEventListener("pointerleave", () => (el.style.transform = ""));
}
document.querySelectorAll("[data-tilt-card]").forEach((el) => tilt(el, 8));
document.querySelectorAll("[data-tilt]").forEach((el) => tilt(el, 14));

/* ---------- magnetic buttons + custom cursor ---------- */
if (finePointer && !reduce) {
  document.body.classList.add("has-cursor");
  const cur = $("cursor"); let cx = 0, cy = 0, tx = 0, ty = 0;
  addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
  (function loop() { cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cur.style.transform = `translate(${cx - 17}px, ${cy - 17}px)`; requestAnimationFrame(loop); })();
  cur.style.left = cur.style.top = "0";
  document.addEventListener("pointerover", (e) => cur.classList.toggle("big", !!e.target.closest("a, button, .card, input, textarea")));
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`; });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
}

/* ---------- scroll: progress, nav hide, active section, timeline draw ---------- */
let lastY = 0;
const sections = ["work", "about", "journey", "contact"].map((id) => $(id));
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  $("progress").style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  $("nav").classList.toggle("hide", y > lastY && y > 400); lastY = y;
  const cur = sections.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.4);
  document.querySelectorAll(".nav nav a").forEach((a) => a.classList.toggle("on", cur && a.getAttribute("href") === `#${cur.id}`));
  const tl = $("timeline").getBoundingClientRect();
  $("tl-line").style.setProperty("--p", Math.max(0, Math.min(1, (innerHeight * 0.7 - tl.top) / tl.height)).toFixed(3));
  if (!reduce) document.querySelector(".hero-inner").style.transform = `translateY(${Math.min(y, innerHeight) * 0.25}px)`;
}
addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* ---------- command palette ---------- */
const COMMANDS = [
  ...PROJECTS.map((p) => ({ label: `Open ${p.name}`, hint: p.tagline, run: () => openCase(p.id) })),
  ...["work", "about", "journey", "contact"].map((s) => ({ label: `Go to ${s[0].toUpperCase() + s.slice(1)}`, hint: "section", run: () => $(s).scrollIntoView() })),
  { label: "Download CV (AI Engineering)", hint: "pdf", run: () => (location.href = "assets/cv/Shyam-Gunturi-CV-AI-Engineering.pdf") },
  { label: "Download CV (Data & AI)", hint: "pdf", run: () => (location.href = "assets/cv/Shyam-Gunturi-CV-Data-and-AI.pdf") },
  { label: "Email Shyam", hint: PROFILE.email, run: () => (location.href = `mailto:${PROFILE.email}`) },
  { label: "Open GitHub", hint: "github.com/shyamgunturi", run: () => open(PROFILE.github, "_blank") },
  { label: "Open LinkedIn", hint: "linkedin", run: () => open(PROFILE.linkedin, "_blank") },
  { label: "Toggle motion capture", hint: "camera", run: () => $("mocap").click() },
];
let results = COMMANDS, sel = 0;
function renderPalette() {
  results = searchCommands(COMMANDS, $("palette-q").value);
  sel = Math.min(sel, Math.max(0, results.length - 1));
  $("palette-list").innerHTML = results.map((c, i) => `<li data-i="${i}" class="${i === sel ? "on" : ""}">${esc(c.label)}<small>${esc(c.hint || "")}</small></li>`).join("") || `<li>No matches</li>`;
}
function openPalette() { $("palette-q").value = ""; sel = 0; renderPalette(); $("palette").showModal(); $("palette-q").focus(); }
function runSel() { const c = results[sel]; if (c) { $("palette").close(); c.run(); } }
$("open-palette").addEventListener("click", openPalette);
addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("palette").open ? $("palette").close() : openPalette(); } });
$("palette-q").addEventListener("input", () => { sel = 0; renderPalette(); });
$("palette-q").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel = Math.min(results.length - 1, sel + 1); renderPalette(); e.preventDefault(); }
  if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); renderPalette(); e.preventDefault(); }
  if (e.key === "Enter") { e.preventDefault(); runSel(); }
});
$("palette-list").addEventListener("click", (e) => { const li = e.target.closest("[data-i]"); if (li) { sel = +li.dataset.i; runSel(); } });
$("palette").addEventListener("click", (e) => { if (e.target === $("palette")) $("palette").close(); });

/* ---------- contact form ---------- */
// FormSubmit relays the message to Shyam's inbox (no server needed). If it fails, a pre-filled email opens instead.
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${PROFILE.email}`;
$("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, data = Object.fromEntries(new FormData(f));
  f.querySelectorAll(".field-err").forEach((x) => x.remove());
  f.querySelectorAll(".bad").forEach((x) => x.classList.remove("bad"));
  if (data._honey) return; // bot
  const errs = validateContact(data);
  if (Object.keys(errs).length) {
    for (const [k, m] of Object.entries(errs)) { const el = f.elements[k]; el.classList.add("bad"); el.insertAdjacentHTML("afterend", `<span class="field-err">${esc(m)}</span>`); }
    f.querySelector(".bad").focus(); return;
  }
  const status = $("form-status"), btn = f.querySelector("button");
  btn.disabled = true; status.className = "form-status"; status.textContent = "Sending…";
  try {
    const r = await fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name: data.name, email: data.email, message: data.message, _subject: `Portfolio message from ${data.name}`, _template: "table", _captcha: "false" }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === "false") throw new Error(j.message || "Send failed");
    status.className = "form-status ok"; status.textContent = "Thanks! Your message is on its way. I’ll reply by email.";
    f.reset();
  } catch {
    status.className = "form-status err";
    status.innerHTML = `Couldn’t send from here. <a href="${mailtoLink(PROFILE.email, data)}">Open it in your email app instead</a>.`;
  } finally { btn.disabled = false; }
});

/* ---------- intro, split headline, word reveals ---------- */
const splitChars = (el) => { el.innerHTML = [...el.textContent].map((c, i) => c === " " ? " " : `<span class="ch" style="--i:${i}">${esc(c)}</span>`).join(""); };
const introName = $("intro-name");
introName.innerHTML = [...introName.textContent].map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : c}</span>`).join("");
splitChars($("hello"));
function startHero() { $("hello").classList.add("go"); document.querySelectorAll(".hero .reveal").forEach((el) => el.classList.add("in")); }
if (reduce || sessionStorage.getItem("seen-intro")) { $("intro").remove(); startHero(); }
else {
  setTimeout(() => { $("intro").classList.add("done"); startHero(); try { sessionStorage.setItem("seen-intro", "1"); } catch { /* ignore */ } }, 1250);
  setTimeout(() => $("intro")?.remove(), 2300);
}
document.querySelectorAll(".section h2").forEach((h) => {
  h.classList.add("words");
  h.innerHTML = h.textContent.split(" ").map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(" ");
  io.observe(h);
});

/* ---------- LifeOS "Nova" visual ---------- */
function novaHTML() {
  return `<div class="nova"><div class="label">LifeOS<small>Nova voice assistant · Gemini</small></div><span class="halo"></span><span class="halo"></span><span class="halo"></span><div class="orb"></div>
    <div class="bubble">“Add £12 lunch to expenses”</div><div class="bubble l">✓ Added to Food · £12.00</div>
    <div class="wave">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div></div>`;
}
document.querySelector('.card[data-id="lifeos"] .thumb').innerHTML = novaHTML();
const _openCase = openCase;
$("grid").addEventListener("click", (e) => { const c = e.target.closest('.card[data-id="lifeos"]'); if (c) setTimeout(() => { const t = document.querySelector("#case .thumb"); if (t) t.innerHTML = novaHTML(); }, 0); });
void _openCase;

/* ---------- recruiter view ---------- */
$("open-hire").addEventListener("click", () => $("hire").showModal());
$("hire").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target === $("hire")) $("hire").close(); });
COMMANDS.unshift({ label: "Hiring? 30-second view", hint: "recruiters", run: () => $("hire").showModal() });

/* ---------- live GitHub activity (public API, no token) ---------- */
const ago = (iso) => { const m = (Date.now() - Date.parse(iso)) / 60000; return m < 60 ? `${Math.round(m)}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
(async () => {
  try {
    const [u, ev] = await Promise.all([
      fetch("https://api.github.com/users/shyamgunturi").then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      fetch("https://api.github.com/users/shyamgunturi/events/public?per_page=30").then((r) => (r.ok ? r.json() : [])),
    ]);
    const pushes = ev.filter((e) => e.type === "PushEvent");
    const seen = new Set(), feed = [];
    for (const e of pushes) {
      const repo = e.repo.name.split("/")[1];
      if (seen.has(repo)) continue; seen.add(repo);
      const msg = e.payload.commits?.[e.payload.commits.length - 1]?.message?.split("\n")[0] ?? "Pushed changes";
      feed.push({ repo, msg, at: e.created_at });
      if (feed.length === 5) break;
    }
    $("gh-body").innerHTML = `<div class="gh-stat"><b>${u.public_repos}</b><span>public repositories</span></div>
      <ul class="gh-feed">${feed.map((f, i) => `<li style="--i:${i}"><span><a href="https://github.com/shyamgunturi/${esc(f.repo)}" target="_blank" rel="noopener">${esc(f.repo)}</a> · ${esc(f.msg.slice(0, 70))}</span><span>${ago(f.at)}</span></li>`).join("") || `<li class="gh-muted">No public pushes in the last 90 days.</li>`}</ul>`;
  } catch {
    $("gh-body").innerHTML = `<span class="gh-muted">GitHub is busy right now. See everything at <a href="${PROFILE.github}" target="_blank" rel="noopener">github.com/shyamgunturi</a>.</span>`;
  }
})();
