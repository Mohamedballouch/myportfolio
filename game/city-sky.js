// Sky, sea, rain and wet ground. Everything here follows one number, the hour: 0 is night, 1 is sunrise.
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { MINARET } from "./city-mosque.js";

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }`;

export function makeSky() {
  const u = { hour: { value: 0 }, time: { value: 0 }, sun: { value: new THREE.Vector3(0.1, 0.09, -1).normalize() }, moon: { value: new THREE.Vector3(0.05, 0.27, -0.96).normalize() }, flash: { value: 0 }, strike: { value: new THREE.Vector3(0, 0.2, -1) } };
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(480, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader: "varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }",
      fragmentShader: `uniform float hour, time, flash; uniform vec3 sun, moon, strike; varying vec3 d; ${NOISE}
      void main(){
        vec3 v = normalize(d); float h = clamp(v.y, 0., 1.);
        vec3 night = mix(vec3(.058,.112,.158), vec3(.009,.022,.046), pow(h, .42));
        night += vec3(.30,.25,.12) * exp(-h * 11.) * .55;
        vec3 dawn = mix(vec3(.80,.30,.16), vec3(.60,.33,.21), smoothstep(0., .14, h));
        dawn = mix(dawn, vec3(.20,.29,.31), smoothstep(.08, .42, h)); dawn = mix(dawn, vec3(.04,.13,.19), smoothstep(.36, 1., h));
        vec3 c = mix(night, dawn, hour);
        vec2 q = v.xz / (h + .16);
        float cl = smoothstep(.46, .82, fbm(q * 1.25 + vec2(time * .006, 0.)));
        float md = max(dot(v, moon), 0.), sd = max(dot(v, sun), 0.);
        vec3 cloud = mix(vec3(.056,.086,.116) + vec3(.34,.37,.36) * pow(md, 22.), vec3(.74,.33,.24) + vec3(.7,.34,.12) * pow(sd, 6.), hour);
        c = mix(c, cloud, cl * smoothstep(.0, .22, h) * .86);
        vec2 sg = vec2(atan(v.x, -v.z) * 90., v.y * 110.); vec2 sc = fract(sg) - .5; float st = step(.985, hash(floor(sg))) * smoothstep(.13, .02, length(sc)) * (1. - cl) * (1. - hour) * smoothstep(.12, .5, h);
        c += st * vec3(.7,.8,.74);
        float disc = smoothstep(.99925, .99940, dot(v, moon));
        c = mix(c, vec3(1.12,1.06,.86) * (.5 + .5 * smoothstep(.2, .75, fbm(v.xy * 46. + 2.))), disc * (1. - hour) * (1. - cl * .6));
        c += vec3(.55,.60,.48) * pow(md, 300.) * .34 * (1. - hour);
        c += hour * (vec3(4.2,2.7,1.4) * smoothstep(.9982, .9990, dot(v, sun)) + vec3(.85,.38,.14) * pow(sd, 70.) + vec3(.20,.08,.03) * pow(sd, 6.));
        c += flash * (vec3(.16,.24,.27) * (.35 + cl) * smoothstep(0., .1, v.y + .06) + vec3(.62,.80,.88) * (.3 + cl) * pow(max(dot(v, strike), 0.), 14.));
        gl_FragColor = vec4(c, 1.);
      }`,
    }),
  );
  m.renderOrder = -10;
  m.frustumCulled = false;
  return { mesh: m, u };
}

export function makeSea(sky) {
  const u = { time: { value: 0 }, hour: sky.u.hour, sun: sky.u.sun, moon: sky.u.moon, flash: sky.u.flash, tower: { value: MINARET } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 3000, 1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `uniform float time, hour, flash; uniform vec3 sun, moon, tower; varying vec3 w; ${NOISE}
      float slab(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * smoothstep(b + s, b - s, x); }
      void main(){
        vec3 v = normalize(cameraPosition - w); float dist = length(cameraPosition - w);
        vec2 p = w.xz * .22; float e = .08;
        float a = fbm(p + vec2(time * .22, time * .1)), b = fbm(p + vec2(e, 0.) + vec2(time * .22, time * .1)), c0 = fbm(p + vec2(0., e) + vec2(time * .22, time * .1));
        vec3 n = normalize(vec3((a - b) * 2.6, 1., (a - c0) * 2.6));
        float f = pow(1. - max(dot(v, n), 0.), 4.);
        vec3 deep = mix(vec3(.006,.026,.034), vec3(.07,.17,.20), hour);
        vec3 skyc = mix(vec3(.055,.10,.14), vec3(.60,.27,.17), hour);
        vec3 c = mix(deep, skyc, f * .85 + .05);
        vec3 r = reflect(-v, n);
        c += mix(vec3(.75,.80,.62) * pow(max(dot(r, moon), 0.), 90.) * 1.4, vec3(2.6,1.3,.55) * pow(max(dot(r, sun), 0.), 70.), hour);
        // the lit minaret and the long hall beside it, broken up by the swell
        vec2 to = normalize(tower.xz - cameraPosition.xz); vec3 q = reflect(-v, normalize(vec3(n.x * .5, 1., n.z * .5))); float k = dot(tower.xz - w.xz, to) / max(.02, dot(q.xz, to));
        if (k > 0.) { vec2 across = vec2(-to.y, to.x); float x = dot(w.xz + q.xz * k - tower.xz, across), y = w.y + q.y * k, blur = 1.5 + k * .02;
          float hall = dot(vec2(-24.8, -9.), across);
          vec3 lit = vec3(.95,.66,.32) * slab(x, -6., 6., blur) * slab(y, 0., 78., 3.) + vec3(.62,.42,.19) * slab(x, hall - 30., hall + 30., blur * 2.) * slab(y, 0., 15., 2.);
          c += lit * (1. - hour) * (.10 + f * .8) * .75; c = mix(c, c * vec3(.62,.60,.66), hour * min(1., lit.r) * .55); }
        c = mix(c, mix(vec3(.090,.135,.165), vec3(.70,.30,.18), hour), smoothstep(60., 330., dist));
        c += flash * vec3(.10,.15,.17) * (.4 + f);
        gl_FragColor = vec4(c, 1.);
      }`,
    }),
  );
  m.position.set(0, -1.9, -178.4 - 1500);
  return { mesh: m, u };
}

/* ---- rain: thousands of short lines that live in a box around the camera ---- */
export function makeRain(n) {
  const size = new THREE.Vector3(30, 15, 30);
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 6);
  const k = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = Math.random() * size.x;
    const y = Math.random() * size.y;
    const z = Math.random() * size.z;
    p.set([x, y, z, x, y, z], i * 6);
    k.set([0, 1], i * 2);
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("end", new THREE.BufferAttribute(k, 1));
  const u = { time: { value: 0 }, cam: { value: new THREE.Vector3() }, size: { value: size }, amount: { value: 1 }, lamps: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, -50, 0)) }, torch: { value: new THREE.Vector4() }, aim: { value: new THREE.Vector3(0, 0, 1) }, roof: { value: 0 } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: `attribute float end; uniform float time, amount, roof; uniform vec3 cam, size, aim; uniform vec3 lamps[5]; uniform vec4 torch; varying float a;
      void main(){
        float id = fract(position.x * 13.7 + position.z * 7.3);
        vec3 p = position; float sp = 9.5 + id * 3.; p.y -= time * sp; p.x -= time * .8;
        p = mod(p - cam + size * .5, size) - size * .5 + cam; 
        float l = .42 + id * .3; p += end * vec3(.045, l, 0.) ;
        float lit = 0.; for (int i = 0; i < 5; i++) { vec3 d = p - lamps[i]; float r = length(d.xz) / max(.4, -d.y * .75 + .3); lit += step(d.y, .2) * exp(-r * r * 1.4) * exp(-length(d) * .16) * 2.6; }
        if (torch.w > .01) { vec3 d = p - torch.xyz; float r = length(d); lit += torch.w * smoothstep(.945, .98, dot(d, aim) / r) * exp(-r * .2) * 4.5; }
        a = (.075 + lit * .7) * step(id, amount) * (1. - end * .8) * smoothstep(.5, 2., length(p - cam)) * step(0.02, p.y);
        a *= 1. - roof * step(abs(p.x), 1.4) * step(abs(p.z - cam.z), 7.) * step(p.y, 3.6); // dry inside the tram
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: "varying float a; void main(){ gl_FragColor = vec4(vec3(.86,.97,.90) * a, a); }",
  }));
  m.frustumCulled = false;
  m.renderOrder = 8;
  return { mesh: m, u };
}

