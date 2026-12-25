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
  - `Periksa.ts`: Saturday barrack inspection (room built at 420, 420).
- `src/world/Assets.ts`: asset park (Kawasan Aset) centred at (-82, 92).
  - Vehicles: 8x8, tracked APC, 4x4, 3-tonne truck, 105 mm gun.
  - Plaques open info cards via E.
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

## Malaysian armed-forces flavour (all fictional units and names)
- **Kor:** Infantri, Armor, Artileri, Polis Tentera. Sets the beret colour, unit name and a starting stat bonus (`Career.KOR`).
- **Dress:** `Soldier.setDress` takes `celoreng` (digital camo + beret), `pt`, `hutan` (bush hat + webbing) or `tempur` (helmet + vest). Set per activity in `startAct`.
- **Salutes (H):** officers NPC 12–14 walk 0700–1820 on weekdays.
  - Salute them within 7 m: +1 disiplin, capped at 3/day.
  - Pass within 3.5 m without saluting: -2.
  - NPC 15 is the RSM (PW I). Warrant officers are not saluted.
- **Flag ceremonies:** 0750 raise and 1830 lower. Moving during a ceremony = -3; standing still = +1.
- **Weekly rhythm (day 1 = Monday):**
  - Friday dinner = mess night quiz.
  - Saturday = inspection + kerja am.
  - Sunday = rest day, with an outing at the main gate (RM25, back at 1730).
- **Administration:**
  - Perintah Harian (J): duty officer/NCO, dress of the day, schedule, notices.
  - Fail Peribadi (P): service number, unit, chain of command.

## Phase 3: missions, driving, town (see `src/world/Town.ts`, `src/game/Drive.ts`, `src/game/Missions.ts`)
- Town "Pekan Seri Gajah" south of the main gate: road x=0 from z 124 to 520, junction at z 400. Police roadblock at (-2.5, 262). Depot at (52, 424), dewan at (-42, 424), balai polis at (-42, 380).
- Speed limits: 30 km/h in camp (Military Police), 50 in town, 80 elsewhere. Speeding outside opens the police stop modal.
- Military vehicles need an active mission to leave the gate. On foot you can leave only on Sunday 0900–1730 or during a mission.
- HQ hub (`openHQ`): Visi & Misi (fictional), Bilik Gerakan (one mission per day), Pejabat Kerjaya (courses, kor transfer, postings), Lembaga.

## Phase 4: ceremony, para, special forces, subordinates, HUD
- **Istiadat Perarakan Panji-Panji** (`acts/Panji.ts`): Thursday 0800 replaces kawad. It builds 2 guards, a colour party, a commander and a VIP (extra Soldiers, disposed in `end`). The colour is fictional (green, gold elephant, "BERKHIDMAT").
  - Steps: march on → right turn → royal salute → inspection (stand still) → colour marched (slow march) → present arms → march past with eyes right.
- **Payung terjun** (`acts/Para.ts`): a course in Pejabat Kerjaya (needs Kecergasan 45). One jump per day; 3 good jumps award the Sayap Payung Terjun and unlock the Briged Para kor. The DZ is the middle of the running track.
- **Pemilihan Pasukan Khas** (`acts/Komando.ts`): needs the para wings. Stages: load march vs a pacer with obstacles, a memory test, then the bell (ring = quit). A pass unlocks the Pasukan Khas kor (`KOR_NEED`).
- **Anak buah** (`game/Squad.ts`, `openSquad` in main): from Lans Koperal / Leftenan Muda up. 4 fictional members with morale.
  - A daily welfare issue is rolled in `rollIssue`. There are once-a-day actions.
  - Morale ≥70 gives kepimpinan +1 at night and in kawad/panji. Morale <35 means an AWOL penalty.
- **HUD**: `#hud` is one flex bar (`#lcol` card + mission | `#top` clock | `#tr` menu + minimap). Buttons are in the ☰ MENU popover (Tab).
  - Narrow screens wrap the clock to a second row. Touch hides the mission card and stats.
