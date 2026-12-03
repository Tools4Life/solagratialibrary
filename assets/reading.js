/* Reading progress and bookmarks.
   Kept on this device, and — once you sign in with your Ops Hub account — synced through Firebase
   to users/{uid}/solagratia/reading, so the iPhone and iPad share your place in every book.
   One record per book, keyed by its path in the library ("Author/file.pdf"); the newer record wins. */
(function () {
  'use strict';
  var KEY = 'sgl-reading', ACCT = 'sgl-acct';
  var CFG = {
    apiKey: 'AIzaSyDiCWrbrR1r1xR-42h3dL98EGgTU7uQ9Qc',
    authDomain: 'ops-hub-9bebc.firebaseapp.com',
    projectId: 'ops-hub-9bebc',
    storageBucket: 'ops-hub-9bebc.firebasestorage.app',
    messagingSenderId: '372678783624',
    appId: '1:372678783624:web:939d6793d6e7196b29a53d'
  };
  var V = '10.12.2';

  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.files) { d.saved = d.saved || {}; d.groups = d.groups || {}; d.shelves = d.shelves || {}; return d; } } catch (e) {}
    return { v: 1, files: {}, saved: {}, groups: {}, shelves: {} };
  }
  function store(d, fromCloud) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    try { window.dispatchEvent(new Event('sgl-reading')); } catch (e) {}
    if (!fromCloud) push();
  }
  // newer record wins, book by book
  function merge(a, b) {
    var out = {}, k;
    for (k in a) out[k] = a[k];
    for (k in b) if (!out[k] || (b[k] && (b[k].at || 0) > (out[k].at || 0))) out[k] = b[k];
    return out;
  }

  var R = {
    get: function (path) { return load().files[path] || null; },
    save: function (path, patch) {
      var d = load(), r = d.files[path] || { bm: [] };
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) r[k] = patch[k];
      if (patch.p) { delete r.gone; if (!patch.later) delete r.later; }   // reading it again brings it back into history (and out of Up next)
      r.at = Date.now();
      d.files[path] = r; store(d); return r;
    },
    toggleBm: function (path, page) {
      var d = load(), r = d.files[path] || { bm: [] }, bm = (r.bm || []).slice(), i = bm.indexOf(page);
      if (i < 0) bm.push(page); else bm.splice(i, 1);
      bm.sort(function (a, b) { return a - b; });
      r.bm = bm; r.at = Date.now(); d.files[path] = r;
      // marking a page means you want the book: it goes into Saved too
      if (i < 0 && !(d.saved[path] && d.saved[path].on)) d.saved[path] = { on: true, t: r.t || '', a: r.a || '', at: Date.now() };
      store(d);
      return i < 0;
    },
    setDone: function (path, on) { var d = load(), r = d.files[path] || { bm: [] }; r.done = !!on; r.at = Date.now(); delete r.gone; d.files[path] = r; store(d); },
    // your own order for the Saved shelf (newly saved books go to the front); stacks are "stack:<id>"
    reorder: function (keys) {
      var d = load(), now = Date.now();
      keys.forEach(function (k, i) {
        var s = k.indexOf('stack:') === 0 ? d.groups[k.slice(6)] : d.saved[k];
        if (s && s.o !== i) { s.o = i; s.at = now; }
      });
      store(d);
    },
    /* shelves: the Saved page is a set of shelves stacked down the page; books and collections sit on one */
    shelves: function () {
      var sh = load().shelves, l = Object.keys(sh).filter(function (k) { return sh[k].on; })
        .map(function (k) { return { id: k, name: sh[k].name || '', o: sh[k].o || 0 }; })
        .sort(function (x, y) { return x.o - y.o; });
      return l.length ? l : [{ id: 'main', name: '', o: 0 }];
    },
    addShelf: function () {
      var d = load(), now = Date.now(), l = R.shelves(), id = 'h' + now.toString(36);
      if (!d.shelves.main && l[0].id === 'main') d.shelves.main = { on: true, name: '', o: 0, at: now };
      d.shelves[id] = { on: true, name: '', o: l[l.length - 1].o + 1, at: now };
      store(d); return id;
    },
    renameShelf: function (id, name) {
      var d = load(), now = Date.now(), h = d.shelves[id] || (id === 'main' ? (d.shelves.main = { on: true, o: 0 }) : null); if (!h) return;
      h.name = String(name || '').trim().slice(0, 40); h.at = now; store(d);
    },
    deleteShelf: function (id) {
      var d = load(), now = Date.now(), l = R.shelves(); if (l.length < 2) return;
      var h = d.shelves[id]; if (!h) return; h.on = false; h.at = now;
      var to = l.filter(function (x) { return x.id !== id; })[0].id;
      [d.saved, d.groups].forEach(function (m) { Object.keys(m).forEach(function (k) { if (m[k].sh === id) { m[k].sh = to; m[k].at = now; } }); });
      store(d);
    },
    // after a drag: the full contents of each shelf, in order ("stack:<id>" for a collection)
    arrange: function (layout) {
      var d = load(), now = Date.now();
      Object.keys(layout).forEach(function (sh) {
        layout[sh].forEach(function (k, i) {
          var x = k.indexOf('stack:') === 0 ? d.groups[k.slice(6)] : d.saved[k];
          if (x && (x.o !== i || x.sh !== sh)) { x.o = i; x.sh = sh; x.at = now; }
        });
      });
      store(d);
    },
    /* lists: your own groupings, a book can be on several. Kept in the groups map;
       each list holds items {path: {on, t, a, at}}; books in an old collection count as on it. */
    lists: function () {
      var d = load(), g = d.groups;
      return Object.keys(g).filter(function (k) { return g[k].on; }).map(function (k) {
        var it = g[k].items || {}, paths = {};
        Object.keys(d.saved).forEach(function (p) { if (d.saved[p].g === k && !(it[p] && it[p].on === false)) paths[p] = { t: d.saved[p].t, a: d.saved[p].a, at: d.saved[p].at }; });
        Object.keys(it).forEach(function (p) { if (it[p].on !== false) paths[p] = it[p]; else delete paths[p]; });
        var items = Object.keys(paths).map(function (p) { return { path: p, t: paths[p].t, a: paths[p].a, at: paths[p].at || 0 }; }).sort(function (x, y) { return x.at - y.at; });
        // "used" = the last time you changed the list or read any book on it
        var used = g[k].at || 0; items.forEach(function (x) { var f = d.files[x.path]; if (f && f.at > used) used = f.at; });
        return { id: k, name: g[k].name === 'New stack' ? 'New collection' : g[k].name, at: g[k].at, used: used, created: g[k].c || g[k].at, items: items };
      }).sort(function (x, y) { return (x.created || 0) - (y.created || 0); });
    },
    newList: function (name) {
      var d = load(), now = Date.now(), id = 'l' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      d.groups[id] = { on: true, name: String(name || '').trim().slice(0, 60) || 'New list', c: now, at: now, items: {} };
      store(d); return id;
    },
    setPin: function (id, on) { var d = load(), g = d.groups[id]; if (!g) return; g.pin = !!on; g.at = Date.now(); store(d); },
    inList: function (id, path) { return R.lists().some(function (l) { return l.id === id && l.items.some(function (x) { return x.path === path; }); }); },
    setInList: function (id, path, on, info) {
      var d = load(), g = d.groups[id], now = Date.now(); if (!g) return;
      g.items = g.items || {};
      g.items[path] = on ? { on: true, t: (info && info.t) || '', a: (info && info.a) || '', at: now } : { on: false, at: now };
      if (!on && d.saved[path] && d.saved[path].g === id) { delete d.saved[path].g; d.saved[path].at = now; }
      g.at = now; store(d);
    },
    /* stacks: books grouped on the Saved shelf, like folders */
    stacks: function () { var g = load().groups; return Object.keys(g).filter(function (k) { return g[k].on; }).map(function (k) { return { id: k, name: g[k].name === 'New stack' ? 'New collection' : g[k].name, o: g[k].o, sh: g[k].sh, at: g[k].at }; }); },
    makeStack: function (a, b) {
      var d = load(), now = Date.now(), id = 's' + now.toString(36), A = d.saved[a], B = d.saved[b]; if (!A || !B) return '';
      var sameAuthor = a.split('/')[0] === b.split('/')[0];
      d.groups[id] = { on: true, name: sameAuthor ? (B.a || a.split('/')[0]) : 'New collection', o: B.o, sh: B.sh, at: now };
      A.g = id; A.at = now; B.g = id; B.at = now;
      store(d); return id;
    },
    addToStack: function (path, id) { var d = load(), s = d.saved[path]; if (!s || !d.groups[id]) return; s.g = id; s.at = Date.now(); store(d); },
    unstack: function (path) { var d = load(), s = d.saved[path]; if (!s) return; delete s.g; s.o = -1; s.at = Date.now(); store(d); },
    renameStack: function (id, name) { var d = load(), g = d.groups[id]; if (!g) return; g.name = String(name || '').trim().slice(0, 60) || 'Untitled collection'; g.at = Date.now(); store(d); },
    deleteStack: function (id) {
      var d = load(), g = d.groups[id], now = Date.now(); if (!g) return;
      g.on = false; g.at = now;
      Object.keys(d.saved).forEach(function (k) { if (d.saved[k].g === id) { delete d.saved[k].g; d.saved[k].at = now; } });
      store(d);
    },
    /* personal library: saved books. Removing keeps a dated "off" record so the other device learns of it. */
    /* Up next = saved and not started (or put back); Reading = started and not finished */
    isReading: function (path) { var r = load().files[path]; return !!(r && r.p && !r.gone && !r.later && !(r.done === true || (r.done !== false && r.n && r.p >= r.n - 1))); },
    inUpNext: function (path) { return R.isSaved(path) && !R.isReading(path); },
    toggleUpNext: function (path, info) {
      if (R.inUpNext(path)) { R.toggleSave(path, info); return false; }
      if (!R.isSaved(path)) R.toggleSave(path, info);
      if (R.isReading(path)) { var d = load(), r = d.files[path]; r.later = true; r.at = Date.now(); store(d); }   // back to Up next; its page, bookmarks and History stay
      return true;
    },
    isSaved: function (path) { var s = load().saved[path]; return !!(s && s.on); },
    toggleSave: function (path, info) {
      var d = load(), cur = d.saved[path], on = !(cur && cur.on);
      d.saved[path] = { on: on, t: (info && info.t) || (cur && cur.t) || '', a: (info && info.a) || (cur && cur.a) || '', at: Date.now() };
      store(d); return on;
    },
    saved: function () {
      var d = load(), s = d.saved, f = d.files;
      return Object.keys(s).filter(function (k) { return s[k].on; }).map(function (k) {
        var r = f[k] || {}; return { path: k, g: s[k].g, sh: s[k].sh, t: s[k].t || r.t, a: s[k].a || r.a, savedAt: s[k].at, o: s[k].o, p: r.p, n: r.n, at: r.at, done: r.done, bm: r.bm || [] };
      }).sort(function (x, y) {
        var xo = typeof x.o === 'number', yo = typeof y.o === 'number';
        if (xo && yo) return x.o - y.o;
        if (xo !== yo) return xo ? 1 : -1;                // not yet placed: in front
        return (y.savedAt || 0) - (x.savedAt || 0);
      });
    },
    bookmarked: function () {
      var d = load(), f = d.files;
      return Object.keys(f).filter(function (k) { return (f[k].bm || []).length && !(d.saved[k] && d.saved[k].on); })
        .map(function (k) { var r = f[k]; return { path: k, t: r.t, a: r.a, p: r.p, n: r.n, at: r.at, bm: r.bm }; })
        .sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
    },
    recent: function (n) {
      var f = load().files;
      var all = Object.keys(f).filter(function (k) { return f[k].p && !f[k].gone; })
        .map(function (k) { var r = f[k]; return { path: k, t: r.t, a: r.a, p: r.p, n: r.n, at: r.at, done: r.done, later: !!r.later, bm: r.bm || [] }; })
        .sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
      return n === 0 ? all : all.slice(0, n || 3);
    },
    history: function () { return R.recent(0); },
    // take a book out of history (and Continue reading); its page and bookmarks are kept
    hide: function (path) { var d = load(), r = d.files[path]; if (!r) return; r.gone = true; r.at = Date.now(); store(d); },
    /* first-page covers for the Saved shelf: small JPEGs kept on this device only */
    cover: function (path) { try { return (JSON.parse(localStorage.getItem('sgl-covers') || '{}')[path] || {}).u || ''; } catch (e) { return ''; } },
    setCover: function (path, url) {
      try {
        var c = JSON.parse(localStorage.getItem('sgl-covers') || '{}'); c[path] = { u: url, at: Date.now() };
        var k = Object.keys(c); if (k.length > 120) k.sort(function (x, y) { return c[x].at - c[y].at; }).slice(0, k.length - 120).forEach(function (x) { delete c[x]; });
        localStorage.setItem('sgl-covers', JSON.stringify(c));
      } catch (e) {}
    },
    user: null,
    // resolves once the cloud copy has been pulled in (or straight away when not signed in / offline)
    ready: null
  };
  window.SGLRead = R;

  /* ---------- sync ---------- */
  var F = null, ref = null, pushT = 0, readyFn = null, unsub = null;
  R.ready = new Promise(function (res) { readyFn = res; });
  function done() { if (readyFn) { readyFn(); readyFn = null; } }

  function push() {
    if (!ref) return;
    clearTimeout(pushT);
    pushT = setTimeout(function () {
      var d = load(); F.fs.setDoc(ref, { v: 1, files: d.files, saved: d.saved, groups: d.groups, shelves: d.shelves, at: Date.now() }).catch(function (e) { console.warn('sync push', e); });
    }, 1200);
  }

  function boot() {
    if (F) return F.p;
    F = {};
    F.p = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + V + '/firebase-firestore.js')
    ]).then(function (m) {
      F.app = m[0].initializeApp(CFG, 'solagratia');
      F.au = m[1]; F.fs = m[2];
      F.auth = m[1].getAuth(F.app);
      F.db = m[2].getFirestore(F.app);
      m[1].onAuthStateChanged(F.auth, function (u) {
        if (unsub) { unsub(); unsub = null; }
        R.user = u ? { email: u.email } : null;
        if (!u) { ref = null; try { localStorage.removeItem(ACCT); } catch (e) {} done(); paint(); return; }
        try { localStorage.setItem(ACCT, '1'); } catch (e) {}
        ref = F.fs.doc(F.db, 'users', u.uid, 'solagratia', 'reading');
        var first = true;
        unsub = F.fs.onSnapshot(ref, function (snap) {
          var sd = snap.exists() ? snap.data() : {}, L = load();
          var mf = merge(L.files, sd.files || {}), ms = merge(L.saved, sd.saved || {}), mg = merge(L.groups, sd.groups || {}), mh = merge(L.shelves, sd.shelves || {});
          var changed = JSON.stringify([mf, ms, mg, mh]) !== JSON.stringify([L.files, L.saved, L.groups, L.shelves]);
          var behind = JSON.stringify([mf, ms, mg, mh]) !== JSON.stringify([sd.files || {}, sd.saved || {}, sd.groups || {}, sd.shelves || {}]);
          if (changed) store({ v: 1, files: mf, saved: ms, groups: mg, shelves: mh }, true);
          if (first && behind) push();          // this device had reading the cloud didn't
          if (first) { first = false; done(); }
          paint();
        }, function (e) { console.warn('sync', e); done(); });
        paint();
      });
    }).catch(function (e) { console.warn('sync unavailable', e); done(); });
    setTimeout(done, 2500);                       // never hold the reader up for long
    return F.p;
  }
  var was = false; try { was = localStorage.getItem(ACCT) === '1'; } catch (e) {}
  if (was) boot(); else done();

  /* ---------- account button in the menu (discreet, next to the light/dark switch) ---------- */
  var ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="3.2" stroke="currentColor" stroke-width="1.6"/><path d="M3.8 16.5c.9-2.8 3.3-4.4 6.2-4.4s5.3 1.6 6.2 4.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var btn = null, box = null;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function paint() {
    if (!btn) return;
    btn.classList.toggle('on', !!R.user);
    var l = R.user ? 'Signed in, reading syncs' : 'Sign in to sync your reading';
    btn.setAttribute('aria-label', l); btn.title = l;
    var t = btn.querySelector('.acl'); if (t) t.textContent = R.user ? 'Synced' : 'Sign in';
    if (box && !box.hidden) fill();
  }
  function fill() {
    if (R.user) {
      box.innerHTML = '<p class="ac-t">Signed in as <b>' + esc(R.user.email || '') + '</b></p><p class="ac-s">Your place in each book and your bookmarks follow you between devices.</p><button type="button" class="ac-out">Sign out</button>';
      return;
    }
    box.innerHTML = '<form class="ac-f"><p class="ac-t">Sign in to sync your reading</p><p class="ac-s">Use your Ops Hub email and password.</p>' +
      '<input type="email" name="e" autocomplete="username" placeholder="Email" required>' +
      '<input type="password" name="p" autocomplete="current-password" placeholder="Password" required>' +
      '<button type="submit">Sign in</button><p class="ac-err" hidden></p></form>';
  }
  function setup() {
    var nav = document.querySelector('.nav'), tg = nav && nav.querySelector('.tg');
    if (!nav || !tg) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'ac'; btn.innerHTML = ICON + '<span class="acl"></span>';
    nav.insertBefore(btn, tg);
    box = document.createElement('div'); box.className = 'ac-box'; box.hidden = true;
    document.body.appendChild(box);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      box.hidden = !box.hidden;
      if (!box.hidden) { fill(); var r = btn.getBoundingClientRect(); box.style.top = Math.max(8, r.bottom + 8) + 'px'; box.style.right = Math.max(16, document.documentElement.clientWidth - r.right - 8) + 'px'; var i = box.querySelector('input'); if (i && window.matchMedia('(hover:hover)').matches) i.focus(); }
    });
    box.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target.closest('.ac-out')) { boot().then(function () { return F.au.signOut(F.auth); }).then(function () { box.hidden = true; }); }
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, err = f.querySelector('.ac-err'), b = f.querySelector('button');
      b.disabled = true; b.textContent = 'Signing in…'; err.hidden = true;
      boot().then(function () {
        if (!F.au) throw new Error('offline');
        return F.au.signInWithEmailAndPassword(F.auth, f.e.value.trim(), f.p.value);
      }).then(function () { box.hidden = true; }).catch(function (x) {
        var c = (x && x.code) || '';
        err.textContent = /invalid-credential|wrong-password|user-not-found|invalid-email/.test(c) ? 'That email and password didn’t match.' : c === 'auth/too-many-requests' ? 'Too many tries. Wait a minute and try again.' : 'Couldn’t reach the sign-in service. Check your connection.';
        err.hidden = false; b.disabled = false; b.textContent = 'Sign in';
      });
    });
    document.addEventListener('click', function () { if (box) box.hidden = true; });
    paint();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
