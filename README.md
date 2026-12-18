# Virtual Force Table (IWSDK version)

A web remake of the PHYS 124 Experiment 5 lab, "Vector Addition of Forces". You set pulleys
and hooked masses on a force table, pull with a spring scale, and balance the forces so the centre
ring sits on the post. Then you record the scale force and angle for your Excel sheet.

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
npm run preview      # serve the built site
```

The help backend (John's, in `backend/`) is optional. Without it the page still works and the
rule-based lab guide still answers. To run it, see `backend/README.md`. In short:

```powershell
cd backend
.\start-backend.ps1
```

With `npm run dev` or `npm run preview`, the page reaches it through `/rag` (Vite passes it on
to http://127.0.0.1:8000).

## Controls

Desktop:

| Action | How |
|---|---|
| Start | The start screen explains the steps. **Start the lab** closes it. |
| Choose a case | **Case A B C D**, top left. |
| Move a pulley | Drag it. It follows the table rim and snaps every 5°. Pulleys stay 10° apart. |
| Move the centre ring | Drag it. The strings cannot stretch, so it only goes where they allow. It cannot pass the centre post. |
| Move a mass | Drag it. Drop it near a pulley hook and it snaps on and hangs. Drag a hanging mass to take it off. |
| Use the spring scale | Drag it. The first time, its hook clips onto the third string. Let go and the string drags it back in. |
| Lift a part | Hold **Shift** while dragging. |
| Read the scale | The **Spring scale** box, top right, shows the pull (N) and the string angle. |
| Save a measurement | **Record** turns on when every line of the step box has a tick. |
| See or export the data | **Data**: Copy for Excel, Download CSV, Download full log. |
| End | **Finish**. It also opens by itself when all four cases are recorded. |
| Get help | **What should I do next?** or **Why is this happening?**, bottom right. |
| Put every part back | **Reset parts**, top right. |
| Enter VR | **Enter VR**, top right. On a desktop this opens the emulator (IWER). |
| Turn or zoom the view | Arrow keys, mouse wheel, or the buttons at the top right. |
| Read the guide | **Prev** and **Next** on the front wall panel. |

Headset (tested in the emulator only, not on a Quest yet):

| Action | How |
|---|---|
| Pick up a part | Put your hand on it and squeeze the grip button, or pinch with hand tracking. From farther away, point at it and hold the trigger. |
| Move it | It follows your hand under the same rules as the mouse: pulleys stay on the rim and 10° apart, strings do not stretch, parts do not go through the table. |
| Drop it | Let go. A mass let go near a pulley hook hangs on that string. |
| Case, Record, Reset parts, help, Exit VR | The lab panel left of the bench. Point and pull the trigger. |
| Read the scale | Lean in and read its tab. There is no reading box in VR. |
| Walk, turn | Left thumbstick walks. Right thumbstick turns. The walls stop you. |

Blue-gloved hands replace the controller models. The side and back wall panels explain the
controls and only show in VR.

## The lab

- **Angles** follow the slides: 0° toward you, 90° to your left, 180° away, 270° to your right
  (clockwise seen from above).
- **Table 1** (`src/logic/lab5-cases.js`): A is 200 g at 30° and 200 g at 120°. B is 200 g at
  30° and 150 g at 80°. C is 200 g at 5° and 150 g at 95°. D is 100 g at 40°, 200 g at 100° and
  300 g at 235°. A case shows two or three pulleys.
- **Masses** are 50 g, 100 g and 200 g hooked masses (two 200 g, two 100 g, one 50 g on the
  bench). A case mixes them (150 g is 100 g and 50 g). Masses on one string hang one under the other.
- **Strings** have a fixed length (`logic/lab-geometry.js`, `logic/ring-physics.js`). A pulley
  string runs ring, over the wheel, down to the masses. A tight string is straight and turns red
  with the pull. A loose string sags. The scale string bends over the bench edge when the scale is
  below the bench top.
- **The ring** has no weight. Each frame it moves toward the spot where the pulls cancel. This is
  a model made for the sim, not from the lab slides.
- **Spring scale**: 0 to 6 N, string 1.3 m. Past that length the spring inside stretches (up to
  0.36 m), at 16.7 N per metre.
- **Steps** (`logic/lab5-steps.js`, from Unity's Lab5Procedure): set pulleys and masses, pull the
  spring scale, centre the ring, record. The step comes from the lab state. There is no Next button.
- **Judge** (`logic/lab-judge.js`, ported from Unity's Lab5Judge): every pulley at its case angle
  (±2°) with its case mass (±5 g), the scale pulling (≥ 0.1 N), the ring within 10 mm of the post
  and still for 1 s. Unity used 3 mm; the parts here are 3 times real size.
- **Balanced reading kept**: once the ring is balanced, that reading is kept (like Unity's
  MeasurementRecorder), so you can let go of the scale and press Record. Changing a pulley or a
  mass, Reset parts or a new case drops it.
- **Record** saves the scale force and angle with their errors (`measureEquilibrium`). Records stay
  in the browser (localStorage) after a reload, until **Start again** or **Start fresh**.
- **Data export** (`logic/measurement-table.js`): the first five columns follow Table 1 on slide 16
  (Case, Mass, Force, Error, Angle). Mass rows are set values (force = mass × 9.8 N/kg). The scale
  row is the measurement. The student works out the x and y parts in Excel.
- Parts are about 3 times real size, so they are easy to grab.

## Help

Each question gets two answers:

1. **Lab guide (rule-based)** (`logic/hint-text.js`): reads the judge's checks. Not AI.
2. **AI assistant (RAG)**: John's backend. The page sends the full lab state, the step, the
   failed checks and the hint level (`assistant/lab-request.js`, same fields as the Unity build).

Asking again about the same problem goes one level up: 1 points to the table, 2 names the
problem, 3 gives the value. Any change in the lab starts at 1 again (Unity's HintLadder). Below
level 2 the request holds no diagnosis, below level 3 no target values.

The chip next to the buttons says **AI assistant on** or **off** (hover for the reason). It reads
`GET /health` every 30 s.

## Project layout

```
src/
  index.js                    starts the world
  lab-setup.js                builds the room, bench and parts, registers the systems in order
  lab-state.js                shared state (case, parts, monitor, records, events)
  pulley-system.js, mass-system.js, scale-system.js, ring-system.js   the parts, moved by mouse or VR hand
  vr-grab.js                  VR grabbing: invisible boxes around a part that IWSDK's grab system moves
  vr-lab-panel.js             the lab panel inside VR (case, step, checks, Record, Reset, help, Exit VR)
  panel-press.js, panel-buttons.js   3D panel buttons: press on trigger release, blue and green colours
  string-system.js            draws strings, hanging masses and the scale rod
  lab-monitor-system.js       runs the judge 5 times a second (after the parts move)
  lab-reading.js              turns the scene into the judge's reading and the backend's lab state
  lab-hud.js                  case, step, Record, Data, Finish, Reset parts, Enter VR, scale reading
  help-panel.js               the two help questions, rule-based guide and AI assistant
  start-screen.js, finish-screen.js, data-sheet.js, measurement-recorder.js
  hud-style.js, page-overlay.js   the look of the page HUD
  room-bounds-system.js       VR only: keeps your head inside the walls
  guide-wall-system.js        wall guide text, Prev / Next, VR-only wall notes
  lab-assets/                 every 3D part, built in code (no model files)
  logic/                      pure maths and rules, no engine imports, tested in Node
  assistant/                  backend address, request builder, client, health check
