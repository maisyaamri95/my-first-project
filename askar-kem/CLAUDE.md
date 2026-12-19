# Askar: Hidup di Kem

A 3D army life sim (Vite + TypeScript + Three.js) set in a fictional Malaysian training camp, "Kem Latihan Bukit Gajah".
The camp, units and names are fictional, with no official crests. The UI language is Malay.

## Run
- `npm install`, then `npm run dev`.
- `npm run build` runs `tsc --noEmit` and `vite build`, and outputs to `dist/`.

## Structure
- `src/main.ts`: loop, renderer/composer (HD/LITE), menu, modals, free roam, HUD, schedule, endDay, shop, promotion board.
  - Debug handle: `window.askar`.
- `src/world/Camp.ts`: the camp map.
  - `PLACES`, `TRACK`, `RANGE`, `NAV_CPS`, `setTime(hour)`, colliders and trees.
  - `trackPoint(s)`.
- `src/world/Textures.ts`: procedural canvas textures.
- `src/player/Soldier.ts`: soldier model, poses (bebas/sedia/senang/hormat), movement and collision.
- `src/game/Career.ts`: data.
  - Paths: pegawai and llp (lain-lain pangkat).
  - Ranks, pay, stat weights, daily schedule, shop.
  - Save: localStorage `askar_kem_v1`.
- `src/game/Npcs.ts`: walking and idle NPCs.
  - Index 10 is the drill instructor, index 11 is the gate sentry.
- `src/game/acts/`: each activity implements `Activity` from `src/game/Activity.ts`.
  - `Run.ts`: 2.4 km run.
  - `Drill.ts`: kawad.
  - `Range.ts`: shooting at 25/50/100 m.
  - `Nav.ts`: jungle navigation, CP A–C.
  - `Class.ts`: leadership quiz.
  - `Guard.ts`: checking passes at the gate.
- `src/ui/Insignia.ts`: rank insignia drawing.
- `src/audio/Sfx.ts`: Web Audio sound effects and bugle.

## Coordinates (north = -z, east = +x)
- Spawn: (-11, 47).
- Berek A door: (-16.2, 50).
- Padang kawad: (35, 50).
- Dewan makan: (76.2, 50).
- Ibu pejabat (promotion board): (30, 93.6).
- Kantin: (78.6, 15).
- Running track: centre (35, -60), straights 80 m, radius 25.
- Range: (-75, -30).
- Main gate: (4.5, 116).
- Jungle gate: (-104, 20).
- Nav CPs: A (-165, 70), B (-240, -15), C (-175, -105).

## Schedule (Career.scheduleFor)
| Time | Activity |
|---|---|
| 0600 | Larian |
| 0700 | Sarapan |
| 0800 | Kawad |
| 1000 | Menembak (odd days) / Navigasi (even days) |
| 1230 | Makan tengah hari |
| 1400 | Kelas |
| 1900 | Makan malam |
| 2030 | Kawalan pintu (odd days) |
| 2230 | Tidur |

- Window: from 30 min before to 30 min after. Late by more than 5 min = disiplin -2. Absent = -6 and a warning.
- Promotion board: every 2 days, with fewer than 3 warnings.

## Controls
- **Free roam:** WASD/joystick to move, Shift to run, drag/arrows to turn the camera, E for actions.
- **Range:** mouse to aim, Shift to aim and hold breath, click to fire.
- **Kawad:** W/S/A/D/Space/E for the commands.
- **Navigasi:** M for the map.
- **Kawalan:** E to allow, Q to stop.

## Testing
- Headless Chromium is slow. Set localStorage `askar_q`='lite' before loading.
- Drive activities through `askar.startAct(id)` and `askar.act` internals.
