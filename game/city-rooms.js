// What is behind the glass. Every window looks into a room that is not really there: the shader follows your line of
// sight to the walls, the floor, the lamp and whoever is home, so rooms shift as you walk past.
import * as THREE from "three";

export const ROOM = { dark: 0, home: 1, office: 2, hall: 3, cafe: 4, pharmacy: 5, grocer: 6, cinema: 7 };

const GLSL = `
uniform float roomTime; uniform sampler2D shopMap; varying vec2 vPane; varying vec3 vRoom; varying vec3 vW; varying vec3 vWN;
float h1(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0., 1.)) - r; }
float person(vec2 p, float turn){
  p.x /= mix(1., .72, turn);
  float d = length((p - vec2(turn * .02, 1.615)) * vec2(1., .82)) - .098;
  d = min(d, length((p - vec2(-turn * .03, 1.66)) * vec2(1., .9)) - .108);
  d = min(d, cap(p, vec2(0., 1.5), vec2(0., 1.4), .052));
  d = min(d, cap(p, vec2(-.115, 1.345), vec2(.115, 1.345), .07));
  d = min(d, cap(p, vec2(0., 1.24), vec2(0., .98), .158));
  d = min(d, cap(p, vec2(-.19, 1.31), vec2(-.205, 1.02), .046)); d = min(d, cap(p, vec2(.19, 1.31), vec2(.225, 1.06), .046));
  d = min(d, cap(p, vec2(.225, 1.06), vec2(.10, 1.12 + .1 * turn), .038));
  d = min(d, cap(p, vec2(-.07, .9), vec2(-.075, .05), .088)); d = min(d, cap(p, vec2(.07, .9), vec2(.085, .05), .088));
  return 1. - smoothstep(-.02, .02, d);
}
vec3 wallTone(float s){ return s < .2 ? vec3(.80,.66,.42) : s < .4 ? vec3(.62,.70,.58) : s < .6 ? vec3(.86,.78,.64) : s < .8 ? vec3(.74,.46,.34) : vec3(.48,.60,.68); }
vec3 roomLight(vec2 u, vec2 size, vec3 d, float kind, float s){
  bool shop = kind > 3.5; bool office = kind > 1.5 && kind < 2.5;
  float rw = shop ? size.x + .5 : max(size.x * 1.7, 3.1), rh = shop ? 3.2 : max(2.9, size.y + 1.), depth = shop ? 4.2 : office ? 5. : 3.4;
  vec3 o = vec3(rw * .5 + (u.x - .5) * size.x, (shop ? .72 : size.y > 2.4 ? .1 : .85) + u.y * size.y, 0.);
  vec3 t3 = vec3((d.x > 0. ? rw - o.x : -o.x) / d.x, (d.y > 0. ? rh - o.y : -o.y) / d.y, depth / max(d.z, 1e-3));
  float t = min(t3.x, min(t3.y, t3.z)); vec3 p = o + d * t;
  vec3 lamp = vec3(rw * (.32 + .36 * h1(s + 2.)), rh - .62, 1.7);
  vec3 glow = office ? vec3(.86,.95,.92) : kind > 4.5 && kind < 5.5 ? vec3(.82,1.,.86) : mix(vec3(1.,.70,.36), vec3(1.,.82,.56), h1(s + 5.));
  bool tv = kind > .5 && kind < 1.5 && h1(s + 9.) > .84;
  float beat = 1.; if (tv) { beat = .45 + .55 * h1(floor(roomTime * 5. + s * 50.)); glow = vec3(.42,.66,1.); lamp = vec3(rw * .5, 1.1, 2.6); }
  vec3 tone = wallTone(h1(s + 1.)); vec3 c;
  float near2;
  if (t == t3.z) {
    if (shop) { float row = kind - 4.; c = textureLod(shopMap, vec2(p.x / rw, 1. - (row + 1.) * .25 + clamp(p.y / rh, .02, .98) * .25), clamp(log2(length(vW - cameraPosition) / 5.), 0., 4.)).rgb * (kind > 4.5 && kind < 5.5 ? .5 : .95); }
    else {
      c = tone;
      // a door, two pictures, a band of tiles
      vec2 q = p.xy - vec2(rw * (.2 + .6 * h1(s + 3.)), 0.); if (abs(q.x) < .42 && q.y < 2.05) c = vec3(.20,.11,.07) + .1 * step(.34, abs(q.x));
      vec2 f = abs(p.xy - vec2(rw * (.25 + .5 * h1(s + 4.)), 1.75)) - vec2(.28, .36); if (max(f.x, f.y) < 0.) c = max(f.x, f.y) > -.05 ? vec3(.30,.18,.08) : mix(vec3(.2,.4,.42), vec3(.85,.6,.3), h1(s + floor(p.y * 5.)));
      if (p.y < .5 && !office) c = mix(vec3(.10,.42,.44), vec3(.85,.80,.66), step(.5, fract(p.x * 4. + floor(p.y * 8.) * .5)));
    }
  } else if (t == t3.y) {
    if (d.y > 0.) { c = vec3(.84,.80,.72); if (office) c = mix(c * .6, vec3(1.7), step(abs(fract(p.z * .55) - .5), .1) * step(.12, abs(p.x - rw * .5))); }
    else c = office ? vec3(.22,.25,.27) : mix(vec3(.42,.25,.14), vec3(.72,.62,.46), shop || h1(s + 6.) > .5 ? step(.5, fract((floor(p.x * 2.2) + floor(p.z * 2.2)) * .5)) : .25 + .2 * step(.1, fract(p.x * 5.)));
  } else c = (shop ? tone * vec3(.9,.8,.7) : tone) * .82;
  vec3 L = lamp - p; float lit = 1.15 / (.55 + dot(L, L) * .42);
  if (shop) { float rowx = abs(fract(p.x / 1.7) - .5) * 1.7; lit = .30 + .62 / (.6 + rowx * rowx + (rh - .7 - p.y) * (rh - .7 - p.y) * .55); }
  if (office) lit = .46 + .24 * smoothstep(0., 2.8, p.y);
  // corners gather shade
  vec3 b = min(p, vec3(rw, rh, depth) - p); float corner = smoothstep(0., .5, b.x) * .35 + smoothstep(0., .5, b.y) * .35 + .3; if (t != t3.z) corner = .6 + .4 * smoothstep(0., .7, depth - p.z);
  c *= glow * lit * corner * beat;
  // furniture and people stand between you and the back wall
  float tz = 2.5 / max(d.z, 1e-3); vec3 q = o + d * tz;
  if (tz < t) {
    if (shop && q.y < 1.02) c = (kind > 5.5 && kind < 6.5 ? vec3(.40,.20,.09) : vec3(.34,.20,.12)) * glow * (.55 + .5 * smoothstep(0., 1., q.y)) * (.85 + .15 * step(.06, fract(q.x * 1.4)));
    if (office && q.y < .78 && q.y > .70) c = vec3(.5,.42,.32);
    if (office && abs(fract(q.x * .62) - .5) < .22 && q.y > .9 && q.y < 1.32) c = vec3(.50,.82,.95) * (.7 + .3 * h1(floor(q.x * .62) + floor(q.y * 26.) + s));
  }
  int crowd = shop ? 4 : 1;
  for (int i = 0; i < crowd; i++) {
    float k = float(i), z = shop ? 1.1 + h1(s + k * 3. + 11.) * 1.2 : 1.5; if (!shop && h1(s + 12.) > .42) break; if (kind > 2.5 && kind < 3.5) break;
    float tp = z / max(d.z, 1e-3); if (tp > t) continue; vec3 w = o + d * tp;
    float x = shop ? rw * (k + .5 + (h1(s + k + 13.) - .5) * .7) / 4. : rw * (.35 + .3 * h1(s + 14.)) + sin(roomTime * .23 + s * 40.) * .5;
    float who = person(vec2(w.x - x - sin(roomTime * .7 + k * 2. + s * 9.) * .025, w.y / (.92 + .12 * h1(s + k + 15.))) * vec2(h1(s + k + 18.) > .5 ? 1. : -1., 1.), h1(s + k + 19.));
    vec3 cloth = w.y > 1.46 ? vec3(.24,.13,.08) : mix(vec3(.10,.13,.16), wallTone(h1(s + k + 16.)) * .55, h1(s + k + 17.));
    c = mix(c, cloth * glow * (.10 + .34 * smoothstep(.9, 1.9, w.y)) * beat, who);
  }
  // the lamp itself
  if (!tv && !office) for (int i = 0; i < 3; i++) { if (!shop && i > 0) break; vec3 l = shop ? vec3(rw * (float(i) + .5) / 3., rh - .85, 1.5) : lamp; vec3 m = l - o; float g = length(cross(m, d)); if (dot(m, d) / dot(d, d) < t + .3) c += glow * (smoothstep(.13, .10, g) * 2.6 + .035 / (g * g + .03) * .5); }
  // curtains hang just inside
  if (!shop && !office) {
    float w = h1(s + 20.) > .82 ? .5 : .10 + .2 * h1(s + 21.), e = min(u.x, 1. - u.x);
    if (e < w * (1. + .06 * sin(u.y * 5. + s * 9.)) && kind < 2.5) c = mix(wallTone(h1(s + 22.)), vec3(.95,.88,.74), .5) * glow * (.42 + .28 * sin(e * 110. + s * 20.)) * (.55 + .4 * u.y) * beat;
  }
  return c;
}`;

