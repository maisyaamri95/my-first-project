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
export function wet(m: MeshStandardMaterial, puddle = 0.5): MeshStandardMaterial {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev.call(m, sh, r); sh.uniforms.uWet = basah; sh.uniforms.uT = masa;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWetP = (modelMatrix * wq).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uWet; uniform float uT; varying vec3 vWetP;
      float wh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
      float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }
      float wPud(){ return uWet * smoothstep(0.62 - ${(puddle * 0.22).toFixed(3)} * uWet, 0.72, wn(vWetP.xz * 0.35) * 0.65 + wn(vWetP.xz * 1.3) * 0.35) * ${puddle > 0 ? '1.0' : '0.0'}; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat pud = wPud(); roughnessFactor = mix(roughnessFactor, mix(roughnessFactor * 0.45, 0.04, pud), uWet);')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 1.0 - 0.42 * uWet;')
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
  if (opt.wet !== undefined) wet(mat, opt.wet);
  cache.set(key, mat); return mat;
}
