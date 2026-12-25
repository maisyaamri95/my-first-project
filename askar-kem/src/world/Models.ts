// The Blender-made models (blender/*.py). They ship inside the script as base64, so nothing extra is fetched at run time.
import { Color, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadTekstur, vehCamoTex } from './Textures';
import { loadOrang } from '../player/Orang';

const store = new Map<string, Group>();
export type ModelId = 'ambulans' | 'bot' | 'grenad' | 'heli' | 'kebal' | 'lori' | 'menara' | 'meriam' | 'mortar' | 'roket' | 'senapang' | 'trek' | 'x4' | 'x8' | 'kapcai' | 'skuter' | 'kereta';

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
let shared: Record<string, MeshStandardMaterial> | null = null;
function mats(): Record<string, MeshStandardMaterial> {
  if (shared) return shared;
  const c = vehCamoTex().clone(); c.needsUpdate = true; c.repeat.set(1, 1);
  return shared = {
    camo: std({ map: c, vertexColors: true, roughness: 0.72, metalness: 0.12 }),
    solid: std({ vertexColors: true, roughness: 0.55, metalness: 0.18 }),
    glass: std({ color: 0x16242b, roughness: 0.07, metalness: 0.6, envMapIntensity: 1.6 }),
    lamp: std({ color: 0xfff6dd, emissive: 0xffeec0, emissiveIntensity: 0.6, roughness: 0.2 }),
  };
}
const paints = new Map<number, MeshStandardMaterial>();
const paintOf = (c: number) => { let m = paints.get(c); if (!m) paints.set(c, m = std({ color: new Color(c), vertexColors: true, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.4 })); return m; };

/** decode and parse every model; progress goes 0..1 */
export async function loadModels(progress: (k: number) => void): Promise<void> {
  const data = await import('./ModelData'); progress(0.15);
  let a = 0, b = 0, c = 0; const step = () => progress(0.15 + 0.35 * a + 0.3 * b + 0.2 * c);
  await Promise.all([loadModelsFrom(data.MODELS, k => { a = k; step(); }), loadOrang(data.ORANG, k => { b = k; step(); }), loadTekstur(data.TEKSTUR, k => { c = k; step(); })]);
}
async function loadModelsFrom(files: Record<string, string>, progress: (k: number) => void): Promise<void> {
  const loader = new GLTFLoader(), all = Object.entries(files); let n = 0;
  await Promise.all(all.map(async ([path, url]) => {
    const bin = atob(url.slice(url.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const g = await loader.parseAsync(buf.buffer, '');
    store.set(path.split('/').pop()!.replace('.glb', ''), g.scene);
    progress(++n / all.length);
  }));
}

/** a fresh copy (geometry shared). paint = colour of the `cat` parts */
export function model(id: ModelId, paint = 0xb3221c): Group {
  const src = store.get(id); if (!src) throw new Error('model ' + id);
  const g = src.clone(true), M = mats();
  g.traverse(o => {
    const m = o as Mesh; if (!m.isMesh) return;
    const nm = (m.material as MeshStandardMaterial).name.split('.')[0];
    m.material = nm === 'cat' ? paintOf(paint) : M[nm] ?? M.solid;
    m.castShadow = nm !== 'lamp'; m.receiveShadow = true;
  });
  return g;
}
export const part = (g: Object3D, name: string): Object3D | undefined => g.getObjectByName(name);
/** the wheels of a model, ready to spin */
export function wheelsOf(g: Object3D): Object3D[] { const w: Object3D[] = []; g.traverse(o => { if (/^roda_\d_[kn]$/.test(o.name)) w.push(o); }); return w; }
