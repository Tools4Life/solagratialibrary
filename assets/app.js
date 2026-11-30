(function () {
  'use strict';
  var LIB = window.LIB, A = LIB.authors, BASE = LIB.base;
  var byId = {};
  A.forEach(function (a) { byId[a.id] = a; });

  /* ---------- theme ---------- */
  function setTheme(t, save) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.querySelector('.tg');
    if (b) { var l = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; b.setAttribute('aria-label', l); b.title = l; }
    if (save) { try { localStorage.setItem('sgl-theme', t); } catch (e) {} }
  }
  var tg = document.querySelector('.tg');
  if (tg) {
    setTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);
    tg.addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* ---------- touch press feedback: phones have no hover, so a finger down gets the same lift ---------- */
  (function () {
    var SEL = '.brand,.mosaic a,.au,.fr,.row,.btn,.plink,.info,.nav a,.tg,.crumb a,.vt,.letters button', cur = null, sx = 0, sy = 0, t = 0;
    function clear(wait) {
      var el = cur; cur = null; if (!el) return;
      clearTimeout(t); t = setTimeout(function () { el.classList.remove('tap'); }, wait);
    }
    document.addEventListener('touchstart', function (e) {
      var el = e.target.closest ? e.target.closest(SEL) : null;
      if (cur && cur !== el) { cur.classList.remove('tap'); cur = null; }
      if (!el) return;
      cur = el; sx = e.touches[0].clientX; sy = e.touches[0].clientY; el.classList.add('tap');
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (cur && (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10)) clear(0);
    }, { passive: true });
    document.addEventListener('touchend', function () { clear(220); }, { passive: true });
    document.addEventListener('touchcancel', function () { clear(0); }, { passive: true });
    window.addEventListener('pageshow', function () { Array.prototype.forEach.call(document.querySelectorAll('.tap'), function (el) { el.classList.remove('tap'); }); });
  })();

  /* ---------- add-to-home-screen hint (iPhone and iPad, not yet installed) ---------- */
  (function () {
    var el = document.getElementById('a2hs'); if (!el) return;
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var installed = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (ios && !installed) el.hidden = false;
  })();

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function enc(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function fileUrl(a, rel) { return BASE + enc(a.id + '/' + rel); }
  function libHref(parts) { return 'library.html#/' + parts.map(encodeURIComponent).join('/'); }
  function portrait(a, cls) {
    if (a.img) return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="assets/portraits/' + a.img + (a.rd ? '-r' : '') + '.png?v=202611301518" alt="Portrait of ' + esc(a.name) + '" loading="lazy">';
    var ini = a.name.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean);
    var t = (ini[0] ? ini[0][0] : '') + (ini.length > 1 ? ini[ini.length - 1][0] : '');
    return '<span class="mono" aria-hidden="true">' + esc(t.toUpperCase()) + '</span>';
  }
  var FMT = { pdf: 'PDF', epub: 'EPUB', mobi: 'Kindle', zip: 'ZIP' };
  function ext(n) { var m = /\.([A-Za-z0-9]+)$/.exec(n); return m ? m[1].toLowerCase() : ''; }
  function fmt(n) { var e = ext(n); return FMT[e] || e.toUpperCase(); }
  function size(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function titleCase(s) { return s.toLowerCase().replace(/(^|[\s\-(])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); }
  function fileTitle(n, a) {
    var t = n.replace(/\.[A-Za-z0-9]+$/, '');
    t = t.replace(/^[A-Za-z]{2,5}_(?=\S)/, '').replace(/_/g, ' ');
    var nm = [a.name, a.id];
    for (var i = 0; i < nm.length; i++) {
      var suf = ' - ' + nm[i];
      if (t.length > suf.length && t.slice(-suf.length).toLowerCase() === suf.toLowerCase()) t = t.slice(0, -suf.length);
    }
    var m = /^(.*\S),? (The|A|An)$/.exec(t);
    if (m && m[1].length > 2) t = m[2] + ' ' + m[1];
    return t.replace(/\s+/g, ' ').trim();
  }
  function dirTitle(n) {
    if (/for your ereader|ipad epubs/i.test(n)) return 'E-reader editions';
    var t = n.replace(/^[A-Za-z]{2,5}_(?=\S)/, '');
    var m = /^\d+_(.+)$/.exec(t);
    if (m) return titleCase(m[1].replace(/_/g, ' '));
    t = t.replace(/_/g, ' ');
    if (t === t.toUpperCase()) t = titleCase(t);
    return t;
  }
  var coll = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  var I = {
    folder: '<svg class="ico fo" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h3.6l1.7 1.9H16a1.5 1.5 0 0 1 1.5 1.5v7.1A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    file: '<svg class="ico fi" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5.5 2.75h6l3.5 3.6v9.4a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5V4.25a1.5 1.5 0 0 1 1.5-1.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11.5 2.75v3.6H15" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    zip: '<svg class="ico zi" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 6.5h14v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.500z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M2.25 3.5h15.500v3H2.250z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 10h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    info: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.6"/><path d="M10 9.200v4.600" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="6.300" r="1.100" fill="currentColor"/></svg>',
    dl: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2.5v9m0 0L5.5 8M9 11.5 12.5 8M3 14.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- shared ordering: well-known names first, then everyone else A\u2013Z ---------- */
  var page = document.body.getAttribute('data-page');
  var PRI = ['Charles Spurgeon', 'Martin Luther', 'John Calvin', 'John Bunyan', 'George Whitefield', 'John Newton', 'J. C. Ryle', 'John Gill', 'Matthew Henry', 'Arthur W. Pink', 'Thomas Watson', 'Richard Baxter', 'Robert Murray MCheyne', 'Stephen Charnock', 'Thomas Boston', 'Isaac Watts', 'Augustus Toplady', 'John Fox', 'Richard Sibbes', 'Thomas Goodwin', 'Thomas Manton', 'Benjamin B Warfield', 'Horatius Bonar', 'J. C. Philpot'];
  var FACES = ['Charles Spurgeon', 'John Calvin', 'Martin Luther', 'John Bunyan', 'John Gill', 'Matthew Henry', 'Thomas Watson', 'Richard Baxter', 'Stephen Charnock', 'Thomas Boston', 'Isaac Watts', 'Horatius Bonar', 'J. C. Philpot', 'David Brainerd', 'William Carey', 'Robert Hawker', 'William Huntington', 'Octavius Winslow', 'Thomas Bradbury', 'Loraine Boettner', 'Henry Mahan', 'Don Fortner'];
  function rank(a) { var i = PRI.indexOf(a.id); return i < 0 ? 999 : i; }
  A.forEach(function (a) { if (a.img && FACES.indexOf(a.id) < 0) FACES.push(a.id); });
  FACES = FACES.filter(function (id) { return byId[id] && byId[id].img; });
  function face(a) { return '<a class="au" href="' + libHref([a.id]) + '">' + portrait(a) + '<span>' + esc(a.name) + '</span></a>'; }

  /* ---------- home ---------- */
  if (page === 'home') {
    var withImg = A.filter(function (a) { return a.img; });
    var HERO = withImg.slice().sort(function (x, y) { return rank(x) - rank(y); }).slice(0, 12).map(function (a) { return a.id; });
    document.getElementById('mosaic').innerHTML = HERO.map(function (id) {
      var a = byId[id]; return a ? '<a href="' + libHref([a.id]) + '" aria-label="' + esc(a.name) + '"><img src="assets/portraits/' + a.img + '.png" alt="" loading="eager"><span class="cap" aria-hidden="true">' + esc(a.name) + '</span></a>' : '';
    }).join('');
    return;
  }
  if (page !== 'library') return;

  /* ---------- library: one page. Authors as portraits or as folders, a search box, and each author's files ---------- */
  var lib = document.getElementById('lib'), side = document.getElementById('side'), main = document.getElementById('main');
  var qEl = document.getElementById('q'), viewBtn = document.getElementById('view'), lettersEl = document.getElementById('letters'), LETTER = '';
  var VIEW = 'grid'; try { if (localStorage.getItem('sgl-view') === 'list') VIEW = 'list'; } catch (e) {}
  var VI = {
    list: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h3.6l1.7 1.9H16a1.5 1.5 0 0 1 1.5 1.5v7.1A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    grid: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="6" cy="6" r="2.75" stroke="currentColor" stroke-width="1.6"/><circle cx="14" cy="6" r="2.75" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="14" r="2.75" stroke="currentColor" stroke-width="1.6"/><circle cx="14" cy="14" r="2.75" stroke="currentColor" stroke-width="1.6"/></svg>'
  };
  function paintToggle() {
    var to = VIEW === 'grid' ? 'list' : 'grid';
    viewBtn.innerHTML = VI[to];
    viewBtn.setAttribute('aria-label', to === 'list' ? 'Show as folders' : 'Show as portraits');
    viewBtn.setAttribute('title', to === 'list' ? 'Show as folders' : 'Show as portraits');
  }
  side.innerHTML = A.map(function (a) {
    return '<a href="' + libHref([a.id]) + '" data-id="' + esc(a.id) + '">' + I.folder + '<span>' + esc(a.name) + '</span></a>';
  }).join('');

  function crumbs(a, parts) {
    // parents only: the page title already names where you are
    var h = '<nav class="crumb" aria-label="Breadcrumb"><a href="library.html#/">All authors</a>';
    if (a && parts.length) {
      var chain = [a.id];
      h += '<i>/</i><a href="' + libHref(chain) + '">' + esc(a.name) + '</a>';
      parts.slice(0, -1).forEach(function (p) {
        chain = chain.concat([p]);
        h += '<i>/</i><a href="' + libHref(chain) + '">' + esc(dirTitle(p)) + '</a>';
      });
    }
    return h + '</nav>';
  }
  function fileRow(a, rel, sz, showAuthor, bare) {
    var n = rel.split('/').pop(), z = ext(n) === 'zip', f = z ? 'ZIP' : fmt(n);
    return '<a class="fr' + (showAuthor ? ' sa' : '') + (z ? ' zip' : '') + '" href="' + fileUrl(a, rel) + '" target="_blank" rel="noopener"' + (z ? ' title="Downloads every file in this collection as one ZIP"' : '') + '>' +
      '<span class="nm">' + (z ? I.zip : I.file) + '<span><b>' + (z && !bare ? 'Complete collection: ' : '') + esc(z && fileTitle(n, a) === fileTitle(n, a).toUpperCase() ? titleCase(fileTitle(n, a)) : fileTitle(n, a)) + '</b><em>' + (showAuthor ? esc(a.name) : '') + '<u>' + (showAuthor ? ' \u00b7 ' : '') + (z ? 'ZIP, all files in one download' : f) + ' \u00b7 ' + size(sz) + '</u></em></span></span>' +
      '<span class="ty">' + f + '</span><span class="sz r">' + size(sz) + '</span><span class="dl">' + I.dl + '</span></a>';
  }
  var HEAD = '<div class="tbl-h"><span>NAME</span><span>TYPE</span><span class="r">SIZE</span><span></span></div>';
  function authorRow(a) {
    var c = a.files.length + (a.files.length === 1 ? ' item' : ' items');
    return '<a class="fr dir" href="' + libHref([a.id]) + '"><span class="nm">' + I.folder + '<span><b>' + esc(a.name) + '</b><em>' + c + '</em></span></span><span class="ty">Folder</span><span class="sz r">' + c + '</span><span></span></a>';
  }

  (function () {
    var seen = {}, ls = [];
    A.forEach(function (a) { var L = a.name[0].toUpperCase(); if (!seen[L]) { seen[L] = 1; ls.push(L); } });
    lettersEl.innerHTML = '<button type="button" data-l="" aria-pressed="true">All</button>' + ls.map(function (L) { return '<button type="button" data-l="' + L + '" aria-pressed="false">' + L + '</button>'; }).join('');
    lettersEl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      var L = b.getAttribute('data-l');
      LETTER = L === LETTER ? '' : L;
      Array.prototype.forEach.call(lettersEl.children, function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-l') === LETTER ? 'true' : 'false'); });
      route(true);
    });
  })();
  function viewRoot() {
    document.title = 'Library \u00b7 Sola Gratia Library';
    var keep = function (a) { return !LETTER || a.name[0].toUpperCase() === LETTER; };
    if (VIEW === 'list') {
      main.innerHTML = '<div><div class="tbl-h"><span>NAME</span><span>TYPE</span><span class="r">ITEMS</span><span></span></div>' + A.filter(keep).map(authorRow).join('') + '</div>';
    } else {
      var first = FACES.map(function (id) { return byId[id]; }), seen = {};
      first.forEach(function (a) { seen[a.id] = 1; });
      main.innerHTML = '<div class="faces">' + first.concat(A.filter(function (a) { return !seen[a.id]; })).filter(keep).map(face).join('') + '</div>';
    }
  }
  function viewSearch(q) {
    document.title = 'Search: ' + q + ' \u00b7 Sola Gratia Library';
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean), hits = [], auth = [], MAX = 200, total = 0;
    A.forEach(function (a) {
      var an = (a.name + ' ' + a.id).toLowerCase();
      if (terms.every(function (t) { return an.indexOf(t) >= 0; })) auth.push(a);
      a.files.forEach(function (f) {
        var hay = (an + ' ' + f[0]).toLowerCase().replace(/_/g, ' ');
        if (terms.every(function (t) { return hay.indexOf(t) >= 0; })) { total++; if (hits.length < MAX) hits.push([a, f]); }
      });
    });
    var h = '<p class="count" aria-live="polite">' + (total ? total + (total === 1 ? ' file' : ' files') + (total > MAX ? ', showing the first ' + MAX : '') : 'No files matched') + (auth.length ? ' \u00b7 ' + auth.length + (auth.length === 1 ? ' author' : ' authors') : '') + '</p><div>';
    h += auth.map(authorRow).join('') + hits.map(function (x) { return fileRow(x[0], x[1][0], x[1][1], true); }).join('');
    if (!total && !auth.length) h += '<p class="empty">Try a surname or a single word from the title.</p>';
    main.innerHTML = h + '</div>';
  }

  function viewAuthor(a, parts) {
    var prefix = parts.length ? parts.join('/') + '/' : '';
    var dirs = {}, files = [];
    a.files.forEach(function (f) {
      if (f[0].indexOf(prefix) !== 0) return;
      var rest = f[0].slice(prefix.length), i = rest.indexOf('/');
      if (i < 0) files.push(f); else { var d = rest.slice(0, i); dirs[d] = (dirs[d] || 0) + 1; }
    });
    var dn = Object.keys(dirs).sort(coll.compare);
    if (!dn.length && !files.length) { location.replace(libHref([a.id])); return; }
    files.sort(function (x, y) { return coll.compare(x[0], y[0]); });
    var isZip = function (f) { return ext(f[0]) === 'zip'; };
    var zips = files.filter(isZip); files = files.filter(function (f) { return !isZip(f); });
    if (!parts.length && a.zip && (files.length || dn.length)) zips = zips.filter(function (f) { return f[0] !== a.zip; });   // the Download all button already offers it
    document.title = a.name + ' · Sola Gratia Library';
    var here = parts.length ? dirTitle(parts[parts.length - 1]) : a.name;
    var pic = portrait(a);
    if (!parts.length && a.more) pic = '<a class="plink" href="' + esc(a.more) + '" target="_blank" rel="noopener" aria-label="Biography of ' + esc(a.name) + ' on Wikipedia" title="Biography on Wikipedia">' + pic + '</a>';
    var h = crumbs(a, parts) + '<div class="strip">' + pic + '<div class="strip-t"><h1>' + esc(here) + (!parts.length && a.more ? '<a class="info" href="' + esc(a.more) + '" target="_blank" rel="noopener" aria-label="Biography of ' + esc(a.name) + ' on Wikipedia" title="Biography on Wikipedia">' + I.info + '</a>' : '') + '</h1><small>' +
      esc(parts.length ? '' : [a.dates, a.bio].filter(Boolean).join(' · ')) + '</small></div>';
    if (!parts.length && a.zip) h += '<a class="btn" href="' + fileUrl(a, a.zip) + '">' + I.dl + 'Download all</a>';
    h += '</div><div>' + HEAD;
    h += dn.map(function (d) {
      var c = dirs[d] + (dirs[d] === 1 ? ' item' : ' items');
      return '<a class="fr dir" href="' + libHref([a.id].concat(parts, [d])) + '"><span class="nm">' + I.folder + '<span><b>' + esc(dirTitle(d)) + '</b><em>' + c + '</em></span></span><span class="ty">Folder</span><span class="sz r">' + c + '</span><span></span></a>';
    }).join('');
    h += files.map(function (f) { return fileRow(a, f[0], f[1], false); }).join('');
    if (zips.length) h += '<div class="grp">Complete collections</div>' + zips.map(function (f) { return fileRow(a, f[0], f[1], false, true); }).join('');
    h += '</div>';
    main.innerHTML = h;
  }
  function route(keepScroll) {
    var hsh = location.hash || '', cur = null, q = '';
    if (hsh.indexOf('#q=') === 0) { try { q = decodeURIComponent(hsh.slice(3)); } catch (e) {} }
    var parts = q ? [] : hsh.replace(/^#\/?/, '').split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    var a = parts.length ? byId[parts[0]] : null;
    if (document.activeElement !== qEl) qEl.value = q;
    lib.classList.toggle('root', !a);
    viewBtn.hidden = lettersEl.hidden = !!a || !!q.trim();
    if (q.trim()) viewSearch(q.trim());
    else if (a) { cur = a.id; viewAuthor(a, parts.slice(1)); }
    else viewRoot();
    Array.prototype.forEach.call(side.querySelectorAll('a'), function (el) {
      var on = el.getAttribute('data-id') === cur;
      el.classList.toggle('on', on);
      if (on) { el.setAttribute('aria-current', 'page'); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); } else el.removeAttribute('aria-current');
    });
    if (!keepScroll) { window.scrollTo(0, 0); document.body.scrollTop = 0; }
  }
  var timer = 0;
  function applyQuery() {
    var q = qEl.value.trim(), want = q ? '#q=' + encodeURIComponent(q) : '#/';
    try { history.replaceState(null, '', want); } catch (e) { location.hash = want; return; }
    route(true);
  }
  qEl.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(applyQuery, 140); });
  document.getElementById('search').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); applyQuery(); qEl.blur(); });
  viewBtn.addEventListener('click', function () {
    VIEW = VIEW === 'grid' ? 'list' : 'grid';
    try { localStorage.setItem('sgl-view', VIEW); } catch (e) {}
    paintToggle(); route(true);
  });
  window.addEventListener('hashchange', function () { route(); });
  paintToggle(); route();
})();
