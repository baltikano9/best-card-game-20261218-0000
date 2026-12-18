/* Tidebound Duels: the Tidekeeper's choices and the intent line it announces. */
(function () {
  'use strict';
  var T = (window.Tide = window.Tide || {});
  var R = T.rules;
  var D = T.deck;

  // Small extra worth the AI puts on an ability beyond the power it adds to the board.
  function abilityValue(card, me) {
    switch (card.ability) {
      case 'snipe': return 1.2;
      case 'mend': return me.life <= 14 ? 2 : 0.5;
      case 'shield': return me.shield < 3 ? 2 : 0.8;
      case 'draw': return 0.8;
      case 'surge': return 1;
      default: return 0;
    }
  }

  // Tries every subset of its hand (at most 32) that fits its energy and board room.
  function chooseCards(s) {
    var me = s.opp;
    var hand = me.hand;
    var room = R.BOARD_MAX - me.board.length;
    var best = { value: 0, cards: [] };
    for (var mask = 1; mask < 1 << hand.length; mask++) {
      var picks = [];
      var cost = 0;
      for (var i = 0; i < hand.length; i++) {
        if (mask & (1 << i)) {
          picks.push(hand[i]);
          cost += hand[i].cost;
        }
      }
      if (picks.length > room || cost > me.energy) continue;
      var value = R.score(me.board.concat(picks)).total + cost * 0.05;
      picks.forEach(function (c) { value += abilityValue(c, me); });
      if (value > best.value) best = { value: value, cards: picks };
    }
    return best.cards;
  }

  function describe(part) {
    if (part.kind === 'pair') return 'pairs ' + D.SUITS[part.suit].name + ' for +2';
    if (part.kind === 'triple') return 'stacks three ' + D.SUITS[part.suit].name + ' for +5';
    return 'fans out a rainbow for +3';
  }

  // Returns the cards to play (in order) and the intent line for the log.
  function plan(s) {
    var cards = chooseCards(s).sort(function (a, b) { return b.power - a.power; });
    var sc = R.score(s.opp.board.concat(cards));
    var intent;
    if (cards.length === 0) {
      intent = 'Tidekeeper holds its hand and waits for the tide.';
    } else if (sc.parts.length > 0) {
      intent = 'Tidekeeper ' + sc.parts.slice(0, 2).map(describe).join(' and ') + '.';
    } else {
      intent = 'Tidekeeper plays straight power: ' + sc.total + '.';
    }
    return { cards: cards, intent: intent, score: sc };
  }

  T.ai = { plan: plan };
})();