- **Soldier model**: lathe torso, face features, rounded boots, `istiadat` dress (green + white gloves), `pack`, pose `naik`. `bake()` merges same-material siblings per outfit slot to cut draw calls.

## Controls
- **Free roam:** WASD/joystick to move, Shift to run, drag/arrows to turn the camera, E for actions, H to salute, J for Perintah Harian, P for Fail Peribadi.
- **Range:** mouse to aim, Shift to aim and hold breath, click to fire.
- **Kawad:** W/S/A/D/Space/E for the commands.
- **Navigasi:** M for the map.
- **Kawalan:** E to allow, Q to stop.
- **Panji:** A/D on the drum beat, E present arms, W shoulder arms / eyes front, D eyes right.
- **Para:** E hook up, Space jump on green, E check canopy, A/D steer, W/S speed, Space to land at ~2 m.
- **Komando:** W/Shift march, Q water, the obstacle key shown, don't ring the bell.
- **B** anak buah, **Tab** menu.

## Testing
- Headless Chromium is slow. Set localStorage `askar_q`='lite' before loading.
- Drive activities through `askar.startAct(id)` and `askar.act` internals.

## Phase 5: realistic audio
- **Recorded clips** are in `public/audio/*.mp3` (40 files, about 1 MB). They were made with ElevenLabs and cut per line with ffmpeg using word timings plus silence detection.
  - Drill voice: Zain, energetic. Parade commander: Shahrul, resonant. Sentry/police: Zain, deep.
  - SFX: cheer, door, bugle.
- `Sfx` loads them at `start()` (`loadClips`).
  - `play(clip, vol, rate, at, echo, max)` returns false when a clip is missing.
  - `say(text)` maps normalised text to a clip through `LINES` (a `p:` prefix = the parade commander) and falls back to speechSynthesis.
  - `lineLen(text)` lets Drill/Panji wait for the caution word to finish before the executive word.
- An echo bus (`bus`, a generated impulse with a slap at 0.13 s) gives voices and outdoor sounds a parade-ground echo.
- Procedural sounds:
  - `step(run, surface, vol)`: heel + sole, by ground type from `Camp.surfaceAt` (hard/grass/gravel/jungle/wood), with kit rattle when running.
  - `stamp(n)`: n boots landing together. `march(n)`: a squad footfall on the drum beat.
  - `breath(level, rate, dt)`: a breathing loop, driven by stamina in free roam, Run and Komando.
  - `shot()`: crack + boom + berm echo.
- Nearby NPCs make footsteps (within 16 m, quieter with distance).
- Still procedural: the drum, the band and the engine.

## Phase 6: variety (Events.ts)
- **Random happenings** (`src/game/Events.ts`, runtime `fireEvent`/`updateEvents` in main). `rollEvents(day)` is stored in `save.events` and rerolled in `endDay`.
  - Weekdays: 2 events in free slots. Wednesday: `sukan` at 1700. Saturday: afternoon slots. Sunday: `surat`, sometimes `lawatan`.
  - Kinds:
    - `kumpul`: siren stand-to, reach the padang in 60 s.
    - `hantar`: deliver a file in 100 s.
    - `cedera`: reach an injured soldier, then a first-aid quiz.
    - `ular`: snake in the berek, a choice.
    - `surat`: a letter with choices (money/energy).
    - `sukan`: tug of war minigame (`tugOfWar`, alternate A/D or tap).
    - `lawatan`: a school visit Q&A at the asset park.
  - A live event (`evt`) uses a real-seconds timer and takes over the marker, `hNext` and the `#mission` card. It won't fire within 25 min of a timetable activity, during a mission, during a ceremony or while driving.
