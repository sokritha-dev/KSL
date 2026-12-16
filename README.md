# KSL · Khmer Science Lab

Interactive physics labs in Khmer for secondary school students. Phone-first, no backend.

## What's here

| Path | Page |
|---|---|
| `/` | Home page: an interactive countryside village scene (water tank, ox cart, water drop on a lotus leaf, house lights); each activity opens its lab, with a plain list of labs below |
| `/circuit-lab/` | Simple electric circuits, grade 7 |
| `/pressure-lab/` | Liquid pressure, grade 7 |

Each lab is one self-contained HTML file (inline CSS and JS, Noto Sans Khmer from Google Fonts). Progress is saved in the browser's localStorage.

All Khmer text is a draft awaiting review by a physics teacher.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Deploy on Vercel

Import this repo on vercel.com (Add New > Project) and keep the default settings. Vercel runs `npm run build`, which copies the pages into `public/` with no dependencies, and serves that folder. `vercel.json` fixes those settings (no framework, `npm run build`, output `public`) so the dashboard settings do not matter, and turns on trailing slashes so `/circuit-lab` and `/circuit-lab/` land on the same page.

## Planned labs

- Force and motion, grade 8
- Refraction and lenses, grade 9
