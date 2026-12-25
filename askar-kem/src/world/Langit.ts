// Sky dome with drifting clouds, stars and lightning; also lights the world (environment map) from the same sky.
import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3, type WebGLRenderer, type WebGLRenderTarget } from 'three';
export class Langit {
  readonly u = { uTop: { value: new Color() }, uHor: { value: new Color() }, uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color() }, uStars: { value: 0 }, uT: { value: 0 }, uCloud: { value: 0.45 }, uDay: { value: 1 }, uFlash: { value: 0 }, uGnd: { value: new Color(0x55653a) } };
  readonly mesh: Mesh; private env = new Scene(); private rt: WebGLRenderTarget | null = null; private pm: PMREMGenerator | null = null; private wait = 0;
  constructor(scene: Scene) {
    const mat = new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol, uGnd; uniform float uStars, uT, uCloud, uDay, uFlash; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
        void main(){
          vec3 d = normalize(vP); float y = max(d.y, 0.0); vec3 sd = normalize(uSun);
          vec3 col = mix(uHor, uTop, pow(y, 0.48)); float s = max(dot(d, sd), 0.0);
          col += uSunCol * (smoothstep(0.99985, 0.99995, s) * 14.0 + pow(s, 900.0) * 1.2 + pow(s, 10.0) * 0.22) * (1.0 - 0.9 * smoothstep(0.7, 1.0, uCloud));
          col += vec3(step(0.9975, h(floor(d * 300.0))) * uStars * smoothstep(0.05, 0.3, y)) * (1.0 - uCloud);
          if (d.y > 0.015) { // flat cloud layer, lit from the sun side
            vec2 p = d.xz / (d.y + 0.09) * 1.15 + vec2(uT * 0.006, uT * 0.0025); float c = fbm(p + fbm(p * 0.6) * 0.7);
            float lo = 0.70 - uCloud * 0.50; float a = smoothstep(lo, lo + 0.20, c) * smoothstep(0.015, 0.16, d.y);
            float sh = fbm(p + sd.xz * 0.16 + 0.03) - c; float lit = clamp(0.72 - sh * 2.4 - (c - lo) * 0.85, 0.0, 1.0);
            vec3 dark = mix(uHor * 0.62, vec3(0.30, 0.33, 0.37) * uDay, 0.6 * uCloud), light = mix(uHor, vec3(1.0), 0.75) * uDay + uSunCol * 0.35 + uTop * 0.1;
            col = mix(col, mix(dark, light, lit * (1.0 - 0.55 * smoothstep(0.75, 1.0, uCloud))), a * 0.94);
          }
          col += vec3(0.75, 0.8, 1.0) * uFlash * (0.4 + 0.6 * fbm(d.xz * 3.0));
          if (d.y < 0.0) col = mix(uHor, uGnd * (0.12 + 0.75 * uDay), min(1.0, -d.y * 6.0));
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.mesh = new Mesh(new SphereGeometry(2400, 48, 24), mat); this.mesh.frustumCulled = false; scene.add(this.mesh); this.env.add(new Mesh(new SphereGeometry(50, 32, 16), mat));
  }
  /** re-light the world from the present sky; cheap, so once every few seconds */
  segar(r: WebGLRenderer, scene: Scene, dt: number, now = false): void {
    if (!now && (this.wait -= dt) > 0) return; this.wait = 6; this.pm ??= new PMREMGenerator(r); const f = this.u.uFlash.value; this.u.uFlash.value = 0; const rt = this.pm.fromScene(this.env, 0.03, 0.1, 100); this.u.uFlash.value = f;
    scene.environment = rt.texture; this.rt?.dispose(); this.rt = rt;
  }
}
