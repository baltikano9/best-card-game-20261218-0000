/* Tidebound Duels: game state, energy, playing cards, synergy scoring, clash resolution, win/loss. */
(function () {
  'use strict';
  var T = (window.Tide = window.Tide || {});
  var D = T.deck;

  var MAX_ROUND = 9;
  var BOARD_MAX = 5;
  var HAND_SIZE = 5;
  var HAND_CAP = 6;
  var START_LIFE = 20;
  var SHIELD_VALUE = 3;

  function makeSide(name, owner, rng) {
    return {
      name: name,
      owner: owner,
      life: START_LIFE,
      shield: 0,
      energy: 0,
      energyMax: 0,
      surge: 0,
      hand: [],
      board: [],
      deck: D.shuffle(D.buildDeck(owner), rng),
      discard: []
    };
  }

  function foeOf(s, side) {
    return side === s.player ? s.opp : s.player;
  }

  function newGame(seed) {
    var rng = D.mulberry32(seed);
    var s = {
      seed: seed,
      rng: rng,
      round: 1,
      phase: 'player', // player | opp | over
      player: makeSide('You', 'p', rng),
      opp: makeSide('The Tidekeeper', 'o', rng),
      log: '',
      lastClash: null,
      biggest: 0,
      roundsPlayed: 0,
      winner: null,
      reason: ''
    };
    beginRound(s);
    return s;
  }

  // Draw n cards, reshuffling the discard pile when the deck runs dry.
  function draw(s, side, n) {
    var got = [];
    for (var i = 0; i < n; i++) {
      if (side.deck.length === 0) {
        if (side.discard.length === 0) break;
        side.deck = D.shuffle(side.discard, s.rng);
        side.discard = [];
      }
      var card = side.deck.pop();
      card.fresh = 'deal';
      side.hand.push(card);
      got.push(card);
    }
    return got;
  }

  function drawUp(s, side) {
    return draw(s, side, Math.max(0, HAND_SIZE - side.hand.length));
  }

  // Energy = min(2 + round, 7), plus any Surge saved from the round before.
  function beginRound(s) {
    var base = Math.min(2 + s.round, 7);
    [s.player, s.opp].forEach(function (side) {
      side.energyMax = base + side.surge;
      side.energy = side.energyMax;
      side.surge = 0;
      drawUp(s, side);
    });
    s.phase = 'player';
  }

  // Shield absorbs first. Returns how much was blocked and how much hit life.
  function hurt(side, amount) {
    var blocked = Math.min(side.shield, amount);
    side.shield -= blocked;
    var taken = Math.min(side.life, amount - blocked);
    side.life -= taken;
    return { blocked: blocked, taken: taken };
  }

  function canPlay(s, side, idx) {
    var card = side.hand[idx];
    return !!card && s.phase !== 'over' && side.board.length < BOARD_MAX && side.energy >= card.cost;
  }

  // Moves a card from hand to board, pays its cost and applies its ability.
  function playCard(s, side, idx) {
    var card = side.hand.splice(idx, 1)[0];
    var foe = foeOf(s, side);
    var mine = side === s.player ? 'player' : 'opp';
    var theirs = mine === 'player' ? 'opp' : 'player';
    var effects = [];
    var note = '';
    side.energy -= card.cost;
    card.fresh = 'play';
    side.board.push(card);
    if (card.ability === 'shield') {
      side.shield += SHIELD_VALUE;
      effects.push({ side: mine, text: '+' + SHIELD_VALUE + ' shield', cls: 'shield' });
      note = 'shield up';
    } else if (card.ability === 'draw') {
      if (side.hand.length < HAND_CAP) draw(s, side, 1);
      note = 'draws a card';
    } else if (card.ability === 'surge') {
      side.surge += 1;
      effects.push({ side: mine, text: '+1 energy next round', cls: 'surge' });
      note = 'surge for next round';
    } else if (card.ability === 'snipe') {
      var r = hurt(foe, 1);
      effects.push({ side: theirs, text: r.taken > 0 ? '-1' : 'Blocked', cls: 'hit' });
      note = 'snipe!';
    } else if (card.ability === 'mend') {
      var healed = Math.min(2, START_LIFE - side.life);
      side.life += healed;
      effects.push({ side: mine, text: '+' + healed, cls: 'heal' });
      note = 'mends ' + healed;
    } else if (card.ability === 'echo') {
      note = 'echo adds your best card';
    }
    return { card: card, note: note, effects: effects };
  }

  // Scores one board: power, echo bonuses and the on-screen synergy parts.
  function score(board) {
    var base = 0;
    var echo = 0;
    var counts = {};
    board.forEach(function (c, i) {
      base += c.power;
      counts[c.suit] = (counts[c.suit] || 0) + 1;
      if (c.ability === 'echo') {
        var best = 0;
        board.forEach(function (o, j) {
          if (j !== i && o.power > best) best = o.power;
        });
        echo += best;
      }
    });
    var parts = [];
    var distinct = 0;
    D.SUIT_ORDER.forEach(function (id) {
      var n = counts[id] || 0;
      if (n > 0) distinct++;
      if (n >= 3) parts.push({ kind: 'triple', suit: id, value: 5, label: 'Three ' + D.SUITS[id].name });
      else if (n === 2) parts.push({ kind: 'pair', suit: id, value: 2, label: 'Pair ' + D.SUITS[id].name });
    });
    if (distinct >= 3) parts.push({ kind: 'rainbow', suit: null, value: 3, label: 'Rainbow' });
    var syn = parts.reduce(function (sum, p) { return sum + p.value; }, 0);
    return { base: base, echo: echo, syn: syn, parts: parts, total: base + echo + syn };
  }

  // A one-line nudge toward the next synergy the player could reach.
  function hint(s) {
    var p = s.player;
    var counts = {};
    p.board.forEach(function (c) { counts[c.suit] = (counts[c.suit] || 0) + 1; });
    if (p.board.length >= BOARD_MAX) return 'Board full. End your turn to clash.';
    var afford = function (suit) {
      return p.hand.some(function (c) { return c.suit === suit && c.cost <= p.energy; });
    };
    var i;
    for (i = 0; i < D.SUIT_ORDER.length; i++) {
      var id = D.SUIT_ORDER[i];
      if (counts[id] === 2 && afford(id)) return 'A third ' + D.SUITS[id].name + ' makes three of a suit: +5.';
    }
    for (i = 0; i < D.SUIT_ORDER.length; i++) {
      var id2 = D.SUIT_ORDER[i];
      if (counts[id2] === 1 && afford(id2)) return 'Another ' + D.SUITS[id2].name + ' makes a pair: +2.';
    }
    if (Object.keys(counts).length === 2) return 'A third suit makes a rainbow: +3.';
    return 'Bonuses: pair +2, three of a suit +5, rainbow +3.';
  }

  // Compares both boards and deals the difference to the loser. Boards stay until advance().
  function clash(s) {
    var ps = score(s.player.board);
    var os = score(s.opp.board);
    var diff = ps.total - os.total;
    var rec = {
      p: ps,
      o: os,
      pTotal: ps.total,
      oTotal: os.total,
      diff: Math.abs(diff),
      winner: diff > 0 ? 'player' : diff < 0 ? 'opp' : 'tie',
      target: diff > 0 ? 'opp' : diff < 0 ? 'player' : null,
      dmg: 0,
      blocked: 0
    };
    if (diff !== 0) {
      var loser = diff > 0 ? s.opp : s.player;
      var r = hurt(loser, Math.abs(diff));
      rec.dmg = r.taken;
      rec.blocked = r.blocked;
    }
    s.lastClash = rec;
    s.roundsPlayed = s.round;
    if (rec.diff > s.biggest) s.biggest = rec.diff;
    return rec;
  }

  function endGame(s, winner, reason) {
    s.winner = winner;
    s.reason = reason;
    s.phase = 'over';
    if (!s.roundsPlayed) s.roundsPlayed = s.round;
  }

  // Ties go to the Tidekeeper.
  function checkEnd(s) {
    var pl = s.player.life;
    var ol = s.opp.life;
    if (pl <= 0 || ol <= 0) {
      endGame(s, ol <= 0 && pl > 0 ? 'player' : 'opp', 'ko');
    } else if (s.round >= MAX_ROUND) {
      endGame(s, pl > ol ? 'player' : 'opp', 'rounds');
    }
    return s.phase === 'over';
  }

  // Clears the boards, then ends the match or starts the next round. Returns 'over' or 'next'.
  function advance(s) {
    [s.player, s.opp].forEach(function (side) {
      side.discard = side.discard.concat(side.board);
      side.board = [];
    });
    if (checkEnd(s)) return 'over';
    s.round += 1;
    beginRound(s);
    return 'next';
  }

  T.rules = {
    MAX_ROUND: MAX_ROUND,
    BOARD_MAX: BOARD_MAX,
    HAND_SIZE: HAND_SIZE,
    START_LIFE: START_LIFE,
    newGame: newGame,
    beginRound: beginRound,
    drawUp: drawUp,
    canPlay: canPlay,
    playCard: playCard,
    score: score,
    hint: hint,
    clash: clash,
    advance: advance,
    endGame: endGame,
    foeOf: foeOf
  };
})();