/* ---- where the drops land: small crowns of water around you ---- */
export function makeSplashes(n) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = Math.random();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const u = { time: { value: 0 }, cam: { value: new THREE.Vector3() }, amount: { value: 1 }, scale: { value: 500 }, lamps: { value: [] } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: u,
    vertexShader: `uniform float time, amount, scale; uniform vec3 cam; uniform vec3 lamps[5]; varying float k; varying float a;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        float t = time * 2.6 + position.z * 9.; float n = floor(t); k = t - n;
        vec2 q = vec2(h(position.xy + n * .137), h(position.yx + n * .311)) * 18.;
        vec2 w = mod(q - cam.xz + 9., 18.) - 9. + cam.xz;
        bool road = (abs(w.x) < 5. && w.y > -153.) || (w.y < -154. && w.y > -166.);
        vec4 e = viewMatrix * vec4(w.x, (road ? .03 : .19) + k * .05, w.y, 1.);
        float lit = 0.; for (int i = 0; i < 5; i++) lit += exp(-dot(w - lamps[i].xz, w - lamps[i].xz) * .07);
        a = step(position.z, amount) * (.10 + lit * .5) * step(abs(w.x), 8.8 + step(w.y, -153.) * 40.);
        gl_Position = projectionMatrix * e; gl_PointSize = scale * (.05 + .06 * k) / max(.6, -e.z);
      }`,
    fragmentShader: `varying float k; varying float a; void main(){
        vec2 p = gl_PointCoord * 2. - 1.; p.y = -p.y;
        float crown = smoothstep(.22, .0, abs(length(vec2(p.x, p.y * 1.4 + .3)) - .25 - k * .5)) * step(-.35, p.y);
        gl_FragColor = vec4(vec3(.85,.95,.88) * crown * a * (1. - k), 1.); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 7;
  return { mesh: m, u };
}

/* ---- the wet ground: a mirrored view of the street, broken up by puddles and drops ---- */
export function makeMirror(scale, hour) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false });
  const vcam = new THREE.PerspectiveCamera();
  const matrix = new THREE.Matrix4();
  const u = { tMirror: { value: target.texture }, matrix: { value: matrix }, time: { value: 0 }, rain: { value: 1 }, hour, feet: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) } };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: u,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: "uniform mat4 matrix; varying vec4 vUv; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vUv = matrix * vec4(p.x, 0., p.z, 1.); gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform sampler2D tMirror; uniform float time, rain, hour; uniform vec3 feet[6]; varying vec4 vUv; varying vec3 w; ${NOISE}
      vec2 drops(vec2 p, float t){ vec2 i = floor(p), s = vec2(0.); vec2 f = fract(p) - .5;
        vec2 o = (vec2(hash(i + 3.1), hash(i + 8.7)) - .5) * .5; float k = fract(t * .85 + hash(i)); vec2 d = f - o; float l = length(d);
        float r = l - k * .46; return normalize(d + 1e-4) * sin(r * 62.) * smoothstep(.09, 0., abs(r)) * (1. - k); }
      void main(){
        float big = fbm(w.xz * .21 + 3.), fine = noise(w.xz * 1.7);
        float puddle = smoothstep(.44, .60, big * .82 + fine * .18);
        vec3 v = cameraPosition - w; float dist = length(v); v /= dist;
        vec2 rp = (drops(w.xz * 1.9, time) + drops(w.xz * 3.1 + 5.3, time * 1.2) * .7) * rain * smoothstep(26., 5., dist);
        for (int i = 0; i < 6; i++) { vec2 fd = w.xz - feet[i].xy; float fl = length(fd); float age = time - feet[i].z; if (age < 1.6 && fl < 1.6) rp += normalize(fd + 1e-4) * sin((fl - age * .95) * 34.) * smoothstep(.2, 0., abs(fl - age * .95)) * (1. - age / 1.6) * 1.1; }
        vec2 rough = (vec2(noise(w.xz * 9.), noise(w.xz * 9. + 40.)) - .5) * (1. - puddle) * .035;
        vec2 uv = vUv.xy / vUv.w + rp * .022 + rough;
        float spread = mix(.055, .008, puddle) * smoothstep(1., 14., dist) + .004;
        vec3 c = vec3(0.); float n = hash(gl_FragCoord.xy + fract(time)), tot = 0.;
        for (int k = 0; k < 8; k++) { float s = (float(k) + n) / 8. * 2. - 1.; float ww = 1. - abs(s) * .7; vec2 o = vec2((hash(vec2(float(k), n)) - .5) * spread * .32, s * spread * 1.6); c += min(texture2D(tMirror, clamp(uv + o, .002, .998)).rgb, vec3(7.)) * ww; tot += ww; }
        c /= tot;
        float fr = pow(1. - clamp(v.y, 0., 1.), 2.4);
        float amt = mix(.16, .92, fr) * mix(.42, 1., puddle) * mix(1., .72, hour);
        amt *= smoothstep(150., 40., dist);
        gl_FragColor = vec4(c * amt, amt * .62);
      }`,
  });
  const plane = new THREE.Plane();
  const q = new THREE.Vector4();
  const d = new THREE.Vector3();
  return {
    u,
    mat,
    size(w, h) {
      target.setSize(Math.max(64, Math.round(w * scale)), Math.max(64, Math.round(h * scale)));
    },
    set scale(v) {
      scale = v;
    },
    render(renderer, scene, cam, hide) {
      cam.getWorldDirection(d);
      vcam.position.set(cam.position.x, -cam.position.y, cam.position.z);
      vcam.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      vcam.up.y *= -1;
      vcam.lookAt(cam.position.x + d.x, -(cam.position.y + d.y), cam.position.z + d.z);
      vcam.far = cam.far;
      vcam.updateMatrixWorld();
      vcam.projectionMatrix.copy(cam.projectionMatrix);
      matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
      // cut away everything under the road
      plane.set(new THREE.Vector3(0, 1, 0), 0.0).applyMatrix4(vcam.matrixWorldInverse);
      const c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const p = vcam.projectionMatrix;
      q.x = (Math.sign(c.x) + p.elements[8]) / p.elements[0];
      q.y = (Math.sign(c.y) + p.elements[9]) / p.elements[5];
      q.z = -1;
      q.w = (1 + p.elements[10]) / p.elements[14];
      c.multiplyScalar(2 / c.dot(q));
      p.elements[2] = c.x;
      p.elements[6] = c.y;
      p.elements[10] = c.z + 1 - 0.003;
      p.elements[14] = c.w;
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => (o.visible = false));
      const auto = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const old = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, vcam);
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = auto;
      hide.forEach((o, i) => (o.visible = was[i]));
    },
  };
}

