/* In-site PDF reader: remembers the last page and keeps page bookmarks.
   Opened as reader.html?f=<Author/file.pdf>&p=<page>&t=<title>. */
import * as pdfjsLib from './pdfjs/pdf.min.mjs';
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const R = window.SGLRead, BASE = (window.LIB && window.LIB.base) || '';
const $ = (id) => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const path = qs.get('f') || '';
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const url = BASE + enc(path);
const author = path.split('/')[0] || '';
const rec = R.get(path) || {};
const title = qs.get('t') || rec.t || path.split('/').pop().replace(/\.pdf$/i, '');
let page = parseInt(qs.get('p'), 10) || rec.p || 1;

const pagesEl = $('pages'), bar = $('bar'), pgBtn = $('pg'), bmBtn = $('bm'), listBtn = $('list'), panel = $('panel'), jump = $('jump'), jn = $('jn'), msg = $('msg');
$('ttl').textContent = title;
$('sub').textContent = author;
$('orig').href = url + '#page=' + page;
document.title = title + ' · Sola Gratia';

$('back').addEventListener('click', () => {
  if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) history.back();
  else location.href = 'library.html#/' + encodeURIComponent(author);
});

function fail(why) {
  try { localStorage.setItem('sgl-cors', '0:' + Date.now()); } catch (e) {}
  msg.hidden = false;
  msg.innerHTML = '<p>This book could not be opened in the reader.</p><a class="btn" href="' + url + '#page=' + page + '" target="_blank" rel="noopener">Open the PDF</a>';
  $('ttl').textContent = title;
  console.warn('reader:', why);
}
if (!path || !BASE) { fail('no file'); throw new Error('no file'); }

let doc = null, total = 0, ratio = 1.414, slots = [], current = 0, saveT = 0;
/* a quick look shouldn't count as reading: a new book only moves to Reading once you've gone
   three pages from where it opened, stayed two minutes, or bookmarked a page (books already in progress always count) */
let counts = !!(rec && rec.p && !rec.gone && !rec.later), startPage = 0, countT = 0;
function engage() { if (counts) return; counts = true; clearTimeout(countT); if (total && current) R.save(path, { t: title, a: author, p: current, n: total }); }
const DPR = Math.min(window.devicePixelRatio || 1, 2);

function setPage(n, save) {
  if (n === current) return;
  current = n;
  pgBtn.textContent = n + ' / ' + total;
  const r = R.get(path), on = !!(r && r.bm && r.bm.indexOf(n) >= 0);
  bmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  bmBtn.setAttribute('aria-label', on ? 'Remove bookmark from this page' : 'Bookmark this page');
  $('orig').href = url + '#page=' + n;
  if (!counts && startPage && Math.abs(n - startPage) >= 3) engage();
  if (save !== false && counts) {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      R.save(path, { t: title, a: author, p: n, n: total });
      try { history.replaceState(null, '', '?f=' + encodeURIComponent(path) + '&p=' + n); } catch (e) {}
    }, 400);
  }
}

function makeSlots() {
  const frag = document.createDocumentFragment();
  for (let i = 1; i <= total; i++) {
    const d = document.createElement('div');
    d.className = 'rd-page'; d.dataset.n = i;
    d.style.aspectRatio = '1 / ' + ratio;
    d.innerHTML = '<span class="rd-num">' + i + '</span>';
    frag.appendChild(d); slots.push({ el: d, state: 0, task: null, w: 0, h: 0 });
  }
  pagesEl.appendChild(frag);
}

