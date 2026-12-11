(function () {
  'use strict';
  var LIB = window.LIB, A = LIB.authors, BASE = LIB.base;
  var byId = {};
  A.forEach(function (a) { byId[a.id] = a; });
  /* ---------- order: by surname, the way a library shelves authors ---------- */
  (function () {
    var WHOLE = { 'Apostolic Fathers': 1, 'BIBLES': 1, 'Strongs Concordance': 1 };      // collections, not people
    A.forEach(function (a) {
      var w = a.name.split(/\s+/), last = w[w.length - 1];
      if (WHOLE[a.id] || w.length < 2) { a.sur = ''; a.given = a.name; a.lf = a.name; a.key = a.name; a.ref = true; }
      else { a.sur = last; a.given = w.slice(0, -1).join(' '); a.lf = last + ', ' + a.given; a.key = last + ' ' + a.given; }
      a.L = a.key.replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase();
    });
    A.sort(function (x, y) { return (x.ref ? 1 : 0) - (y.ref ? 1 : 0) || x.key.localeCompare(y.key, 'en', { sensitivity: 'base' }); });   // people first, reference works last
  })();

  /* ---------- theme ---------- */
  function setTheme(t, save) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.querySelector('.tg');
    if (b) { var l = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; b.setAttribute('aria-label', l); b.title = l; var tl = b.querySelector('.tgl'); if (tl) tl.textContent = t === 'dark' ? 'Light mode' : 'Dark mode'; }
    if (save) { try { localStorage.setItem('sgl-theme', t); } catch (e) {} }
  }
  var tg = document.querySelector('.tg');
  if (tg) {
    setTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);
    tg.addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* ---------- menu (phones): the header links fold into one button in the corner ---------- */
  (function () {
    var mb = document.querySelector('.mb'); if (!mb) return;
    var head = mb.parentNode;
    function set(open) { head.classList.toggle('open', open); mb.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    mb.addEventListener('click', function (e) { e.stopPropagation(); set(!head.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (head.classList.contains('open') && !e.target.closest('.nav')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('pageshow', function () { set(false); });
  })();

  /* ---------- touch press feedback: phones have no hover, so a finger down gets the same lift ---------- */
  (function () {
    var SEL = '.mb,.st-b,.st-tabs a,.st-sw button,.dv-row,.dv-back,.dv-name.multi,.dv-menu button,.dv-step,.dv-seg button,.dv-today,.brand,.q-who,.q-text,.q-nav button,.mosaic a,.au,.fr,.row,.btn,.plink,.info,.nav a,.tg,.crumb a,.vt,.letters button', cur = null, sx = 0, sy = 0, t = 0;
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
    if (a.img) return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="assets/portraits/' + a.img + (a.rd ? '-r' : '') + '.png?v=202612032345" alt="Portrait of ' + esc(a.name) + '" loading="lazy">';
    var ini = a.name.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean);
    var t = (ini[0] ? ini[0][0] : '') + (ini.length > 1 ? ini[ini.length - 1][0] : '');
    return '<span class="mono" aria-hidden="true">' + esc(t.toUpperCase()) + '</span>';
  }
  var FMT = { pdf: 'PDF', epub: 'EPUB', mobi: 'Kindle', zip: 'ZIP' };
  function ext(n) { var m = /\.([A-Za-z0-9]+)$/.exec(n); return m ? m[1].toLowerCase() : ''; }
  function fmt(n) { var e = ext(n); return FMT[e] || e.toUpperCase(); }
  function size(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function titleCase(s) { return s.toLowerCase().replace(/(^|[\s\-(])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); }
  /* ---------- titles: turn the archive's file names into readable book and sermon titles ---------- */
  var BOOKS = { gen: 'Genesis', exo: 'Exodus', lev: 'Leviticus', num: 'Numbers', deu: 'Deuteronomy', jos: 'Joshua', jdg: 'Judges', rut: 'Ruth', '1sa': '1 Samuel', '2sa': '2 Samuel', '1ki': '1 Kings', '2ki': '2 Kings', '1ch': '1 Chronicles', '2ch': '2 Chronicles', ezr: 'Ezra', neh: 'Nehemiah', est: 'Esther', job: 'Job', psa: 'Psalm', pro: 'Proverbs', ecc: 'Ecclesiastes', sng: 'Song of Solomon', isa: 'Isaiah', jer: 'Jeremiah', lam: 'Lamentations', eze: 'Ezekiel', dan: 'Daniel', hos: 'Hosea', joe: 'Joel', amo: 'Amos', oba: 'Obadiah', jon: 'Jonah', mic: 'Micah', nah: 'Nahum', hab: 'Habakkuk', zep: 'Zephaniah', hag: 'Haggai', zec: 'Zechariah', mal: 'Malachi', mat: 'Matthew', mar: 'Mark', luk: 'Luke', joh: 'John', act: 'Acts', acts: 'Acts', rom: 'Romans', '1co': '1 Corinthians', '2co': '2 Corinthians', gal: 'Galatians', eph: 'Ephesians', php: 'Philippians', col: 'Colossians', '1th': '1 Thessalonians', '2th': '2 Thessalonians', '1ti': '1 Timothy', '2ti': '2 Timothy', tit: 'Titus', phm: 'Philemon', heb: 'Hebrews', jam: 'James', jas: 'James', '1pe': '1 Peter', '2pe': '2 Peter', '1jo': '1 John', '2jo': '2 John', '3jo': '3 John', jud: 'Jude', rev: 'Revelation' };
  var SMALL = { a: 1, an: 1, the: 1, and: 1, but: 1, or: 1, nor: 1, of: 1, 'in': 1, on: 1, at: 1, to: 1, 'for': 1, by: 1, 'with': 1, from: 1, as: 1 };
  var KEEP = { KJV: 1, NT: 1, OT: 1, MTP: 1, DD: 1, II: 1, III: 1, IV: 1, VI: 1, VII: 1, VIII: 1, IX: 1, XI: 1, XII: 1 };
  function tidyCaps(t) {
    // shouting words become ordinary ones; roman numerals and a few abbreviations stay
    return t.replace(/\bBK\b/g, 'Book').replace(/\bPT\b/g, 'Part').replace(/\b[A-Z][A-Z']+\b/g, function (w, i) {
      if (KEEP[w]) return w;
      if (SMALL[w.toLowerCase()]) return i > 0 ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase();
      if (w.length === 2) return w;
      return w.charAt(0) + w.slice(1).toLowerCase();
    });
  }
  function initialsMatch(tok, a) {
    // "AB", "JCP", "CHS", "MHry": starts with the first name's initial and its last capital is the surname's initial
    if (!/^[A-Z]{2,4}[a-z]{0,2}$/.test(tok)) return false;
    var w = a.name.replace(/[^A-Za-z' ]/g, '').split(/\s+/).filter(Boolean); if (w.length < 2) return false;
    var caps = tok.replace(/[^A-Z]/g, '');
    return caps.charAt(0) === w[0].charAt(0).toUpperCase() && caps.charAt(caps.length - 1) === w[w.length - 1].replace(/^M'/, 'M').charAt(0).toUpperCase();
  }
  var BOOKNAMES = (function () { var o = { psalms: 1, song: 1 }; Object.keys(BOOKS).forEach(function (k) { o[BOOKS[k].toLowerCase()] = 1; }); return o; })();
  function surnames(a) {
    var out = [], add = function (s) { var w = s.replace(/[^A-Za-z' ]/g, '').split(/\s+/).filter(Boolean); if (w.length > 1) out.push(w[w.length - 1].toLowerCase()); };
    add(a.name); add(a.id); return out;
  }
  function stripAuthor(t, a) {
    var sn = surnames(a), m, i;
    // "... - Archibald Brown", "... - E. W. Bullinger, D.D": a trailing credit that names the author
    m = /^(.*\S) - ([^-]{3,40})$/.exec(t);
    if (m && !/\d/.test(m[2])) for (i = 0; i < sn.length; i++) if (m[2].toLowerCase().indexOf(sn[i]) >= 0) { t = m[1]; break; }
    // "Keach-An Exposition", "Coles - A Practical", "Moorish, George - A New": a leading surname label
    m = /^([A-Za-z']+)(?:, [A-Za-z. ]+)? ?- ?(\S.{3,})$/.exec(t);
    if (m && sn.indexOf(m[1].toLowerCase()) >= 0) t = m[2];
    m = /^(Index)[ -]+([A-Za-z']+)$/.exec(t);
    if (m && sn.indexOf(m[2].toLowerCase()) >= 0) t = m[1];
    var nm = [a.name, a.id, a.name.replace(/\./g, '')];
    for (var i = 0; i < nm.length; i++) {
      var suf = ' - ' + nm[i].toLowerCase(), pre = nm[i].toLowerCase();
      if (t.length > suf.length && t.slice(-suf.length).toLowerCase() === suf) t = t.slice(0, -suf.length);
      if (t.length > pre.length + 3 && t.slice(0, pre.length).toLowerCase() === pre && /[ -]/.test(t.charAt(pre.length))) t = t.slice(pre.length + 1).replace(/^[ -]+/, '');
    }
    return t;
  }
  function fileTitle(n, a) {
    var t = n.replace(/\.[A-Za-z0-9]+$/, '');
    t = t.replace(/([A-Za-z])_(s|t|ll|re|ve|d|m)\b/g, "$1'$2").replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/[ -]*\d{8,}$/, '').replace(/ ?- ?$/, '').trim();          // catalogue numbers stuck on the end
    // sermons filed by text: "rom 06v01-04 Title" -> "Romans 6:1-4 . Title"
    var s = /^([1-3]?[A-Za-z]{2,4}) (\d{1,3})(?:v(\d{1,3})(?:-(\d{1,3}))?)? +(\S.*)$/i.exec(t);
    if (s && BOOKS[s[1].toLowerCase()]) {
      var ref = BOOKS[s[1].toLowerCase()] + ' ' + (+s[2]) + (s[3] ? ':' + (+s[3]) + (s[4] ? '–' + (+s[4]) : '') : '');
      return ref + ' · ' + stripAuthor(s[5].trim(), a).replace(/ ?- ?$/, '').trim();
    }
    var m = /^(\S+) (.+)$/.exec(t);
    if (m && initialsMatch(m[1], a)) t = m[2];
    t = stripAuthor(t, a);
    // shelf-order numbers in front of a Bible book: "20 Proverbs", "16 - 2 Timothy"
    m = /^\d{1,2} (?:- )?((?:[1-3] )?[A-Za-z]+)\b(.*)$/.exec(t);
    if (m && BOOKNAMES[m[1].toLowerCase()]) t = m[1] + m[2];
    if (t.indexOf(' ') < 0 && /-.*-/.test(t)) t = t.replace(/-/g, ' ');                 // Hyphens-used-as-spaces
    t = t.replace(/\b(Volume|Vol|Part|Book)\.?(\d)/gi, '$1 $2').replace(/\b(Volume|Vol|Part|Book) 0+(\d)/gi, '$1 $2').replace(/ copy$/i, '');
    t = tidyCaps(t);
    m = /^(.*?),? (The|A|An)$/.exec(t);
    if (m && m[1].length > 2) t = m[2] + ' ' + m[1];
    t = t.replace(/\s+/g, ' ').replace(/ ?- ?$/, '').trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function dirTitle(n, a) {
    if (/for your ereader|ipad epubs/i.test(n)) return 'E-reader editions';
    var m = /^\d+_(.+)$/.exec(n);
    if (m) return titleCase(m[1].replace(/_/g, ' '));
    var t = n.replace(/_/g, ' ').replace(/\s+/g, ' ').trim(), p = /^(\S+) (.+)$/.exec(t);
    if (a && p && initialsMatch(p[1], a)) t = p[2];
    if (a) t = stripAuthor(t, a);
    t = tidyCaps(t);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  var coll = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  var I = {
    star: '<svg class="i-add" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.6" stroke="currentColor" stroke-width="1.5"/><path d="M10 6.6v6.8M6.6 10h6.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><svg class="i-in" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.4" fill="currentColor"/><path d="m6.4 10.2 2.4 2.4 4.8-5" stroke="var(--bg)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    folder: '<svg class="ico fo" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h3.6l1.7 1.9H16a1.5 1.5 0 0 1 1.5 1.5v7.1A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    file: '<svg class="ico fi" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5.5 2.75h6l3.5 3.6v9.4a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5V4.25a1.5 1.5 0 0 1 1.5-1.5z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11.5 2.75v3.6H15" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    zip: '<svg class="ico zi" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 6.5h14v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.500z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M2.25 3.5h15.500v3H2.250z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 10h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    info: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.6"/><path d="M10 9.200v4.600" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="6.300" r="1.100" fill="currentColor"/></svg>',
    dl: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2.5v9m0 0L5.5 8M9 11.5 12.5 8M3 14.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- shared ordering: well-known names first, then everyone else A\u2013Z ---------- */
  var page = document.body.getAttribute('data-page');
  /* ---------- PDFs open in the site's own reader (remembers your page, keeps bookmarks) ----------
     Only once the file host has been seen to allow it; until then links open the PDF as before. */
  (function () {
    var ok = false;
    try { var f = (localStorage.getItem('sgl-cors') || '').split(':'); ok = f[0] === '1'; var age = Date.now() - (+f[1] || 0);
      if (!f[0] || (f[0] === '0' && age > 6 * 3600e3) || (f[0] === '1' && age > 7 * 864e5)) probe(); } catch (e) {}
    function probe() {
      if (!window.fetch) return;
      var a = null, rel = '';
      for (var i = 0; i < A.length && !rel; i++) for (var j = 0; j < A[i].files.length; j++) { var fl = A[i].files[j]; if (ext(fl[0]) === 'pdf' && fl[1] > 2048 && fl[1] < 2e6) { a = A[i]; rel = fl[0]; break; } }
      if (!rel) return;
      fetch(fileUrl(a, rel), { method: 'HEAD', mode: 'cors', cache: 'no-store' })
        .then(function (r) { if (r.ok) { ok = true; try { localStorage.setItem('sgl-cors', '1:' + Date.now()); } catch (e) {} } })
        .catch(function () { try { localStorage.setItem('sgl-cors', '0:' + Date.now()); } catch (e) {} });
    }
    document.addEventListener('click', function (e) {
      if (!ok || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (e.target.closest && e.target.closest('[data-sv],[data-hx]')) return;   // the + or ×, not the book
      var l = e.target.closest ? e.target.closest('a[href]') : null; if (!l) return;
      var href = l.getAttribute('href') || ''; if (href.indexOf(BASE) !== 0) return;
      var hp = href.slice(BASE.length).split('#'), path = hp[0].split('/').map(function (x) { try { return decodeURIComponent(x); } catch (er) { return x; } }).join('/');
      if (ext(path) !== 'pdf') return;
      var au = byId[path.split('/')[0]], n = path.split('/').pop(), pm = /page=(\d+)/.exec(hp[1] || '');
      e.preventDefault();
      location.href = 'reader.html?f=' + encodeURIComponent(path) + (pm ? '&p=' + pm[1] : '') + '&t=' + encodeURIComponent(au ? fileTitle(n, au) : n.replace(/\.pdf$/i, ''));
    }, true);
  })();
  /* ---------- personal library: + puts a book in Up next (synced when signed in) ---------- */
  function svCell(path) {
    var on = !!(window.SGLRead && window.SGLRead.inUpNext(path));
    return '<span class="dl sv' + (on ? ' on' : '') + '" data-sv="' + esc(path) + '" role="button" aria-pressed="' + on + '" aria-label="' + (on ? 'Remove from Up next' : 'Add to Up next') + '" title="' + (on ? 'In Up next' : 'Add to Up next') + '">' + I.star + '</span>';
  }
  document.addEventListener('click', function (e) {
    var sa = e.target.closest ? e.target.closest('.flt-add,[data-shelf-del]') : null;
    if (sa && window.SGLRead) {
      e.preventDefault(); e.stopPropagation();
      if (sa.classList.contains('flt-add')) { window.SGLRead.addShelf(); setTimeout(function () { var l = document.querySelectorAll('.flt-in'); if (l.length) l[l.length - 1].scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); }
      else window.SGLRead.deleteShelf(sa.getAttribute('data-shelf-del'));
      return;
    }
    var lx = e.target.closest ? e.target.closest('[data-lx],[data-ldel],.ln-new') : null;
    if (lx && window.SGLRead) {
      e.preventDefault(); e.stopPropagation();
      if (lx.hasAttribute('data-lx')) window.SGLRead.setInList(location.hash.split('/')[1], lx.getAttribute('data-lx'), false);
      else if (lx.hasAttribute('data-ldel')) {
        // first tap asks, second tap (within 4s) deletes
        if (!lx.classList.contains('sure')) { lx.classList.add('sure'); lx.dataset.lbl = lx.innerHTML; lx.innerHTML = 'Delete list?'; clearTimeout(lx._t); lx._t = setTimeout(function () { lx.classList.remove('sure'); lx.innerHTML = lx.dataset.lbl; }, 4000); }
        else { window.SGLRead.deleteStack(lx.getAttribute('data-ldel')); location.hash = '#lists'; }
      }
      else {
        // + New list: a name field right where the lists are
        var sec = lx.closest('.sv-sec'), f = sec.querySelector('.ln-form');
        if (!f) { sec.insertAdjacentHTML('beforeend', '<form class="ln-form"><input name="n" placeholder="Name the list" maxlength="60" enterkeyhint="done" aria-label="New list name"><button type="submit">Add</button></form>'); f = sec.querySelector('.ln-form'); }
        f.n.focus();
      }
      return;
    }
    var un = e.target.closest ? e.target.closest('[data-un],[data-ds],[data-del]') : null;
    if (un && window.SGLRead) {
      e.preventDefault(); e.stopPropagation();
      if (un.hasAttribute('data-un')) window.SGLRead.unstack(un.getAttribute('data-un'));
      else { window.SGLRead.deleteStack(un.getAttribute('data-ds') || un.getAttribute('data-del')); if (un.hasAttribute('data-del')) location.hash = '#saved'; }
      return;
    }
    var hx = e.target.closest ? e.target.closest('[data-hx]') : null;
    if (hx && window.SGLRead) { e.preventDefault(); e.stopPropagation(); window.SGLRead.hide(hx.getAttribute('data-hx')); return; }
    var b = e.target.closest ? e.target.closest('[data-sv]') : null; if (!b || !window.SGLRead) return;
    e.preventDefault(); e.stopPropagation();
    var path = b.getAttribute('data-sv'), au = byId[path.split('/')[0]], n = path.split('/').pop();
    var on = window.SGLRead.toggleUpNext(path, { t: au ? fileTitle(n, au) : n.replace(/\.pdf$/i, ''), a: au ? au.name : path.split('/')[0] });
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from Up next' : 'Add to Up next'); b.title = on ? 'In Up next' : 'Add to Up next';
  }, true);
  var SV_SHOW = { hist: 40, lists: false };
  var PIN_I = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M12.6 2.8 17.2 7.4l-1.6.6-3 3 .1 3.2-1.3 1.3-3.3-3.3-3.8 3.8M7.4 9.1 4.1 5.8 5.4 4.5l3.2.1 3-3z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  function pinBtn(l) { return '<button type="button" class="ln-pin' + (l.pin ? ' on' : '') + '" data-pin="' + l.id + '" aria-pressed="' + l.pin + '" aria-label="' + (l.pin ? 'Unpin from Saved' : 'Pin to Saved') + '" title="' + (l.pin ? 'Pinned to Saved' : 'Pin to Saved') + '">' + PIN_I + '</button>'; }   // how much of History/Finished and Lists is open
  function savedHtml(view) {
    var R = window.SGLRead; if (!R) return '';
    var sv = R.saved();
    function ago(t) {
      if (!t) return '';
      var d0 = new Date(); d0.setHours(0, 0, 0, 0);
      var days = Math.floor((d0.getTime() - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
      if (days <= 0) return 'today'; if (days === 1) return 'yesterday'; if (days < 7) return days + ' days ago';
      return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(t).getFullYear() === d0.getFullYear() ? undefined : 'numeric' });
    }
    function done(r) { return r.done === true || (r.done !== false && r.n && r.p >= r.n - 1); }
    // one book on a shelf: first page as the cover, author portrait, bookmark count, progress
    function card(r, kind) {
      var href = BASE + enc(r.path), au = byId[r.path.split('/')[0]], cov = R.cover(r.path), t = r.t || r.path.split('/').pop();
      var pct = r.p && r.n && !done(r) ? Math.max(2, Math.round(100 * r.p / r.n)) : 0;   // finished books need no bar
      return '<div class="bk" data-p="' + esc(r.path) + '">' +
        (kind === 'none' ? '' : '<button type="button" class="bk-x" data-' + kind + '="' + esc(r.path) + '" aria-label="' + (kind === 'un' ? 'Take out of this collection' : kind === 'lx' ? 'Take off this list' : 'Remove from Saved') + '">×</button>') +
        '<a class="bk-c" href="' + href + '" data-cover="' + esc(r.path) + '" aria-label="' + esc(t) + '" title="' + esc(t) + '">' +
          (cov ? '<img class="bk-img" src="' + cov + '" alt="">' : '<span class="bk-ph"><b>' + esc(t) + '</b></span>') +
          (au ? '<span class="bk-au">' + portrait(au) + '</span>' : '') +
          (r.bm && r.bm.length ? '<span class="bk-bm" title="' + r.bm.length + ' bookmarked page' + (r.bm.length > 1 ? 's' : '') + '"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 20 20"><path d="M5 2.5h10V18l-5-3.4L5 18z" fill="currentColor"/></svg>' + r.bm.length + '</span>' : '') +
        '</a>' +
        '<span class="bk-pr' + (pct ? '' : ' none') + '"><i style="width:' + pct + '%"></i></span>' +
        '<a class="bk-t" href="' + href + '"><b>' + esc(t) + '</b><span>' + (done(r) ? 'Completed' : r.p ? 'p. ' + r.p + (r.n ? ' of ' + r.n : '') : esc(r.a || '')) + '</span></a>' +
      '</div>';
    }
    function rack(title, list, kind, head, key) {
      if (!list.length) return '';
      return '<section class="rack' + (title ? '' : ' bare') + '"' + (key ? ' data-rack="' + key + '"' : '') + '><div class="rack-h">' + (title ? '<h2>' + (head || '') + esc(title) + ' <small>' + list.length + '</small></h2>' : '<span class="rack-sp"></span>') +
        '</div>' +
        '<div class="row-s">' + list.map(function (r) { return r.stack ? stackCard(r) : card(r, kind); }).join('') + '</div></section>';
    }
    // a History row: the book's cover, title, author, how far in, and an × to take it off the list
    function hrow(r) {
      var href = BASE + enc(r.path), cov = R.cover(r.path), t = r.t || r.path.split('/').pop();
      var pct = r.n ? Math.max(2, Math.round(100 * r.p / r.n)) : 0, fin = done(r);
      return '<div class="hr"><a class="hr-a" href="' + href + '">' +
          '<span class="hr-c" data-cover="' + esc(r.path) + '">' + (cov ? '<img class="bk-img" src="' + cov + '" alt="">' : '<span class="bk-ph"><b>' + esc(t) + '</b></span>') + '</span>' +
          '<span class="hr-b"><b>' + esc(t) + '</b><span class="hr-m">' + esc(r.a || r.path.split('/')[0]) + ' · ' + (fin ? 'Finished' : 'p. ' + r.p + (r.n ? ' of ' + r.n : '')) + '</span>' +
          (fin ? '' : '<span class="nr-bar"><i style="width:' + pct + '%"></i></span>') + '</span></a>' +
        '<button type="button" class="hr-x" data-hx="' + esc(r.path) + '" aria-label="Remove ' + esc(t) + ' from History">×</button></div>';
    }
    // History grouped by when you last read: Today, Yesterday, This week, Earlier
    function histHtml(list) {
      var more = list.length - SV_SHOW.hist; list = list.slice(0, SV_SHOW.hist);
      var d0 = new Date(); d0.setHours(0, 0, 0, 0); var t0 = d0.getTime(), groups = [['Today', []], ['Yesterday', []], ['This week', []], ['Earlier', []]];
      list.forEach(function (r) { var a = r.at || 0, g = a >= t0 ? 0 : a >= t0 - 864e5 ? 1 : a >= t0 - 6 * 864e5 ? 2 : 3; groups[g][1].push(r); });
      return groups.filter(function (g) { return g[1].length; }).map(function (g) { return '<section class="hg"><h2 class="sv-lab">' + g[0] + '</h2>' + g[1].map(hrow).join('') + '</section>'; }).join('') +
        (more > 0 ? '<button type="button" class="sv-showmore" data-more="hist">Show ' + Math.min(more, 40) + ' more <small>of ' + more + '</small></button>' : '');
    }
    // a stack: up to four covers in a 2×2 tile, like a folder on the iPhone
    function stackCard(st) {
      var minis = st.books.slice(0, 4).map(function (r) { var c = R.cover(r.path); return c ? '<img src="' + c + '" alt="">' : '<span data-mini="' + esc(r.path) + '"></span>'; }).join('');
      return '<div class="bk stk" data-p="stack:' + st.id + '">' +
        '<button type="button" class="bk-x" data-ds="' + st.id + '" aria-label="Split ' + esc(st.name) + '">×</button>' +
        '<a class="bk-c stk-c" href="library.html#collection/' + st.id + '" data-stack="' + st.id + '" aria-label="' + esc(st.name) + '"><span class="stk-g">' + minis + '</span><span class="stk-n">' + esc(st.name) + '</span></a>' +
        '<span class="bk-pr none"><i></i></span>' +
        '<a class="bk-t" href="library.html#collection/' + st.id + '"><b>' + esc(st.name) + '</b><span>' + st.books.length + (st.books.length === 1 ? ' book' : ' books') + '</span></a>' +
        // in Edit mode the name turns into a field you can type in
        '<input class="stk-in" data-rename="' + st.id + '" value="' + esc(st.name) + '" aria-label="Name of this collection" maxlength="60" enterkeyhint="done"></div>';
    }
    var hist = R.history();
    // Saved is the shelf you read from; finished books move to their own Completed page
    var shelf = sv.filter(function (r) { return !done(r); });
    var seen = {}, completed = sv.concat(hist).filter(function (r) { if (!done(r) || seen[r.path]) return false; seen[r.path] = 1; return true; })
      .sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
    // shelf items: stacks and the books not in a stack, in your order
    var live = {}; R.stacks().forEach(function (g) { live[g.id] = { id: g.id, name: g.name, o: g.o, sh: g.sh, at: g.at, stack: true, books: [] }; });   // sh: which shelf it sits on
    var items = [];
    shelf.forEach(function (r) { if (r.g && live[r.g]) live[r.g].books.push(r); else items.push(r); });
    Object.keys(live).forEach(function (k) { if (live[k].books.length) items.push(live[k]); });
    items.sort(function (x, y) {
      var xo = typeof x.o === 'number' && x.o >= 0, yo = typeof y.o === 'number' && y.o >= 0;
      if (xo && yo) return x.o - y.o; if (xo !== yo) return xo ? 1 : -1;
      return (y.savedAt || y.at || 0) - (x.savedAt || x.at || 0);
    });
    // Finished and History open from the Saved page, with a breadcrumb back
    function sub(name, n) { return '<nav class="crumb sv-crumb sv-sub" aria-label="Breadcrumb"><a href="library.html#saved">Saved</a><i>/</i><span>' + name + '</span>' + (n ? '<small class="sv-n">' + n + (n === 1 ? ' book' : ' books') + '</small>' : '') + '</nav>'; }
    if (view && view.indexOf('list:') === 0) {
      var L = (R.lists ? R.lists() : []).filter(function (l) { return l.id === view.slice(5); })[0];
      var cr = '<nav class="crumb sv-crumb" aria-label="Breadcrumb"><a href="library.html#saved">Saved</a><i>/</i><a href="library.html#lists">Lists</a><i>/</i>';
      if (!L) return '<div class="sv-sub">' + cr + '<span>List</span></nav></div><p class="sv-empty">This list is gone.</p>';
      var recs = L.items.map(function (x) { var r = R.get(x.path) || {}; return { path: x.path, t: x.t || r.t, a: x.a || r.a, p: r.p, n: r.n, done: r.done, at: r.at, bm: r.bm || [] }; });
      return '<div class="sv-bar sv-sub">' + cr + '<input class="sv-name" data-list="' + L.id + '" value="' + esc(L.name) + '" aria-label="List name" maxlength="60" enterkeyhint="done"></nav>' +
          '<button type="button" class="sv-del" data-ldel="' + L.id + '" aria-label="Delete this list" title="Delete list"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none"><path d="M3.5 5.5h13M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M5.5 5.5l.7 10.1A1.5 1.5 0 0 0 7.7 17h4.6a1.5 1.5 0 0 0 1.5-1.4l.7-10.1M8.5 8.5v5.5M11.5 8.5v5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="sv-edit" aria-pressed="false">Edit</button></div>' +
        (recs.length ? '<div class="shelf-grid">' + recs.map(function (r) { return card(r, 'lx'); }).join('') + '</div>' : '<p class="sv-empty">Hold any book in the Library (or right-click it) and tick this list to add it.</p>');
    }
    if (view === 'reading') {
      var rd = hist.filter(function (r) { return !done(r) && !r.later; });
      return sub('Reading', rd.length) + (rd.length ? '<div class="hl">' + histHtml(rd) + '</div>' : '<p class="sv-empty">Books you\u2019ve started and not finished show here.</p>');
    }
    if (view === 'lists') {
      var AL = R.lists ? R.lists() : [];
      return sub('Lists') + '<section class="sv-sec sv-lists sv-all"><div class="sv-lab-row"><h2 class="sv-lab">' + AL.length + (AL.length === 1 ? ' list' : ' lists') + '</h2><button type="button" class="ln-new">+ New list</button></div>' +
        (AL.length ? '<div class="ln-l ln-grid">' + AL.map(lrow).join('') + '</div>' : '<p class="sv-empty">Hold any book (or right-click it) to put it on a list.</p>') + '</section>';
    }
    if (view === 'history') {
      return sub('History', hist.length) + (hist.length ? '<div class="hl">' + histHtml(hist) + '</div>' : '<p class="sv-empty">Books you read will be listed here, newest first.</p>');
    }
    if (view === 'completed') {
      return sub('Finished', completed.length) + (completed.length ? '<div class="hl">' + histHtml(completed) + '</div>'
          : '<p class="sv-empty">Books you finish, or mark as completed in the reader’s ⋯ menu, will be kept here.</p>');
    }
    // in progress: books you've opened and are partway through, most recent first (saved or not)
    var reading = hist.filter(function (r) { return !done(r) && !r.later; });
    var inHist = {}; reading.forEach(function (r) { inHist[r.path] = 1; });
    // Up next: starred books you haven't started
    var upnext = sv.filter(function (r) { return !inHist[r.path] && !done(r); });
    function ago2(t) { var a = ago(t); return a ? a.charAt(0).toUpperCase() + a.slice(1) : ''; }
    function cov(r, cls) {
      var c = R.cover(r.path), t = r.t || r.path.split('/').pop();
      return '<span class="' + cls + '" data-cover="' + esc(r.path) + '">' + (c ? '<img class="bk-img" src="' + c + '" alt="">' : '<span class="bk-ph"><b>' + esc(t) + '</b></span>') + '</span>';
    }
    // the book you're reading: big and first, one tap to carry on
    function hero(r) {
      var href = BASE + enc(r.path), au = byId[r.path.split('/')[0]], t = r.t || r.path.split('/').pop();
      var pct = r.n ? Math.max(2, Math.round(100 * r.p / r.n)) : 0;
      return '<section class="hero-b" data-book="' + esc(r.path) + '">' + '<a class="hb-c" href="' + href + '" aria-label="' + esc(t) + '">' + cov(r, 'hb-cv') + (au ? '<span class="hb-au">' + portrait(au) + '</span>' : '') + '</a>' +
        '<div class="hb-b"><b>' + esc(t) + '</b><span class="hb-a">' + esc(r.a || (au ? au.name : '')) + ' · ' + ago2(r.at).toLowerCase() + '</span>' +
          '<span class="hb-p"><span class="nr-bar"><i style="width:' + pct + '%"></i></span><small>' + pct + '%</small></span>' +
          '<a class="hb-go" href="' + href + '">Continue at p. ' + r.p + '</a></div></section>';
    }
    function also(r) {
      var href = BASE + enc(r.path), au = byId[r.path.split('/')[0]], t = r.t || r.path.split('/').pop();
      return '<a class="ar" href="' + href + '" data-book="' + esc(r.path) + '">' + (au ? '<span class="nr-p">' + portrait(au) + '</span>' : '') + '<span class="ar-t"><b>' + esc(t) + '</b> · p. ' + r.p + '</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
    }
    // a list: up to three covers fanned, its name and how many books
    function lrow(l) {
      var fan = l.items.slice(-3).map(function (x, k) { return '<span class="ln-f" style="left:' + (k * 15) + 'px;transform:rotate(' + ((k - 1) * 4) + 'deg)">' + cov(x, 'ln-cv') + '</span>'; }).join('') || '<span class="ln-f ln-e"></span>';
      return '<a class="ln" href="library.html#list/' + l.id + '"><span class="ln-fan">' + fan + '</span><span class="ln-b"><b>' + esc(l.name) + '</b><span>' + l.items.length + (l.items.length === 1 ? ' book' : ' books') + '</span></span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
    }
    var chev = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var LS = R.lists ? R.lists() : [], ALSO = 2;
    // Saved shows the two lists you used last: read a book on it, or changed it
    var LSH = LS.slice().sort(function (x, y) { return (y.used || 0) - (x.used || 0); }).slice(0, 2);
    return '<div class="sv-first">' + (reading.length ? hero(reading[0]) : '') +
      (reading.length > 1 ? '<section class="sv-sec sv-also"><div class="sv-lab-row"><h2 class="sv-lab">Also reading</h2>' +
          (reading.length > 1 + ALSO ? '<a class="sv-more" href="library.html#reading">' + (reading.length - 1 - ALSO) + ' more \u203a</a>' : '') + '</div>' + reading.slice(1, 1 + ALSO).map(also).join('') + '</section>' : '') +
      '<section class="sv-sec"><div class="sv-lab-row"><h2 class="sv-lab">Up next</h2>' + (upnext.length ? '<span class="sv-cnt">' + upnext.length + (upnext.length === 1 ? ' book' : ' books') + '</span><span class="un-nav"><button type="button" data-dir="-1" aria-label="Scroll left"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m10 3-5 5 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" data-dir="1" aria-label="Scroll right"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></span><button type="button" class="sv-edit" aria-pressed="false">Edit</button>' : '') + '</div>' +
        (upnext.length ? '<div class="un-g row-s">' + upnext.map(function (r) { return card(r, 'sv'); }).join('') + '</div>'
          : '<p class="sv-empty">Tap + beside any book in the Library, or hold any book, to line it up here.</p>') + '</section>' +
      '<button type="button" class="sv-down" aria-label="Scroll to your lists"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="m6 9 5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<section class="sv-sec sv-lists"><div class="sv-lab-row"><h2 class="sv-lab">Lists</h2><button type="button" class="ln-new">+ New list</button></div>' +
        (LS.length ? '<div class="ln-l">' + LSH.map(lrow).join('') + '</div>' +
          (LS.length > LSH.length ? '<a class="sv-showmore" href="library.html#lists">Show all ' + LS.length + ' lists \u203a</a>' : '') : '<p class="sv-empty">Hold any book (or right-click it) to put it on a list.</p>') + '</section>' +
      '<nav class="sv-links">' +
        '<a href="library.html#completed"><svg class="lk-i" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.6" stroke="currentColor" stroke-width="1.5"/><path d="m6.8 10.2 2.2 2.2 4.2-4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Finished</span>' + chev + '</a>' +
        '<a href="library.html#history"><svg class="lk-i" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.6" stroke="currentColor" stroke-width="1.5"/><path d="M10 6v4.2l2.8 1.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>History</span>' + chev + '</a>' +
      '</nav>';
  }
  document.addEventListener('submit', function (e) {
    if (!e.target.classList || !e.target.classList.contains('ln-form') || !window.SGLRead) return;
    e.preventDefault(); var v = e.target.n.value.trim(); if (v) window.SGLRead.newList(v);
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.classList || !window.SGLRead) return;
    if (t.classList.contains('flt-in')) { window.SGLRead.renameShelf(t.getAttribute('data-shelf-name'), t.value); return; }
    if (t.classList.contains('stk-in')) window.SGLRead.renameStack(t.getAttribute('data-rename'), t.value);
    else if (t.classList.contains('sv-name')) window.SGLRead.renameStack(location.hash.split('/')[1], t.value);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList && (e.target.classList.contains('sv-name') || e.target.classList.contains('stk-in') || e.target.classList.contains('flt-in'))) e.target.blur(); });
  document.addEventListener('click', function (e) {
    var ed = e.target.closest ? e.target.closest('.sv-edit') : null;
    if (ed) { var on = ed.getAttribute('aria-pressed') !== 'true'; ed.setAttribute('aria-pressed', on); ed.textContent = on ? 'Done' : 'Edit'; document.getElementById('main').classList.toggle('editing', on); ledges(); return; }
    var pn = e.target.closest ? e.target.closest('[data-pin]') : null;
    if (pn && window.SGLRead) { e.preventDefault(); var pid = pn.getAttribute('data-pin'), was = pn.classList.contains('on'); window.SGLRead.setPin(pid, !was); pn.classList.toggle('on', !was); pn.setAttribute('aria-pressed', !was); pn.setAttribute('aria-label', was ? 'Pin to Saved' : 'Unpin from Saved'); pn.title = was ? 'Pin to Saved' : 'Pinned to Saved'; return; }
    var sm = e.target.closest ? e.target.closest('.sv-showmore') : null;
    if (sm) { if (sm.getAttribute('data-more') === 'hist') SV_SHOW.hist += 40; else SV_SHOW.lists = !SV_SHOW.lists; var m = document.getElementById('main'); m.innerHTML = savedHtml(location.hash === '#completed' || location.hash === '#history' || location.hash === '#lists' || location.hash === '#reading' ? location.hash.slice(1) : ''); fillCovers(); unNav(); return; }
    var un = e.target.closest ? e.target.closest('.un-nav button') : null;
    if (un) { var ur = un.closest('.sv-sec').querySelector('.row-s'); ur.scrollBy({ left: +un.getAttribute('data-dir') * ur.clientWidth * 0.9, behavior: 'smooth' }); return; }
    var nb = e.target.closest ? e.target.closest('.rack-nav button') : null;
    if (nb) { var row = nb.closest('.rack').querySelector('.row-s'); row.scrollBy({ left: +nb.getAttribute('data-dir') * row.clientWidth * 0.85, behavior: 'smooth' }); }
  });
  /* ---------- arranging the shelves (Edit mode): hold a cover and drag it anywhere ----------
     Between covers, or onto any shelf, it moves there. Held still over the middle of another
     book or a collection for half a second, it goes into a collection with it. */
  (function () {
    var d = null, timer = 0, hoverT = 0, justDragged = false;
    function editing() { var m = document.getElementById('main'); return !!(m && m.classList.contains('editing')); }
    function startEl(t) {
      if (!editing() || !t.closest) return null;
      var el = t.closest('.flt-row .bk, .row-s .bk'); if (!el || t.closest('.bk-x') || t.closest('input')) return null;
      return el;
    }
    function tx(el) { var m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform || ''); return m ? [+m[1], +m[2]] : [0, 0]; }
    function follow(x, y) {
      var t = tx(d.el), r = d.el.getBoundingClientRect();
      d.el.style.transform = 'translate(' + (x - d.ox - (r.left - t[0])) + 'px,' + (y - d.oy - (r.top - t[1])) + 'px)';
    }
    function begin() {
      if (!d) return;
      d.on = true; d.stack = d.el.classList.contains('stk');
      var r = d.el.getBoundingClientRect(); d.ox = d.x - r.left; d.oy = d.y - r.top;
      d.el.classList.add('drag'); document.body.classList.add('arranging');
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    }
    function setTarget(el) {
      if (d.target === el) return;
      if (d.target) d.target.classList.remove('target');
      d.target = el; if (el) el.classList.add('target');
    }
    function place(x, y) {
      d.lx = x; d.ly = y;
      // which shelf is under the finger (or the nearest one)
      var rows = Array.prototype.slice.call(document.querySelectorAll('.flt-row')), row = null, best = 1e9;
      rows.forEach(function (rw) { var b = rw.getBoundingClientRect(), dy = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0; if (dy < best) { best = dy; row = rw; } });
      if (!row) return follow(x, y);
      var me = d.el, els = Array.prototype.slice.call(row.children).filter(function (c) { return c !== me && c.classList.contains('bk'); });
      // over the middle of a cover: wait a moment, then offer to make a collection
      var over = null;
      els.forEach(function (el) {
        var c = el.querySelector('.bk-c').getBoundingClientRect(), w = c.width * 0.22, h = c.height * 0.18;
        if (x > c.left + w && x < c.right - w && y > c.top + h && y < c.bottom - h) over = el;
      });
      if (over && !d.stack) {
        if (d.hover !== over) { d.hover = over; setTarget(null); clearTimeout(hoverT); hoverT = setTimeout(function () { if (d && d.hover === over) setTarget(over); }, 450); }
        return follow(x, y);
      }
      d.hover = null; clearTimeout(hoverT); setTarget(null);
      // otherwise: slot in before the first cover the finger is ahead of, reading left to right, top to bottom
      var before = null;
      for (var i = 0; i < els.length; i++) {
        var b = els[i].getBoundingClientRect();
        if (y < b.top || (y <= b.bottom && x < b.left + b.width / 2)) { before = els[i]; break; }
      }
      if (me.parentNode !== row || me.nextSibling !== before) row.insertBefore(me, before);
      follow(x, y);
    }
    // keep the page moving when you drag near the top or bottom
    var scrollT = 0;
    function edgeScroll() {
      clearInterval(scrollT);
      scrollT = setInterval(function () {
        if (!d || !d.on) return clearInterval(scrollT);
        var v = d.ly < 70 ? -10 : d.ly > window.innerHeight - 70 ? 10 : 0;
        if (v) { window.scrollBy(0, v); place(d.lx, d.ly); }
      }, 16);
    }
    function end() {
      clearTimeout(timer); clearTimeout(hoverT); clearInterval(scrollT); if (!d) return;
      var was = d.on, el = d.el, tg = d.target; d = null;
      document.body.classList.remove('arranging');
      if (!was) return;
      el.classList.remove('drag'); el.style.transform = '';
      justDragged = true; setTimeout(function () { justDragged = false; }, 350);
      var R = window.SGLRead, me = el.getAttribute('data-p');
      if (tg) {
        tg.classList.remove('target');
        var to = tg.getAttribute('data-p');
        if (to.indexOf('stack:') === 0) R.addToStack(me, to.slice(6)); else R.makeStack(me, to);
        return;
      }
      var layout = {};
      Array.prototype.forEach.call(document.querySelectorAll('.flt-row'), function (rw) {
        layout[rw.getAttribute('data-shelf')] = Array.prototype.filter.call(rw.children, function (c) { return c.classList.contains('bk'); }).map(function (c) { return c.getAttribute('data-p'); });
      });
      R.arrange(layout);
    }
    document.addEventListener('touchstart', function (e) {
      var el = startEl(e.target); if (!el || e.touches.length > 1) return;
      d = { el: el, x: e.touches[0].clientX, y: e.touches[0].clientY, on: false };
      clearTimeout(timer); timer = setTimeout(function () { begin(); edgeScroll(); }, 220);
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!d) return; var t = e.touches[0];
      if (!d.on) { if (Math.abs(t.clientX - d.x) > 8 || Math.abs(t.clientY - d.y) > 8) { clearTimeout(timer); d = null; } return; }
      e.preventDefault(); place(t.clientX, t.clientY);
    }, { passive: false });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    document.addEventListener('mousedown', function (e) {
      var el = startEl(e.target); if (!el || e.button !== 0) return;
      e.preventDefault(); d = { el: el, x: e.clientX, y: e.clientY, on: false, mouse: true };
    });
    document.addEventListener('mousemove', function (e) {
      if (!d || !d.mouse) return;
      if (!d.on) { if (Math.abs(e.clientX - d.x) < 6 && Math.abs(e.clientY - d.y) < 6) return; begin(); edgeScroll(); }
      e.preventDefault(); place(e.clientX, e.clientY);
    });
    document.addEventListener('mouseup', function () { if (d && d.mouse) end(); });
    document.addEventListener('contextmenu', function (e) { if (startEl(e.target)) e.preventDefault(); });
    // while arranging, covers don't open books (so a hold-and-drag never opens one)
    document.addEventListener('click', function (e) {
      if ((justDragged || editing()) && e.target.closest && e.target.closest('.bk a')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  })();
  /* Saved on a phone: the first screen ends at Up next; a small arrow says there's more */
  // in the Home Screen app the page scrolls inside <body>, in Safari it's the window: handle both
  function sc() { return document.documentElement.classList.contains('installed') ? document.body : (document.scrollingElement || document.documentElement); }
  function firstScreen() {
    var f = document.querySelector('.sv-first'); if (!f) return;
    f.style.minHeight = '';
    if (window.innerWidth > 600) return;
    var top = f.getBoundingClientRect().top + sc().scrollTop;
    var h = (window.visualViewport ? window.visualViewport.height : window.innerHeight) - top;
    f.dataset.h = f.offsetHeight < h ? h : 0;
    f.classList.toggle('fills', +f.dataset.h > 0);
    if (+f.dataset.h) { var op = sc().scrollTop <= 8; f.dataset.open = op ? '1' : '0'; f.style.minHeight = op ? h + 'px' : '0px'; }
    // Up next: when every book fits, spread them across the row; otherwise it's a swipe row
    var row = document.querySelector('.un-g.row-s'); if (row) row.classList.toggle('fit', row.children.length <= 4);
    downArrow();
  }
  function downArrow() {
    var b = document.querySelector('.sv-down'); if (!b) return;
    var el = sc();
    b.classList.toggle('gone', el.scrollTop > 24 || el.scrollHeight <= el.clientHeight + 4);
    // the space that keeps Lists off the first screen closes once you scroll, and opens again at the top
    var f = document.querySelector('.sv-first');
    if (f && +f.dataset.h) {
      var open = el.scrollTop <= 8;
      if (open !== (f.dataset.open !== '0')) {
        f.dataset.open = open ? '1' : '0';
        f.style.minHeight = open ? f.dataset.h + 'px' : '0px';
      }
    }
  }
  window.addEventListener('scroll', downArrow, { passive: true });
  document.body.addEventListener('scroll', downArrow, { passive: true });
  window.addEventListener('resize', firstScreen);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sv-down'); if (!b) return;
    var l = document.querySelector('.sv-lists'), el = sc(); if (l) el.scrollTo({ top: l.getBoundingClientRect().top + el.scrollTop - 16, behavior: 'smooth' });
  });
  // a full-width ledge under every row of covers on each shelf
  function ledges() {
    Array.prototype.forEach.call(document.querySelectorAll('.flt-row'), function (rw) {
      Array.prototype.forEach.call(rw.querySelectorAll('.ledge'), function (l) { l.remove(); });
      var ys = {};
      Array.prototype.forEach.call(rw.children, function (c) { if (c.classList.contains('bk') && !c.classList.contains('drag')) ys[c.offsetTop + c.offsetHeight] = 1; });
      Object.keys(ys).forEach(function (y) { var l = document.createElement('span'); l.className = 'ledge'; l.style.top = (+y + 10) + 'px'; rw.appendChild(l); });
    });
  }
  window.addEventListener('resize', function () { if (document.querySelector('.flt-row')) ledges(); });
  function unNav() {
    Array.prototype.forEach.call(document.querySelectorAll('.un-nav'), function (nv) {
      var row = nv.closest('.sv-sec').querySelector('.row-s'), b = nv.querySelectorAll('button'); if (!row) return;
      function upd() { var over = row.scrollWidth > row.clientWidth + 4; nv.classList.toggle('none', !over); b[0].disabled = row.scrollLeft < 4; b[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; }
      if (!row.dataset.nav) { row.dataset.nav = 1; row.addEventListener('scroll', upd, { passive: true }); }
      upd(); setTimeout(upd, 300);
    });
  }
  window.addEventListener('resize', function () { unNav(); });
  function rackArrows() { unNav();
    Array.prototype.forEach.call(document.querySelectorAll('.rack'), function (rk) {
      var row = rk.querySelector('.row-s'), b = rk.querySelectorAll('.rack-nav button'); if (b.length < 2) return;
      function upd() { b[0].disabled = row.scrollLeft < 4; b[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; }
      row.addEventListener('scroll', upd, { passive: true }); upd();
    });
  }
  /* ---------- hold a book (or right-click it): Up next, your lists, Mark as finished ---------- */
  (function () {
    var R = window.SGLRead; if (!R || !R.lists) return;
    var SEL = '.fr[data-f], .bk-c, .bk-t, .hero-b, .ar, .hr-a, .nr, .ln-cv';
    function bookOf(t) {
      var el = t.closest && t.closest(SEL); if (!el) return null;
      var hold = el.closest('[data-book]') || el.closest('[data-cover]') || el.querySelector('[data-cover]');
      var path = hold ? (hold.getAttribute('data-book') || hold.getAttribute('data-cover')) : '';
      if (!path) { var a = el.closest('a[href]'), h = a ? a.getAttribute('href') || '' : ''; if (h.indexOf(BASE) === 0) path = h.slice(BASE.length).split('#')[0].split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }).join('/'); }
      if (!path || ext(path) !== 'pdf') return null;
      return path;
    }
    function info(path) {
      var au = byId[path.split('/')[0]], n = path.split('/').pop(), r = R.get(path) || {};
      return { t: r.t || (au ? fileTitle(n, au) : n.replace(/\.pdf$/i, '')), a: r.a || (au ? au.name : path.split('/')[0]) };
    }
    var bg = document.createElement('div'), sh = document.createElement('div'), cur = '';
    bg.className = 'sh-bg'; bg.hidden = true; sh.className = 'sh'; sh.hidden = true; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Book options');
    document.body.appendChild(bg); document.body.appendChild(sh);
    function paint() {
      var i = info(cur), au = byId[cur.split('/')[0]], c = R.cover(cur), r = R.get(cur) || {};
      var fin = r.done === true || (r.done !== false && r.n && r.p >= r.n - 1), star = R.inUpNext(cur), rdg = R.isReading(cur);
      var box = function (on) { return '<span class="sh-box' + (on ? ' on' : '') + '">' + (on ? '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="m3 7.2 2.6 2.6L11 4.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '') + '</span>'; };
      sh.innerHTML = '<span class="sh-grip" aria-hidden="true"></span>' +
        '<div class="sh-h"><span class="sh-c">' + (c ? '<img src="' + c + '" alt="">' : '<span class="bk-ph"><b>' + esc(i.t) + '</b></span>') + '</span><div><b>' + esc(i.t) + '</b><span>' + (au ? '<span class="nr-p">' + portrait(au) + '</span>' : '') + esc(i.a) + '</span></div></div>' +
        '<button type="button" class="sh-row sh-star' + (star ? ' on' : '') + '" data-sh="star">' + (star ? '<svg class="i-in" aria-hidden="true" width="22" height="22" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8.4" fill="currentColor"/><path d="m6.4 10.2 2.4 2.4 4.8-5" stroke="var(--bg)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<svg class="i-add" aria-hidden="true" width="22" height="22" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.6" stroke="currentColor" stroke-width="1.5"/><path d="M10 6.6v6.8M6.6 10h6.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>') + (star ? 'In Up next' : rdg ? 'Move back to Up next' : 'Add to Up next') + '</button>' +
        '<div class="sh-lab">Add to list</div>' +
        R.lists().map(function (l) { var on = l.items.some(function (x) { return x.path === cur; }); return '<button type="button" class="sh-row sh-ck" data-sh="list" data-id="' + l.id + '">' + box(on) + '<span>' + esc(l.name) + '</span><small>' + l.items.length + '</small></button>'; }).join('') +
        '<form class="sh-new"><input name="n" placeholder="+ New list" maxlength="60" enterkeyhint="done" aria-label="New list name"></form>' +
        '<button type="button" class="sh-row sh-fin" data-sh="fin">' + (fin ? 'Finished · tap to mark as not finished' : 'Mark as finished') + '</button>';
    }
    function open(path) {
      cur = path; paint(); bg.hidden = sh.hidden = false; sh.scrollTop = 0;
      document.documentElement.classList.add('sh-open');
      requestAnimationFrame(function () { bg.classList.add('in'); sh.classList.add('in'); });
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
    }
    function close() {
      bg.classList.remove('in'); sh.classList.remove('in'); sh.style.transform = ''; bg.style.opacity = '';
      document.documentElement.classList.remove('sh-open');
      setTimeout(function () { bg.hidden = sh.hidden = true; }, 220);
    }
    // swipe the sheet down to close it (from the grip, the header, or anywhere once it's scrolled to the top)
    var dg = null;
    sh.addEventListener('touchstart', function (e) {
      if (e.target.closest('input')) return;
      dg = { y: e.touches[0].clientY, t: Date.now(), dy: 0, ok: sh.scrollTop <= 0 };
    }, { passive: true });
    sh.addEventListener('touchmove', function (e) {
      if (!dg || !dg.ok) return;
      var dy = e.touches[0].clientY - dg.y;
      if (dy <= 0) { dg.dy = 0; sh.style.transform = ''; return; }
      e.preventDefault(); dg.dy = dy;
      sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)';
      bg.style.opacity = String(Math.max(0, 1 - dy / sh.offsetHeight));
    }, { passive: false });
    sh.addEventListener('touchend', function () {
      if (!dg) return; var d = dg; dg = null; sh.style.transition = '';
      var fast = d.dy > 30 && d.dy / Math.max(1, Date.now() - d.t) > 0.6;
      if (d.dy > sh.offsetHeight * 0.25 || fast) { justMoved(); close(); }
      else { sh.style.transform = ''; bg.style.opacity = ''; if (d.dy > 6) justMoved(); }
    });
    var moved = false; function justMoved() { moved = true; setTimeout(function () { moved = false; }, 300); }
    sh.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    bg.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sh.hidden) close(); });
    sh.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sh]'); if (!b) return;
      var k = b.getAttribute('data-sh'), i = info(cur);
      if (k === 'star') R.toggleUpNext(cur, i);
      else if (k === 'list') { var id = b.getAttribute('data-id'); R.setInList(id, cur, !R.inList(id, cur), i); }
      else if (k === 'fin') { var r = R.get(cur) || {}, fin = r.done === true || (r.done !== false && r.n && r.p >= r.n - 1); R.save(cur, { t: i.t, a: i.a, p: r.p || 1, n: r.n }); R.setDone(cur, !fin); }
      paint();
    });
    sh.addEventListener('submit', function (e) {
      e.preventDefault(); var v = e.target.n.value.trim(); if (!v) return;
      var id = R.newList(v); R.setInList(id, cur, true, info(cur)); paint();
    });
    // press and hold on a phone
    var t = 0, sx = 0, sy = 0, fired = false;
    document.addEventListener('touchstart', function (e) {
      var m = document.getElementById('main'); if (m && m.classList.contains('editing')) return;
      var p = bookOf(e.target); if (!p || e.touches.length > 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; fired = false;
      clearTimeout(t); t = setTimeout(function () { fired = true; open(p); }, 480);
    }, { passive: true });
    document.addEventListener('touchmove', function (e) { if (Math.abs(e.touches[0].clientX - sx) > 10 || Math.abs(e.touches[0].clientY - sy) > 10) clearTimeout(t); }, { passive: true });
    document.addEventListener('touchend', function (e) { clearTimeout(t); if (fired) { e.preventDefault(); } }, { passive: false });
    document.addEventListener('click', function (e) { if (fired) { fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
    // right-click on a computer
    document.addEventListener('contextmenu', function (e) { var p = bookOf(e.target); if (p) { e.preventDefault(); open(p); } });
    window.SGLSheet = open;
  })();
  // covers this device hasn't drawn yet: draw the first page, one book at a time
  var coverBusy = false;
  function fillCovers() {
    var R = window.SGLRead, okR = false; try { okR = (localStorage.getItem('sgl-cors') || '')[0] === '1'; } catch (e) {}
    if (!R || !okR || coverBusy) return;
    // book covers on a shelf, and the small covers inside a stack tile
    var el = document.querySelector('[data-cover]:not([data-tried]) .bk-ph, [data-mini]:not([data-tried])'); if (!el) return;
    var mini = el.hasAttribute('data-mini'), a = mini ? el : el.parentNode, path = a.getAttribute(mini ? 'data-mini' : 'data-cover'); a.setAttribute('data-tried', '1'); coverBusy = true;
    import(new URL('assets/pdfjs/pdf.min.mjs', location.href).href).then(function (lib) {
      lib.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.min.mjs', location.href).href;
      return lib.getDocument({ url: BASE + enc(path), disableAutoFetch: true, rangeChunkSize: 262144 }).promise;
    }).then(function (doc) {
      return doc.getPage(1).then(function (p1) {
        var v = p1.getViewport({ scale: 1 }), vp = p1.getViewport({ scale: 300 / v.width }), c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        return p1.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise.then(function () {
          var u = c.toDataURL('image/jpeg', 0.72); R.setCover(path, u);
          if (mini) a.outerHTML = '<img src="' + u + '" alt="">';
          else { var ph = a.querySelector('.bk-ph'); if (ph) ph.outerHTML = '<img class="bk-img" src="' + u + '" alt="">'; }
          doc.destroy();
        });
      });
    }).catch(function () {}).then(function () { coverBusy = false; fillCovers(); });
  }
  // reading synced from the other device: refresh the Continue reading list in place
  window.addEventListener('sgl-reading', function () {
    if (page === 'library' && (location.hash === '#saved' || location.hash === '#completed' || location.hash === '#history' || location.hash === '#lists' || location.hash === '#reading' || location.hash.indexOf('#list/') === 0)) { var mm = document.getElementById('main'); if (mm) { var wasEd = mm.classList.contains('editing'), sl = Array.prototype.map.call(mm.querySelectorAll('.row-s'), function (r) { return r.scrollLeft; }); if (document.activeElement && (document.activeElement.closest && document.activeElement.closest('.ln-form') || document.activeElement.classList.contains('sv-name') || document.activeElement.classList.contains('stk-in') || document.activeElement.classList.contains('flt-in'))) return;   // don't redraw under your typing
        mm.innerHTML = savedHtml(location.hash.indexOf('#list/') === 0 ? 'list:' + location.hash.slice(6) : location.hash === '#completed' || location.hash === '#history' || location.hash === '#lists' || location.hash === '#reading' ? location.hash.slice(1) : ''); fillCovers(); requestAnimationFrame(firstScreen); rackArrows(); if (wasEd) { var eb = mm.querySelector('.sv-edit'); if (eb) { eb.setAttribute('aria-pressed', 'true'); eb.textContent = 'Done'; } } Array.prototype.forEach.call(mm.querySelectorAll('.row-s'), function (r, k) { if (sl[k]) r.scrollLeft = sl[k]; });  ledges(); } return; }
  });
  function contHtml() {
    var R = window.SGLRead; if (!R) return '';
    var list = R.recent(3); if (!list.length) return '';
    return '<div class="cont"><div class="cont-h">Continue reading</div>' + list.map(function (r) {
      return '<a href="reader.html?f=' + encodeURIComponent(r.path) + '"><b>' + esc(r.t || r.path.split('/').pop()) + '</b><span>' + esc(r.a || '') + ' · p. ' + r.p + (r.n ? ' of ' + r.n : '') + '</span></a>';
    }).join('') + '</div>';
  }
  var PRI = ['Charles Spurgeon', 'Martin Luther', 'John Calvin', 'John Bunyan', 'George Whitefield', 'John Newton', 'J. C. Ryle', 'John Gill', 'Matthew Henry', 'Arthur W. Pink', 'Thomas Watson', 'Richard Baxter', 'Robert Murray MCheyne', 'Stephen Charnock', 'Thomas Boston', 'Isaac Watts', 'Augustus Toplady', 'John Fox', 'Richard Sibbes', 'Thomas Goodwin', 'Thomas Manton', 'Benjamin B Warfield', 'Horatius Bonar', 'J. C. Philpot'];
  var FACES = ['Charles Spurgeon', 'John Calvin', 'Martin Luther', 'John Bunyan', 'John Gill', 'Matthew Henry', 'Thomas Watson', 'Richard Baxter', 'Stephen Charnock', 'Thomas Boston', 'Isaac Watts', 'Horatius Bonar', 'J. C. Philpot', 'David Brainerd', 'William Carey', 'Robert Hawker', 'William Huntington', 'Octavius Winslow', 'Thomas Bradbury', 'Loraine Boettner', 'Henry Mahan', 'Don Fortner'];
  function rank(a) { var i = PRI.indexOf(a.id); return i < 0 ? 999 : i; }
  A.forEach(function (a) { if (a.img && FACES.indexOf(a.id) < 0) FACES.push(a.id); });
  FACES = FACES.filter(function (id) { return byId[id] && byId[id].img; });
  function face(a) { return '<a class="au" href="' + libHref([a.id]) + '">' + portrait(a) + '<span>' + (a.sur ? '<i>' + esc(a.given) + '</i> ' + esc(a.sur) : esc(a.name)) + '</span></a>'; }

  /* ---------- home ---------- */
  if (page === 'home') {
    var withImg = A.filter(function (a) { return a.img; });
    var HERO = withImg.slice().sort(function (x, y) { return rank(x) - rank(y); }).slice(0, 12).map(function (a) { return a.id; });
    document.getElementById('mosaic').innerHTML = HERO.map(function (id) {
      var a = byId[id]; return a ? '<a href="' + libHref([a.id]) + '" aria-label="' + esc(a.name) + '"><img src="assets/portraits/' + a.img + '.png" alt="" loading="eager"><span class="cap" aria-hidden="true">' + (a.sur ? '<i>' + esc(a.given) + ' </i>' + esc(a.sur) : esc(a.name)) + '</span></a>' : '';
    }).join('');
    /* one quotation at a time, each taken word for word from a book in the library */
    var QUOTES = [["J. C. Ryle", "JCR_Holiness - Its Nature, Hindrances, Difficulties, and Roots.pdf", "Grace shakes a man out of his selfishness, and makes him feel for the souls of others."], ["J. C. Ryle", "JCR_Holiness - Its Nature, Hindrances, Difficulties, and Roots.pdf", "The very first step towards sanctification, no less than justification, is to come with faith to Christ."], ["J. C. Ryle", "JCR_A Call to Prayer.pdf", "Praying and sinning will never live together in the same heart."], ["J. C. Ryle", "JCR_A Call to Prayer.pdf", "Prayer is the surest remedy against the devil and besetting sins."], ["J. C. Ryle", "JCR_A Call to Prayer.pdf", "A Christian never finds he is a loser, in the long run, by persevering in prayer."], ["J. C. Ryle", "JCR_Thoughts for Young Men.pdf", "Men question the truth of Christianity because they hate the practice of it."], ["J. C. Ryle", "JCR_Practical Religion.pdf", "That Bible is read best which is practised most."], ["J. C. Ryle", "JCR_Practical Religion.pdf", "There never was a grace of which Satan has not made a counterfeit."], ["J. C. Ryle", "JCR_The Duties of Parents.pdf", "A thorough knowledge of the Bible is the foundation of all clear views of religion."], ["J. C. Ryle", "JCR_Repentance.pdf", "Repentance is a thorough change of man's natural heart, upon the subject of sin."], ["J. C. Ryle", "JCR_The Cross.pdf", "How can we love sin, when we remember that because of our sins Jesus died?"], ["J. C. Ryle", "JCR_Old Paths.pdf", "Let it be distinctly understood that he who has not the Spirit has not Christ."], ["Charles Spurgeon","CHS_All of Grace.PDF","You may not make a Christ out of your repentance, but you must look for repentance to Christ."], ["Charles Spurgeon","CHS_All of Grace.PDF","You must be divorced from your sin, or you cannot be married to Christ."], ["Martin Luther","ML_Sermons_Vol_1.pdf","Not all mangers have Christ neither do all sermons teach the true faith."], ["Martin Luther","ML_Sermons_Vol_1.pdf","If we knew just how the soul would be kept, faith would be at an end."], ["John Bunyan","JB_The Works of John Bunyan Vol 1.pdf","Christ Jesus has bags of mercy that were never yet broken up or unsealed."], ["John Bunyan","JB_The Works of John Bunyan Vol 1.pdf","When God saves one great sinner, it is to encourage another great sinner to come to him for mercy."], ["George Whitefield","GW_Selected Sermons of George Whitfield.pdf","Glory be to God, our salvation depends not upon our own free will, but upon God's free grace!"], ["John Newton","Messiah - John Newton.pdf","We have but slight thoughts of His holiness, and therefore are but slightly affected by the evil of sin."], ["J. C. Ryle","The Gospel of Matthew.pdf","A little grace is better than many gifts."], ["J. C. Ryle","The Gospel of Mark.pdf","We have within us the beginning of every sin under heaven."], ["Thomas Watson","TW_A Divine Cordial.pdf","When Christians grow more in love with the world, it argues the decrease of spiritual love."], ["Thomas Watson","TW_The Beatitudes.pdf","The cross is a golden ladder by which we climb up to heaven."], ["Richard Baxter","RB_Reformed Pastor, The.pdf","If we can but teach Christ to our people, we shall teach them all."], ["Richard Baxter","RB_Saints Everlasting Rest, The.pdf","A heart in heaven will be a most excellent preservative against temptations to sin."], ["Robert Murray MCheyne","RMM_The Works of the Late Rev Robert Murray MCheyne Vol 1.pdf","If I could hear Christ praying for me in the next room, I would not fear a million of enemies."], ["Thomas Boston","TB_Crook in the Lot The.pdf","A proud heart will make a cross to itself, where a lowly soul would find none."], ["J. C. Philpot","JCP On Matters of Christian Faith and Experience Vol 1.pdf","Right views are indispensable to a right faith, and a right faith is indispensable to salvation."], ["Horatius Bonar","HB_Follow the Lamb.pdf","Get more love by dealing more with Jesus personally, and then love will set you all on fire."], ["Alexander Maclaren","11 - Expositions of Holy Scripture.pdf","Make your desires Christ's, and Christ's yours, and you will be satisfied."], ["Charles Spurgeon","CHS_All of Grace.PDF","To repent is to change your mind about sin, and Christ, and all the great things of God."], ["J. C. Ryle","The Gospel of Mark.pdf","One touch of real faith can do more for the soul than a hundred self-imposed austerities."], ["J. C. Ryle","The Gospel of John.pdf","The real cause of many people's dislike to the Gospel is the holiness of living which it demands."], ["J. C. Ryle","The Gospel of Matthew.pdf","Nothing is so likely to keep a man out of heaven, and prevent him seeing Christ, as pride."], ["Robert Murray MCheyne","RMM_The Works of the Late Rev Robert Murray MCheyne Vol 2.pdf","Heaven would be no heaven to Him, if you were not there."], ["Robert Murray MCheyne","RMM_The Works of the Late Rev Robert Murray MCheyne Vol 2.pdf","If I could have been saved by my own duties, my whole soul would now have refused it."], ["Octavius Winslow","OW_Walking with Jesus.pdf","The cross of Christ has subdued many a rebellious will."], ["Alexander Maclaren","14 - Expositions of Holy Scripture.pdf","You cannot get the salvation of God unless you shake off your sin."], ["Alexander Maclaren","14 - Expositions of Holy Scripture.pdf","Heaven must bend to earth before earth can rise to heaven."], ["John Calvin","JC_John_Vol_2.pdf","We too imagine to ourselves but a half-Christ, and a mutilated Christ, if he do not lead us to God."], ["Augustus Toplady","The Works of Augustus Toplady - Book 2.pdf","Not of our own deserving, but of his free mercy, he hath saved us."], ["David Brainerd","DB_Life and Diary of David Brainerd The.pdf","O, with what tenderness the love and desire of holiness fills the soul!"], ["Stephen Charnock","SC-Discourses-On-Gods-Salvation-of-Sinners-Vol-2.pdf","Grace never appeared in all its royalty but in Christ."], ["Stephen Charnock","SC-Discourses-On-Gods-Salvation-of-Sinners-Vol-2.pdf","His love would not leave the world to perish, nor his justice leave sin without punishment."], ["Thomas Goodwin","TG_ VOL_012.pdf","None can promise us better than Christ can, and none can threaten us worse than Christ can."], ["Thomas Manton","TM_Christs Eternal Existence.pdf","Man can have no firm peace and comfort in his own soul while sin remaineth upon him."], ["Robert Hawker","RH_Specimens of Preaching.pdf","The undeviating rectitude of an Angel, cannot bring equal glory to Jesus, as that of a saved Sinner."], ["Henry Mahan","HM_Works Vol 1.pdf","To know about Christ, to profess to know Christ, or even to admire Christ is not to be saved."], ["Don Fortner","DF_Grace For Today.pdf","Where there is no coming to Christ, there is no salvation."], ["Arthur W. Pink","Divine Covenants - Arthur W. Pink.pdf","God never shows mercy at the expense of His holiness."], ["Loraine Boettner","LB_The Reformed Doctrine of Predestination.pdf","Some fall away from a profession of faith, but none fall away from the saving grace of God."], ["Tim James","TJ_An-Exposition-of-1-2-Peter.pdf","Maturity in Christ is a growth in dependence on Christ."], ["Milford Hall","MH_What Think Ye of Christ.pdf","To mix law and gospel not only clouds the knowledge of grace, it cuts out Christ altogether."], ["Ian Potts","IP_Sovereign Grace Past And Present.pdf","When God sets his grace upon a sinner nothing stands in its way."], ["C. D. Cole","CDC_Heavenly Hope.pdf","In the death of Christ, God was just towards sin and gracious toward the sinner."], ["Charles Spurgeon","CHS_All of Grace.PDF","Better the poorest real faith actually at work, than the best ideal of it left in the region of speculation."], ["Charles Spurgeon","CHS_According to Promise.PDF","When we know God we do not cease to wonder, but we begin to be at home with wonders."], ["Charles Spurgeon","CHS_According to Promise.PDF","The promises of God not only exceed all precedent, but they also exceed all imitation."], ["Martin Luther","ML_Sermons_Vol_1.pdf","Love gives you to your neighbor with all your possessions."], ["John Calvin","JC_John_Vol_2.pdf","Faith cannot flow from a merely experimental knowledge of events, but must draw its origin from the word of God."], ["John Calvin","JC_John_Vol_2.pdf","Pride hinders us from maintaining that equality which ought to exist amongst us."], ["John Bunyan","JB_The Works of John Bunyan Vol 1.pdf","Many love Christ with nothing but the lick of the tongue."], ["John Bunyan","JB_The Works of John Bunyan Vol 1.pdf","Prayer will make a man cease from sin, or sin will entice a man to cease from prayer."], ["John Bunyan","JB_The Works of John Bunyan Vol 1.pdf","The spirit of prayer is more precious than treasures of gold and silver."], ["George Whitefield","GW_Selected Sermons of George Whitfield.pdf","There is nothing grieves me more, than the differences amongst God's people."], ["John Newton","Messiah - John Newton.pdf","A man born blind, can have no more conception of light and colours, than we have of what passes in the world of spirits."], ["J. C. Ryle","The Gospel of Mark.pdf","Nothing justifies separation from a church but the separation of that church from the Gospel."], ["J. C. Ryle","The Gospel of John.pdf","Grace once introduced into the heart drives out old tastes and interests."], ["J. C. Ryle","The Gospel of John.pdf","The Lord Jesus is far more ready to hear than we are to pray, and far more ready to give favors than we are to ask them."], ["John Gill","JG_Cause of God and Truth The.pdf","Evangelical repentance is not in the power of a natural man, but is the gift of God’s free grace."], ["Thomas Watson","TW_The Beatitudes.pdf","Faith shows the world in its night-dress, having all its jewels pulled off."], ["Thomas Watson","TW_The Ten Commandments.pdf","Many say they love God, but will not suffer the loss of anything for him."], ["Thomas Watson","TW_The Beatitudes.pdf","Grace does not lie as a sleepy habit in the soul but will put forth itself in vigorous and glorious actings."], ["Richard Baxter","RB_Call to the Unconverted to Turn and Live A.pdf","God never decreed to save any but the sanctified, nor to damn any but the unsanctified."], ["Richard Baxter","RB_Reformed Pastor, The.pdf","Be not quiet in your mind till a saving change is wrought in your heart."], ["Richard Baxter","RB_Saints Everlasting Rest, The.pdf","Many men are so busy in the world that they cannot set themselves to the trying of their title to heaven."], ["Augustus Toplady","The Works of Augustus Toplady - Book 1.pdf","An interest in the covenant of grace is of more value than all the worlds God hath made."], ["Robert Murray MCheyne","RMM_The Works of the Late Rev Robert Murray MCheyne Vol 2.pdf","There is no subject more misunderstood by unconverted souls than the unconditional freeness of Christ."], ["Robert Murray MCheyne","RMM_The Works of the Late Rev Robert Murray MCheyne Vol 2.pdf","Love is an ever-active thing, and when it is in the heart it will keep us waking."], ["Thomas Boston","TB_Death.pdf","There are none in the other world, who pretend to be better than they really are."], ["Thomas Boston","TB_Crook in the Lot The.pdf","Sin has turned the world from a paradise into a thicket, there is no getting through without being scratched."], ["Thomas Boston","TB_Crook in the Lot The.pdf","Pride is the masterpiece of the image of the devil."], ["Stephen Charnock","SC-Discourses-On-Gods-Salvation-of-Sinners-Vol-1.pdf","Holiness and iniquity are so contrary, that no agreement can be made between them."], ["Thomas Goodwin","TG_ VOL_012.pdf","There is almost no mercy, but some mountain or other lies in the way of it."], ["Thomas Goodwin","TG_ VOL_006.pdf","There is nothing more grievous, more hateful, than to love and not to be beloved."], ["Thomas Manton","TM_Christs Eternal Existence.pdf","Grace is a new being and life, that inclines us to live and act for God."], ["Octavius Winslow","OW_None Like Christ.pdf","Nothing saves you but faith in Christ, and, possessing that faith, nothing shall condemn you."], ["Octavius Winslow","OW_The Lord My Portion.pdf","Look not within for holiness and comfort, but look only to Jesus."], ["Octavius Winslow","OW_The Lord My Portion.pdf","The life God intends His people should live is not one of sight but of faith, not one for tomorrow but for today."], ["J. C. Philpot","JCP On Matters of Christian Faith and Experience Vol 1.pdf","There was no compulsion to bring him down from heaven to earth but the compulsion of love."], ["Horatius Bonar","HB_Follow the Lamb.pdf","Work will do nothing for you till you have gone to God for a working heart."], ["Horatius Bonar","HB_How Shall I Go To God.pdf","No man shall be able to say that he perished unwarned, or that God took him by surprise."], ["Robert Hawker","RH_Specimens of Preaching.pdf","None but He who created the soul can form the faculties of the soul anew."], ["William Huntington","WH_An Innocent Game For Babes In Grace.pdf","The word of God does not quicken unless the Spirit attend it."], ["Alexander Maclaren","17 - Expositions of Holy Scripture.pdf","The truth is nothing to you, unless you have made it your very own by faith."], ["Alexander Maclaren","17 - Expositions of Holy Scripture.pdf","The Gospel is a commandment, and commandments require not only assent, not only trust, but practical obedience."]];
    (function () {
      var box = document.getElementById('quote'); if (!box) return;
      var list = QUOTES.filter(function (q) { return byId[q[0]]; }); if (!list.length) return;
      var i = Math.floor(Math.random() * list.length);
      var chev = function (d) { return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="' + (d < 0 ? 'M11 3.5 5.5 9l5.5 5.5' : 'M7 3.5 12.5 9 7 14.5') + '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
      function show() {
        var q = list[i], a = byId[q[0]], to = 'library.html?hl=' + encodeURIComponent(q[1]) + '#/' + [a.id].concat(q[1].split('/').slice(0, -1)).map(encodeURIComponent).join('/');
        box.innerHTML = '<a class="q-who" href="' + to + '" aria-label="' + esc(a.name) + ', see this book">' + portrait(a) + '</a>' +
          '<blockquote>' + '<p><a class="q-text" href="' + to + '">\u201c' + esc(q[2]) + '\u201d</a></p>' + '<footer><a href="' + to + '">' + esc(a.name) + '</a><span>' + esc(fileTitle(q[1].split('/').pop(), a)) + '</span></footer></blockquote>' +
          '<div class="q-nav"><button type="button" data-d="-1" aria-label="Previous quotation">' + chev(-1) + '</button><button type="button" data-d="1" aria-label="Next quotation">' + chev(1) + '</button></div>';
      }
      box.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
        i = (i + (+b.getAttribute('data-d')) + list.length) % list.length; show(); arm();
      });
      var sx = null;
      box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      box.addEventListener('touchend', function (e) {
        if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
        if (Math.abs(dx) > 50) { i = (i + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); arm(); }
      }, { passive: true });
      /* moves on by itself every 20 seconds; a swipe or an arrow restarts the wait, and it stops while the page is in the background */
      var timer = null;
      function arm() { clearInterval(timer); timer = setInterval(function () { if (document.hidden) return; i = (i + 1) % list.length; show(); }, 20000); }
      show(); arm();
    })();
    return;
  }
  /* ---------- study: every commentary and sermon in the library, by book of the Bible; and the reference shelf ---------- */
  if (page === 'study') {
    (function () {
      var S = window.STUDY, main = document.getElementById('st-main'), tabs = document.getElementById('st-tabs');
      var NT = 39;
      function count(i) { return (S.com[i] || []).length + (S.ser[i] || []).length; }
      function bookBtn(b, i) { return '<a class="st-b" href="#/' + encodeURIComponent(b) + '">' + esc(b) + '</a>'; }
      function rows(list, sortByAuthor, label) {
        var l = list.filter(function (r) { return byId[r[0]]; });
        if (sortByAuthor) l = l.slice().sort(function (x, y) { return (cut(x[2]) ? 1 : 0) - (cut(y[2]) ? 1 : 0) || byId[x[0]].key.localeCompare(byId[y[0]].key, 'en', { sensitivity: 'base' }) || coll.compare(x[1], y[1]); });
        return l.map(function (r) {
          if (r[3]) return chRow([r[0], r[1], r[4], r[3]]);   // a part of a larger book, opened at its page
          var h = fileRow(byId[r[0]], r[1], r[2], true, true);
          if (label && /Sermons By TEXT\//.test(r[1])) h = h.replace(/<b>[^<]*<\/b>/, '<b>All sermons on ' + esc(label) + ', collected</b>');
          return h;
        }).join('');
      }
      /* one kind of material at a time: a switch across the top, each with its count */
      var lastPart = '';
      function parts(list) {
        var l = list.filter(function (p) { return p[1] > 0; }); if (!l.length) return '';
        var on = 0; l.forEach(function (p, i) { if (p[0] === lastPart) on = i; });
        return '<div class="st-tabs st-sw" role="group">' + l.map(function (p, i) { return '<button type="button" data-p="' + i + '"' + (i === on ? ' aria-current="true"' : '') + '>' + p[0] + '<span>' + p[1] + '</span></button>'; }).join('') + '</div>' +
          l.map(function (p, i) { return '<div class="st-rows" data-panel="' + i + '"' + (i === on ? '' : ' hidden') + '>' + p[2] + '</div>'; }).join('');
      }
      main.addEventListener('click', function (e) {
        var b = e.target.closest('.st-sw button'); if (!b) return;
        var k = b.getAttribute('data-p'); lastPart = b.firstChild.textContent;
        Array.prototype.forEach.call(main.querySelectorAll('.st-sw button'), function (x) { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
        Array.prototype.forEach.call(main.querySelectorAll('[data-panel]'), function (x) { x.hidden = x.getAttribute('data-panel') !== k; });
      });
      function viewBooks() {
        main.innerHTML = '<h2 class="st-h">Old Testament</h2><div class="st-grid">' + S.books.slice(0, NT).map(function (b, i) { return bookBtn(b, i); }).join('') + '</div>' +
          '<h2 class="st-h">New Testament</h2><div class="st-grid">' + S.books.slice(NT).map(function (b, i) { return bookBtn(b, i + NT); }).join('') + '</div>';
      }
      function viewBook(i) {
        var c = S.com[i] || [], s = S.ser[i] || [];
        main.innerHTML = '<div class="st-top"><a class="dv-back" href="#/" aria-label="All books"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M11 3.5 5.5 9l5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a><h2 class="st-name">' + esc(S.books[i]) + '</h2></div>' +
          parts([['Commentaries', c.filter(function (r) { return !cut(r[2]); }).length || c.length, rows(c, true)], ['Sermons', s.filter(function (r) { return !cut(r[2]); }).length || s.length, rows(s, false, S.books[i])]]);
      }
      function viewRef() {
        var groups = [], by = {};
        S.ref.forEach(function (r) { if (!by[r[0]]) { by[r[0]] = []; groups.push(r[0]); } by[r[0]].push([r[1], r[2], r[3]]); });
        main.innerHTML = groups.map(function (g) { return '<div class="grp">' + esc(g) + '</div><div class="st-rows">' + rows(by[g], g !== 'Bibles') + '</div>'; }).join('');
      }
      var TP = window.TOPICS || { topics: [] }, TV = '202612111330';
      var BACK = function (href, label) { return '<a class="dv-back" href="' + href + '" aria-label="' + label + '"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M11 3.5 5.5 9l5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>'; };
      function viewTopics() {
        var h = '', g = '';
        TP.topics.forEach(function (t) {
          if (t.g !== g) { h += (g ? '</div>' : '') + '<h2 class="st-h">' + esc(t.g) + '</h2><div class="st-grid tp">'; g = t.g; }
          h += '<a class="st-b" href="#topic/' + t.s + '">' + esc(t.n) + '</a>';
        });
        main.innerHTML = h + '</div>';
      }
      function sizeOf(a, rel) { for (var i = 0; i < a.files.length; i++) if (a.files[i][0] === rel) return a.files[i][1]; return 0; }
      function chRow(r) {
        var a = byId[r[0]]; if (!a) return '';
        if (!r[3]) return fileRow(a, r[1], sizeOf(a, r[1]), true, true);
        return '<a class="fr sa" href="' + fileUrl(a, r[1]) + '#page=' + r[3] + '" target="_blank" rel="noopener"><span class="nm">' + I.file + '<span><b>' + esc(r[2]) + '</b><em>' + esc(a.name) + ' · ' + esc(fileTitle(r[1].split('/').pop(), a)) + ' · p. ' + r[3] + '</em></span></span><span class="ty">p. ' + r[3] + '</span><span class="sz r"></span><span class="dl">' + I.dl + '</span></a>';
      }
      var topicCache = {}, topicSeq = 0;
      function viewTopic(t) {
        var mine = ++topicSeq;
        var head = '<div class="st-top">' + BACK('#topics', 'All topics') + '<h2 class="st-name">' + esc(t.n) + '</h2></div>';
        main.innerHTML = head;
        (topicCache[t.s] ? Promise.resolve(topicCache[t.s]) : fetch('topics/' + t.s + '.json?v=' + TV).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { topicCache[t.s] = d; return d; })).then(function (d) {
          if (mine !== topicSeq) return;
          var books = d.books.map(function (r) { var a = byId[r[0]]; return a ? fileRow(a, r[1], sizeOf(a, r[1]), true, true) : ''; }).join('');
          main.innerHTML = head + parts([['Books', d.books.length, books], ['Chapters', d.ch.length, d.ch.map(chRow).join('')], ['Sermons', d.ser.length, d.ser.map(chRow).join('')]]);
        }).catch(function () { if (mine === topicSeq) main.innerHTML = head + '<p class="dv-none">This topic could not be loaded. Check your connection and try again.</p>'; });
      }
      function route() {
        var h = location.hash, isRef = h === '#ref', i = -1, topic = null, isTopics = h === '#topics';
        if (h.indexOf('#topic/') === 0) { var tn = ''; try { tn = decodeURIComponent(h.slice(7)); } catch (e) {} TP.topics.forEach(function (t) { if (t.s === tn || t.n === tn) topic = t; }); }
        if (h.indexOf('#/') === 0 && h.length > 2) { try { i = S.books.indexOf(decodeURIComponent(h.slice(2))); } catch (e) {} }
        var curT = isRef ? 'r' : isTopics ? 't' : 's';
        Array.prototype.forEach.call(tabs.children, function (t) { var on = t.getAttribute('data-t') === curT; if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
        tabs.hidden = i >= 0 || !!topic;
        if (topic) viewTopic(topic); else if (isTopics) viewTopics(); else if (isRef) viewRef(); else if (i >= 0) viewBook(i); else viewBooks();
        (document.documentElement.classList.contains('installed') ? document.body : window).scrollTo(0, 0);
      }
      window.addEventListener('hashchange', route);
      route();
    })();
    return;
  }
  /* ---------- devotional: the day's reading, taken word for word from the book in the library ---------- */
  if (page === 'devotional') {
    (function () {
      var BOOKS = [
        { k: 'me', a: 'Charles Spurgeon', t: 'Morning and Evening', s: 'Morning & Evening', f: ['CHS_Morning and Evening Daily Readings.PDF'], two: 1 },
        { k: 'fc', a: 'Charles Spurgeon', t: 'Faith’s Checkbook', f: ['CHS_Faiths Checkbook.PDF'] },
        { k: 'hawker', a: 'Robert Hawker', t: 'The Poor Man’s Morning and Evening Portions', s: 'Poor Man’s Portions', f: ['RH_Poor Man\'s Morning and Evening.pdf'], two: 1, nofeb29: 1 },
        { k: 'winslow', a: 'Octavius Winslow', t: 'Morning and Evening Thoughts', tm: 'Morning Thoughts', te: 'Evening Thoughts', f: ['OW_Morning Thoughts.pdf', 'OW_Evening Thoughts.pdf'], two: 1 },
        { k: 'pdw', a: 'J. C. Philpot', t: 'Daily Words for Zion’s Wayfarers', s: 'Daily Words', f: ['JCP Daily Words for Zions Wayfarers.pdf'] },
        { k: 'pes', a: 'J. C. Philpot', t: 'Ears from Harvested Sheaves', s: 'Harvested Sheaves', f: ['JCP Ears From Harvested Sheaves or Daily Portions.pdf'] },
        { k: 'gft', a: 'Don Fortner', t: 'Grace for Today', f: ['DF_Grace For Today.pdf'] },
        { k: 'dcd', a: 'Don Fortner', t: 'Discovering Christ Day by Day', s: 'Discovering Christ', f: ['DF_Discovering Christ Day By Day.pdf'], nofeb29: 1 },
        { k: 'mason', a: 'William Mason', t: 'A Spiritual Treasury', s: 'Spiritual Treasury', f: ['WM_Spiritual Treasury Vol 1.pdf', 'WM_Spiritual Treasury Vol 2.pdf'], two: 1 }
      ].filter(function (b) { return byId[b.a]; });
      var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var V = '202612031600', cache = {}, byKey = {};
      BOOKS.forEach(function (b) { byKey[b.k] = b; });
      var el = function (id) { return document.getElementById(id); };
      var listEl = el('dv-list'), read = el('dv-read'), seg = el('dv-seg'), which = el('dv-which'), nameBtn = el('dv-name'), pick = el('dv-pick'), todayBtn = el('dv-today'), back = el('dv-back'), hint = el('dv-hint'), bar = el('dv-bar');
      function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
      function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
      var day = today(), slot = new Date().getHours() < 15 ? 'm' : 'e';
      /* the reader's own order for the landing page, kept on this device */
      var order = [];
      try { var c0 = JSON.parse(localStorage.getItem('sgl-devo-cfg') || 'null'); if (c0 && c0.order) order = c0.order; } catch (e) {}
      /* one pill per author; an author with two devotionals gets a switch inside */
      var byAuthor = {}, last = {};
      BOOKS.forEach(function (b) { (byAuthor[b.a] = byAuthor[b.a] || []).push(b); });
      order = order.filter(function (k, i) { return byAuthor[k] && order.indexOf(k) === i; });
      BOOKS.forEach(function (b) { if (order.indexOf(b.a) < 0) order.push(b.a); });
      try { last = JSON.parse(localStorage.getItem('sgl-devo-last') || '{}') || {}; } catch (e) {}
      function save() { try { localStorage.setItem('sgl-devo-cfg', JSON.stringify({ order: order })); } catch (e) {} }
      function current() { var k = location.hash.slice(1); return byKey[k] || null; }
      function name(b) { return b.two && b.tm ? (slot === 'e' ? b.te : b.tm) : b.t; }

      function src(b) {
        var rel = b.f.length > 1 && slot === 'e' ? b.f[1] : b.f[0], a = byId[b.a];
        return 'library.html?hl=' + encodeURIComponent(rel) + '#/' + [a.id].concat(rel.split('/').slice(0, -1)).map(encodeURIComponent).join('/');
      }
      function load(b, mo) {
        var key = b.k + '/' + mo;
        if (cache[key]) return Promise.resolve(cache[key]);
        return fetch('devo/' + key + '.json?v=' + V).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { cache[key] = j; return j; });
      }
      function para(p, i) {
        if (p.indexOf('\u00a7 ') === 0) return '<h4 class="dv-sub">' + esc(p.slice(2)) + '</h4>';
        if (p.indexOf('\n') >= 0) return '<p class="dv-verse">' + p.split('\n').map(esc).join('<br>') + '</p>';
        return '<p' + (i === 0 && p.split(' ').length < 90 ? ' class="dv-text"' : '') + '>' + esc(p) + '</p>';
      }
      function mmdd() { return [('0' + (day.getMonth() + 1)).slice(-2), ('0' + day.getDate()).slice(-2)]; }
      function entry(b, m) { var d = mmdd(); return m[d[0] + '-' + d[1] + (b.two ? slot : '')]; }
      function noFeb29(b) { var d = mmdd(); return b.nofeb29 && d[0] === '02' && d[1] === '29'; }
      var seq = 0;
      function paintList() {
        listEl.innerHTML = order.map(function (id) {
          var a = byId[id];
          return '<button type="button" class="dv-row" data-k="' + esc(id) + '">' + portrait(a) + '<span class="dv-rt"><b>' + esc(a.name) + '</b>' + byAuthor[id].map(function (b) { return '<i>' + esc(b.t) + '</i>'; }).join('') + '</span></button>';
        }).join('');
      }
      function paintRead(b, keepScroll) {
        var mine = seq, d = mmdd(), a = byId[b.a];
        var head = '';
        var foot = '<footer class="dv-src"><a href="' + src(b) + '">Open the book</a></footer>';
        if (noFeb29(b)) { read.innerHTML = head + '<p class="dv-none">' + esc(b.t) + ' has no reading for February 29. It goes from February 28 to March 1.</p>' + foot; return; }
        load(b, d[0]).then(function (m) {
          if (mine !== seq) return;
          var e = entry(b, m);
          if (!e) { read.innerHTML = head + '<p class="dv-none">No reading found for this day.</p>' + foot; return; }
          read.innerHTML = head + (e.t ? '<h3 class="dv-title">' + esc(e.t) + '</h3>' : '') + e.p.map(para).join('') + foot;
          if (!keepScroll) { var top = document.querySelector('.dv-bar').getBoundingClientRect().top; if (top < 0) (document.documentElement.classList.contains('installed') ? document.body : window).scrollBy(0, top - 8); }
        }).catch(function () { if (mine === seq) read.innerHTML = head + '<p class="dv-none">This reading could not be loaded. Check your connection and try again.</p>'; });
      }
      function render(keepScroll) {
        ++seq;
        var b = current(), isToday = iso(day) === iso(today());
        el('dv-label').textContent = (isToday ? 'Today, ' : DAYS[day.getDay()].slice(0, 3) + ', ') + MONTHS[day.getMonth()].slice(0, 3) + ' ' + day.getDate();
        pick.value = iso(day);
        todayBtn.hidden = isToday || !b;
        seg.hidden = !(b && b.two);
        var sib = b ? byAuthor[b.a] : [];
        which.hidden = true; nameBtn.setAttribute('aria-expanded', 'false');
        nameBtn.classList.toggle('multi', sib.length > 1); nameBtn.disabled = sib.length < 2;
        if (b) { el('dv-name-t').textContent = name(b); el('dv-by').textContent = byId[b.a].name; }
        which.innerHTML = sib.map(function (x) { return '<button type="button" role="menuitem" data-k="' + x.k + '"' + (x === b ? ' class="on"' : '') + '>' + esc(x.t) + '</button>'; }).join('');
        if (b) { last[b.a] = b.k; try { localStorage.setItem('sgl-devo-last', JSON.stringify(last)); } catch (e) {} }
        Array.prototype.forEach.call(seg.children, function (c) { var on = c.getAttribute('data-s') === slot; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        back.hidden = !b; bar.hidden = !b; read.hidden = !b; listEl.hidden = !!b; hint.hidden = !!b;
        if (b) paintRead(b, keepScroll); else { read.innerHTML = ''; paintList(); }
      }
      function move(n) { day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + n); render(); }
      function scroller() { return document.documentElement.classList.contains('installed') ? document.body : window; }
      window.addEventListener('hashchange', function () { render(true); scroller().scrollTo(0, 0); });

      /* landing: tap a pill to open it; hold and drag (or drag with a mouse) to put the pills in your own order */
      (function () {
        var d = null, timer = 0, justDragged = false;
        function rows() { return Array.prototype.slice.call(listEl.children); }
        function begin() {
          if (!d || d.on) return;
          d.on = true; d.el.classList.add('drag'); d.el.classList.remove('tap'); listEl.classList.add('sorting');
          d.grab = d.y - d.el.getBoundingClientRect().top;
          if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
        }
        function place(y) {
          var el = d.el; el.style.transform = '';
          var r = rows(), mid = y - d.grab + el.offsetHeight / 2, i, target = null;
          for (i = 0; i < r.length; i++) { if (r[i] === el) continue; var q = r[i].getBoundingClientRect(); if (mid < q.top + q.height / 2) { target = r[i]; break; } }
          if (target !== el.nextSibling || target === null && el !== listEl.lastChild) listEl.insertBefore(el, target);
          var box = listEl.getBoundingClientRect(), top = Math.max(box.top - 6, Math.min(box.bottom - el.offsetHeight + 6, y - d.grab));
          el.style.transform = 'translateY(' + (top - el.getBoundingClientRect().top) + 'px)';
        }
        function end(cancel) {
          clearTimeout(timer); if (!d) return;
          var was = d.on, el = d.el; d = null;
          if (!was) return;
          el.classList.remove('drag'); el.style.transform = ''; listEl.classList.remove('sorting');
          order = rows().map(function (r) { return r.getAttribute('data-k'); }); save();
          justDragged = true; setTimeout(function () { justDragged = false; }, 350);
        }
        listEl.addEventListener('touchstart', function (e) {
          var el = e.target.closest('.dv-row'); if (!el || e.touches.length > 1) return;
          d = { el: el, x: e.touches[0].clientX, y: e.touches[0].clientY, on: false };
          clearTimeout(timer); timer = setTimeout(begin, 280);
        }, { passive: true });
        listEl.addEventListener('touchmove', function (e) {
          if (!d) return; var t = e.touches[0];
          if (!d.on) { if (Math.abs(t.clientX - d.x) > 8 || Math.abs(t.clientY - d.y) > 8) { clearTimeout(timer); d = null; } return; }
          e.preventDefault(); d.y = t.clientY; place(t.clientY);
        }, { passive: false });
        listEl.addEventListener('touchend', function () { end(); });
        listEl.addEventListener('touchcancel', function () { end(); });
        listEl.addEventListener('contextmenu', function (e) { if (e.target.closest('.dv-row')) e.preventDefault(); });
        listEl.addEventListener('mousedown', function (e) {
          var el = e.target.closest('.dv-row'); if (!el || e.button !== 0) return;
          d = { el: el, x: e.clientX, y: e.clientY, on: false, mouse: true };
        });
        document.addEventListener('mousemove', function (e) {
          if (!d || !d.mouse) return;
          if (!d.on) { if (Math.abs(e.clientY - d.y) < 6 && Math.abs(e.clientX - d.x) < 6) return; begin(); }
          e.preventDefault(); place(e.clientY);
        });
        document.addEventListener('mouseup', function () { if (d && d.mouse) end(); });
        listEl.addEventListener('click', function (e) {
          var el = e.target.closest('.dv-row'); if (!el) return;
          if (justDragged) { e.preventDefault(); return; }
          var id = el.getAttribute('data-k'), bs = byAuthor[id], pickB = bs[0];
          bs.forEach(function (x) { if (x.k === last[id]) pickB = x; });
          location.hash = '#' + pickB.k;
        });
        /* keyboard: Alt+Up / Alt+Down moves the focused pill */
        listEl.addEventListener('keydown', function (e) {
          var el = e.target.closest('.dv-row'); if (!el || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
          e.preventDefault();
          if (e.key === 'ArrowUp' && el.previousSibling) listEl.insertBefore(el, el.previousSibling);
          else if (e.key === 'ArrowDown' && el.nextSibling) listEl.insertBefore(el.nextSibling, el);
          order = rows().map(function (r) { return r.getAttribute('data-k'); }); save(); el.focus();
        });
      })();
      nameBtn.addEventListener('click', function (e) { e.stopPropagation(); which.hidden = !which.hidden; nameBtn.setAttribute('aria-expanded', which.hidden ? 'false' : 'true'); });
      which.addEventListener('click', function (e) { var c = e.target.closest('button'); if (!c) return; history.replaceState(null, '', '#' + c.getAttribute('data-k')); render(true); });
      document.addEventListener('click', function (e) { if (!which.hidden && !e.target.closest('.dv-ttl')) { which.hidden = true; nameBtn.setAttribute('aria-expanded', 'false'); } });
      seg.addEventListener('click', function (e) { var c = e.target.closest('button'); if (!c) return; slot = c.getAttribute('data-s'); render(true); });
      el('dv-prev').addEventListener('click', function () { move(-1); });
      el('dv-next').addEventListener('click', function () { move(1); });
      todayBtn.addEventListener('click', function () { day = today(); render(); });
      pick.addEventListener('change', function () { var p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(pick.value); if (p) { day = new Date(+p[1], +p[2] - 1, +p[3]); render(); } });
      /* swipe the reading sideways to go to the next or previous day */
      var sx = null, sy = 0;
      read.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      read.addEventListener('touchend', function (e) {
        if (sx === null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
        if (Math.abs(dx) > 70 && Math.abs(dy) < 40) move(dx < 0 ? 1 : -1);
      }, { passive: true });
      render(true);
    })();
    return;
  }
  if (page !== 'library') return;

  /* ---------- library: one page. Authors as portraits or as folders, a search box, and each author's files ---------- */
  var lib = document.getElementById('lib'), main = document.getElementById('main');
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
  function crumbs(a, parts) {
    // parents only: the page title already names where you are
    var h = '<nav class="crumb" aria-label="Breadcrumb"><a href="library.html#/">All authors</a>';
    if (a && parts.length) {
      var chain = [a.id];
      h += '<i>/</i><a href="' + libHref(chain) + '">' + esc(a.name) + '</a>';
      parts.slice(0, -1).forEach(function (p) {
        chain = chain.concat([p]);
        h += '<i>/</i><a href="' + libHref(chain) + '">' + esc(dirTitle(p, a)) + '</a>';
      });
    }
    return h + '</nav>';
  }
  /* 180 files were cut off at exactly 1 MB or 5 MB when the old site was archived; they cannot be opened */
  function cut(sz) { return sz === 1048576 || sz === 5242880; }
  function fileRow(a, rel, sz, showAuthor, bare) {
    var n = rel.split('/').pop(), z = ext(n) === 'zip', f = z ? 'ZIP' : fmt(n);
    if (cut(sz)) return '<div class="fr bad' + (showAuthor ? ' sa' : '') + '" data-f="' + esc(rel) + '" title="This copy is incomplete and cannot be opened">' +
      '<span class="nm">' + (z ? I.zip : I.file) + '<span><b>' + (z && !bare ? 'Complete collection: ' : '') + esc(fileTitle(n, a)) + '</b><em>' + (showAuthor ? esc(a.name) + ' \u00b7 ' : '') + '<u>Incomplete copy</u></em></span></span>' +
      '<span class="ty">' + f + '</span><span class="sz r">Incomplete</span><span class="dl"></span></div>';
    return '<a class="fr' + (showAuthor ? ' sa' : '') + (z ? ' zip' : '') + '" data-f="' + esc(rel) + '" href="' + fileUrl(a, rel) + '" target="_blank" rel="noopener"' + (z ? ' title="Downloads every file in this collection as one ZIP"' : '') + '>' +
      '<span class="nm">' + (z ? I.zip : I.file) + '<span><b>' + (z && !bare ? 'Complete collection: ' : '') + esc(fileTitle(n, a)) + '</b><em>' + (showAuthor ? esc(a.name) : '') + '<u>' + (showAuthor ? ' \u00b7 ' : '') + (z ? 'ZIP, all files in one download' : f) + (sz ? ' \u00b7 ' + size(sz) : '') + '</u></em></span></span>' +
      '<span class="ty">' + f + '</span><span class="sz r">' + (sz ? size(sz) : '') + '</span>' + (ext(n) === 'pdf' ? svCell(a.id + '/' + rel) : '<span class="dl">' + I.dl + '</span>') + '</a>';
  }
  var HEAD = '<div class="tbl-h"><span>NAME</span><span>TYPE</span><span class="r">SIZE</span><span></span></div>';
  function authorRow(a, natural) {
    var c = a.files.length + (a.files.length === 1 ? ' item' : ' items');
    return '<a class="fr dir" href="' + libHref([a.id]) + '"><span class="nm">' + I.folder + '<span><b>' + esc(natural === true ? a.name : a.lf) + '</b><em>' + c + '</em></span></span><span class="ty">Folder</span><span class="sz r">' + c + '</span><span></span></a>';
  }

  (function () {
    var seen = {}, ls = [];
    A.forEach(function (a) { if (!a.ref && !seen[a.L]) { seen[a.L] = 1; ls.push(a.L); } });
    ls.sort();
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
    var people = A.filter(function (a) { return !a.ref && (!LETTER || a.L === LETTER); }), refs = LETTER ? [] : A.filter(function (a) { return a.ref; });
    if (VIEW === 'list') {
      main.innerHTML = '<div><div class="tbl-h"><span>NAME</span><span>TYPE</span><span class="r">ITEMS</span><span></span></div>' + people.map(authorRow).join('') +
        (refs.length ? '<div class="grp">Bibles and reference</div>' + refs.map(authorRow).join('') : '') + '</div>';
    } else {
      // portraits only for the authors we have pictures of; everyone else is a plain name, with no placeholder circle
      var pics = people.filter(function (a) { return a.img; }), rest = people.filter(function (a) { return !a.img; });
      var names = function (l) { return '<div class="names">' + l.map(function (a) { return '<a class="row" href="' + libHref([a.id]) + '">' + esc(a.lf) + '</a>'; }).join('') + '</div>'; };
      main.innerHTML = (pics.length ? '<div class="faces">' + pics.map(face).join('') + '</div>' : '') +
        (rest.length ? (LETTER ? '' : '<h2 class="grp2">More authors</h2>') + names(rest) : '') +
        (refs.length ? '<h2 class="grp2">Bibles and reference</h2>' + names(refs) : '');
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
    h += auth.map(function (a) { return authorRow(a, true); }).join('') + hits.map(function (x) { return fileRow(x[0], x[1][0], x[1][1], true); }).join('');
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
    if (!parts.length && a.zip && (files.length || dn.length) && !a.files.some(function (f) { return f[0] === a.zip && cut(f[1]); })) zips = zips.filter(function (f) { return f[0] !== a.zip; });   // the Download all button already offers it
    document.title = a.name + ' · Sola Gratia Library';
    var here = parts.length ? dirTitle(parts[parts.length - 1], a) : a.name;
    var pic = portrait(a);
    if (!parts.length && a.more) pic = '<a class="plink" href="' + esc(a.more) + '" target="_blank" rel="noopener" aria-label="Biography of ' + esc(a.name) + ' on Wikipedia" title="Biography on Wikipedia">' + pic + '</a>';
    var h = crumbs(a, parts) + '<div class="strip">' + pic + '<div class="strip-t"><h1>' + esc(here) + (!parts.length && a.more ? '<a class="info" href="' + esc(a.more) + '" target="_blank" rel="noopener" aria-label="Biography of ' + esc(a.name) + ' on Wikipedia" title="Biography on Wikipedia">' + I.info + '</a>' : '') + '</h1><small>' +
      esc(parts.length ? '' : [a.dates, a.bio].filter(Boolean).join(' · ')) + '</small></div>';
    var zipCut = a.files.some(function (f) { return f[0] === a.zip && cut(f[1]); });
    if (!parts.length && a.zip && !zipCut) h += '<a class="btn" href="' + fileUrl(a, a.zip) + '">' + I.dl + 'Download all</a>';
    h += '</div><div>' + HEAD;
    h += dn.map(function (d) {
      var c = dirs[d] + (dirs[d] === 1 ? ' item' : ' items');
      return '<a class="fr dir" href="' + libHref([a.id].concat(parts, [d])) + '"><span class="nm">' + I.folder + '<span><b>' + esc(dirTitle(d, a)) + '</b><em>' + c + '</em></span></span><span class="ty">Folder</span><span class="sz r">' + c + '</span><span></span></a>';
    }).join('');
    h += files.map(function (f) { return fileRow(a, f[0], f[1], false); }).join('');
    if (zips.length) h += '<div class="grp">Complete collections</div>' + zips.map(function (f) { return fileRow(a, f[0], f[1], false, true); }).join('');
    h += '</div>';
    main.innerHTML = h;
  }
  function route(keepScroll) {
    var hsh = location.hash || '', q = '';
    if (hsh.indexOf('#q=') === 0) { try { q = decodeURIComponent(hsh.slice(3)); } catch (e) {} }
    var parts = q ? [] : hsh.replace(/^#\/?/, '').split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    var a = parts.length ? byId[parts[0]] : null;
    if (document.activeElement !== qEl) qEl.value = q;
    lib.classList.toggle('root', !a);
    viewBtn.hidden = lettersEl.hidden = !!a || !!q.trim();
    if (hsh.indexOf('#stack/') === 0 || hsh.indexOf('#collection/') === 0) { hsh = '#list/' + hsh.split('/')[1]; try { history.replaceState(null, '', hsh); } catch (e) {} }   // collections are retired
    var stk = /^#collection\/(.+)$/.exec(hsh), lst = /^#list\/(.+)$/.exec(hsh), isSv = hsh === '#saved' || hsh === '#completed' || hsh === '#history' || hsh === '#lists' || hsh === '#reading' || !!stk || !!lst;
    var sbar = document.querySelector('.lib-bar'); if (sbar) sbar.hidden = isSv;   // no search bar on Saved: room for your books
    Array.prototype.forEach.call(document.querySelectorAll('.nav a.nv-lib, .nav a.nv-sv'), function (x) { var me = x.classList.contains('nv-sv') ? isSv : !isSv; if (me) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    if (!isSv) main.classList.remove('editing');
    main.classList.toggle('svm', isSv);   // Saved pages: one centred column on iPad and desktop
    if (isSv) { lib.classList.remove('root'); viewBtn.hidden = lettersEl.hidden = true; document.title = (hsh === '#completed' ? 'Finished' : hsh === '#history' ? 'History' : hsh === '#lists' ? 'Lists' : hsh === '#reading' ? 'Reading' : 'Saved') + ' \u00b7 Sola Gratia Library'; main.classList.remove('editing'); main.innerHTML = savedHtml(lst ? 'list:' + lst[1] : stk ? 'stack:' + stk[1] : hsh === '#completed' || hsh === '#history' || hsh === '#lists' || hsh === '#reading' ? hsh.slice(1) : ''); fillCovers(); requestAnimationFrame(firstScreen); rackArrows(); ledges(); if (!keepScroll) toTop(); return; }
    if (q.trim()) viewSearch(q.trim());
    else if (a) viewAuthor(a, parts.slice(1));
    else viewRoot();
    if (!keepScroll) toTop();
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
  /* going back (browser back, or tapping the folder you came from) returns to where you were in it */
  var TRAIL = [{ h: location.hash || '#', y: 0 }], BACKY = -1;
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  var CLICK = { t: 0, y: 0 };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) { CLICK.t = Date.now(); CLICK.y = sc().scrollTop; } }, true);
  function toTop() {
    var y = BACKY > 0 ? BACKY : 0; BACKY = -1;
    var el = sc(); try { el.scrollTo({ top: y, behavior: 'instant' }); } catch (e) { el.scrollTop = y; } if (!y) { window.scrollTo({ top: 0, behavior: 'instant' }); document.body.scrollTop = 0; }
  }
  window.addEventListener('hashchange', function () {
    var h = location.hash || '#', top = TRAIL[TRAIL.length - 1];
    top.y = Date.now() - CLICK.t < 1500 ? CLICK.y : sc().scrollTop;   // where you were when you tapped the link (the browser may already have jumped)
    var prev = TRAIL[TRAIL.length - 2];
    if (prev && prev.h === h) { TRAIL.pop(); BACKY = prev.y; }
    else TRAIL.push({ h: h, y: 0 });
    if (TRAIL.length > 40) TRAIL.shift();
    route();
  });
  paintToggle(); route();
  // arriving from a quotation: point out the book it came from for a few seconds
  (function () {
    var m = /[?&]hl=([^&]+)/.exec(location.search); if (!m) return;
    var want = ''; try { want = decodeURIComponent(m[1]); } catch (e) { return; }
    var row = null;
    Array.prototype.forEach.call(main.querySelectorAll('.fr[data-f]'), function (el) { if (el.getAttribute('data-f') === want) row = el; });
    if (!row) return;
    row.classList.add('qhl');
    setTimeout(function () { if (row.scrollIntoView) row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 250);
    setTimeout(function () { row.classList.remove('qhl'); }, 5000);
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  })();
})();
