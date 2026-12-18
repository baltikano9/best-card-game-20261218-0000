/* Tidebound Duels: DOM rendering for the title, table and end screens, cards, HUD and floating text. */
(function () {
  'use strict';
  var T = (window.Tide = window.Tide || {});
  var D = T.deck;
  var R = T.rules;

  var SCREENS = { title: 'titleScreen', table: 'tableScreen', end: 'endScreen' };
  var current = 'title';

  function $(id) {
    return document.getElementById(id);
  }

  // ---- cards ---------------------------------------------------------------

  function suitSvg(id) {
    var s = D.SUITS[id];
    var vein = s.vein ? '<path d="' + s.vein + '" stroke="#0b3a1a" stroke-width="1.6" stroke-linecap="round" fill="none"/>' : '';
    return '<svg class="suit-svg" viewBox="0 0 24 24" role="img" aria-label="' + s.name + ' ' + s.shape + '">' +
      '<path d="' + s.path + '" fill="' + s.color + '" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/>' + vein + '</svg>';
  }

  function pipsHtml(n) {
    var h = '';
    for (var i = 0; i < n; i++) h += '<i class="pip"></i>';
    return '<div class="cost" aria-label="Cost ' + n + '">' + h + '</div>';
  }

  // opts: sm (board size), idx, key (hotkey badge), dim, sel, side (player|opp), order (stagger)
  function cardHtml(c, opts) {
    var ab = c.ability ? D.ABILITIES[c.ability] : null;
    var cls = '';
    if (opts.sm) cls += ' sm';
    if (opts.dim) cls += ' dim';
    if (opts.sel) cls += ' sel';
    if (c.fresh === 'deal') cls += ' in-deal';
    else if (c.fresh === 'play') cls += opts.side === 'opp' ? ' in-play-opp' : ' in-play';
    var foot = opts.sm
      ? '<div class="tag">' + (ab ? ab.short : '&nbsp;') + '</div>'
      : '<div class="ability' + (ab ? '' : ' none') + '">' + (ab ? ab.text : 'Plain power.') + '</div>';
    return '<div class="card suit-' + c.suit + cls + '" data-idx="' + opts.idx + '" style="--i:' + (opts.order || 0) + '">' +
      '<div class="head">' + pipsHtml(c.cost) + '<div class="suit-ic">' + suitSvg(c.suit) + '</div></div>' +
      '<div class="power">' + c.power + '</div>' +
      '<div class="name">' + c.name + '</div>' + foot +
      (opts.key ? '<div class="key">' + opts.key + '</div>' : '') + '</div>';
  }

  function chipsHtml(sc) {
    var h = '';
    if (sc.echo > 0) h += '<span class="chip echo">Echo +' + sc.echo + '</span>';
    sc.parts.forEach(function (p) {
      var icon = p.suit ? '<span class="chip-ic">' + suitSvg(p.suit) + '</span>' : '<span class="chip-ic rainbow"></span>';
      h += '<span class="chip syn ' + p.kind + '">' + icon + p.label + ' +' + p.value + '</span>';
    });
    if (!h) h = '<span class="chip dimchip">' + (sc.base ? 'No bonus yet' : 'Empty row') + '</span>';
    return h;
  }

  function boardHtml(side, who, label) {
    var sc = R.score(side.board);
    var h = '<div class="rowinfo ' + who + '"><div class="rowname">' + label + '</div>' +
      '<div class="rowtotal">' + sc.total + '</div><div class="chips">' + chipsHtml(sc) + '</div></div><div class="slots">';
    for (var i = 0; i < R.BOARD_MAX; i++) {
      var c = side.board[i];
      h += c ? cardHtml(c, { sm: true, idx: i, side: who }) : '<div class="slot"></div>';
    }
    return h + '</div>';
  }

  // ---- HUD panels ----------------------------------------------------------

  function lifeBar(side, who) {
    var pct = Math.max(0, Math.min(100, (side.life / R.START_LIFE) * 100));
    return '<div class="bar"><div class="fill ' + who + '" style="width:' + pct + '%"></div></div>';
  }

  function shieldHtml(side) {
    return side.shield > 0 ? '<div class="shieldbadge on">Shield ' + side.shield + '</div>' : '<div class="shieldbadge">No shield</div>';
  }

  function oppPanelHtml(s) {
    var o = s.opp;
    return '<div class="pname opp">THE TIDEKEEPER</div><div class="life opp">' + o.life + '</div><div class="lifelabel">LIFE</div>' +
      lifeBar(o, 'opp') + shieldHtml(o) + '<div class="small">Deck ' + o.deck.length + ' &middot; Energy ' + o.energy + '/' + o.energyMax + '</div>';
  }

  function youPanelHtml(s) {
    var p = s.player;
    var pips = '';
    for (var i = 0; i < p.energyMax; i++) pips += '<i class="epip' + (i < p.energy ? ' full' : '') + '"></i>';
    return '<div class="pname you">YOU</div><div class="life you">' + p.life + '</div><div class="lifelabel">LIFE</div>' +
      lifeBar(p, 'you') + shieldHtml(p) +
      '<div class="energy">ENERGY <b>' + p.energy + '</b>/' + p.energyMax + '</div><div class="epips">' + pips + '</div>';
  }

  function roundPanelHtml(s) {
    var phase = s.phase === 'player' ? 'Your move' : s.phase === 'opp' ? 'Tidekeeper plays' : 'Duel over';
    return '<div class="lbl">ROUND</div><div class="roundnum">' + s.round + '<span>/' + R.MAX_ROUND + '</span></div><div class="small">' + phase + '</div>';
  }

  // ---- screens -------------------------------------------------------------

  function showScreen(name) {
    Object.keys(SCREENS).forEach(function (k) {
      $(SCREENS[k]).classList.toggle('on', k === name);
    });
    current = name;
    document.body.setAttribute('data-screen', name);
  }

  function renderTitle() {
    var legend = D.SUIT_ORDER.map(function (id) {
      var s = D.SUITS[id];
      var colour = { ember: 'Orange', wave: 'Blue', leaf: 'Green', stone: 'Violet' }[id];
      return '<div class="lg suit-' + id + '"><span class="lgic">' + suitSvg(id) + '</span><b>' + s.name + '</b><i>' + colour + ' ' + s.shape + '</i></div>';
    }).join('');
    $('titleScreen').innerHTML =
      '<div class="title-wrap">' +
      '<div class="title-suits">' + D.SUIT_ORDER.map(suitSvg).join('') + '</div>' +
      '<h1>TIDEBOUND DUELS</h1>' +
      '<p class="lead">Play cards, match suits for bonuses, and out-score the Tidekeeper each round.</p>' +
      '<p class="howto">Higher clash total deals the difference as damage. Reach 0 life and you lose the tide.</p>' +
      '<div class="legend">' + legend + '</div>' +
      '<div class="bonuses"><span>Pair +2</span><span>Three of a suit +5</span><span>Rainbow (3 suits) +3</span></div>' +
      '<button id="startBtn" class="btn big" type="button">Start Duel <kbd>Enter</kbd></button>' +
      '<div class="keys">Click a card, or press 1-5 then Enter &middot; Space ends your turn &middot; M mutes</div>' +
      '</div>';
  }

  function renderTable(s, ui) {
    $('oppPanel').innerHTML = oppPanelHtml(s);
    $('youPanel').innerHTML = youPanelHtml(s);
    $('roundPanel').innerHTML = roundPanelHtml(s);

    var backs = '';
    for (var i = 0; i < s.opp.hand.length; i++) backs += '<div class="cardback"></div>';
    $('oppHand').innerHTML = '<span class="handlabel">Tidekeeper hand</span>' + backs;

    $('oppBoard').innerHTML = boardHtml(s.opp, 'opp', 'TIDEKEEPER');
    $('youBoard').innerHTML = boardHtml(s.player, 'you', 'YOU');

    var hand = '';
    s.player.hand.forEach(function (c, idx) {
      hand += cardHtml(c, {
        idx: idx,
        key: idx + 1,
        dim: !R.canPlay(s, s.player, idx),
        sel: ui.selected === idx,
        side: 'player',
        order: idx
      });
    });
    var handEl = $('hand');
    handEl.innerHTML = hand;
    handEl.classList.toggle('locked', !!ui.busy || s.phase !== 'player');

    $('logLine').textContent = s.log || '';
    $('synHint').textContent = s.phase === 'player' ? R.hint(s) : '';
    $('endTurnBtn').disabled = !!ui.busy || s.phase !== 'player';

    // Entry animations play once: forget the flags now that the elements exist.
    [s.player, s.opp].forEach(function (side) {
      side.hand.concat(side.board).forEach(function (c) { c.fresh = null; });
    });
  }

  function renderEnd(s) {
    var win = s.winner === 'player';
    var blurb;
    if (win) blurb = s.reason === 'ko' ? 'The Tidekeeper’s tide breaks. The shore is yours.' : 'Round 9 ends with you holding more life.';
    else blurb = s.reason === 'ko' ? 'Your life washes away with the tide.' : 'Round 9 ends with the Tidekeeper ahead (ties go to the Tidekeeper).';
    $('endScreen').innerHTML =
      '<div class="end ' + (win ? 'win' : 'loss') + '">' +
      '<div class="endicon">' + suitSvg(win ? 'leaf' : 'wave') + '</div>' +
      '<h1>' + (win ? 'VICTORY' : 'DEFEAT') + '</h1><p class="lead">' + blurb + '</p>' +
      '<div class="stats">' +
      '<div class="stat"><b class="you">' + s.player.life + '</b><span>Your life</span></div>' +
      '<div class="stat"><b class="opp">' + s.opp.life + '</b><span>Tidekeeper life</span></div>' +
      '<div class="stat"><b>' + (s.roundsPlayed || s.round) + '</b><span>Rounds played</span></div>' +
      '<div class="stat"><b>' + s.biggest + '</b><span>Biggest clash</span></div>' +
      '</div>' +
      '<button id="againBtn" class="btn big" type="button">Play Again <kbd>R</kbd></button>' +
      '</div><div id="confettiLayer"></div>';
    if (win) confetti();
  }

  // Confetti-like suit shapes. Placement is seeded so the staged win shot is reproducible.
  function confetti() {
    var rng = D.mulberry32(2026);
    var h = '';
    for (var i = 0; i < 60; i++) {
      var id = D.SUIT_ORDER[i % 4];
      var style = '--x:' + Math.round(rng() * 100) + '%;--y:' + Math.round(rng() * 90) + '%;--d:-' + (rng() * 5).toFixed(2) + 's;--t:' +
        (3.5 + rng() * 3).toFixed(2) + 's;--r:' + Math.round(rng() * 360) + 'deg;--sz:' + (1.1 + rng() * 1.6).toFixed(2) + 'rem';
      h += '<span class="confetti" style="' + style + '">' + suitSvg(id) + '</span>';
    }
    $('confettiLayer').innerHTML = h;
  }

  // ---- clash banner, floating numbers, shake -------------------------------

  function renderClash(rec) {
    var res;
    if (rec.winner === 'tie') res = 'Dead heat. No damage.';
    else {
      var who = rec.target === 'opp' ? 'the Tidekeeper' : 'you';
      res = rec.diff + ' damage to ' + who + (rec.blocked ? ' (shield blocked ' + rec.blocked + ')' : '');
    }
    $('clash').innerHTML =
      '<div class="clashbox"><div class="ct you' + (rec.winner === 'player' ? ' w' : '') + '"><small>YOU</small>' + rec.pTotal + '</div>' +
      '<div class="vs">VS</div>' +
      '<div class="ct opp' + (rec.winner === 'opp' ? ' w' : '') + '"><small>TIDEKEEPER</small>' + rec.oTotal + '</div></div>' +
      '<div class="cres">' + res + '</div>';
  }

  function clearClash() {
    $('clash').innerHTML = '';
  }

  function floatOn(elId, text, cls) {
    var el = $(elId);
    if (!el) return;
    var r = el.getBoundingClientRect();
    var f = document.createElement('div');
    f.className = 'float ' + cls;
    f.textContent = text;
    f.style.left = r.left + r.width / 2 + 'px';
    f.style.top = r.top + r.height / 2 + 'px';
    $('fx').appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1900);
  }

  function shake() {
    var els = [$('oppBoard'), $('youBoard')];
    els.forEach(function (el) { el.classList.add('shake'); });
    setTimeout(function () { els.forEach(function (el) { el.classList.remove('shake'); }); }, 650);
  }

  function setMute(muted) {
    $('muteBtn').innerHTML = (muted ? 'Muted' : 'Sound on') + ' <kbd>M</kbd>';
  }

  T.render = {
    showScreen: showScreen,
    current: function () { return current; },
    renderTitle: renderTitle,
    renderTable: renderTable,
    renderEnd: renderEnd,
    renderClash: renderClash,
    clearClash: clearClash,
    floatOn: floatOn,
    shake: shake,
    setMute: setMute
  };
})();