async function draw(i) {
  const s = slots[i - 1];
  if (!s || s.state) return;
  s.state = 1;
  try {
    const pg = await doc.getPage(i);
    if (s.state !== 1) return;
    const vp1 = pg.getViewport({ scale: 1 });
    s.w = vp1.width; s.h = vp1.height;
    const trim = trimOn();
    if (!trim || !G) s.el.style.aspectRatio = vp1.width + ' / ' + vp1.height;
    const w = s.el.clientWidth || pagesEl.clientWidth;
    // when trimming margins the page is shown larger, so draw it sharper
    const zoom = trim ? (G ? 1 / (G.x1 - G.x0) : 1.45) : 1;
    const vp = pg.getViewport({ scale: Math.min(w * DPR * zoom, 1700) / vp1.width });   // capped so an iPhone keeps up
    const c = document.createElement('canvas');
    c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    s.task = pg.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp });
    await s.task.promise;
    if (s.state !== 1) return;
    const old = s.el.querySelector('canvas'); if (old) old.remove();
    s.el.appendChild(c); s.state = 2; s.task = null;
    pg.cleanup();
    if (trim) { learn(c); crop(s); }
  } catch (e) { if (e && e.name !== 'RenderingCancelledException') console.warn(e); s.state = 0; }
}
function drop(i) {
  const s = slots[i - 1];
  if (!s || !s.state) return;
  if (s.task) { try { s.task.cancel(); } catch (e) {} s.task = null; }
  const c = s.el.querySelector('canvas'); if (c) { c.width = c.height = 0; c.remove(); }
  s.state = 0;
}

/* ---------- Focus mode: trims the white margins on phones ----------
   One crop box for the whole book (the union of the text areas found on full pages),
   so every page is zoomed the same and stays in step. */
let G = null;
function trimOn() { return document.body.classList.contains('focus') && window.innerWidth < 700; }
function bbox(c) {
  const W = 360, H = Math.max(1, Math.round(c.height * W / c.width)), t = document.createElement('canvas');
  t.width = W; t.height = H; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, rows = new Array(H).fill(0), cols = new Array(W).fill(0);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11 < 215) { rows[y]++; cols[i]++; } }
  const f = (a, n) => { let lo = -1, hi = -1; for (let i = 0; i < a.length; i++) if (a[i] >= n) { if (lo < 0) lo = i; hi = i; } return [lo, hi]; };
  const [x0, x1] = f(cols, 3), [y0, y1] = f(rows, 3);
  if (x0 < 0 || y0 < 0) return null;
  return { x0: x0 / W, x1: (x1 + 1) / W, y0: y0 / H, y1: (y1 + 1) / H };
}
function learn(c) {
  const b = bbox(c); if (!b || b.x1 - b.x0 < 0.25 || b.y1 - b.y0 < 0.4) return;    // skip title pages and near-empty pages
  const pad = 0.025, n = { x0: Math.max(0, b.x0 - pad), x1: Math.min(1, b.x1 + pad), y0: Math.max(0, b.y0 - pad), y1: Math.min(1, b.y1 + pad) };
  const g = G ? { x0: Math.min(G.x0, n.x0), x1: Math.max(G.x1, n.x1), y0: Math.min(G.y0, n.y0), y1: Math.max(G.y1, n.y1) } : n;
  if (G && Math.abs(g.x0 - G.x0) + Math.abs(g.x1 - G.x1) + Math.abs(g.y0 - G.y0) + Math.abs(g.y1 - G.y1) < 0.004) return;
  if (g.x1 - g.x0 > 0.97 && g.y1 - g.y0 > 0.97) { G = null; return; }               // nothing worth trimming
  anchored(() => { G = g; slots.forEach(crop); });
}
function crop(s) {
  const c = s.el.querySelector('canvas'), on = trimOn() && G, w = s.w || 1, h = s.h || ratio;
  if (on) {
    const cw = G.x1 - G.x0, ch = G.y1 - G.y0;
    s.el.style.aspectRatio = (w * cw) + ' / ' + (h * ch);
    if (c) Object.assign(c.style, { width: (100 / cw) + '%', height: (100 / ch) + '%', left: (-G.x0 / cw * 100) + '%', top: (-G.y0 / ch * 100) + '%', right: 'auto', bottom: 'auto' });
  } else {
    s.el.style.aspectRatio = s.w ? s.w + ' / ' + s.h : '1 / ' + ratio;
    if (c) c.removeAttribute('style');
  }
}
// keep the page you're on still while sizes above it change
function anchored(fn) {
  const s = slots[(current || 1) - 1], before = s ? s.el.getBoundingClientRect().top : 0;
  fn();
  if (s) { const d = s.el.getBoundingClientRect().top - before; if (Math.abs(d) > 1) window.scrollBy(0, d); }
}

