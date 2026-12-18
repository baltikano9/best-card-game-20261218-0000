/* Tidebound Duels: input, turn flow, animation timing and ?shot= staging. */
(function () {
  'use strict';
  var T = window.Tide;
  var R = T.rules;
  var A = T.ai;
  var V = T.render;
  var S = T.audio;

  // Animation pacing in milliseconds, kept in one place so a match stays about a few minutes long.
  var PACE = { intent: 1000, perCard: 650, beforeClash: 450, clashHold: 2600, beforeEnd: 500 };

  var state = null;
  var ui = { selected: -1, busy: false, frozen: false };
  var params = new URLSearchParams(window.location.search);
  window.__shotReady = false;

  // True when nothing in the player's hand can be played this turn.
  function stuck(s) {
    return !s.player.hand.some(function (c, i) { return R.canPlay(s, s.player, i); });
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function paint() {
    V.renderTable(state, ui);
  }

  function showEffects(effects) {
    effects.forEach(function (fx) {
      V.floatOn(fx.side === 'player' ? 'youPanel' : 'oppPanel', fx.text, fx.cls);
    });
  }

  // ---- starting and restarting ---------------------------------------------

  function startDuel() {
    var seed = params.has('seed') ? parseInt(params.get('seed'), 10) || 1 : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    state = R.newGame(seed);
    state.log = 'Round 1. Spend your energy on cards, then End Turn.';
    ui.selected = -1;
    ui.busy = false;
    V.clearClash();
    V.showScreen('table');
    paint();
    S.play('deal');
  }

  // ---- the player's turn ----------------------------------------------------

  function playerPlay(idx) {
    if (ui.busy || !state || state.phase !== 'player') return;
    var side = state.player;
    var card = side.hand[idx];
    if (!card) return;
    if (!R.canPlay(state, side, idx)) {
      state.log = side.board.length >= R.BOARD_MAX ? 'Your board is full (5 cards).' : 'Not enough energy for ' + card.name + '.';
      ui.selected = -1;
      S.play('deny');
      paint();
      return;
    }
    var res = R.playCard(state, side, idx);
    ui.selected = -1;
    state.log = 'You play ' + res.card.name + (res.note ? ': ' + res.note + '.' : '.');
    if (stuck(state)) state.log += ' Nothing else fits. Press Space to end your turn.';
    S.play('play');
    paint();
    showEffects(res.effects);
  }

  function selectCard(idx) {
    if (ui.busy || !state || state.phase !== 'player') return;
    if (!state.player.hand[idx]) return;
    ui.selected = ui.selected === idx ? -1 : idx;
    if (ui.selected >= 0) state.log = 'Selected ' + state.player.hand[idx].name + '. Press Enter to play it.';
    paint();
  }

  // ---- the opponent's turn and the clash -------------------------------------

  async function endTurn() {
    if (ui.busy || ui.frozen || !state || state.phase !== 'player') return;
    ui.busy = true;
    ui.selected = -1;
    state.phase = 'opp';
    var plan = A.plan(state);
    state.log = plan.intent;
    paint();
    await sleep(PACE.intent);

    for (var i = 0; i < plan.cards.length; i++) {
      var idx = state.opp.hand.indexOf(plan.cards[i]);
      if (idx < 0 || !R.canPlay(state, state.opp, idx)) continue;
      var res = R.playCard(state, state.opp, idx);
      S.play('play');
      paint();
      showEffects(res.effects);
      await sleep(PACE.perCard);
    }
    await sleep(PACE.beforeClash);

    var rec = R.clash(state);
    state.log = rec.winner === 'tie' ? 'The tides cancel out.' : rec.winner === 'player' ? 'Your tide is stronger!' : 'The Tidekeeper’s tide is stronger.';
    V.renderClash(rec);
    V.shake();
    S.play('clash');
    paint();
    if (rec.target) {
      var board = rec.target === 'opp' ? 'oppBoard' : 'youBoard';
      var panel = rec.target === 'opp' ? 'oppPanel' : 'youPanel';
      V.floatOn(board, '-' + rec.diff, 'big hit');
      if (rec.blocked) V.floatOn(panel, 'Blocked ' + rec.blocked, 'shield');
    }
    await sleep(PACE.clashHold);

    var next = R.advance(state);
    V.clearClash();
    if (next === 'over') {
      state.log = '';
      paint();
      await sleep(PACE.beforeEnd);
      showEnd();
      return;
    }
    state.log = 'Round ' + state.round + '. New energy, new cards. Your move.';
    if (stuck(state)) state.log += ' Nothing is playable; press Space.';
    S.play('deal');
    ui.busy = false;
    paint();
  }

  function showEnd() {
    V.renderEnd(state);
    V.showScreen('end');
    S.play(state.winner === 'player' ? 'win' : 'lose');
    ui.busy = false;
  }

  // ---- input -----------------------------------------------------------------

  function toggleMute() {
    V.setMute(S.toggle());
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || ui.frozen) return;
    S.unlock();
    var k = e.key;
    if (k === 'm' || k === 'M') {
      toggleMute();
      return;
    }
    var screen = V.current();
    if (screen === 'title') {
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        startDuel();
      }
    } else if (screen === 'end') {
      if (k === 'r' || k === 'R' || k === 'Enter') {
        e.preventDefault();
        startDuel();
      }
    } else if (k >= '1' && k <= '6') {
      selectCard(parseInt(k, 10) - 1);
    } else if (k === 'Enter') {
      e.preventDefault();
      if (ui.selected >= 0) playerPlay(ui.selected);
    } else if (k === ' ') {
      e.preventDefault();
      endTurn();
    } else if (k === 'Escape') {
      ui.selected = -1;
      if (state) paint();
    }
  });

  document.addEventListener('pointerdown', function () { S.unlock(); });

  document.addEventListener('click', function (e) {
    if (ui.frozen) return;
    S.unlock();
    var t = e.target;
    if (t.closest('#startBtn') || t.closest('#againBtn')) {
      startDuel();
    } else if (t.closest('#endTurnBtn')) {
      endTurn();
    } else if (t.closest('#muteBtn')) {
      toggleMute();
    } else {
      var card = t.closest('#hand .card');
      if (card) playerPlay(parseInt(card.getAttribute('data-idx'), 10));
    }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });

  // ---- ?shot= staging --------------------------------------------------------
  // Frozen, deterministic renders for the hand-in screenshots. They run the game's own
  // rules and AI on a seeded deck, then render once with every animation switched off.

  function playPair(side) {
    var best = null;
    var hand = side.hand;
    for (var i = 0; i < hand.length; i++) {
      for (var j = i + 1; j < hand.length; j++) {
        if (hand[i].suit === hand[j].suit && hand[i].cost + hand[j].cost <= side.energy - 2) {
          var v = hand[i].power + hand[j].power;
          if (!best || v > best.v) best = { v: v, a: hand[i], b: hand[j] };
        }
      }
    }
    var picks = best ? [best.a, best.b] : hand.slice().sort(function (x, y) { return x.cost - y.cost; }).slice(0, 2);
    picks.forEach(function (c) {
      var k = side.hand.indexOf(c);
      if (R.canPlay(state, side, k)) R.playCard(state, side, k);
    });
  }

  function stageTable(seed) {
    state = R.newGame(seed);
    state.round = 4;
    state.player.life = 17;
    state.opp.life = 14;
    state.player.shield = 3;
    R.beginRound(state);
    playPair(state.player);
    var plan = A.plan(state);
    plan.cards.forEach(function (c) {
      var k = state.opp.hand.indexOf(c);
      if (k >= 0 && R.canPlay(state, state.opp, k)) R.playCard(state, state.opp, k);
    });
    R.drawUp(state, state.player);
    R.drawUp(state, state.opp);
    state.phase = 'player';
    state.log = plan.intent;
    V.showScreen('table');
    paint();
  }

  function stageEnd(seed, won) {
    state = R.newGame(seed);
    state.round = won ? 7 : 6;
    state.roundsPlayed = state.round;
    state.biggest = won ? 9 : 7;
    state.player.life = won ? 12 : 0;
    state.opp.life = won ? 0 : 8;
    R.endGame(state, won ? 'player' : 'opp', 'ko');
    V.renderEnd(state);
    V.showScreen('end');
  }

  function stageShot(kind, seed) {
    ui.frozen = true;
    document.body.classList.add('frozen');
    if (kind === 'table') stageTable(seed);
    else if (kind === 'win') stageEnd(seed, true);
    else if (kind === 'loss') stageEnd(seed, false);
    else V.showScreen('title');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { window.__shotReady = true; });
    });
  }

  V.renderTitle();
  V.setMute(S.isMuted());
  if (params.has('shot')) stageShot(params.get('shot'), parseInt(params.get('seed'), 10) || 7);
  else V.showScreen('title');
})();