export function makeRooms(shopMap) {
  const u = { roomTime: { value: 0 }, shopMap: { value: shopMap }, lit: { value: 1 } };
  const m = new THREE.MeshStandardMaterial({ color: "#0b1114", vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.06, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `varying vec2 vPane; varying vec3 vRoom; varying vec3 vW; varying vec3 vWN;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vPane = uv; vRoom = color; vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL}`)
      .replace("#include <color_fragment>", `
        float kind = floor(vPane.x * .5 + .001); vec2 pu = vec2(vPane.x - kind * 2., vPane.y), size = vRoom.gb * 12.;
        vec2 ed = min(pu, 1. - pu) * size; float rim = kind > 3.5 ? .07 : .055;
        float bar = 1. - step(rim, min(ed.x, ed.y));
        if (kind > 3.5) { float n = max(1., floor(size.x / 1.9 + .5)); bar = max(bar, step(abs(fract(pu.x * n) - .5) * size.x / n, size.x / n * .5) * step(size.x / n * .5 - .035, abs(fract(pu.x * n) - .5) * size.x / n)); }
        else { bar = max(bar, step(abs(pu.x - .5) * size.x, .035)); if (size.y > 1.5) bar = max(bar, step(abs(pu.y - .68) * size.y, .025)); }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105,.095,.085), bar);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .55, bar);")
      .replace("#include <emissivemap_fragment>", `
        { vec3 N = normalize(vWN), V = normalize(vW - cameraPosition), T = normalize(cross(vec3(0.,1.,0.), N));
          vec3 d = vec3(dot(V, T), V.y, max(-dot(V, N), .02)); if (abs(d.x) < 1e-4) d.x = 1e-4; if (abs(d.y) < 1e-4) d.y = 1e-4;
          vec3 inside = kind < .5 ? vec3(.010,.014,.018) : roomLight(pu, size, d, kind, floor(vRoom.r * 256. + .5) * .37);
          totalEmissiveRadiance *= inside * (1. - bar); }`);
  };
  // washing and flags, moved by the sea wind
  const sway = (cloth) => {
    cloth.onBeforeCompile = (s) => {
      s.uniforms.roomTime = u.roomTime;
      s.vertexShader = `uniform float roomTime;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n { float hang = 1. - uv.y; vec3 at = position; transformed.x += sin(roomTime * 1.7 + at.z * 1.9 + at.y * 2.4) * .16 * hang; transformed.z += sin(roomTime * 1.3 + at.x * 2.1 + at.z) * .05 * hang; }");
    };
    return cloth;
  };
  // houses far off need no rooms, only a light here and there
  const distant = (wall) => {
    wall.onBeforeCompile = (s) => {
      s.uniforms.lit = u.lit;
      s.vertexShader = `varying vec3 vFar; varying vec3 vFarN;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vFar = (instanceMatrix * vec4(position, 1.)).xyz; vFarN = normal;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n uniform float lit; varying vec3 vFar; varying vec3 vFarN; float fh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }")
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 fq = vec2(abs(vFarN.x) > .5 ? vFar.z : vFar.x, vFar.y) / vec2(2.7, 3.1), fc = floor(fq), ff = fract(fq); float side = step(abs(vFarN.y), .5);
          float hole = side * step(.30, ff.x) * step(ff.x, .70) * step(.24, ff.y) * step(ff.y, .78);
          float home = step(.74, fh(fc + floor(vFar.xz / 14.) * 3.1));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .04, .05), hole); diffuseColor.rgb *= mix(1., .82 + .18 * step(.06, ff.y), side);`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += hole * home * lit * mix(vec3(1., .56, .22), vec3(.95, .85, .62), fh(fc + 4.)) * .62;");
    };
    return wall;
  };
  return { material: m, u, sway, distant };
}