// which page is in view: the one under a line 35% down the screen
function visible() {
  const y = window.innerHeight * 0.35;
  const el = document.elementFromPoint(pagesEl.getBoundingClientRect().left + pagesEl.clientWidth / 2, y);
  const p = el && el.closest ? el.closest('.rd-page') : null;
  return p ? +p.dataset.n : current || 1;
}
let ticking = false;
// after a jump, hold the chosen page until the reader scrolls on (the last pages can't reach the top of the screen)
let pinN = 0, pinY = 0;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (pinN && Math.abs(window.scrollY - pinY) > 40) pinN = 0;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const n = pinN || (atEnd && window.scrollY > 0 ? total : visible());
    setPage(n);
    for (let i = 1; i <= total; i++) { if (Math.abs(i - n) <= 2) draw(i); else if (Math.abs(i - n) > 5) drop(i); }
    if (pinN) { lastY = window.scrollY; if (!focusOn()) bar.classList.remove('away'); } else autohide();
  });
}
function goTo(n, smooth) {
  n = Math.max(1, Math.min(total, n | 0));
  const el = slots[n - 1].el;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 8, behavior: smooth ? 'smooth' : 'instant' });
  pinN = n; pinY = window.scrollY; lastY = pinY; if (!focusOn()) bar.classList.remove('away');
  setPage(n); onScroll();
}

// top bar slides away while reading down, comes back on any scroll up or tap
let lastY = 0;
function focusOn() { return document.body.classList.contains('focus'); }
function autohide() {
  const y = window.scrollY;
  if (focusOn()) { lastY = y; return; }
  if (panel.hidden && jump.hidden && moreP.hidden) bar.classList.toggle('away', y > lastY + 4 && y > 80);
  if (y < lastY - 4) bar.classList.remove('away');
  lastY = y;
}
// a tap on the page brings the bar back; in Focus mode it shows and hides it
pagesEl.addEventListener('click', () => { if (focusOn()) bar.classList.toggle('away'); else bar.classList.remove('away'); });

