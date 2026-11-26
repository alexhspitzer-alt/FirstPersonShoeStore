import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import type { Scene } from '@babylonjs/core/scene';
import { STAFF_ROOM, STORE } from '../config';

export function createFluorescents(scene: Scene): void {
  const housing = new StandardMaterial('fluorescent-housing', scene);
  housing.diffuseColor = Color3.FromHexString('#a1a7aa');
  const tube = new StandardMaterial('fluorescent-tube', scene);
  tube.disableLighting = true;
  tube.emissiveColor = new Color3(0.91, 0.97, 1);
  const fixture = (id: string, x: number, z: number, ceiling: number) => {
    const base = CreateBox(id, { width: 1.52, height: 0.075, depth: 0.36 }, scene);
    base.position.set(x, ceiling - 0.057, z);
    base.material = housing;
    base.isPickable = false;
    for (const dz of [-0.095, 0.095]) {
      const lamp = CreateCylinder(`${id}-tube`, { height: 1.35, diameter: 0.053, tessellation: 10 }, scene);
      lamp.rotation.z = Math.PI / 2;
      lamp.position.set(x, ceiling - 0.122, z + dz);
      lamp.material = tube;
      lamp.isPickable = false;
    }
  };
  for (const z of [-4.6, 0, 4.6]) {
    for (const x of [-2, 2]) fixture(`fluorescent-${x}-${z}`, x, z, STORE.height);
  }
  fixture('staff-fluorescent', STAFF_ROOM.centerX, 0, STAFF_ROOM.height);
  // Broad ceiling fill models the banks of tubes without a light per tube.
  for (const [name, x, height, range] of [['sales', 0, STORE.height, 10], ['staff', STAFF_ROOM.centerX, STAFF_ROOM.height, 5]] as const) {
    const light = new PointLight(`${name}-ceiling-fill`, new Vector3(x, height - 0.26, 0), scene);
    light.diffuse = new Color3(0.87, 0.94, 1);
    light.intensity = 0.22;
    light.range = range;
  }
}
