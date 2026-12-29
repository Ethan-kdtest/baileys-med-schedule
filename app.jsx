// medlog.jsx — Weekly medication tracker for Bailey

// ── Defaults (tweakable + persisted) ───────────────────────────────────────
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dogName": "",
  "petType": "dog",
  "breed": "",
  "dob": "",
  "color": "",
  "gender": "",
  "weight": "",
  "weightUnit": "lb",
  "allergies": "",
  "diagnosis": "",
  "healthProblems": "",
  "specialNeeds": "",
  "photo": "",
  "medicines": [],
  "weekStartsMonday": true,
  "showWithFood": true,
  "theme": "cream",
  "minimalPrint": true,
  "foodBoxes": true,
  "instructions": "",
  "instructionsRu": "",
  "instructionsRuFrom": "",
  "instructionsRussian": false,
  "view": "week",
  "customStart": "",
  "customEnd": ""
}/*EDITMODE-END*/;

// Build the dose-slot list dynamically from the medicines array. Slot IDs
// are stable per medicine so logged doses persist across name/time edits.
const medDoseTimes = (m) => {
  const start = m.startTime || m.amTime || "08:00";
  const interval = Math.max(1, Math.min(24, Number(m.intervalHours) || 12));
  const [sh, sm] = start.split(":").map((x) => parseInt(x, 10) || 0);
  const startMin = sh * 60 + sm;
  const count = Math.max(1, Math.floor(24 / interval));
  const times = [];
  for (let i = 0; i < count; i++) {
    const total = (startMin + i * interval * 60) % (24 * 60);
    const h = Math.floor(total / 60), mm = total % 60;
    times.push(`${String(h).padStart(2,"0")}:${String(mm).padStart(2,"0")}`);
  }
  return times;
};
const sessionLabel = (hm) => { const h = parseInt(hm.split(":")[0], 10) || 0; if (h < 12) return "Morning"; if (h < 17) return "Afternoon"; if (h < 21) return "Evening"; return "Night"; };
const buildSlots = (medicines) => {
  const list = Array.isArray(medicines) ? medicines : [];
  const slots = [];
  for (const m of list) {
    medDoseTimes(m).forEach((hm, i) => {
      slots.push({ id: `${m.id}-${i}`, session: sessionLabel(hm).toLowerCase(), medId: m.id, medName: m.name, hm, label: `${sessionLabel(hm)} · ${m.name}` });
    });
  }
  slots.sort((a, b) => a.hm.localeCompare(b.hm) || a.medId.localeCompare(b.medId));
  return slots;
};
const slotsFromTweaks = (t) => buildSlots(t.medicines);

// ── Medication icons ────────────────────────────────────────────────────────
const MED_ICONS = [
  { id: "capsule", label: "Capsule" },
  { id: "pill",    label: "Pill" },
  { id: "liquid",  label: "Liquid" },
  { id: "cross",   label: "Other" },
];
// Optional colour per medication, printed behind its boxes (month and custom).
const MED_COLORS = ["#ffd6a5", "#fdffb6", "#caffbf", "#a0e7f5", "#bdb2ff", "#ffc6e0"];
// Any color is mixed with white until it is light enough for pen marks to show.
const printTint = (color) => {
  if (!/^#[0-9a-f]{6}$/i.test(color || "")) return "";
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
  const mix = Math.min(1, 28 / Math.max(1, 255 - lum));
  return "#" + rgb.map((c) => Math.round(255 - (255 - c) * mix).toString(16).padStart(2, "0")).join("");
};
const medColorProps = (color) => {
  const tint = printTint(color);
  return tint ? { "data-med-color": "", style: { "--med": tint } } : {};
};
function MedIcon({ type, size = 18, color = "currentColor" }) {
  const s = size;
  // Unique per icon: a shared id breaks when the first icon using it is hidden.
  const clipId = "cap-" + React.useId().replace(/:/g, "");
  if (type === "pill") {
    // White round tablet with score line, soft pink edge
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#fafafa" stroke="#d97a8a" strokeWidth="1.4" />
        <path d="M5 12 H19" stroke="#c96374" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === "liquid") {
    // Amber liquid medicine bottle with dropper cap
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="9" y="2.5" width="6" height="3" rx="1" fill="#7a8794" stroke="#4d5663" strokeWidth="0.9" />
        <path d="M7 8 h10 v11 a3 3 0 0 1 -3 3 H10 a3 3 0 0 1 -3 -3 z" fill="#f0c97a" stroke="#a87425" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M7 13 h10 v6 a3 3 0 0 1 -3 3 H10 a3 3 0 0 1 -3 -3 z" fill="#e09a3a" />
        <rect x="9.5" y="9.5" width="2.5" height="2.5" rx="0.4" fill="#fff8df" opacity="0.7" />
      </svg>
    );
  }
  if (type === "cross") {
    // Red medical cross on rounded white square
    return (
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#e63946" stroke="#a51d2a" strokeWidth="0.9" />
        <path d="M12 6.5 v11 M6.5 12 h11" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  // Capsule: white half + orange half, split diagonally
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect x="2" y="9" width="20" height="6" rx="3" transform="rotate(-30 12 12)" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="-2" y="0" width="14" height="24" fill="#fafafa" />
        <rect x="12" y="0" width="14" height="24" fill="#ef7a3a" />
      </g>
      <rect x="2" y="9" width="20" height="6" rx="3" transform="rotate(-30 12 12)" fill="none" stroke="#7a4a1f" strokeWidth="0.9" />
      <path d="M9 5.5 L15 18.5" stroke="#7a4a1f" strokeWidth="0.9" />
    </svg>
  );
}

// Theme palettes — each defines accent + tint hues. Lightness/chroma stay
// roughly stable so the design's calm feel transfers across themes.
const THEMES = {
  cream: {
    label: "Cream",
    swatch: ["#e9dfb8", "#9bb39a", "#d9b889"],
    vars: {
      "--bg":         "oklch(0.972 0.012 82)",
      "--bg-2":       "oklch(0.955 0.014 80)",
      "--card":       "oklch(0.992 0.008 82)",
      "--ink":        "oklch(0.22 0.015 60)",
      "--ink-2":      "oklch(0.42 0.012 60)",
      "--ink-3":      "oklch(0.62 0.010 60)",
      "--line":       "oklch(0.88 0.012 75)",
      "--line-2":     "oklch(0.93 0.010 75)",
      "--sage":       "oklch(0.58 0.07 148)",
      "--sage-bg":    "oklch(0.93 0.045 148)",
      "--sage-line":  "oklch(0.78 0.06 148)",
      "--amber":      "oklch(0.62 0.13 65)",
      "--amber-bg":   "oklch(0.94 0.055 75)",
      "--amber-line": "oklch(0.82 0.08 70)",
      "--rose":       "oklch(0.58 0.12 25)",
      "--rose-bg":    "oklch(0.95 0.04 30)",
      "--tint-1":     "oklch(0.95 0.04 75 / 0.55)",
      "--tint-2":     "oklch(0.93 0.04 145 / 0.35)",
    },
  },
  sky: {
    label: "Sky",
    swatch: ["#dde9f5", "#7aa6d6", "#c9b9e1"],
    vars: {
      "--bg":         "oklch(0.975 0.010 240)",
      "--bg-2":       "oklch(0.955 0.012 240)",
      "--card":       "oklch(0.992 0.006 240)",
      "--ink":        "oklch(0.23 0.020 250)",
      "--ink-2":      "oklch(0.44 0.015 250)",
      "--ink-3":      "oklch(0.62 0.012 250)",
      "--line":       "oklch(0.88 0.014 240)",
      "--line-2":     "oklch(0.93 0.012 240)",
      "--sage":       "oklch(0.55 0.10 245)",
      "--sage-bg":    "oklch(0.93 0.045 245)",
      "--sage-line":  "oklch(0.78 0.07 245)",
      "--amber":      "oklch(0.60 0.13 35)",
      "--amber-bg":   "oklch(0.94 0.055 35)",
      "--amber-line": "oklch(0.80 0.08 35)",
      "--rose":       "oklch(0.58 0.12 25)",
      "--rose-bg":    "oklch(0.95 0.04 30)",
      "--tint-1":     "oklch(0.93 0.04 245 / 0.55)",
      "--tint-2":     "oklch(0.93 0.04 290 / 0.30)",
    },
  },
  rose: {
    label: "Rose",
    swatch: ["#f3dfe2", "#c98896", "#d9c2b1"],
    vars: {
      "--bg":         "oklch(0.975 0.010 25)",
      "--bg-2":       "oklch(0.955 0.014 22)",
      "--card":       "oklch(0.992 0.008 25)",
      "--ink":        "oklch(0.24 0.020 20)",
      "--ink-2":      "oklch(0.44 0.015 20)",
      "--ink-3":      "oklch(0.62 0.012 20)",
      "--line":       "oklch(0.88 0.014 20)",
      "--line-2":     "oklch(0.93 0.012 20)",
      "--sage":       "oklch(0.58 0.11 15)",
      "--sage-bg":    "oklch(0.94 0.045 15)",
      "--sage-line":  "oklch(0.80 0.08 15)",
      "--amber":      "oklch(0.60 0.13 65)",
      "--amber-bg":   "oklch(0.94 0.055 65)",
      "--amber-line": "oklch(0.80 0.08 65)",
      "--rose":       "oklch(0.55 0.13 10)",
      "--rose-bg":    "oklch(0.94 0.05 10)",
      "--tint-1":     "oklch(0.94 0.04 15 / 0.55)",
      "--tint-2":     "oklch(0.93 0.04 60 / 0.30)",
    },
  },
  forest: {
    label: "Forest",
    swatch: ["#dee5d6", "#5e8a5c", "#cdb98b"],
    vars: {
      "--bg":         "oklch(0.965 0.014 130)",
      "--bg-2":       "oklch(0.945 0.016 130)",
      "--card":       "oklch(0.985 0.010 130)",
      "--ink":        "oklch(0.22 0.020 145)",
      "--ink-2":      "oklch(0.42 0.015 145)",
      "--ink-3":      "oklch(0.60 0.012 145)",
      "--line":       "oklch(0.86 0.016 130)",
      "--line-2":     "oklch(0.92 0.012 130)",
      "--sage":       "oklch(0.50 0.09 145)",
      "--sage-bg":    "oklch(0.92 0.05 140)",
      "--sage-line":  "oklch(0.74 0.07 145)",
      "--amber":      "oklch(0.62 0.13 75)",
      "--amber-bg":   "oklch(0.94 0.055 80)",
      "--amber-line": "oklch(0.80 0.08 75)",
      "--rose":       "oklch(0.55 0.13 25)",
      "--rose-bg":    "oklch(0.94 0.05 30)",
      "--tint-1":     "oklch(0.92 0.05 130 / 0.55)",
      "--tint-2":     "oklch(0.92 0.04 90 / 0.30)",
    },
  },
  graphite: {
    label: "Graphite",
    swatch: ["#e2e2e0", "#3f3f3d", "#a99a76"],
    vars: {
      "--bg":         "oklch(0.972 0.003 80)",
      "--bg-2":       "oklch(0.955 0.004 80)",
      "--card":       "oklch(0.992 0.002 80)",
      "--ink":        "oklch(0.20 0.005 60)",
      "--ink-2":      "oklch(0.42 0.004 60)",
      "--ink-3":      "oklch(0.62 0.004 60)",
      "--line":       "oklch(0.86 0.004 60)",
      "--line-2":     "oklch(0.92 0.003 60)",
      "--sage":       "oklch(0.32 0.010 60)",
      "--sage-bg":    "oklch(0.92 0.005 60)",
      "--sage-line":  "oklch(0.70 0.008 60)",
      "--amber":      "oklch(0.55 0.14 60)",
      "--amber-bg":   "oklch(0.94 0.05 70)",
      "--amber-line": "oklch(0.80 0.07 65)",
      "--rose":       "oklch(0.55 0.13 25)",
      "--rose-bg":    "oklch(0.94 0.05 30)",
      "--tint-1":     "oklch(0.94 0.005 60 / 0.4)",
      "--tint-2":     "oklch(0.92 0.005 60 / 0.3)",
    },
  },
  dark: {
    label: "Dark",
    swatch: ["#1a1b1e", "#9bb39a", "#d9b889"],
    vars: {
      "--bg":         "oklch(0.18 0.006 260)",
      "--bg-2":       "oklch(0.22 0.008 260)",
      "--card":       "oklch(0.24 0.008 260)",
      "--ink":        "oklch(0.95 0.008 80)",
      "--ink-2":      "oklch(0.78 0.008 80)",
      "--ink-3":      "oklch(0.62 0.008 80)",
      "--line":       "oklch(0.34 0.010 260)",
      "--line-2":     "oklch(0.28 0.010 260)",
      "--sage":       "oklch(0.72 0.10 148)",
      "--sage-bg":    "oklch(0.32 0.05 148)",
      "--sage-line":  "oklch(0.50 0.08 148)",
      "--amber":      "oklch(0.78 0.14 70)",
      "--amber-bg":   "oklch(0.34 0.07 70)",
      "--amber-line": "oklch(0.55 0.10 70)",
      "--rose":       "oklch(0.72 0.13 22)",
      "--rose-bg":    "oklch(0.32 0.07 22)",
      "--tint-1":     "oklch(0.30 0.02 80 / 0.45)",
      "--tint-2":     "oklch(0.28 0.02 145 / 0.35)",
    },
  },
};

// ── Date helpers ───────────────────────────────────────────────────────────
const DAYS_LONG  = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DAYS_SHORT = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const isoDay = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const startOfWeek = (d, mondayStart) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const dow = x.getDay();
  const offset = mondayStart ? (dow === 0 ? 6 : dow - 1) : dow;
  x.setDate(x.getDate() - offset);
  return x;
};

const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const parseHM = (hm) => {
  const [h, m] = hm.split(":").map(Number);
  return { h: h || 0, m: m || 0 };
};

const addMinutes = (hm, mins) => {
  const { h, m } = parseHM(hm);
  const total = h * 60 + m + mins;
  const nh = Math.floor((total % (24 * 60) + 24 * 60) % (24 * 60) / 60);
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
};

const formatTime12 = (hm) => {
  const { h, m } = parseHM(hm);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
};

const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const fmtRange = (start, end) => {
  const sM = MONTHS_SHORT[start.getMonth()];
  const eM = MONTHS_SHORT[end.getMonth()];
  const sD = start.getDate();
  const eD = end.getDate();
  const sY = start.getFullYear();
  const eY = end.getFullYear();
  if (sY !== eY) return `${sM} ${sD}, ${sY} – ${eM} ${eD}, ${eY}`;
  if (sM !== eM) return `${sM} ${sD} – ${eM} ${eD}, ${sY}`;
  return `${sM} ${sD}–${eD}, ${sY}`;
};

