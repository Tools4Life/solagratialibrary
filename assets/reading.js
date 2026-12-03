/* Reading progress and bookmarks, kept on this device.
   One record per book, keyed by its path in the library ("Author/file.pdf").
   Sync across devices will plug in here later, so every read and write goes through this file. */
(function () {
  'use strict';
  var KEY = 'sgl-reading';
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.files) return d; } catch (e) {}
    return { v: 1, files: {} };
  }
  function store(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var R = {
    get: function (path) { return load().files[path] || null; },
    save: function (path, patch) {
      var d = load(), r = d.files[path] || { bm: [] };
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) r[k] = patch[k];
      r.at = Date.now();
      d.files[path] = r; store(d); return r;
    },
    toggleBm: function (path, page) {
      var d = load(), r = d.files[path] || { bm: [] }, bm = (r.bm || []).slice(), i = bm.indexOf(page);
      if (i < 0) bm.push(page); else bm.splice(i, 1);
      bm.sort(function (a, b) { return a - b; });
      r.bm = bm; r.at = Date.now(); d.files[path] = r; store(d);
      return i < 0;
    },
    remove: function (path) { var d = load(); delete d.files[path]; store(d); },
    recent: function (n) {
      var f = load().files;
      return Object.keys(f).map(function (k) { var r = f[k]; return { path: k, t: r.t, a: r.a, p: r.p, n: r.n, at: r.at, bm: r.bm || [] }; })
        .filter(function (r) { return r.p; })
        .sort(function (x, y) { return (y.at || 0) - (x.at || 0); })
        .slice(0, n || 3);
    }
  };
  window.SGLRead = R;
})();
