// Shared PBR materials made from the tiled textures in src/assets/tekstur, and the wet-ground effect.
import { Color, MeshStandardMaterial, Vector2, type WebGLProgramParametersWithUniforms } from 'three';
import { tekstur } from './Textures';

/** 0 = dry, 1 = soaked; written by the weather */
export const basah = { value: 0 };
export const masa = { value: 0 };
export type BahanId = 'dinding' | 'simen' | 'bata' | 'genting' | 'zink' | 'jubin' | 'kayu' | 'asfalt' | 'paver' | 'rumput' | 'tanah' | 'hutan' | 'kulit' | 'pasir' | 'cat';
const NS: Partial<Record<BahanId, number>> = { dinding: 0.45, simen: 0.6, asfalt: 0.7, rumput: 0.8, jubin: 0.6, cat: 0.35, pasir: 0.7 };
const METAL: Partial<Record<BahanId, number>> = { zink: 0.55 };
const cache = new Map<string, MeshStandardMaterial>();

/** makes a ground material darker and shinier in the rain, with puddles in the hollows */
export function wet(m: MeshStandardMaterial, puddle = 0.5, lusuh = 0): MeshStandardMaterial {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev.call(m, sh, r); sh.uniforms.uWet = basah; sh.uniforms.uT = masa; sh.uniforms.uLusuh = { value: lusuh };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWetP = (modelMatrix * wq).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uWet; uniform float uT; uniform float uLusuh; varying vec3 vWetP;
      float wh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }
      float wPud(){ return uWet * smoothstep(0.62 - ${(puddle * 0.22).toFixed(3)} * uWet, 0.72, wn(vWetP.xz * 0.35) * 0.65 + wn(vWetP.xz * 1.3) * 0.35) * ${puddle > 0 ? '1.0' : '0.0'}; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat pud = wPud(); roughnessFactor = mix(roughnessFactor, mix(roughnessFactor * 0.45, 0.04, pud), uWet);')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uLusuh > 0.0) { // years of sun, tyres and rain: bleached and darker areas, repair patches, dust, fine cracks and oil stains
          vec2 lp = vWetP.xz; float a = wn(lp * 0.07) * 0.6 + wn(lp * 0.31 + 5.0) * 0.4, dekat = 1.0 - smoothstep(6.0, 17.0, length(vViewPosition));
          vec3 lk = vec3(1.62, 1.52, 1.40) * (0.74 + 0.52 * a);
          vec2 pc = floor(lp / vec2(5.3, 3.7)), pf = fract(lp / vec2(5.3, 3.7)); float ph = wh(pc + 3.0); if (ph > 0.9) { vec2 e = smoothstep(vec2(0.10), vec2(0.115), pf) * smoothstep(vec2(0.10), vec2(0.115), 1.0 - pf); lk *= 1.0 - 0.26 * e.x * e.y; }
          lk = mix(lk, vec3(2.35, 2.05, 1.62), 0.42 * smoothstep(0.6, 0.88, wn(lp * 0.16 + 40.0) * 0.6 + wn(lp * 0.9 + 11.0) * 0.4));
          vec2 cq = lp + vec2(wn(lp * 3.1), wn(lp * 3.1 + 17.0)) * 0.55 + vec2(wn(lp * 11.0), wn(lp * 11.0 + 9.0)) * 0.10; float rt = min(abs(wn(cq * 0.62) - 0.5), abs(wn(cq * 1.05 + 27.0) - 0.5) * 1.5), rk = (1.0 - smoothstep(0.0012, 0.0065, rt)) * smoothstep(0.55, 0.72, wn(lp * 0.13 + 70.0) * 0.75 + wn(lp * 0.8) * 0.25); lk *= 1.0 - 0.42 * rk * dekat;
          lk *= 1.0 - 0.2 * smoothstep(0.76, 0.95, wn(lp * 1.7 + 23.0));
          diffuseColor.rgb *= mix(vec3(1.0), lk, uLusuh);
        }
        diffuseColor.rgb *= 1.0 - 0.42 * uWet;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float pd = wPud(); if (pd > 0.01) { vec2 cp = floor(vWetP.xz * 5.0), fp = fract(vWetP.xz * 5.0) - 0.5; float ph = fract(uT * 1.4 + wh(cp)); float d = length(fp); float ring = sin((d - ph * 0.6) * 40.0) * smoothstep(0.08, 0.0, abs(d - ph * 0.5)) * (1.0 - ph);
          vec3 up = normalize((viewMatrix * vec4(fp.x * ring * 0.8, 1.0, fp.y * ring * 0.8, 0.0)).xyz); normal = normalize(mix(normal, up, pd)); } }`);
  };
  m.customProgramCacheKey = () => 'wet' + puddle + (m.userData.key ?? '');
  return m;
}
/** a tiled material: `m` = the size of one texture tile in metres; UVs are 0..1 over w x d metres */
export function bahan(id: BahanId, w: number, d: number, m: number, color = 0xffffff, opt: { wet?: number; rough?: number; vc?: boolean } = {}): MeshStandardMaterial {
  const key = [id, w, d, m, color, opt.wet, opt.rough, opt.vc].join(); const c = cache.get(key); if (c) return c;
  const rep: [number, number] = [w / m, d / m], ns = NS[id] ?? 1;
  const mat = new MeshStandardMaterial({ map: tekstur(id, rep), normalMap: tekstur(id + '_n', rep), normalScale: new Vector2(ns, ns), roughnessMap: tekstur(id + '_r', rep), roughness: opt.rough ?? 1, metalness: METAL[id] ?? 0, color: new Color(color), vertexColors: !!opt.vc });
  if (opt.wet !== undefined) wet(mat, opt.wet, id === 'asfalt' ? 1 : id === 'simen' || id === 'paver' ? 0.16 : 0);
  cache.set(key, mat); return mat;
}