/* ---- low mist that catches the light ---- */
export function makeMist(scene) {
  const mist = [];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * 6.28;
    const d = Math.random() * 66;
    const x = 128 + Math.cos(a) * d;
    const y = 128 + Math.sin(a) * d * 0.6;
    const s = 26 + Math.random() * 44;
    const f = g.createRadialGradient(x, y, 0, x, y, s);
    f.addColorStop(0, "rgba(255,255,255,.085)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 256);
  }
  // fade out before the edges so it never cuts a line on the ground
  g.globalCompositeOperation = "destination-in";
  const f = g.createRadialGradient(128, 128, 20, 128, 128, 122);
  f.addColorStop(0, "#000");
  f.addColorStop(1, "transparent");
  g.setTransform(1, 0, 0, 0.62, 0, 48);
  g.fillStyle = f;
  g.fillRect(0, -80, 256, 420);
  const map = new THREE.CanvasTexture(c);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: i % 3 ? "#4b5f6d" : "#8f7248", transparent: true, depthWrite: false, opacity: 0.5, fog: false }));
    m.scale.set(13 + (i % 4) * 3, 4.6 + (i % 3), 1);
    m.renderOrder = 6;
    m.userData = { x: ((i * 37) % 17) - 8.5, z: i * 8, v: 0.25 + (i % 5) * 0.07, o: 0.3 + (i % 3) * 0.12 };
    scene.add(m);
    mist.push(m);
  }
  return mist;
}

/* ---- the last pass: lens, colour, vignette and grain ---- */
export function makeFilm(hour) {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, hour, soft: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, hour, soft; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - .5; float r2 = dot(d, d);
        vec3 c = vec3(texture2D(tDiffuse, vUv - d * r2 * .005).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * r2 * .005).b);
        float l = dot(c, vec3(.299,.587,.114));
        c = mix(c, c * vec3(.93,1.0,1.06) + vec3(.0,.005,.011), (1. - smoothstep(0., .5, l)) * (1. - hour));
        c = mix(vec3(l), c, 1.13); c = c * 1.04 - .012;
        c *= 1. - smoothstep(.16, .62, r2) * .46;
        c += (h(vUv * 917. + fract(time) * 61.) - .5) * .034;
        c *= 1. - soft;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
}
