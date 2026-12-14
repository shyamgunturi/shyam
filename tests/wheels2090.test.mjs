// Tests for the World of Wheels 2090 Chronoroad data (run with: node --test tests/*.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { TYPES, typeOf, models, stack, yearStats, range, search, narrate } from "../world-of-wheels/2090/road.js";

const ctx = { window: {} }; vm.runInNewContext(readFileSync(new URL("../world-of-wheels/app/data.js", import.meta.url), "utf8"), ctx);
const LIST = models(ctx.window.WOW_DATA.vehicles.cars);

test("every model gets one body type, in priority order", () => {
  assert.equal(typeOf(["Sedan", "SUV"]), "suv");
  assert.equal(typeOf(["Coupe", "Hatchback", "Sedan"]), "sedan");
  assert.equal(typeOf(["Convertible"]), "sport");
  assert.equal(typeOf([]), null);
  assert.ok(LIST.length > 1400);
  assert.ok(LIST.every((m) => TYPES.some((t) => t.id === m.type)));
});

test("stacked bars never overlap, and a lane's height in a year is its number of models", () => {
  const bars = stack(LIST);
  assert.equal(bars.length, LIST.reduce((s, m) => s + m.runs.length, 0));
  const seen = new Set();
  for (const b of bars) for (let y = b.from; y <= b.to; y++) { const k = `${b.type}|${b.slot}|${y}`; assert.ok(!seen.has(k), k); seen.add(k); }
  for (const year of [1995, 2010, 2024]) {
    const s = yearStats(LIST, year);
    for (const t of TYPES) {
      const used = bars.filter((b) => b.type === t.id && year >= b.from && year <= b.to).length;
      assert.equal(used, s.byType[t.id], `${t.id} ${year}`);
    }
  }
});

test("the data tells the SUV story", () => {
  const [lo, hi] = range(LIST);
  assert.equal(lo, 1992); assert.ok(hi >= 2024);
  const a = yearStats(LIST, 1992), b = yearStats(LIST, 2024);
  assert.ok(a.share("suv") < 0.15 && b.share("suv") > 0.35);
  assert.match(narrate(LIST, 2024, 1992), /^2024: \d+ car models on sale in the US\. SUVs are \d+% of them, up from \d+% in 1992\./);
});

test("launches are counted once per return to sale", () => {
  const i = LIST.findIndex((m) => m.brand === "Acura" && m.name === "Integra");
  assert.ok(yearStats(LIST, 2023).launched.includes(LIST[i]));
  assert.ok(!yearStats(LIST, 2024).launched.includes(LIST[i]));
  assert.ok(yearStats(LIST, 2002).ended.includes(LIST[i]));
});

test("search finds models and brands", () => {
  const r = search(LIST, "mustang").map((i) => LIST[i].name);
  assert.equal(r[0], "Mustang");
  assert.ok(search(LIST, "tesla").length > 0);
  assert.deepEqual(search(LIST, "x"), []);
});
