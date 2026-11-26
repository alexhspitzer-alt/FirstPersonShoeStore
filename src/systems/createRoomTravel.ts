import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { STAFF_ROOM, STORE, VIEW } from '../config';
import type { createScene } from '../scene/createScene';
import type { createPlayerControls } from './createPlayerControls';

type Rooms = Pick<ReturnType<typeof createScene>, 'floor' | 'staffFloor' | 'doors' | 'feet'>;

export function createRoomTravel(player: ReturnType<typeof createPlayerControls>, { floor, staffFloor, doors, feet }: Rooms) {
  return (target: Mesh): boolean => {
    if (target === doors.staff) {
      player.enterRoom({ floor: staffFloor, ...STAFF_ROOM },
        new Vector3(STAFF_ROOM.centerX, VIEW.eyeHeight, -STAFF_ROOM.depth / 2 + 1.2), 0);
    } else if (target === doors.exit) {
      player.enterRoom({ floor, ...STORE, centerX: 0 },
        new Vector3(doors.staff.position.x, VIEW.eyeHeight, STORE.depth / 2 - 1.2), Math.PI);
    } else return false;
    feet.update();
    return true;
  };
}
