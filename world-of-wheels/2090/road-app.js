// World of Wheels 2090: the Chronoroad.
// The road runs forward through time. Beside it, every car model sold in the US since 1992 is a bar of light
// that starts in its first year and ends in its last, stacked by body type: the height of each wall in a year
// is how many of those models were on sale. Drive, search for a model, or tap a bar.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TYPES, models, stack, yearStats, range, search, narrate } from './road.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- data ---------- */
const LIST = models(window.WOW_DATA.vehicles.cars), BARS = stack(LIST);
const [LO, HI] = range(LIST), YEAR = 5, H = 0.11, ROAD = 4.2;
const zOf = (y) => (y - LO) * YEAR;
const TYPE = Object.fromEntries(TYPES.map((t, i) => [t.id, { ...t, k: TYPES.filter((x) => x.side === t.side).indexOf(t) }]));
const laneX = (id) => TYPE[id].side * (ROAD + 1.3 + TYPE[id].k * 1.15);
$('slider').min = LO; $('slider').max = HI + 0.99;

/* ---------- scene ---------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05060b); scene.fog = new THREE.FogExp2(0x05060b, 0.009);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 3, maxDistance: 120, maxPolarAngle: Math.PI * 0.495, screenSpacePanning: true, rotateSpeed: 0.6 });
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.3, 0.6)); composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight(0x9fb0ff, 0x0a0a12, 0.6));

const LEN = zOf(HI + 1);
// road: dark asphalt, glowing edges, a dashed centre line and a gate at every new year
{ const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, LEN + 160), new THREE.MeshStandardMaterial({ color: 0x0b0c14, roughness: 0.55, metalness: 0.4 }));
  road.rotation.x = -Math.PI / 2; road.position.z = LEN / 2; scene.add(road);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, LEN + 400), new THREE.MeshBasicMaterial({ color: 0x05060b })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, LEN / 2); scene.add(ground);
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, LEN + 160), glow(0x6ad1ff)); e.position.set(s * ROAD, 0.01, LEN / 2); scene.add(e); }
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.015, 1.2), glow(0xffd9a0), Math.ceil((LEN + 160) / 3));
  for (let i = 0; i < dash.count; i++) dash.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0.01, -80 + i * 3)); scene.add(dash);
  const gates = new THREE.InstancedMesh(new THREE.BoxGeometry(ROAD * 2, 0.012, 0.05), glow(0x3a4266), HI - LO + 2);
  for (let y = LO; y <= HI + 1; y++) gates.setMatrixAt(y - LO, new THREE.Matrix4().makeTranslation(0, 0.012, zOf(y))); scene.add(gates);
}
// stars
{ const n = 2000, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 500, 20 + Math.random() * 150, Math.random() * (LEN + 300) - 100], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x5a6290, size: 0.6 }))); }

/* ---------- the walls: one bar per model run ---------- */
// each model is a dotted trail of light: two dashes per year it was on sale, at its height in its lane
const DOTS = []; BARS.forEach((b, bi) => { for (let y = b.from; y <= b.to; y++) for (const f of [0.18, 0.62]) DOTS.push([bi, y, f]); });
const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), DOTS.length);
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sz = new THREE.Vector3(0.3, H * 0.5, YEAR * 0.3);
DOTS.forEach(([bi, y, f], i) => { const b = BARS[bi]; m4.compose(new THREE.Vector3(laneX(b.type), H / 2 + 0.06 + b.slot * H, zOf(y) + YEAR * f + YEAR * 0.15), q0, sz); bars.setMatrixAt(i, m4); });
scene.add(bars);
const baseCol = Object.fromEntries(TYPES.map((t) => [t.id, new THREE.Color(t.color)]));
let hilite = new Set(), shownYear = -1;
function paint(year) {
  const c = new THREE.Color();
  DOTS.forEach(([bi, y], i) => { const b = BARS[bi];
    if (hilite.has(b.m)) c.setRGB(2.2, 2.2, 2.2);
    else c.copy(baseCol[b.type]).multiplyScalar(hilite.size ? 0.07 : y === year ? 1.15 : year >= b.from && year <= b.to ? 0.42 : 0.16);
    bars.setColorAt(i, c); });
  bars.instanceColor.needsUpdate = true;
}

