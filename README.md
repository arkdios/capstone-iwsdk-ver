# Virtual Force Table (IWSDK version)

A web remake of the PHYS 124 Experiment 5 lab, "Vector Addition of Forces". You set pulleys
and hooked masses on a force table, tie on a spring scale, and balance the forces so the centre
ring sits on the post. A "What should I do next?" button gives help.

Made for the CMPT 496 capstone at MacEwan University by Tuan Huynh and John Lee. Supervisor:
Dr. Sam Qorbani. The lab itself is from the PHYS 124/144 course materials. Equipment, angles
and masses follow the lab slides, not invented values.

Built with the Meta Immersive Web SDK (IWSDK) 1.2.0, in plain JavaScript. It runs in desktop
Chrome and, in principle, on a Meta Quest. The headset path is **not tested yet**.

## Run it

You need Node 22.12 or newer (see `.nvmrc`).

```sh
npm install
npm run dev          # dev server, port 8081
node --test          # unit tests, no browser needed
npm run build        # production build into dist/
npm run preview      # serve the built site, works offline
```

Help button backend (optional). The page works without it and shows a fallback text.

```sh
node server/mock-backend-server.mjs   # fake backend, port 8001, path /ask
```

The mock checks the same required fields as John's FastAPI backend and answers 422 if one is
missing, so a wrong request shows up here first.

## Controls

Desktop:

| Action | How |
|---|---|
| Move a pulley | Drag it. It follows the table rim and snaps every 5°. Pulleys stay 10° apart. |
| Move the centre ring | Drag it. The strings cannot stretch, so it only goes where they allow. |
| Move a mass | Drag it. Drop it near a pulley hook and it snaps on and hangs. Drag a hanging mass to take it off. |
| Use the spring scale | Drag it. The first time, its hook clips onto the third string. It lifts to table height. Let go and the string pulls it back in. |
| Lift a part | Hold **Shift** while dragging. |
| Choose a case | **Case A to D** buttons, top left. |
| Put every part back | **Reset parts** button. |
| Turn or zoom the view | Arrow keys, mouse wheel, or the buttons at the top right. |
| Read the guide | **Prev** and **Next** on the front wall panel. |

Headset (untested): blue-gloved hands replace the controller models. Thumbsticks move you.
The wall panels on the side and back walls explain the controls and only show in VR. Moving
the lab parts in VR is **not built yet**. Only the guide buttons work with the controller ray.

## The lab

- **Angles** follow the slides: 0° toward you, 90° to your left, 180° away, 270° to your right
  (clockwise seen from above).
- **Table 1** (`src/logic/lab5-cases.js`): A is 200 g at 30° and 200 g at 120°. B is 200 g at
  30° and 150 g at 80°. C is 200 g at 5° and 150 g at 95°. D is 100 g at 40°, 200 g at 100° and
  300 g at 235°. A case shows two or three pulleys.
- **Masses** are 50 g, 100 g and 200 g hooked masses (two 200 g, two 100 g, one 50 g on the
  bench). A case mixes them (150 g is 100 g and 50 g). Masses on one string hang one under the other.
- **Strings** have a fixed length (`logic/lab-geometry.js`, `logic/ring-physics.js`). A pulley
  string runs ring, over the wheel, down to the masses. Moving the ring toward a pulley lets the
  masses down. They stop above the bench. A tight string is straight and turns red with the pull.
  A loose string sags.
- **The ring** has no weight. Each frame it moves toward the spot where the pulls cancel: every
  hanging mass pulls with m x g toward its pulley, and the scale pulls with its spring force.
  This is a model made for the sim. It is not from the lab slides.
- **Spring scale**: a straight scale, 0 to 6 N, with a sliding tab. Its string is 1.3 m and cannot
  stretch. Past that length the spring inside stretches (the rod slides out, up to 0.36 m), and the
  force is 16.7 N per metre of stretch.
- **Room**: four walls, floor and ceiling. The front wall carries the lab guide (text from the
  lab slides, `src/logic/guide-pages.js`).
- Parts are about 3 times real size, so they are easy to grab.

## Project layout

```
src/
  index.js                    starts the world
  lab-setup.js                builds the room, bench and parts, and registers the systems in order
  lab-state.js                shared state (case, pulleys, masses, ring, scale)
  pulley-system.js, mass-system.js, scale-system.js, ring-system.js   the parts and their mouse use
  string-system.js            draws strings, hanging masses and the scale rod (runs last)
  guide-wall-system.js        wall guide text, Prev / Next, VR-only wall notes
  lab-hud.js                  Case A-D and Reset buttons on the page
  lab-assets/                 every 3D part, built in code (no model files)
  logic/                      pure maths, no engine imports, tested in Node
  assistant/                  request builder and client for the help backend
  free-part.js, part-drag.js  pick up, carry and drop loose parts
  glove-hands.js              blue glove hands for the headset
public/ui/                    lab-guide.uikitml, wall-note.uikitml, welcome.uikitml (the panels)
public/scenes/                scene file: lights, welcome panel, the three panel nodes
server/mock-backend-server.mjs  fake backend for the help button
tests/                        node --test files
.github/workflows/            deploy-pages.yml (GitHub Pages)
```

For checks in the browser console, `window.__lab` is the shared state (`.pulleys`, `.masses`,
`.scaleState`, `.ringOffsetM`).

## Help backend

`POST /ask` with the fields listed in `src/assistant/backend-contract.js`. John's backend
(FastAPI, ChromaDB, GPT) needs a key in its own `.env` and a `chroma_db/` index. Neither is in
this repo. The reply is `{ answer, retrieval_ms, llm_ms }`. A reply takes about 3 seconds, so
the client waits up to 20 seconds.

## Known limits

- Collision is simple: loose parts cannot pass through the bench, the table top or the walls.
  They do not collide with each other or with the pulleys.
- The "What should I do next?" button still calls the help backend and shows a fallback text. The
  rule-based guide (judge and hint levels) is not built yet.
- The scale is already calibrated (0 N with no pull). The lab's calibration step is skipped.
- Headset use, hand grabbing and locomotion have not been run on a Quest. Parts cannot be moved in VR.
- Glove hand models load from a public CDN, so the headset needs internet the first time.

## Deploy (GitHub Pages)

The site must be built before it can run. In the repo: **Settings > Pages > Build and deployment >
Source: GitHub Actions**. Then every push to `main` runs `.github/workflows/deploy-pages.yml`
(tests, `npm run build`, publish `dist/`). The build uses relative paths, so it works under
`/capstone-iwsdk-ver/`. The page is HTTPS, so it cannot call a backend on `http://localhost`.

## Lab manual for the help backend

The manual does not go in this repo. Put the PDF in John's backend folder, in `data/` (only one
PDF there), then run `python read_pdf.py` once. It reads pages 51 to 54 and builds `chroma_db/`.
The key goes in that folder's `.env` as `OPENAI_API_KEY`. `data/`, `chroma_db/` and `.env` are
in his `.gitignore`.

## Not shown or claimed

The help button does not give real hints yet (see Known limits). The 8.9% to 95.6%
result in the capstone report comes from the Unity experiment with fixed inputs, not from this
build. No students have used this version.
