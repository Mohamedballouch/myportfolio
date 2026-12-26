// What shiny things reflect: the street itself. A few pictures are taken all round, and blended as you walk:
// the first before the city is shown, the others in the seconds after.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const SIZE = 128;

export function makeProbes(renderer, scene) {
  const pm = new THREE.PMREMGenerator(renderer);
  // a plain evening to start with, the same size as the real ones so nothing has to be compiled twice
  const c = document.createElement("canvas");
  c.width = SIZE * 4;
  c.height = SIZE * 2;
  const g = c.getContext("2d");
  const f = g.createLinearGradient(0, 0, 0, c.height);
  f.addColorStop(0, "#16232f");
  f.addColorStop(0.5, "#4a4130");
  f.addColorStop(1, "#14181a");
  g.fillStyle = f;
  g.fillRect(0, 0, c.width, c.height);
  const plain = new THREE.CanvasTexture(c);
  plain.colorSpace = THREE.SRGBColorSpace;
  plain.mapping = THREE.EquirectangularReflectionMapping;
  const first = pm.fromEquirectangular(plain);
  scene.environment = first.texture;

  const cube = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType });
  const eye = new THREE.CubeCamera(0.4, 420, cube);
  const { width, height } = first;
  const blend = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  blend.texture.mapping = THREE.CubeUVReflectionMapping;
  blend.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const quad = new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms: { a: { value: null }, b: { value: null }, k: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: "uniform sampler2D a, b; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = mix(texture2D(a, vUv), texture2D(b, vUv), k); }",
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const taken = [];
  let shown = -1;
  return {
    // key: where along the walk this picture belongs
    left: true,
    take(z, key, hide) {
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => (o.visible = false));
      eye.position.set(0, 2, z);
      eye.update(renderer, scene);
      hide.forEach((o, i) => (o.visible = was[i]));
      taken.push([key, pm.fromCubemap(cube.texture).texture]);
      scene.environment = blend.texture;
      shown = -1;
    },
    done() {
      this.left = false;
      cube.dispose();
      pm.dispose();
      plain.dispose();
      first.dispose();
    },
    // z runs down the street; the pictures are in that order
    at(z) {
      let i = 0;
      while (i < taken.length - 2 && z < taken[i + 1][0]) i++;
      const [z0, a] = taken[i];
      const [z1, b] = taken[i + 1] ?? [z0 - 1, a];
      const k = !taken[i + 1] ? 0 : THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((z0 - z) / (z0 - z1), 0, 1), 0, 1);
      if (Math.abs(i + k - shown) < 0.004) return;
      shown = i + k;
      const u = quad.material.uniforms;
      u.a.value = a;
      u.b.value = b;
      u.k.value = k;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(blend);
      quad.render(renderer);
      renderer.setRenderTarget(was);
    },
  };
}