- **Selesai pantas** (`chooseAct`/`quickAct`): an activity done before (`save.best`) can be auto-resolved. The score comes from its main stat (`QUICK_STAT`), max 72, with a small stat gain.
- Debug: `askar.fireEvent(kind, arg)`, `askar.evt`, `askar.chooseAct(id)`.

## Phase 7: tough, busy days
- **Latihan halangan** (`acts/Halangan.ts`): weekdays at 1600, place `halangan`. The course is built once at startup (`buildCourse`) along +x at z=-122, from x=0 to 112 (start at `PLACES.halangan`).
  - 8 stations, each with a different input: tayar, tembok, kawat (prone), titian (balance), parit (timing), tali, tangga (rhythm) and paya.
  - Falls add seconds. Par is 95 s. The medal (Lencana Halangan Emas) needs under 80 s with no falls.
- **Rondaan malam** (`acts/Rondaan.ts`): even weekdays at 2030 from the jungle gate; `ownsCamera` is false (free movement).
  - Route R1–R4, then back to the gate, within 6 min.
  - NVG on N or the touch button: a CSS filter on the 3D canvas plus the `.nvg-ov` overlay. The battery drains.
  - 3 hidden OPFOR Soldiers: spot one by facing it within 13 m (40 m with NVG) and pressing E. Getting within 6.5 m unseen, or running within 24 m, means an ambush.
  - Parachute flares every 38–60 s: don't move until they burn out.
- Events: 3 per weekday (2 on Wednesday). The slots moved around the new 1600 and 2030 items.
- Sfx additions: `splash`, `land`, `flare`, `radio`, `burstFire`.
- Toasts sit just under the visible HUD (`placeToast`) and keep clear of tall side cards.

## Phase 8: realistic locomotion (`Soldier.move` / `Soldier.sync`)
- Joints: hip (`legs`), knee (`shins`, the shin group at y -0.46) and ankle (`feet`, the boot group). Arms have shoulder and elbow (`fore`).
- The gait is driven by distance. One cycle is two steps, with stride = 1.0 + 0.4·speed (1.5 m when marching), so feet don't skate.
- A walk→run blend `r` (speed 2.2–4.8) sets:
  - hip swing and knee flex in the swing phase;
  - ankle push-off behind;
  - elbow bend, forward lean (plus acceleration lean) and shoulder counter-twist;
  - head stabilisation.
- Bob: a walk rises over the planted leg (cos 2φ); a run lifts off between steps.
- Lateral weight shift over the standing foot; roll into corners from the turn rate. A small shuffle plays when turning on the spot. Idle breathing and arm sway.
- `move`:
  - inertia: accelerate 4.5 (to walking speed) then 3.2, decelerate 7;
  - turn rate capped at 6 rad/s walking and 3.4 rad/s running;
  - a sharp reversal drops the wanted speed to 35%.
- `stepped` is true on a heel-strike frame. Footstep sounds in free roam, act-free acts, Run, Komando and NPCs use it instead of distance timers.

## Phase 9: emblems (`src/ui/Emblems.ts`, `src/world/Boards.ts`) - all fictional
- Canvas-drawn motifs in a 100×100 box (`M`): gajah, senapang, rantai, meriam, perisai, sayap, belati, kasut, sasaran, kompas, tembok, malam, panji, bintang, katil, piala.
- `FORMATION[kor]`: a shield patch per corps with a motif and a short unit code (27 RI, 14 AR, 9 ART, 3 PT, 8 PARA, 5 PK). `formationCanvas(kor)`.
- `campCanvas()`: the round camp crest, a gold elephant head, ring text "KEM LATIHAN BUKIT GAJAH" / "SEDIA BERKHIDMAT".
- `BADGES`: training badges keyed by medal name, with `how` hints. `badgeCanvas(name, size, earned)`.
- `emblemTex(key, make)` caches CanvasTextures. `imgOf(canvas, cls)` returns an `<img>` for HTML.
- **Sleeve patch:** `Soldier.setPatch(tex)` sits on the left upper arm and is hidden in PT kit. `applyFormation()` in main sets it on the player and NPCs (except NPC 10) and on the berek board; it is called at start and on a kor transfer.
- **Boards:**
  - camp crest at the main gate (13, 127.5), the HQ forecourt and the parade ground;
  - badges at the track, range, obstacle course and jungle gate;
  - the player's formation patch outside Berek A (-10.5, 36).
