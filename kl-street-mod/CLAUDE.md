# KL Street Mod

3D open-world driving, street racing and car modification game set in a Malaysian
city at sunset and night. Vite + TypeScript + Three.js, no other runtime libraries.
All UI text is in Bahasa Melayu.

## Commands
- `npm install` then `npm run dev` (local server) or `npm run build` (type-check + bundle to `dist/`).
- `npm run build` must finish with zero TypeScript errors (`tsc --noEmit` runs first).
- `vite.config.ts` uses `base: './'` so `dist/` works from any folder.

## Project state
All five phases are implemented:
1. Open world: highway loop (`Track`, 1400 samples, ~2.5 km), yellow edge / white lane lines,
   guardrails with a gap at the town, sodium street lamps with light pools, overhead green
   direction signs, 110 speed-limit signs, row of 10 shoplots (incl. Kedai Mamak and
   Bengkel Kereta), mamak tables and TV, Jalur Gemilang flag, oil palm plantation, hills,
   KL skyline (twin towers, tower with pod). Sky shader cycles sunset -> night -> sunset every 300 s.
2. Physics (`CarPhysics.ts`): bicycle model with slip angles, per-axle friction limit, weight
   transfer, FWD/RWD traction, gearbox (auto/manual), rev limiter, handbrake, arcade yaw
   assist (weaker on drift tyres). Visual roll/pitch/bounce springs. Skid marks + smoke (`Effects.ts`).
   HUD: speed, RPM arc, gear, AUTO/MANUAL, boost, cash, drift score, minimap.
3. Bengkel (`GarageUI.ts` + `TuningData.ts`): tabs Kereta, Tayar & Rim, Suspensi & Stance,
   Body & Cat, Enjin & Ekzos, Dyno. Every part changes the 3D model live and the physics
   (grip, mass, torque curve, drag, brakes). Saved to localStorage key `klstreetmod_v1`
   (per-car tuning, owned parts, dyno runs).
4. Racing (`RaceSystem.ts`): 2-lap, 8-checkpoint race vs 2 AI rivals (Ajai in a yellow
   Merbok hatch, Kumar in a green Rimau sedan) with countdown, timer, position, floating
   arrow, rewards RM2,500 / 1,200 / 500. Ambient traffic drives on the LEFT (Malaysia):
   along-track traffic uses d > 0, oncoming uses d < 0.
5. Audio (`EngineAudio.ts`): procedural engine pitched by RPM, shift dip, turbo whine,
   blow-off "stututu", pop & bang (with exhaust flames), tyre screech, horn, beeps.

## Rendering (realistic pass)
- Car bodies are lofted superellipse cross-sections (`CarModel.ts` `loft`, `bodyGeo`, `cabinSections`)
  with arches cut out, a dark interior behind clearcoat glass, capsule lamps and a soft contact shadow.
- `main.ts` renders through an EffectComposer (HalfFloat MSAA target): RenderPass -> GTAOPass
  (desktop only) -> UnrealBloomPass -> OutputPass -> colour grade (saturation/contrast/vignette).
- Reflections: `scene.environment` is a PMREM bake of the sky shader + ground, re-baked when the
  day/night value changes by > 0.04.
- Quality button HD/LITE (`#bQual`, localStorage `klsm_quality`) turns post-processing off on weak phones.
- All cars: door shut-lines, door handles, gloss-black B-pillar, belt trim, wipers, aerial, rounded mirrors
  (`trimGeo`, `beltGeo`, `sideX` follows the curved body skin).
- Road has a roughness map (polished tyre tracks, damp patches) so it reflects the sky.
- Depth: ground at y -0.08, apron -0.01, road ribbon 0.02, camera near 0.3 (avoids road/grass z-fighting).

## Cars
Saga MC2 1.3 (start car, silver metallic sedan styled after the Malaysian Saga MC2: swept headlamps
joined by a chrome bar, trapezoid lower grille with fog lamps, wedge tail lamps + boot chrome strip,
chrome belt line, 14" twin-spoke 'oem' alloys, 4-speed auto; no maker logos/badges; `style: 'saga'`
drives `CarModel.sagaFace`). Older saves get the Saga added and selected once.
Pelanduk 660 (free, boxy mini hatch), Merbok 1.5 (compact hatch, RM15k),
Rimau 1.6 (sedan, RM22k), Seladang 2.0T (RWD turbo coupe, RM60k).
The engine model `torqueAt()` is shared by physics, the stat bars and the dyno.

## Coordinates (world units = metres, +z = north toward the skyline)
- Player spawn: (-5, 0, -262), heading 0, on the apron in front of the shops.
- Bengkel zone: (15, 0, -279), radius ~5.5. Shoplot row x -50..50, front face z = -292.
- Apron (paved town area): x -135..135, z -292..-226.
- Race start line: track sample nearest (110, -221) on the south straight; start trigger
  18 m before it at d = 5 (red light beam). Grid is just after the line.
- Track frame: `left = (t.z, 0, -t.x)`; signed offset d > 0 = left of travel = outside the loop.

## Controls
W/↑ throttle · S/↓ brake & reverse · A D / ← → steer · Space handbrake · E Bengkel
(in the blue ring) · R start/cancel race · C camera · M auto/manual · Shift/X gear up ·
Ctrl/Z gear down · H horn · T skip time · G back to the Bengkel. Touch devices get
on-screen buttons; the prompt pill is tappable for E/R.

## Debug
`window.kl` exposes `scene`, `camera`, `car`, `switchCar(id)`, `phys`, `race`, `world`, `traffic`, `save`, `enterGarage`, `exitGarage`.
Headless Chromium renders at ~4 fps, so frame dt is capped at 0.05 and the game runs in
slow motion there; step `kl.phys.step(1/60, input)` directly to test physics.
