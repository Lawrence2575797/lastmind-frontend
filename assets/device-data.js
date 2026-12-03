/* Removes a deleted account's data from this browser. The app asks for it once the server has deleted the account (ask), and the account page does
   it (finish), where nothing that could save the old data again is running. The request is kept until it is done, so closing the tab does not lose it.
   A browser can be shared: if somebody else's work is here too, only what belongs to the deleted account goes, along with leftovers that carry no
   owner and may be private (the notes assistant's chat, unfinished answers). Otherwise everything LastMind keeps here goes. */
(function () {
  var ASK = 'lm-erase-account', KEEP = ['lm-under-age'];
  var DBS = ['LastMindDB', 'lm-lessons', 'lm-auth', 'lastmind-notes-cache', 'lastmind-notes-images', 'lastmind-football', 'lastmind-football-media', 'lastmind-football-scenes'];
  var UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var drop = function (k) { try { localStorage.removeItem(k); } catch (e) { /* blocked */ } };
  var keys = function () { try { return Object.keys(localStorage); } catch (e) { return []; } };
  var parse = function (t) { if (t && typeof t === 'object') return t; try { return JSON.parse(t); } catch (e) { return null; } };

  // opens a database only if it is already there, and gives up rather than hang
  function open(name) {
    return new Promise(function (resolve) {
      var rq, timer = setTimeout(function () { resolve(null); }, 4000);
      var done = function (d) { clearTimeout(timer); resolve(d); };
      try { rq = indexedDB.open(name); } catch (e) { return done(null); }
      rq.onupgradeneeded = function () { rq.transaction.abort(); };   // it was not there: do not create it
      rq.onsuccess = function () { done(rq.result); };
      rq.onerror = function (e) { if (e.preventDefault) e.preventDefault(); done(null); };
      rq.onblocked = function () { done(null); };
    });
  }
  // runs over every record: visit(store, key, value) returns true to delete it, or a new value as { put: value }
  async function each(name, visit) {
    var d = await open(name); if (!d) return;
    try {
      for (var s of Array.from(d.objectStoreNames)) {
        await new Promise(function (resolve, reject) {
          var tx = d.transaction(s, 'readwrite');
          tx.objectStore(s).openCursor().onsuccess = function (e) {
            var c = e.target.result; if (!c) return;
            if (visit(s, c.key, c.value)) c.delete();
            c.continue();
          };
          tx.oncomplete = resolve; tx.onerror = tx.onabort = function () { reject(tx.error || new Error(name)); };
        });
      }
    } finally { d.close(); }
  }

  // is somebody else's work kept in this browser?
  async function others(id) {
    var found = false;
    var other = function (u) { return u && u !== id; };
    var chat = function (key, value) {
      var m = new RegExp('^lm-tutor-v2:(' + UUID + ')$').exec(key), v = m && other(m[1]) && parse(value);
      if (v && Array.isArray(v.chat) && v.chat.some(function (x) { return x && x.who === 'me'; })) found = true;
    };
    var notes = function (key, value) {
      var m = new RegExp('^lastmind-notes-v2:(' + UUID + ')$').exec(key), v = m && other(m[1]) && parse(value);
      if (v && Array.isArray(v.nodes) && v.nodes.length) found = true;
    };
    keys().forEach(function (k) { chat(k, get(k)); notes(k, get(k)); });
    await each('lm-lessons', function (s, k, v) { chat(String(k), v); var m = new RegExp('^(' + UUID + '):').exec(String(k)); if (m && other(m[1])) found = true; });
    await each('lastmind-notes-cache', function (s, k, v) { notes(String(k), v); });
    await each('LastMindDB', function (s, k, v) { if (v && other(v.userId)) found = true; });
    return found;
  }

  async function erase(id, email) {
    var shared = await others(id);
    if (!shared) {
      keys().forEach(function (k) { if (k !== ASK && KEEP.indexOf(k) < 0) drop(k); });
      for (var n of DBS) await each(n, function () { return true; });
      return;
    }
    var mine = function (k) { return String(k).indexOf(id) >= 0; };
    // the pages and pictures in this account's notes, so that their history and copies can be found
    var pages = {}, pictures = {};
    var read = function (value) {
      var v = parse(value); if (!v || !Array.isArray(v.nodes)) return;
      v.nodes.forEach(function (n) { if (n && n.id) pages[n.id] = 1; });
      JSON.stringify(v, function (k, x) { if (k === 'img' && typeof x === 'string') pictures[x] = 1; return x; });
    };
    keys().forEach(function (k) { if (k.indexOf('lastmind-notes-v2') === 0 && mine(k)) read(get(k)); });
    await each('lastmind-notes-cache', function (s, k, v) { if (mine(k)) { read(v); return true; } });
    ['lastmind-notes-history-v1', 'lastmind-notes-assist-v1'].forEach(function (k) {
      var v = parse(get(k)); if (!v) return;
      delete v.__chat__;
      Object.keys(v).forEach(function (p) { if (pages[p]) delete v[p]; });
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { drop(k); }
    });
    var football = get('lm_football_save_v1_owner') === id;
    var leftover = function (k) { return /^(lm-draft:|lm-review-checkpoint:)/.test(k) || (football && /^lm_football_save_v1(_|$)/.test(k)); };
    keys().forEach(function (k) {
      var session = /^sb-.*-auth-token/.test(k) && mine(get(k));
      if (mine(k) && k !== ASK || leftover(k) || session) drop(k);
    });
    if (email && (get('lm-has-account') || '').toLowerCase() === email.toLowerCase()) drop('lm-has-account');
    await each('lastmind-notes-images', function (s, k) { return !!pictures[k]; });
    await each('LastMindDB', function (s, k, v) { return mine(k) || (v && v.userId === id); });
    await each('lm-auth', function (s, k, v) { return mine(k) || mine(typeof v === 'string' ? v : JSON.stringify(v) || ''); });
    await each('lm-lessons', function (s, k) { return mine(k); });
    await each('lastmind-football', function (s, k) { return mine(k) || leftover(String(k)); });
  }

  window.LMDeviceData = {
    ask: function (id, email) { try { localStorage.setItem(ASK, JSON.stringify({ id: id, email: email || '' })); return true; } catch (e) { return false; } },
    // true when everything asked for is gone (or nothing was asked for)
    finish: async function () {
      var a = parse(get(ASK)); if (!a || !new RegExp('^' + UUID + '$').test(a.id || '')) { drop(ASK); return null; }
      try { await erase(a.id, a.email); drop(ASK); try { sessionStorage.clear(); } catch (e) { /* blocked */ } return true; }
      catch (e) { console.error('LastMind: this browser’s copy could not be cleared.', e); return false; }
    },
    erase: erase,
  };
})();
