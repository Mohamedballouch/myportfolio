// The lens between the city and the screen. It reads how far away everything is, and uses that for three things:
// soft shadow where surfaces meet, a shallow focus for the film shots, and the machine's view of the street.
import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const DEPTH = `
uniform sampler2D tDepth; uniform vec2 proj; uniform float near, far;
float Z(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
vec3 P(vec2 uv){ float z = Z(uv); return vec3((uv * 2. - 1.) * proj * z, -z); }`;
const quad = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false });

export class Lens extends Pass {
  constructor(cam) {
    super();
    this.cam = cam;
    this.shade = 1; // how strong the soft shadow is; 0 leaves it out
    this.blur = 0; // how shallow the focus is
    this.focus = 5;
    this.scan = 0; // the machine's view, 0 to 1
    const eye = { tDepth: { value: null }, proj: { value: new THREE.Vector2() }, near: { value: cam.near }, far: { value: cam.far } };
    const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = half();
    this.b = half();
    this.ao = quad({ ...eye, px: { value: new THREE.Vector2() } }, `${DEPTH} uniform vec2 px; varying vec2 vUv;
      void main(){
        vec3 p = P(vUv); float z = -p.z;
        if (z > 85.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
        vec3 r = P(vUv + vec2(px.x, 0.)), l = P(vUv - vec2(px.x, 0.)), u = P(vUv + vec2(0., px.y)), d = P(vUv - vec2(0., px.y));
        vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
        vec3 n = normalize(cross(dx, dy));
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
        float R = 1.15, rad = min(.22, R / (proj.y * z) * .5), occ = 0.;
        for (int i = 0; i < TAPS; i++) {
          float k = (float(i) + .5) / float(TAPS), a = spin + float(i) * 2.39996;
          vec3 q = P(vUv + vec2(cos(a) * proj.y / proj.x, sin(a)) * k * rad) - p;
          float dd = dot(q, q);
          occ += max(0., dot(q, n) - .012 - .0016 * z) / (dd + .03) * smoothstep(R * R * 1.7, R * R * .3, dd);
        }
        gl_FragColor = vec4(clamp(1. - occ * .62 / float(TAPS), 0., 1.), z, 0., 1.);
      }`, { TAPS: 12 });
    this.smooth = quad({ map: { value: null }, dir: { value: new THREE.Vector2() } }, `uniform sampler2D map; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec4 c = texture2D(map, vUv); float s = c.r, w = 1.;
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(map, vUv + dir * float(i)); float k = exp(-abs(q.g - c.g) * 9. / (1. + c.g * .12)) * (1. - abs(float(i)) * .2); s += q.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0., 1.); }`);
    this.mix = quad(
      {
        ...eye,
        tDiffuse: { value: null }, tShade: { value: null }, shade: { value: 1 }, focus: { value: 5 }, blur: { value: 0 }, px: { value: new THREE.Vector2() },
        scan: { value: 0 }, reach: { value: 0 }, sensor: { value: new THREE.Vector3() }, toWorld: { value: new THREE.Matrix4() },
      },
      `${DEPTH} uniform sampler2D tDiffuse, tShade; uniform float shade, focus, blur, scan, reach; uniform vec2 px; uniform vec3 sensor; uniform mat4 toWorld; varying vec2 vUv;
      vec3 at(vec2 uv){ vec3 c = min(texture2D(tDiffuse, uv).rgb, vec3(14.));
        #ifdef SHADE
        vec2 s = texture2D(tShade, uv).rg; float l = dot(c, vec3(.3,.59,.11));
        c *= mix(1., s.r, shade * (1. - smoothstep(.7, 2.4, l) * .8) * smoothstep(80., 40., s.g));
        #endif
        return c; }
      float coc(float z){ return clamp(abs(z - focus) / z * blur, 0., 1.); }
      vec3 heat(float k){ return mix(mix(vec3(1.,.82,.25), vec3(.10,.95,.80), smoothstep(0., .34, k)), vec3(.38,.30,1.), smoothstep(.34, 1., k)); }
      void main(){
        vec3 c = at(vUv);
        #ifdef FOCUS
        float z0 = Z(vUv), c0 = coc(z0), n = 1., turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
        for (int i = 1; i < 34; i++) {
          float a = float(i) * 2.39996 + turn, r = sqrt(float(i) / 34.);
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px * BOKEH;
          float z = Z(uv), k = coc(z); if (z > z0) k = min(k, c0 * 2.);
          float m = smoothstep(r - .08, r + .08, k);
          c += mix(c / n, at(uv), m); n += 1.;
        }
        c /= n;
        #endif
        #ifdef SCAN
        // rings of points thrown out from the detective, the way a laser scanner measures a street
        vec3 v = P(vUv), w = (toWorld * vec4(v, 1.)).xyz, q = w - sensor; float flat2 = length(q.xz), d = length(q);
        float ring = atan(q.y, flat2) * 74., sweep = atan(q.x, q.z) * 150.;
        vec2 f = abs(fract(vec2(sweep, ring)) - .5), e = fwidth(vec2(sweep, ring));
        float thin = clamp(1. - max(e.x, e.y) * .9, 0., 1.);
        float dotp = (1. - smoothstep(.24 - e.x, .24 + e.x, f.x)) * (1. - smoothstep(.19 - e.y, .19 + e.y, f.y));
        dotp = mix(.16, dotp, thin);
        float sky = step(400., -v.z), edge = exp(-abs(d - reach) * .55), seen = smoothstep(reach + .4, reach - .4, d);
        float l = dot(c, vec3(.3,.59,.11));
        vec3 m = vec3(.004,.010,.022) + heat(clamp(d / 46., 0., 1.)) * dotp * (.30 + min(l, 1.4) * .75) * exp(-d * .012) * (1. - sky) + c * .05;
        c = mix(c, m, scan * mix(seen, 1., sky) * smoothstep(.62, .95, max(length(q.xz), abs(q.y) - 1.35))) + heat(.3) * edge * scan * (1. - sky) * .5;
        #endif
        gl_FragColor = vec4(c, 1.);
      }`,
      { BOKEH: "15." },
    );
    this.fs = new FullScreenQuad();
  }
  setSize(w, h) {
    const q = [Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))];
    this.a.setSize(...q);
    this.b.setSize(...q);
    this.ao.uniforms.px.value.set(1 / w, 1 / h);
    this.mix.uniforms.px.value.set(1 / w, 1 / h);
    this.mix.defines.BOKEH = `${Math.max(5, h / 62).toFixed(1)}`;
    this.mix.needsUpdate = true;
    this.step = q;
  }
  // some effects are left out of the shader altogether when they are not used
  want(name, on) {
    if (Boolean(this.mix.defines[name]) === on) return;
    if (on) this.mix.defines[name] = 1;
    else delete this.mix.defines[name];
    this.mix.needsUpdate = true;
  }
  pass(renderer, material, target) {
    this.fs.material = material;
    renderer.setRenderTarget(target);
    this.fs.render(renderer);
  }
  render(renderer, out, from) {
    const cam = this.cam;
    const u = this.mix.uniforms;
    this.ao.uniforms.tDepth.value = u.tDepth.value = from.depthTexture;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    u.proj.value.set(t * cam.aspect, t);
    this.want("SHADE", this.shade > 0);
    this.want("FOCUS", this.blur > 0.02);
    this.want("SCAN", this.scan > 0.001);
    if (this.shade > 0) {
      this.pass(renderer, this.ao, this.a);
      const s = this.smooth.uniforms;
      s.map.value = this.a.texture;
      s.dir.value.set(1 / this.step[0], 0);
      this.pass(renderer, this.smooth, this.b);
      s.map.value = this.b.texture;
      s.dir.value.set(0, 1 / this.step[1]);
      this.pass(renderer, this.smooth, this.a);
    }
    u.tDiffuse.value = from.texture;
    u.tShade.value = this.a.texture;
    u.shade.value = this.shade;
    u.focus.value = this.focus;
    u.blur.value = this.blur;
    u.scan.value = this.scan;
    u.toWorld.value.copy(cam.matrixWorld);
    this.pass(renderer, this.mix, this.renderToScreen ? null : out);
  }
}
