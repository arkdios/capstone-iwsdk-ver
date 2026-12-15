// drag-test-system.js
// This file is a test-only file.
import {
    CylinderGeometry,
    Mesh,
    MeshStandardMaterial,
    Plane,
    Pressed,
    Raycaster,
    RayInteractable,
    TorusGeometry,
    Vector2,
    Vector3,
    createSystem,
  } from '@iwsdk/core';
  import { TABLE_Y, TABLE_Z } from './table-constants.js';
  
  export class DragTestSystem extends createSystem({
    // Entities that can be picked AND are being pressed by the mouse right now.
    pressed: { required: [RayInteractable, Pressed] },
  }) {
    init() {
      // Maths tools. We create them once and reuse them every frame.
      this.raycaster = new Raycaster();
      this.mouse = new Vector2(); // mouse position in the range -1 to 1
      this.hit = new Vector3(); // where the mouse line crosses the table
      // A flat plane at the table-top height. Plane equation: y - TABLE_Y = 0.
      this.tablePlane = new Plane(new Vector3(0, 1, 0), -TABLE_Y);
      this.dragged = null; // the entity being dragged, or null
  
      // The page element that holds the canvas.
      this.container = document.getElementById('scene-container');
  
      this.buildTable();
      this.buildRing();
  
      // Start dragging when an entity becomes pressed. Stop when it is released.
      this.queries.pressed.subscribe('qualify', (entity) => {
        // Only the ring is ours. The other test parts have their own systems.
        if (entity.object3D?.userData.kind !== 'ring') return;
        this.dragged = entity;
      });
      this.queries.pressed.subscribe('disqualify', () => {
        this.dragged = null;
      });
  
      // Keep the mouse position up to date, in the -1 to 1 range Three.js expects.
      const onMove = (event) => {
        const rect = this.container.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      };
      this.container.addEventListener('pointermove', onMove);
      // Remove the listener when the system is destroyed.
      this.cleanupFuncs.push(() =>
        this.container.removeEventListener('pointermove', onMove),
      );
  
      // Debug help: shows where the camera is, so you can move the table if needed.
      console.log('camera world position', this.camera.getWorldPosition(new Vector3()));
    }
  
    // Build a round table top (not pickable).
    buildTable() {
      const table = new Mesh(
        new CylinderGeometry(0.6, 0.6, 0.04, 64),
        new MeshStandardMaterial({ color: 0x8b6b4a }),
      );
      table.position.set(0, TABLE_Y - 0.02, TABLE_Z);
      this.world.createTransformEntity(table);
    }
  
    // Build a flat ring (pickable with the mouse).
    buildRing() {
      const ring = new Mesh(
        new TorusGeometry(0.06, 0.015, 16, 48),
        new MeshStandardMaterial({ color: 0xcc3333 }),
      );
      ring.rotation.x = Math.PI / 2; // lay the ring flat on the table
      ring.position.set(0, TABLE_Y + 0.015, TABLE_Z);
      ring.userData.kind = 'ring'; // lets the other test systems tell parts apart
      this.world.createTransformEntity(ring).addComponent(RayInteractable);
    }
  
    // Runs every frame. Move the ring to the mouse position on the table.
    update() {
      if (this.dragged === null) return;
      const ring = this.dragged.object3D;
      if (!ring) return;
  
      // Shoot a line from the camera through the mouse.
      this.raycaster.setFromCamera(this.mouse, this.camera);
      // Find where that line crosses the table plane.
      if (this.raycaster.ray.intersectPlane(this.tablePlane, this.hit)) {
        // Move only along the table (x and z). Height stays fixed.
        ring.position.x = this.hit.x;
        ring.position.z = this.hit.z;
      }
    }
  }