bmBtn.addEventListener('click', () => {
  if (!total) return;
  engage(); R.save(path, { t: title, a: author, p: current, n: total });
  const on = R.toggleBm(path, current);
  bmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!panel.hidden) paintPanel();
});
/* the book's own table of contents (PDF bookmarks), if it has one */
let toc = null, tab = 'toc', tocQ = '';
async function loadToc() {
  try {
    const ol = await doc.getOutline(); if (!ol || !ol.length) return;
    const flat = [];
    const walk = (items, d) => items.forEach((it) => { flat.push({ t: (it.title || '').trim(), d, dest: it.dest }); if (it.items && it.items.length && d < 2) walk(it.items, d + 1); });
    walk(ol, 0);
    await Promise.all(flat.map(async (e) => {
      try {
        let dest = e.dest; if (typeof dest === 'string') dest = await doc.getDestination(dest);
        if (Array.isArray(dest) && dest[0] != null) e.p = typeof dest[0] === 'number' ? dest[0] + 1 : (await doc.getPageIndex(dest[0])) + 1;
      } catch (x) {}
    }));
    toc = flat.filter((e) => e.p && e.t && !/^(cover|about this book|table of contents|title page)$/i.test(e.t));
    if (!toc.length) { toc = null; return; }
    listBtn.setAttribute('aria-label', 'Contents, bookmarks and search');
    if (!panel.hidden) paintPanel();
  } catch (e) {}
}
function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function paintPanel() {
  if (!toc && tab === 'toc') tab = 'bm';
  if (tab === 'find') return paintFind();
  if (toc && tab === 'toc') return paintToc();
  const r = R.get(path), bm = (r && r.bm) || [];
  panel.innerHTML = '<div class="rd-head">' + tabs() + '</div>' + (bm.length
    ? bm.map((n) => '<button type="button" data-p="' + n + '"><span>Page ' + n + '</span><i data-x="' + n + '" aria-label="Remove bookmark">×</i></button>').join('')
    : '<p class="rd-empty">No bookmarks yet. Tap the ribbon to mark the page you are on.</p>');
}
function tabs() {
  const t = (k, l) => '<button type="button" data-tab="' + k + '"' + (tab === k ? ' class="on"' : '') + '>' + l + '</button>';
  return '<div class="rd-tabs">' + (toc ? t('toc', 'Contents') : '') + t('bm', 'Bookmarks') + t('find', 'Search') + '</div>';
}
/* search the words inside the PDF: page text is read once and kept while the book is open */
const pageText = new Map(); let find = { q: '', hits: [], done: 0, run: 0, busy: false };
async function textOf(n) {
  if (pageText.has(n)) return pageText.get(n);
  const pg = await doc.getPage(n), tc = await pg.getTextContent();
  const t = tc.items.map((i) => i.str + (i.hasEOL ? ' ' : '')).join('').replace(/\s+/g, ' ');
  pageText.set(n, t); return t;
}
async function runFind(q) {
  const run = ++find.run; find = { q, hits: [], done: 0, run, busy: true }; paintFind();
  const needle = q.toLowerCase(), order = [];
  for (let i = 0; i < total; i++) order.push(((current - 1 + i) % total) + 1);   // start from where you are
  let last = 0;
  for (const n of order) {
    if (find.run !== run) return;
    let t = ''; try { t = await textOf(n); } catch (e) {}
    const low = t.toLowerCase(); let at = low.indexOf(needle), k = 0;
    while (at >= 0 && k < 3) { find.hits.push({ p: n, s: t.slice(Math.max(0, at - 50), at), m: t.substr(at, q.length), e: t.slice(at + q.length, at + q.length + 70) }); at = low.indexOf(needle, at + needle.length); k++; }
    find.done++;
    if (find.hits.length >= 300) break;
    if (Date.now() - last > 250) { last = Date.now(); if (!panel.hidden && tab === 'find') paintFind(true); }
  }
  find.busy = false; find.hits.sort((a, b) => a.p - b.p);
  if (!panel.hidden && tab === 'find') paintFind(true);
}
function paintFind(update) {
  const f = find, status = !f.q ? '' : f.busy ? 'Searching\u2026 ' + f.done + ' of ' + total + ' pages \u00b7 ' + f.hits.length + ' found'
    : f.hits.length ? f.hits.length + (f.hits.length >= 300 ? '+' : '') + (f.hits.length === 1 ? ' match' : ' matches') : 'No matches';
  const list = f.hits.slice().sort((a, b) => a.p - b.p).map((h) => '<button type="button" class="hit" data-p="' + h.p + '"><span>\u2026' + esc(h.s) + '<mark>' + esc(h.m) + '</mark>' + esc(h.e) + '\u2026</span><em>' + h.p + '</em></button>').join('');
  if (update && panel.querySelector('.rd-fs')) { panel.querySelector('.rd-fs').textContent = status; panel.querySelector('.rd-tl').innerHTML = list; return; }
  panel.innerHTML = '<div class="rd-head">' + tabs() + '<form class="rd-ff"><input class="rd-fq" type="search" enterkeyhint="search" placeholder="Search this book" value="' + esc(f.q) + '" aria-label="Search this book"></form><p class="rd-fs">' + status + '</p></div><div class="rd-tl">' + list + '</div>';
  if (!f.q) { const i = panel.querySelector('.rd-fq'); if (i) i.focus(); }
}
panel.addEventListener('submit', (e) => { e.preventDefault(); const i = panel.querySelector('.rd-fq'); const q = i && i.value.trim(); if (q && q.length > 1 && doc) { i.blur(); runFind(q); } });
function paintToc(keepFocus) {
  let here = -1; toc.forEach((e, i) => { if (e.p <= current) here = i; });
  const q = tocQ.trim().toLowerCase();
  const rows = toc.map((e, i) => (q && e.t.toLowerCase().indexOf(q) < 0) ? '' :
    '<button type="button" class="toc d' + e.d + (i === here ? ' here' : '') + '" data-p="' + e.p + '"><span>' + esc(e.t) + '</span><em>' + e.p + '</em></button>').join('');
  const search = toc.length > 25 ? '<input class="rd-tq" type="search" placeholder="Find a chapter or day" value="' + esc(tocQ) + '" aria-label="Find in contents">' : '';
  panel.innerHTML = '<div class="rd-head">' + tabs() + search + '</div><div class="rd-tl">' + (rows || '<p class="rd-empty">Nothing matches.</p>') + '</div>';
  if (keepFocus) { const i = panel.querySelector('.rd-tq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; }
  const h = panel.querySelector('.here'); if (h) h.scrollIntoView({ block: 'center' });
}
panel.addEventListener('input', (e) => { if (e.target.classList.contains('rd-fq') && !e.target.value) { find.run++; find = { q: '', hits: [], done: 0, run: find.run, busy: false }; paintFind(true); return; } if (e.target.classList.contains('rd-tq')) { tocQ = e.target.value; paintToc(true); } });
listBtn.addEventListener('click', (e) => {
  e.stopPropagation(); jump.hidden = true; moreP.hidden = true;
  panel.hidden = !panel.hidden; listBtn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
  if (!panel.hidden) paintPanel();
});
panel.addEventListener('click', (e) => {
  e.stopPropagation();
  const x = e.target.closest('[data-x]');
  if (x) { R.toggleBm(path, +x.dataset.x); paintPanel(); setPage(-1, false); setPage(visible(), false); return; }
  const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; paintPanel(); return; }
  if (e.target.closest('.rd-tq,.rd-fq,.rd-ff')) return;
  const b = e.target.closest('button[data-p]'); if (!b) return;
  panel.hidden = true; listBtn.setAttribute('aria-expanded', 'false'); goTo(+b.dataset.p);
});
pgBtn.addEventListener('click', (e) => {
  e.stopPropagation(); if (!total) return; panel.hidden = true; moreP.hidden = true; listBtn.setAttribute('aria-expanded', 'false');
  jump.hidden = !jump.hidden; if (!jump.hidden) { jn.max = total; jn.value = current; jn.focus(); jn.select(); }
});
jump.addEventListener('click', (e) => e.stopPropagation());
jump.addEventListener('submit', (e) => { e.preventDefault(); jump.hidden = true; jn.blur(); goTo(parseInt(jn.value, 10) || current); });
document.addEventListener('click', () => { panel.hidden = true; jump.hidden = true; listBtn.setAttribute('aria-expanded', 'false'); });

// a bookmark added on the other device shows up here too
window.addEventListener('sgl-reading', () => { if (!total) return; const n = current; current = 0; setPage(n, false); if (!panel.hidden) paintPanel(); });
/* page style (Paper / Sepia / Night) and saving, under the ⋯ button */
const moreBtn = $('more'), moreP = $('morep'), seg = $('seg'), saveBtn = $('save');
const MODES = ['auto', 'paper', 'sepia', 'night'];
// Auto: Paper pages when the site is light, Night pages when it's dark
function mode(m, keep) {
  if (MODES.indexOf(m) < 0) m = 'auto';
  document.body.dataset.mode = m === 'auto' ? (document.documentElement.getAttribute('data-theme') === 'dark' ? 'night' : 'paper') : m;
  // Safari's own bars (and the status bar in the Home Screen app) take the same colour as the page
  const tc = { night: '#0F1114', sepia: '#F1E7D0', paper: '#FAFAF7' }[document.body.dataset.mode];
  let meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', tc);
  document.documentElement.style.backgroundColor = tc;   // what Safari shows behind its bars and the status bar
  Array.prototype.forEach.call(seg.children, (b) => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'));
  if (keep) { try { localStorage.setItem('sgl-page', m); } catch (e) {} }
}
let m0 = ''; try { m0 = localStorage.getItem('sgl-page') || ''; } catch (e) {}
mode(m0 || 'auto');
function isDone(r) { return r.done === true || (r.done !== false && r.n && r.p >= r.n - 1); }
function paintSave() {
  const r = R.get(path) || {}, dn = isDone(r), db = $('done');
  db.classList.toggle('on', !!dn); db.setAttribute('aria-pressed', dn ? 'true' : 'false');
  db.querySelector('span').textContent = dn ? 'Completed' : 'Mark as completed';
  const on = R.isSaved && R.isSaved(path);
  saveBtn.classList.toggle('on', !!on);
  saveBtn.querySelector('span').textContent = on ? 'In Up next' : 'Add to Up next';
}
paintSave();
moreBtn.addEventListener('click', (e) => {
  e.stopPropagation(); panel.hidden = true; jump.hidden = true; listBtn.setAttribute('aria-expanded', 'false');
  moreP.hidden = !moreP.hidden; moreBtn.setAttribute('aria-expanded', moreP.hidden ? 'false' : 'true'); paintSave();
});
moreP.addEventListener('click', (e) => {
  e.stopPropagation();
  const b = e.target.closest('[data-m]'); if (b) { mode(b.dataset.m, true); return; }
  if (e.target.closest('#save')) {
    // Up next is for later: putting this book there takes it out of Reading until you really read it
    const on = R.toggleUpNext(path, { t: title, a: author });
    if (on) { counts = false; startPage = current; clearTimeout(countT); countT = setTimeout(() => { if (!document.hidden) engage(); }, 120000); }
    paintSave();
  }
  if (e.target.closest('#focus')) setFocus(!focusOn(), true);
  if (e.target.closest('#done')) { engage(); const r = R.get(path) || {}; R.setDone(path, !isDone(r)); paintSave(); }
});
window.addEventListener('sgl-reading', paintSave);
document.addEventListener('click', () => { moreP.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); });
/* Focus mode: bar hidden until you tap, pages edge to edge, margins trimmed on phones,
   and real full screen where the browser allows it (not iPhone Safari) */
function setFocus(on, user) {
  const keep = current || page;
  document.body.classList.toggle('focus', on);
  $('focus').setAttribute('aria-pressed', on ? 'true' : 'false');
  if (user) { try { localStorage.setItem('sgl-focus', on ? '1' : '0'); } catch (e) {} }
  bar.classList.toggle('away', on && !user);
  if (user) {
    const de = document.documentElement, fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (on && !fs && !/iPhone|iPod/.test(navigator.userAgent)) { const rq = de.requestFullscreen || de.webkitRequestFullscreen; if (rq) { try { const pr = rq.call(de); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} } }
    if (!on && fs) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { try { const pr = ex.call(document); if (pr && pr.catch) pr.catch(() => {}); } catch (e) {} } }
  }
  if (!total) return;
  for (let i = 1; i <= total; i++) { drop(i); crop(slots[i - 1]); }
  requestAnimationFrame(() => { goTo(keep); if (on && user) setTimeout(() => { moreP.hidden = true; bar.classList.add('away'); }, 250); });
}
let f0 = false; try { f0 = localStorage.getItem('sgl-focus') === '1'; } catch (e) {}
if (f0) setFocus(true, false);
let rw = 0;
window.addEventListener('resize', () => {
  const w = pagesEl.clientWidth; if (Math.abs(w - rw) < 2) return; rw = w;
  const keep = current; for (let i = 1; i <= total; i++) { drop(i); crop(slots[i - 1]); }
  requestAnimationFrame(() => goTo(keep));
});

