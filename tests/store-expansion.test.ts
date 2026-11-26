import assert from 'node:assert/strict';
import test from 'node:test';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CONTROLS, STAFF_ROOM, STORE, VIEW } from '../src/config';
import { createScene } from '../src/scene/createScene';
import { createObjectInteraction } from '../src/systems/createObjectInteraction';
import { createPlayerControls } from '../src/systems/createPlayerControls';
import { createRoomTravel } from '../src/systems/createRoomTravel';

function setup() {
  const width = 390, height = 844;
  const engine = new NullEngine({ renderWidth: width, renderHeight: height, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 4 });
  const game = createScene(engine);
  const { scene, camera, floor, feet, stock, equipment, socks } = game;
  for (const mesh of scene.meshes) mesh.computeWorldMatrix(true);
  const player = createPlayerControls(scene, camera, floor);
  const objects = createObjectInteraction(scene, camera, [...stock.definitions, ...socks.map(s => s.definition)], stock.restingPairs,
    { ...equipment.interaction, carryPitch: stock.carryPitch, interactTarget: createRoomTravel(player, game) });
  const pixel = (point: Vector3, view = camera, world = Matrix.Identity()) => {
    feet.update();
    const p = Vector3.Project(point, world, view.getViewMatrix().multiply(view.getProjectionMatrix()), view.viewport.toGlobal(width, height));
    return [p.x, p.y] as const;
  };
  return { ...game, player, objects, pixel, dispose() { scene.dispose(); engine.dispose(); } };
}

test('an open box presents its sneakers for pickup, and shoes equip over socks and come off again', () => {
  const h = setup();
  const box = h.scene.getMeshByName('grey-shoebox')!;
  const lid = h.scene.getMeshByName('grey-shoebox-lid')!;
  const [left, right] = h.stock.shoes.filter(({ mesh }) => mesh.parent === box);
  assert(left && right);
  assert.equal(left.definition.properties.color, right.definition.properties.color);
  const origin = new Vector3(box.position.x, VIEW.eyeHeight, -1.2);
  h.camera.position.copyFrom(origin);
  h.camera.setTarget(lid.position);
  assert(h.objects.tapAt(...h.pixel(lid.position)));
  assert.equal(h.objects.heldObject, lid);
  h.camera.rotation.y = Math.PI;
  lid.computeWorldMatrix(true);
  assert(h.objects.tapAt(...h.pixel(lid.getBoundingInfo().boundingBox.centerWorld)));
  for (let i = 0; i < 10; i++) h.objects.update(0.05);
  h.camera.setTarget(box.position);
  assert(h.objects.tapAt(...h.pixel(box.position)));
  assert.equal(h.objects.heldObject, box);
  assert(box.rotation.x < -0.5);
  const tapShoe = (mesh: typeof left.mesh) => {
    mesh.computeWorldMatrix(true);
    return h.objects.tapAt(...h.pixel(new Vector3(0, 0.06, 0.02), h.camera, mesh.getWorldMatrix()));
  };
  assert(tapShoe(left.mesh));
  assert.equal(h.objects.heldObject, left.mesh);
  assert.equal(box.parent, null);
  assert.equal(right.mesh.parent, box);
  h.camera.rotation.x = CONTROLS.maxPitch;
  h.feet.update();
  const tapFoot = () => h.objects.tapAt(...h.pixel(new Vector3(0, 0.025, 0.06), h.feet.viewCamera, h.feet.slots.left.computeWorldMatrix(true)));
  h.scene.render();
  assert(tapFoot());
  assert.equal(h.equipment.wornShoes.get('left'), left.mesh);
  assert.equal(h.equipment.worn.get('left'), h.socks[0]!.mesh);
  assert(tapFoot());
  assert.equal(h.objects.heldObject, left.mesh);
  assert.equal(h.equipment.wornShoes.size, 0);
  assert.equal(h.equipment.worn.get('left'), h.socks[0]!.mesh);
  h.dispose();
});

test('entrance is inert; staff and return doors change the walkable room', () => {
  const h = setup();
  const lookAt = (point: Vector3) => {
    h.camera.setTarget(point);
    return h.pixel(point);
  };
  const start = h.camera.position.clone();
  assert(!h.objects.tapAt(...lookAt(h.doors.entry.position)));
  assert(h.camera.position.equals(start));
  h.camera.position.set(0.25, VIEW.eyeHeight, 5.4);
  assert(h.objects.tapAt(...lookAt(h.doors.staff.position)));
  assert.equal(h.camera.position.x, STAFF_ROOM.centerX);
  const first = h.camera.position.z;
  h.player.stepAt(...lookAt(new Vector3(STAFF_ROOM.centerX, 0, 0)));
  h.player.update(1);
  assert(h.camera.position.z > first);
  assert(h.objects.tapAt(...lookAt(h.doors.exit.position)));
  assert.equal(h.camera.position.x, h.doors.staff.position.x);
  assert(h.camera.position.z < STORE.depth / 2);
  const returned = h.camera.position.z;
  h.player.stepAt(...lookAt(new Vector3(h.camera.position.x, 0, 3)));
  h.player.update(1);
  assert(h.camera.position.z < returned);
  h.dispose();
});
