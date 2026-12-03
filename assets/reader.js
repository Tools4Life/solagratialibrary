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
/* a quick glance shouldn't land in History or Continue reading: a new book only counts once you
   move off the page it opened on, or stay a minute (books already in progress always count) */
let counts = !!(rec && rec.p && !rec.gone), startPage = 0, countT = 0;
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
  if (!counts && startPage && n !== startPage) engage();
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
    frag.appendChild(d); slots.push({ el: d, state: 0, task: null });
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
    s.el.style.aspectRatio = vp1.width + ' / ' + vp1.height;
    const w = s.el.clientWidth || pagesEl.clientWidth;
    const vp = pg.getViewport({ scale: (w * DPR) / vp1.width });
    const c = document.createElement('canvas');
    c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    s.task = pg.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp });
    await s.task.promise;
    if (s.state !== 1) return;
    const old = s.el.querySelector('canvas'); if (old) old.remove();
    s.el.appendChild(c); s.state = 2; s.task = null;
    pg.cleanup();
  } catch (e) { if (e && e.name !== 'RenderingCancelledException') console.warn(e); s.state = 0; }
}
function drop(i) {
  const s = slots[i - 1];
  if (!s || !s.state) return;
  if (s.task) { try { s.task.cancel(); } catch (e) {} s.task = null; }
  const c = s.el.querySelector('canvas'); if (c) { c.width = c.height = 0; c.remove(); }
  s.state = 0;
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
    if (pinN) { lastY = window.scrollY; bar.classList.remove('away'); } else autohide();
  });
}
function goTo(n, smooth) {
  n = Math.max(1, Math.min(total, n | 0));
  const el = slots[n - 1].el;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 8, behavior: smooth ? 'smooth' : 'instant' });
  pinN = n; pinY = window.scrollY; lastY = pinY; bar.classList.remove('away');
  setPage(n); onScroll();
}

// top bar slides away while reading down, comes back on any scroll up or tap
let lastY = 0;
function autohide() {
  const y = window.scrollY;
  if (panel.hidden && jump.hidden && moreP.hidden) bar.classList.toggle('away', y > lastY + 4 && y > 80);
  if (y < lastY - 4) bar.classList.remove('away');
  lastY = y;
}
pagesEl.addEventListener('click', () => bar.classList.remove('away'));

bmBtn.addEventListener('click', () => {
  if (!total) return;
  engage(); R.save(path, { t: title, a: author, p: current, n: total });
  const on = R.toggleBm(path, current);
  bmBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!panel.hidden) paintPanel();
});
function paintPanel() {
  const r = R.get(path), bm = (r && r.bm) || [];
  panel.innerHTML = '<div class="rd-ph">Bookmarks</div>' + (bm.length
    ? bm.map((n) => '<button type="button" data-p="' + n + '"><span>Page ' + n + '</span><i data-x="' + n + '" aria-label="Remove bookmark">×</i></button>').join('')
    : '<p class="rd-empty">No bookmarks yet. Tap the ribbon to mark the page you are on.</p>');
}
listBtn.addEventListener('click', (e) => {
  e.stopPropagation(); jump.hidden = true; moreP.hidden = true;
  panel.hidden = !panel.hidden; listBtn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
  if (!panel.hidden) paintPanel();
});
panel.addEventListener('click', (e) => {
  e.stopPropagation();
  const x = e.target.closest('[data-x]');
  if (x) { R.toggleBm(path, +x.dataset.x); paintPanel(); setPage(-1, false); setPage(visible(), false); return; }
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
const MODES = ['paper', 'sepia', 'night'];
function mode(m, keep) {
  if (MODES.indexOf(m) < 0) m = 'paper';
  document.body.dataset.mode = m;
  Array.prototype.forEach.call(seg.children, (b) => b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'));
  if (keep) { try { localStorage.setItem('sgl-page', m); } catch (e) {} }
}
let m0 = ''; try { m0 = localStorage.getItem('sgl-page') || ''; } catch (e) {}
mode(m0 || 'paper');
function paintSave() {
  const on = R.isSaved && R.isSaved(path);
  saveBtn.classList.toggle('on', !!on);
  saveBtn.querySelector('span').textContent = on ? 'Saved to my library' : 'Save to my library';
}
paintSave();
moreBtn.addEventListener('click', (e) => {
  e.stopPropagation(); panel.hidden = true; jump.hidden = true; listBtn.setAttribute('aria-expanded', 'false');
  moreP.hidden = !moreP.hidden; moreBtn.setAttribute('aria-expanded', moreP.hidden ? 'false' : 'true'); paintSave();
});
moreP.addEventListener('click', (e) => {
  e.stopPropagation();
  const b = e.target.closest('[data-m]'); if (b) { mode(b.dataset.m, true); return; }
  if (e.target.closest('#save')) { engage(); R.toggleSave(path, { t: title, a: author }); paintSave(); }
});
window.addEventListener('sgl-reading', paintSave);
document.addEventListener('click', () => { moreP.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); });
let rw = 0;
window.addEventListener('resize', () => {
  const w = pagesEl.clientWidth; if (Math.abs(w - rw) < 2) return; rw = w;
  const keep = current; for (let i = 1; i <= total; i++) drop(i);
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
  else countT = setTimeout(() => { if (!document.hidden) engage(); }, 60000);
  current = 0;
  requestAnimationFrame(() => { goTo(page); startPage = page; window.addEventListener('scroll', onScroll, { passive: true }); });
})();