// ── Session-only data ──────────────────────────────────────────────────────
// Nothing is written to browser storage: the page always opens with the sample
// below, real data is loaded with "Import history" and is gone once the page is
// left or reloaded.
// Versions before this one did save to localStorage; what they left behind is
// offered as a one-time download and then removed.
const OLD_KEYS = ["baileys-med-log/v1", "baileys-med-log/tweaks/v1", "baileys-med-log/schedule-collapsed"];
const readOldData = () => {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const log = read(OLD_KEYS[0]), tweaks = read(OLD_KEYS[1]);
  return (log && Object.keys(log).length) || tweaks ? { log: log || {}, tweaks: tweaks || {} } : null;
};
const removeOldData = () => { try { OLD_KEYS.forEach((k) => localStorage.removeItem(k)); } catch (e) {} };

const downloadHistory = (tweaks, log) => {
  const payload = { app: "baileys-med-schedule", version: 1, exportedAt: new Date().toISOString(), tweaks, log };
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  const name = (tweaks.dogName || "pet").replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "pet";
  a.href = url; a.download = `${name}-med-history-${isoDay(new Date())}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const SAMPLE_PHOTO = "data:image/jpeg;base64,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";

const SAMPLE_INSTRUCTIONS = [
  "- Should not have any salt or human food",
  "- Only feed him his pre-packaged food in the fridge",
  "- He should go outside in the backyard every 1-2 hours during the day to pee/poo and when he wakes up in the morning and before he goes to bed for night",
  "- He is usually fed 4 times per day with moderate amount (Morning after pills, afternoon before pills, night after pills and last time before going to bed)",
  "- Keep his meals light and do not over feed",
  "- In case of emergency and shortness of breath you can give Bailey 2 full size pills (Furosemide) instead of 1.5 pills but ONLY one time in the three sessions (DO NOT GIVE MORE THAN 5 PILLS PER DAY TOTAL)",
  "- Use cream cheese, yogurt, or his own food as pill pocket to serve the pills",
  "- Always keep his water bowl full and provide access to drinking water at all times.",
].join("\n");
// Written by hand: machine translation got the daily pill limit wrong.
const SAMPLE_INSTRUCTIONS_RU = [
  "- Нельзя давать ничего солёного и человеческую еду",
  "- Кормите его только его расфасованной едой из холодильника",
  "- Днём его нужно выпускать на задний двор каждые 1–2 часа, чтобы он сходил в туалет, а также утром, когда он проснётся, и вечером перед сном",
  "- Обычно его кормят 4 раза в день умеренными порциями (утром после таблеток, днём до таблеток, вечером после таблеток и последний раз перед сном)",
  "- Еда должна быть лёгкой, не перекармливайте его",
  "- В экстренном случае, при одышке, можно дать Бейли 2 целые таблетки (фуросемид) вместо 1,5 таблетки, но ТОЛЬКО в один из трёх приёмов за день (НЕ ДАВАЙТЕ БОЛЬШЕ 5 ТАБЛЕТОК В ДЕНЬ ВСЕГО)",
  "- Чтобы дать таблетки, спрячьте их в сливочный сыр, йогурт или его собственную еду",
  "- Следите, чтобы его миска с водой всегда была полной и у него всегда был доступ к питьевой воде.",
].join("\n");

// Opening view: Bailey's profile, photo and medications with a made-up, randomly
// generated dose history. Never add his date of birth, real dose history
// or contact details here;
// this file is public.
const makeSample = () => {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const medicines = [
    { id: "m1", name: "1.5 Pills", startTime: "07:00", intervalHours: 8, icon: "pill", spacingValue: 10, spacingUnit: "min" },
    { id: "m2", name: "1 Capsule", startTime: "08:00", intervalHours: 12, icon: "capsule", spacingValue: 30, spacingUnit: "min", color: "#ffd6a5" },
  ];
  const log = {};
  const used = { m1: 0, m2: 0 };
  for (let back = 14; back >= 1; back--) {
    const day = {};
    for (const slot of buildSlots(medicines)) {
      if (Math.random() < 0.12) continue;
      day[slot.id] = Math.random() < 0.3 ? { given: true, at: addMinutes(slot.hm, pick([5, 10, 20, 35])) } : { given: true };
      used[slot.medId]++;
    }
    log[isoDay(addDays(new Date(), -back))] = day;
  }
  const tweaks = {
    ...TWEAK_DEFAULTS,
    dogName: "Bailey", breed: "Cockapoo", color: "Beige", gender: "boy", weight: "26",
    photo: SAMPLE_PHOTO,
    allergies: "Chicken",
    diagnosis: "Congestive Heart Failure",
    healthProblems: "Lumps, Teeth, Heart Problem",
    specialNeeds: "Do not walk long distances, keep fresh water near him at all times, take him outside to pee every hour",
    instructions: SAMPLE_INSTRUCTIONS,
    instructionsRu: SAMPLE_INSTRUCTIONS_RU,
    instructionsRuFrom: SAMPLE_INSTRUCTIONS,
    instructionsRussian: true,
    medicines: medicines.map((m) => ({ ...m, dosesTotal: 60, dosesRemaining: 60 - used[m.id] })),
  };
  return { tweaks, log };
};
const SAMPLE = makeSample();

// What counts as unsaved work; just looking at another date range does not.
const dataKey = (t, log) => {
  const { view, customStart, customEnd, ...rest } = t;
  return JSON.stringify([rest, log]);
};

// ── Dose model ─────────────────────────────────────────────────────────────
// Per day, four dose slots, in order:
//   am1 = AM med 1 at amTime
//   am2 = AM med 2 at amTime + spacingMin
//   pm1 = PM med 1 at pmTime
//   pm2 = PM med 2 at pmTime + spacingMin
// Legacy reference list — replaced at runtime by slotsFromTweaks(t).
const _SLOTS_LEGACY = [
  { id: "am1", session: "am", med: 1, label: "Morning · 1st" },
  { id: "am2", session: "am", med: 2, label: "Morning · 2nd" },
  { id: "pm1", session: "pm", med: 1, label: "Evening · 1st" },
  { id: "pm2", session: "pm", med: 2, label: "Evening · 2nd" },
];

const scheduledHMFor = (slot, t) => {
  if (slot && slot.hm) return slot.hm;
  if (slot.session === "am") {
    return slot.med === 1 ? t.amTime : addMinutes(t.amTime, t.spacingMin);
  }
  return slot.med === 1 ? t.pmTime : addMinutes(t.pmTime, t.spacingMin);
};

const slotDateTime = (dayDate, slot, t) => {
  const hm = scheduledHMFor(slot, t);
  const { h, m } = parseHM(hm);
  const d = new Date(dayDate);
  d.setHours(h, m, 0, 0);
  return d;
};

const medNameFor = (slot, t) => slot.medName || (slot.med === 1 ? "Med 1" : "Med 2");

// ── Inline icons (small, hand-tuned, not decorative) ───────────────────────
const IconCheck = ({ size = 14, stroke = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.2 8.6 6.5 11.8 12.8 4.6" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconChevronL = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconChevronR = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconPaw = ({ size = 22 }) => (
  // tiny custom paw — stylized, not a literal trace
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <ellipse cx="16" cy="22" rx="7" ry="6" fill="currentColor" opacity="0.92" />
    <ellipse cx="8"  cy="13" rx="2.6" ry="3.4" fill="currentColor" opacity="0.85" />
    <ellipse cx="24" cy="13" rx="2.6" ry="3.4" fill="currentColor" opacity="0.85" />
    <ellipse cx="13" cy="8"  rx="2.2" ry="3.0" fill="currentColor" opacity="0.85" />
    <ellipse cx="19" cy="8"  rx="2.2" ry="3.0" fill="currentColor" opacity="0.85" />
  </svg>
);

// ── Page header ────────────────────────────────────────────────────────────
const DEFAULT_AVATARS = [
  { id: "a1", bg: "oklch(0.85 0.06 75)",  fg: "oklch(0.30 0.04 60)",  glyph: "🐕" },
  { id: "a2", bg: "oklch(0.82 0.07 145)", fg: "oklch(0.28 0.04 145)", glyph: "🐾" },
  { id: "a3", bg: "oklch(0.86 0.06 25)",  fg: "oklch(0.30 0.04 25)",  glyph: "🐈" },
  { id: "a4", bg: "oklch(0.84 0.06 240)", fg: "oklch(0.28 0.04 240)", glyph: "🐱" },
  { id: "a5", bg: "oklch(0.80 0.05 50)",  fg: "oklch(0.25 0.05 40)",  glyph: "🐕‍🦺" },
];
function Avatar({ photo, avatarId, size = 56 }) {
  if (photo) return <img src={photo} alt="" style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--line)" }} />;
  const a = DEFAULT_AVATARS.find((x) => x.id === avatarId) || DEFAULT_AVATARS[0];
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: a.bg, color: a.fg, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.5, border: "1px solid var(--line)" }}>{a.glyph}</div>
  );
}
function ageFromDOB(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  const dob = new Date(y, m - 1, d);
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  if (years <= 0 && months <= 0) return "newborn";
  if (years <= 0) return `${months} mo`;
  if (months === 0) return `${years} ${years === 1 ? "yr" : "yrs"}`;
  return `${years} ${years === 1 ? "yr" : "yrs"} ${months} mo`;
}
function PatientForm({ t, setTweak }) {
  const fileRef = React.useRef(null);
  const onPickFile = (file) => {
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      console.warn("Selected file is not an image:", file.type);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => console.warn("Photo upload failed: could not read file.");
    reader.onload = () => {
      const src = String(reader.result || "");
      if (!src) { console.warn("Photo upload failed: empty file."); return; }
      const img = new Image();
      img.onerror = () => { console.warn("Photo upload failed: image could not be decoded. Saving original."); setTweak("photo", src); };
      img.onload = () => {
        try {
          const MAX = 512;
          const ratio = Math.min(1, MAX / Math.max(img.width || MAX, img.height || MAX));
          const w = Math.max(1, Math.round((img.width || MAX) * ratio));
          const h = Math.max(1, Math.round((img.height || MAX) * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL("image/jpeg", 0.85);
          setTweak("photo", out || src);
        } catch (e) {
          console.warn("Photo compression failed; saving original.", e);
          setTweak("photo", src);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };
  const fld = { display: "flex", flexDirection: "column", gap: 3, fontSize: 10, color: "var(--ink-3)" };
  const inp = { padding: "5px 8px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 12, fontFamily: "inherit" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar photo={t.photo} avatarId={t.avatarId} size={168} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
          <button type="button" onClick={() => fileRef.current && fileRef.current.click()} style={{ ...inp, cursor: "pointer", textAlign: "center" }}>{t.photo ? "Change photo" : "Upload photo"}</button>
          {t.photo && <button type="button" onClick={() => setTweak("photo", "")} style={{ ...inp, cursor: "pointer", textAlign: "center", color: "var(--ink-3)" }}>Remove photo</button>}
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { onPickFile(e.target.files && e.target.files[0]); e.target.value = ""; }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        <span style={{ fontSize: 10, color: "var(--ink-3)", alignSelf: "center", marginRight: 4 }}>Avatar</span>
        {DEFAULT_AVATARS.map((a) => (
          <button key={a.id} type="button" onClick={() => { setTweak("avatarId", a.id); setTweak("photo", ""); }} style={{ width: 32, height: 32, borderRadius: "50%", background: a.bg, color: a.fg, border: "1px solid " + ((!t.photo && (t.avatarId || "a1") === a.id) ? "var(--ink)" : "var(--line)"), display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer", padding: 0 }}>{a.glyph}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <label style={{ ...fld, flex: 1 }}>Pet type<select style={inp} value={t.petType || "dog"} onChange={(e) => setTweak("petType", e.target.value)}><option value="dog">Dog</option><option value="cat">Cat</option></select></label>
        <label style={{ ...fld, flex: 1 }}>Gender<div style={{ display: "flex", gap: 4, padding: 3, background: "var(--bg-2)", borderRadius: 8, border: "1px solid var(--line)" }}>{[{ v: "boy", label: "Boy", icon: "♂" }, { v: "girl", label: "Girl", icon: "♀" }].map((opt) => { const active = (t.gender || "") === opt.v; return (<button key={opt.v} type="button" onClick={() => setTweak("gender", active ? "" : opt.v)} style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "6px 8px", border: "none", background: active ? "var(--card)" : "transparent", color: active ? "var(--ink)" : "var(--ink-2)", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: active ? 600 : 500, fontFamily: "inherit", boxShadow: active ? "0 1px 2px oklch(0 0 0 / 0.06)" : "none" }}><span aria-hidden="true" style={{ fontSize: 14, color: opt.v === "boy" ? "oklch(0.55 0.13 240)" : "oklch(0.55 0.14 350)" }}>{opt.icon}</span>{opt.label}</button>); })}</div></label>
      </div>
      <label style={fld}>Name<input style={inp} value={t.dogName || ""} onChange={(e) => setTweak("dogName", e.target.value)} /></label>
      <label style={fld}>Breed<input style={inp} value={t.breed || ""} onChange={(e) => setTweak("breed", e.target.value)} placeholder="e.g. Golden Retriever" /></label>
      <div style={{ display: "flex", gap: 6 }}>
        <label style={{ ...fld, flex: 1 }}>Date of birth<input type="date" style={inp} value={t.dob || ""} onChange={(e) => setTweak("dob", e.target.value)} /></label>
        <label style={{ ...fld, flex: 1 }}>Age (auto)<input style={{ ...inp, color: "var(--ink-2)" }} value={ageFromDOB(t.dob) || "—"} readOnly /></label>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <label style={{ ...fld, flex: 2 }}>Weight<input type="number" min="0" step="0.1" style={inp} value={t.weight || ""} onChange={(e) => setTweak("weight", e.target.value)} /></label>
        <label style={{ ...fld, flex: 1 }}>Unit<select style={inp} value={t.weightUnit || "lb"} onChange={(e) => setTweak("weightUnit", e.target.value)}><option value="lb">lb</option><option value="kg">kg</option></select></label>
      </div>
      <label style={fld}>Color / markings<input style={inp} value={t.color || ""} onChange={(e) => setTweak("color", e.target.value)} placeholder="e.g. Tan with white chest" /></label>
      <label style={fld}>Allergies<textarea rows="2" style={{ ...inp, fontFamily: "inherit", resize: "vertical" }} value={t.allergies || ""} onChange={(e) => setTweak("allergies", e.target.value)} placeholder="None known" /></label>
      <label style={fld}>Diagnosis<textarea rows="2" style={{ ...inp, fontFamily: "inherit", resize: "vertical" }} value={t.diagnosis || ""} onChange={(e) => setTweak("diagnosis", e.target.value)} placeholder="e.g. Hip dysplasia, otitis externa" /></label>
      <label style={fld}>Known health problems<textarea rows="2" style={{ ...inp, fontFamily: "inherit", resize: "vertical" }} value={t.healthProblems || ""} onChange={(e) => setTweak("healthProblems", e.target.value)} placeholder="e.g. Chronic ear infections, mild arthritis" /></label>
      <label style={fld}>Special needs<textarea rows="2" style={{ ...inp, fontFamily: "inherit", resize: "vertical" }} value={t.specialNeeds || ""} onChange={(e) => setTweak("specialNeeds", e.target.value)} placeholder="e.g. Give with food" /></label>
    </div>
  );
}

function NotificationBell({ t }) {
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const alerts = (t.medicines || []).map((m) => {
    const left = typeof m.dosesRemaining === "number" ? m.dosesRemaining : 0;
    const total = typeof m.dosesTotal === "number" && m.dosesTotal > 0 ? m.dosesTotal : Math.max(left, 1);
    const pct = total > 0 ? ((total - left) / total) * 100 : 0;
    return { id: m.id, name: m.name, left, total, pct, severity: left === 0 ? "empty" : pct >= 90 ? "critical" : pct >= 75 ? "warning" : null };
  }).filter((a) => a.severity);
  const count = alerts.length;
  return (
    <div ref={wrapRef} style={{ position: "relative" }} className="no-print">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${count ? ` (${count})` : ""}`}
        style={{ position: "relative", width: 36, height: 36, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, border: "1px solid var(--line)", background: count ? "var(--amber-bg)" : "var(--card)", color: "var(--ink)", cursor: "pointer", padding: 0 }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10 21a2 2 0 0 0 4 0" />
        </svg>
        {count > 0 && (
          <span style={{ position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, padding: "0 5px", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--amber)", color: "white", borderRadius: 999, fontSize: 10, fontFamily: "var(--mono)", fontWeight: 600, border: "2px solid var(--bg)" }}>{count}</span>
        )}
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 320, background: "var(--card)", border: "1px solid var(--line)", borderRadius: 14, boxShadow: "0 12px 40px -12px rgba(0,0,0,0.20)", padding: 12, zIndex: 50 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)", marginBottom: 10 }}>Notifications</div>
          {count === 0 ? (
            <div style={{ fontSize: 13, color: "var(--ink-3)", padding: "12px 4px" }}>You're all caught up. Inventory is healthy.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {alerts.map((a) => (
                <div key={a.id} style={{ padding: "10px 12px", borderRadius: 10, background: a.severity === "empty" ? "var(--rose-bg)" : "var(--amber-bg)", border: "1px solid " + (a.severity === "empty" ? "var(--rose)" : "var(--amber-line)") }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: 13, color: "var(--ink)" }}>{a.name}</strong>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: a.severity === "empty" ? "var(--rose)" : "var(--amber)" }}>{a.left}/{a.total}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.45 }}>
                    {a.severity === "empty"
                      ? `${a.name} is out. Book a vet appointment and refill before the next dose.`
                      : a.severity === "critical"
                      ? `${a.name} is ${Math.round(a.pct)}% used — fewer than ${a.left} doses left. Book a vet visit and arrange a refill now.`
                      : `${a.name} is ${Math.round(a.pct)}% used. Time to book a vet appointment and request a refill.`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Instructions: Russian translation and printed cover page ───────────────
// The Russian text is out of date once the English it was made from changes.
const russianIsOld = (t) => !!(t.instructionsRu || "").trim() && (t.instructionsRuFrom || "") !== (t.instructions || "");

// Translate line by line, so the Russian keeps the same layout.
async function translateLines(text, translate) {
  const out = [];
  for (const line of text.split("\n")) {
    const lead = line.match(/^[\s•*–-]*/)[0];
    const rest = line.slice(lead.length);
    out.push(rest.trim() ? lead + (await translate(rest)) : line);
  }
  return out.join("\n");
}

// Chrome and Edge can translate on the device. Resolves to null if this browser can't.
async function deviceTranslator(onProgress) {
  if (!("Translator" in window)) return null;
  const pair = { sourceLanguage: "en", targetLanguage: "ru" };
  try {
    if ((await window.Translator.availability(pair)) === "unavailable") return null;
    return await window.Translator.create({
      ...pair,
      monitor: (m) => m.addEventListener("downloadprogress", (e) => onProgress(Math.round((e.loaded || 0) * 100))),
    });
  } catch (e) { return null; }
}

// The online service takes at most 500 bytes at a time: split at sentence
// ends, or at spaces where a sentence is longer than that.
function translationChunks(line, max = 450) {
  const size = (s) => new TextEncoder().encode(s).length;
  const chunks = [];
  let cur = "";
  for (const part of line.match(/[^.!?]+(?:[.!?]+(?!\s)[^.!?]*)*[.!?]*\s*|[.!?]+\s*/g) || [line]) {
    for (const word of size(part) > max ? part.match(/\S+\s*|\s+/g) : [part]) {
      if (cur && size(cur + word) > max) { chunks.push(cur); cur = ""; }
      cur += word;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}
async function translateOnline(line) {
  const out = [];
  for (const chunk of translationChunks(line)) {
    const url = "https://api.mymemory.translated.net/get?mt=1&langpair=" + encodeURIComponent("en|ru") + "&q=" + encodeURIComponent(chunk.trim());
    const res = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });
    const data = await res.json();
    // Other matches are phrases stored by its users, whose times and doses can differ.
    const match = Number(data.responseStatus) === 200 && (data.matches || []).find((m) => m["created-by"] === "MT!");
    if (!match || !match.translation) throw new Error("no translation");
    out.push(match.translation);
  }
  return out.join(" ");
}

function useRussian(t, setTweak) {
  const latest = React.useRef("");
  latest.current = t.instructions || "";
  const [busy, setBusy] = React.useState("");
  const [error, setError] = React.useState("");
  const translate = async () => {
    const text = latest.current;
    if (busy || !text.trim()) return;
    setError("");
    setBusy("Translating…");
    try {
      const device = await deviceTranslator((pct) => setBusy(pct < 100 ? `Downloading the translator (one time): ${pct}%` : "Translating…"));
      if (!device && !window.confirm("This browser cannot translate by itself. Send the instructions text to the online service MyMemory (mymemory.translated.net) to translate it?\n\nIt may keep what you send, so leave out phone numbers and addresses.")) {
        setError("Not translated. You can type the Russian text below, or open this page in Chrome or Edge on a computer.");
        return;
      }
      const russian = await translateLines(text, device ? (line) => device.translate(line) : translateOnline);
      if (device && device.destroy) device.destroy();
      if (latest.current !== text) { setError("The English text changed while translating. Translate again."); return; }
      setTweak({ instructionsRu: russian, instructionsRuFrom: text });
    } catch (e) {
      setError("Translation failed. Check your connection and try again, or type the Russian text below.");
    } finally { setBusy(""); }
  };
  return { busy, error, translate };
}

function InstructionsForm({ t, setTweak, russian }) {
  const on = !!t.instructionsRussian;
  const hasText = !!(t.instructions || "").trim();
  const hasRussian = !!(t.instructionsRu || "").trim();
  const old = russianIsOld(t);
  const label = { display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: "var(--ink-3)", letterSpacing: "0.04em", textTransform: "uppercase" };
  const area = { padding: "8px 10px", height: "auto", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 13, fontFamily: "inherit", resize: "vertical", textTransform: "none", letterSpacing: 0, minHeight: 220, lineHeight: 1.5 };
  const hint = { fontSize: 12, lineHeight: 1.45, color: "var(--ink-2)" };
  return (
    <>
      <label style={label}>English
        <textarea rows="12" className="twk-field" data-instructions="" placeholder="Feeding, walks, medication tips, vet and emergency contacts…" value={t.instructions || ""} onChange={(e) => setTweak("instructions", e.target.value)} style={area} />
      </label>
      <div style={hint}>{hasText ? "Prints as a cover page before the schedule." : "When you add text, it prints as a cover page before the schedule."}</div>
      <TweakToggle label="Translate to Russian" value={on} onChange={(v) => { setTweak("instructionsRussian", v); if (v && !hasRussian) russian.translate(); }} />
      {on && <>
        <div role="status" aria-live="polite" data-russian-status="" style={{ ...hint, fontWeight: russian.error || old ? 600 : 400 }}>
          {russian.busy || russian.error
            || (old ? "The English text has changed. Translate again to update the Russian."
              : hasRussian ? "Both languages print on the cover page. This is a machine translation: have a Russian speaker check doses and times."
              : hasText ? "Not translated yet. Only English will print." : "Add the English text first.")}
        </div>
        <label style={label}>Russian
          <textarea rows="12" lang="ru" className="twk-field" data-instructions-ru="" value={t.instructionsRu || ""} onChange={(e) => setTweak(hasRussian ? { instructionsRu: e.target.value } : { instructionsRu: e.target.value, instructionsRuFrom: t.instructions || "" })} style={area} />
        </label>
        <button type="button" disabled={!!russian.busy || !hasText} onClick={() => { if (!hasRussian || window.confirm("Replace the Russian text with a new translation?")) russian.translate(); }}
          style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 12, fontWeight: 600, cursor: "pointer", opacity: russian.busy || !hasText ? 0.5 : 1 }}>{hasRussian ? "Translate again" : "Translate"}</button>
      </>}
    </>
  );
}