(async () => {
  try {
    const task = pdfjsLib.getDocument({
      url, withCredentials: false, disableAutoFetch: true, disableStream: false, rangeChunkSize: 262144,
      cMapUrl: new URL('./pdfjs/cmaps/', import.meta.url).href, cMapPacked: true,
      standardFontDataUrl: new URL('./pdfjs/standard_fonts/', import.meta.url).href
    });
    doc = await task.promise;
  } catch (e) { fail(e && e.message); return; }
  try { localStorage.setItem('sgl-cors', '1:' + Date.now()); } catch (e) {}
  total = doc.numPages;
  try { const p1 = await doc.getPage(1); const v = p1.getViewport({ scale: 1 }); ratio = v.height / v.width; } catch (e) {}
  makeSlots(); rw = pagesEl.clientWidth;
  loadToc();
  // keep a small picture of the first page for the Saved shelf
  if (R.setCover && !R.cover(path)) doc.getPage(1).then((p1) => {
    const v = p1.getViewport({ scale: 1 }), vp = p1.getViewport({ scale: 300 / v.width }), c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    return p1.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise.then(() => R.setCover(path, c.toDataURL('image/jpeg', 0.72)));
  }).catch(() => {});
  // signed in on another device? wait briefly for the synced copy before picking the page
  if (!qs.get('p') && R.ready) { await R.ready; const fresh = R.get(path); if (fresh && fresh.p) page = fresh.p; }
  page = Math.max(1, Math.min(total, page));
  if (counts) R.save(path, { t: title, a: author, p: page, n: total });
  else countT = setTimeout(() => { if (!document.hidden) engage(); }, 120000);
  current = 0;
  requestAnimationFrame(() => { goTo(page); startPage = page; window.addEventListener('scroll', onScroll, { passive: true }); });
})();
