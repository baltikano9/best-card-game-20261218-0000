/* Tidebound Duels: suits, card catalogue, deck building and the seeded shuffle. */
(function () {
  'use strict';
  var T = (window.Tide = window.Tide || {});

  // Each suit is told apart by colour AND by an SVG outline (24x24 viewBox).
  var SUITS = {
    ember: { id: 'ember', name: 'Ember', shape: 'triangle', color: '#ff7a2e', path: 'M12 2 L23 21.5 H1 Z' },
    wave: { id: 'wave', name: 'Wave', shape: 'droplet', color: '#3fa9ff', path: 'M12 1.5 C12 1.5 4 11 4 16 A8 8 0 0 0 20 16 C20 11 12 1.5 12 1.5 Z' },
    leaf: { id: 'leaf', name: 'Leaf', shape: 'leaf', color: '#4cdb74', path: 'M12 1.5 C21.5 6 22.5 15.5 12 22.5 C1.5 15.5 2.5 6 12 1.5 Z', vein: 'M12 6 V19' },
    stone: { id: 'stone', name: 'Stone', shape: 'square', color: '#b07cff', path: 'M3.5 3.5 H20.5 V20.5 H3.5 Z' }
  };
  var SUIT_ORDER = ['ember', 'wave', 'leaf', 'stone'];

  var ABILITIES = {
    shield: { short: 'Shield 3', text: 'Block the next 3 damage.' },
    draw: { short: 'Draw 1', text: 'Draw 1 card right now.' },
    surge: { short: 'Surge +1', text: '+1 energy next round.' },
    snipe: { short: 'Snipe 1', text: 'Deal 1 direct damage.' },
    mend: { short: 'Mend 2', text: 'Heal 2 life.' },
    echo: { short: 'Echo', text: "Bonus: your best other card's power." }
  };

  // [suit, name, cost, power, ability]; 5 plain + 4 ability cards per suit = 36 cards.
  var CATALOGUE = [
    ['ember', 'Ash Imp', 1, 2, null],
    ['ember', 'Kindle Fox', 2, 4, null],
    ['ember', 'Magma Hound', 3, 6, null],
    ['ember', 'Slag Brute', 3, 6, null],
    ['ember', 'Sun Drake', 4, 8, null],
    ['ember', 'Flare Archer', 1, 1, 'snipe'],
    ['ember', 'Mirror Flame', 3, 2, 'echo'],
    ['ember', 'Coal Herald', 2, 2, 'surge'],
    ['ember', 'Cinder Ward', 2, 2, 'shield'],

    ['wave', 'Brine Sprite', 1, 2, null],
    ['wave', 'Tide Skiff', 2, 4, null],
    ['wave', 'Reef Warden', 3, 6, null],
    ['wave', 'Kelp Serpent', 3, 6, null],
    ['wave', 'Deep Leviathan', 4, 8, null],
    ['wave', 'Moon Pearl', 1, 1, 'draw'],
    ['wave', 'Foam Veil', 2, 2, 'shield'],
    ['wave', 'Healing Spring', 2, 2, 'mend'],
    ['wave', 'Spindrift Dart', 1, 1, 'snipe'],

    ['leaf', 'Moss Mite', 1, 2, null],
    ['leaf', 'Thorn Rabbit', 2, 4, null],
    ['leaf', 'Briar Knight', 3, 6, null],
    ['leaf', 'Canopy Stag', 3, 6, null],
    ['leaf', 'World-Tree Ent', 4, 8, null],
    ['leaf', 'Sap Healer', 2, 2, 'mend'],
    ['leaf', 'Spring Bloom', 2, 2, 'surge'],
    ['leaf', 'Glimmer Vine', 1, 1, 'draw'],
    ['leaf', 'Mirror Bloom', 3, 2, 'echo'],

    ['stone', 'Pebble Pup', 1, 2, null],
    ['stone', 'Flint Guard', 2, 4, null],
    ['stone', 'Granite Brute', 3, 6, null],
    ['stone', 'Basalt Sentry', 3, 6, null],
    ['stone', 'Obsidian Titan', 4, 8, null],
    ['stone', 'Slate Bulwark', 2, 2, 'shield'],
    ['stone', 'Runic Echo', 3, 2, 'echo'],
    ['stone', 'Cairn Healer', 2, 2, 'mend'],
    ['stone', 'Geode Heart', 2, 2, 'surge']
  ];

  // Small deterministic PRNG (mulberry32): same seed, same shuffles, same shots.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // In-place Fisher-Yates; returns the same array.
  function shuffle(list, rng) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  // Fresh card instances for one side; owner keeps the uids unique.
  function buildDeck(owner) {
    return CATALOGUE.map(function (row, i) {
      return { uid: owner + i, suit: row[0], name: row[1], cost: row[2], power: row[3], ability: row[4], fresh: null };
    });
  }

  T.deck = {
    SUITS: SUITS,
    SUIT_ORDER: SUIT_ORDER,
    ABILITIES: ABILITIES,
    CATALOGUE: CATALOGUE,
    mulberry32: mulberry32,
    shuffle: shuffle,
    buildDeck: buildDeck
  };
})();