/* ---------- the car ---------- */
const car = new THREE.Group(); scene.add(car);
{ const s = new THREE.Shape(); // side profile of a low, long 2090 coupé, 4.6 m
  s.moveTo(-2.3, 0.28); s.lineTo(2.25, 0.3); s.quadraticCurveTo(2.45, 0.42, 2.3, 0.62); s.lineTo(1.0, 0.78); s.quadraticCurveTo(0.2, 1.22, -0.8, 1.12);
  s.quadraticCurveTo(-1.9, 1.0, -2.3, 0.78); s.lineTo(-2.3, 0.28);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 4, curveSegments: 18 }); g.translate(0, 0, -0.9); g.rotateY(-Math.PI / 2);
  car.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x3a4a6e, metalness: 0.7, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x0c1430 })));
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.05), glow(0xd9f2ff)); head.position.set(0, 0.58, 2.42); car.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.06), glow(0xff3344)); tail.position.set(0, 0.7, -2.45); car.add(tail);
  const side = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.02, 3.9), glow(0x6ad1ff)); side.position.set(0, 0.3, 0); car.add(side);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x0a1020, metalness: 0.2, roughness: 0.05, transmission: 0, opacity: 0.9, transparent: true }));
  glass.scale.set(0.8, 0.36, 1.35); glass.position.set(0, 0.92, -0.1); car.add(glass);
  for (const [x, z] of [[-1, 1.45], [1, 1.45], [-1, -1.5], [1, -1.5]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 28), new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.6 }));
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.36, z); car.add(w);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.02, 8, 32), glow(0x6ad1ff)); rim.rotation.y = Math.PI / 2; rim.position.set(x * 1.16, 0.36, z); car.add(rim); }
  const beam = new THREE.SpotLight(0xd9f2ff, 60, 40, 0.5, 0.6, 1.4); beam.position.set(0, 0.6, 2.4); beam.target.position.set(0, 0, 14); car.add(beam, beam.target);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(106,209,255,.9)'); r.addColorStop(1, 'rgba(106,209,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  under.rotation.x = -Math.PI / 2; under.position.y = 0.03; car.add(under);
  car.scale.setScalar(1.15); car.position.x = -1.8;
}

/* ---------- time and camera ---------- */
let year = LO, playing = false, follow = new THREE.Vector3(0, 0, zOf(LO));
camera.position.set(0.2, 4.4, zOf(LO) - 8.5); controls.target.set(-0.9, 1.4, zOf(LO) + 12);
function setYear(y, fromSlider) {
  year = Math.min(HI + 0.999, Math.max(LO, y)); if (!fromSlider) $('slider').value = year;
  const whole = Math.floor(year); if (whole !== shownYear) { shownYear = whole; paint(whole); hud(whole); }
}
$('slider').addEventListener('input', (e) => { playing = false; $('play').textContent = '▶'; setYear(+e.target.value, true); });
$('play').addEventListener('click', () => { if (year >= HI + 0.98) setYear(LO); playing = !playing; $('play').textContent = playing ? '❚❚' : '▶'; });
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') setYear(Math.floor(year) + 1); if (e.key === 'ArrowLeft') setYear(Math.floor(year) - 1); if (e.key === ' ') { e.preventDefault(); $('play').click(); } });
document.querySelector('.zoom').addEventListener('click', (e) => { const b = e.target.closest('[data-zoom]'); if (!b) return;
  const off = camera.position.clone().sub(controls.target); off.setLength(THREE.MathUtils.clamp(off.length() * (b.dataset.zoom === 'in' ? 0.7 : 1.45), controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(off); });

/* ---------- dashboard ---------- */
$('types').innerHTML = TYPES.map((t) => `<li>${esc(t.name)}<b id="n-${t.id}">0</b><div class="bar"><i id="b-${t.id}" style="background:${t.color}"></i></div></li>`).join('');
const fmt = (m) => `${m.brand} ${m.name}`;
function hud(y) {
  const s = yearStats(LIST, y); $('year').textContent = y; $('total').textContent = s.total;
  const max = Math.max(...Object.values(s.byType));
  TYPES.forEach((t) => { $('n-' + t.id).textContent = s.byType[t.id]; $('b-' + t.id).style.width = (100 * s.byType[t.id] / Math.max(1, max)) + '%'; });
  $('axl').textContent = narrate(LIST, y, LO);
  const pick = s.launched.slice().sort((a, b) => a.brand.localeCompare(b.brand)); $('new').textContent = pick.length ? pick.slice(0, 14).map(fmt).join(', ') + (pick.length > 14 ? ` and ${pick.length - 14} more.` : '.') : 'No new models this year.';
  if (speak && !playing) talk($('axl').textContent);
}
let speak = false;
const talk = (t) => { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = 1.03; speechSynthesis.speak(u); };
$('say').addEventListener('click', () => { speak = !speak; $('say').setAttribute('aria-pressed', String(speak)); $('say').textContent = speak ? '🔊 Reading aloud' : '🔈 Read it to me'; if (speak) talk($('axl').textContent); else speechSynthesis?.cancel(); });

/* ---------- labels: lane names on top of each wall, and nearby years on the road ---------- */
const labels = $('labels');
const laneTags = TYPES.map((t) => { const el = Object.assign(document.createElement('div'), { className: 'lbl' }); el.style.color = t.color; labels.append(el); return { t, el }; });
const yearTags = [...Array(HI - LO + 1)].map((_, i) => { const el = Object.assign(document.createElement('div'), { className: 'lbl yr', textContent: LO + i }); labels.append(el); return el; });
const v = new THREE.Vector3();
function place(el, p) { v.copy(p).project(camera); const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; el.style.display = on ? '' : 'none';
  if (on) { el.style.left = ((v.x + 1) / 2) * innerWidth + 'px'; el.style.top = ((1 - v.y) / 2) * innerHeight + 'px'; } return on; }

/* ---------- search and tapping ---------- */
function show(mi, jump = true) {
  const m = LIST[mi]; hilite = new Set([mi]); paint(shownYear);
  const runs = m.runs.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', ');
  $('card').hidden = false;
  $('card').innerHTML = `<button class="x" id="x" aria-label="Clear">✕</button><h3>${esc(fmt(m))}</h3><p>On sale in the US: ${runs}</p><p>${esc(m.styles.join(', '))} · counted as <span style="color:${TYPE[m.type].color}">${esc(TYPE[m.type].name)}</span></p>`;
  $('x').onclick = clear;
  if (jump) { playing = false; $('play').textContent = '▶'; setYear(m.runs[0][0] + 0.5); const x = laneX(m.type) * 0.55; controls.target.x = x; camera.position.x = x - 3 * TYPE[m.type].side; }
}
function clear() { hilite = new Set(); $('card').hidden = true; paint(shownYear); $('results').innerHTML = ''; $('q').value = ''; }
$('q').addEventListener('input', () => { const r = search(LIST, $('q').value);
  $('results').innerHTML = r.map((i) => `<li><button type="button" data-m="${i}"><span>${esc(fmt(LIST[i]))}</span><small>${LIST[i].runs[0][0]}–${LIST[i].runs[LIST[i].runs.length - 1][1]}</small></button></li>`).join(''); });
$('results').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { show(+b.dataset.m); $('results').innerHTML = ''; } });
$('find').addEventListener('submit', (e) => { e.preventDefault(); const r = search(LIST, $('q').value); if (r.length) { show(r[0]); $('results').innerHTML = ''; } });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
canvas.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(bars)[0]; if (hit) show(BARS[DOTS[hit.instanceId][0]].m, false); });

