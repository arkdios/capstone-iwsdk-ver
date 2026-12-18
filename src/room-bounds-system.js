// room-bounds-system.js
// In VR, stops the user from walking through the room walls. Two parts:
// 1. The walls are locomotion surfaces (lab-setup.js), so sliding with the thumbstick stops at them.
// 2. This system: if the head still gets past a wall (walking in the real room, or the emulator
//    keys), it moves the player back so the head stays inside (maths in logic/room-bounds.js).
import { LocomotionSystem, Vector3, createSystem } from '@iwsdk/core';
import { headCorrection } from './logic/room-bounds.js';

export class RoomBoundsSystem extends createSystem({}) {
  init() {
    this.head = new Vector3();
    this.target = new Vector3();
  }

  update() {
    if (this.world.session === undefined) return; // only in VR: on the page the camera orbit keeps inside
    const player = this.world.player;
    player.head.getWorldPosition(this.head);
    const { dx, dz } = headCorrection(this.head);
    if (dx === 0 && dz === 0) return;
    this.target.set(player.position.x + dx, player.position.y, player.position.z + dz);
    const locomotion = this.world.getSystem(LocomotionSystem);
    // Locomotion copies its own position onto the player every frame, so tell it, not just the player.
    if (locomotion?.setPlayerPosition) locomotion.setPlayerPosition(this.target);
    else player.position.copy(this.target);
  }
}
