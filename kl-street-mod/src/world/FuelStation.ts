import {
  BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, Scene, Vector3,
} from 'three';
import { canvas, tex } from './Textures';
import type { Box } from './MapBuilder';

// A roadside petrol station on the east side of the town apron.
// Fictional brand "MINYAK KITA" (no real company's name or colours).
export const FUEL_PRICES = { ron95: 1.99, ron97: 3.18 } as const;
export type FuelType = keyof typeof FUEL_PRICES;

export interface FuelStation {
  colliders: Box[];
  /** lanes beside the pump islands: car must stop inside one of these to refuel */
  lanes: { x: number; z: number; hw: number; hd: number }[];
  center: Vector3;
  kiosk: Vector3; // shop door, for walking customers
  inLane(x: number, z: number): boolean;
  setNight(k: number): void;
  setPumping(on: boolean): void;
}

const CX = 100, CZ = -266;

function brandTex(): HTMLCanvasElement {
  return canvas(1024, 160, c => {
    c.fillStyle = '#0d7f78'; c.fillRect(0, 0, 1024, 160);
    c.fillStyle = '#ff8a1f'; c.fillRect(0, 128, 1024, 32);
    c.fillStyle = '#ffffff'; c.font = '700 92px "Chakra Petch", sans-serif'; c.textAlign = 'center';
    c.fillText('MINYAK KITA', 512, 102);
  });
}

function priceTex(): HTMLCanvasElement {
  return canvas(256, 512, c => {
    c.fillStyle = '#0d7f78'; c.fillRect(0, 0, 256, 512);
    c.fillStyle = '#ff8a1f'; c.fillRect(0, 0, 256, 96);
    c.fillStyle = '#fff'; c.font = '700 40px "Chakra Petch", sans-serif'; c.textAlign = 'center';
    c.fillText('MINYAK', 128, 46); c.fillText('KITA', 128, 86);
    const rows: [string, string, string][] = [['RON95', FUEL_PRICES.ron95.toFixed(2), '#ffd21f'], ['RON97', FUEL_PRICES.ron97.toFixed(2), '#ff4b4b'], ['24 JAM', 'KEDAI', '#ffffff']];
    rows.forEach(([a, b, col], i) => {
      const y = 140 + i * 124;
      c.fillStyle = '#062f2c'; c.fillRect(16, y, 224, 104);
      c.fillStyle = col; c.font = '700 30px "Chakra Petch", sans-serif'; c.fillText(a, 128, y + 36);
      c.fillStyle = '#ffffff'; c.font = '700 52px "Chakra Petch", sans-serif'; c.fillText(b, 128, y + 90);
    });
  });
}

function kioskTex(): HTMLCanvasElement {
  return canvas(1024, 256, c => {
    // glass shop front with shelves
    c.fillStyle = '#1b2a2a'; c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = 'rgba(230,240,235,.9)'; c.fillRect(20 + i * 166, 20, 150, 216);
      for (let s = 0; s < 4; s++) {
        c.fillStyle = '#9aa'; c.fillRect(30 + i * 166, 60 + s * 46, 130, 4);
        for (let k = 0; k < 9; k++) {
          c.fillStyle = ['#e33', '#3a6', '#fc2', '#36c', '#f80'][(i + s + k) % 5];
          c.fillRect(34 + i * 166 + k * 14, 40 + s * 46, 10, 20);
        }
      }
    }
    c.fillStyle = '#0d7f78'; c.fillRect(430, 30, 164, 226); // door
    c.fillStyle = 'rgba(210,235,230,.85)'; c.fillRect(442, 40, 140, 216);
  });
}

