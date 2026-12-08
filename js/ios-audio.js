/* ios-audio.js — iPhone Safari / ホーム画面アプリ向け Web Audio 対策
 * 公開するグローバルは window.TGPAudio のみ。
 * 使い方: AudioContext 作成直後に TGPAudio.attach(ac) を呼ぶ。
 */
(function () {
  'use strict';
  if (window.TGPAudio) return;

  var w = window, d = document, nav = navigator;
  var ac = null;            // 紐付けた AudioContext
  var unlocked = false;     // ユーザー操作でアンロック済みか
  var needTap = false;      // interrupted 等で次のタップ待ちか
  var htmlAudio = null;     // フォールバック用の無音 <audio>
  var listening = false;
  var GESTURES = ['touchend', 'pointerdown', 'keydown', 'click'];

  // 1) iOS 17+: 消音スイッチ中でも鳴るよう「再生」カテゴリに（AudioContext生成前に実行）
  var hasSession = false;
  try {
    if (nav.audioSession && 'type' in nav.audioSession) {
      nav.audioSession.type = 'playback';
      hasSession = true;
    }
  } catch (e) {}

  // iOS（iPadOS のデスクトップUA含む）判定
  var isIOS = /iP(hone|od|ad)/.test(nav.userAgent) ||
    (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);

  // 短い無音WAV(16bit mono 8kHz 0.1秒)を data URI で生成
  function silentWav() {
    var rate = 8000, n = 800, size = 44 + n * 2, b = new Uint8Array(size), v = new DataView(b.buffer);
    function s(o, t) { for (var i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }
    s(0, 'RIFF'); v.setUint32(4, size - 8, true); s(8, 'WAVE');
    s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    s(36, 'data'); v.setUint32(40, n * 2, true); // 以降はゼロ=無音
    var bin = '';
    for (var i = 0; i < size; i++) bin += String.fromCharCode(b[i]);
    return 'data:audio/wav;base64,' + btoa(bin);
  }

  // 3) audioSession が無い古いiOS用: 無音<audio>をループ再生して再生カテゴリ化
  function playHtmlAudio() {
    if (hasSession || !isIOS) return;
    try {
      if (!htmlAudio) {
        htmlAudio = d.createElement('audio');
        htmlAudio.src = silentWav();
        htmlAudio.loop = true;
        htmlAudio.preload = 'auto';
        htmlAudio.controls = false;
        htmlAudio.disableRemotePlayback = true;
        htmlAudio.setAttribute('playsinline', '');
        htmlAudio.setAttribute('webkit-playsinline', '');
        htmlAudio.setAttribute('x-webkit-airplay', 'deny');
        htmlAudio.setAttribute('aria-hidden', 'true');
      }
      if (htmlAudio.paused) {
        var p = htmlAudio.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function isStopped() {
    return !ac || ac.state === 'suspended' || ac.state === 'interrupted';
  }

  // 停止中なら resume を試みる
  function tryResume() {
    if (!ac || ac.state === 'closed' || !isStopped()) return Promise.resolve();
    try {
      var p = ac.resume();
      return (p && p.then ? p : Promise.resolve()).then(function () {
        if (ac.state === 'running') needTap = false;
      }, function () {});
    } catch (e) { return Promise.resolve(); }
  }

  // 1サンプルの無音バッファを鳴らしてアンロック
  function kick() {
    if (!ac || ac.state === 'closed') return;
    try {
      var buf = ac.createBuffer(1, 1, ac.sampleRate || 22050);
      var src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      if (src.start) src.start(0); else src.noteOn(0);
    } catch (e) {}
  }

  // ユーザー操作時: アンロック or 中断からの復帰（同期的に実行すること）
  function onGesture() {
    if (!ac) return;
    playHtmlAudio(); // 未再生/一時停止中のときだけ play される
    if (!unlocked || needTap || isStopped()) {
      tryResume();
      kick();
      if (ac.state === 'running') { unlocked = true; needTap = false; }
      else {
        // resume は非同期で running になることがある
        setTimeout(function () { if (ac && ac.state === 'running') { unlocked = true; needTap = false; } }, 0);
      }
    }
  }

  function onVisible() {
    if (d.visibilityState === 'hidden') {
      // バックグラウンドでロック画面に再生コントロールが出ないよう止める
      if (htmlAudio && !htmlAudio.paused) try { htmlAudio.pause(); } catch (e) {}
      return;
    }
    if (unlocked && htmlAudio && htmlAudio.paused) playHtmlAudio();
    if (isStopped()) { needTap = true; tryResume(); }
  }

  function listen() {
    if (listening) return;
    listening = true;
    var opt = { capture: true, passive: true };
    GESTURES.forEach(function (t) { w.addEventListener(t, onGesture, opt); });
    d.addEventListener('visibilitychange', onVisible);
    w.addEventListener('pageshow', onVisible);
    w.addEventListener('focus', onVisible);
  }

  // 2) AudioContext を紐付け
  function attach(ctx) {
    if (!ctx || ctx === ac) return ctx;
    ac = ctx;
    unlocked = false; // 最初のユーザー操作で確定させる
    needTap = false;
    var prev = ac.onstatechange;
    ac.onstatechange = function (ev) {
      // interrupted（電話・Siri等）や suspended → 次のタップで resume
      if (isStopped()) needTap = true;
      else if (ac.state === 'running') needTap = false;
      if (typeof prev === 'function') try { prev.call(this, ev); } catch (e) {}
    };
    listen();
    // attach 自体がユーザー操作中に呼ばれることが多いので即アンロックを試す
    onGesture();
    return ctx;
  }

  w.TGPAudio = {
    attach: attach,
    unlock: onGesture,                      // 任意のタップハンドラ内から手動アンロック
    resume: tryResume,
    isLocked: function () { return !ac || !unlocked || isStopped(); },
    state: function () { return ac ? ac.state : 'none'; },
    info: function () {
      return {
        state: ac ? ac.state : 'none',
        unlocked: unlocked,
        needTap: needTap,
        audioSession: hasSession ? nav.audioSession.type : null,
        htmlFallback: !!(htmlAudio && !htmlAudio.paused),
        ios: isIOS
      };
    }
  };
})();
