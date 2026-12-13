// Pure helpers: project filtering, command-palette search, contact validation.

export function filterProjects(projects, tag = "all", q = "") {
  const n = q.trim().toLowerCase();
  return projects.filter((p) =>
    (tag === "all" || p.tags.includes(tag)) &&
    (!n || [p.name, p.tagline, p.problem ?? "", ...p.stack, ...p.points, ...(p.results ?? [])].some((s) => s.toLowerCase().includes(n))));
}

/** Fuzzy score: every query character must appear in order. Higher is better; -1 means no match. */
export function fuzzyScore(text, query) {
  const t = text.toLowerCase(), q = query.toLowerCase().trim();
  if (!q) return 0;
  let ti = 0, score = 0, streak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return -1;
    streak = found === ti ? streak + 1 : 0;
    score += 1 + streak * 2 + (found === 0 || t[found - 1] === " " ? 3 : 0);
    ti = found + 1;
  }
  return score - (t.length - q.length) * 0.01;
}

export function searchCommands(commands, query) {
  if (!query.trim()) return commands;
  return commands
    .map((c) => ({ c, s: Math.max(fuzzyScore(c.label, query), fuzzyScore(c.hint ?? "", query) - 2) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}

export function validateContact({ name = "", email = "", message = "" }) {
  const e = {};
  if (name.trim().length < 2) e.name = "Please tell me your name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) e.email = "Enter a valid email so I can reply";
  if (message.trim().length < 20) e.message = `A little more detail please (at least 20 characters, currently ${message.trim().length})`;
  if (message.length > 3000) e.message = "Please keep it under 3,000 characters";
  return e;
}

export function mailtoLink(to, { name, email, message, subject }) {
  const body = `${message}\n\n— ${name} (${email})`;
  return `mailto:${to}?subject=${encodeURIComponent(subject || `Portfolio enquiry from ${name}`)}&body=${encodeURIComponent(body)}`;
}
