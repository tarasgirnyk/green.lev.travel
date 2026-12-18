// Статичні графіки й схеми для PDF бізнес-плану Lev Plus.
// Дані — ті самі, що в графіках документа в Claude Docs (19.12.2026).
// Якщо цифри в документі змінилися — онови дані тут.

const C = {
  forest: '#1F3A2B', deep: '#162B1F', green: '#2D7A4A', series2: '#B07D2E',
  ochre: '#C8A25A', ochreInk: '#7A5C24', red: '#A4442F',
  ink: '#1C1E1B', muted: '#5C6158', line: '#D8CFBE', grid: '#E9E2D4', linen: '#F2EDE3', paper: '#FBF8F2',
};
const fmt = v => String(v).replace('.', ',');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''} font-size="${o.size || 13}"${o.weight ? ` font-weight="${o.weight}"` : ''} fill="${o.fill || C.ink}">${esc(s)}</text>`;

// 1. Власник Comfort проти квартири, тис. грн на місяць
function ownerVsFlat() {
  const rows = [
    { v: 'Нижній', w: 2.5, s: 36, m: 14.0 },
    { v: 'Середній', w: 3.2, s: 45, m: 20.5 },
    { v: 'Добрий', w: 4.2, s: 60, m: 32.2 },
  ];
  const flat = { lo: 17.3, hi: 22.0 }; // квартира з ремонтом, ЛУН 18.12.2026
  const x0 = 200, w = 470, max = 35, X = v => x0 + (v / max) * w, y0 = 16, rh = 58, Y = i => y0 + 30 + i * rh;
  const yb = y0 + rows.length * rh + 8, ops = [0.45, 0.7, 1];
  let s = `<svg viewBox="0 0 760 ${yb + 58}" role="img" aria-label="Власник Comfort проти квартири">`;
  [0, 10, 20, 30].forEach(t => {
    s += `<line x1="${X(t)}" x2="${X(t)}" y1="${y0}" y2="${yb}" stroke="${C.grid}"/>`;
    s += T(X(t), yb + 18, t === 30 ? '30 тис. грн' : t, { anchor: 'middle', size: 11.5, fill: C.muted });
  });
  s += `<rect x="${X(flat.lo)}" y="${y0}" width="${X(flat.hi) - X(flat.lo)}" height="${yb - y0}" fill="${C.ochre}" fill-opacity="0.22"/>`;
  s += `<line x1="${X(flat.lo)}" x2="${X(flat.lo)}" y1="${y0}" y2="${yb}" stroke="${C.ochreInk}" stroke-dasharray="3 3"/>`;
  s += `<line x1="${X(flat.hi)}" x2="${X(flat.hi)}" y1="${y0}" y2="${yb}" stroke="${C.ochreInk}" stroke-dasharray="3 3"/>`;
  s += T((X(flat.lo) + X(flat.hi)) / 2, yb + 42, `квартира з ремонтом за ті самі гроші: ${flat.lo.toFixed(1).replace('.', ',')}–${flat.hi.toFixed(1).replace('.', ',')} тис. на місяць`, { anchor: 'middle', size: 11.5, fill: C.ochreInk, weight: 600 });
  rows.forEach((r, i) => {
    s += T(0, Y(i) - 2, r.v, { weight: 600, size: 14 });
    s += T(0, Y(i) + 15, `~${fmt(r.w)} ночі на тиждень (${r.s}%)`, { size: 11.5, fill: C.muted });
    s += `<rect x="${x0}" y="${Y(i) - 15}" width="${X(r.m) - x0}" height="30" rx="4" fill="${C.green}" fill-opacity="${ops[i]}"/>`;
    s += T(Math.max(X(r.m), X(flat.hi)) + 10, Y(i) + 5, `~${fmt(r.m)} тис.`, { weight: 700, size: 14 });
  });
  s += `<line x1="${x0}" x2="${x0}" y1="${y0}" y2="${yb}" stroke="${C.muted}"/>`;
  return s + '</svg>';
}

// 2. Куди йдуть гроші будиночка, тис. грн на рік
function waterfall() {
  const rows = [
    ['Виручка: ночі й чан', 'start', 836], ['Спільне: персонал, утримання', 'step', -158], ['За продаж, 15%', 'step', -125],
    ['Світло й опалення будиночка', 'step', -70], ['Прання й засоби', 'step', -58], ['Податок власника, 6%', 'step', -50],
    ['Дрібні ремонти, 3%', 'step', -25], ['Чан і страхування', 'step', -22], ['Лишається', 'sub', null],
    ['Плата за управління, 25%', 'step', -82], ['Власнику', 'end', null],
  ];
  const x0 = 250, w = 420, X = v => x0 + (v / 836) * w, y0 = 8, rh = 31, Y = i => y0 + i * rh;
  const yb = y0 + rows.length * rh;
  let s = `<svg viewBox="0 0 760 ${yb + 10}" role="img" aria-label="Куди йдуть гроші будиночка">`;
  s += `<line x1="${x0}" x2="${x0}" y1="${y0}" y2="${yb}" stroke="${C.muted}"/>`;
  let run = 0;
  rows.forEach(([label, kind, v], i) => {
    const from = run;
    if (kind === 'start') run = v;
    if (kind === 'step') run += v;
    const total = kind !== 'step', lo = total ? 0 : run, hi = total ? run : from, y = Y(i);
    const strong = kind === 'end' || kind === 'start';
    s += T(0, y + 20, label, { weight: total ? 600 : 400, size: 13 });
    s += `<rect x="${X(lo)}" y="${y + 6}" width="${Math.max(X(hi) - X(lo), 1)}" height="19" rx="3" fill="${total ? (kind === 'end' ? C.green : C.forest) : C.red}" fill-opacity="${total ? (kind === 'sub' ? 0.55 : 1) : 0.6}"/>`;
    s += T(X(hi) + 9, y + 20, total ? `${run}` : `−${Math.abs(v)}`, { weight: total ? 700 : 400, size: 13, fill: total ? C.ink : C.muted });
    if (i < rows.length - 1) s += `<line x1="${X(run)}" x2="${X(run)}" y1="${y + 25}" y2="${y + rh + 6}" stroke="${C.muted}" stroke-dasharray="2 2"/>`;
    if (strong && kind === 'end') s += '';
  });
  return s + '</svg>';
}

// 3. Щорічний дохід із ростом мережі, тис. $
function growth() {
  const d = [
    [1, 'system', 26, 35, 53], [1, 'ours', 26, 35, 53], [3, 'system', 78, 106, 159], [3, 'ours', 63, 84, 124],
    [5, 'system', 129, 177, 265], [5, 'ours', 99, 133, 196], [10, 'system', 259, 354, 529], [10, 'ours', 191, 256, 374],
  ];
  const places = { 1: '1 містечко', 3: '3 містечка', 5: '5 містечок', 10: '10 містечок' };
  const X = n => 110 + (n / 10) * 560, Y = v => 330 - (v / 550) * 280, col = k => (k === 'system' ? C.green : C.series2), dx = k => (k === 'system' ? -8 : 8);
  let s = `<svg viewBox="0 0 760 370" role="img" aria-label="Щорічний дохід росте разом із кількістю містечок">`;
  s += `<circle cx="116" cy="16" r="6" fill="${C.green}"/>` + T(130, 21, 'Уся система Lev Plus', { size: 12.5 });
  s += `<rect x="360" y="10" width="12" height="12" fill="${C.series2}"/>` + T(380, 21, 'Нам, якщо партнери беруть половину', { size: 12.5 });
  [0, 100, 200, 300, 400, 500].forEach(t => {
    s += `<line x1="110" x2="690" y1="${Y(t)}" y2="${Y(t)}" stroke="${t ? C.grid : C.muted}"/>`;
    s += T(98, Y(t) + 4, t, { anchor: 'end', size: 11.5, fill: C.muted });
  });
  s += T(98, 40, 'тис. $', { anchor: 'end', size: 11.5, fill: C.muted });
  [1, 3, 5, 10].forEach(n => (s += T(X(n), 356, places[n], { anchor: 'middle', size: 12, fill: C.muted })));
  ['system', 'ours'].forEach(k => {
    const pts = d.filter(r => r[1] === k).map(r => `${X(r[0]) + dx(k)},${Y(r[3])}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${col(k)}" stroke-width="2" stroke-opacity="0.55"/>`;
  });
  d.forEach(([n, k, lo, mid, hi]) => {
    const x = X(n) + dx(k), c = col(k);
    s += `<line x1="${x}" x2="${x}" y1="${Y(lo)}" y2="${Y(hi)}" stroke="${c}" stroke-width="2"/>`;
    s += `<line x1="${x - 5}" x2="${x + 5}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="${c}" stroke-width="2"/><line x1="${x - 5}" x2="${x + 5}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="${c}" stroke-width="2"/>`;
    s += k === 'system'
      ? `<circle cx="${x}" cy="${Y(mid)}" r="6" fill="${c}" stroke="${C.paper}" stroke-width="2"/>`
      : `<rect x="${x - 6}" y="${Y(mid) - 6}" width="12" height="12" fill="${c}" stroke="${C.paper}" stroke-width="2"/>`;
    if (n !== 1 || k === 'system')
      s += T(k === 'system' ? x - 14 : x + 14, k === 'system' ? Y(mid) - 6 : Y(mid) + 16, mid, { anchor: k === 'system' ? 'end' : 'start', weight: 700, size: 13 });
  });
  return s + '</svg>';
}

