// Збирає PDF бізнес-плану Lev Plus у фірмовому стилі з копії документа.
//
//   node build.cjs --version 1 --date 2026-12-15
//
// Джерело тексту — copy/business-plan.md (копія документа з Claude Docs).
// Графіки — charts.cjs. Картинки — img/. Друк — Microsoft Edge без вікна.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { FIGURES } = require('./charts.cjs');

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(a => {
  const [k, ...v] = a.trim().split(/\s+/);
  return [k, v.join(' ')];
}));
const HERE = __dirname;
const SRC = path.resolve(HERE, args.src || '../../copy/business-plan.md');
const VERSION = args.version || '1';
const DATE = args.date || new Date().toISOString().slice(0, 10);
const [yy, mm, dd] = DATE.split('-');
const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const DATE_LONG = `${Number(dd)} ${MONTHS[Number(mm) - 1]} ${yy}`;
const DATE_SHORT = `${dd}.${mm}.${yy}`;
const OUT_HTML = path.join(HERE, 'out', 'business-plan.html');
const OUT_PDF = path.resolve(HERE, args.out || `../Lev Plus — бізнес-план v${VERSION} — ${DATE_SHORT}.pdf`);

// ---------- розбір копії документа ----------
const md = fs.readFileSync(SRC, 'utf8').replace(/\r/g, '');
const lines = md.split('\n');
const missionLine = lines.find(l => l.startsWith('> **Наша місія.**'));
const MISSION = missionLine ? missionLine.replace(/^> \*\*Наша місія\.\*\*\s*/, '') : '';

