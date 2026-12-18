import {
  CARS, carById, defaultTuning, Tuning, CarSpec, TIRES, RIMS, SUSPS, BRAKES, FINISHES, EXHAUSTS, STAGES, KITS,
  PAINTS, RIM_COLORS, GLOWS, UNDERGLOW_PRICE, partKey, rideHeightMin, camberMax, peakPower, topSpeed, gripOf,
  massOf, torqueAt, hpFrom, redlineOf, Option,
} from '../vehicle/TuningData';

// ------------------------------------------------------------------ save
export interface DynoRun { pts: [number, number, number][]; hp: number; hpRpm: number; nm: number; nmRpm: number; label: string }
export interface SaveData {
  money: number;
  car: string;
  cars: string[];
  tune: Record<string, Tuning>;
  parts: Record<string, string[]>;
  dyno: Record<string, DynoRun[]>;
  races: number;
  wins: number;
  parking: number[]; // best stars per parking level
  fuel: Record<string, number>; // litres in each car's tank
}
const KEY = 'klstreetmod_v1';

/** fuel tank size in litres */
export const tankOf = (id: string) => ({ saga: 40, pelanduk: 36, merbok: 40, rimau: 50, seladang: 60 } as Record<string, number>)[id] ?? 45;

export function loadSave(from?: unknown): SaveData {
  let s: Partial<SaveData> | null = (from as Partial<SaveData>) ?? null;
  if (!s) { try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; } }
  const d: SaveData = { money: 3000, car: 'saga', cars: ['saga', 'pelanduk'], tune: {}, parts: {}, dyno: {}, races: 0, wins: 0, parking: [], fuel: {}, ...(s || {}) };
  d.fuel = d.fuel || {};
  // older saves: hand over the Saga once and drive it
  if (!d.cars.includes('saga')) { d.cars.unshift('saga'); d.car = 'saga'; }
  for (const c of CARS) {
    d.tune[c.id] = { ...defaultTuning(c), ...(d.tune[c.id] || {}) };
    if (d.tune[c.id].plate === 'WXY 1234') d.tune[c.id].plate = 'BRW 2346'; // old default plate
    d.parts[c.id] = d.parts[c.id] || [];
    d.dyno[c.id] = d.dyno[c.id] || [];
    if (typeof d.fuel[c.id] !== 'number') d.fuel[c.id] = tankOf(c.id);
  }
  if (!d.cars.includes(d.car)) d.car = d.cars[0];
  return d;
}
export function writeSave(s: SaveData): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep playing */ }
}

const rm = (n: number) => 'RM' + Math.round(n).toLocaleString('en-MY');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export interface GarageHooks {
  apply(t: Tuning): void;
  switchCar(id: string): void;
  exit(): void;
  dynoFrame(rpm: number, throttle: number, running: boolean): void;
  toast(msg: string): void;
  cash(): void;
}

type Tab = 'car' | 'wheels' | 'susp' | 'body' | 'engine' | 'dyno';
const TABS: [Tab, string][] = [['car', 'Kereta'], ['wheels', 'Tayar & Rim'], ['susp', 'Suspensi & Stance'], ['body', 'Body & Cat'], ['engine', 'Enjin & Ekzos'], ['dyno', 'Dyno']];

export class GarageUI {
  tab: Tab = 'wheels';
  isOpen = false;
  private dynoRunning = false;

  constructor(private el: HTMLElement, public save: SaveData, private hooks: GarageHooks) {
    el.addEventListener('click', e => this.onClick(e));
    el.addEventListener('input', e => this.onInput(e));
    el.addEventListener('change', e => this.onChange(e));
  }

  get spec(): CarSpec { return carById(this.save.car); }
  get tune(): Tuning { return this.save.tune[this.save.car]; }

  open(): void { this.isOpen = true; this.el.hidden = false; this.render(); }
  close(): void { this.isOpen = false; this.el.hidden = true; this.dynoRunning = false; }

