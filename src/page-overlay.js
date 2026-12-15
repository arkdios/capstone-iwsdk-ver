// page-overlay.js
// Tiny helpers that draw plain page boxes and buttons on top of the 3D view

// Makes a dark box fixed on the screen. `positionCss` says where, for example 'left:12px;top:12px'.
export function createOverlay(positionCss) {
    const box = document.createElement('div');
    box.style.cssText =
      `position:fixed;${positionCss};padding:8px 12px;border-radius:6px;` +
      'background:rgba(0,0,0,0.8);color:#ffffff;font:20px sans-serif;z-index:10;';
    document.body.appendChild(box);
    return box;
  }
  
  // Makes a big, easy-to-hit button.
  export function createButton(label, onClick) {
    const button = document.createElement('button');
    button.textContent = label;
    button.style.cssText = 'min-width:48px;min-height:48px;margin:2px;font:20px sans-serif;cursor:pointer;';
    button.addEventListener('click', onClick);
    return button;
  }