/* ---------- sizing ---------- */
function resize() { const w = innerWidth, h = innerHeight, phone = w < 821; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h;
  const side = phone ? 0 : 392, top = phone ? 190 : 120, bottom = phone ? h * 0.34 : 80;
  camera.setViewOffset(w, h, side / 2, (bottom - top) / 2, w, h); camera.fov = phone ? 64 : 55; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ---------- loop ---------- */
const clock = new THREE.Clock(); let lastT = 0;
function frame() {
  const t = clock.getElapsedTime(), dt = Math.min(0.1, t - lastT); lastT = t;
  if (playing) { setYear(year + dt * (reduce ? 1.2 : 0.62)); if (year >= HI + 0.98) { playing = false; $('play').textContent = '▶'; } }
  // the car drives to the current year; the camera keeps its place relative to the car
  const z = zOf(year) + YEAR * 0.5, dz = z - follow.z; follow.z += dz * (reduce ? 1 : Math.min(1, dt * 6));
  const step = follow.z - car.position.z; car.position.z = follow.z; camera.position.z += step; controls.target.z += step;
  car.position.y = 0.02 + Math.sin(t * 9) * 0.004 * (playing ? 1 : 0);
  controls.update();
  const y = Math.floor(year), s = yearStats.cache?.[y] ?? ((yearStats.cache ??= {})[y] = yearStats(LIST, y));
  laneTags.forEach(({ t: tp, el }) => { el.textContent = `${tp.name.toUpperCase()} · ${s.byType[tp.id]}`;
    place(el, new THREE.Vector3(laneX(tp.id), 0.3 + s.byType[tp.id] * H + 0.4, zOf(y) + YEAR * 0.5)); });
  yearTags.forEach((el, i) => { const yy = LO + i; if (Math.abs(yy - year) > 7) { el.style.display = 'none'; return; } place(el, new THREE.Vector3(-ROAD + 0.9, 0.02, zOf(yy) + 0.6)); });
  composer.render(); requestAnimationFrame(frame);
}
resize(); setYear(LO); frame();
window.__road = { setYear, show, search: (q) => search(LIST, q) };
