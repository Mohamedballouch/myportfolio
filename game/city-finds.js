// Eight souvenirs along the way. Each one waits on its stall with a small glint over it. Picked up, it comes to the
// camera, turns once so you can see it, and goes into the bag.
import * as THREE from "three";
import { make } from "./city-parts.js";
import { outline } from "./star.js";

const HOLD = 4.6; // seconds in view
const ease = (f) => f * f * (3 - 2 * f);
// close to the camera and right under a lamp, yet never blown out
const soften = (m) => {
  const c = m.clone();
  if (!m.transparent)
    c.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= 1. / (1. + max(0., peak - .3) * 1.5);\n#include <opaque_fragment>");
    };
  return c;
};
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const want = new THREE.Vector3();

export function makeFinds(scene, list) {
  const glint = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdf8a").multiplyScalar(2.2), side: THREE.DoubleSide });
  const shape = new THREE.ShapeGeometry(new THREE.Shape(outline(0.05).map(([x, y]) => new THREE.Vector2(x, y))));
  const soft = new Map();
  const items = list.map(({ id, goods, at, stand, yaw = 0, lean = 0, scale = 1, show }) => {
    const thing = make((add) => goods.forEach((g) => add(...g)));
    for (const m of thing.children) {
      if (!soft.has(m.material)) soft.set(m.material, soften(m.material));
      m.material = soft.get(m.material);
    }
    // it turns about its own middle once it is in the hand
    const box = new THREE.Box3().setFromObject(thing);
    const mid = box.getCenter(new THREE.Vector3());
    thing.position.copy(mid).negate();
    const g = new THREE.Group();
    g.add(thing);
    const home = new THREE.Vector3(...at).add(mid.multiplyScalar(scale));
    g.position.copy(home);
    g.rotation.set(lean, yaw, 0, "YXZ");
    g.scale.setScalar(scale);
    const mark = new THREE.Mesh(shape, glint);
    mark.position.copy(home).setY(home.y + (box.max.y - box.min.y) * scale * 0.5 + 0.2);
    scene.add(g, mark);
    return { id, kind: "find", g, mark, home, yaw, lean, scale, show, taken: -1, pos: new THREE.Vector3(stand[0], 0, stand[1]), look: home.clone() };
  });
  return {
    items,
    take(i) {
      i.taken = 0;
      i.mark.visible = false;
    },
    // where: how far aside and up the thing is held, so that it stands clear of the words
    update(dt, t, eye, cam, still, [aside, up]) {
      for (const i of items) {
        if (i.taken < 0) {
          const near = Math.abs(i.home.z - eye.z) < 45;
          i.g.visible = near;
          i.mark.visible = near && Math.abs(i.home.z - eye.z) < 22;
          if (!i.mark.visible) continue;
          i.mark.rotation.y = Math.atan2(eye.x - i.home.x, eye.z - i.home.z);
          i.mark.rotation.z = still ? 0 : t * 0.7;
          i.mark.scale.setScalar(still ? 1 : 0.85 + Math.max(0, Math.sin(t * 2.4 + i.home.z)) * 0.5);
          continue;
        }
        if (!i.g.visible) continue;
        i.taken += dt;
        const f = still ? 1 : ease(Math.min(1, i.taken / 0.8));
        const away = still ? 0 : ease(Math.min(1, Math.max(0, (i.taken - HOLD) / 0.5)));
        cam.getWorldDirection(forward);
        right.crossVectors(forward, cam.up).normalize();
        want.copy(cam.position).addScaledVector(forward, 1.5).addScaledVector(right, aside - away * 0.3);
        want.y += up - away * 0.7;
        i.g.position.lerpVectors(i.home, want, f);
        i.g.scale.setScalar((i.scale + (i.show - i.scale) * f) * (1 - away));
        const face = Math.atan2(cam.position.x - want.x, cam.position.z - want.z);
        i.g.rotation.set(i.lean * (1 - f) + 0.22 * f, i.yaw * (1 - f) + (face + (still ? 0.5 : i.taken * 1.5)) * f, 0, "YXZ");
        if (away === 1 || (still && i.taken > HOLD)) i.g.visible = false;
      }
    },
    // the one in the hand, if any
    held: () => items.filter((i) => i.taken >= 0 && i.taken < HOLD).sort((a, b) => a.taken - b.taken)[0],
    // straight into the bag, when something else needs the screen
    stow: () => items.forEach((i) => i.taken >= 0 && ((i.taken = HOLD), (i.g.visible = false))),
  };
}
