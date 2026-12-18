// Текстова версія бізнес-плану Lev Plus для друку на принтері:
// білий папір, чорний текст, без обкладинки, фото й графіків.
//
//   node print.cjs --version 3 --date 2026-12-19
//
// Джерело тексту — copy/business-plan.md (копія документа з Claude Docs).
// Графіки й схеми замінено одним рядком із їхньою назвою.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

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
const OUT_HTML = path.join(HERE, 'out', 'business-plan-print.html');
const OUT_PDF = path.resolve(HERE, args.out || `../Lev Plus — бізнес-план v${VERSION} — ${DATE_SHORT} — для друку.pdf`);

// ---------- розбір копії документа ----------
const lines = fs.readFileSync(SRC, 'utf8').replace(/\r/g, '').split('\n');
const missionLine = lines.find(l => l.startsWith('> **Наша місія.**'));
const MISSION = missionLine ? missionLine.replace(/^>\s*/, '') : '';

const sections = [];
let cur = null;
for (const l of lines) {
  const m = l.match(/^## (.+)$/);
  if (m) { cur = { title: m[1].trim(), lines: [] }; sections.push(cur); continue; }
  if (cur) cur.lines.push(l);
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inline(s) {
  s = esc(s.replace(/\\([~*_\[\]()#|.!+-])/g, '$1'));
  s = s.replace(/&lt;br&gt;/g, '<br>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1'); // на папері посилання — просто текст
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/(\d) (тис|млн|грн|сотки|соток|ночей|ночі|місяц|м²|га|км|м\b|%)/g, '$1&nbsp;$2');
  s = s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1&nbsp;');
  s = s.replace(/ — /g, '&nbsp;— ');
  return s;
}

const isTable = s => s.startsWith('|');
const listRe = /^(\s*)(-|\d+\.)\s+(.*)$/;
const isList = s => listRe.test(s);

function listHtml(items) {
  // items: [{indent, ordered, text}] → вкладені списки за відступом
  let h = '', stack = [];
  for (const it of items) {
    while (stack.length && it.indent < stack.at(-1).indent) { h += `</li></${stack.pop().tag}>`; }
    if (!stack.length || it.indent > stack.at(-1).indent) {
      const tag = it.ordered ? 'ol' : 'ul';
      stack.push({ indent: it.indent, tag });
      h += `<${tag}>`;
    } else h += '</li>';
    h += `<li>${inline(it.text)}`;
  }
  while (stack.length) h += `</li></${stack.pop().tag}>`;
  return h;
}

function cells(row) { return row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); }
function tableHtml(rows) {
  const head = cells(rows[0]), body = rows.slice(2).map(cells);
  return `<table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>` +
    body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
}

function sectionHtml(s, i) {
  let h = `<section><h2><span class="n">${i + 1}.</span> ${inline(s.title)}</h2>`;
  const ls = s.lines;
  let k = 0;
  while (k < ls.length) {
    const l = ls[k];
    if (!l.trim()) { k++; continue; }
    if (isTable(l)) { const t = []; while (k < ls.length && isTable(ls[k])) t.push(ls[k++]); h += tableHtml(t); continue; }
    if (isList(l)) {
      const t = [];
      while (k < ls.length && isList(ls[k])) {
        const [, ind, mark, text] = ls[k++].match(listRe);
        t.push({ indent: ind.length, ordered: mark !== '-', text });
      }
      h += listHtml(t); continue;
    }
    const fig = l.match(/^\*(Chart|Diagram):\s*(.+?)\s*\((.+)\)\*$/);
    if (fig) { h += `<p class="fig">${fig[1] === 'Chart' ? 'Графік' : 'Схема'} у повній версії: ${inline(fig[2])}</p>`; k++; continue; }
    const t = [];
    while (k < ls.length && ls[k].trim() && !isTable(ls[k]) && !isList(ls[k])) t.push(ls[k++]);
    const text = t.join(' ');
    if (/^\*\*[^*]+\*\*[:.]?$/.test(text.trim())) h += `<h3>${inline(text.trim().replace(/^\*\*|\*\*[:.]?$/g, '').replace(/[:.]$/, ''))}</h3>`;
    else h += `<p>${inline(text)}</p>`;
  }
  return h + '</section>';
}

const css = `
@page { size: A4; margin: 16mm 17mm 18mm;
  @bottom-left { content: "Lev Plus · Бізнес-план · версія ${VERSION} · ${DATE_SHORT}"; font: 7.5pt 'Golos Text', 'Segoe UI', sans-serif; color: #666; }
  @bottom-right { content: counter(page) " / " counter(pages); font: 7.5pt 'Golos Text', 'Segoe UI', sans-serif; color: #666; } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: economy; }
body { margin: 0; font-family: 'Golos Text', 'Segoe UI', sans-serif; font-size: 10pt; line-height: 1.45; color: #000; background: #fff; }
h1 { font-size: 20pt; margin: 0 0 2mm; font-weight: 700; }
.meta { font-size: 10pt; color: #444; margin-bottom: 5mm; }
.mission { border-left: 1.5pt solid #000; padding: 1mm 0 1mm 4mm; margin: 0 0 6mm; }
.toc { columns: 2; column-gap: 8mm; font-size: 9.5pt; margin: 0 0 4mm; padding-left: 5mm; }
.toc li { break-inside: avoid; }
.note { font-size: 8.5pt; color: #444; margin-bottom: 2mm; }
section { margin-top: 7mm; }
h2 { font-size: 14pt; font-weight: 700; margin: 0 0 2.5mm; padding-top: 2mm; border-top: 0.75pt solid #000; break-after: avoid; }
h2 .n { color: #555; }
h3 { font-size: 10.5pt; font-weight: 700; margin: 4mm 0 1.5mm; break-after: avoid; }
p { margin: 0 0 2.2mm; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 2.5mm; padding-left: 5.5mm; }
li { margin: 0 0 1mm; }
li > ul, li > ol { margin: 1mm 0 0; }
table { width: 100%; border-collapse: collapse; font-size: 8.6pt; line-height: 1.35; margin: 1mm 0 3.5mm; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { text-align: left; font-weight: 700; border-bottom: 1pt solid #000; padding: 1.2mm 1.6mm; vertical-align: bottom; }
td { border-bottom: 0.5pt solid #999; padding: 1.2mm 1.6mm; vertical-align: top; }
.fig { font-size: 8.5pt; font-style: italic; color: #444; border: 0.5pt dashed #999; padding: 1.2mm 2mm; break-inside: avoid; }
a { color: inherit; text-decoration: none; }
`;

const html = `<!doctype html>
<html lang="uk"><head><meta charset="utf-8">
<title>Lev Plus — бізнес-план, версія ${VERSION}, для друку</title>
<link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&display=block&subset=cyrillic,cyrillic-ext,latin" rel="stylesheet">
<style>${css}</style></head><body>
<h1>Lev Plus — бізнес-план</h1>
<div class="meta">Версія ${VERSION} · ${DATE_LONG} · текстова версія для друку. Графіки й фото — у повній версії PDF.</div>
<div class="mission">${inline(MISSION)}</div>
<div class="note">Усі цифри — прогноз, а не обіцянка. Курс у розрахунках — 45,25 грн за долар. Зміст:</div>
<ol class="toc">${sections.map(s => `<li>${inline(s.title)}</li>`).join('')}</ol>
${sections.map(sectionHtml).join('\n')}
</body></html>`;

fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
fs.writeFileSync(OUT_HTML, html);
console.log('sections:', sections.length);

if (!args['html-only']) {
  const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
  const tmp = path.join(HERE, 'out', 'business-plan-print.pdf');
  fs.rmSync(tmp, { force: true });
  try {
    execFileSync(edge, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
      '--virtual-time-budget=30000', `--print-to-pdf=${tmp}`, 'file:///' + OUT_HTML.replace(/\\/g, '/')], { stdio: 'pipe' });
  } catch (e) { console.error(String(e.message).split('\n')[0]); }
  const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const size = () => (fs.existsSync(tmp) ? fs.statSync(tmp).size : 0);
  let last = -1, same = 0;
  for (let i = 0; i < 120 && same < 4; i++) { sleep(500); const s = size(); same = s && s === last ? same + 1 : 0; last = s; }
  if (same < 4) throw new Error('PDF не з’явився: ' + tmp);
  fs.copyFileSync(tmp, OUT_PDF);
  console.log('pdf:', OUT_PDF, Math.round(fs.statSync(OUT_PDF).size / 1024) + ' KB');
}
