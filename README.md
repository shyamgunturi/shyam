# Shyam Gunturi · Portfolio

[![CI](https://github.com/shyamgunturi/shyam/actions/workflows/ci.yml/badge.svg)](https://github.com/shyamgunturi/shyam/actions/workflows/ci.yml)

**Live:** https://shyamgunturi.github.io/shyam/

My personal site, designed and built from scratch. It replaces the BootstrapMade template I used before. There's no framework and no build step: hand-written HTML, CSS and JavaScript modules, with the logic covered by tests.

![Hero](docs/hero.png)

## SHYAM·OS 2090 (preview)
**Live:** https://shyamgunturi.github.io/shyam/2090/

The same portfolio reimagined as an operating system from 2090: every project orbits a holographic core in a Three.js scene, and **ECHO**, an onboard guide, answers recruiters' questions ("is he available?", "show me the numbers") only from `src/data.js`, so it never invents anything. It has Orbit, Archive, Chrono and Link views, voice input and read-aloud, deep links (`/2090/#foresee`), a reduced-motion mode and an automatic fallback to the Archive when WebGL isn't available. ECHO is covered by `tests/echo.test.mjs`.

## Motion and interaction
- **AI hand tracking**: turn it on and Google's **MediaPipe HandLandmarker** tracks 21 points of your hand in real time. A glowing skeleton is drawn over the hero: point to steer the particle network, **pinch** to send a shockwave, and hold an **open palm** to gather the field. Everything runs in the browser (WebAssembly and GPU), video never leaves the device, and it's off until you turn it on.
- **Motion fallback**: if the model can't load, the page switches to its own motion capture (frames shrunk to 64×48, differenced, and the centroid of change tracked).
- **GPU aurora**: a WebGL fragment shader (fractal noise) that bends toward your pointer or hand.
- **View Transitions API**: project cards morph into their case studies. **CSS scroll-driven animations** (`animation-timeline: view()`) add parallax screenshots and lifting stats where supported.
- **Neural particle field** that reacts to the pointer, a **name intro**, **letter-by-letter headline**, **scrambled role rotator**, and **word-by-word section reveals**.
- **3D tilt cards** with a light glare and a scan-line sweep, **FLIP-animated filtering**, **magnetic buttons**, a smooth **custom cursor**, a **scroll progress bar**, and a **timeline that draws itself** as you scroll.
- **LifeOS "Nova" visual**: an animated voice-assistant orb with ripple halos and a live equaliser.
- Everything respects `prefers-reduced-motion`.

## Useful features
- **Hiring? 30-second view**: availability, education, skills and proof in one panel, with the CV download.
- **Interactive terminal**: `whoami`, `projects`, `open titanic`, `skills`, `journey`, `cv`, `hire`, with command history.
- **Command palette (Ctrl/⌘ + K)**: fuzzy search across projects, sections, CVs and actions.
- **Live from GitHub**: public repo count and latest pushes from the GitHub API.
- **Recruiter-ready case studies** for every project: the problem, what I built, measured results, my role and the tech, with live and code links. A test checks that every project has all of them, and that GitHub Pages links match the repo name exactly.
- **Working contact form**: messages are relayed to my inbox through FormSubmit, with honeypot spam protection and a pre-filled email fallback if the service is unreachable.

![Projects](docs/work.png)

![Terminal](docs/terminal.png)

## Structure and tests
| File | Purpose |
|---|---|
| `src/data.js` | Single source of truth: profile, projects, timeline, skills |
| `src/logic.js` | Pure helpers: filtering, fuzzy search, contact validation, mailto fallback |
| `src/hands.js` | MediaPipe hand tracking, pinch and open-palm gesture maths |
| `src/mocap.js` | Fallback motion capture: greyscale conversion, frame differencing, centroid |
| `src/shader.js` | WebGL aurora shader |
| `src/terminal.js` | Terminal commands (pure, tested) |
| `src/app.js` | Rendering, motion, palette, form |

```bash
npm test                 # filters, fuzzy search, validation, motion centroid, gestures, terminal, data integrity (Node 22+)
python3 -m http.server   # then open http://localhost:8000
```

To update the photo, replace `assets/photo.jpg` (portrait, 2:3).
