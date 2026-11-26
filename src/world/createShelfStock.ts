import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { SIDE_SHELVES } from '../config';
import type { ObjectDefinition } from '../objects/createObjectDefinition';
import { createShoeFactory } from '../player/createShoes';
import { createShelf, SHELF_BOARD_THICKNESS, SHELF_LEVELS } from './createShelf';
import { createShoebox, defineShoebox, GREY_SHOEBOX, GREY_SHOEBOX_LID } from './createShoebox';

const COLORS = ['#44464a', '#315a85', '#a94443', '#527951', '#ba8739', '#78568c', '#327f80', '#a26343'];
const SIZES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13];

export function createShelfStock(scene: Scene) {
  const definitions: ObjectDefinition[] = [];
  const restingPairs: [string, string][] = [];
  const makePair = createShoeFactory(scene);
  const shoes: ReturnType<typeof makePair> = [];
  const contents = new Map<Mesh, ReturnType<typeof makePair>>();
  const shelves = [{ x: 0, z: 0, yaw: 0 }, ...SIDE_SHELVES];
  shelves.forEach(({ x, z, yaw }, shelfIndex) => {
    const prefix = shelfIndex ? `shelf-${shelfIndex}-` : '';
    createShelf(scene, shelfIndex ? `side-shelf-${shelfIndex}` : undefined, x, z, yaw);
    const rotation = Matrix.RotationY(yaw);
    const columns = shelfIndex ? [-0.85, 0.55] : [-0.85, 0, 0.85];
    SHELF_LEVELS.forEach((bottom, level) => {
      // Leave some open shelf space and keep mobile draw cost modest.
      if (shelfIndex && level % 2 !== 0) return;
      columns.forEach((columnX, column) => {
        const index = shelfIndex * 15 + level * columns.length + column;
        const pair = !shelfIndex && level === 2 && column === 0
          ? { box: GREY_SHOEBOX, lid: GREY_SHOEBOX_LID }
          : defineShoebox(`${prefix}shoebox-${index}`, COLORS[index % COLORS.length]!, SIZES[index % SIZES.length]!);
        const position = Vector3.TransformCoordinates(new Vector3(columnX, bottom + SHELF_BOARD_THICKNESS + pair.box.properties.height / 2, 0), rotation);
        position.x += x;
        position.z += z;
        const { box, lid } = createShoebox(scene, pair, position);
        box.rotation.y = lid.rotation.y = yaw;
        const sneakers = makePair(box, pair.box.shoeSize);
        shoes.push(...sneakers);
        contents.set(box, sneakers);
        definitions.push(pair.box, pair.lid, ...sneakers.map(shoe => shoe.definition));
        restingPairs.push([pair.box.id, pair.lid.id]);
      });
    });
  });
  return {
    definitions, restingPairs, shoes,
    // Tip an open box toward the player so even shoes on a low shelf are easy to reach.
    carryPitch: (box: Mesh) => contents.get(box)?.some(({ mesh }) => mesh.parent === box) ? -1.0 : 0,
  };
}
