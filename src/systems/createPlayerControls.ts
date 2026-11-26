// Registers scene.pick for Babylon's modular imports.
import '@babylonjs/core/Culling/ray';
import type { TargetCamera } from '@babylonjs/core/Cameras/targetCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { CONTROLS, STORE, VIEW } from '../config';

interface WalkableRoom {
  floor: Mesh;
  width: number;
  depth: number;
  centerX: number;
}

export function createPlayerControls(scene: Scene, camera: TargetCamera, floor: Mesh) {
  let room: WalkableRoom = { floor, width: STORE.width, depth: STORE.depth, centerX: 0 };
  let step: { start: Vector3; end: Vector3; elapsed: number } | undefined;
  const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));

  function stopBeforeSolid(start: Vector3, end: Vector3): void {
    let allowed = 1;
    for (const mesh of scene.meshes) {
      if (!mesh.checkCollisions || !mesh.isVisible || !mesh.isEnabled()
        || (mesh.layerMask & camera.layerMask) === 0 || mesh.isDescendantOf(camera)) continue;
      mesh.computeWorldMatrix(true);
      const box = mesh.getBoundingInfo().boundingBox;
      if (VIEW.eyeHeight < box.minimumWorld.y || VIEW.eyeHeight > box.maximumWorld.y) continue;

      // Intersect the step segment with the object's horizontal footprint,
      // enlarged by the player's clearance. This also handles diagonal steps.
      let entry = 0;
      let exit = 1;
      for (const axis of ['x', 'z'] as const) {
        const low = box.minimumWorld[axis] - CONTROLS.wallClearance;
        const high = box.maximumWorld[axis] + CONTROLS.wallClearance;
        const delta = end[axis] - start[axis];
        if (Math.abs(delta) < 1e-8) {
          if (start[axis] < low || start[axis] > high) entry = Infinity;
          continue;
        }
        const near = (low - start[axis]) / delta;
        const far = (high - start[axis]) / delta;
        entry = Math.max(entry, Math.min(near, far));
        exit = Math.min(exit, Math.max(near, far));
      }
      if (entry <= exit && entry <= allowed) {
        allowed = Math.max(0, entry - 0.001);
      }
    }
    if (allowed < 1) {
      end.x = start.x + (end.x - start.x) * allowed;
      end.z = start.z + (end.z - start.z) * allowed;
    }
  }

  return {
    enterRoom(next: WalkableRoom, position: Vector3, yaw: number): void {
      room = next;
      step = undefined;
      camera.position.copyFrom(position);
      camera.rotation.set(0, yaw, 0);
    },

    look(deltaX: number, deltaY: number): void {
      camera.rotation.y -= deltaX * CONTROLS.lookRadiansPerPixel;
      camera.rotation.x = clamp(
        camera.rotation.x - deltaY * CONTROLS.lookRadiansPerPixel,
        -CONTROLS.maxPitch,
        CONTROLS.maxPitch,
      );
    },

    stepAt(x: number, y: number): void {
      if (camera.rotation.x >= CONTROLS.feetInspectionPitch) return;
      // Don't queue steps: releasing a rapid sequence of double-taps must not cause
      // movement to continue later. Looking remains available during a step.
      if (step) return;
      const hit = scene.pick(x, y, (mesh) => mesh.isEnabled() && mesh.isVisible
        && mesh.isPickable && (mesh.layerMask & camera.layerMask) !== 0, false, camera);
      // Pick all visible surfaces, so a wall/ceiling occludes the floor behind it.
      if (!hit?.hit || hit.pickedMesh !== room.floor || !hit.pickedPoint) return;
      const direction = hit.pickedPoint.subtract(camera.position);
      direction.y = 0;
      const distance = direction.length();
      if (distance < 0.001) return;
      const end = camera.position.add(direction.scale(Math.min(CONTROLS.stepDistance, distance) / distance));
      const halfWidth = room.width / 2 - CONTROLS.wallClearance;
      const halfDepth = room.depth / 2 - CONTROLS.wallClearance;
      end.x = clamp(end.x, room.centerX - halfWidth, room.centerX + halfWidth);
      end.z = clamp(end.z, -halfDepth, halfDepth);
      end.y = VIEW.eyeHeight;
      stopBeforeSolid(camera.position, end);
      if (Vector3.DistanceSquared(camera.position, end) < 1e-8) return;
      step = { start: camera.position.clone(), end, elapsed: 0 };
    },

    update(deltaSeconds: number): void {
      // Stop immediately during foot inspection. Looking up requires a new step;
      // an interrupted stride must not resume unexpectedly or leave feet sliding.
      if (camera.rotation.x >= CONTROLS.feetInspectionPitch) {
        step = undefined;
        return;
      }
      if (!step) return;
      step.elapsed += deltaSeconds;
      const progress = Math.min(step.elapsed / CONTROLS.stepDurationSeconds, 1);
      const eased = progress * progress * (3 - 2 * progress);
      Vector3.LerpToRef(step.start, step.end, eased, camera.position);
      if (progress === 1) step = undefined;
    },
  };
}