- **UI:**
  - crest on the title screen; formation patches in the kor pickers;
  - Fail Peribadi header (patch + crest) and a badge grid (earned / locked with a hint);
  - the new-medal badge in the result modal.
- Menu panels (`panel()` wrapper) show a toast instead of failing silently.

## Phase 10: realism pass + the player's own emblems
- `Textures.ts` helpers: `noise2(size, base, octaves, seed)` (tileable value noise) and `normalTex(height, w, h, strength)` (normal map, NoColorSpace).
- Ground: 512 px grass with blades + `grassNormal`; `onBeforeCompile` samples the grass map at two large world scales to tint patches (hides tiling).
- 3D grass (`grassField` in Camp.ts, mesh `grass`): clumps of 3 crossed alpha cards (`tuftTex`) on a hashed world grid within 30 m of the camera (16 m in LITE, chosen at load), rebuilt when the camera moves a quarter radius. Wind sway in the vertex shader (`uWind`), lighter tips via instance colour, mown lawn inside camp and longer grass outside, patchy density, edge fade.
- Buildings: 1024×512 plaster walls (damp band, sill streaks, glass louvres) + `plasterNormal`; zinc roofs with rust runs + `roofNormal` corrugation.
- Uniform: 512 px digital celoreng with twill ribs + shared `fabricNormal`. New dress `kerja` (olive work dress, `oliveTex`, beret) for kelas and some NPCs (officers 12–14 and every 4th).
- Beret: lathe-shaped wool crown with `feltTex`/`feltNormal`. Skin: `skinTex` + `skinNormal`.
- Face: `HEAD` in Soldier.ts is one sculpted sphere (gaussian bumps along the normal for brow, nose, cheekbones, lips and chin; dips for eye sockets; tapered jaw), shared by all soldiers. `HEAD.front(x, y)` gives the face surface z for placing eyes (white + flat iris/pupil discs + lash line), brows and the lip band. `HEAD.hair` is a cap cut from the same shape above a hairline. No separate balls on the face.
- Range fix: `.xhair` and `.scope` are `position:fixed` (the act HUD is offset below the menu bar, which put the reticle 33 px below the real aim point); the scope has a red centre dot and fine cross; `fire()` calls `camera.updateMatrixWorld()` before raycasting.
- Touch layout: `#prompt` sits above HORMAT/LARI; in act-free acts (rondaan) the pad sits above LARI and the minimap is hidden on small screens.
- **Own emblems** (`Emblems.ts`: `setOwn`, `loadOwn`, `ownSlots`): Fail Peribadi lets the player pick images from their own device for the camp crest (`kem`) and the current kor's formation patch (`f:<kor>`). They are scaled to 512 px and stored in localStorage `askar_lambang` only; never shipped in the game files. `loadOwn()` redraws cached textures and `<img data-emb>` elements. The built-in emblems stay fictional.

## Phase 11: autosave + cloud save
- `writeSave(s, now)` stamps `savedAt`, caps the log at 80 entries, writes localStorage and calls the `onSaveWrite` hook.
- main.ts `autosave()`: every 5 s, and immediately on `pagehide`, `visibilitychange` (hidden) and `beforeunload`. In free roam it stores `save.pos` {x, z, h}; `startGame(false)` puts the player back there.
- `src/game/Cloud.ts`: mirrors the save to the artifact's private per-person db document `data/users/<id>/askar` as `{ json, savedAt }` (the artifact declares `db` and `user`). Writes are coalesced (4 s, or at once on hide/close), one at a time, only when changed. At startup `cloudInit` reads it; if it is newer than the local copy (another device, or local storage lost after an update) it replaces the local save and the menu is redrawn. Visitors who cannot write (view-only, signed out, local dev without `window.claude`) keep the localStorage copy only.

