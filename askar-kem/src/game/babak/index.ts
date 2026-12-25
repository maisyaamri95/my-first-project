// Every scene by id. The packs are plain data; adding a scene to a pack is enough to make it playable.
import type { DefBabak } from '../Babak';
const PEK: DefBabak[][] = [];
export const BABAK: Record<string, DefBabak> = {};
for (const p of PEK) for (const d of p) { if (BABAK[d.id]) throw new Error('babak berganda ' + d.id); BABAK[d.id] = d; }
