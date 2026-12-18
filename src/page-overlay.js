// page-overlay.js
// Tiny helpers that draw plain page boxes and buttons on top of the 3D view.
// The look comes from hud-style.js.
import { addHudStyle } from './hud-style.js';

// Makes a dark box fixed on the screen. `positionCss` says where, for example 'left:12px;top:12px'.
export function createOverlay(positionCss) {
  addHudStyle();
  const box = document.createElement('div');
  box.className = 'hud-box';
  box.style.cssText = positionCss;
  document.body.appendChild(box);
  return box;
}

// Makes a big, easy-to-hit button. `kind` is '' (plain), 'primary' or 'quiet'.
export function createButton(label, onClick, kind = '') {
  addHudStyle();
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = `hud-btn ${kind}`.trim();
  button.addEventListener('click', onClick);
  return button;
}

// Makes an element with a class and optional text.
export function createElement(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}
