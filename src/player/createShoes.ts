import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { createObjectDefinition } from '../objects/createObjectDefinition';
import { createFootMesh } from './createPlayerFeet';

const COLORS = ['#285caa', '#c44453', '#26897a', '#dc9b2e', '#813e9f', '#ddd9cb', '#303e4c', '#d26333'];
const PACKED_WIDTH_SCALE = 0.76;

/** Each box holds two separate sneakers. Geometry and materials are reused across pairs. */
export function createShoeFactory(scene: Scene) {
  const prototypes = new Map<string, Mesh>();
  const material = (id: string, color: string) => {
    const mat = scene.getMaterialByName(id) as StandardMaterial | null ?? new StandardMaterial(id, scene);
    mat.diffuseColor = Color3.FromHexString(color);
    mat.specularColor = Color3.Black();
    return mat;
  };
  const rubber = material('sneaker-rubber', '#e0dfd2');
  return (box: Mesh, shoeSize: number) => {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)]!;
    return ([-1, 1] as const).map((sign) => {
      const side = sign < 0 ? 'left' : 'right';
      const definition = createObjectDefinition(`${box.name}-shoe-${side}`, 'merchandise', {
        color, mass: 2, width: 0.12, depth: 0.34, height: 0.105,
      });
      const key = `${color}-${side}`;
      let prototype = prototypes.get(key);
      if (!prototype) {
        const sole = createFootMesh(scene, `${key}-sole`, sign, true);
        sole.scaling.set(1.08 * PACKED_WIDTH_SCALE, 0.55, 1.04);
        sole.material = rubber;
        const upper = createFootMesh(scene, `${key}-upper`, sign, true);
        upper.scaling.set(1.06 * PACKED_WIDTH_SCALE, 1.28, 1);
        upper.position.y = 0.016;
        upper.material = material(`sneaker-upper-${color}`, color);
        const laces = [0.008, 0.033, 0.058].map((z, index) => {
          const lace = CreateBox(`${key}-lace-${index}`, { width: 0.050, height: 0.006, depth: 0.008 }, scene);
          lace.position.set(0, 0.087 - index * 0.008, z);
          lace.rotation.y = index % 2 ? -0.18 : 0.18;
          lace.material = rubber;
          return lace;
        });
        prototype = Mesh.MergeMeshes([sole, upper, ...laces], true, true, undefined, false, true)!;
      }
      const mesh = prototypes.has(key) ? prototype.clone(definition.id, box) : prototype;
      prototypes.set(key, prototype);
      mesh.name = definition.id;
      mesh.parent = box;
      mesh.scaling.setAll(1);
      mesh.position.set(0, -box.getBoundingInfo().boundingBox.extendSize.y + 0.013, sign * 0.065);
      mesh.rotation.y = Math.PI / 2;
      mesh.layerMask = 0x0fffffff;
      mesh.checkCollisions = true;
      mesh.isPickable = true;
      mesh.metadata = { shoeSize };
      return { kind: 'shoe' as const, definition, mesh, sign, wornWidthScale: 1.08 / PACKED_WIDTH_SCALE };
    });
  };
}