// 4. Графік першого містечка, місяці
function timeline() {
  const rows = [
    ['Обираємо ділянку', 0, 2], ['Закріплюємо землю за нами', 1, 3], ['Ділимо, проєкт, дозволи', 2, 5], ['Продаємо ділянки', 3, 6],
    ['Договори на модулі й роботи', 4, 6], ['Старт будівництва', 5, 5, 'gate'], ['Будуємо містечко', 5, 11],
    ['Здаємо в експлуатацію', 10, 12], ['Перші гості', 12, 12, 'goal'],
  ];
  const X = m => 250 + (m / 12) * 400, Y = i => 46 + 31 * i, H = Y(rows.length - 1) + 30;
  let s = `<svg viewBox="0 0 760 ${H}" role="img" aria-label="Графік першого містечка">`;
  s += T(0, 20, 'Місяць від старту', { size: 11.5, fill: C.muted });
  for (let m = 0; m <= 12; m++) {
    s += `<line x1="${X(m)}" x2="${X(m)}" y1="28" y2="${H - 8}" stroke="${C.grid}"/>`;
    if (m < 12) s += T(X(m + 0.5), 20, m + 1, { anchor: 'middle', size: 11.5, fill: C.muted });
  }
  s += `<line x1="${X(0)}" x2="${X(12)}" y1="28" y2="28" stroke="${C.muted}"/>`;
  s += `<line x1="${X(5)}" x2="${X(5)}" y1="${Y(5) - 12}" y2="${H - 8}" stroke="${C.ochreInk}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  rows.forEach(([label, a, b, kind], i) => {
    const y = Y(i), one = a === b;
    s += T(0, y + 4, label, { weight: one ? 700 : 400, size: 13 });
    if (one) {
      const c = kind === 'gate' ? C.ochreInk : C.green;
      s += `<path d="M${X(a)} ${y - 9}l9 9l-9 9l-9 -9z" fill="${c}"/>`;
      s += T(X(a) + 16, y + 5, `~${a} міс.`, { weight: 700, size: 12.5 });
    } else {
      s += `<rect x="${X(a)}" y="${y - 8}" width="${X(b) - X(a)}" height="16" rx="8" fill="${C.green}" fill-opacity="0.2" stroke="${C.green}" stroke-width="1.5"/>`;
      s += T(X(b) + 12, y + 4, `міс. ${a + 1}–${b}`, { size: 11.5, fill: C.muted });
    }
  });
  return s + '</svg>';
}

// 5. Кола: від нас двох до мережі
function circles() {
  const cx = 380, y0 = 6, bh = 72, step = 80, ws = [240, 340, 440, 540, 640, 720];
  const data = [
    ['Коло 0 — зараз', ['нас двоє: туризм, земля й документи']],
    ['Коло 1 — ядро', ['третій партнер, юрист, фінансист']],
    ['Коло 2 — пілот: перше містечко біля Львова', ['землевпорядник, архітектор, будівельник,', 'перші 5–7 покупців, інвестор, персонал']],
    ['Коло 3 — ринок: публічний старт', ['обличчя бренду, агенти, людина на продаж ночей,', 'компанії, клуб власників']],
    ['Коло 4 — мережа: 3, 5, потім 10 містечок', ['партнери в регіонах, команда продажу й контролю,', 'інвестори нових містечок']],
  ];
  const yt = i => y0 + i * step;
  let s = `<svg viewBox="0 0 760 ${yt(5) + 4}" role="img" aria-label="Ростемо колами">`;
  data.forEach(([name, who], i) => {
    const main = i === 0, a = ws[i] / 2, b = ws[i + 1] / 2, y = yt(i);
    s += `<polygon points="${cx - a},${y} ${cx + a},${y} ${cx + b},${y + bh} ${cx - b},${y + bh}" fill="${main ? C.ochre : C.green}" fill-opacity="${main ? 0.3 : 0.06 + i * 0.035}" stroke="${main ? C.ochreInk : C.green}" stroke-width="${main ? 2 : 1.25}" stroke-linejoin="round"/>`;
    const ty = who.length === 1 ? y + 31 : y + 23;
    s += T(cx, ty, name, { anchor: 'middle', weight: 700, size: 14, fill: C.forest });
    who.forEach((l, j) => (s += T(cx, ty + 19 + j * 16, l, { anchor: 'middle', size: 12, fill: C.muted })));
  });
  return s + '</svg>';
}

// 6. Партнерська програма: коло з п'яти кроків
function flywheel() {
  const W = 206, H = 58;
  const box = (x, y, t, l, main) =>
    `<rect x="${x - W / 2}" y="${y - H / 2}" width="${W}" height="${H}" rx="10" fill="${main ? C.ochre : C.paper}" fill-opacity="${main ? 0.3 : 1}" stroke="${main ? C.ochreInk : C.green}" stroke-width="${main ? 2 : 1.25}"/>` +
    T(x, y - 4, t, { anchor: 'middle', weight: 700, size: 14, fill: C.forest }) + T(x, y + 15, l, { anchor: 'middle', size: 11.5, fill: C.muted });
  let s = `<svg viewBox="0 0 760 360" role="img" aria-label="Кожен на своєму щаблі зацікавлений, щоб система росла">`;
  s += `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.green}"/></marker></defs>`;
  s += `<g fill="none" stroke="${C.green}" stroke-width="1.5">` +
    ['M486 46L566 116', 'M606 174L566 283', 'M427 313H335', 'M200 285L160 176', 'M200 118L276 54'].map(d => `<path d="${d}" marker-end="url(#arr)"/>`).join('') + '</g>';
  s += box(380, 42, 'Гість', 'відпочиває й повертається', true);
  s += box(618, 146, 'Власник', 'дохід, рекомендує знайомих');
  s += box(527, 313, 'Нові покупці', 'від власників і агентів');
  s += box(233, 313, 'Партнери й інвестори', 'відкривають нові містечка');
  s += box(142, 146, 'Нові містечка', 'більше ночей і нових гостей');
  s += T(380, 168, 'Винагорода — один рівень,', { anchor: 'middle', size: 12.5, fill: C.ochreInk, weight: 600 });
  s += T(380, 186, 'тільки за реальну угоду,', { anchor: 'middle', size: 12.5, fill: C.ochreInk, weight: 600 });
  s += T(380, 204, 'з наших 10% і нашої плати', { anchor: 'middle', size: 12.5, fill: C.ochreInk, weight: 600 });
  return s + '</svg>';
}

// Яку схему ставити замість якого підпису в копії документа
const FIGURES = [
  { match: /Comfort: у середній рік/, svg: ownerVsFlat, sub: 'Тис. грн на місяць, очікуємо; квартира з ремонтом — за даними ЛУН на 18.12.2026. Ціни за ніч однакові в усіх варіантах; різниться лише кількість зайнятих ночей.' },
  { match: /З 836 тис/, svg: waterfall, sub: 'Comfort, середній рік, тис. грн. Червоне — витрати, зелене — підсумки.' },
  { match: /10 містечок дають/, svg: growth, sub: 'Тис. $ на рік. Позначка — середній варіант, риска — від нижнього до доброго.' },
  { match: /Перші гості/, svg: timeline, sub: 'Будувати починаємо, коли продано 5–7 ділянок.' },
  { match: /Ростемо колами/, svg: circles, sub: 'Нове коло відкриваємо, коли попереднє зробило свою справу.' },
  { match: /Кожен на своєму щаблі/, svg: flywheel, sub: 'Кожен приводить наступного, і система росте сама.' },
];

module.exports = { FIGURES, C };
