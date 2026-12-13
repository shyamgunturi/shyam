// ECHO: the onboard guide for SHYAM·OS 2090.
// It answers only from data.js (no API key, no network, nothing invented) and returns actions the interface can run.
import { PROFILE, PROJECTS, SKILLS, TIMELINE } from "../src/data.js";

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9#+. ]+/g, " ").replace(/\s+/g, " ").trim();
// Whole-word match; a trailing * allows a prefix ("measur*" matches "measured").
const has = (q, ...words) => words.some((w) => {
  const pre = w.endsWith("*"), core = (pre ? w.slice(0, -1) : w).replace(/[.+]/g, "\\$&");
  return new RegExp(`(^| )${core}${pre ? "" : "( |$)"}`).test(q);
});

export const SUGGESTIONS = [
  "What has he built with AI?",
  "Is he available?",
  "Show me the numbers",
  "What's his strongest skill?",
  "How do I contact him?",
];

const STOP = new Set("what which who whose how why when where is are was were his him he she her the and for with about tell show me does did can could has have had any that this from into your you its it his shyam shyams project projects app one".split(" "));
const SHORT = new Set(["3d", "ai", "ml", "ui", "ux"]);

/** Projects that mention a term anywhere in their case study, best match first. */
export function findProjects(term) {
  const t = norm(term);
  if (!t) return [];
  return PROJECTS.map((p) => {
    const name = norm(p.name), id = p.id;
    let score = 0;
    if (t === id || t === name || name.startsWith(t) || t.includes(name)) score += 10;
    const hay = norm([p.tagline, p.problem, ...p.stack, ...p.points, ...(p.results ?? [])].join(" "));
    for (let w of t.split(" ").filter((w) => !STOP.has(w) && (w.length > 2 || SHORT.has(w)))) {
      if (w.length > 3 && w.endsWith("s")) w = w.slice(0, -1); // cars -> car
      if (new RegExp(`(^| )${w.replace(/[.+]/g, "\\$&")}`).test(hay)) score += 1;
    }
    return { p, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.p);
}

/** Answer a visitor's question. Returns { text, actions } where actions are { type, id? } the UI can run. */
export function ask(input) {
  const q = norm(input);
  if (!q) return { text: "I'm ECHO. Ask me anything about Shyam: his projects, skills, results or availability.", actions: [] };

  if (has(q, "hello", "hi", "hey", "who are you", "what are you", "echo") && q.length < 24)
    return { text: `Hello. I'm ECHO, the guide for ${PROFILE.name}'s work. Everything I say comes from his projects, tests and CV. Try "show me the numbers".`, actions: [] };

  if (has(q, "availab*", "when can", "start date", "notice", "hire", "hiring", "looking for", "open to"))
    return {
      text: `${PROFILE.name} is finishing an MSc in Computer Science with Advanced Practice at Teesside University in May 2027 and can start from June 2027. He's looking for graduate, internship and placement roles in AI, data and full-stack engineering. He's based in ${PROFILE.location} and open to on-site, hybrid or remote work anywhere in the UK.`,
      actions: [{ type: "mode", id: "link" }],
    };

  if (has(q, "contact*", "email", "reach", "message", "talk to", "linkedin", "call"))
    return { text: `Email ${PROFILE.email}, or use LinkedIn or GitHub. I've opened the link panel.`, actions: [{ type: "mode", id: "link" }] };

  if (has(q, "cv", "resume", "résumé"))
    return { text: "Downloading his CV (AI Engineering). A Data & AI version is in the link panel.", actions: [{ type: "cv" }] };

  if (has(q, "number*", "metric*", "result*", "proof", "evidence", "impact", "measur*", "stat*"))
    return {
      text: PROJECTS.filter((p) => p.featured).map((p) => `${p.name}: ${p.metric}`).join(" · ") + ". Every figure is checked by tests or taken from the project's own reports.",
      actions: [{ type: "mode", id: "archive" }],
    };

  if (has(q, "education", "degree*", "msc", "bsc", "universit*", "study", "studies", "grade*"))
    return { text: TIMELINE.filter((t) => /MSc|BSc/.test(t.what)).map((t) => `${t.what}, ${t.where} (${t.when}). ${t.note}`).join(" "), actions: [{ type: "mode", id: "chrono" }] };

  if (has(q, "experience*", "journey", "timeline", "history", "background", "career"))
    return { text: TIMELINE.map((t) => `${t.when}: ${t.what}, ${t.where}`).join(". ") + ".", actions: [{ type: "mode", id: "chrono" }] };

  if (has(q, "skill*", "stack", "tech*", "language*", "tools", "strong*", "good at"))
    return {
      text: Object.entries(SKILLS).map(([g, l]) => `${g}: ${l.slice(0, 6).join(", ")}`).join(". ") + ". His strongest evidence is Python and machine learning (Estimata, Titanic Survival Lab) and AI products on real data (Foresee, LifeOS).",
      actions: [],
    };

  if (has(q, "best", "flagship", "proud*", "favourite", "favorite", "impressive", "top"))
    return { text: `Start with Foresee: ${PROJECTS.find((p) => p.id === "foresee").results[0]}`, actions: [{ type: "open", id: "foresee" }] };

  if (has(q, "ai", "machine learning", "ml", "llm*", "gemini", "claude", "agent*"))
    return {
      text: "AI work: " + PROJECTS.filter((p) => p.tags.includes("ai")).map((p) => `${p.name} (${p.tagline})`).join("; ") + ". The strongest is Foresee.",
      actions: [{ type: "open", id: "foresee" }],
    };

  const hits = findProjects(q);
  if (hits.length) {
    const p = hits[0];
    return { text: `${p.name}: ${p.tagline}. ${p.results?.[0] ?? ""}`.trim(), actions: [{ type: "open", id: p.id }] };
  }

  if (has(q, "project*", "built", "build*", "portfolio", "work"))
    return { text: `${PROJECTS.length} live, tested projects. Opening the archive.`, actions: [{ type: "mode", id: "archive" }] };

  return { text: `I only answer from Shyam's real work, and I couldn't match that. Try "AI projects", "availability", "skills" or a project name such as LifeOS.`, actions: [] };
}