export function buildFuelStation(scene: Scene): FuelStation {
  const g = new Group();
  scene.add(g);
  const white = new MeshStandardMaterial({ color: 0xd6d9d6, roughness: 0.75 });
  const teal = new MeshStandardMaterial({ color: 0x0d7f78, roughness: 0.5 });
  const orange = new MeshStandardMaterial({ color: 0xff8a1f, roughness: 0.5 });
  const concrete = new MeshStandardMaterial({ color: 0x9a9890, roughness: 0.9 });
  const dark = new MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.6 });

  // forecourt slab (lighter concrete, sits just above the apron)
  const slab = new Mesh(new PlaneGeometry(36, 30).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x8f8d86, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 }));
  slab.position.set(CX + 4, 0.005, CZ - 2); slab.receiveShadow = true; g.add(slab);

  // canopy: deck + teal/orange fascia, light panels underneath
  const canopyY = 5.4;
  const deck = new Mesh(new BoxGeometry(24, 0.5, 22), white);
  deck.position.set(CX, canopyY, CZ); deck.castShadow = true; g.add(deck);
  const brand = tex(brandTex());
  const fasciaMat = new MeshStandardMaterial({ map: brand, emissive: 0xffffff, emissiveMap: brand, emissiveIntensity: 0.25 });
  for (const [w, d, x, z, ry] of [[24, 0.2, CX, CZ + 11.1, 0], [24, 0.2, CX, CZ - 11.1, Math.PI], [22, 0.2, CX + 12.1, CZ, Math.PI / 2], [22, 0.2, CX - 12.1, CZ, -Math.PI / 2]] as number[][]) {
    const f = new Mesh(new BoxGeometry(w, 1.2, d), [teal, teal, teal, teal, fasciaMat, teal]);
    f.position.set(x, canopyY + 0.1, z); f.rotation.y = ry; g.add(f);
  }
  const panelMat = new MeshStandardMaterial({ color: 0xdfe8ea, emissive: 0xeaf4ff, emissiveIntensity: 0.3, side: DoubleSide });
  for (const px of [-6, 0, 6]) for (const pz of [-7, 0, 7]) {
    const p = new Mesh(new PlaneGeometry(2.6, 1.2).rotateX(Math.PI / 2), panelMat);
    p.position.set(CX + px, canopyY - 0.27, CZ + pz); g.add(p);
  }

  // pump islands run along x; cars pull up beside them heading +x or -x
  const islandZ = [CZ + 4, CZ - 4];
  const colliders: Box[] = [];
  const screenMat = new MeshStandardMaterial({ color: 0x103030, emissive: 0x2bffd0, emissiveIntensity: 0.6 });
  for (const iz of islandZ) {
    const isl = new Mesh(new BoxGeometry(9, 0.22, 1.6), concrete);
    isl.position.set(CX, 0.11, iz); isl.receiveShadow = true; g.add(isl);
    const kerb = new Mesh(new BoxGeometry(9.1, 0.12, 1.7), new MeshStandardMaterial({ color: 0xf4d21c, roughness: 0.7 }));
    kerb.position.set(CX, 0.06, iz); g.add(kerb);
    for (const sx of [-4.1, 4.1]) {
      const col = new Mesh(new CylinderGeometry(0.22, 0.22, canopyY, 12), white);
      col.position.set(CX + sx, canopyY / 2, iz); col.castShadow = true; g.add(col);
      const bollard = new Mesh(new CylinderGeometry(0.16, 0.16, 0.9, 10), orange);
      bollard.position.set(CX + sx * 1.08, 0.45, iz); g.add(bollard);
    }
    for (const px of [-1.9, 1.9]) {
      const pump = new Group();
      const body = new Mesh(new BoxGeometry(1.0, 1.9, 0.55), white); body.position.y = 1.17; body.castShadow = true; pump.add(body);
      const top = new Mesh(new BoxGeometry(1.04, 0.32, 0.6), teal); top.position.y = 2.26; pump.add(top);
      const band = new Mesh(new BoxGeometry(1.04, 0.14, 0.6), orange); band.position.y = 0.4; pump.add(band);
      for (const sz of [-1, 1]) {
        const scr = new Mesh(new PlaneGeometry(0.5, 0.3), screenMat); scr.position.set(0, 1.65, sz * 0.28); if (sz < 0) scr.rotation.y = Math.PI; pump.add(scr);
        for (let k = 0; k < 2; k++) {
          const noz = new Mesh(new BoxGeometry(0.1, 0.26, 0.12), [dark, orange][k]);
          noz.position.set(-0.25 + k * 0.5, 1.1, sz * 0.33); pump.add(noz);
        }
        const hose = new Mesh(new CylinderGeometry(0.03, 0.03, 0.9, 6), dark);
        hose.position.set(0.42, 0.75, sz * 0.31); pump.add(hose);
      }
      pump.position.set(CX + px, 0.22, iz); g.add(pump);
    }
    colliders.push({ minX: CX - 4.6, maxX: CX + 4.6, minZ: iz - 0.85, maxZ: iz + 0.85 });
  }
  const lanes = [CZ + 7.6, CZ, CZ - 7.6].map(z => ({ x: CX, z, hw: 4.6, hd: 1.9 }));
  // painted lane boxes
  const laneMat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const l of lanes) for (const sz of [-1, 1]) {
    const line = new Mesh(new PlaneGeometry(l.hw * 2, 0.12).rotateX(-Math.PI / 2), laneMat);
    line.position.set(l.x, 0.012, l.z + sz * l.hd); g.add(line);
  }

  // convenience kiosk behind the canopy (south-east)
  const KX = CX + 10, KZ = CZ - 19;
  const kt = tex(kioskTex());
  const frontMat = new MeshStandardMaterial({ map: kt, emissive: 0xffffff, emissiveMap: kt, emissiveIntensity: 0.3, roughness: 0.3 });
  const kiosk = new Mesh(new BoxGeometry(16, 3.6, 7), [white, white, white, white, frontMat, white]);
  kiosk.position.set(KX, 1.8, KZ); kiosk.castShadow = true; kiosk.receiveShadow = true; g.add(kiosk);
  const kRoof = new Mesh(new BoxGeometry(17, 0.9, 8), [teal, teal, teal, teal, fasciaMat, teal]);
  kRoof.position.set(KX, 4.05, KZ + 0.4); g.add(kRoof);
  colliders.push({ minX: KX - 8, maxX: KX + 8, minZ: KZ - 3.5, maxZ: KZ + 3.5 });
  const kioskDoor = new Vector3(KX - 0.4, 0, KZ + 4.6);

  // price pylon facing the highway
  const pt = tex(priceTex());
  const pMat = new MeshStandardMaterial({ map: pt, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: 0.4 });
  const pylon = new Mesh(new BoxGeometry(2.2, 4.4, 0.5), [teal, teal, teal, teal, pMat, pMat]);
  pylon.position.set(CX - 18, 4.4, CZ + 14); g.add(pylon);
  const leg = new Mesh(new BoxGeometry(0.5, 2.2, 0.4), dark); leg.position.set(CX - 18, 1.1, CZ + 14); g.add(leg);
  colliders.push({ minX: CX - 18.4, maxX: CX - 17.6, minZ: CZ + 13.7, maxZ: CZ + 14.3 });

  const light = new PointLight(0xf2fbff, 0, 26, 1.6);
  light.position.set(CX, canopyY - 0.8, CZ); g.add(light);

  return {
    colliders, lanes, center: new Vector3(CX, 0, CZ), kiosk: kioskDoor,
    inLane: (x, z) => lanes.some(l => Math.abs(x - l.x) < l.hw && Math.abs(z - l.z) < l.hd),
    setNight(k) {
      light.intensity = 4 + k * 26;
      panelMat.emissiveIntensity = 0.3 + k * 0.6;
      fasciaMat.emissiveIntensity = 0.25 + k * 0.9;
      pMat.emissiveIntensity = 0.4 + k * 1.2;
      frontMat.emissiveIntensity = 0.3 + k * 1.1;
    },
    setPumping(on) { screenMat.emissive.setHex(on ? 0xffd21f : 0x2bffd0); screenMat.emissiveIntensity = on ? 1.6 : 0.6; },
  };
}
