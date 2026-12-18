// guide-wall-system.js
// The lab guide on the front wall (with Prev and Next) and the controller notes on the other
// walls. The panels are in the scene file (public/scenes/main.iwsdk.scene.json) and drawn from
// public/ui/*.uikitml. This system fills in the text and handles the buttons.
// The controller notes only show inside a VR session.
import { VisibilityState, createSystem } from '@iwsdk/core';
import { LAB_GUIDE_PAGES, WALL_NOTES, clampPage } from './logic/guide-pages.js';
import { paintButton } from './panel-buttons.js';
import { onPanelPress } from './panel-press.js';

const GUIDE_LINES = 6; // paragraph slots on the guide panel
const NOTE_LINES = 5; // paragraph slots on a wall note

// Writes the paragraphs of a text into numbered text elements and hides the unused ones.
// (The panel text does not keep new lines, so every paragraph has its own element.)
function fillParagraphs(panel, prefix, count, body) {
  const paragraphs = body.split('\n');
  for (let i = 1; i <= count; i++) {
    const line = panel.getElementById(`${prefix}${i}`);
    const text = paragraphs[i - 1];
    line?.setProperties({ text: text ?? '', display: text === undefined ? 'none' : 'flex' });
  }
}

const NOTE_PANELS = [
  ['note-left', 'left'],
  ['note-right', 'right'],
  ['note-back', 'back'],
];

export class GuideWallSystem extends createSystem({}) {
  init() {
    this.page = 0;
    this.setupGuide();
    this.setupNotes();
  }

  // The front guide: text for the current page, and the two buttons.
  setupGuide() {
    const panel = this.world.getSceneObject('guide-front');
    if (panel == null) {
      console.warn('guide-wall: the guide-front panel is missing from the scene');
      return;
    }
    this.fields = {
      step: panel.getElementById('guide-step'),
      title: panel.getElementById('guide-title'),
      panel,
      page: panel.getElementById('guide-page'),
    };
    const prev = panel.getElementById('guide-prev');
    const next = panel.getElementById('guide-next');
    this.buttons = { prev, next }; // kept so a browser check can find them
    paintButton(prev, 'blue');
    paintButton(next, 'blue');
    // Pressed however long the trigger is held (panel-press.js).
    if (prev) this.cleanupFuncs.push(onPanelPress(prev, () => this.showPage(this.page - 1)));
    if (next) this.cleanupFuncs.push(onPanelPress(next, () => this.showPage(this.page + 1)));
    this.showPage(0);
  }

  showPage(page) {
    this.page = clampPage(page);
    const entry = LAB_GUIDE_PAGES[this.page];
    this.fields.step?.setProperties({ text: entry.step });
    this.fields.title?.setProperties({ text: entry.title });
    fillParagraphs(this.fields.panel, 'guide-line-', GUIDE_LINES, entry.body);
    this.fields.page?.setProperties({ text: `${this.page + 1} / ${LAB_GUIDE_PAGES.length}` });
  }

  // The side and back walls: fill the text, and show the panels only inside VR.
  setupNotes() {
    const panels = [];
    for (const [nodeId, key] of NOTE_PANELS) {
      const panel = this.world.getSceneObject(nodeId);
      if (panel == null) continue;
      panel.getElementById('note-title')?.setProperties({ text: WALL_NOTES[key].title });
      fillParagraphs(panel, 'note-line-', NOTE_LINES, WALL_NOTES[key].body);
      panel.visible = false;
      panels.push(panel);
    }
    const showForVR = (state) => {
      for (const panel of panels) panel.visible = state !== VisibilityState.NonImmersive;
    };
    this.cleanupFuncs.push(this.world.visibilityState.subscribe(showForVR));
  }
}
