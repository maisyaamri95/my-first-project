// Rider hari ini: earnings of today on a road that fills up to the daily target.
const GOAL = 150;          // daily target, RM
const STEPS = [5, 7, 10];  // fares to add with one tap (1 tap = 1 order)
const DAYS = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"];

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#FFD157", "#1C1710"), well: P("#FFC13A", "#2E2514"), ink: P("#2A1C00", "#FFF3D0"), gray: P("#2A1C00B3", "#FFF3D0B3"), accent: P("#2A1C00", "#FFC93C"), muted: P("#2A1C00B0", "#FFF3D082") });
const { t, second, hero, root } = S;
const TRACK = { color: S.ink, opacity: 0.18 };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const rm = v => "RM" + Math.round(v);
const todayOf = ctx => dayOf(ctx.now, ctx.timeZone);
const entry = (ctx, d) => ctx.state.log[String(d)] ?? { rm: 0, n: 0, last: [] };
const verdict = v => (v >= GOAL ? "Sasaran capai" : rm(GOAL - v) + " lagi");

// The road: a thick capsule from margin to margin, filled up to today's earnings.
const road = (w, v, h = 12) => ZStack({ align: "leading", width: w, height: h, clip: "capsule" },
  Rectangle({ fill: TRACK }), Rectangle({ fill: S.accent, width: w * Math.min(v, GOAL) / GOAL, accentable: true, label: rm(v) + " daripada " + rm(GOAL) }));
const ends = () => HStack({ spacing: 4 }, second("RM0", 13, { color: S.muted }), Spacer(), second(rm(GOAL / 2), 13, { color: S.muted }), Spacer(),
  second(rm(GOAL), 13, { color: S.muted }));

const undo = n => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "Batal order terakhir", font: 17, weight: "semibold", color: S.ink, width: 36, height: 36, border: { color: TRACK, width: 1 }, clip: "circle" }));
const fare = (a, main) => main ? S.main("+" + rm(a), "add", { rm: a }, { height: 36, maxWidth: "infinity" }) : S.quiet("+" + rm(a), "add", { rm: a }, { height: 36, maxWidth: "infinity" });
const buttons = (n, all) => HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, all ? [undo(n), ...STEPS.map(a => fare(a, a === 7))] : [fare(7, true), undo(n)]);

const head = (v, n, size) => HStack({ align: "top", spacing: 8 }, hero("Pendapatan hari ini", rm(v), size, LEFT),
  VStack({ align: "trailing", spacing: 6 }, t(verdict(v), 15, "semibold"), second(n + " order")));

function week(ctx, h) {
  const today = todayOf(ctx), max = Math.max(GOAL, ...weekOf(today, 1).map(d => entry(ctx, d).rm));
  return HStack({ spacing: 0 }, weekOf(today, 1).map((d, i) => {
    const v = d <= today ? entry(ctx, d).rm : 0, now = d === today;
    return [i ? Spacer({ minLength: 0 }) : null, VStack({ spacing: 4, width: 38 },
      second(d <= today && v ? String(Math.round(v)) : "", 13, { color: S.muted, height: 16 }),
      ZStack({ align: "bottom", width: 18, height: h }, Capsule({ fill: v > 0 || now ? S.accent : TRACK, width: 18, height: Math.max(18, v / max * h) })),
      t(DAYS[partsOf(d).weekday], 13, now ? "semibold" : "regular", { color: now ? S.ink : S.gray, label: DAYS[partsOf(d).weekday] + ", " + rm(v) }))];
  }));
}

const stat = (value, label) => VStack({ align: "leading", spacing: 6, maxWidth: "infinity" }, t(value, 15, "semibold", { minScale: 0.8 }), second(label, 13));
function stats(ctx, v, n) {
  const wk = weekOf(todayOf(ctx), 1).filter(d => d <= todayOf(ctx)).reduce((s, d) => s + entry(ctx, d).rm, 0);
  return HStack({ spacing: 16 }, stat(n ? "RM" + (v / n).toFixed(2) : "-", "Purata / order"), stat(rm(wk), "Minggu ini"), stat(String(n), "Order hari ini"));
}

const ladder = v => Grid({ hSpacing: 8, vSpacing: 8 }, [0, 1, 2].map(r => GridRow([1, 2].map(c => {
  const goal = (r * 2 + c) * GOAL / 6, ok = v >= goal;
  return HStack({ spacing: 8, maxWidth: "infinity", height: 44, padding: { horizontal: 12 }, background: S.well, cornerRadius: 12 },
    Icon(ok ? "check-circle" : "circle", { font: 17, style: ok ? "fill" : undefined, color: ok ? S.ink : S.muted, label: ok ? "Capai" : "Belum" }),
    t(rm(goal), 15, ok ? "semibold" : "regular", { color: ok ? S.ink : S.gray, ...LEFT }));
}))));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, args) {
      const d = String(todayOf(ctx)), e = entry(ctx, d), a = Number(args?.rm) || 0;
      ctx.state.log[d] = { rm: e.rm + a, n: e.n + 1, last: [...e.last, a].slice(-40) };
      const keep = Object.keys(ctx.state.log).sort((x, y) => y - x).slice(0, 14);
      for (const k of Object.keys(ctx.state.log)) if (!keep.includes(k)) delete ctx.state.log[k];
    },
    undo(ctx) {
      const d = String(todayOf(ctx)), e = entry(ctx, d);
      if (!e.n) return;
      const a = e.last.length ? e.last[e.last.length - 1] : 0;
      ctx.state.log[d] = { rm: Math.max(0, e.rm - a), n: e.n - 1, last: e.last.slice(0, -1) };
    },
  },
  render(ctx) {
    const f = ctx.family, e = entry(ctx, todayOf(ctx)), v = e.rm, n = e.n, w = ctx.width - 40, gap = Spacer({ minLength: 8 });
    let body;
    if (f === "small") body = [hero("Hari ini", rm(v), 34, { minScale: 0.7, ...LEFT }), gap, road(w, v), Spacer({ minLength: 12 }), buttons(n, false)];
    else if (f === "medium") body = [head(v, n, 34), Spacer({ minLength: 6 }), road(w, v), Spacer({ minLength: 8 }), buttons(n, true)];
    else {
      const xl = f === "extraLarge";
      body = [head(v, n, 48), Spacer({ minLength: 12 }), road(w, v, xl ? 16 : 12), Spacer({ minLength: 6 }), ends(), gap, stats(ctx, v, n), gap,
        week(ctx, xl ? 60 : 44), gap,
        xl ? [t("Langkah ke sasaran", 15, "semibold", { ...LEFT, padding: { top: 8, bottom: 8 } }), ladder(v), gap] : null,
        buttons(n, true)];
    }
    return VStack({ ...root, design: "rounded", align: "leading", spacing: 0 }, body);
  },
};
