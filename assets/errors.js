/* Tells LastMind when a page breaks, so it can be fixed before anyone has to write in.
   Sends only: what failed, where in the code, and the page address without its query or hash. Never anything a student typed. At most 5 reports a page, repeats skipped. */
(function () {
  var URL_ = 'https://lastmind-compile-backend.onrender.com/log-error', sent = 0, seen = {};
  function send(where, message, detail) {
    try {
      message = String(message || '').slice(0, 300); if (!message || sent >= 5) return;
      var key = where + message; if (seen[key]) return; seen[key] = 1; sent++;
      // browser noise that is not ours
      if (/ResizeObserver loop|Script error\.?$|Load failed$|NetworkError|Failed to fetch|AbortError/i.test(message)) return;
      var body = JSON.stringify({ where: where, message: message, detail: String(detail || '').slice(0, 1200), page: location.origin + location.pathname });
      if (navigator.sendBeacon && navigator.sendBeacon(URL_, new Blob([body], { type: 'application/json' }))) return;
      fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener('error', function (e) {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) return send('file-not-loaded', 'could not load ' + String(e.target.src || e.target.href).replace(/[?#].*$/, ''));
    send('script ' + String(e.filename || '').replace(/^.*\//, '').replace(/[?#].*$/, '') + ':' + (e.lineno || 0), e.message, e.error && e.error.stack);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason; send('promise', r && r.message ? r.message : r, r && r.stack);
  });
  window.lmReportError = send;
})();
