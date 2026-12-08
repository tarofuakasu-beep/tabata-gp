/*!
 * TGPWake — TABATA GRAND PRIX 画面スリープ防止
 * 1) Screen Wake Lock API (navigator.wakeLock.request('screen'))
 * 2) フォールバック: NoSleep.js 方式（muted / playsinline / loop の極小動画を再生し続ける）
 *    NoSleep.js (c) Rich Tibbett, MIT License の手法を参考にした独自実装。
 *    埋め込み動画は ffmpeg で自作した 16x16・黒・無音・4秒のもの（外部取得なし）。
 *
 * API（グローバルは window.TGPWake のみ）:
 *   TGPWake.enable()   … ユーザー操作の中で呼ぶ。Promise<boolean>（例外は投げない）
 *   TGPWake.disable()  … 解除
 *   TGPWake.onchange = function(active:boolean){}
 *   TGPWake.active     … 現在スリープ防止が効いているか（読み取り専用）
 */
(function () {
  'use strict';

  var MP4 = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAM0bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAD6AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAl50cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAD6AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAA+gAAAAAAABAAAAAAHWbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAABAAAABAABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABgW1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAUFzdGJsAAAAuXN0c2QAAAAAAAAAAQAAAKlhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAAL2F2Y0MBQsAe/+EAFmdCwB7ZHsBEAAADAAQAAAMACDxYuSABAAZoy4BlEyAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAFTAAABUwAAAAYc3R0cwAAAAAAAAABAAAABAAAQAAAAAAUc3RzcwAAAAAAAAABAAAAAQAAABxzdHNjAAAAAAAAAAEAAAABAAAABAAAAAEAAAAkc3RzegAAAAAAAAAAAAAABAAAAoYAAAALAAAACwAAAAoAAAAUc3RjbwAAAAAAAAABAAADZAAAAGJ1ZHRhAAAAWm1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALWlsc3QAAAAlqXRvbwAAAB1kYXRhAAAAAQAAAABMYXZmNjAuMTYuMTAwAAAACGZyZWUAAAKubWRhdAAAAnIGBf//btxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0zIGRlYmxvY2s9MTotMzotMyBhbmFseXNlPTB4MToweDExMSBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9Mi4wMDowLjcwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MCBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tNCB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0wIHdlaWdodHA9MCBrZXlpbnQ9MjUwIGtleWludF9taW49MSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9NTEuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMjAAgAAAAAxliIQGs5yYoAAiS4AAAAAHQZo4DWc6gAAAAAdBmlQDOc6gAAAABkGaYBjOdQ==';
  var WEBM = 'data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIzEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggEeTbuMU6uEHFO7a1OsggId7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAwV0GNTGF2ZjYwLjE2LjEwMESJiECvQAAAAAAAFlSua8GuAQAAAAAAADjXgQFzxYgJQFha8JY0ipyBACK1nIN1bmSIgQCGhVZfVlA4g4EBI+ODhDuaygDgibCBELqBEJqBAhJUw2f8c3OgY8CAZ8iaRaOHRU5DT0RFUkSHjUxhdmY2MC4xNi4xMDBzc9ZjwItjxYgJQFha8JY0imfIoUWjh0VOQ09ERVJEh5RMYXZjNjAuMzEuMTAyIGxpYnZweGfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDQuMDAwMDAwMDAwAB9DtnX554EAo6OBAACAEAIAnQEqEAAQAABHCIWFiJmEiAICAAwNYAD+/6tQgKOZgQPoALEBAAEQEAAYADA/9AwAAAD+/6tQgKOZgQfQALEBAAEQEAAYADA/9AwAAAD+/6tQgKOZgQu4ALEBAAEQEAAYADA/9AwAAAD+/6tQgBxTu2uRu4+zgQC3iveBAfGCAZ/wgQM=';

  var nav = typeof navigator !== 'undefined' ? navigator : {};
  var hasNative = !!(nav.wakeLock && typeof nav.wakeLock.request === 'function');
  var ua = nav.userAgent || '';
  var isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
  var standalone = false;
  try {
    standalone = nav.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  } catch (e) {}
  // iOS のホーム画面アプリ(standalone)では iOS 18.4 未満で Wake Lock が「成功するのに効かない」
  // 不具合があるため、動画方式を併用する。
  var alwaysVideo = isIOS && standalone;

  var want = false;      // 有効化を要求中か
  var sentinel = null;   // WakeLockSentinel
  var pending = null;    // 取得中の Promise（二重取得防止）
  var video = null;
  var videoOn = false;   // 動画が実際に再生中か
  var lastActive = false;
  var retryTimer = 0;

  function isActive() { return !!sentinel || videoOn; }

  function notify() {
    var a = isActive();
    if (a === lastActive) return;
    lastActive = a;
    var fn = api.onchange;
    if (typeof fn === 'function') { try { fn(a); } catch (e) {} }
  }

  function visible() {
    return typeof document === 'undefined' || document.visibilityState !== 'hidden';
  }

  /* ---------- 動画フォールバック ---------- */
  function ensureVideo() {
    if (video) return video;
    try {
      var v = document.createElement('video');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('muted', '');
      v.setAttribute('loop', '');
      v.setAttribute('aria-hidden', 'true');
      v.setAttribute('tabindex', '-1');
      v.setAttribute('disablepictureinpicture', '');
      v.setAttribute('disableremoteplayback', '');
      v.setAttribute('title', 'TGPWake');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.preload = 'auto';
      // 実質見えない 1px・透明。WebKit は「画面外の muted 動画」を自動停止することがあるため、
      // 完全な画面外ではなく左上隅 1px・opacity ほぼ 0・操作不可で置く。
      v.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;' +
        'pointer-events:none;z-index:-1;border:0;margin:0;padding:0;background:transparent';
      var s1 = document.createElement('source'); s1.src = WEBM; s1.type = 'video/webm';
      var s2 = document.createElement('source'); s2.src = MP4; s2.type = 'video/mp4';
      v.appendChild(s1); v.appendChild(s2);
      // 古い iOS で loop が止まる問題への NoSleep.js 同様の対策
      v.addEventListener('timeupdate', function () {
        if (v.currentTime > 0.5) { try { v.currentTime = Math.random() * 0.4; } catch (e) {} }
      });
      v.addEventListener('playing', function () { videoOn = true; notify(); });
      v.addEventListener('pause', function () { videoOn = false; notify(); });
      v.addEventListener('ended', function () { if (want) playVideo(); });
      (document.body || document.documentElement).appendChild(v);
      video = v;
    } catch (e) { video = null; }
    return video;
  }

  function playVideo() {
    var v = ensureVideo();
    if (!v) return Promise.resolve(false);
    try {
      if (!v.paused && videoOn) return Promise.resolve(true);
      var p = v.play();
      if (p && typeof p.then === 'function') {
        return p.then(function () {
          if (!want) { try { v.pause(); } catch (e) {} return false; }
          videoOn = true; notify(); return true;
        }, function () { videoOn = false; notify(); return false; });
      }
      return Promise.resolve(!v.paused);
    } catch (e) { return Promise.resolve(false); }
  }

  function stopVideo() {
    if (!video) return;
    try { video.pause(); } catch (e) {}
    videoOn = false;
  }

  /* ---------- Wake Lock API ---------- */
  function onRelease() {
    sentinel = null;
    notify();
    // ページが表示中なのに解放された（OS都合など）場合は少し待って再取得
    if (want && visible()) {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(function () { if (want && visible() && !sentinel) acquire(false); }, 1000);
    }
  }

  function requestNative() {
    if (!hasNative) return Promise.resolve(false);
    try {
      return nav.wakeLock.request('screen').then(function (s) {
        if (!want) { try { s.release(); } catch (e) {} return false; }
        if (sentinel && sentinel !== s) { try { sentinel.release(); } catch (e) {} }
        sentinel = s;
        try { s.addEventListener('release', onRelease); } catch (e) {}
        notify();
        return true;
      }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  // fromGesture: ユーザー操作の同期区間内か（動画の play() をジェスチャー内で始めるため）
  function acquire(fromGesture) {
    if (!want) return Promise.resolve(false);
    if (pending) return pending;
    if (sentinel && (!alwaysVideo || videoOn)) return Promise.resolve(true);

    var videoP = null;
    // ネイティブ非対応 / iOS standalone は、ジェスチャーが生きている同期区間で動画を開始
    if (!hasNative || alwaysVideo) videoP = playVideo();
    else if (fromGesture) ensureVideo(); // 後で使う可能性に備えて用意だけ

    var p = (sentinel ? Promise.resolve(true) : requestNative()).then(function (ok) {
      if (ok && !alwaysVideo) { stopVideo(); return true; }
      if (ok && videoP) return videoP.then(function () { return true; });
      if (ok) return true;
      // ネイティブ拒否・失敗 → 動画フォールバック
      return (videoP || playVideo());
    }).then(function (r) { pending = null; notify(); return !!r || isActive(); },
            function () { pending = null; notify(); return isActive(); });
    pending = p;
    return p;
  }

  /* ---------- 公開 API ---------- */
  var api = {
    onchange: null,
    enable: function () {
      want = true;
      try { return acquire(true); } catch (e) { return Promise.resolve(false); }
    },
    disable: function () {
      want = false;
      clearTimeout(retryTimer);
      var s = sentinel; sentinel = null;
      if (s) { try { s.removeEventListener('release', onRelease); } catch (e) {}
               try { var r = s.release(); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
      stopVideo();
      notify();
    }
  };
  try {
    Object.defineProperty(api, 'active', { get: isActive, enumerable: true });
    Object.defineProperty(api, 'method', {
      get: function () { return sentinel ? (videoOn ? 'both' : 'wakelock') : (videoOn ? 'video' : null); },
      enumerable: true
    });
  } catch (e) { api.active = false; }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (!want) return;
      if (visible()) { acquire(false); }
      else { videoOn = false; notify(); } // バックグラウンドでは動画もロックも外れる
    });
    // iOS のバックフォワードキャッシュ復帰対策
    window.addEventListener('pageshow', function () { if (want && visible()) acquire(false); });
  }

  window.TGPWake = api;
})();
