/* Utilitários: formatação, datas, ícones e pequenos blocos de HTML */
const COMMISSION = 0.1;
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTHS_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const pad2 = (n) => String(n).padStart(2, "0");
const brl = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const toISO = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
const todayISO = () => toISO(new Date());
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function parseISO(iso) { const p = iso.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function dayLabel(iso) {
  if (iso === todayISO()) return "Hoje";
  if (iso === toISO(addDays(new Date(), 1))) return "Amanhã";
  const d = parseISO(iso);
  return WD[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()];
}
const lessonWhen = (l) => dayLabel(l.date) + " · " + l.time;
const lessonOrder = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
const addHour = (t) => pad2((parseInt(t.slice(0, 2), 10) + 1) % 24) + t.slice(2);
const monthKey = (iso) => iso.slice(0, 7);
const firstName = (n) => String(n).trim().split(/\s+/)[0];
function initials(name) {
  const p = String(name).trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  return ((p[0][0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
function longDate() {
  return new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
}
function lastMonths(n) {
  const now = new Date(), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push([d.getFullYear() + "-" + pad2(d.getMonth() + 1), MONTHS_SHORT[d.getMonth()]]);
  }
  return out;
}
function timeAgo(iso) {
  const min = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 60) return "há " + min + " min";
  const h = Math.round(min / 60);
  if (h < 24) return "há " + h + " h";
  return "há " + Math.round(h / 24) + " d";
}
/* Escapa texto digitado pelo usuário antes de colocar em HTML */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function downloadText(name, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime || "text/plain" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Horários livres do tutor nos próximos dias */
function getSlots(tutor, lessons, ignoreId, maxDays) {
  maxDays = maxDays || 5;
  const av = tutor.availability || { days: [], start: "08:00", end: "18:00" };
  const startH = parseInt(av.start, 10), endH = parseInt(av.end, 10);
  const now = new Date(), out = [];
  for (let i = 0; i < 21 && out.length < maxDays; i++) {
    const d = addDays(now, i);
    if (av.days.indexOf(WEEKDAYS[d.getDay()]) < 0) continue;
    const iso = toISO(d);
    const taken = lessons.filter((l) => l.tutorId === tutor.id && l.status === "agendada" && l.date === iso && l.id !== ignoreId).map((l) => l.time);
    const times = [];
    for (let h = startH; h < endH; h++) {
      if (i === 0 && h <= now.getHours()) continue;
      const t = pad2(h) + ":00";
      if (taken.indexOf(t) < 0) times.push(t);
    }
    if (times.length) out.push({ date: iso, label: WEEKDAYS[d.getDay()].toUpperCase() + " " + d.getDate(), times: times });
  }
  return out;
}

/* ---------- Ícones e blocos de HTML ---------- */
const ICONS = {
  arrow: "M5 12h14m-6-6 6 6-6 6",
  book: "M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21V5.5Zm16 0A2.5 2.5 0 0 0 17.5 3H13v16h4.5A2.5 2.5 0 0 1 20 21V5.5Z",
  calendar: "M6 2v3m12-3v3M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z",
  chart: "M4 19V9m6 10V5m6 14v-7m5 7H2",
  check: "m5 12 4 4L19 6",
  chevron: "m9 18 6-6-6-6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-14v5l3 2",
  community: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87m-1-10a4 4 0 0 1 0 7.75",
  home: "m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z",
  message: "M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z",
  search: "m21 21-4.4-4.4M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-5",
  spark: "m12 2 1.6 5.4L19 9l-5.4 1.6L12 16l-1.6-5.4L5 9l5.4-1.6L12 2Zm7 13 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z",
  star: "m12 2 3.1 6.3L22 9.4l-5 4.9 1.2 6.9L12 18l-6.2 3.2L7 14.3l-5-4.9 6.9-1.1L12 2Z",
  user: "M20 21a8 8 0 0 0-16 0m8-11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  wallet: "M3 6h16v14H3V6Zm0 3h18v7h-5a3 3 0 0 1 0-6h5",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9",
  plus: "M12 5v14M5 12h14",
  trash: "M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
};
function icon(name, size) {
  return '<svg class="icon" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
}
function avatar(name, tone, size) {
  return '<div class="avatar ' + (size || "md") + " tone-" + (tone || "blue") + '">' + esc(initials(name)) + "</div>";
}
function badge(text, tone) { return '<span class="badge ' + (tone || "slate") + '">' + text + "</span>"; }
function logo(light) {
  return '<a href="#/" class="logo' + (light ? " light" : "") + '" aria-label="Aprender+ — página inicial"><span class="logo-mark">A<span>+</span></span><span class="logo-text">Aprender<span>+</span></span></a>';
}
function btn(label, opts) {
  opts = opts || {};
  const cls = "btn " + (opts.variant || "primary") + " " + (opts.cls || "");
  if (opts.to) return '<a href="#' + opts.to + '" class="' + cls + '">' + label + "</a>";
  const data = Object.keys(opts.data || {}).map((k) => " data-" + k + '="' + esc(opts.data[k]) + '"').join("");
  return '<button type="' + (opts.type || "button") + '" class="' + cls + '"' + (opts.action ? ' data-action="' + opts.action + '"' : "") + data + (opts.disabled ? " disabled" : "") + ">" + label + "</button>";
}
function barChart(values, labels, opts) {
  opts = opts || {};
  const max = Math.max.apply(null, [1].concat(values));
  return '<div class="bars ' + (opts.tall ? "tall" : "") + '">' + values.map((v) =>
    '<div class="bar-col">' + (opts.showValues ? '<span class="bar-val">' + Math.round(v) + "</span>" : "") +
    '<div class="bar" title="' + Math.round(v) + '" style="height:' + Math.max(3, (v / max) * 85) + '%"></div></div>').join("") +
    '</div><div class="bar-labels">' + labels.map((l) => "<span>" + esc(l) + "</span>").join("") + "</div>";
}
function tutorCard(t) {
  return '<article class="tcard"><div class="between">' + avatar(t.name, t.tone) +
    '<span class="rating">★ ' + (t.reviews ? Number(t.rating).toFixed(1) : "Novo") + "</span></div>" +
    "<h3>" + esc(t.name) + '</h3><p class="muted small tcard-head">' + esc(t.headline) + "</p>" +
    '<div class="chips">' + (t.subjects || []).map((s) => '<span class="chip-s">' + esc(s) + "</span>").join("") + "</div>" +
    '<div class="tfoot"><div><strong class="price">R$ ' + t.price + '</strong><span class="muted xs">/hora</span></div>' +
    '<a href="#/tutor/' + t.id + '" class="link">Ver perfil ' + icon("arrow", 16) + "</a></div></article>";
}
function sectionTitle(eyebrow, title, text, action) {
  return '<div class="section-title"><div>' + (eyebrow ? '<p class="eyebrow">' + eyebrow + "</p>" : "") + "<h2>" + title + "</h2>" + (text ? '<p class="muted lead">' + text + "</p>" : "") + "</div>" + (action || "") + "</div>";
}
