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
- Greenhouse is ONE lofted skin (`cabinKinds`): per-vertex colour/alpha marks glass (dark, see-through, alpha from tint),
  paint (roof, A/C pillars) and the gloss-black B-pillar, so roof and pillars join the glass. Seats + dash sit inside.
  `roofMesh` (gloss black) only shows with the black-roof option.
- All cars: door shut-lines, door handles, gloss-black B-pillar, belt trim, wipers, aerial, rounded mirrors
  (`trimGeo`, `beltGeo`, `sideX` follows the curved body skin).
- Road has a roughness map (polished tyre tracks, damp patches) so it reflects the sky.
- Depth: ground at y -0.08 (with a positive polygon offset so it never shows through the apron near the camera), apron -0.01, road ribbon 0.02, camera near 0.3 (avoids road/grass z-fighting).

## Photo mode (`systems/PhotoMode.ts`, key P or FOTO button)
Four sets styled after automotive render prompts; HUD hidden, "Simpan Gambar" downloads a PNG.
- Studio (matches the Saga press photo): grey self-lit cyclorama at (0,0,5200), polished concrete floor, two square ceiling lightboxes, Reflector floor under a glossy see-through disc, RectAreaLight softboxes + fill + rim,
  own PMREM env. Car spotlight off, headlamps dimmed so glossy floors don't blow out the bloom.
- Malam Basah KL: night on the apron in front of the shops; apron goes see-through over a Reflector, rain lines,
  warm lamp + pink/cyan neon RectAreaLights and a neon env.
- Rolling Shot: sunset, car auto-drives lane d = +1.75 at 26 m/s, tracking camera one lane right, motion-blur ShaderPass
  (car kept sharp by a screen-space ellipse mask).
- Stance Parking: underground car park "B2" at (5200,0,0), concrete, hazard-striped pillars, fluorescent RectAreaLights.
Bloom strength drops in photo mode (punctual lights on glossy glass/floors were blowing out the frame).

## Parking mode (`systems/ParkingSystem.ts`, key K or PARKING button)
Genre-style parking challenges in a lot at LOT = (0,0,-760), south of the shops (120 x 100 m, kerbs, lamps, sign).
8 levels (`LEVELS`): Asas, Mundur Masuk, Selekoh 90°, Parking Selari, Slalom Kon, Tiang Sempit, Garaj, Pakar.
Each level: time limit, start pose, green target bay [x,z,heading], parked cars, cones, walls (OBBs).
Touching a car or wall fails; more than 3 fallen cones fails; time out fails. Win = all four corners in the bay,
heading within 0.2 rad, slow, held 1.2 s. Stars: 3 = no cones and under 60% of the time, 2 = at most 1 cone, else 1.
Reward 150 + level*100 + stars*50 (25% when the stars don't beat the best). Best stars in `save.parking`.
Levels unlock in order. G leaves the lot (back to the spawn).

## Petrol station & fuel (`world/FuelStation.ts`)
Fictional brand "MINYAK KITA" (teal/orange, no real company's name or colours) at CX,CZ = (100, -266) on the east of the apron:
canopy with light panels, two pump islands along x (z = CZ±4), three fuel lanes (`station.lanes`, z = CZ+7.6, CZ, CZ-7.6),
24-hour kiosk at (110, -285) with its door at `station.kiosk`, price pylon by the highway. Colliders are pushed into `world.colliders`.
Fuel: litres per car in `save.fuel[id]`, tank size `tankOf(id)` (Saga 40 L). Burn rate scales with throttle x rpm, Stage and torque;
none is burned in races, parking or on foot. Empty tank = no throttle; G calls a tow truck (RM50, +5 L, to lane 0).
Stop inside a lane and press E for the fuel panel (`#fuelUI`): RON95 RM1.99/L or RON97 RM3.18/L, RM10/20/50/PENUH, pumps 6 L/s.
HUD bar `#fuelHud` (blinks under 15%); minimap icon "M".

## On foot (`systems/OnFoot.ts`, key F or KELUAR/MASUK button)
Stop (< 6 km/h) and press F to step out of the driver's door (right side). `Walker`: capsule body, arm/leg swing,
W walk, Shift run, A D turn, S step back; collides with `world.colliders` and car OBBs (moving traffic shoves you).
Third-person camera behind the walker; speedo hidden (`body.on-foot`). E on foot: kiosk (air tin RM2.50), Kedai Mamak
counter at (-25, -289.6) (teh tarik RM2.80), fuel panel when your car is in a fuel lane. F near the car gets back in.
Parking, photo mode and races need you in the car. Context prompts come from `findAct()` in `main.ts` (keys E/F/R/G).

## Cameras (C cycles)
belakang (chase) · jauh (far chase) · dalam (cockpit at `car.eye`, right-hand drive, steering wheel turns with steer,
`car.setInterior(true)` makes glass see-through and paint double-sided) · atas (top-down, good for parking).

## Cars
Saga MC2 1.3 (start car, silver metallic sedan styled after the Malaysian Saga MC2 press photo: swept headlamps,
honeycomb upper grille with a red V accent line, wide honeycomb lower grille, slanted LED DRL strips, body-colour lip,
gloss-black mirrors, 15" dual-tone 'premium' rims as standard, wedge tail lamps + boot chrome strip,
chrome belt line, 14" twin-spoke 'oem' alloys, 4-speed auto; PROTON and SAGA chrome lettering on the boot (plain text, no emblem); `style: 'saga'`
drives `CarModel.sagaFace`). Premium trim in the Bengkel: rim 'premium' (15" dual-tone: gloss-black
spokes + machined face in the rim colour), kit 'blackRoof' (gloss-black roof & mirrors), Saga paint colours. Older saves get the Saga added and selected once.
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
(in the blue ring) · R start/cancel race · C camera (4 views) · F out of / into the car · K parking · P photo mode · M auto/manual · Shift/X gear up ·
Ctrl/Z gear down · H horn · T skip time · G back to the Bengkel. Touch devices get
on-screen buttons; the prompt pill is tappable for E/R.

## Debug
`window.kl` exposes `scene`, `camera`, `car`, `switchCar(id)`, `enterPhoto(preset)`, `exitPhoto`, `photo`, `composer`, `phys`, `race`, `world`, `traffic`, `save`, `enterGarage`, `exitGarage`, `parking`, `startPark(i)`, `exitPark`, `setCam(m)`, `station`, `walker`, `toggleFoot`, `openFuel`, `closeFuel`, `onFoot`.
Headless Chromium renders at ~4 fps, so frame dt is capped at 0.05 and the game runs in
slow motion there; step `kl.phys.step(1/60, input)` directly to test physics.
