# KSL · Khmer Science Lab

Interactive physics labs in Khmer for secondary school students. Phone-first, no backend.

## What's here

| Path | Page |
|---|---|
| `/` | Home page: a 3D countryside village (`village3d.js`, Three.js from jsDelivr) with five story spots (water tank, ox cart, water drop on a lotus leaf, repair garage with a car lift, house lights); each opens its lab. Without WebGL it falls back to the drawn SVG village. Add `?debug` to the URL to see which one loaded in the tab title. |
| `/circuit-lab/` | Simple electric circuits, grade 7. Story: a storm cuts the power line, so the family lights the stilt house with battery cells. The first view is the house in 3D (`circuit-lab/house3d.js`): tap a bulb or switch K. |
| `/pressure-lab/` | Liquid pressure, grade 7. Two village stories: the water tank on tall legs (`#tank`: gauge, three holes and their jets) and the roadside repair garage (`#lift`: hand pump, oil pipe and the hydraulic car lift), both in 3D in `pressure-lab/tank3d.js`. |

Both labs share `kit3d.js` (Three.js stage, village backdrop, labels over the 3D). The lab page's own controls drive the 3D, and its 2D drawing stays one tap away ("2D" under the picture) and is what shows without WebGL.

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