## Phase 12: shorter training, mosque & surau, camp beautification
- **Shorter training:** the promotion board sits every day (`openBoard`, `wait >= 1`); rank `need` values lowered (pegawai 38/46/55/64/74, llp 34/41/49/57/65/74). The first promotion shows a ceremony card: Istiadat Tamat Latihan Asas (llp) or Istiadat Pentauliahan Pegawai, and logs it.
- **New places:** `masjid` (east door at 96.5, 100; mosque centred at 86, 100 with dome, corner domes, east verandah, minaret at 99.5, 90.5, ablution shelter on the south side, tiled courtyard), `surau` (Surau Al-Ikhlas at -33, 18, door 24.6), `kompeni` (Pejabat Kompeni A at 62, 100, door 93.6). Names are fictional.
- **Agama act** (`ClassAct` with kind `'agama'`): Mon/Tue/Thu 1730 and Friday 1300 (Friday lunch moves to 1200). First time asks Islam (kuliah agama) or bukan Islam (Pendidikan Moral), stored in `save.agama` and shown in Fail Peribadi. 5 questions; disiplin up, energy +8.
- **Surau/masjid E:** solat berjemaah in the 5 game prayer windows (`SOLAT` in main), disiplin +1 for the first 3 a day; non-Muslims get the reading room once a day. `save.solat` resets in `endDay`.
- **Pejabat Kompeni E:** shortcuts to Perintah Harian, Fail Peribadi, anak buah.
- **Beautification (`beautify()` in Camp.ts):** black/white painted kerbs along both roads (instanced), lime-washed lower tree trunks, brick flower beds with instanced blooms (colliders), trimmed hedges along the parade ground and the mosque path (z 84/88 with gaps), regimental notice boards. Path z=86 from the main road to the mosque counts as `hard` in `surfaceAt`.
- `signTex` shrinks long titles/subtitles to fit. Event slots moved off 1730 (now 1820).

## Phase 13: soft, human-like body motion (`Soldier.sync`)
- Every joint follows its target through a damped spring (`spring(o, axis, target, ω, ζ)` with per-object velocities in `jv`, sub-stepped so large dt stays stable). Legs ω 26–32, arms 13, forearms 11 (ζ 0.7) so the arms trail the body; poses (hormat etc.) use stiffer springs.
- New `pelvis` group (root, y 0.98) holds the legs: it turns with the forward leg and drops on the swinging side; the torso counter-rotates against it.
- Gait details: skewed hip swing (thigh comes through faster), knee give after heel strike, toe up at heel strike, toe-off behind, arm swing lags the legs by ~0.35 rad with the elbow bending as the arm comes forward, hands drift to the midline when running, chest dips with each footfall, head damps body motion and glances into turns, breathing expands the chest.
- Vertical bob runs through its own spring (`bobY`, `bobV`).
- A side-view strip test lived in a temporary `gait.html` (not committed): step `move`/`sync` at 1/60 s and render frames side by side.
- Phase 13b: firmer, squarer gait (less hip drop/sway and torso roll, arm lag 0.14 rad, stiffer arm springs, slightly bent elbows).
- Titian (Halangan) fix: the steering direction was inverted. Now the white marker is the body's weight: A/◀ moves it left, D/▶ right; touch arrows count while held (`holdL/holdR`) and taps add an impulse; joystick X works too. You edge forward without W (9 s) and faster with it (4.5 s). Fall at |bal| > 1.1 costs 6 s and a quarter of progress. A tip under the bar says which way to press; a beep warns past 0.7. Tuned by simulation: no input falls ~70%, a player reacting in 0.4 s almost never falls.