  private owns(key: string, price: number): boolean { return price === 0 || this.save.parts[this.save.car].includes(key); }

  private buy(key: string, price: number, name: string): boolean {
    if (this.owns(key, price)) return true;
    if (this.save.money < price) { this.hooks.toast(`Duit tak cukup untuk ${name}. Perlu ${rm(price)}.`); return false; }
    this.save.money -= price;
    this.save.parts[this.save.car].push(key);
    this.hooks.toast(`Dibeli: ${name} (−${rm(price)})`);
    this.hooks.cash();
    return true;
  }

  private commit(rerender = true): void {
    writeSave(this.save);
    this.hooks.apply(this.tune);
    if (rerender) this.render(); else this.renderStats();
  }

  // ---------------------------------------------------------------- events
  private onClick(e: Event): void {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
    if (!b) return;
    const a = b.dataset.a!, v = b.dataset.v ?? '';
    const t = this.tune;
    if (a === 'tab') { this.tab = v as Tab; this.render(); return; }
    if (a === 'exit') { this.hooks.exit(); return; }
    if (a === 'opt') {
      const [group, id] = v.split(':');
      const list = { tire: TIRES, rim: RIMS, susp: SUSPS, brakes: BRAKES, finish: FINISHES, exhaust: EXHAUSTS, stage: STAGES }[group] as Option<string>[];
      const o = list.find(x => x.id === id)!;
      if (!this.buy(partKey(group, id), o.price, o.name)) return;
      if (group === 'stage') t.stage = +id;
      else (t as unknown as Record<string, string>)[group] = id;
      if (group === 'rim' && id === 'premium' && t.rimSize < 15) t.rimSize = 15;
      if (group === 'susp') {
        t.rideHeight = Math.max(t.rideHeight, rideHeightMin(t));
        t.camberF = Math.min(t.camberF, camberMax(t));
        t.camberR = Math.min(t.camberR, camberMax(t));
      }
      this.commit();
      return;
    }
    if (a === 'kit') {
      const k = KITS.find(x => x.id === v)!;
      if (!t[k.id] && !this.buy(k.id, k.price, k.name)) return;
      t[k.id] = !t[k.id];
      this.commit();
      return;
    }
    if (a === 'paint') { t.paint = v; this.commit(); return; }
    if (a === 'rimColor') { t.rimColor = v; this.commit(); return; }
    if (a === 'glow') {
      if (v && !this.buy('underglow', UNDERGLOW_PRICE, 'Underglow')) return;
      t.underglow = v; this.commit(); return;
    }
    if (a === 'gear') { t.manual = v === 'manual'; this.commit(); return; }
    if (a === 'reset') {
      const keep = { paint: t.paint, plate: t.plate };
      Object.assign(t, defaultTuning(this.spec), keep, { tire: t.tire, rim: t.rim, susp: t.susp, brakes: t.brakes, finish: t.finish, stage: t.stage, exhaust: t.exhaust, rimColor: t.rimColor });
      this.commit();
      return;
    }
    if (a === 'car') {
      const spec = carById(v);
      if (!this.save.cars.includes(v)) {
        if (this.save.money < spec.price) { this.hooks.toast(`Perlu ${rm(spec.price)} untuk beli ${spec.name}.`); return; }
        this.save.money -= spec.price;
        this.save.cars.push(v);
        this.hooks.toast(`Tahniah! ${spec.name} kini milik anda.`);
        this.hooks.cash();
      }
      this.save.car = v;
      writeSave(this.save);
      this.hooks.switchCar(v);
      this.render();
      return;
    }
    if (a === 'dyno') { this.runDyno(); return; }
  }

