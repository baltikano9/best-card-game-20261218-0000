/* Tidebound Duels: tiny WebAudio blips. Silent until the first user interaction; M or the button mutes. */
(function () {
  'use strict';
  var T = (window.Tide = window.Tide || {});
  var ctx = null;
  var muted = false;
  var tried = false;

  // Browsers only allow audio after a gesture, so the context is created on the first one.
  function unlock() {
    if (tried) return;
    tried = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, when, dur, type, vol, slideTo) {
    var t = ctx.currentTime + when;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  var SOUNDS = {
    deal: function () { tone(660, 0, 0.06, 'triangle', 0.06); tone(880, 0.05, 0.06, 'triangle', 0.05); },
    play: function () { tone(330, 0, 0.09, 'square', 0.05, 440); tone(520, 0.08, 0.1, 'square', 0.05); },
    deny: function () { tone(160, 0, 0.14, 'sawtooth', 0.05, 110); },
    clash: function () { tone(220, 0, 0.35, 'sawtooth', 0.09, 55); tone(90, 0.02, 0.4, 'square', 0.07, 40); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.12, 0.22, 'triangle', 0.08); }); },
    lose: function () { [440, 370, 311, 220].forEach(function (f, i) { tone(f, i * 0.18, 0.3, 'sawtooth', 0.06); }); }
  };

  function play(name) {
    if (!ctx || muted || !SOUNDS[name]) return;
    try { SOUNDS[name](); } catch (e) { /* audio is optional */ }
  }

  function toggle() {
    muted = !muted;
    return muted;
  }

  T.audio = { unlock: unlock, play: play, toggle: toggle, isMuted: function () { return muted; } };
})();
