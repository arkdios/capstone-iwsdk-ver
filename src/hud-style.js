// hud-style.js
// One small stylesheet for every page box, button and screen on top of the 3D view, so they all
// look the same. Dark boxes, light text, big buttons (44 px at least), blue and green accents.
// Palatino is a system font (Windows and macOS ship it), so no font file is bundled.
const CSS = `
:root {
  --hud-bg: rgba(17, 19, 23, 0.88);
  --hud-fg: #f3f4f6;
  --hud-muted: #b9bfc9;
  --hud-line: rgba(255, 255, 255, 0.16);
  --hud-accent: #7dd3fc;
  --hud-blue: #1d4ed8;
  --hud-blue-hover: #2563eb;
  --hud-green: #15803d;
  --hud-green-hover: #16a34a;
  --hud-ok: #4ade80;
  --hud-bad: #fca5a5;
  --hud-family: "Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, serif;
  --hud-font: 16px/1.4 var(--hud-family);
}
.hud-box {
  position: fixed; z-index: 10; padding: 10px 12px; border-radius: 8px;
  background: var(--hud-bg); color: var(--hud-fg); font: var(--hud-font);
  border: 1px solid var(--hud-line); box-sizing: border-box;
}
.hud-btn {
  min-width: 44px; min-height: 44px; margin: 2px; padding: 0 14px; border: 0; border-radius: 6px;
  background: #dbeafe; color: #0b1b3a; font: 700 16px var(--hud-family);
  cursor: pointer;
}
.hud-btn:hover:not(:disabled) { background: #bfdbfe; }
.hud-btn:focus-visible { outline: 3px solid #60a5fa; outline-offset: 2px; }
.hud-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.hud-btn.primary { background: var(--hud-blue); color: #ffffff; }
.hud-btn.primary:hover:not(:disabled) { background: var(--hud-blue-hover); }
.hud-btn.selected { background: var(--hud-green); color: #ffffff; }
.hud-btn.selected:hover:not(:disabled) { background: var(--hud-green-hover); }
.hud-btn.quiet { background: transparent; color: var(--hud-fg); border: 1px solid var(--hud-line); }
.hud-title { font-weight: 700; font-size: 17px; }
.hud-muted { color: var(--hud-muted); font-size: 14px; }
.hud-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.hud-checks { list-style: none; margin: 6px 0; padding: 0; font-size: 15px; }
.hud-checks li { padding: 1px 0; }
.hud-checks .ok::before { content: "\\2713  "; color: var(--hud-ok); font-weight: 700; }
.hud-checks .bad::before { content: "\\2717  "; color: var(--hud-bad); font-weight: 700; }
.hud-chip { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 13px; border: 1px solid var(--hud-line); }
.hud-chip.on { color: #0b1a10; background: var(--hud-ok); border-color: transparent; }
.hud-screen {
  position: fixed; inset: 0; z-index: 50; overflow: auto; padding: 24px 16px; box-sizing: border-box;
  background: rgba(12, 14, 18, 0.94); color: var(--hud-fg); font: var(--hud-font);
  display: flex; justify-content: center; align-items: flex-start;
}
.hud-card { width: 100%; max-width: 820px; margin: auto 0; }
.hud-card h1 { font-size: clamp(28px, 4vw, 40px); line-height: 1.15; margin: 4px 0 12px; }
.hud-card h2 { font-size: 20px; margin: 20px 0 8px; }
.hud-card ol { padding-left: 22px; margin: 6px 0; }
.hud-card li { margin: 4px 0; }
.hud-eyebrow { color: var(--hud-accent); font-weight: 700; letter-spacing: 0.08em; font-size: 13px; text-transform: uppercase; }
.hud-table-wrap { overflow-x: auto; max-width: 100%; }
.hud-table { border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: 15px; min-width: 520px; }
.hud-table th, .hud-table td { text-align: left; padding: 5px 10px; border-bottom: 1px solid var(--hud-line); white-space: nowrap; }
.hud-table th { color: var(--hud-muted); font-weight: 600; }
.hud-scale { margin: 8px 0 4px; padding-top: 8px; border-top: 1px solid var(--hud-line); }
.hud-scale-force { font-size: 32px; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
.hud-answer { max-height: 30vh; overflow-y: auto; margin: 6px 0; white-space: pre-wrap; }
body.in-vr .hud-box:not(.vr-only) { display: none; }
.hud-box.vr-only { display: none; z-index: 1000; } /* above the emulator's own panels (899, 999) */
body.in-vr .hud-box.vr-only { display: block; }
`;

let added = false;

/** Adds the stylesheet once. */
export function addHudStyle() {
  if (added) return;
  added = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
}