backend/                      John's FastAPI RAG backend, adapted (see backend/README.md)
public/ui/                    the 3D panels (UIKitML)
public/scenes/                scene file: lights, the VR lab panel, the guide and wall notes
server/mock-backend-server.mjs  fake backend (port 8001), for tests without Python
tests/                        node --test files (backend/tests: pytest)
.github/workflows/            deploy-pages.yml (GitHub Pages)
```

For checks in the browser console, `window.__lab` is the shared state (`.pulleys`, `.masses`,
`.scaleState`, `.ringOffsetM`, `.monitor`, `.records`).

## Known limits

- Collision is simple: loose parts cannot pass through the bench, the table top or the walls.
  They do not collide with each other or with the pulleys.
- The scale is already calibrated (0 N with no pull). The lab's calibration step is skipped, so
  the web steps start at "set pulleys and masses".
- Headset use, hand grabbing and locomotion have not been run on a Quest. VR grabbing was checked
  in the IWER emulator only (controllers, not hand tracking).
- The page font is Palatino Linotype, which Windows and macOS ship. Other systems get the nearest
  serif. The 3D panels use Montserrat, which IWSDK bundles.
- The emulator room and the controller and glove models load from a public CDN (jsDelivr), so
  VR needs internet.

## Deploy (GitHub Pages)

**Settings > Pages > Build and deployment > Source: GitHub Actions**. Every push to `main` runs
`.github/workflows/deploy-pages.yml` (tests, `npm run build`, publish `dist/`). The build uses
relative paths, so it works under `/capstone-iwsdk-ver/`.

The built site includes the IWER emulator (`iwsdk.config.json`, `dev.emulator.injectOnBuild`),
so **Enter VR** works in desktop Chrome with no headset. A Quest browser skips the emulator.

On Pages, the help box calls http://127.0.0.1:8000 (a backend on the same laptop). Chrome may
ask to allow access to the local network. `npm run preview` avoids that prompt.

## Lab manual for the help backend

The manual does not go in this repo. It goes in `backend/data/`, the search index in
`backend/chroma_db/`, the key in `backend/.env`. All three are in `backend/.gitignore`.
See `backend/README.md`.

## Not shown or claimed

The rule-based guide is not AI. The AI assistant answers only when John's backend runs with a
key. The 8.9% to 95.6% result in the capstone report comes from the Unity experiment with fixed
inputs, not from this build or the live backend. No students have used this version.
