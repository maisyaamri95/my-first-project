import { BoxGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Scene } from 'three';
import { badgeCanvas, campCanvas, emblemTex, formationCanvas } from '../ui/Emblems';
import type { Kor } from '../game/Career';

// Emblem boards around the camp: the camp crest at the gate, HQ and parade ground,
// training badges at each training area. All emblems are fictional.

const post = new MeshStandardMaterial({ color: 0xe9e1c8, roughness: 0.8 });
const frame = new MeshStandardMaterial({ color: 0x1d4d2a, roughness: 0.6 });

function board(scene: Scene, x: number, z: number, rotY: number, size: number, mat: MeshStandardMaterial, h = 1.4, aspect = 1): Group {
  const g = new Group(), H = size * aspect;
  for (const s of [-1, 1]) { const p = new Mesh(new BoxGeometry(0.14, h + H, 0.14), post); p.position.set(s * (size / 2 + 0.12), (h + H) / 2, -0.05); p.castShadow = true; g.add(p); }
  const back = new Mesh(new BoxGeometry(size + 0.2, H + 0.2, 0.08), frame); back.position.set(0, h + H / 2, -0.06); back.castShadow = true; g.add(back);
  const face = new Mesh(new PlaneGeometry(size, H), mat); face.position.set(0, h + H / 2, -0.015); g.add(face);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  scene.add(g);
  return g;
}
const emb = (key: string, make: () => HTMLCanvasElement) =>
  new MeshStandardMaterial({ map: emblemTex(key, make), transparent: true, alphaTest: 0.2, roughness: 0.6, metalness: 0.05 });

export interface Boards { setKor(k: Kor): void }

export function buildBoards(scene: Scene): Boards {
  const crest = emb('camp', () => campCanvas(512));
  board(scene, 13, 127.5, 0, 2.6, crest, 1.2);            // main gate, facing arrivals from the town
  board(scene, 45, 92.4, Math.PI, 1.8, crest);          // HQ forecourt
  board(scene, 66.5, 50, -Math.PI / 2, 2.2, crest);     // parade ground, beside the dais
  board(scene, 20, -29, 0, 1.4, emb('b:kasut', () => badgeCanvas('Lencana Kecergasan Emas', 256)));
  board(scene, -61, -23.5, 0, 1.4, emb('b:sasar', () => badgeCanvas('Lencana Penembak Tepat', 256)));
  board(scene, -7, -114.5, 0, 1.4, emb('b:halangan', () => badgeCanvas('Lencana Halangan Emas', 256)));
  board(scene, -99.5, 29, Math.PI / 2, 1.4, emb('b:kompas', () => badgeCanvas('Lencana Navigator', 256)));
  // the player's formation patch, enlarged, outside Berek A
  const fm = new MeshStandardMaterial({ transparent: true, alphaTest: 0.2, roughness: 0.6 });
  board(scene, -10.5, 36, 0, 1.1, fm, 1.4, 1.2);
  return {
    setKor(k: Kor) { fm.map = emblemTex('f:' + k, () => formationCanvas(k, 256)); fm.needsUpdate = true; },
  };
}
