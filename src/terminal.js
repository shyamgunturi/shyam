// A small interactive terminal. Pure command handling is exported for tests; answers come from data.js only.
import { PROFILE, PROJECTS, SKILLS, TIMELINE } from "./data.js";

export const HELP = [
  ["whoami", "who I am"], ["projects", "list projects"], ["open <name>", "open a project's case study"],
  ["skills", "what I work with"], ["journey", "education and experience"], ["cv", "download my CV"],
  ["contact", "how to reach me"], ["hire", "the short version"], ["clear", "clear the screen"],
];

export function run(input) {
  const raw = input.trim(), [cmd, ...rest] = raw.split(/\s+/), arg = rest.join(" ").toLowerCase();
  switch ((cmd || "").toLowerCase()) {
    case "": return { out: [] };
    case "help": return { out: HELP.map(([c, d]) => `  ${c.padEnd(14)}${d}`) };
    case "whoami": return { out: [`${PROFILE.name}: ${PROFILE.roles.slice(0, 2).join(" · ")}`, PROFILE.summary] };
    case "ls": case "projects":
      return { out: PROJECTS.map((p) => `  ${p.id.padEnd(12)}${p.tagline}`).concat(["", "Try: open estimata"]) };
    case "open": case "cat": {
      const p = PROJECTS.find((x) => x.id === arg || x.name.toLowerCase() === arg || x.name.toLowerCase().startsWith(arg));
      return p ? { out: [`Opening ${p.name}…`], action: { type: "open", id: p.id } } : { out: [`No project called "${arg}". Type "projects" to list them.`] };
    }
    case "skills": return { out: Object.entries(SKILLS).map(([g, l]) => `  ${g}: ${l.join(", ")}`) };
    case "journey": case "experience": return { out: TIMELINE.map((t) => `  ${t.when.padEnd(20)}${t.what}, ${t.where}`) };
    case "cv": case "resume": return { out: ["Downloading CV (AI Engineering)…"], action: { type: "cv" } };
    case "contact": return { out: [`  email     ${PROFILE.email}`, `  linkedin  ${PROFILE.linkedin}`, `  github    ${PROFILE.github}`] };
    case "hire": case "sudo":
      return { out: ["✔ Permission granted.", "Graduate / internship / placement roles in AI, data and full-stack.", "Opening the 30-second view…"], action: { type: "hire" } };
    case "clear": return { out: [], action: { type: "clear" } };
    case "exit": return { out: ["There's no exit. Only more projects. Try 'projects'."] };
    default: return { out: [`command not found: ${cmd}. Type "help".`] };
  }
}
