// Shrinks the Blender GLBs (weld, 16-bit positions, 8-bit normals and colours) into src/assets/models.
//   node blender/pack.mjs <raw dir>      needs: npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, quantize, weld } from '@gltf-transform/functions';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
const src = process.argv[2], out = new URL('../src/assets/models/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
let total = 0;
for (const f of readdirSync(src).filter(f => f.endsWith('.glb'))) {
  const d = await io.read(`${src}/${f}`);
  // keep every pivot: the mesh moves to a child node, so quantisation cannot shift the named node
  for (const n of d.getRoot().listNodes()) if (n.getMesh()) { const m = n.getMesh(); n.setMesh(null).addChild(d.createNode(n.getName() + '_m').setMesh(m)); }
  await d.transform(dedup(), weld(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8, quantizationVolume: 'mesh' }));
  await io.write(out + f, d); const n = statSync(out + f).size; total += n; console.log(f, (n / 1024).toFixed(0) + ' KB');
}
console.log('total', (total / 1024).toFixed(0), 'KB');