  private onInput(e: Event): void {
    const inp = e.target as HTMLInputElement;
    const k = inp.dataset.r as keyof Tuning | undefined;
    if (!k) return;
    const t = this.tune as unknown as Record<string, number>;
    t[k] = +inp.value;
    const out = this.el.querySelector<HTMLElement>(`[data-out="${k}"]`);
    if (out) out.textContent = this.fmtRange(k, +inp.value);
    this.commit(false);
  }

  private onChange(e: Event): void {
    const inp = e.target as HTMLInputElement;
    if (inp.id === 'gPlate') {
      this.tune.plate = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 9) || 'BRW 2346';
      this.commit();
    }
    if (inp.id === 'gPaint') { this.tune.paint = inp.value; this.commit(); }
  }

  private fmtRange(k: string, v: number): string {
    switch (k) {
      case 'rideHeight': return (v * 100).toFixed(0) + ' cm';
      case 'camberF': case 'camberR': return '−' + v.toFixed(1) + '°';
      case 'spacer': return (v * 1000).toFixed(0) + ' mm';
      case 'finalDrive': return v.toFixed(2);
      case 'rimSize': return v + '"';
      case 'tint': return Math.round(v * 100) + '%';
    }
    return String(v);
  }

  // ---------------------------------------------------------------- render
  render(): void {
    const s = this.spec;
    this.el.innerHTML = `
      <div class="g-head">
        <div><h2>Bengkel Kereta</h2><p>${esc(s.name)} · ${esc(this.tune.plate)}</p></div>
        <div class="g-cash">${rm(this.save.money)}</div>
        <button class="g-exit" data-a="exit">Keluar ✕</button>
      </div>
      <div class="g-stats" id="gStats"></div>
      <div class="g-tabs" role="tablist">${TABS.map(([id, n]) => `<button role="tab" aria-selected="${this.tab === id}" data-a="tab" data-v="${id}">${n}</button>`).join('')}</div>
      <div class="g-body">${this.body()}</div>`;
    this.renderStats();
    if (this.tab === 'dyno') this.drawDyno();
  }

  renderStats(): void {
    const box = this.el.querySelector('#gStats');
    if (!box) return;
    const s = this.spec, t = this.tune;
    const pk = peakPower(s, t), top = topSpeed(s, t), g = gripOf(t), m = massOf(s, t);
    const rows: [string, string, number][] = [
      ['Kuasa', `${pk.hp.toFixed(0)} hp`, pk.hp / 400],
      ['Tork', `${pk.nm.toFixed(0)} Nm`, pk.nm / 550],
      ['Laju maks', `${top.toFixed(0)} km/j`, (top - 100) / 200],
      ['Grip', `${((g.front + g.rear) / 2).toFixed(2)} g`, ((g.front + g.rear) / 2 - 0.7) / 0.8],
      ['Berat', `${m.toFixed(0)} kg`, 1 - (m - 600) / 900],
    ];
    box.innerHTML = rows.map(([n, v, f]) => `<div><span>${n}<b>${v}</b></span><i><em style="width:${Math.max(4, Math.min(100, f * 100))}%"></em></i></div>`).join('');
  }

  private optList(group: string, list: Option<string>[], current: string, stat?: (id: string) => string): string {
    return `<div class="g-grid">${list.map(o => {
      const owned = this.owns(partKey(group, o.id), o.price);
      const on = current === o.id;
      return `<button class="g-card" aria-pressed="${on}" data-a="opt" data-v="${group}:${o.id}">
        <b>${o.name}</b><small>${o.note}</small>${stat ? `<small class="g-stat">${stat(o.id)}</small>` : ''}
        <span class="g-price">${on ? 'Dipasang' : owned ? 'Pasang' : rm(o.price)}</span></button>`;
    }).join('')}</div>`;
  }

  private range(k: keyof Tuning, label: string, min: number, max: number, step: number, note = ''): string {
    const v = this.tune[k] as number;
    return `<label class="g-range"><span>${label}<b data-out="${k}">${this.fmtRange(k, v)}</b></span>
      <input type="range" id="r-${k}" data-r="${k}" min="${min}" max="${max}" step="${step}" value="${v}">${note ? `<small>${note}</small>` : ''}</label>`;
  }

  private swatches(a: string, list: [string, string][], cur: string): string {
    return `<div class="g-sw">${list.map(([c, n]) => `<button data-a="${a}" data-v="${c}" aria-pressed="${cur === c}" title="${n}" style="--c:${c || '#333'}"><i></i><span>${n}</span></button>`).join('')}</div>`;
  }

  private body(): string {
    const t = this.tune, s = this.spec;
    switch (this.tab) {
      case 'car':
        return `<div class="g-grid">${CARS.map(c => {
          const own = this.save.cars.includes(c.id), pk = peakPower(c, defaultTuning(c));
          return `<button class="g-card" aria-pressed="${this.save.car === c.id}" data-a="car" data-v="${c.id}">
            <b>${c.name}</b><small>${c.desc}</small>
            <small class="g-stat">${pk.hp.toFixed(0)} hp · ${c.mass} kg · ${c.drive}</small>
            <span class="g-price">${this.save.car === c.id ? 'Sedang dipandu' : own ? 'Pandu' : rm(c.price)}</span></button>`;
        }).join('')}</div>
        <label class="g-range"><span>Nombor plat</span><input id="gPlate" maxlength="9" value="${esc(t.plate)}" autocomplete="off"></label>
        <p class="g-note">Tiap kereta simpan mod sendiri. Duit dapat dari lumba (R) dan drift.</p>`;
      case 'wheels':
        return `<h3>Jenis tayar</h3>${this.optList('tire', TIRES, t.tire, id => id === 'semislick' ? 'Grip ★★★ · Drift ★' : id === 'drift' ? 'Grip ★★ · Drift ★★★' : 'Grip ★★ · Drift ★★')}
          <h3>Rim</h3>${this.optList('rim', RIMS, t.rim)}
          <h3>Warna rim</h3>${this.swatches('rimColor', RIM_COLORS, t.rimColor)}
          ${this.range('rimSize', 'Saiz rim', 13, 18, 1, 'Rim besar = tayar lebih nipis & lebar.')}
          <h3>Brek</h3>${this.optList('brakes', BRAKES, t.brakes)}`;
      case 'susp':
        return `<h3>Suspensi</h3>${this.optList('susp', SUSPS, t.susp)}
          ${this.range('rideHeight', 'Ketinggian (ride height)', rideHeightMin(t), 0.04, 0.005, t.susp === 'coilover' ? 'Coilover: boleh slam habis.' : 'Pasang coilover untuk turun lagi rendah.')}
          ${this.range('camberF', 'Camber depan', 0, camberMax(t), 0.5)}
          ${this.range('camberR', 'Camber belakang', 0, camberMax(t), 0.5, 'Camber sikit (1–3°) tambah grip. Lebih dari itu nampak stance, tapi grip turun.')}
          ${this.range('spacer', 'Spacer roda (offset)', 0, 0.06, 0.005, 'Roda keluar ke flush dengan fender.')}
          <button class="g-ghost" data-a="reset">Set semula sudut & ketinggian</button>`;
      case 'body':
        return `<h3>Warna cat</h3>${this.swatches('paint', PAINTS, t.paint)}
          <label class="g-range"><span>Warna sendiri</span><input type="color" id="gPaint" value="${t.paint}"></label>
          <h3>Kemasan cat</h3>${this.optList('finish', FINISHES, t.finish)}
          <h3>Bodykit</h3><div class="g-grid">${KITS.map(k => {
            const owned = this.owns(k.id, k.price);
            return `<button class="g-card" aria-pressed="${t[k.id]}" data-a="kit" data-v="${k.id}"><b>${k.name}</b><small>${k.note}</small>
              <span class="g-price">${t[k.id] ? 'Dipasang · tanggal' : owned ? 'Pasang' : rm(k.price)}</span></button>`;
          }).join('')}</div>
          ${this.range('tint', 'Tinted cermin', 0, 0.9, 0.05, 'Ikut undang-undang JPJ: cermin depan tak boleh gelap sangat!')}
          <h3>Underglow neon ${this.owns('underglow', UNDERGLOW_PRICE) ? '' : `<small>(${rm(UNDERGLOW_PRICE)})</small>`}</h3>${this.swatches('glow', GLOWS, t.underglow)}`;
      case 'engine': {
        const stat = (id: string) => { const pk = peakPower(s, { ...t, stage: +id }); return `${pk.hp.toFixed(0)} hp · ${pk.nm.toFixed(0)} Nm`; };
        return `<h3>Tahap enjin</h3>${this.optList('stage', STAGES, String(t.stage), stat)}
          <h3>Ekzos</h3>${this.optList('exhaust', EXHAUSTS, t.exhaust)}
          ${this.range('finalDrive', 'Final drive (gear akhir)', +(s.fd - 0.8).toFixed(2), +(s.fd + 0.8).toFixed(2), 0.05, 'Tinggi = pecutan laju, top speed rendah. Rendah = sebaliknya. Uji di Dyno & highway.')}
          <h3>Gearbox</h3><div class="g-grid">
            <button class="g-card" aria-pressed="${!t.manual}" data-a="gear" data-v="auto"><b>Auto</b><small>Tukar gear sendiri.</small></button>
            <button class="g-card" aria-pressed="${t.manual}" data-a="gear" data-v="manual"><b>Manual</b><small>Shift/X naik gear, Ctrl/Z turun gear.</small></button></div>`;
      }
      case 'dyno': {
        const runs = this.save.dyno[s.id];
        const last = runs[runs.length - 1], prev = runs[runs.length - 2];
        const diff = last && prev ? last.hp - prev.hp : 0;
        return `<div class="g-dyno"><canvas id="gDyno" width="720" height="380"></canvas>
          <div class="g-dyno-row">
            <button class="g-go" data-a="dyno" ${this.dynoRunning ? 'disabled' : ''}>${this.dynoRunning ? 'Sedang tarik…' : 'Mula dyno run'}</button>
            <div class="g-read">${last ? `<b>${last.hp.toFixed(1)} whp</b> @ ${last.hpRpm} rpm<br><b>${last.nm.toFixed(0)} Nm</b> @ ${last.nmRpm} rpm${prev ? `<br><span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${diff.toFixed(1)} hp vs run sebelum</span>` : ''}` : 'Belum ada run. Tekan butang untuk tarik kereta di atas roller.'}</div>
          </div><p class="g-note">Garis kuning = kuasa (hp), biru = tork (Nm). Garis kelabu = run sebelum. Tukar mod enjin/ekzos/final drive dan run semula untuk banding.</p></div>`;
      }
    }
  }

  // ---------------------------------------------------------------- dyno
  private drawDyno(live?: [number, number, number][]): void {
    const cv = this.el.querySelector<HTMLCanvasElement>('#gDyno');
    if (!cv) return;
    const c = cv.getContext('2d')!, W = cv.width, H = cv.height;
    const s = this.spec, t = this.tune;
    const rl = redlineOf(s, t) + 300;
    const runs = this.save.dyno[s.id];
    const allPts = [...runs.slice(-2).flatMap(r => r.pts), ...(live || [])];
    const maxHp = Math.max(100, ...allPts.map(p => p[1])) * 1.15;
    const maxNm = Math.max(150, ...allPts.map(p => p[2])) * 1.15;
    const L = 52, R = W - 52, T = 18, B = H - 36;
    const x = (r: number) => L + (r - 1000) / (rl - 1000) * (R - L);
    c.fillStyle = '#0f1115'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#262a33'; c.lineWidth = 1; c.font = '13px Barlow, sans-serif'; c.fillStyle = '#8b93a3';
    for (let r = 1000; r <= rl; r += 1000) { c.beginPath(); c.moveTo(x(r), T); c.lineTo(x(r), B); c.stroke(); c.textAlign = 'center'; c.fillText(String(r / 1000) + 'k', x(r), H - 14); }
    for (let i = 0; i <= 4; i++) {
      const y = B - (B - T) * i / 4;
      c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke();
      c.textAlign = 'right'; c.fillStyle = '#ffd21f'; c.fillText((maxHp * i / 4).toFixed(0), L - 8, y + 4);
      c.textAlign = 'left'; c.fillStyle = '#4fb6ff'; c.fillText((maxNm * i / 4).toFixed(0), R + 8, y + 4);
    }
    c.textAlign = 'left'; c.fillStyle = '#8b93a3'; c.fillText('rpm', R - 20, H - 14);
    const line = (pts: [number, number, number][], k: 1 | 2, col: string, w: number) => {
      if (pts.length < 2) return;
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      pts.forEach((p, i) => { const yy = B - (p[k] / (k === 1 ? maxHp : maxNm)) * (B - T); if (i) c.lineTo(x(p[0]), yy); else c.moveTo(x(p[0]), yy); });
      c.stroke();
    };
    const prev = live ? runs[runs.length - 1] : runs[runs.length - 2];
    const cur = live ? null : runs[runs.length - 1];
    if (prev) { line(prev.pts, 1, '#5a5f6b', 2); line(prev.pts, 2, '#3d424d', 2); }
    const draw = live || cur?.pts;
    if (draw) { line(draw, 2, '#4fb6ff', 3); line(draw, 1, '#ffd21f', 3.5); }
    // redline
    c.fillStyle = 'rgba(255,59,47,.15)'; c.fillRect(x(redlineOf(s, t)), T, R - x(redlineOf(s, t)), B - T);
  }

  private runDyno(): void {
    if (this.dynoRunning) return;
    this.dynoRunning = true;
    this.render();
    const s = this.spec, t = { ...this.tune };
    const rl = redlineOf(s, t);
    const pts: [number, number, number][] = [];
    const start = performance.now(), dur = 5200;
    let lastR = 0;
    const step = (now: number) => {
      if (!this.isOpen || this.tab !== 'dyno') { this.dynoRunning = false; this.hooks.dynoFrame(900, 0, false); return; }
      const k = (now - start) / dur;
      if (k < 0.12) { this.hooks.dynoFrame(1500, 0.3, true); requestAnimationFrame(step); return; }
      const rpm = Math.min(rl, 1500 + (rl - 1500) * Math.min(1, (k - 0.12) / 0.8));
      while (lastR + 100 <= rpm) {
        lastR = lastR ? lastR + 100 : 1500;
        const q = torqueAt(s, t, lastR).torque * 0.86 * (1 + (Math.random() - 0.5) * 0.015); // ~14% drivetrain loss at wheels
        pts.push([lastR, hpFrom(q, lastR), q]);
      }
      this.hooks.dynoFrame(rpm, 1, true);
      this.drawDyno(pts);
      if (k < 0.95) { requestAnimationFrame(step); return; }
      let hp = 0, hpRpm = 0, nm = 0, nmRpm = 0;
      for (const p of pts) { if (p[1] > hp) { hp = p[1]; hpRpm = p[0]; } if (p[2] > nm) { nm = p[2]; nmRpm = p[0]; } }
      const runs = this.save.dyno[s.id];
      runs.push({ pts: pts.filter((_, i) => i % 2 === 0), hp, hpRpm, nm, nmRpm, label: `Stage ${t.stage}` });
      if (runs.length > 5) runs.shift();
      writeSave(this.save);
      this.dynoRunning = false;
      this.hooks.dynoFrame(900, 0, false);
      this.render();
    };
    requestAnimationFrame(step);
  }
}
