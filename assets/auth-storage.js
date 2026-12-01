/* Where the sign-in is kept. Normally the browser's localStorage, as before. When that is full the sign-in could not be saved at all: the page
   after logging in found nobody and sent the person back. Then it goes into IndexedDB, which has far more room. Only the sign-in's own entries
   are ever written or removed here: nothing else the app has saved is touched. Load straight after the Supabase library. */
(function () {
  var library = window.supabase;
  if (!library || !library.createClient || library.lmStorage) return;
  var memory = {};   // last resort, for a browser that allows neither

  function database() {
    return new Promise(function (resolve) {
      try {
        var rq = indexedDB.open('lm-auth', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
        rq.onsuccess = function () { resolve(rq.result); };
        rq.onerror = rq.onblocked = function () { resolve(null); };
        setTimeout(function () { resolve(null); }, 2000);
      } catch (e) { resolve(null); }
    });
  }
  // value undefined reads, null removes, anything else writes
  function spare(key, value) {
    return database().then(function (db) {
      if (!db) return value === undefined ? null : false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', value === undefined ? 'readonly' : 'readwrite'), store = tx.objectStore('kv');
          var rq = value === undefined ? store.get(key) : value === null ? store.delete(key) : store.put(value, key);
          tx.oncomplete = function () { db.close(); resolve(value === undefined ? (rq.result == null ? null : rq.result) : true); };
          tx.onerror = tx.onabort = function () { db.close(); resolve(value === undefined ? null : false); };
        } catch (e) { db.close(); resolve(value === undefined ? null : false); }
      });
    });
  }
  function drop(key) { try { localStorage.removeItem(key); } catch (e) { /* blocked */ } }

  var storage = {
    getItem: function (key) {
      var here = null;
      try { here = localStorage.getItem(key); } catch (e) { here = null; }
      if (here !== null) return Promise.resolve(here);
      return spare(key).then(function (v) { return v !== null ? v : (key in memory ? memory[key] : null); });
    },
    setItem: function (key, value) {
      delete memory[key];
      try { localStorage.setItem(key, value); return spare(key, null).then(function () {}); }
      catch (e) {
        // full or blocked: the older copy must go, or it would be read instead of this one
        drop(key);
        try { localStorage.setItem(key, value); return spare(key, null).then(function () {}); }
        catch (again) { return spare(key, value).then(function (ok) { if (!ok) memory[key] = value; }); }
      }
    },
    removeItem: function (key) {
      delete memory[key]; drop(key);
      return spare(key, null).then(function () {});
    },
  };

  var make = library.createClient;
  var wrapped = {};
  Object.keys(library).forEach(function (k) { wrapped[k] = library[k]; });
  wrapped.lmStorage = storage;
  wrapped.createClient = function (url, key, options) {
    var o = Object.assign({}, options);
    o.auth = Object.assign({ storage: storage }, o.auth);
    return make(url, key, o);
  };
  window.supabase = wrapped;
})();
