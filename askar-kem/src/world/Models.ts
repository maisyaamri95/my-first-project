// The Blender-made models (blender/*.py). They ship inside the script as base64, so nothing extra is fetched at run time.
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, Vector2, type Texture } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fabricNormal, loadTekstur, tekstur, vehCamoTex } from './Textures';
import { bahan, type BahanId } from './Bahan';
import { MeshoptDecoder } from '../lib/meshopt.js';
import { loadOrang } from '../player/Orang';

const store = new Map<string, Group>();
export type ModelId = string;

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
/** tile size in metres of each tiled texture on the Blender buildings (their UVs are 0.28 per metre) */
const UBIN: Partial<Record<BahanId, number>> = { dinding: 3, simen: 2.5, bata: 0.9, genting: 2.4, zink: 1.1, jubin: 1.2, kayu: 0.9, paver: 1.2 };
let shared: Record<string, MeshStandardMaterial> | null = null;
function mats(): Record<string, MeshStandardMaterial> {
  if (shared) return shared;
  const c = vehCamoTex().clone(); c.needsUpdate = true; c.repeat.set(1, 1);
  return shared = {
    camo: std({ map: c, vertexColors: true, roughness: 0.72, metalness: 0.12 }),
    solid: std({ vertexColors: true, roughness: 0.55, metalness: 0.18 }),
    glass: std({ color: 0x16242b, roughness: 0.07, metalness: 0.6, envMapIntensity: 1.6 }),
    kain: std({ vertexColors: true, normalMap: fabricNormal(), normalScale: new Vector2(0.5, 0.5), roughness: 0.9, side: DoubleSide }),
    papan: std({ color: 0x24382c, roughness: 0.6 }),
    batang: std({ vertexColors: true, map: tekstur('kulit'), normalMap: tekstur('kulit_n'), roughness: 0.95 }),
    ...Object.fromEntries(Object.entries(UBIN).map(([k, m]) => { const n = 1 / 0.28; return [k, bahan(k as BahanId, n, n, m, 0xffffff, { vc: true })]; })),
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
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), all = Object.entries(files); let n = 0;
  await Promise.all(all.map(async ([path, url]) => {
    const bin = atob(url.slice(url.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const g = await loader.parseAsync(buf.buffer, '');
    // glTF counts texture rows from the top, the game's pictures from the bottom
    const done = new Set<object>(); g.scene.traverse(o => { const uv = (o as Mesh).geometry?.attributes.uv; if (uv && !done.has(uv)) { done.add(uv); for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); } });
    store.set(path.split('/').pop()!.replace('.glb', ''), g.scene);
    progress(++n / all.length);
  }));
}

let setMuat: Promise<void> | null = null, setSiap = false;
/** true once the models only scene sets use are in memory */
export const setSiapKah = (): boolean => setSiap;
/** loads the set-only models once (retried if it fails); the first scene waits for it */
export function muatSet(): Promise<void> {
  if (!setMuat) setMuat = (async () => {
    try {
      const data = await import('./ModelData');
      const files = Object.fromEntries(await Promise.all(Object.entries(data.MODEL_SET).map(async ([k, f]) => [k, await f()] as const)));
      await loadModelsFrom(files, () => { /* quiet: the scene shows its own notice */ }); setSiap = true;
    } catch (e) { setMuat = null; throw e; }
  })();
  return setMuat;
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

/** puts a picture on sign board i of a model */
export function papan(g: Object3D, i: number, map: Texture, glow = 0.12): void {
  const m = new MeshStandardMaterial({ map, roughness: 0.55, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow }); part(g, 'papan_' + i)?.traverse(o => { if ((o as Mesh).isMesh) (o as Mesh).material = m; });
}
/** many copies of one model, one draw call per material */
export function banyak(id: ModelId, at: Matrix4[], paint?: number, shadow = true): Group {
  const src = model(id, paint), out = new Group(), m = new Matrix4(); src.updateMatrixWorld(true);
  src.traverse(o => {
    const k = o as Mesh; if (!k.isMesh) return; const im = new InstancedMesh(k.geometry, k.material, at.length);
    at.forEach((a, i) => im.setMatrixAt(i, m.multiplyMatrices(a, k.matrixWorld))); im.castShadow = shadow && k.castShadow; im.receiveShadow = true; im.computeBoundingSphere(); out.add(im);
  });
  return out;
}
export const letak = (x: number, z: number, ry = 0, s = 1, y = 0): Matrix4 => new Matrix4().makeRotationY(ry).scale({ x: s, y: s, z: s } as never).setPosition(x, y, z);
/** the raw meshes of a tree model, by material name */
export function mentah(id: string): Record<string, Mesh> { const r: Record<string, Mesh> = {}; const g = store.get(id); if (!g) throw new Error('model ' + id); g.updateMatrixWorld(true); g.traverse(o => { const m = o as Mesh; if (m.isMesh) r[(m.material as MeshStandardMaterial).name.split('.')[0]] = m; }); return r; }
