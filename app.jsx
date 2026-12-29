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
function MedIcon({ type, size = 18, color = "currentColor" }) {
  const s = size;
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
        <clipPath id={`cap-${size}`}>
          <rect x="2" y="9" width="20" height="6" rx="3" transform="rotate(-30 12 12)" />
        </clipPath>
      </defs>
      <g clipPath={`url(#cap-${size})`}>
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

// Opening view: Bailey's profile with made-up, randomly generated medications,
// doses and date of birth. Never put real ones here; this file is public.
const makeSample = () => {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const pad = (n) => String(n).padStart(2, "0");
  const hour = pick([6, 8, 9, 10]);
  const medicines = [
    { id: "s1", name: "Sample capsule", startTime: `${pad(hour)}:00`, intervalHours: pick([12, 24]), icon: "capsule", spacingValue: 10, spacingUnit: "min" },
    { id: "s2", name: "Sample tablet", startTime: `${pad(hour)}:${pick(["15", "20", "45"])}`, intervalHours: pick([12, 24]), icon: "pill", spacingUnit: "min" },
  ];
  medicines[1].spacingValue = Number(medicines[1].startTime.slice(3));
  const log = {};
  const used = { s1: 0, s2: 0 };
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
    dob: `${pick([2015, 2016, 2017])}-${pad(pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]))}-${pad(1 + Math.floor(Math.random() * 28))}`,
    allergies: "Chicken",
    diagnosis: "Congestive Heart Failure",
    healthProblems: "Lumps, Teeth, Heart Problem",
    specialNeeds: "Do not walk long distances, keep fresh water near him at all times, take him outside to pee every hour",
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

// @page can't be scoped by a selector, so the sheet orientation is swapped
// in just before printing and removed afterwards.
function printPage(orientation) {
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
    <header style={hd.wrap}>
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
        {view !== "week" ? (
          <React.Fragment>
            <button style={hd.todayBtn} onClick={() => printPage("portrait")}>Print portrait</button>
            <button style={hd.todayBtn} onClick={() => printPage("landscape")}>Print landscape</button>
          </React.Fragment>
        ) : (
          <button style={hd.todayBtn} onClick={() => printPage("portrait")}>Print</button>
        )}
      </div>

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
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px", padding: "10px 16px", borderRadius: 12, background: "var(--card)", border: "1px solid var(--line)", marginBottom: 12, fontSize: 13, color: "var(--ink-2)", lineHeight: 1.4 }}>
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
      <div style={sc.grid}>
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
        <div style={dr.dow}>{DAYS_LONG[date.getDay()]}</div>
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
            style={dr.noteInput}
            value={dayState.note || ""}
            placeholder="e.g. ate well, slight limp, vet call…"
            onChange={(e) => onNote(dayKey, "set", e.target.value)}
          />
        )}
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
    <div className="app">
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
          <span style={{ flex: "1 1 300px" }}><strong>Sample schedule.</strong> The medications, dose times, dose history and date of birth shown are made up. Import a history file to see the real schedule.</span>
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
        <div style={{ display: "flex", gap: 4, padding: 4, background: "var(--bg-2)", borderRadius: 10, border: "1px solid var(--line)", marginBottom: 4 }}>
          {[{ id: "settings", label: "Settings" }, { id: "medications", label: "Medications" }, { id: "patient", label: "Patient" }].map(tab => (
            <button key={tab.id} onClick={() => setSettingsTab(tab.id)} style={{ flex: 1, padding: "8px 10px", borderRadius: 7, border: "none", cursor: "pointer", background: settingsTab === tab.id ? "var(--card)" : "transparent", color: settingsTab === tab.id ? "var(--ink)" : "var(--ink-2)", fontFamily: "inherit", fontSize: 13, fontWeight: settingsTab === tab.id ? 600 : 500, boxShadow: settingsTab === tab.id ? "0 1px 2px oklch(0 0 0 / 0.06)" : "none", transition: "background 0.15s" }}>{tab.label}</button>
          ))}
        </div>
        {settingsTab === "settings" && <>
        <TweakSection label="Print">
          <TweakToggle label="Minimal print" value={t.minimalPrint} onChange={(v) => setTweak("minimalPrint", v)} />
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
      </TweaksPanel>
      {toast && toast.kind === "saved" && (
        <div role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 12, background: "var(--ink)", color: "var(--bg)", boxShadow: "0 8px 24px oklch(0 0 0 / 0.18)", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>
          <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, background: "oklch(0.7 0.12 145)", color: "oklch(0.18 0.04 60)", borderRadius: 999, fontWeight: 700, flexShrink: 0 }}>✓</span>
          <span>{toast.message || "Saved"}</span>
        </div>
      )}
      {toast && toast.kind === "error" && (
        <div role="alert" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, padding: "12px 16px", borderRadius: 12, background: "oklch(0.45 0.16 25)", color: "white", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>{toast.message}</div>
      )}
      {toast && toast.kind === "empty" && (
        <div role="status" aria-live="polite" style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", zIndex: 9999, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 12, background: "var(--ink)", color: "var(--bg)", boxShadow: "0 8px 24px oklch(0 0 0 / 0.18)", fontSize: 14, maxWidth: "min(440px, 90vw)" }}>
          <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, background: "oklch(0.85 0.18 90)", color: "oklch(0.18 0.04 60)", borderRadius: 4, fontWeight: 700, flexShrink: 0 }}>!</span>
          <span><strong style={{ fontWeight: 600 }}>{toast.med}</strong> is finished. Refill it in the ⚙ Settings panel before logging more doses.</span>
          <button onClick={() => setToast(null)} style={{ background: "transparent", border: "none", color: "var(--bg-2)", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 0, marginLeft: 4 }} aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  );
}

// Print-only layout for a custom date range: equal boxes that fill the sheet.
// Portrait puts one day on each line, landscape two. Up to 62 days per page;
// longer ranges are split evenly, with the same box size on every page.
function CustomPrintSheet({ t, log, days }) {
  const slots = slotsFromTweaks(t);
  const pageCount = Math.max(1, Math.ceil(days.length / 62));
  const perPage = Math.ceil(days.length / pageCount);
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
    <div data-custom-print="" style={size}>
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
                      <span className="cps-box" key={s.id}>
                        <span>{formatTime12(scheduledHMFor(s, t))}</span>
                        <i>{given ? "✓ " + (dose.at ? formatTime12(dose.at) : "") : ""}</i>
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
  for (const m of (t.medicines || [])) medDoseTimes(m).forEach((hm, i) => slotMini.push({ id: `${m.id}-${i}`, hm, name: m.name, icon: m.icon || "capsule" }));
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
                        className={`month-dose${given ? " on" : ""}`}
                        onClick={() => onToggle(key, s.id)}
                        data-cell-given={given ? "" : undefined}
                        title={`${s.name} · ${formatTime12(s.hm)}`}
                      >
                        <span className="month-dose-icon" aria-hidden="true"><MedIcon type={s.icon} size={12} color="var(--ink-2)" /></span>
                        <span className="month-dose-time">{formatTime12(s.hm).replace(":00","")}</span>
                        {given && <span className="month-dose-check" data-check-pill=""><IconCheck size={9} stroke="white" /></span>}
                      </button>
                    );
                  })}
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
    gridTemplateColumns: "1fr auto",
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
  },
  right: { display: "flex", gap: 10, alignItems: "center" },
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