const sections = [];
let cur = null;
for (const l of lines) {
  const m = l.match(/^## (.+)$/);
  if (m) { cur = { title: m[1].trim(), lines: [] }; sections.push(cur); continue; }
  if (cur) cur.lines.push(l);
}

function toBlocks(ls) {
  const out = [];
  let i = 0;
  const isList = s => /^\s*- /.test(s), isOl = s => /^\d+\. /.test(s), isTable = s => s.startsWith('|');
  while (i < ls.length) {
    const l = ls[i];
    if (!l.trim()) { i++; continue; }
    if (isTable(l)) { const t = []; while (i < ls.length && isTable(ls[i])) t.push(ls[i++]); out.push({ type: 'table', rows: t }); continue; }
    if (isList(l)) { const t = []; while (i < ls.length && isList(ls[i])) t.push(ls[i++]); out.push({ type: 'ul', items: t }); continue; }
    if (isOl(l)) { const t = []; while (i < ls.length && isOl(ls[i])) t.push(ls[i++]); out.push({ type: 'ol', items: t }); continue; }
    if (/^\*(Chart|Diagram):/.test(l)) { out.push({ type: 'figure', text: l }); i++; continue; }
    const t = [];
    while (i < ls.length && ls[i].trim() && !isTable(ls[i]) && !isList(ls[i]) && !isOl(ls[i])) t.push(ls[i++]);
    out.push({ type: 'p', text: t.join(' ') });
  }
  return out;
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inline(s) {
  s = esc(s.replace(/\\~/g, '~').replace(/\\([*_\[\]()#|])/g, '$1'));
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/(\d) (тис|млн|грн|сотки|соток|ночей|місяц|м²|га|км|м\b|%)/g, '$1&nbsp;$2');
  s = s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1&nbsp;'); // «5 500» не розриваємо
  s = s.replace(/(\d)–(?=\d)/g, '$1&#8288;–&#8288;'); // «65–105» не розриваємо
  s = s.replace(/ — /g, '&nbsp;— ');
  return s;
}
const isHeadingP = t => /^\*\*[^*]+\*\*[:.]?$/.test(t.trim());
const headingText = t => t.trim().replace(/^\*\*|\*\*[:.]?$/g, '').replace(/[:.]$/, '');

function cells(row) { return row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); }
const numeric = c => /^(\*\*)?[~≈$\d\\–−-]/.test(c) && c.length < 28;

function tableHtml(rows) {
  const head = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  if (head[0] === 'Головне в цифрах') {
    return '<div class="stats">' + body.map((r, i) => `<div class="stat${i === 0 ? ' stat-main' : ''}${i === body.length - 1 && body.length % 2 ? ' stat-wide' : ''}"><div class="stat-label">${inline(r[0])}</div><div class="stat-value">${inline(r[1])}</div></div>`).join('') + '</div>';
  }
  const cols = head.length;
  const cls = cols >= 5 ? ' t-dense' : '';
  let h = `<table class="t${cls}"><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`;
  for (const r of body) {
    const empty = !r[0];
    h += `<tr${empty ? ' class="cont"' : ''}>` + r.map((c, j) => `<td${j > 0 && numeric(c) ? ' class="num"' : ''}>${inline(c)}</td>`).join('') + '</tr>';
  }
  return h + '</tbody></table>';
}

function listHtml(items, ordered) {
  if (ordered) return '<ol>' + items.map(l => `<li>${inline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('') + '</ol>';
  let h = '<ul>', open = false;
  items.forEach((l, i) => {
    const sub = /^\s{2,}- /.test(l), text = inline(l.replace(/^\s*-\s+/, ''));
    if (sub) { if (!open) { h = h.replace(/<\/li>$/, ''); h += '<ul class="sub">'; open = true; } h += `<li>${text}</li>`; }
    else { if (open) { h += '</ul></li>'; open = false; } h += `<li>${text}</li>`; }
  });
  if (open) h += '</ul></li>';
  return h + '</ul>';
}

function teamHtml(items) {
  return '<div class="team">' + items.map(l => {
    const m = l.replace(/^\s*-\s+/, '').match(/^\*\*(.+?)\*\*\s*—\s*(.+)$/);
    if (!m) return '';
    const [, name, rest] = m, open = /шукаємо|людина з бізнесу/.test(rest) && /Третій/.test(name);
    const [role, ...more] = rest.split(':');
    return `<div class="member${open ? ' member-open' : ''}"><div class="m-name">${inline(name)}</div><div class="m-role">${inline(role)}</div>${more.length ? `<div class="m-more">${inline(more.join(':').trim())}</div>` : ''}${open ? '<div class="m-badge">шукаємо</div>' : ''}</div>`;
  }).join('') + '</div>';
}

function figureHtml(text) {
  const m = text.match(/^\*(?:Chart|Diagram):\s*(.+?)\s*\((.+)\)\*$/);
  const title = m ? m[1] : text, source = m ? m[2] : '';
  const f = FIGURES.find(f => f.match.test(title));
  if (!f) return `<p class="missing">[${esc(title)}]</p>`;
  return `<figure><div class="fig-title">${inline(title)}</div><div class="fig-sub">${f.sub}</div>${f.svg()}<figcaption>Джерело: ${inline(source)}</figcaption></figure>`;
}

const PICS = {
  plan: `<figure class="pic"><img src="../img/town-plan.svg" alt="Типовий план містечка"><figcaption>Типовий план містечка на 1 га, варіант 2 (чорновик, 15.12.2026). Ділянка умовна; на реальній землі план зміниться. Склад будиночків — лише приклад.</figcaption></figure>`,
  houses: `<div class="pics2"><figure class="pic"><img src="../img/adam-eve.jpg" alt="Comfort «Адам і Єва»"><figcaption>Comfort «Адам і Єва» — еталон подачі серії. Візуалізація.</figcaption></figure><figure class="pic"><img src="../img/romeo-juliet.jpg" alt="Comfort «Ромео і Джульєтта»"><figcaption>Comfort «Ромео і Джульєтта»: вигляд від входу на терасу з чаном. Візуалізація.</figcaption></figure></div>`,
};

// ---------- частини документа ----------
const PARTS = [
  { n: 'I', title: 'Задум', line: 'Що ми робимо і чому це потрібно людям', count: 4 },
  { n: 'II', title: 'Гроші', line: 'Скільки коштує будиночок, звідки земля, скільки заробляє власник і скільки — ми', count: 6 },
  { n: 'III', title: 'Ріст', line: 'Як з одного містечка виростає мережа', count: 5 },
  { n: 'IV', title: 'Чесно про головне', line: 'Ризики, команда й те, що ми ще вирішуємо', count: 99 },
];
let k = 0;
PARTS.forEach(p => { p.sections = sections.slice(k, k + p.count); k += p.sections.length; });
let num = 0;
PARTS.forEach(p => p.sections.forEach(s => { s.num = String(++num).padStart(2, '0'); s.part = p; }));

function sectionHtml(s) {
  const blocks = toBlocks(s.lines);
  const tight = /^(Дохід власника|Шлях грошей)/.test(s.title) ? ' tight' : ''; // щоб не лишалося хвостів на новій сторінці
  let h = `<section class="chapter${tight}"><div class="kicker"><span class="k-num">${s.num}</span><span class="k-part">${s.part.n} · ${esc(s.part.title)}</span></div><h2>${inline(s.title)}</h2>`;
  let leadDone = false, ulSeen = false, tableSeen = false;
  for (const b of blocks) {
    if (b.type === 'p') {
      if (isHeadingP(b.text)) { h += `<h3>${inline(headingText(b.text))}</h3>`; continue; }
      if (!leadDone) { h += `<p class="lead">${inline(b.text)}</p>`; leadDone = true; continue; }
      h += `<p>${inline(b.text)}</p>`;
    } else if (b.type === 'ul' && s.title === 'Команда') {
      h += teamHtml(b.items);
    } else if (b.type === 'ul') {
      h += listHtml(b.items, false);
      if (/^Продукт/.test(s.title) && !ulSeen) h += PICS.plan;
      ulSeen = true;
    } else if (b.type === 'ol') h += listHtml(b.items, true);
    else if (b.type === 'table') {
      h += tableHtml(b.rows);
      if (/^Продукт/.test(s.title) && !tableSeen) h += PICS.houses;
      tableSeen = true;
    } else if (b.type === 'figure') h += figureHtml(b.text);
    leadDone = true;
  }
  return h + '</section>';
}

const WHO = [
  ['01', 'Lev Plus — господарі відпочинку.', 'Наша справа — гості: бронювання, сервіс, атмосфера й бренд містечок, куди хочеться повертатися.'],
  ['02', 'Ми не будівельники й не продавці нерухомості.', 'Земля, проєкт, будівництво й продаж будинків — це лише спосіб, яким з’являються нові містечка під нашим брендом.'],
  ['03', 'Наш бізнес — вести містечка довго.', 'Головний і постійний дохід дає управління та обслуговування.'],
  ['04', 'Усе працює як одне ціле.', 'Задоволений гість може стати власником, власник приводить знайомих, на гроші інвесторів з’являються нові містечка, туди приїжджають нові гості.'],
];

const css = fs.readFileSync(path.join(HERE, 'style.css'), 'utf8').replace('__FOOTER__', `LEV.plus  ·  Бізнес-план  ·  версія ${VERSION}  ·  ${DATE_SHORT}`);

const html = `<!doctype html>
<html lang="uk"><head><meta charset="utf-8">
<title>Lev Plus — бізнес-план, версія ${VERSION}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geologica:wght@200;300;400;500;600;700&family=Golos+Text:wght@400;500;600;700&display=block&subset=cyrillic,cyrillic-ext,latin" rel="stylesheet">
<style>${css}</style></head><body>

<section class="cover">
  <div class="cover-img"></div><div class="cover-shade"></div>
  <img class="cover-logo" src="../img/lev-plus-primary-light.png" alt="LEV.plus">
  <div class="cover-tag">Господарі відпочинку</div>
  <div class="cover-body">
    <div class="cover-kicker">Версія ${VERSION} · ${DATE_LONG}</div>
    <h1>Бізнес-план</h1>
    <div class="cover-sub">Перше містечко Lev Plus біля Львова</div>
    <div class="cover-rule"></div>
    <p class="cover-thesis">Замість квартири під здачу — будиночок, у&nbsp;якому можна ще й відпочити</p>
    <div class="cover-meta"><span>10 будиночків · ~1 га · до 50 км від Львова</span><span>lev.plus</span></div>
  </div>
</section>

<section class="manifesto">
  <div class="lion lion-m"></div>
  <img class="m-logo" src="../img/lev-plus-primary.png" alt="LEV.plus">
  <div class="label">Наша місія</div>
  <p class="mission">${inline(MISSION)}</p>
  <div class="gold-rule"></div>
  <div class="label">Хто ми</div>
  <div class="who">${WHO.map(([n, a, b]) => `<div class="who-item"><div class="who-num">${n}</div><div><strong>${a}</strong> ${b}</div></div>`).join('')}</div>
  <div class="eco"><div class="eco-label">Наша різниця</div><div class="eco-text">Екотуризм: природа разом із сучасним комфортом. Гість на природі, але без незручностей.</div></div>
  <div class="m-src">З Конституції Lev Plus, розділ 1 «Хто ми»</div>
</section>

<section class="toc">
  <div class="kicker"><span class="k-part">Зміст</span></div>
  <h2>Що всередині</h2>
  <div class="toc-grid">${PARTS.map(p => `<div class="toc-part"><div class="toc-n">${p.n}</div><div class="toc-title">${esc(p.title)}</div><div class="toc-line">${esc(p.line)}</div><ol class="toc-list">${p.sections.map(s => `<li><span>${s.num}</span>${inline(s.title)}</li>`).join('')}</ol></div>`).join('')}</div>
  <div class="note">Усі цифри — прогноз, а не обіцянка. Наші припущення позначено окремо; звідки кожна цифра — у розділі «Джерела й додатки». Курс у розрахунках — 45,25 грн за долар.</div>
</section>

${PARTS.map(p => `
<section class="divider">
  <div class="lion lion-d"></div>
  <div class="d-n">${p.n}</div>
  <div class="d-label">Частина ${p.n}</div>
  <div class="d-title">${esc(p.title)}</div>
  <div class="d-line">${esc(p.line)}</div>
  <ol class="d-list">${p.sections.map(s => `<li><span>${s.num}</span>${inline(s.title)}</li>`).join('')}</ol>
</section>
${p.sections.map(sectionHtml).join('\n')}`).join('\n')}

<section class="back">
  <div class="lion lion-b"></div>
  <img class="b-logo" src="../img/lev-plus-primary-light.png" alt="LEV.plus">
  <div class="b-tag">Господарі відпочинку</div>
  <p class="b-mission">${inline(MISSION)}</p>
  <div class="b-meta">Бізнес-план · версія ${VERSION} · ${DATE_LONG}<br>Документ для розмови з партнерами й інвесторами</div>
  <div class="b-small">Усі цифри — прогноз, а не обіцянка. Зображення будиночків — візуалізації; на обкладинці — тераса Comfort «Чорне і біле». lev.plus</div>
</section>
</body></html>`;

fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
fs.writeFileSync(OUT_HTML, html);
console.log('sections:', sections.length, PARTS.map(p => p.sections.length).join('/'));

if (!args['html-only']) {
  const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
  const tmp = path.join(HERE, 'out', 'business-plan.pdf');
  fs.rmSync(tmp, { force: true }); // інакше можна скопіювати PDF із попередньої збірки
  try {
    execFileSync(edge, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
      '--virtual-time-budget=30000', `--print-to-pdf=${tmp}`, 'file:///' + OUT_HTML.replace(/\\/g, '/')], { stdio: 'pipe' });
  } catch (e) { console.error(String(e.message).split('\n')[0]); }
  // Edge інколи завершується раніше, ніж допише файл: чекаємо, поки розмір перестане змінюватися
  const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const size = () => (fs.existsSync(tmp) ? fs.statSync(tmp).size : 0);
  let last = -1, same = 0;
  for (let i = 0; i < 120 && same < 4; i++) { sleep(500); const s = size(); same = s && s === last ? same + 1 : 0; last = s; }
  if (same < 4) throw new Error('PDF не з’явився: ' + tmp);
  fs.copyFileSync(tmp, OUT_PDF);
  console.log('pdf:', OUT_PDF, Math.round(fs.statSync(OUT_PDF).size / 1024) + ' KB');
}
