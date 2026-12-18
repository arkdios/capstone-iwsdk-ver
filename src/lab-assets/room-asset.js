// room-asset.js
// The room around the lab: floor, ceiling, four walls, baseboards and ceiling light panels.
// The user starts at the middle and looks at the front wall. The front wall carries the lab
// guide. The side and back walls carry the controller guides (they only show in VR).
import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from '@iwsdk/core';
import { ROOM_BACK_Z, ROOM_FRONT_Z, ROOM_HALF_WIDTH, ROOM_HEIGHT } from '../table-constants.js';

const WIDTH = ROOM_HALF_WIDTH * 2;
const DEPTH = ROOM_BACK_Z - ROOM_FRONT_Z;
const CENTRE_Z = (ROOM_BACK_Z + ROOM_FRONT_Z) / 2;
const TILE_SIZE = 0.6; // metres per floor tile
const BASEBOARD_HEIGHT = 0.12;

// A floor of light and slightly darker tiles with thin joints.
function drawFloorTiles() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#c9ced4';
  pen.fillRect(0, 0, size, size);
  pen.fillStyle = '#bcc2c9';
  pen.fillRect(0, 0, size / 2, size / 2);
  pen.fillRect(size / 2, size / 2, size / 2, size / 2);
  pen.strokeStyle = '#8f969e';
  pen.lineWidth = 3;
  pen.strokeRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(WIDTH / TILE_SIZE / 2, DEPTH / TILE_SIZE / 2);
  texture.anisotropy = 8;
  return texture;
}

// A plain wall plane that faces into the room.
function wall(width, height, material, position, yaw) {
  const mesh = new Mesh(new PlaneGeometry(width, height), material);
  mesh.position.set(...position);
  mesh.rotation.y = yaw;
  return mesh;
}

/**
 * @returns {{room: Group, floor: Mesh, walls: Group}} The room, its floor and its four walls. The
 *   floor and the walls take the locomotion component: the user walks on the floor in VR, and
 *   the walls stop the thumbstick slide.
 */
export function buildRoom() {
  const room = new Group();
  const wallMaterial = new MeshStandardMaterial({ color: 0xe6eaee, roughness: 0.95 });
  const trimMaterial = new MeshStandardMaterial({ color: 0x4a5058, roughness: 0.7 });

  const floor = new Mesh(
    new PlaneGeometry(WIDTH, DEPTH),
    new MeshStandardMaterial({ map: drawFloorTiles(), roughness: 0.55 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, CENTRE_Z);
  floor.receiveShadow = true;

  const ceiling = new Mesh(new PlaneGeometry(WIDTH, DEPTH), wallMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, ROOM_HEIGHT, CENTRE_Z);

  const front = wall(WIDTH, ROOM_HEIGHT, wallMaterial, [0, ROOM_HEIGHT / 2, ROOM_FRONT_Z], 0);
  const back = wall(WIDTH, ROOM_HEIGHT, wallMaterial, [0, ROOM_HEIGHT / 2, ROOM_BACK_Z], Math.PI);
  const left = wall(DEPTH, ROOM_HEIGHT, wallMaterial, [-ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, CENTRE_Z], Math.PI / 2);
  const right = wall(DEPTH, ROOM_HEIGHT, wallMaterial, [ROOM_HALF_WIDTH, ROOM_HEIGHT / 2, CENTRE_Z], -Math.PI / 2);

  // Baseboards: thin boxes along the foot of each wall.
  const trimFront = new Mesh(new BoxGeometry(WIDTH, BASEBOARD_HEIGHT, 0.03), trimMaterial);
  trimFront.position.set(0, BASEBOARD_HEIGHT / 2, ROOM_FRONT_Z + 0.015);
  const trimBack = trimFront.clone();
  trimBack.position.z = ROOM_BACK_Z - 0.015;
  const trimLeft = new Mesh(new BoxGeometry(0.03, BASEBOARD_HEIGHT, DEPTH), trimMaterial);
  trimLeft.position.set(-ROOM_HALF_WIDTH + 0.015, BASEBOARD_HEIGHT / 2, CENTRE_Z);
  const trimRight = trimLeft.clone();
  trimRight.position.x = ROOM_HALF_WIDTH - 0.015;

  // Ceiling light panels. They only glow; the light itself comes from the scene lights.
  const glow = new MeshBasicMaterial({ color: 0xffffff });
  for (const x of [-1.8, 0, 1.8]) {
    for (const z of [ROOM_FRONT_Z + 1.3, CENTRE_Z + 0.3]) {
      const panel = new Mesh(new PlaneGeometry(1.2, 0.45), glow);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(x, ROOM_HEIGHT - 0.01, z);
      room.add(panel);
    }
  }

  const walls = new Group();
  walls.add(front, back, left, right);
  room.add(floor, ceiling, trimFront, trimBack, trimLeft, trimRight);
  return { room, floor, walls };
}
