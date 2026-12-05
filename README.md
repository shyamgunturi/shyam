# Shyam Gunturi · Portfolio

[![CI](https://github.com/shyamgunturi/shyam/actions/workflows/ci.yml/badge.svg)](https://github.com/shyamgunturi/shyam/actions/workflows/ci.yml)

**Live:** https://shyamgunturi.github.io/shyam/

My personal site, designed and built from scratch. It replaces the BootstrapMade template I used before. There's no framework and no build step: hand-written HTML, CSS and JavaScript modules, with the logic covered by tests.

![Hero](docs/hero.png)

## Motion and interaction
- **Motion capture**: press "Wave to interact" and the hero's particle network follows your hand through the webcam. It runs entirely on the device: frames are shrunk to 64×48, compared with the previous frame, and the centre of the changed pixels becomes the attractor. Nothing is recorded or uploaded, and the feature is off until you turn it on.
- **Neural particle field** that reacts to the pointer, a **name intro**, **letter-by-letter headline**, **scrambled role rotator**, and **word-by-word section reveals**.
- **3D tilt cards** with a light glare and a scan-line sweep, **FLIP-animated filtering**, **magnetic buttons**, a smooth **custom cursor**, a **scroll progress bar**, and a **timeline that draws itself** as you scroll.
- **LifeOS "Nova" visual**: an animated voice-assistant orb with ripple halos and a live equaliser.
- Everything respects `prefers-reduced-motion`.

## Useful features
- **Hiring? 30-second view**: availability, education, skills and proof in one panel, with the CV download.
- **Command palette (Ctrl/⌘ + K)**: fuzzy search across projects, sections, CVs and actions.
- **Live from GitHub**: public repo count and latest pushes from the GitHub API.
- **Case-study pop-ups** for every project, each with verified numbers and live and code links.
- **Working contact form**: messages are relayed to my inbox through FormSubmit, with honeypot spam protection and a pre-filled email fallback if the service is unreachable.

![Projects](docs/work.png)

## Structure and tests
| File | Purpose |
|---|---|
| `src/data.js` | Single source of truth: profile, projects, timeline, skills |
| `src/logic.js` | Pure helpers: filtering, fuzzy search, contact validation, mailto fallback |
| `src/mocap.js` | Motion capture: greyscale conversion, frame differencing, centroid |
| `src/app.js` | Rendering, motion, palette, form |

```bash
npm test                 # filters, fuzzy search, validation, motion centroid, data integrity (Node 22+)
python3 -m http.server   # then open http://localhost:8000
```

To update the photo, replace `assets/photo.jpg` (portrait, about 3:4).
