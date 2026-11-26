import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { STAFF_ROOM, STORE } from '../config';

export function createDoors(scene: Scene) {
  const surface = (id: string, color: string) => {
    const mat = new StandardMaterial(id, scene);
    mat.diffuseColor = Color3.FromHexString(color);
    mat.specularColor = Color3.Black();
    return mat;
  };
  const metal = surface('door-metal', '#343d45');
  const steel = surface('staff-door-steel', '#6f7e83');
  const glass = surface('entry-glass', '#54859b');
  const door = (id: string, title: string, x: number, z: number, yaw: number, entry = false): Mesh => {
    const body = CreateBox(id, { width: entry ? 1.74 : 1.0, height: 2.2, depth: 0.10 }, scene);
    body.position.set(x, 1.1, z);
    body.rotation.y = yaw;
    body.material = metal;
    body.checkCollisions = true;
    body.metadata = { label: title };
    const trim = (suffix: string, width: number, height: number, depth: number, dx: number, dy: number, dz: number, material: StandardMaterial) => {
      const part = CreateBox(`${id}-${suffix}`, { width, height, depth }, scene);
      part.parent = body;
      part.position.set(dx, dy, dz);
      part.material = material;
      part.isPickable = false;
    };
    for (const dx of entry ? [-0.42, 0.42] : [0]) {
      trim(`panel-${dx}`, entry ? 0.76 : 0.90, 2.07, 0.022, dx, 0, -0.06, entry ? glass : steel);
      trim(`handle-${dx}`, entry ? 0.30 : 0.17, 0.035, 0.07, entry ? dx : 0.30, 0, -0.105, metal);
      if (entry) trim(`kickplate-${dx}`, 0.76, 0.34, 0.028, dx, -0.86, -0.075, metal);
    }
    trim('sign-plate', entry ? 1.12 : 0.88, 0.18, 0.03, 0, 0.74, -0.083, metal);
    if (typeof document !== 'undefined') {
      const label = CreatePlane(`${id}-sign`, { width: entry ? 1.08 : 0.84, height: 0.15 }, scene);
      label.parent = body;
      label.position.set(0, 0.74, -0.101);
      label.isPickable = false;
      const texture = new DynamicTexture(`${id}-lettering`, { width: 512, height: 96 }, scene, true);
      texture.drawText(title, null, 62, 'bold 43px sans-serif', '#f9faf5', '#26323a', true);
      const ink = new StandardMaterial(`${id}-sign-ink`, scene);
      ink.emissiveTexture = texture;
      ink.disableLighting = true;
      label.material = ink;
    }
    return body;
  };
  const entry = door('entry-exit-door', 'ENTRANCE / EXIT', -1.5, -STORE.depth / 2 + 0.055, Math.PI, true);
  const staff = door('employees-only-door', 'Employees Only', 0.25, STORE.depth / 2 - 0.055, 0);
  const exit = door('staff-return-door', 'Sales Floor', STAFF_ROOM.centerX, -STAFF_ROOM.depth / 2 + 0.055, Math.PI);
  return { entry, staff, exit };
}
