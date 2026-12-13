import { test } from "node:test";
import assert from "node:assert/strict";
import { ask, findProjects, SUGGESTIONS } from "../2090/echo.js";
import { PROJECTS } from "../src/data.js";

test("ECHO answers the questions recruiters ask, from real data", () => {
  assert.match(ask("Is he available?").text, /June 2027/);
  assert.deepEqual(ask("How do I contact him?").actions, [{ type: "mode", id: "link" }]);
  assert.equal(ask("CV please").actions[0].type, "cv");
  assert.match(ask("show me the numbers").text, /R² 0\.85/);
  assert.equal(ask("What has he built with AI?").actions[0].id, "foresee");
  assert.equal(ask("education").actions[0].id, "chrono");
});

test("ECHO finds projects by name or by what they do", () => {
  assert.equal(ask("tell me about lifeos").actions[0].id, "lifeos");
  assert.equal(ask("3d cars").actions[0].id, "wow");
  assert.equal(ask("vaccination data").actions[0].id, "dose");
  assert.equal(findProjects("safe parser")[0].id, "calc");
  assert.equal(ask("weather air quality").actions[0].id, "weather"); // "air" must not trigger the AI answer
});

test("ECHO never invents: unknown questions get an honest answer", () => {
  const r = ask("what is the capital of France");
  assert.equal(r.actions.length, 0);
  assert.match(r.text, /only answer from Shyam's real work/);
});

test("every suggestion chip gets a real answer and every action points at something that exists", () => {
  const ids = new Set(PROJECTS.map((p) => p.id)), modes = new Set(["orbit", "archive", "chrono", "link"]);
  for (const s of SUGGESTIONS) {
    const r = ask(s);
    assert.doesNotMatch(r.text, /couldn't match/, s);
    for (const a of r.actions) assert.ok(a.type === "cv" || (a.type === "open" ? ids.has(a.id) : modes.has(a.id)), JSON.stringify(a));
  }
});
