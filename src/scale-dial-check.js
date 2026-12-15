// scale-dial-check.js
// This file is a test
import {
    BoxGeometry,
    CanvasTexture,
    CircleGeometry,
    CylinderGeometry,
    Group,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
  } from '@iwsdk/core';
  import { forceToNeedleDeg } from './logic/dial-math.js';
  import { TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
  import { createOverlay } from './page-overlay.js';
  
  const MAX_FORCE_N = 5; // test range only. The real range comes from the lab slides.
  const DIAL_RADIUS = 0.12; // metres. Make this bigger if the numbers are hard to read.
  const DIAL_HEIGHT = TABLE_Y + 0.12; // centre of the dial above the floor
  const TEXTURE_SIZE = 512; // pixels of the picture drawn on the dial face
  const FACE_Z = 0.0155; // face sits just in front of the body
  const NEEDLE_Z = 0.0175; // needle sits just in front of the face
  
  // Draws the dial face (ticks and numbers) onto a canvas and returns it as a texture.
  function drawDialFace(maxN) {
    const canvas = document.createElement('canvas');
    canvas.width = TEXTURE_SIZE;
    canvas.height = TEXTURE_SIZE;
    const pen = canvas.getContext('2d');
    const centre = TEXTURE_SIZE / 2;
  
    pen.fillStyle = '#f7f5ee';
    pen.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    pen.strokeStyle = '#111111';
    pen.fillStyle = '#111111';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `bold ${Math.round(TEXTURE_SIZE * 0.11)}px sans-serif`;
  
    // One tick every 0.5 N. A long tick and a number at every whole newton.
    for (let force = 0; force <= maxN; force += 0.5) {
      const isWhole = Number.isInteger(force);
      const rad = MathUtils.degToRad(forceToNeedleDeg(force, maxN));
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);
      const outer = TEXTURE_SIZE * 0.46;
      const inner = TEXTURE_SIZE * (isWhole ? 0.37 : 0.42);
      pen.lineWidth = isWhole ? 7 : 4;
      pen.beginPath();
      pen.moveTo(centre + outer * sin, centre - outer * cos);
      pen.lineTo(centre + inner * sin, centre - inner * cos);
      pen.stroke();
      if (isWhole) {
        const labelRadius = TEXTURE_SIZE * 0.29;
        pen.fillText(String(force), centre + labelRadius * sin, centre - labelRadius * cos);
      }
    }
    pen.fillText('N', centre, centre + TEXTURE_SIZE * 0.2);
    return new CanvasTexture(canvas);
  }
  
  // Builds the stand, the dial and the needle. Returns the stand and the needle.
  export function buildScaleDial() {
    const stand = new Group();
    const dark = new MeshStandardMaterial({ color: 0x333333 });
  
    const pedestal = new Mesh(new BoxGeometry(0.05, DIAL_HEIGHT, 0.05), dark);
    pedestal.position.y = DIAL_HEIGHT / 2;
  
    // The dial group is tilted back a little so it faces a camera that looks down.
    const dial = new Group();
    dial.position.y = DIAL_HEIGHT;
    dial.rotation.x = -0.35;
  
    const body = new Mesh(new CylinderGeometry(DIAL_RADIUS, DIAL_RADIUS, 0.03, 48), dark);
    body.rotation.x = Math.PI / 2; // body axis points at the viewer
  
    const face = new Mesh(
      new CircleGeometry(DIAL_RADIUS * 0.92, 64),
      new MeshBasicMaterial({ map: drawDialFace(MAX_FORCE_N) }),
    );
    face.position.z = FACE_Z;
  
    const needleGeometry = new BoxGeometry(DIAL_RADIUS * 0.06, DIAL_RADIUS * 0.8, 0.002);
    needleGeometry.translate(0, DIAL_RADIUS * 0.4, 0); // pivot at the base of the needle
    const needle = new Mesh(needleGeometry, new MeshBasicMaterial({ color: 0xd62828 }));
    needle.position.z = NEEDLE_Z;
  
    dial.add(body, face, needle);
    stand.add(pedestal, dial);
    return { stand, needle };
  }
  
  // Turns the needle to show a force. Clockwise is a negative turn around z.
  function setNeedle(needle, forceN) {
    needle.rotation.z = -MathUtils.degToRad(forceToNeedleDeg(forceN, MAX_FORCE_N));
  }
  
  // Adds the dial to the world and a slider that drives it.
  export function setupScaleDialTest(world) {
    const { stand, needle } = buildScaleDial();
    stand.position.set(TABLE_X + TABLE_RADIUS + 0.35, 0, TABLE_Z);
    world.createTransformEntity(stand);
  
    const panel = createOverlay('left:12px;bottom:12px');
    const label = document.createElement('div');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = String(MAX_FORCE_N);
    slider.step = '0.1';
    slider.value = '0';
  
    function showForce() {
      const force = Number(slider.value);
      setNeedle(needle, force);
      label.textContent = `Test force: ${force.toFixed(1)} N`;
    }
    slider.addEventListener('input', showForce);
    panel.append(label, slider);
    showForce();
  }