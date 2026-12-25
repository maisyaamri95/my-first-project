// Shrinks the Blender GLBs (weld, 16-bit positions, 8-bit normals and colours) into src/assets/models.
//   node blender/pack.mjs <raw dir> [more raw dirs]      needs: npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
const out = new URL('../src/assets/models/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await MeshoptEncoder.ready;
const TILED = /^(dinding|simen|bata|genting|zink|jubin|kayu|paver|kain|papan|camo|batang|daun)/; // only these carry a texture
let total = 0;
for (const src of process.argv.slice(2)) for (const f of readdirSync(src).filter(f => f.endsWith('.glb'))) {
  const d = await io.read(`${src}/${f}`);
  // keep every pivot: the mesh moves to a child node, so quantisation cannot shift the named node
  for (const n of d.getRoot().listNodes()) if (n.getMesh()) { const m = n.getMesh(); n.setMesh(null).addChild(d.createNode(n.getName() + '_m').setMesh(m)); }
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (!TILED.test(p.getMaterial()?.getName() ?? '')) p.setAttribute('TEXCOORD_0', null);
  await d.transform(dedup({ propertyTypes: ['Accessor', 'Mesh', 'Texture'] }), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, quantizeColor: 8, quantizationVolume: 'mesh' }));
  await io.write(out + f, d); const n = statSync(out + f).size; total += n; console.log(f, (n / 1024).toFixed(0) + ' KB');
}
console.log('total', (total / 1024).toFixed(0), 'KB');