## Phase 14: RKAT, panglima visit, mentors, celoreng from the fabric photo
- **RKAT Bukit Gajah** (`src/world/Rkat.ts`, `buildRkat`): annex east of the camp (x 110–230, z -20–124) behind its own fence; gate at (110, 23) through a gap in the inner fence (z 20–26).
  - Flats Blok A/B, Kedai Runcit Kak Ton (224, 2), terrace rows at (140, 42) and (200, 42) (unit No. 1 is the player's house, door (124, 36)), playground (200, 66), SK Bukit Gajah (140, 100), Tadika (190, 100), Surau An-Nur (210, 100). All names fictional.
  - Hip roofs: the 4-sided cone is rotated inside a parent group and the parent is scaled (scaling the rotated cone directly skews it).
  - Residents (`Person`): Ustazah Nurul (`openUstazah`), Cikgu Zainal (`openSekolah`, weekly "Jom Kenal Tentera" quiz), wives in baju kurung + tudung (`Soldier.setWoman`), kids (`setKid`), Kak Ton. Animated within 140 m.
  - `openHome` (rank ≥ 1): makan malam 1900–2130, tolong anak, tidur di rumah (ends the day), rehat. Once-a-day flags in `save.daily`.
- **Lawatan Panglima** (`acts/Panglima.ts`): Tuesday 1000 every second week (first on day 2), at the padang. Guard of honour: salute on the command (H/E within 2.6 s), stand still during inspection, answer 2 questions, amanat. Medal Kawad Terbaik at ≥ 95.
- **Mentor**: Pejabat Kompeni → Ketua Platun (llp) / Ketua Kompeni (pegawai), once a day, 2 questions.
- **Lawatan sambil belajar** event: a school bus and pupils appear at the asset park (`rkat.visit`).
- **Celoreng**: `camoTex` follows the player's fabric photo: green ground, sand ~40 %, brown ~24 %, a few navy pixels, 4 px digital cells and a ripstop grid every 16 px.
- **Kuliah agama nearer (Phase 14b):** Mon/Tue/Thu 1730 now at Surau Al-Ikhlas beside the barracks (`place: 'surau'`; ClassAct picks the surau camera when the player is at x < 40). Friday 1300 stays at the mosque; during its window a unit truck at the surau or berek (E) takes the player to the mosque door.

## Phase 15: more assets, training activities, studies, regiments, camp detail
- **Asset park** (`Assets.ts`): adds a tank (`kebal`), a rocket launcher truck (`roket`), an ambulance and a helicopter on its own pad (cz - 24). `detail(g, id)` adds whips, jerry cans, plates, cables, track links, tarp, light bar and ammo boxes.
- **Latihan 1500** (`acts/Latihan.ts`, act id `latihan`): weekdays before halangan, kind by `latihanKind(day)` = `LATIHAN_KINDS[day % 5]`:
  - `senjata` / `medik` / `medan`: put the steps in order (time + wrong steps);
  - `bayonet`: 12 commands (A Tikam, S Pukul puntung, D Cabut & undur) at the padang dummy (20, 41.6);
  - `radio`: 6 voice-procedure questions, 8 s each, at the kompeni table (62, 91.9).
- **UKF** (`acts/Kecergasan.ts`, act id `larian` on Mondays, `day % 7 === 1`): push-ups (pass 18 / gold 34), sit-ups (20 / 36), chin-ups (5 / 11), each 20 s real shown as 60 s, at X0 = 20, Z0 = -27; then the 2.4 km run (`RunAct`). Score = 25 per passed station + run score / 4.
  - One rep = DOWN then UP; a half movement is not counted. `flushRep()` counts the rep the moment the body is back at the start (also when the next key comes in the same frame).
  - `Soldier.ovr` overrides joint angles after the springs.
  - The card shrinks to the station name + count during a station so the body stays visible.
- **Career** (`Career.ts`): `REJIMEN[kor]` fictional battalions + `unitOf(s)`; `STUDIES` (bahasa 2 d, diploma 3 d, ijazah 5 d, sarjana 5 d for officers rank ≥ 3). Pejabat Kerjaya has "Pertukaran rejimen / batalion" (3-day wait) and "Sambung belajar" (`study(id)` pays salary for the days away and advances the day). Fail Peribadi shows "Kelayakan akademik".
- **Camp detail** (`Camp.ts`): jungle floor (litter plane, fern fans, shrubs, bertam), guard post (door, windows, counter, CCTV, signs, speed hump, mirror, sangar, floodlight), `props()` (street lamps, water tower, clothes lines behind the berek, benches, bins, bicycle rack, bunker, generator shed). Soldier pack and rifle details.

## Phase 16: faster promotion, more Malay voices
- **Promotion:** `need` lowered again (pegawai 26/34/42/50/58, llp 24/31/38/45/52/60); course gates lowered (KKB kepimpinan 40 / disiplin 44, KAPM 44, Staf 58 / 44). The first board passes anyone with fewer than 3 warnings from day 2.
- **Voices** (35 new clips in `public/audio`, ElevenLabs eleven_v4, cut by silence detection):
  - Zain (energetic): bayonet commands, UKF calls (`u_mula`, `u_turun`, `u_tamat`, `u_bagus`, `u_lagi`), RSM `r_beret`, `r_lambat`, `r_gerak`.
  - Ijam: soldier lines `a_pagi`, `a_petang`, `a_baik`, `a_siap`, `a_salam`, `a_makan`, `a_penat`.
  - Shahrul (resonant): Panglima `v_salam`, `v_bangga`, `v_teruskan`, `v_nama`, `v_surai`.
  - Zain (deep): radio `rd_1`–`rd_4`. Endun: ustazah `uz_*`. Gierose: Kak Ton / wife `kt_*`. Hafiz: child `k_ayah`, `k_askar`.
- `Sfx.talk(clip, vol, echo)` plays a character line (stops the previous one).
- Wired: salute reply (pagi/petang), late arrival, mission accepted ("Baik, tuan!"), inspection start, Panglima amanat, radio class, UKF, bayonet, Kak Ton, ustazah, home, school. `updateChatter` in main: passing soldiers greet you (35–60 s cooldown) and the RSM (NPC 15) tells you to fix your beret once a day.
- **Panji guide (Phase 16b):** a how-to card (3 kinds of action) must be dismissed before the parade starts (button, Enter or Space). The big `#pjG` guide shows what to do now: march (two foot chips, the lit one is the next drum, bar fills to the drum), wait (amber, caution word), go (green, press the shown key), still (blue, press nothing). Touch pad buttons for the expected key light up. March window ±0.28 s; a press just before the drum now counts as a hit (it used to also count as a miss); the first drum is the left foot. Presses in the first 0.45 s of a command are ignored (late last drum). Opening camera moved off the tree.

## Phase 17: shorter everything, tuan/puan, more events
- **Faster:** rank `need` pegawai 22/28/34/40/46, llp 20/26/32/38/44/50. Courses are a 2-hour block (`takeCourse`: `s.time += 120`) with lower gates; tauliah from rank 1; para needs 1 good jump; kor/rejimen waits 1 day; postings 3 days; studies 1–2 days. Activity stat gains ×1.5. "Selesai pantas" offered from the first time.
- **⏩ Terus ke aktiviti (T):** `waitSkip` teleports the player to the next item's place and jumps the clock to 5 min before it (not while driving or on a mission).
- **Gender:** menu picks Lelaki/Perempuan (`save.gender`). `Career.setGender` + `honify(text)` replace `{tuan}`/`{Tuan}` in modals, toasts, squad and mission lines. Female soldiers: `Soldier.setFemaleSoldier()` (tudung under the beret, neck piece); officers idx 4 and 13 (Kapten Nurul Ain, `female: true`).
- **Voices (9 more clips):** Ijam `m_pagi_p`, `m_petang_p`, `a_salam_k`; Aisyah (female) `f_pagi_t`, `f_petang_t`, `f_pagi_p`, `f_petang_p`, `f_baik`, `f_siap`. The salute line picks by player gender and officer gender; mission accept and inspection use the f_ lines for a female player.
- **New events:** `kebakaran` (dewan makan, 70 s, fire quiz `API_Q`), `derma` (kompeni, blood donation choice), `gotong` (surau, pick a task), `banjir` (asset park, 110 s, rescue quiz `BANJIR_Q`).

## Phase 18: Majlis Pemakaian Pangkat + audit
- **Majlis Pemakaian Pangkat** (`acts/Pangkat.ts`, act id `pangkat`): after passing the board, the "Lulus lembaga!" card offers 🎖 Hadiri majlis (starts a synthetic item at the padang, 20 min) or Langkau. Stages: name called → E "Saya, tuan!" (3 s) → hold W to march, Space to halt on the white mark (1.4–2.15 m from the CO at z 63.5) → H salute → stand still while the CO puts on the slides (old → new texture) → E handshake → H salute → "Ke kanan… pusing" D → march back. Score from each step minus fidgets. Families watch from the east side. The first promotion's Istiadat Tamat Latihan Asas / Pentauliahan line is part of the result.
- `Soldier.setSlides(tex|null)`: rank slide planes on top of both shoulders (drawInsignia canvas). Shown only during the ceremony.
- **Audit** (`openAudit(kind, done)` in main): `kote` (weapons), `stor` (QM kit), `akaun` (canteen + welfare fund). 6 rows; 2–3 differ from the register. For each row pick Sepadan / Kurang / Lebih, then sign (75 s timer). `auditVerdict` gives kepimpinan +2 / disiplin +1 at ≥5/6, else disiplin -1 and names the missed rows.
  - Pejabat Kompeni: "Bantu audit stor / akaun" once a day (kind by `day % 3`, 45 min).
  - Event `audit`: surprise audit, report to the kompeni within 120 s.
- Officer cadets are commissioned automatically at lights out on day 1 (`endDay`); that night report has a button to attend the ceremony next morning. Debug: `askar.endDay(false)`.

## Phase 19: full rank ladder, PT pagi with denda, corps training
- **Ranks:** pegawai up to Jeneral (LtM, Lt, Kapt, Mej, LtKol, Kol, BrigJen, MejJen, LtJen, Jen); llp up to PW I. `RANK_COURSE` pegawai adds `kpk` (Kursus Pertahanan Kebangsaan) before Brigedier Jeneral. Insignia.ts draws stars on a red slide with crossed lines for general officers and the emblem in a circle for PW I.
- **PT pagi** (`acts/PtPagi.ts`, act id `larian` on Tue/Thu at the track, X0 35, Z0 -46): squad of 9 + instructor. Lompat bintang (Space, 10), tekan tubi (S/W, 10), bangkit tubi (W/S, 10), guling sisi (A/D as called, 8). Timing window ±0.38 s; 3 mistakes = denda of 10 push-ups; arriving late starts with a denda. Score = accuracy − 8 per denda.
- **Latihan kor** (`acts/Kor.ts`, act id `kor`, Mon–Thu 1145 at place `aset` (-68, 100)): one drill per corps.
  - armor: tank gunnery (1 APFSDS / 2 HE, A/D aim, Space fire, 6 targets);
  - khas: CQB doors 1/2/3, don't shoot hostages (14 targets);
  - infantri: GERAK/LINDUNG/TEMBAK commands (W/S/Space, 12) + 2 drill questions;
  - artileri: elevation from a range table, bearing switch, "tambah/kurang 1000" correction;
  - polis: 6 roadblock decisions;
  - para: order 8 jump steps.
  Stats by corps, halved below 60.
