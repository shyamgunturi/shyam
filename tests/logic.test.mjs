import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { PROJECTS, PROFILE, TIMELINE } from "../src/data.js";
import { filterProjects, fuzzyScore, mailtoLink, searchCommands, validateContact } from "../src/logic.js";

test("project filters and search", () => {
  assert.ok(filterProjects(PROJECTS, "ai").every((p) => p.tags.includes("ai")));
  assert.deepEqual(filterProjects(PROJECTS, "all", "gemini").map((p) => p.id), ["foresee", "lifeos", "wow"]);
  assert.deepEqual(filterProjects(PROJECTS, "all", "shunting").map((p) => p.id), ["calc"]);
  assert.equal(filterProjects(PROJECTS, "all").length, PROJECTS.length);
});

test("fuzzy command search", () => {
  assert.ok(fuzzyScore("Estimata", "est") > fuzzyScore("Teammap", "est"));
  assert.equal(fuzzyScore("Weather", "xyz"), -1);
  const cmds = [{ label: "Open Estimata" }, { label: "Email Shyam" }, { label: "Download CV (AI)" }];
  assert.equal(searchCommands(cmds, "cv")[0].label, "Download CV (AI)");
  assert.equal(searchCommands(cmds, "mail")[0].label, "Email Shyam");
  assert.equal(searchCommands(cmds, "").length, 3);
});

test("contact validation and mailto fallback", () => {
  assert.deepEqual(validateContact({ name: "Asha", email: "asha@company.co.uk", message: "We'd love to talk about a graduate role." }), {});
  const e = validateContact({ name: "", email: "nope", message: "hi" });
  assert.deepEqual(Object.keys(e).sort(), ["email", "message", "name"]);
  const link = mailtoLink("a@b.com", { name: "Asha", email: "asha@x.com", message: "Hello there" });
  assert.ok(link.startsWith("mailto:a@b.com?subject=Portfolio%20enquiry%20from%20Asha&body="));
});

test("data integrity: every project links somewhere real and every screenshot exists", () => {
  const ids = new Set();
  for (const p of PROJECTS) {
    assert.ok(!ids.has(p.id), `duplicate ${p.id}`); ids.add(p.id);
    assert.match(p.repo, /^https:\/\/github\.com\/shyamgunturi\//);
    assert.match(p.live, /^https:\/\//);
    if (p.shot) assert.ok(existsSync(new URL(`../assets/shots/${p.shot}.jpg`, import.meta.url)), p.shot);
  }
  assert.ok(existsSync(new URL("../assets/photo.jpg", import.meta.url)));
  assert.match(PROFILE.email, /@/);
  assert.ok(TIMELINE.length >= 4);
});

test("every case study answers what a recruiter checks", () => {
  for (const p of PROJECTS) {
    assert.ok(p.problem && p.problem.length > 20, `${p.id}: problem`);
    assert.ok(p.role, `${p.id}: role`);
    assert.ok(p.points.length >= 2, `${p.id}: what I built`);
    assert.ok(p.results?.length >= 1, `${p.id}: results`);
    assert.ok(p.metric && p.metric.length <= 32, `${p.id}: headline metric`);
  }
});

test("GitHub Pages links use the repo's exact name (Pages paths are case-sensitive)", () => {
  for (const p of PROJECTS) {
    const m = p.live.match(/^https:\/\/shyamgunturi\.github\.io\/([^/]+)\//);
    if (!m || m[1] === "shyam") continue;
    assert.equal(m[1], p.repo.split("/").pop(), `${p.id}: live link must match repo name exactly`);
  }
});

import { motionCentroid, toGrey } from "../src/mocap.js";
test("motion capture: centroid of changed pixels", () => {
  const w = 8, h = 6, prev = new Uint8ClampedArray(w * h), curr = new Uint8ClampedArray(w * h);
  assert.equal(motionCentroid(prev, curr, w, h).x, null); // no motion
  for (const [x, y] of [[6, 1], [7, 1], [6, 2], [7, 2], [6, 0], [7, 0]]) curr[y * w + x] = 200; // movement top-right
  const m = motionCentroid(prev, curr, w, h);
  assert.ok(m.x > 0.8 && m.y < 0.3, JSON.stringify(m));
  assert.ok(Math.abs(m.energy - 6 / 48) < 1e-9);
  assert.deepEqual([...toGrey(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]), new Uint8ClampedArray(2))], [255, 0]);
});

import { run } from "../src/terminal.js";
import { pinchRatio, extendedFingers } from "../src/hands.js";
test("terminal commands", () => {
  assert.ok(run("help").out.length >= 8);
  assert.deepEqual(run("open estimata").action, { type: "open", id: "estimata" });
  assert.deepEqual(run("open dose").action, { type: "open", id: "dose" });
  assert.match(run("open nothing").out[0], /No project/);
  assert.equal(run("hire").action.type, "hire");
  assert.match(run("rm -rf /").out[0], /command not found/);
  assert.equal(run("clear").action.type, "clear");
});

test("hand gesture maths", () => {
  // Synthetic hand: wrist at origin, middle-finger base 0.2 up; open hand has tips far out.
  const lm = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  lm[9] = { x: 0, y: -0.2 };
  for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) { lm[pip] = { x: 0.02 * tip, y: -0.25 }; lm[tip] = { x: 0.02 * tip, y: -0.4 }; }
  lm[4] = { x: -0.15, y: -0.2 };
  assert.equal(extendedFingers(lm), 4);
  assert.ok(pinchRatio(lm) > 1);
  lm[4] = { ...lm[8], x: lm[8].x + 0.01 };
  assert.ok(pinchRatio(lm) < 0.2);
});

test("2090 versions point at their own project's site", async () => {
  const { PROJECTS } = await import("../src/data.js");
  const with2090 = PROJECTS.filter((p) => p.v2090);
  assert.ok(with2090.length >= 4);
  for (const p of with2090) assert.match(p.v2090, /\/2090(\/[a-z]+)?\/?$/, p.id);
});
