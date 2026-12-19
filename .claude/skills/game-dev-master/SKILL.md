---
name: game-dev-master
description: Bina, arkitek, dan optimumkan game 2D/3D (terutamanya web game guna Three.js, TypeScript, Vite, atau HTML5 Canvas) dengan fizik realistik, game loop stabil, UI/HUD kemas, dan prestasi 60fps.
---

# Game Development Master Skill

Apabila pengguna meminta untuk membina, menambah baik, atau membaiki game, ikuti prinsip dan struktur kerja ini:

## 1. Arkitektur Modular (Jangan Sumbat Semua dalam Satu Fail)
Pecahkan kod mengikut tanggungjawab yang jelas:
- `src/core/` — Game loop (`requestAnimationFrame` + fixed timestep `dt` cap), state machine (Menu, Playing, Paused, GameOver), dan input manager (Keyboard, Touch/Mobile, Gamepad).
- `src/entities/` — Logik watak, kenderaan, AI/NPC, atau objek interaktif.
- `src/physics/` — Pengiraan kelajuan, pecutan, geseran, gravity, perlanggaran (AABB/Sphere/Raycast), dan pengendalian (*handling*).
- `src/scene/` atau `src/world/` — Pencahayaan, peta, persekitaran, skybox, dan kitaran siang/malam.
- `src/ui/` — HUD, speedometer, minimap, menu garaj/ubah suai, dan butang kawalan sentuh.
- `src/audio/` — Sistem bunyi (Web Audio API untuk enjin, brek, perlanggaran, dan efek UI).

## 2. Game Loop & Fizik Stabil
- Sentiasa gunakan **delta time (`dt`)** dengan had maksimum (`Math.min(dt, 0.05)`) supaya fizik tidak "pecah" apabila frame drop atau pengguna tukar tab.
- Untuk game kereta / pergerakan laju: bezakan **pecutan**, **brek**, **drag/geseran**, **cengkaman tayar (drift/grip)**, dan **respons stereng berdasarkan kelajuan**.
- Pastikan kamera bergerak dengan **smooth damping/lerp**, bukan terikat kaku (*rigid*) pada objek.

## 3. Piawaian Three.js & Visual 3D
- Gunakan `toneMapping: THREE.ACESFilmicToneMapping` dan pencahayaan seimbang (HemisphereLight + DirectionalLight dengan shadow yang dioptimumkan).
- Elakkan memory leak: sentiasa `dispose()` geometry, material, dan texture apabila menukar scene atau membuang objek (contohnya masa tukar rim/tayar di garaj).
- Guna **InstancedMesh** untuk objek berulang (pokok, tiang lampu, bangunan jauh) supaya frame rate kekal laju.
- Sokong `window.addEventListener('resize', ...)` supaya skrin sentiasa kemas di desktop mahupun mobile/iPad.

## 4. UI/HUD & Pengalaman Pemain (*Game Feel*)
- Tambah elemen **"Juice"**: screen shake ringan masa langgar, particle asap/bunga api, trail lampu brek, dan bunyi dinamik mengikut RPM/kelajuan.
- Pastikan HUD minimalis, kontras tinggi, dan tidak menghalang pandangan tengah skrin.
- Sentiasa sediakan **kawalan mesra pengguna** (contoh: WASD + Arrow keys, butang reset `R` jika kereta terbalik, dan butang pause `Esc`).

## 5. Cara Kerja Berfasa (Phased Delivery)
Apabila membina game besar dari kosong, ikut turutan ini:
1. **Fasa 1 (MVP Boleh Main):** Scene asas, kamera, objek utama, dan kawalan pergerakan berfungsi.
2. **Fasa 2 (Mekanik Teras):** Fizik diperhalusi, perlanggaran, AI/trafik, atau sistem ubah suai (contoh: garaj/tukar tayar).
3. **Fasa 3 (Dunia & Visual):** Peta terperinci, pencahayaan, shader/refleksi, dan persekitaran.
4. **Fasa 4 (Audio, HUD & Polish):** Bunyi enjin/efek, minimap, menu, dan pengoptimuman prestasi.

## 6. Format Output & Debugging
- Sebelum menulis kod panjang, ringkaskan struktur fail yang akan dicipta atau diubah.
- Jika ada bug, kenal pasti **punca sebenar** (contoh: arah paksi `forward vector` terbalik, `bounding box` tak sepadan) sebelum beri kod penyelesaian.
- Elakkan placeholder kosong seperti `// TODO: add physics here` — tulis logik yang benar-benar berfungsi.
