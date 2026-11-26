import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { PLAYER_FEET } from '../config';
import type { createPlayerFeet } from '../player/createPlayerFeet';
import type { createShoeFactory } from '../player/createShoes';
import type { createSocks } from '../player/createSocks';
import type { ObjectInteractionOptions } from './createObjectInteraction';

type Side = 'left' | 'right';
const SIDES = ['left', 'right'] as const;

type Shoes = ReturnType<ReturnType<typeof createShoeFactory>>;

/** The same mesh moves between packed, carried, worn, and dropped states. */
export function createFootEquipment(
  scene: Scene,
  feet: ReturnType<typeof createPlayerFeet>,
  socks: ReturnType<typeof createSocks>,
  shoes: Shoes,
) {
  const bareFeet = {
    left: scene.getMeshByName('player-left-foot') as Mesh,
    right: scene.getMeshByName('player-right-foot') as Mesh,
  };
  const equipped = { sock: new Map<Side, Mesh>(), shoe: new Map<Side, Mesh>() };
  const wearers = new Map<Mesh, Side>();
  const items = [...socks.map((item) => ({ ...item, kind: 'sock' as const, wornWidthScale: 1 })), ...shoes];
  const byMesh = new Map(items.map((item) => [item.mesh, item]));
  const showBareFoot = (side: Side) => bareFeet[side].setEnabled(!equipped.sock.has(side) && !equipped.shoe.has(side));

  function equip(mesh: Mesh, side: Side): void {
    const item = byMesh.get(mesh)!;
    mesh.parent = feet.slots[side];
    mesh.position.set(0, 0, 0);
    mesh.rotationQuaternion = null;
    mesh.rotation.set(0, 0, 0);
    mesh.scaling.set(item.wornWidthScale * (side === 'left' ? -1 : 1) / item.sign, 1, 1);
    mesh.layerMask = PLAYER_FEET.layerMask;
    equipped[item.kind].set(side, mesh);
    wearers.set(mesh, side);
    showBareFoot(side);
  }
  for (const sock of socks) equip(sock.mesh, sock.sign < 0 ? 'left' : 'right');

  const interaction: ObjectInteractionOptions = {
    pickTarget(x, y, held) {
      feet.update();
      const canDressFoot = !!held && byMesh.has(held);
      const bodyHit = scene.pick(x, y, (candidate) => {
        if (!candidate.isEnabled() || !candidate.isVisible) return false;
        if (wearers.has(candidate as Mesh)) return true;
        return canDressFoot && SIDES.some((side) => candidate === bareFeet[side]);
      }, false, feet.viewCamera);
      if (bodyHit?.hit) {
        const mesh = bodyHit.pickedMesh as Mesh;
        const side = wearers.get(mesh);
        // A visible sock cuff under a shoe still targets the outer layer.
        return (side && equipped.shoe.get(side)) || mesh;
      }
      const worldCamera = scene.cameraToUseForPointers!;
      return scene.pick(x, y, (candidate) => candidate.isEnabled()
        && candidate.isVisible && candidate.isPickable
        && (candidate.layerMask & worldCamera.layerMask) !== 0,
      false, worldCamera)?.pickedMesh as Mesh | null;
    },
    onPickup(mesh) {
      const side = wearers.get(mesh);
      if (!side) return;
      const item = byMesh.get(mesh)!;
      wearers.delete(mesh);
      equipped[item.kind].delete(side);
      showBareFoot(side);
    },
    useHeldObject({ held, target, releaseHeld }) {
      const item = byMesh.get(held);
      if (!item) return false;
      const side = wearers.get(target) ?? SIDES.find((side) => target === bareFeet[side]);
      // Shoes can cover socks or bare feet. Remove the outer layer first to
      // reach a sock; tapping an occupied shoe slot falls through to swapping.
      if (!side || equipped.shoe.has(side) || equipped[item.kind].has(side)) return false;
      releaseHeld();
      equip(held, side);
      return true;
    },
  };
  return { interaction, worn: equipped.sock, wornShoes: equipped.shoe };
}
