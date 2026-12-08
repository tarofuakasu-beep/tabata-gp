/* TABATA GRAND PRIX - Service Worker 登録
 * https: または localhost のときだけ登録。file:// や claude.ai の枠内（iframe）では何もしない。
 * 新バージョンは次回起動時に反映（SW側で skipWaiting + clients.claim）。 */
(function () {
  try {
    if (!('serviceWorker' in navigator)) return;
    var host = location.hostname;
    var isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    if (!(location.protocol === 'https:' || isLocal)) return;
    var framed = false;
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    if (framed) return;
    if (/(^|\.)claude\.ai$|claudeusercontent\.com$/.test(host)) return;

    var register = function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  } catch (e) { /* 何もしない */ }
})();