function CoverPage({ t }) {
  const english = (t.instructions || "").trim();
  const russian = t.instructionsRussian ? (t.instructionsRu || "").trim() : "";
  if (!english) return null;
  return (
    <section className="cover-page print-only" data-cover="">
      <div className="cover-head">
        {t.photo && <img src={t.photo} alt="" />}
        <div>
          <h1>{t.dogName ? `${t.dogName}’s instructions` : "Instructions"}</h1>
          {russian && <div lang="ru">Инструкции</div>}
        </div>
      </div>
      <div className={russian ? "cover-text cover-both" : "cover-text"}>
        <div>{russian && <h2>English</h2>}<p>{english}</p></div>
        {russian && <div lang="ru"><h2>Русский</h2><p>{russian}</p></div>}
      </div>
    </section>
  );
}

// Use the largest text that keeps the cover on one sheet. Longer text prints
// at a normal size on as many pages as it needs, so nothing is ever cut off.
function fitCover(orientation) {
  const cover = document.querySelector("[data-cover]");
  if (!cover) return;
  const wide = orientation === "landscape";
  const copy = cover.cloneNode(true);
  copy.classList.remove("print-only");
  copy.removeAttribute("data-cover");
  copy.style.cssText = `position:fixed;left:0;top:0;visibility:hidden;width:${wide ? 10.4 : 7.9}in`;
  document.body.appendChild(copy);
  const max = (wide ? 7.6 : 10.1) * 96;
  let size = 13;
  for (let s = 16; s >= 10; s -= 0.5) {
    copy.style.setProperty("--cover-size", s + "px");
    if (copy.offsetHeight <= max) { size = s; break; }
  }
  copy.remove();
  document.documentElement.style.setProperty("--cover-size", size + "px");
}
// Also covers printing from the browser's own menu.
window.addEventListener("beforeprint", () => fitCover(document.body.getAttribute("data-orient")));

// @page can't be scoped by a selector, so the sheet orientation is swapped
// in just before printing and removed afterwards.
function printPage(orientation, t) {
  if (t.instructionsRussian && (t.instructions || "").trim() && russianIsOld(t)
    && !window.confirm("The Russian instructions are older than the English text. Print them anyway?")) return;
  fitCover(orientation);
  const css = `@page { size: letter ${orientation}; margin: 0.3in; }`;
  // Some viewers (a claude.ai artifact among them) replace window.print with
  // one that opens nothing. There, save a printable copy of the view instead.
  if (!/\[native code\]/.test(String(window.print))) {
    savePrintCopy(orientation, css);
    return;
  }
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  document.body.setAttribute("data-orient", orientation);
  window.addEventListener("afterprint", () => {
    style.remove();
    document.body.removeAttribute("data-orient");
  }, { once: true });
  window.print();
}

