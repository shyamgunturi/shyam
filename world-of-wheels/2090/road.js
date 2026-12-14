// World of Wheels 2090: the Chronoroad's data, with no drawing.
// Uses the app's own model list (app/data.js: "us-car-models-data", CC BY 4.0), which records which years each
// car model was on sale in the US. Each model gets one body type, and its years become bars beside the road.

/** Body types, in the order they are checked (side -1 is on the driver's right when looking down the road): a model sold as both an SUV and a pickup counts as an SUV. */
export const TYPES = [
  { id: 'suv', name: 'SUVs', match: ['SUV'], side: -1, color: '#ffb547' },
  { id: 'pickup', name: 'Pickups', match: ['Pickup'], side: -1, color: '#ff7a59' },
  { id: 'van', name: 'Vans & people carriers', match: ['Van/Minivan'], side: -1, color: '#c9a0ff' },
  { id: 'sedan', name: 'Saloons', match: ['Sedan'], side: 1, color: '#6ad1ff' },
  { id: 'hatch', name: 'Hatchbacks & estates', match: ['Hatchback', 'Wagon'], side: 1, color: '#7ef0c0' },
  { id: 'sport', name: 'Coupés & convertibles', match: ['Coupe', 'Convertible'], side: 1, color: '#ff6fae' },
];
export const typeOf = (styles) => TYPES.find((t) => t.match.some((m) => styles.includes(m)))?.id ?? null;

/** Every model as { brand, name, type, runs: [[from, to]], styles } (models with no body style are left out). */
export function models(cars) {
  const out = [];
  for (const [brand, list] of Object.entries(cars)) for (const [name, runs, styles] of list) {
    const type = typeOf(styles); if (type) out.push({ brand, name, type, runs, styles });
  }
  return out;
}

/** One bar per run, stacked in its lane so that bars never overlap: the height of a lane in a year is the number of its models on sale then. */
export function stack(list) {
  const bars = [], byType = {};
  list.forEach((m, mi) => m.runs.forEach(([a, b]) => (byType[m.type] ??= []).push({ m: mi, from: a, to: b })));
  for (const [type, segs] of Object.entries(byType)) {
    segs.sort((x, y) => x.from - y.from || y.to - x.to);
    const freeAt = []; // per slot: first year that slot is free again
    for (const s of segs) {
      let slot = freeAt.findIndex((y) => y <= s.from); if (slot < 0) { slot = freeAt.length; freeAt.push(0); }
      freeAt[slot] = s.to + 1; bars.push({ ...s, type, slot });
    }
  }
  return bars;
}

/** Year-by-year facts for the dashboard. */
export function yearStats(list, year) {
  const on = list.filter((m) => m.runs.some(([a, b]) => year >= a && year <= b));
  const launched = list.filter((m) => m.runs.some(([a]) => a === year) && !m.runs.some(([a, b]) => year > a && year - 1 <= b && year - 1 >= a));
  const ended = list.filter((m) => m.runs.some(([, b]) => b === year - 1) && !on.includes(m));
  const byType = Object.fromEntries(TYPES.map((t) => [t.id, on.filter((m) => m.type === t.id).length]));
  return { year, total: on.length, launched, ended, byType, share: (id) => (on.length ? byType[id] / on.length : 0) };
}

export const range = (list) => { let lo = Infinity, hi = -Infinity; list.forEach((m) => m.runs.forEach(([a, b]) => { lo = Math.min(lo, a); hi = Math.max(hi, b); })); return [lo, hi]; };

/** A model or brand typed by the visitor. Exact names first, then names that start with it, then names that contain it. */
export function search(list, q) {
  const s = String(q).trim().toLowerCase(); if (s.length < 2) return [];
  const full = (m) => `${m.brand} ${m.name}`.toLowerCase();
  const score = (m) => (m.name.toLowerCase() === s || full(m) === s ? 0 : m.name.toLowerCase().startsWith(s) || full(m).startsWith(s) ? 1 : full(m).includes(s) ? 2 : 9);
  return list.map((m, i) => [score(m), i]).filter(([x]) => x < 9).sort((a, b) => a[0] - b[0] || list[a[1]].runs[0][0] - list[b[1]].runs[0][0]).map(([, i]) => i).slice(0, 8);
}

const pct = (x) => Math.round(x * 100) + '%';
/** AXL's one-line commentary on a year, built only from the numbers. */
export function narrate(list, year, first) {
  const s = yearStats(list, year), f = yearStats(list, first);
  const top = TYPES.map((t) => [t, s.byType[t.id]]).sort((a, b) => b[1] - a[1])[0][0];
  const bits = [`${year}: ${s.total} car models on sale in the US.`];
  if (year > first) bits.push(`SUVs are ${pct(s.share('suv'))} of them, ${s.share('suv') > f.share('suv') ? 'up' : 'down'} from ${pct(f.share('suv'))} in ${first}.`);
  else bits.push(`SUVs are just ${pct(s.share('suv'))} of them. Watch that wall on the right.`);
  if (top.id !== 'suv') bits.push(`${top.name} are still the biggest group.`); else bits.push('SUVs are now the biggest group.');
  if (s.launched.length) bits.push(`${s.launched.length} new ${s.launched.length === 1 ? 'model' : 'models'} this year.`);
  return bits.join(' ');
}
