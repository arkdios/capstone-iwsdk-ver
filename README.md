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
| Move a pulley | Drag it. It follows the table rim and snaps every 5°. |
| Move the centre ring | Drag it. It stays on the table. |
| Move a mass or the spring scale | Drag it. It slides along the bench. |
| Lift a mass or the scale | Hold **Shift** while dragging. |
| Drop | Let go. The part falls and rests on the bench, the table top or the floor. |
| Hang a mass | Drop it near the pulley hook. It snaps on. |
| Put loose parts back | **Reset parts** button. |
| Turn or zoom the view | Arrow keys, mouse wheel, or the buttons at the top right. |

Headset (untested): blue-gloved hands replace the controller models. Thumbsticks move you
(locomotion is on). Picking up parts with the hands is not built yet.

## The lab

- **Angles** follow the slides: 0° toward you, 90° to your left, 180° away, 270° to your right
  (clockwise seen from above).
- **Table 1** (`src/logic/lab5-cases.js`): A is 200 g at 30° and 200 g at 120°. B is 200 g at
  30° and 150 g at 80°. C is 200 g at 5° and 150 g at 95°. D is 100 g at 40°, 200 g at 100° and
  300 g at 235°.
- **Masses** are 50 g, 100 g and 200 g hooked masses. A case mixes them (150 g is 100 g and 50 g).
- **Spring scale**: a straight scale, 0 to 6 N, with a sliding tab.
- Parts are about 3 times real size, so they are easy to grab.

## Project layout

```
src/
  index.js                    starts the world
  gate0-tests.js              switches on the test bench (to be replaced by the real lab scene)
  lab-assets/                 every 3D part, built in code (no model files)
  logic/                      pure maths, no engine imports, tested in Node
  assistant/                  request builder and client for the help backend
  free-part.js, part-drag.js  pick up, carry and drop loose parts
  *-test-system.js            test-bench systems (pulley, mass, scale, ring, string)
  glove-hands.js              blue glove hands for the headset
server/mock-backend-server.mjs  fake backend for the help button
tests/                        node --test files
public/scenes/                starter scene: floor, stage, lights, welcome panel
```

Files named `*-test-system.js`, `*-check.js` and `gate0-*` are the test bench. They get replaced
when the real lab scene is built.

## Help backend

`POST /ask` with the fields listed in `src/assistant/backend-contract.js`. John's backend
(FastAPI, ChromaDB, GPT) needs a key in its own `.env` and a `chroma_db/` index. Neither is in
this repo. The reply is `{ answer, retrieval_ms, llm_ms }`. A reply takes about 3 seconds, so
the client waits up to 20 seconds.

## Known limits

- Strings are drawn but have no tension maths yet. The spring scale reading comes from a test
  slider, not from the strings.
- Collision is simple: loose parts cannot pass through the bench or the table top. They do not
  collide with each other or with the pulleys.
- Only one pulley and one mass exist in the test bench. The full Case A set-up is not built.
- Headset use, hand grabbing and locomotion have not been run on a Quest.
- Glove hand models load from a public CDN, so the headset needs internet the first time.

## Not shown or claimed

The help button uses a rule-based guide unless John's backend is connected. The 8.9% to 95.6%
result in the capstone report comes from the Unity experiment with fixed inputs, not from this
build. No students have used this version.