function savePrintCopy(orientation, css) {
  const page = document.documentElement.cloneNode(true);
  page.querySelectorAll("script, template, base, .no-print, .twk-panel").forEach((el) => el.remove());
  const body = page.querySelector("body");
  body.setAttribute("data-orient", orientation);
  const head = page.querySelector("head");
  const meta = document.createElement("meta");
  meta.setAttribute("charset", "utf-8");
  head.prepend(meta);
  const style = document.createElement("style");
  style.textContent = css;
  head.appendChild(style);
  const auto = document.createElement("script");
  auto.textContent = "addEventListener('load', function () { setTimeout(function () { print(); }, 300); });";
  body.appendChild(auto);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["<!doctype html>\n" + page.outerHTML], { type: "text/html" }));
  const view = document.body.getAttribute("data-view") || "week";
  link.download = `schedule-${view}-${orientation}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Header({ t, setTweak, view, start, end, totals, onPrev, onNext, onToday, atToday }) {
  const meds = t.medicines || [];
  const medsTotal = meds.reduce((s, m) => s + (Number(m.dosesTotal) || 0), 0);
  const medsRemaining = meds.reduce((s, m) => s + (Number(m.dosesRemaining) || 0), 0);
  const medsUsed = Math.max(0, medsTotal - medsRemaining);
  const pct = medsTotal === 0 ? 0 : Math.min(100, Math.round((medsUsed / medsTotal) * 100));
  const label = view === "month" ? monthLabel(start)
    : view === "custom" ? fmtRange(start, end)
    : fmtRange(start, end);
  const eyebrow = view === "month" ? "Monthly medication log"
    : view === "custom" ? "Custom-range medication log"
    : "Weekly medication log";
  return (
    <header style={hd.wrap} className="app-header">
      <div style={hd.left}>
        <div style={hd.markWrap} aria-hidden="true" className="paw-mark">
          <IconPaw size={28} />
        </div>
        <div>
          <div style={hd.eyebrow} data-eyebrow="">{eyebrow}</div>
          <h1 style={hd.title}>
            {t.dogName ? <>
              <span style={{ fontStyle: "italic", fontWeight: 400 }}>{t.dogName}</span>
              <span style={{ color: "var(--ink-3)", fontWeight: 300 }}>’s schedule</span>
            </> : "Medication schedule"}
          </h1>
        </div>
      </div>

      <div style={hd.right} className="no-print">
        <div style={hd.viewSwitch} role="radiogroup" aria-label="View">
          {[{v:"week",l:"Week"},{v:"month",l:"Month"},{v:"custom",l:"Custom"}].map((o) => (
            <button key={o.v} role="radio" aria-checked={view === o.v}
              style={{ ...hd.viewBtn, ...(view === o.v ? hd.viewBtnOn : {}) }}
              onClick={() => {
                if (o.v === "custom" && (!t.customStart || !t.customEnd)) {
                  const s = new Date();
                  const e = addDays(s, 61); // 62 days = ~2 months
                  setTweak({ view: "custom", customStart: isoDay(s), customEnd: isoDay(e) });
                } else {
                  setTweak("view", o.v);
                }
              }}>{o.l}</button>
          ))}
        </div>
        {view !== "custom" ? (
          <div style={hd.weekNav}>
            <button style={hd.navBtn} onClick={onPrev} aria-label="Previous"><IconChevronL /></button>
            <div style={hd.weekLabel}>
              <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>{view === "month" ? "Month" : "Week of"}</div>
              <div style={{ fontFamily: "var(--serif)", fontSize: 18 }}>{label}</div>
            </div>
            <button style={hd.navBtn} onClick={onNext} aria-label="Next"><IconChevronR /></button>
          </div>
        ) : (
          <div style={hd.weekNav}>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <label style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>From</label>
              <input type="date" className="twk-field" style={hd.dateField}
                value={t.customStart || isoDay(start)}
                onChange={(e) => setTweak("customStart", e.target.value)} />
            </div>
            <div style={{ width: 1, height: 28, background: "var(--line)" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <label style={{ fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>To</label>
              <input type="date" className="twk-field" style={hd.dateField}
                value={t.customEnd || isoDay(end)}
                onChange={(e) => setTweak("customEnd", e.target.value)} />
            </div>
          </div>
        )}
        {!atToday && view !== "custom" && (
          <button style={hd.todayBtn} onClick={onToday}>Today</button>
        )}
        <NotificationBell t={t} />
        <button style={hd.todayBtn} onClick={() => window.postMessage({ type: "__activate_edit_mode" }, "*")} aria-label="Settings">⚙ Settings</button>
        <button style={hd.todayBtn} onClick={() => printPage("portrait", t)}>Print portrait</button>
        <button style={hd.todayBtn} onClick={() => printPage("landscape", t)}>Print landscape</button>
      </div>

      <div className="print-only print-range">{label}</div>

      <div style={hd.progressWrap}>
        <ProgressBar value={pct} given={medsUsed} total={medsTotal} view={view} label={label} />
      </div>
    </header>
  );
}

function ProgressBar({ value, given, total, view, label }) {
  return (
    <div style={pb.row} data-progress-row="">
      <div style={pb.label}>
        <span style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 22, color: "var(--ink)" }}>{given}</span>
        <span style={{ color: "var(--ink-3)" }}> of {total} medications used</span>
      </div>
      <div style={pb.track}>
        <div className="progress-fill" style={{ ...pb.fill, width: `${value}%` }} />
      </div>
      <div style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--ink-3)", minWidth: 38, textAlign: "right" }}>{value}%</div>
    </div>
  );
}

// ── Schedule legend ────────────────────────────────────────────────────────
function PatientBanner({ t }) {
  const computeAge = (dob) => {
    if (!dob) return "";
    const d = new Date(dob); if (isNaN(d)) return "";
    const now = new Date();
    let years = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) years--;
    if (years >= 1) return `${years} yr`;
    let months = (now.getFullYear() - d.getFullYear()) * 12 + m;
    if (now.getDate() < d.getDate()) months--;
    return `${Math.max(0, months)} mo`;
  };
  const parts = [];
  if (t.dogName) parts.push({ k: "name", v: t.dogName, strong: true });
  if (t.breed) parts.push({ k: "breed", v: t.breed });
  const age = computeAge(t.dob);
  if (age) parts.push({ k: "age", v: age });
  if (t.gender) parts.push({ k: "gender", v: t.gender });
  if (t.weight) parts.push({ k: "weight", v: `${t.weight} ${t.weightUnit || "lb"}` });
  if (t.color) parts.push({ k: "color", v: t.color });
  if (t.allergies) parts.push({ k: "allergies", v: `Allergies: ${t.allergies}`, warn: true });
  if (parts.length === 0) return null;
  return (
    <div data-patient-banner="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px", padding: "10px 16px", borderRadius: 12, background: "var(--card)", border: "1px solid var(--line)", marginBottom: 12, fontSize: 13, color: "var(--ink-2)", lineHeight: 1.4 }}>
      <span style={{ display: "inline-flex", flexShrink: 0, marginRight: 4 }}>
        <Avatar photo={t.photo} avatarId={t.avatarId} size={56} />
      </span>
      <span aria-hidden="true" style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em", color: "var(--ink-3)", textTransform: "uppercase" }}>Patient</span>
      {parts.map((p, i) => (
        <React.Fragment key={p.k}>
          {i > 0 && <span aria-hidden="true" style={{ color: "var(--ink-4)" }}>·</span>}
          <span style={{ color: p.warn ? "oklch(0.52 0.22 25)" : "var(--ink)", fontWeight: p.warn ? 600 : (p.strong ? 600 : 400), display: "inline-flex", alignItems: "flex-start", gap: 4, maxWidth: "100%", minWidth: 0, wordBreak: "break-word", overflowWrap: "anywhere", whiteSpace: "normal" }}>
            {p.warn && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }}>
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            )}
            <span style={{ minWidth: 0, flex: "1 1 auto" }}>{p.v}</span>
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

function ScheduleCard({ t, log }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const meds = t.medicines || [];
  const parseHM = (hm) => { const [h, mm] = String(hm || "08:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
  const medsByStart = [...meds].sort((a, b) => parseHM(a.startTime || a.amTime) - parseHM(b.startTime || b.amTime));
  const firstMed = medsByStart[0];
  const firstStart = firstMed ? parseHM(firstMed.startTime || firstMed.amTime) : 0;
  const medMeta = (m) => {
    const iv = Number(m.intervalHours) || 12;
    const freq = iv === 24 ? "once daily" : `every ${iv}h`;
    if (!firstMed || m.id === firstMed.id) return { freq, spacing: null };
    const offset = (parseHM(m.startTime || m.amTime) - firstStart + 24 * 60) % (24 * 60);
    if (offset === 0) return { freq, spacing: null };
    const spacing = offset % 60 === 0 ? `${offset / 60}h after ${firstMed.name}` : `${offset} min after ${firstMed.name}`;
    return { freq, spacing };
  };
  const rows = [];
  for (const m of meds) medDoseTimes(m).forEach((hm) => rows.push({ time: hm, name: m.name, tag: sessionLabel(hm), icon: m.icon, ...medMeta(m) }));
  rows.sort((a, b) => a.time.localeCompare(b.time));
  return (
    <section style={sc.card} data-tinted="" data-schedule-card="">
      <div style={sc.head}>
        <div>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>Daily schedule</div>
          <h2 style={sc.h2}>{(() => {
            const meds = t.medicines || [];
            const n = meds.length;
            if (n === 0) return "No medications scheduled";
            const intervals = [...new Set(meds.map((m) => Number(m.intervalHours) || 12))];
            const freq = intervals.length === 1
              ? (intervals[0] === 24 ? "once daily" : `every ${intervals[0]} hours`)
              : "varied frequency";
            return n === 1 ? "1 medication" : `${n} medications`;
          })()}</h2>
        </div>
        <button onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed} aria-label={collapsed ? "Expand daily schedule" : "Collapse daily schedule"} className="no-print" style={{ appearance: "none", display: "inline-flex", alignItems: "center", gap: 6, height: 32, padding: "0 12px", border: "1px solid var(--line)", borderRadius: 999, background: "var(--bg-2)", color: "var(--ink-2)", fontSize: 12, fontWeight: 500, cursor: "pointer", flexShrink: 0 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: collapsed ? "rotate(0deg)" : "rotate(180deg)", transition: "transform 0.2s ease" }}>
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
          {collapsed ? "Expand" : "Collapse"}
        </button>
      </div>
      {!collapsed && (<>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
        {t.showWithFood && (
          <div style={{ ...sc.tip, background: "linear-gradient(90deg, oklch(0.94 0.09 90) 0%, oklch(0.95 0.07 80) 60%, oklch(0.96 0.04 75) 100%)", border: "1px solid oklch(0.82 0.12 85)", color: "oklch(0.32 0.08 70)" }} data-food-tip="">
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em", color: "oklch(0.40 0.14 75)", flexShrink: 0, fontWeight: 600, marginTop: 2 }}>TIP</span>
            <span style={{ whiteSpace: "pre-wrap", flex: 1, minWidth: 0 }}>{t.foodTipText || "Give with a small meal to settle the stomach."}</span>
          </div>
        )}
        {t.diagnosis && (
          <div style={{ ...sc.tip, background: "linear-gradient(90deg, oklch(0.94 0.05 250) 0%, oklch(0.95 0.04 240) 60%, oklch(0.96 0.02 230) 100%)", border: "1px solid oklch(0.82 0.08 245)", color: "oklch(0.30 0.10 250)" }} data-diagnosis="">
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em", color: "oklch(0.40 0.14 250)", flexShrink: 0, fontWeight: 600, marginTop: 2 }}>DIAGNOSIS</span>
            <span style={{ whiteSpace: "pre-wrap", flex: 1, minWidth: 0 }}>{t.diagnosis}</span>
          </div>
        )}
        {t.healthProblems && (
          <div style={{ ...sc.tip, background: "linear-gradient(90deg, oklch(0.94 0.06 320) 0%, oklch(0.95 0.04 315) 60%, oklch(0.96 0.02 310) 100%)", border: "1px solid oklch(0.82 0.10 320)", color: "oklch(0.32 0.12 320)" }} data-health-problems="">
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em", color: "oklch(0.40 0.16 320)", flexShrink: 0, fontWeight: 600, marginTop: 2 }}>HEALTH PROBLEMS</span>
            <span style={{ whiteSpace: "pre-wrap", flex: 1, minWidth: 0 }}>{t.healthProblems}</span>
          </div>
        )}
        {t.specialNeeds && (
          <div style={{ ...sc.tip, background: "linear-gradient(90deg, oklch(0.93 0.05 25) 0%, oklch(0.95 0.04 30) 60%, oklch(0.96 0.02 35) 100%)", border: "1px solid oklch(0.82 0.08 25)", color: "oklch(0.30 0.08 25)" }} data-special-needs="">
            <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.06em", color: "oklch(0.40 0.12 25)", flexShrink: 0, fontWeight: 600, marginTop: 2 }}>SPECIAL NEEDS</span>
            <span style={{ whiteSpace: "pre-wrap", flex: 1, minWidth: 0 }}>{t.specialNeeds}</span>
          </div>
        )}
      </div>
      <div style={sc.grid} data-schedule-grid="">
        {rows.map((r, i) => (
          <div key={i} style={sc.slot} data-tinted="">
            <div style={sc.slotTime}>{formatTime12(r.time)}</div>
            <div style={{ ...sc.slotMed, display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <MedIcon type={r.icon || "capsule"} size={21} color="var(--ink-2)" />
              <span>{r.name}</span>
              <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.04em", color: "var(--ink-3)", padding: "2px 6px", borderRadius: 4, background: "var(--bg-2)", border: "1px solid var(--line)", textTransform: "uppercase", fontWeight: 600 }}>{r.freq}</span>
              {r.spacing && (
                <span style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.04em", color: "var(--ink-3)", padding: "2px 6px", borderRadius: 4, background: "var(--bg-2)", border: "1px solid var(--line)", textTransform: "uppercase", fontWeight: 600 }}>{r.spacing}</span>
              )}
            </div>
            <div style={sc.slotTag}>{r.tag}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "stretch", marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }} data-stats="">
      <div style={{ display: "contents" }} data-spending="">
        <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)", alignSelf: "center", marginRight: 4 }}>Spending</div>
        {(t.medicines || []).map((m) => {
          const cost = parseFloat(m.costAmount) || 0;
          const qty = (typeof m.dosesTotal === "number" && m.dosesTotal > 0) ? m.dosesTotal : 0;
          const perDose = qty > 0 ? cost / qty : 0;
          let given = 0;
          for (const dayKey in (log || {})) {
            const day = log[dayKey] || {};
            for (const slotId in day) {
              if (slotId === "_notes") continue;
              if (!day[slotId] || !day[slotId].given) continue;
              const medId = String(slotId).replace(/-(am|pm|\d+)$/, "");
              if (medId === m.id) given++;
            }
          }
          const spent = given * perDose;
          const fmt = (n) => "$" + n.toFixed(2);
          return (
            <div key={m.id + "-spend"} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 12px", borderRadius: 12, background: "var(--card)", border: "1px solid var(--line)", minWidth: 180 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500, color: "var(--ink-1)" }}>
                  <MedIcon type={m.icon || "capsule"} size={21} color="var(--ink-2)" />
                  {m.name}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--ink-2)", fontWeight: 600 }}>{fmt(spent)}</span>
              </div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.04em", color: "var(--ink-3)" }}>{given} dose{given === 1 ? "" : "s"} · {fmt(perDose)}/dose</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "contents" }} data-inventory="">
        <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)", alignSelf: "center", marginRight: 4, marginLeft: 8 }}>Inventory</div>
        {(t.medicines || []).map((m) => {
          const left = typeof m.dosesRemaining === "number" ? m.dosesRemaining : 0;
          const total = typeof m.dosesTotal === "number" && m.dosesTotal > 0 ? m.dosesTotal : Math.max(left, 1);
          const used = Math.max(0, total - left);
          const pct = Math.min(100, Math.max(0, (used / total) * 100));
          const low = left > 0 && left <= 6;
          const empty = left === 0;
          const barColor = empty ? "var(--rose)" : low ? "var(--amber)" : "var(--sage)";
          return (
            <div key={m.id + "-inv"} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 12px", borderRadius: 12, background: "var(--card)", border: "1px solid " + (low || empty ? "var(--amber-line)" : "var(--line)"), minWidth: 180 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, justifyContent: "space-between" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500, color: "var(--ink-1)" }}>
                  <MedIcon type={m.icon || "capsule"} size={21} color="var(--ink-2)" />
                  {m.name}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: empty ? "var(--rose)" : low ? "var(--amber)" : "var(--ink-3)" }}>{left} / {total}</span>
              </div>
              <div style={{ height: 4, background: "var(--line-2)", borderRadius: 999, overflow: "hidden" }} aria-label={`${used} of ${total} doses used`}>
                <div style={{ width: pct + "%", height: "100%", background: barColor, transition: "width 240ms ease" }} />
              </div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.04em", color: "var(--ink-3)" }}>{used} used · {left} left</div>
            </div>
          );
        })}
      </div>
      </div>
      </>)}
    </section>
  );
}

// ── Day row ── ────────────────────────────────────────────────────────────────
function DayRow({ date, isToday, log, onToggle, onSetTime, onNote, t }) {
  const dayKey = isoDay(date);
  const dayState = log[dayKey] || {};
  const noteOpen = !!dayState.__noteOpen;

  return (
    <div className="day-row" data-tinted={isToday ? "" : undefined} data-today-row={isToday ? "" : undefined} style={{ ...dr.row, ...(isToday ? dr.todayRow : {}) }}>
      <div style={dr.dateCol}>
        {isToday && <div style={dr.todayPip} data-today-pip="">Today</div>}
        <div style={dr.dow} data-short={DAYS_SHORT[date.getDay()]}>{DAYS_LONG[date.getDay()]}</div>
        <div style={dr.dnum}>
          <span style={{ fontFamily: "var(--serif)", fontSize: 32, fontWeight: 400, lineHeight: 1 }}>{date.getDate()}</span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--ink-3)", marginLeft: 8 }}>{MONTHS_SHORT[date.getMonth()].toUpperCase()}</span>
        </div>
      </div>

      <div style={{ ...dr.dosesCol, gridTemplateColumns: `repeat(${(t.__slots || slotsFromTweaks(t)).length || 1}, 1fr)` }}>
        {(t.__slots || slotsFromTweaks(t)).map((slot) => (
          <DoseCell
            key={slot.id}
            date={date}
            slot={slot}
            t={t}
            state={dayState[slot.id]}
            onToggle={() => onToggle(dayKey, slot.id)}
            onSetTime={(hm) => onSetTime(dayKey, slot.id, hm)}
          />
        ))}
      </div>

      <div style={dr.noteCol}>
        <button
          style={{ ...dr.noteToggle, ...(dayState.note ? { color: "var(--ink)" } : {}) }}
          onClick={() => onNote(dayKey, "__toggle", null)}
          className="no-print"
        >
          {dayState.note ? "Notes ●" : "+ Add note"}
        </button>
        {(noteOpen || dayState.note) && (
          <textarea
            className="no-print"
            style={dr.noteInput}
            value={dayState.note || ""}
            placeholder="e.g. ate well, slight limp, vet call…"
            onChange={(e) => onNote(dayKey, "set", e.target.value)}
          />
        )}
        {dayState.note && <div className="print-only print-note">Note: {dayState.note}</div>}
      </div>
    </div>
  );
}

// ── Dose cell ──────────────────────────────────────────────────────────────
function DoseCell({ date, slot, t, state, onToggle, onSetTime }) {
  const [popOpen, setPopOpen] = React.useState(false);
  const cellRef = React.useRef(null);
  const scheduledHM = scheduledHMFor(slot, t);
  const scheduledDT = slotDateTime(date, slot, t);
  const now = new Date();
  const given = !!(state && state.given);
  const isPast = !given && now > scheduledDT;
  const isFuture = !given && now < scheduledDT;
  const isDueSoon = !given && Math.abs(now - scheduledDT) < 60 * 60 * 1000; // within 1h
  const medName = medNameFor(slot, t);

  // Close popover on outside click
  React.useEffect(() => {
    if (!popOpen) return undefined;
    const onDoc = (e) => {
      if (cellRef.current && !cellRef.current.contains(e.target)) setPopOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [popOpen]);

  const visualState = given ? "given" : isDueSoon ? "due" : isPast ? "missed" : "future";
  const cellStyle = { ...dc.cell, ...dc[visualState] };

  const handlePrimary = (e) => {
    if (given) { setPopOpen((v) => !v); return; }
    onToggle();
  };

  return (
    <div ref={cellRef} style={dc.wrap}>
      <button
        style={cellStyle}
        onClick={handlePrimary}
        aria-pressed={given}
        data-tinted=""
        data-dose-cell=""
        data-cell-given={given ? "" : undefined}
        data-cell-due={!given && isDueSoon ? "" : undefined}
      >
        <div style={dc.medRow}>
          <MedIcon type={(t.medicines || []).find(m => m.id === slot.medId)?.icon || "capsule"} size={18} color="var(--ink-2)" />
          <span style={dc.medName}>{medName}</span>
        </div>
        <div style={dc.timeRow} data-time-row="">
          {given ? (
            <>
              <span style={dc.checkPill} data-check-pill="" aria-label="Given"><IconCheck size={11} stroke="white" /></span>
              <span style={dc.timeMain} data-time-main="">{formatTime12(scheduledHM)}</span>
              {state.at && state.at !== scheduledHM && (() => {
                const parse = (hm) => { const [h, mm] = String(hm || "00:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
                let diff = parse(state.at) - parse(scheduledHM);
                if (diff > 12 * 60) diff -= 24 * 60;
                if (diff < -12 * 60) diff += 24 * 60;
                const late = diff > 0;
                const abs = Math.abs(diff);
                const hrs = Math.floor(abs / 60), mins = abs % 60;
                const human = abs >= 60
                  ? (mins === 0 ? `${hrs} ${hrs === 1 ? "hour" : "hours"}` : `${hrs}h ${mins}m`)
                  : `${abs} min`;
                const sign = late ? "+" : "−";
                const label = late ? "late" : "early";
                const color = abs >= 30 ? "oklch(0.50 0.18 25)" : "oklch(0.55 0.13 50)";
                return (
                  <>
                    <span style={dc.timeSched} data-time-sched="">given {formatTime12(state.at)}</span>
                    <span style={{ ...dc.timeSched, color, fontWeight: 600 }} data-time-variance="">| {sign}{human} {label}</span>
                  </>
                );
              })()}
              {state.at && state.at === scheduledHM && <span style={dc.timeSched} data-time-sched="">given {formatTime12(state.at)}</span>}
            </>
          ) : (
            <>
              <span style={dc.timeMain} data-time-main="">{formatTime12(scheduledHM)}</span>
              {isDueSoon && <span style={dc.dueTag} data-due-tag="">Due now</span>}
              {isPast && !isDueSoon && <span style={dc.missedTag} data-missed-tag=""><span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 14, height: 14, marginRight: 4, background: "oklch(0.85 0.18 90)", color: "oklch(0.18 0.04 60)", borderRadius: 3, fontSize: 10, fontWeight: 700, lineHeight: 1, transform: "translateY(-0.5px)" }}>!</span>Missed?</span>}
              {isFuture && <span style={dc.futureTag} data-future-tag="">upcoming</span>}
            </>
          )}
          <span className="print-checkbox" aria-hidden="true" />
        </div>
        {t.foodBoxes && <div className="print-only print-food" data-given-at={given && state.at && state.at !== scheduledHM ? "given " + formatTime12(state.at) : undefined}>Food:</div>}
      </button>

      {popOpen && (
        <div style={dc.pop} className="no-print">
          <div style={dc.popHd}>Given at</div>
          <input
            type="time"
            value={state.at || scheduledHM}
            onChange={(e) => onSetTime(e.target.value === scheduledHM ? "" : e.target.value)}
            style={dc.popInput}
          />
          <button style={dc.popUndo} onClick={() => { onToggle(); setPopOpen(false); }}>
            Mark not given
          </button>
        </div>
      )}
    </div>
  );
}

// ── Range helpers (week / month / custom) ─────────────────────────────────
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const parseISO = (s) => {
  const [y, m, d] = (s || "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const monthLabel = (d) => `${["January","February","March","April","May","June","July","August","September","October","November","December"][d.getMonth()]} ${d.getFullYear()}`;
const computeRange = (anchor, t) => {
  const view = t.view || "week";
  if (view === "month") {
    const m0 = startOfMonth(anchor), m1 = endOfMonth(anchor);
    // Pad to full weeks for calendar grid
    const gridStart = startOfWeek(m0, t.weekStartsMonday);
    const gridEndAlign = startOfWeek(m1, t.weekStartsMonday);
    const gridEnd = addDays(gridEndAlign, 6);
    const days = [];
    for (let d = new Date(gridStart); d <= gridEnd; d = addDays(d, 1)) days.push(new Date(d));
    return { view, start: m0, end: m1, days, gridStart, gridEnd };
  }
  if (view === "custom") {
    const s = parseISO(t.customStart) || new Date();
    const e = parseISO(t.customEnd) || addDays(s, 6);
    const start = s <= e ? s : e, end = s <= e ? e : s;
    const days = [];
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) days.push(new Date(d));
    return { view, start, end, days };
  }
  const ws = startOfWeek(anchor, t.weekStartsMonday);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  return { view, start: days[0], end: days[6], days };
};

// ── App ────────────────────────────────────────────────────────────────────
function App() {
  const [t, setTweak] = useTweaks(SAMPLE.tweaks);
  const [log, setLog] = React.useState(SAMPLE.log);
  const [isSample, setIsSample] = React.useState(true);
  const russian = useRussian(t, setTweak);
  const [settingsTab, setSettingsTab] = React.useState("settings");
  const [anchor, setAnchor] = React.useState(() => new Date());
  const [toast, setToast] = React.useState(null);

  const [oldData, setOldData] = React.useState(readOldData);
  const importRef = React.useRef(null);

  // Warn before leaving while there are changes that were not exported.
  const savedKey = React.useRef(null);
  const leaving = React.useRef(false);
  const currentKey = React.useMemo(() => dataKey(t, log), [t, log]);
  if (savedKey.current === null) savedKey.current = currentKey;
  const unsaved = savedKey.current !== currentKey;
  React.useEffect(() => {
    const onLeave = (e) => { if (unsaved && !leaving.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [unsaved]);
  // The browser's Back button can restore a page from memory, data included.
  React.useEffect(() => {
    const onShow = (e) => { if (e.persisted) { leaving.current = true; window.location.reload(); } };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const onExport = () => {
    downloadHistory(t, log);
    savedKey.current = currentKey;
    setToast({ kind: "saved", message: "History file downloaded" });
  };
  const onImportClick = () => {
    if (unsaved && !window.confirm("Importing will replace the changes you have not exported. Continue?")) return;
    importRef.current && importRef.current.click();
  };
  const onImportFile = (file) => {
    if (!file) return;
    const fail = (message) => setToast({ kind: "error", message });
    const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
    const reader = new FileReader();
    reader.onerror = () => fail("Could not read file.");
    reader.onload = () => {
      let data;
      try { data = JSON.parse(String(reader.result || "")); } catch (e) { fail("Invalid JSON file."); return; }
      if (!isObj(data) || data.app !== "baileys-med-schedule" || !isObj(data.tweaks)) {
        fail("This file is not a med schedule export.");
        return;
      }
      const nextT = { ...TWEAK_DEFAULTS, avatarId: undefined, customBg: "", foodTipText: "", ...data.tweaks };
      const nextLog = isObj(data.log) ? data.log : {};
      savedKey.current = dataKey({ ...t, ...nextT }, nextLog);
      setTweak(nextT);
      setLog(nextLog);
      setIsSample(false);
      setToast({ kind: "saved", message: "History imported" });
    };
    reader.readAsText(file);
  };
  // Auto-dismiss toast
  React.useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);

  React.useEffect(() => {
    const theme = THEMES[t.theme] || THEMES.cream;
    const root = document.documentElement;
    Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
    if (t.customBg) {
      root.style.setProperty("--bg", t.customBg);
      root.style.setProperty("--bg-2", t.customBg);
    }
    document.body.classList.toggle("minimal-print", !!t.minimalPrint);
    document.body.setAttribute("data-view", t.view || "week");
    const name = (t.dogName || "").trim();
    document.title = name ? `${name}'s Schedule` : "Medication Schedule";
  }, [t.theme, t.minimalPrint, t.view, t.customBg, t.dogName]);

  const range = React.useMemo(() => computeRange(anchor, t), [anchor, t.view, t.customStart, t.customEnd, t.weekStartsMonday]);
  const { view, start, end, days, gridStart, gridEnd } = range;
  const todayIso = isoDay(new Date());
  const atToday = days.some((d) => isoDay(d) === todayIso);

  const updateDay = (dayKey, fn) => {
    setLog((prev) => {
      const day = prev[dayKey] || {};
      const next = fn({ ...day });
      return { ...prev, [dayKey]: next };
    });
  };
  const adjustDoses = (slotId, delta) => {
    const medId = String(slotId).replace(/-(am|pm|\d+)$/, "");
    const list = (t.medicines || []).map((m) =>
      m.id === medId && typeof m.dosesRemaining === "number"
        ? { ...m, dosesRemaining: Math.max(0, m.dosesRemaining + delta) }
        : m
    );
    setTweak("medicines", list);
  };
  const onToggle = (dayKey, slotId) => {
    // Block giving a dose when the medicine is out of stock
    const day = log[dayKey] || {};
    const cur = day[slotId];
    const isGiving = !(cur && cur.given);
    if (isGiving) {
      const medId = String(slotId).replace(/-(am|pm|\d+)$/, "");
      const med = (t.medicines || []).find((m) => m.id === medId);
      if (med && (Number(med.dosesRemaining) || 0) <= 0) {
        setToast({ kind: "empty", med: med.name || "Medication" });
        return;
      }
    }
    updateDay(dayKey, (day) => {
      const cur = day[slotId];
      if (cur && cur.given) { delete day[slotId]; adjustDoses(slotId, +1); return day; }
      day[slotId] = { given: true };
      adjustDoses(slotId, -1);
      return day;
    });
  };
  const onSetTime = (dayKey, slotId, hm) => {
    updateDay(dayKey, (day) => {
      const cur = day[slotId] || {};
      if (!hm) { const { at, ...rest } = cur; day[slotId] = { ...rest, given: true }; return day; }
      day[slotId] = { ...cur, given: true, at: hm };
      return day;
    });
  };
  const onNote = (dayKey, kind, val) => {
    updateDay(dayKey, (day) => {
      if (kind === "__toggle") day.__noteOpen = !day.__noteOpen;
      else if (kind === "set") day.note = val;
      return day;
    });
  };

  // Totals consider only "in-range" days (for month, the actual month days, not padding)
  const totals = React.useMemo(() => {
    let given = 0, total = 0;
    for (const d of days) {
      if (view === "month" && (d < start || d > end)) continue;
      const slots = slotsFromTweaks(t);
      total += slots.length;
      const day = log[isoDay(d)] || {};
      for (const s of slots) if (day[s.id] && day[s.id].given) given++;
    }
    return { given, total };
  }, [log, days.map(isoDay).join("|"), view, start, end]);

  const onPrev = () => {
    if (view === "month") setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1));
    else if (view === "week") setAnchor(addDays(start, -1));
  };
  const onNext = () => {
    if (view === "month") setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1));
    else if (view === "week") setAnchor(addDays(end, 1));
  };
  const onToday = () => {
    setAnchor(new Date());
    if (view === "custom") {
      const today = new Date();
      const ws = startOfWeek(today, t.weekStartsMonday);
      setTweak({ customStart: isoDay(ws), customEnd: isoDay(addDays(ws, 6)) });
    }
  };

  return (
    <>
    <CoverPage t={t} />
    <div className="app" data-food-rows={t.foodBoxes ? "" : undefined} data-dense={((n) => n > 12 ? "max" : n > 6 ? "" : undefined)(slotsFromTweaks(t).length)}>
      <Header
        t={t} setTweak={setTweak}
        view={view} start={start} end={end}
        totals={totals} atToday={atToday}
        onPrev={onPrev} onNext={onNext} onToday={onToday}
      />

      {oldData && (
        <div className="no-print" data-old-data="" style={{ ...ft.wrap, marginTop: 0, marginBottom: 20, padding: "14px 18px", border: "1px solid var(--amber-line)", borderRadius: 12, background: "var(--amber-bg)", fontSize: 13, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 300px" }}>An earlier version of this page saved a schedule in this browser. This page no longer keeps data here. Download it if you need it, then remove it.</span>
          <span style={{ display: "flex", gap: 8 }}>
            <button style={ft.action} onClick={() => downloadHistory(oldData.tweaks, oldData.log)}>Download</button>
            <button style={ft.clear} onClick={() => { if (window.confirm("Remove the old saved schedule from this browser? This cannot be undone.")) { removeOldData(); setOldData(null); } }}>Remove</button>
          </span>
        </div>
      )}

      {isSample && (
        <div className="no-print" data-sample="" style={{ ...ft.wrap, marginTop: 0, marginBottom: 20, padding: "14px 18px", border: "1px solid var(--sage-line)", borderRadius: 12, background: "var(--sage-bg)", fontSize: 13, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 300px" }}><strong>Sample dose history.</strong> The doses marked as given and the inventory counts are made up. Import a history file to see the real record.</span>
          <button style={ft.action} onClick={onImportClick}>Import history</button>
        </div>
      )}

      {view !== "month" && <PatientBanner t={t} />}
      {view !== "month" && <ScheduleCard t={t} log={log} />}

      {view === "month" ? (
        <MonthView
          t={t} log={log} days={days} monthStart={start} monthEnd={end}
          todayIso={todayIso} onToggle={onToggle}
        />
      ) : view === "custom" ? (
        <CustomMonthsView
          t={t} log={log} days={days} todayIso={todayIso}
          onToggle={onToggle} onSetTime={onSetTime} onNote={onNote}
        />
      ) : (
        <section style={wk.section} data-week-section="">
            <div style={{ ...wk.colHead, gridTemplateColumns: `180px 1fr 140px` }} data-col-head="">
            <div />
            <div style={{ ...wk.colHeadInner, gridTemplateColumns: `repeat(${slotsFromTweaks(t).length || 1}, 1fr)` }}>
              {slotsFromTweaks(t).map((s) => (
                <div key={s.id} style={wk.colLabel}>{s.label}</div>
              ))}
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em", color: "var(--ink-3)", textTransform: "uppercase", paddingRight: 6, textAlign: "right" }}>Notes</div>
          </div>
          <div style={wk.daysWrap} data-days-wrap="">
            {days.map((d) => (
              <DayRow
                key={isoDay(d)}
                date={d}
                isToday={isoDay(d) === todayIso}
                log={log}
                onToggle={onToggle}
                onSetTime={onSetTime}
                onNote={onNote}
                t={t}
              />
            ))}
          </div>
        </section>
      )}

      {view === "custom" && <CustomPrintSheet t={t} log={log} days={days} />}

      <Footer setLog={setLog} onExport={onExport} onImport={onImportClick} unsaved={unsaved} />
      <input ref={importRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={(e) => { onImportFile(e.target.files && e.target.files[0]); e.target.value = ""; }} />

      <TweaksPanel title="Settings">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, padding: 4, background: "var(--bg-2)", borderRadius: 10, border: "1px solid var(--line)", marginBottom: 4 }}>
          {[{ id: "settings", label: "Settings" }, { id: "medications", label: "Medications" }, { id: "patient", label: "Patient" }, { id: "instructions", label: "Instructions" }].map(tab => (
            <button key={tab.id} onClick={() => setSettingsTab(tab.id)} style={{ flex: 1, padding: "8px 10px", borderRadius: 7, border: "none", cursor: "pointer", background: settingsTab === tab.id ? "var(--card)" : "transparent", color: settingsTab === tab.id ? "var(--ink)" : "var(--ink-2)", fontFamily: "inherit", fontSize: 13, fontWeight: settingsTab === tab.id ? 600 : 500, boxShadow: settingsTab === tab.id ? "0 1px 2px oklch(0 0 0 / 0.06)" : "none", transition: "background 0.15s" }}>{tab.label}</button>
          ))}
        </div>
        {settingsTab === "settings" && <>
        <TweakSection label="Print">
          <TweakToggle label="Minimal print" value={t.minimalPrint} onChange={(v) => setTweak("minimalPrint", v)} />
          <TweakToggle label="Food boxes" value={t.foodBoxes} onChange={(v) => setTweak("foodBoxes", v)} />
        </TweakSection>
        <TweakSection label="View">
          <TweakRadio
            label="Range"
            value={t.view || "week"}
            options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "custom", label: "Custom" }]}
            onChange={(v) => setTweak("view", v)}
          />
          {t.view === "custom" && (
            <>
              <TweakRow label="From">
                <input type="date" className="twk-field" value={t.customStart || ""} onChange={(e) => setTweak("customStart", e.target.value)} />
              </TweakRow>
              <TweakRow label="To">
                <input type="date" className="twk-field" value={t.customEnd || ""} onChange={(e) => setTweak("customEnd", e.target.value)} />
              </TweakRow>
            </>
          )}
        </TweakSection>
        <TweakSection label="Theme">
          <TweakColor
            label="Palette"
            value={(THEMES[t.theme] || THEMES.cream).swatch}
            options={Object.values(THEMES).map((th) => th.swatch)}
            onChange={(sw) => {
              const key = Object.keys(THEMES).find((k) => THEMES[k].swatch === sw
                || JSON.stringify(THEMES[k].swatch) === JSON.stringify(sw));
              if (key) { setTweak("theme", key); setTweak("customBg", ""); }
            }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: 11, color: "var(--ink-3)", letterSpacing: "0.06em", textTransform: "uppercase" }}>Background</span>
              {t.customBg ? (<button type="button" onClick={() => setTweak("customBg", "")} style={{ background: "transparent", border: "none", color: "var(--ink-3)", cursor: "pointer", fontSize: 11, textDecoration: "underline", padding: 0 }}>Reset</button>) : null}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6 }}>
              {["#fff8ee","#f3ebd9","#e8e0c9","#dfeae3","#d8e6f0","#ecdcdc","#2b2d33","#11151c"].map((hex) => {
                const active = (t.customBg || "").toLowerCase() === hex;
                return (<button key={hex} type="button" onClick={() => setTweak("customBg", hex)} title={hex} style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 8, background: hex, border: active ? "2px solid var(--ink)" : "1px solid var(--line)", cursor: "pointer", padding: 0, boxShadow: active ? "0 0 0 2px var(--bg)" : "none" }} aria-label={`Background ${hex}`} />);
              })}
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--card)", cursor: "pointer" }}>
              <span style={{ display: "inline-block", width: 24, height: 24, borderRadius: 6, background: t.customBg || "transparent", border: "1px solid var(--line)", flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: 12, color: "var(--ink-2)" }}>Pick any color</span>
              <input type="color" value={t.customBg || "#ffffff"} onChange={(e) => setTweak("customBg", e.target.value)} style={{ width: 32, height: 32, border: "none", background: "transparent", cursor: "pointer", padding: 0 }} />
            </label>
          </div>
        </TweakSection>
        </>}
        {settingsTab === "medications" && (
          <TweakSection label="Medications">
          {(t.medicines || []).map((m, i) => (
            <div key={m.id} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "8px 0", borderTop: i === 0 ? "none" : "1px solid var(--line)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input className="twk-field" style={{ flex: 1, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 13 }}
                  placeholder="Medication name" value={m.name}
                  onChange={(e) => {
                    const next = [...t.medicines];
                    next[i] = { ...m, name: e.target.value };
                    setTweak("medicines", next);
                  }} />
                <button onClick={() => setTweak("medicines", t.medicines.filter((x) => x.id !== m.id))}
                  style={{ border: "1px solid oklch(0.55 0.18 25)", background: "linear-gradient(135deg, oklch(0.72 0.18 28), oklch(0.55 0.20 22))", color: "white", padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", boxShadow: "0 1px 2px oklch(0.35 0.12 22 / 0.3)" }}
                  aria-label="Delete">×</button>
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <span style={{ fontSize: 10, color: "var(--ink-3)", marginRight: 4 }}>Icon</span>
                {MED_ICONS.map((ic) => {
                  const active = (m.icon || "capsule") === ic.id;
                  return (
                    <button key={ic.id} type="button" title={ic.label}
                      onClick={() => { const next = [...t.medicines]; next[i] = { ...m, icon: ic.id }; setTweak("medicines", next); }}
                      style={{ width: 28, height: 28, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "1px solid " + (active ? "var(--ink)" : "var(--line)"), background: active ? "var(--ink)" : "var(--card)", color: active ? "var(--bg)" : "var(--ink-2)", borderRadius: 6, cursor: "pointer", padding: 0 }}>
                      <MedIcon type={ic.id} size={14} />
                    </button>
                  );
                })}
              </div>
              <div data-med-color-row="" style={{ display: "flex", gap: 3, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 10, color: "var(--ink-3)", marginRight: 4 }}>Print color</span>
                {["", ...MED_COLORS].map((c) => {
                  const active = (m.color || "") === c;
                  return (
                    <button key={c || "none"} type="button" title={c ? "Use " + c : "Blank (no color)"} aria-label={c ? "Print color " + c : "Blank, no print color"} aria-pressed={active}
                      onClick={() => { const next = [...t.medicines]; next[i] = { ...m, color: c }; setTweak("medicines", next); }}
                      style={{ width: c ? 18 : 36, height: 20, borderRadius: 6, padding: 0, cursor: "pointer", fontSize: 10, lineHeight: 1, color: "var(--ink-3)", background: printTint(c) || "var(--card)", border: active ? "2px solid var(--ink)" : "1px solid var(--line)" }}>{c ? "" : "Blank"}</button>
                  );
                })}
                <input type="color" title="Pick any color" aria-label={"Pick any print color for " + m.name} value={m.color || "#ffffff"}
                  onChange={(e) => { const next = [...t.medicines]; next[i] = { ...m, color: e.target.value }; setTweak("medicines", next); }}
                  style={{ width: 24, height: 22, padding: 0, border: m.color && !MED_COLORS.includes(m.color) ? "2px solid var(--ink)" : "1px solid var(--line)", borderRadius: 6, background: "transparent", cursor: "pointer" }} />
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <label style={{ flex: 1, fontSize: 10, color: "var(--ink-3)", display: "flex", flexDirection: "column", gap: 2 }}>Start time
                  {(() => {
                    const parse = (hm) => { const [h, mm] = String(hm || "08:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
                    const fmt = (mins) => { const total = ((mins % (24 * 60)) + 24 * 60) % (24 * 60); const h = Math.floor(total / 60), mm = total % 60; return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
                    const prev = i > 0 ? t.medicines[i - 1] : null;
                    const unit = m.spacingUnit || "min";
                    const spacing = i > 0 ? Math.max(0, parseInt(m.spacingValue, 10) || 0) : 0;
                    const offsetMin = i > 0 ? (unit === "hr" ? spacing * 60 : spacing) : 0;
                    const minMin = prev ? parse(prev.startTime || prev.amTime) + offsetMin : 0;
                    const curMin = parse(m.startTime || m.amTime || "08:00");
                    const invalid = i > 0 && curMin < minMin;
                    return (
                      <>
                        <input type="time" className="twk-field" value={m.startTime || m.amTime || "08:00"}
                          min={i > 0 ? fmt(minMin) : undefined}
                          aria-invalid={invalid ? "true" : "false"}
                          title={invalid ? `Must be at least ${fmt(minMin)} (${spacing} ${unit} after #${i})` : undefined}
                          onChange={(e) => {
                            const v = e.target.value;
                            const newMin = parse(v);
                            if (i > 0 && newMin < minMin) {
                              const next = [...t.medicines]; next[i] = { ...m, startTime: v }; setTweak("medicines", next);
                              return;
                            }
                            const next = [...t.medicines]; next[i] = { ...m, startTime: v }; setTweak("medicines", next);
                          }}
                          style={invalid ? { background: "oklch(0.93 0.10 25)", borderColor: "oklch(0.65 0.18 25)", color: "oklch(0.30 0.12 25)" } : undefined} />
                        {invalid && (
                          <span style={{ fontSize: 10, color: "oklch(0.50 0.18 25)", textTransform: "none", letterSpacing: 0 }}>
                            Must be ≥ {fmt(minMin)} (#{i + 1} needs {spacing} {unit} after #{i})
                          </span>
                        )}
                      </>
                    );
                  })()}
                </label>
                <label style={{ flex: 1, fontSize: 10, color: "var(--ink-3)", display: "flex", flexDirection: "column", gap: 2 }}>Frequency
                  <select className="twk-field" value={Number(m.intervalHours) || 12}
                    onChange={(e) => { const next = [...t.medicines]; next[i] = { ...m, intervalHours: parseInt(e.target.value, 10) }; setTweak("medicines", next); }}
                    style={{ padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 13, fontFamily: "inherit" }}>
                    {[{ v: 4, l: "Every 4 h (6×/day)" },{ v: 6, l: "Every 6 h (4×/day)" },{ v: 8, l: "Every 8 h (3×/day)" },{ v: 12, l: "Every 12 h (2×/day)" },{ v: 24, l: "Once daily" }].map((o) => (<option key={o.v} value={o.v}>{o.l}</option>))}
                  </select>
                </label>
              </div>
              <div style={{ fontSize: 10, color: "var(--ink-3)", fontFamily: "var(--mono)" }}>Doses: {medDoseTimes(m).map((hm) => formatTime12(hm)).join(" · ")}</div>
              <label style={{ fontSize: 10, color: "var(--ink-3)", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1 }}>Doses remaining <span style={{ color: "var(--ink-4)" }}>(edit on refill)</span></span>
                <input type="number" min="0" step="1" className="twk-field" style={{ width: 72, textAlign: "right" }}
                  value={typeof m.dosesRemaining === "number" ? m.dosesRemaining : 0}
                  onChange={(e) => { const v = Math.max(0, parseInt(e.target.value, 10) || 0); const next = [...t.medicines]; next[i] = { ...m, dosesRemaining: v, dosesTotal: v }; setTweak("medicines", next); }} />
              </label>
              <label style={{ fontSize: 10, color: "var(--ink-3)", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1 }}>Cost <span style={{ color: "var(--ink-4)" }}>(total $ for full qty)</span></span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <span style={{ color: "var(--ink-3)" }}>$</span>
                  <input type="number" min="0" step="0.01" placeholder="0" className="twk-field" style={{ width: 80, textAlign: "right" }}
                    value={m.costAmount ?? ""}
                    onChange={(e) => { const next = [...t.medicines]; next[i] = { ...m, costAmount: e.target.value }; setTweak("medicines", next); }} />
                  {(() => {
                    const tot = (typeof m.dosesTotal === "number" && m.dosesTotal > 0) ? m.dosesTotal : 0;
                    const c = parseFloat(m.costAmount) || 0;
                    const pd = tot > 0 ? c / tot : 0;
                    return <span style={{ color: "var(--ink-3)", fontFamily: "var(--mono)", fontSize: 10 }}>· ${pd.toFixed(2)}/dose</span>;
                  })()}
                </span>
              </label>
              {i > 0 && (
                <label style={{ fontSize: 10, color: "var(--ink-3)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ flex: 1 }}>Spacing after #{i} <span style={{ color: "var(--ink-4)" }}>(offset from previous start)</span></span>
                  <input type="number"
                    min="0"
                    max={(m.spacingUnit || "min") === "hr" ? 24 : 60}
                    step="1"
                    className="twk-field"
                    style={{ width: 56, textAlign: "right" }}
                    value={(() => {
                      const unit = m.spacingUnit || "min";
                      const parse = (hm) => { const [h, mm] = String(hm || "08:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
                      const prev = t.medicines[i - 1];
                      const diff = (parse(m.startTime || m.amTime) - parse(prev.startTime || prev.amTime) + 24 * 60) % (24 * 60);
                      return unit === "hr" ? Math.round(diff / 60) : diff;
                    })()}
                    onChange={(e) => {
                      const unit = m.spacingUnit || "min";
                      const cap = unit === "hr" ? 24 : 60;
                      const raw = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                      const v = Math.max(0, Math.min(cap, isNaN(raw) ? 0 : raw));
                      const offsetMin = unit === "hr" ? v * 60 : v;
                      const parse = (hm) => { const [h, mm] = String(hm || "08:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
                      const fmt = (mins) => { const total = ((mins % (24 * 60)) + 24 * 60) % (24 * 60); const h = Math.floor(total / 60), mm = total % 60; return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
                      const prev = t.medicines[i - 1];
                      const newStart = fmt(parse(prev.startTime || prev.amTime) + offsetMin);
                      const next = [...t.medicines];
                      next[i] = { ...m, startTime: newStart, spacingUnit: unit, spacingValue: v };
                      setTweak("medicines", next);
                    }}
                  />
                  <select className="twk-field" value={m.spacingUnit || "min"}
                    onChange={(e) => {
                      const newUnit = e.target.value;
                      const parse = (hm) => { const [h, mm] = String(hm || "08:00").split(":").map((x) => parseInt(x, 10) || 0); return h * 60 + mm; };
                      const fmt = (mins) => { const total = ((mins % (24 * 60)) + 24 * 60) % (24 * 60); const h = Math.floor(total / 60), mm = total % 60; return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
                      const prev = t.medicines[i - 1];
                      const oldUnit = m.spacingUnit || "min";
                      const diffMin = (parse(m.startTime || m.amTime) - parse(prev.startTime || prev.amTime) + 24 * 60) % (24 * 60);
                      const displayed = oldUnit === "hr" ? Math.max(1, Math.round(diffMin / 60)) : Math.max(1, diffMin);
                      const cap = newUnit === "hr" ? 24 : 60;
                      const v = Math.max(1, Math.min(cap, displayed));
                      const offsetMin = newUnit === "hr" ? v * 60 : v;
                      const newStart = fmt(parse(prev.startTime || prev.amTime) + offsetMin);
                      const next = [...t.medicines];
                      next[i] = { ...m, spacingUnit: newUnit, spacingValue: v, startTime: newStart };
                      setTweak("medicines", next);
                    }}
                    style={{ padding: "4px 6px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 12, fontFamily: "inherit" }}>
                    <option value="min">min</option>
                    <option value="hr">hr</option>
                  </select>
                </label>
              )}
            </div>
          ))}
          <button
            onClick={() => {
              const id = "m" + Date.now().toString(36);
              setTweak("medicines", [...(t.medicines || []), { id, name: "New medication", startTime: "08:00", intervalHours: 12, dosesRemaining: 10, dosesTotal: 10, icon: "capsule", spacingValue: 10, spacingUnit: "min" }]);
            }}
            style={{ marginTop: 8, padding: "6px 10px", border: "1px dashed var(--line)", background: "transparent", color: "var(--ink-2)", borderRadius: 6, cursor: "pointer", fontSize: 12, width: "100%" }}>
            + Add medication
          </button>
          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 8 }}>
            <button onClick={onExport} style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid var(--ink)", background: "var(--ink)", color: "var(--bg)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Export history file</button>
          </div>
          </TweakSection>
        )}
        {settingsTab === "settings" && <>
        <TweakSection label="Schedule">
          <TweakRadio label="Week starts" value={t.weekStartsMonday ? "mon" : "sun"} options={[{ value: "mon", label: "Monday" }, { value: "sun", label: "Sunday" }]} onChange={(v) => setTweak("weekStartsMonday", v === "mon")} />
        </TweakSection>
        <TweakSection label="Display">
          <TweakToggle label="Show food tip" value={t.showWithFood} onChange={(v) => setTweak("showWithFood", v)} />
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: "var(--ink-3)", letterSpacing: "0.04em", textTransform: "uppercase" }}>Tip text
            <textarea rows="10" className="twk-field" placeholder="Give with a small meal to settle the stomach." value={t.foodTipText || ""} onChange={(e) => setTweak("foodTipText", e.target.value)} style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 13, fontFamily: "inherit", resize: "vertical", textTransform: "none", letterSpacing: 0, minHeight: 156, lineHeight: 1.5 }} />
          </label>
        </TweakSection>
        <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
          <button onClick={onExport} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--ink)", color: "var(--bg)", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: "0.02em" }}>Export history file</button>
        </div>
        </>}
        {settingsTab === "patient" && (<>
          <TweakSection label="Patient">
            <PatientForm t={t} setTweak={setTweak} />
          </TweakSection>
          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
            <button onClick={onExport} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--ink)", color: "var(--bg)", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: "0.02em" }}>Export history file</button>
          </div>
        </>)}
        {settingsTab === "instructions" && (<>
          <TweakSection label="Instructions">
            <InstructionsForm t={t} setTweak={setTweak} russian={russian} />
          </TweakSection>
          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
            <button onClick={onExport} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--ink)", color: "var(--bg)", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: "0.02em" }}>Export history file</button>
          </div>
        </>)}
      </TweaksPanel>
      {toast && toast.kind === "saved" && (
        <div className="no-print" role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 12, background: "var(--ink)", color: "var(--bg)", boxShadow: "0 8px 24px oklch(0 0 0 / 0.18)", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>
          <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, background: "oklch(0.7 0.12 145)", color: "oklch(0.18 0.04 60)", borderRadius: 999, fontWeight: 700, flexShrink: 0 }}>✓</span>
          <span>{toast.message || "Saved"}</span>
        </div>
      )}
      {toast && toast.kind === "error" && (
        <div className="no-print" role="alert" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, padding: "12px 16px", borderRadius: 12, background: "oklch(0.45 0.16 25)", color: "white", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>{toast.message}</div>
      )}
      {toast && toast.kind === "empty" && (
        <div className="no-print" role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 12, background: "var(--ink)", color: "var(--bg)", boxShadow: "0 8px 24px oklch(0 0 0 / 0.18)", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>
          <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, background: "oklch(0.85 0.18 90)", color: "oklch(0.18 0.04 60)", borderRadius: 4, fontWeight: 700, flexShrink: 0 }}>!</span>
          <span><strong style={{ fontWeight: 600 }}>{toast.med}</strong> is finished. Refill it in the ⚙ Settings panel before logging more doses.</span>
          <button onClick={() => setToast(null)} style={{ background: "transparent", border: "none", color: "var(--bg-2)", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 0, marginLeft: 4 }} aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
    </>
  );
}

// Print-only layout for a custom date range: equal boxes that fill the sheet.
// Portrait puts one day on each line, landscape two. Without food boxes, up to
// 62 days per page, split evenly. With them there is room to write: 21 days per
// page (24 in landscape), and each page is filled before the next one starts.
// Both sheets are rendered; the print orientation decides which one shows.
function CustomPrintSheet(props) {
  return (
    <div data-custom-print="">
      <CustomPrintPages {...props} sheet="portrait" />
      <CustomPrintPages {...props} sheet="landscape" />
    </div>
  );
}
function CustomPrintPages({ t, log, days, sheet }) {
  const slots = slotsFromTweaks(t);
  const fill = t.foodBoxes && slots.length <= 6;
  const most = !t.foodBoxes ? 62 : fill && sheet === "landscape" ? 24 : 21;
  const pageCount = Math.max(1, Math.ceil(days.length / most));
  const perPage = fill && (pageCount > 1 || sheet === "landscape") ? most : Math.ceil(days.length / pageCount);
  const pages = Array.from({ length: pageCount }, (_, i) => days.slice(i * perPage, (i + 1) * perPage));
  const size = { "--rows-p": perPage, "--rows-l": Math.ceil(perPage / 2), "--doses": slots.length || 1 };
  const dow = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const head = (key) => (
    <div className="cps-line cps-head" key={key}>
      <span>Date</span>
      {slots.map((s) => <span key={s.id}>{medNameFor(s, t)} · {formatTime12(scheduledHMFor(s, t))}</span>)}
    </div>
  );
  return (
    <div data-sheet={sheet} style={size}>
      {pages.map((page, i) => (
        <section className="cps-page" key={i}>
          <div className="cps-title">
            <b>{t.dogName ? `${t.dogName}’s schedule` : "Medication schedule"}</b>
            <span>{fmtRange(page[0], page[page.length - 1])}</span>
          </div>
          <div className="cps-heads">{head("a")}{head("b")}</div>
          <div className="cps-days">
            {page.map((d) => {
              const state = log[isoDay(d)] || {};
              return (
                <div className="cps-line" key={isoDay(d)}>
                  <span className="cps-date">{dow[d.getDay()]} {MONTHS_SHORT[d.getMonth()]} {d.getDate()}</span>
                  {slots.map((s) => {
                    const dose = state[s.id];
                    const given = !!(dose && dose.given);
                    return (
                      <span className="cps-box" key={s.id} data-given={given ? "" : undefined} {...medColorProps(((t.medicines || []).find((m) => m.id === s.medId) || {}).color)}>
                        <span className="cps-top">
                        <b className="cps-icon"><MedIcon type={((t.medicines || []).find((m) => m.id === s.medId) || {}).icon || "capsule"} size={11} /></b>
                        {t.foodBoxes && <em className="cps-name">{medNameFor(s, t)}</em>}
                        <span className="cps-time">{formatTime12(scheduledHMFor(s, t))}</span>
                        <i>{given && <><span className="cps-tick">✓ </span>{formatTime12(dose.at || scheduledHMFor(s, t))}</>}</i>
                        {t.foodBoxes && <span className="cps-check">{given ? "✓" : ""}</span>}
                        </span>
                        {t.foodBoxes && <span className="cps-food">Food:</span>}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

// ── CustomMonthsView ───────────────────────────────────────────────────────
// Groups range days by month and renders each month as its own column. In
// print, the two columns sit side-by-side on a single portrait sheet so a
// 60-ish-day range (≈ 2 months) prints to one page split into two halves.
function CustomMonthsView({ t, log, days, todayIso, onToggle, onSetTime, onNote }) {
  const groups = React.useMemo(() => {
    const map = new Map();
    for (const d of days) {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!map.has(k)) map.set(k, { key: k, label: monthLabel(d), days: [] });
      map.get(k).days.push(d);
    }
    return Array.from(map.values());
  }, [days.map(isoDay).join("|")]);

  return (
    <section style={wk.section} data-week-section="" data-custom-months="">
      <div className="custom-months-grid" data-custom-months-grid="">
        {groups.map((g) => (
          <div key={g.key} className="custom-month" data-custom-month="">
            <div className="custom-month-head">
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--ink-3)" }}>Month</div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: 22, fontWeight: 400, margin: 0 }}>{g.label}</h3>
            </div>
            <div style={wk.daysWrap} data-days-wrap="">
              {g.days.map((d) => (
                <DayRow
                  key={isoDay(d)}
                  date={d}
                  isToday={isoDay(d) === todayIso}
                  log={log}
                  onToggle={onToggle}
                  onSetTime={onSetTime}
                  onNote={onNote}
                  t={t}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
// Compact 7-col calendar grid: each day cell shows its number + 4 mini
// dose boxes (AM-1, AM-2, PM-1, PM-2). Designed to fit one Letter page in
// portrait orientation when printed.
function MonthView({ t, log, days, monthStart, monthEnd, todayIso, onToggle }) {
  const dowLabels = t.weekStartsMonday
    ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
    : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const slotMini = [];
  for (const m of (t.medicines || [])) medDoseTimes(m).forEach((hm, i) => slotMini.push({ id: `${m.id}-${i}`, hm, name: m.name, icon: m.icon || "capsule", color: m.color }));
  slotMini.sort((a, b) => a.hm.localeCompare(b.hm));
  return (
    <section className="month-grid" data-month-grid="">
      <div className="month-dow">
        {dowLabels.map((l) => <div key={l} className="month-dow-cell">{l}</div>)}
      </div>
      <div className="month-cells">
        {days.map((d) => {
          const inMonth = d >= monthStart && d <= monthEnd;
          const key = isoDay(d);
          const isToday = key === todayIso;
          const dayState = log[key] || {};
          return (
            <div key={key} className={`month-cell${inMonth ? "" : " out"}${isToday ? " today" : ""}`} data-tinted="">
              <div className="month-cell-num">{d.getDate()}</div>
              {inMonth && (
                <div className="month-doses">
                  {slotMini.map((s) => {
                    const given = !!(dayState[s.id] && dayState[s.id].given);
                    return (
                      <button
                        key={s.id}
                        {...medColorProps(s.color)}
                        className={`month-dose${given ? " on" : ""}`}
                        onClick={() => onToggle(key, s.id)}
                        data-cell-given={given ? "" : undefined}
                        title={`${s.name} · ${formatTime12(s.hm)}`}
                      >
                        <span className="month-dose-icon" aria-hidden="true"><MedIcon type={s.icon} size={12} color="var(--ink-2)" /></span>
                        <span className="month-dose-time">{formatTime12(s.hm).replace(":00","")}</span>
                        {given && <span className="month-dose-check" data-check-pill=""><IconCheck size={9} stroke="white" /></span>}
                        {t.foodBoxes && <span className="print-only dose-food">Food:</span>}
                      </button>
                    );
                  })}
                  {t.foodBoxes && <div className="print-only month-food">Food</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Footer({ setLog, onExport, onImport, unsaved }) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const onClearAll = () => {
    setLog(() => ({}));
    setConfirmOpen(false);
  };
  return (
    <footer style={ft.wrap} className="no-print">
      <div style={{ color: "var(--ink-3)", fontSize: 13, flex: "1 1 220px", minWidth: 0 }}>
        Nothing is saved on this page. Export your history before you leave to keep changes. Tap a given dose to edit its time or undo.
        {unsaved && <div data-unsaved="" style={{ marginTop: 6, fontSize: 12, fontWeight: 600, color: "var(--amber)" }}>You have changes that are not exported yet.</div>}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={ft.action} onClick={onExport} title="Download a JSON file with all settings, patient info, medicines, and dose history.">Export history</button>
        <button style={ft.action} onClick={onImport} title="Replace current data with an exported JSON file.">Import history</button>
        <button style={ft.clear} onClick={() => setConfirmOpen(true)}>Clear all</button>
      </div>
      {confirmOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="clear-all-title"
          style={{ position: "fixed", inset: 0, zIndex: 10000, background: "oklch(0.18 0.04 60 / 0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}>
          <div style={{ background: "var(--bg)", color: "var(--ink)", borderRadius: 16, border: "1px solid var(--line)", boxShadow: "0 24px 60px oklch(0.18 0.04 60 / 0.35)", maxWidth: 460, width: "100%", padding: "24px 24px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, oklch(0.78 0.16 30), oklch(0.58 0.20 22))", color: "white", fontWeight: 700, fontSize: 20, boxShadow: "0 2px 6px oklch(0.4 0.14 22 / 0.35)" }}>!</span>
              <h2 id="clear-all-title" style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em", color: "var(--ink)" }}>Clear all logged doses?</h2>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.55, color: "var(--ink-2)" }}>
              <p style={{ margin: "0 0 8px" }}>This action <strong style={{ color: "var(--ink)" }}>cannot be undone</strong>.</p>
              <p style={{ margin: 0 }}>Once cleared, every old data entry — every checkmark, time, and note across all weeks and months — will be permanently erased.</p>
              <p style={{ margin: "10px 0 0" }}>Do you wish to proceed?</p>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
              <button onClick={() => setConfirmOpen(false)} autoFocus
                style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--card)", color: "var(--ink)", fontSize: 14, fontWeight: 500, cursor: "pointer", minWidth: 80 }}>No</button>
              <button onClick={onClearAll}
                style={{ padding: "10px 22px", borderRadius: 10, border: "1px solid oklch(0.55 0.18 25)", background: "linear-gradient(135deg, oklch(0.72 0.18 28), oklch(0.55 0.20 22))", color: "white", fontSize: 14, fontWeight: 600, cursor: "pointer", minWidth: 80, boxShadow: "0 2px 6px oklch(0.4 0.14 22 / 0.3)" }}>Yes, clear all</button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const hd = {
  wrap: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr)",
    gridTemplateRows: "auto auto",
    rowGap: 22, columnGap: 24,
    alignItems: "center",
    paddingBottom: 22,
    borderBottom: "1px solid var(--line)",
    marginBottom: 28,
  },
  left: { display: "flex", gap: 16, alignItems: "center" },
  markWrap: {
    width: 56, height: 56, borderRadius: 16,
    background: "var(--bg-2)",
    border: "1px solid var(--line)",
    display: "grid", placeItems: "center",
    color: "var(--ink-2)",
  },
  eyebrow: {
    fontFamily: "var(--mono)",
    fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase",
    color: "var(--ink-3)",
  },
  title: {
    margin: "2px 0 0",
    fontFamily: "var(--serif)",
    fontSize: 38, fontWeight: 500, lineHeight: 1.05,
    letterSpacing: "-0.01em",
    whiteSpace: "nowrap",
  },
  right: { display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 10, alignItems: "center" },
  weekNav: {
    display: "flex", alignItems: "center", gap: 6,
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: 999,
    padding: "6px 8px",
  },
  navBtn: {
    width: 30, height: 30, borderRadius: 999,
    border: "none", background: "transparent",
    display: "grid", placeItems: "center",
    cursor: "pointer", color: "var(--ink-2)",
  },
  weekLabel: { padding: "0 12px", textAlign: "center", minWidth: 200 },
  todayBtn: {
    height: 36, padding: "0 14px",
    borderRadius: 999,
    border: "1px solid var(--line)",
    background: "var(--card)",
    color: "var(--ink)",
    fontSize: 13, fontWeight: 500,
    cursor: "pointer",
  },
  progressWrap: { gridColumn: "1 / -1" },
  viewSwitch: {
    display: "flex", gap: 2,
    background: "var(--bg-2)", border: "1px solid var(--line)",
    borderRadius: 999, padding: 3,
  },
  viewBtn: {
    border: "none", background: "transparent",
    height: 30, padding: "0 12px", borderRadius: 999,
    fontSize: 13, color: "var(--ink-2)", cursor: "pointer",
  },
  viewBtnOn: {
    background: "var(--card)", color: "var(--ink)",
    boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
  },
  dateField: {
    border: "1px solid var(--line)", background: "var(--card)",
    color: "var(--ink)", padding: "4px 8px", borderRadius: 6,
    fontFamily: "var(--mono)", fontSize: 12,
  },
};

const pb = {
  row: { display: "flex", alignItems: "center", gap: 16 },
  label: { flexShrink: 0, minWidth: 240, fontSize: 14 },
  track: {
    flex: 1, height: 8,
    background: "var(--line-2)",
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    background: "linear-gradient(90deg, var(--sage) 0%, oklch(0.72 0.08 148) 100%)",
    borderRadius: 999,
    transition: "width 0.4s cubic-bezier(0.3,0.7,0.4,1)",
  },
};

const sc = {
  card: {
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: "var(--r-lg)",
    padding: 22,
    marginBottom: 28,
    boxShadow: "0 1px 0 rgba(255,255,255,0.6) inset, 0 1px 2px rgba(0,0,0,0.02)",
  },
  head: {
    display: "flex", alignItems: "flex-start", justifyContent: "space-between",
    gap: 16, marginBottom: 18,
  },
  h2: {
    margin: "4px 0 0",
    fontFamily: "var(--serif)",
    fontSize: 22, fontWeight: 400, letterSpacing: "-0.005em",
    color: "var(--ink)",
  },
  tip: {
    display: "flex", alignItems: "flex-start", gap: 10,
    background: "var(--bg-2)",
    border: "1px solid var(--line-2)",
    borderRadius: 12,
    padding: "10px 14px",
    fontSize: 13, lineHeight: 1.5, color: "var(--ink-2)",
    width: "100%",
    wordBreak: "break-word",
    overflowWrap: "anywhere",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 0,
    border: "1px solid var(--line-2)",
    borderRadius: "var(--r-md)",
    overflow: "hidden",
  },
  slot: {
    padding: "16px 18px",
    borderRight: "1px solid var(--line-2)",
    background: "linear-gradient(180deg, var(--bg-2) 0%, transparent 100%)",
  },
  slotTime: {
    fontFamily: "var(--serif)",
    fontSize: 26, fontWeight: 400, color: "var(--ink)",
    letterSpacing: "-0.01em",
    fontVariantNumeric: "tabular-nums",
  },
  slotMed: {
    marginTop: 4,
    fontSize: 14, color: "var(--ink-2)",
  },
  slotTag: {
    marginTop: 8,
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--ink-3)",
  },
};

const wk = {
  section: { },
  colHead: {
    display: "grid",
    gridTemplateColumns: "180px 1fr 140px",
    gap: 12,
    padding: "0 4px 10px",
    borderBottom: "1px solid var(--line-2)",
    marginBottom: 6,
  },
  colHeadInner: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 10,
  },
  colLabel: {
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--ink-3)",
  },
  daysWrap: {
    display: "flex", flexDirection: "column", gap: 6,
  },
};

const dr = {
  row: {
    display: "grid",
    gridTemplateColumns: "180px 1fr 140px",
    gap: 12,
    alignItems: "stretch",
    padding: "14px 4px",
    borderBottom: "1px solid var(--line-2)",
    transition: "background 0.18s ease",
  },
  todayRow: {
    background: "linear-gradient(90deg, oklch(0.96 0.025 75 / 0.55) 0%, transparent 60%)",
    borderRadius: "var(--r-md)",
    border: "1px solid var(--amber-line)",
    padding: "14px 12px",
    margin: "2px -8px",
  },
  dateCol: {
    paddingLeft: 4, paddingTop: 4,
    display: "flex", flexDirection: "column", gap: 4,
    position: "relative",
  },
  todayPip: {
    alignSelf: "flex-start",
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--amber)",
    background: "var(--amber-bg)",
    borderRadius: 999,
    padding: "2px 8px",
    marginBottom: 4,
  },
  dow: {
    fontSize: 13, color: "var(--ink-2)",
  },
  dnum: {
    display: "flex", alignItems: "baseline",
    fontVariantNumeric: "tabular-nums",
  },
  dosesCol: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 10,
  },
  noteCol: {
    display: "flex", flexDirection: "column", gap: 6,
    paddingTop: 2,
  },
  noteToggle: {
    appearance: "none",
    background: "transparent",
    border: "none",
    color: "var(--ink-3)",
    fontSize: 12,
    cursor: "pointer",
    textAlign: "left",
    padding: 0,
  },
  noteInput: {
    width: "100%", minHeight: 60,
    padding: 8,
    border: "1px solid var(--line)",
    borderRadius: 8,
    background: "var(--card)",
    fontFamily: "inherit",
    fontSize: 13,
    color: "var(--ink)",
    resize: "vertical",
    outline: "none",
  },
};

const dc = {
  wrap: { position: "relative" },
  cell: {
    appearance: "none",
    width: "100%",
    textAlign: "left",
    padding: "10px 12px",
    border: "1px solid var(--line)",
    borderRadius: 10,
    background: "var(--card)",
    cursor: "pointer",
    transition: "all 0.15s ease",
    minHeight: 72,
    height: "100%",
    display: "flex", flexDirection: "column", gap: 6,
  },
  future: { },
  due: {
    background: "var(--amber-bg)",
    borderColor: "var(--amber-line)",
    boxShadow: "0 0 0 3px oklch(0.94 0.05 75 / 0.5)",
  },
  missed: {
    background: "transparent",
    borderColor: "var(--line)",
    borderStyle: "dashed",
    color: "var(--ink-3)",
  },
  given: {
    background: "var(--sage-bg)",
    borderColor: "var(--sage-line)",
  },
  medRow: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--ink-2)" },
  medDot: { width: 8, height: 8, borderRadius: 999, flexShrink: 0 },
  medName: { fontWeight: 500 },
  timeRow: {
    display: "flex", alignItems: "baseline",
    gap: 8, flexWrap: "wrap",
  },
  timeMain: {
    fontFamily: "var(--serif)",
    fontSize: 18, fontWeight: 400,
    color: "var(--ink)",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.005em",
  },
  timeSched: {
    fontFamily: "var(--mono)",
    fontSize: 10,
    color: "var(--ink-3)",
    letterSpacing: "0.02em",
  },
  checkPill: {
    width: 18, height: 18, borderRadius: 999,
    background: "var(--sage)",
    display: "inline-grid", placeItems: "center",
    flexShrink: 0,
  },
  dueTag: {
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--amber)",
    background: "white",
    borderRadius: 4,
    padding: "1px 5px",
  },
  missedTag: {
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--rose)",
  },
  futureTag: {
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.04em",
    color: "var(--ink-3)",
  },
  pop: {
    position: "absolute",
    top: "calc(100% + 6px)",
    left: 0,
    background: "var(--card)",
    border: "1px solid var(--line)",
    borderRadius: 10,
    padding: 10,
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
    zIndex: 10,
    minWidth: 170,
    display: "flex", flexDirection: "column", gap: 8,
  },
  popHd: {
    fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--ink-3)",
  },
  popInput: {
    width: "100%", height: 32,
    padding: "0 8px",
    border: "1px solid var(--line)",
    borderRadius: 8,
    background: "var(--bg-2)",
    fontFamily: "inherit",
    fontSize: 14,
    color: "var(--ink)",
    outline: "none",
  },
  popUndo: {
    appearance: "none",
    height: 30,
    border: "1px solid var(--line)",
    borderRadius: 8,
    background: "transparent",
    color: "var(--ink-2)",
    cursor: "pointer",
    fontSize: 12,
  },
};

const ft = {
  wrap: {
    marginTop: 32,
    paddingTop: 18,
    borderTop: "1px solid var(--line-2)",
    display: "flex", justifyContent: "space-between", alignItems: "center",
    gap: 16,
  },
  clear: {
    appearance: "none",
    height: 32, padding: "0 16px",
    border: "1px solid oklch(0.55 0.18 25)",
    borderRadius: 999,
    background: "linear-gradient(135deg, oklch(0.72 0.18 28), oklch(0.55 0.20 22))",
    color: "white",
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.02em",
    cursor: "pointer",
    boxShadow: "0 2px 6px oklch(0.4 0.14 22 / 0.3)",
  },
  action: {
    appearance: "none",
    height: 32, padding: "0 14px",
    border: "1px solid var(--line)",
    borderRadius: 999,
    background: "var(--bg-2)",
    color: "var(--ink-2)",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
  },
};

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
