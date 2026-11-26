import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';

/** A shopper browsing the east wall, with a silhouette distinct from the clerk. */
export function createCustomer(scene: Scene): Mesh {
  const paint = (id: string, hex: string) => {
    const mat = new StandardMaterial(`customer-${id}`, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor = Color3.Black();
    return mat;
  };
  const shirt = paint('shirt', '#ce963b');
  const pants = paint('jeans', '#344755');
  const skin = paint('skin', '#885b45');
  const dark = paint('hair-and-shoes', '#322a2a');
  const parts: Mesh[] = [];
  const box = (id: string, w: number, h: number, d: number, x: number, y: number, z: number, mat: StandardMaterial) => {
    const mesh = CreateBox(id, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = mat;
    parts.push(mesh);
  };
  box('shirt', 0.44, 0.59, 0.27, 0, 1.04, 0, shirt);
  box('neck', 0.12, 0.16, 0.12, 0, 1.37, 0, skin);
  const head = CreateSphere('head', { diameter: 0.30, segments: 12 }, scene);
  head.position.set(0, 1.58, 0.02);
  head.material = skin;
  parts.push(head);
  box('hair', 0.28, 0.095, 0.27, 0, 1.706, -0.03, dark);
  for (const sign of [-1, 1]) {
    box('leg', 0.17, 0.70, 0.19, sign * 0.12, 0.39, 0, pants);
    box('shoe', 0.19, 0.09, 0.31, sign * 0.12, 0.045, 0.055, dark);
    box('sleeve', 0.13, 0.27, 0.17, sign * 0.276, 1.18, 0, shirt);
    box('arm', 0.105, 0.31, 0.13, sign * 0.276, 0.93, 0.02, skin);
    box('eye', 0.027, 0.031, 0.015, sign * 0.057, 1.60, 0.159, dark);
  }
  const customer = Mesh.MergeMeshes(parts, true, true, undefined, false, true)!;
  customer.name = 'store-customer';
  customer.position.set(2.47, 0, 4.6);
  customer.rotation.y = Math.PI / 2;
  customer.checkCollisions = true;
  return customer;
}
