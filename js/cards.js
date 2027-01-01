// Every card has two ends.
//   blue: what it does for you   { n, icons, text }
//   red:  what it does to you    { s: strength, text, tag }
// The behaviour behind each text lives in engine.js, keyed by the card's name.
// `{n}` in a blue text is replaced by the card's current number.

export const HOUSES = {
  teeth: { name: 'Teeth', verb: 'bite' },
  shells: { name: 'Shells', verb: 'last' },
  roots: { name: 'Roots', verb: 'grow' },
  masks: { name: 'Masks', verb: 'cheat' },
};

export const CARDS = {
  // ---- your first ten ----
  hare: { name: 'Hare', title: 'Page', house: 'home', tier: 0,
    blue: { n: 4, icons: [['R', 'n']], text: 'Hit the next card on the right for {n}.' }, red: { s: 2 } },
  hound: { name: 'Hound', title: 'Usher', house: 'home', tier: 0,
    blue: { n: 4, icons: [['L', 'n']], text: 'Hit the next card on the left for {n}.' }, red: { s: 3 } },
  hedgehog: { name: 'Hedgehog', title: 'Porter', house: 'home', tier: 0,
    blue: { n: 3, icons: [['G', 'n']], text: 'Gain {n} guard.' }, red: { s: 2 } },
  goose: { name: 'Goose', title: 'Herald', house: 'home', tier: 0,
    blue: { n: 3, icons: [['L', 'n'], ['R', 'n']], text: 'Hit both sides for {n}.' }, red: { s: 3 } },
  mole: { name: 'Mole', title: 'Cook', house: 'home', tier: 0,
    blue: { n: 3, icons: [['H', 'n']], text: 'Heal {n}.' }, red: { s: 1 } },

  // ---- teeth ----
  stoat: { name: 'Stoat', title: 'Cutthroat', house: 'teeth', tier: 1,
    blue: { n: 7, icons: [['L', 'n']], text: 'Hit the next card on the left for {n}.' }, red: { s: 4 } },
  boar: { name: 'Boar', title: 'Bailiff', house: 'teeth', tier: 2,
    blue: { n: 11, icons: [['R', 'n']], text: 'Hit the next card on the right for {n}.' }, red: { s: 6 } },
  wolf: { name: 'Wolf', title: 'Huntsman', house: 'teeth', tier: 2,
    blue: { n: 6, icons: [['L', 'n'], ['R', 'n']], text: 'Hit both sides for {n}.' },
    red: { s: 4, tag: 'Howl', text: 'When dealt, foes beside it gain 1.' } },
  ram: { name: 'Ram', title: 'Constable', house: 'teeth', tier: 2,
    blue: { n: 10, icons: [['R', 'n'], ['P']], text: 'Hit right for {n}. Whatever is left over carries through to the card behind.' },
    red: { s: 5, tag: 'Charge', text: 'Goes straight through your guard.' } },
  rooster: { name: 'Rooster', title: 'Duellist', house: 'teeth', tier: 1,
    blue: { n: 4, icons: [['L', 'n'], ['C']], text: 'Hit left for {n}, plus 2 for each card already played from this row.' },
    red: { s: 2, tag: 'Strut', text: 'Gains 1 each time you play another card.' } },
  hawk: { name: 'Hawk', title: 'Falconer', house: 'teeth', tier: 2,
    blue: { n: 6, icons: [['T', 'n']], text: 'Hit the strongest foe in the row for {n}, wherever it stands.' },
    red: { s: 4, tag: 'Swoop', text: 'The first hit misses.' } },

  // ---- shells ----
  tortoise: { name: 'Tortoise', title: 'Warden', house: 'shells', tier: 1,
    blue: { n: 6, icons: [['G', 'n']], text: 'Gain {n} guard.' },
    red: { s: 3, tag: 'Shell', text: 'Every hit on it does 1 less.' } },
  badger: { name: 'Badger', title: 'Jailer', house: 'shells', tier: 2,
    blue: { n: 3, icons: [['G', 'n'], ['R', '=']], text: 'Gain {n} guard, then hit right for as much guard as you have.' },
    red: { s: 5, tag: 'Spite', text: 'If you carry it over, it hits you for 2.' } },
  porcupine: { name: 'Porcupine', title: 'Archer', house: 'shells', tier: 1,
    blue: { n: 4, icons: [['L', 'n'], ['G', 'n']], text: 'Hit left for {n} and gain {n} guard.' },
    red: { s: 3, tag: 'Quills', text: 'Each hit on it costs you 1.' } },
  ox: { name: 'Ox', title: 'Gatekeeper', house: 'shells', tier: 3,
    blue: { n: 3, icons: [['G', 'n'], ['X']], text: 'Gain {n} guard for each foe in the row.' }, red: { s: 8 } },
  toad: { name: 'Toad', title: 'Taster', house: 'shells', tier: 2,
    blue: { n: 3, icons: [['G', '='], ['R']], text: 'Gain guard equal to the strength of the next card on the right, plus {n}.' },
    red: { s: 4, tag: 'Gulp', text: 'After you face it, you lose all your guard.' } },

  // ---- roots ----
  doe: { name: 'Doe', title: 'Nurse', house: 'roots', tier: 2,
    blue: { n: 6, icons: [['H', 'n']], text: 'Heal {n}.' },
    red: { s: 2, tag: 'Nurse', text: 'Each time you play another card, foes beside it gain 1.' } },
  bat: { name: 'Bat', title: 'Physician', house: 'roots', tier: 2,
    blue: { n: 5, icons: [['L', 'n'], ['H', '=']], text: 'Hit left for {n} and heal what it took.' },
    red: { s: 3, tag: 'Bite', text: 'If you carry it over, it hits you for 1 and gains 1.' } },
  bear: { name: 'Bear', title: 'Steward', house: 'roots', tier: 3,
    blue: { n: 9, icons: [['R', 'n'], ['W']], text: 'Hit right for {n}. Gains 4 each time you carry it over.' },
    red: { s: 4, tag: 'Waking', text: 'Gains 4 each time you carry it over.' } },
  snake: { name: 'Snake', title: 'Apothecary', house: 'roots', tier: 2,
    blue: { n: 5, icons: [['V'], ['R', 'n']], text: 'Halve the next card on the right, then hit it for {n}.' },
    red: { s: 3, tag: 'Venom', text: 'After you face it, allies beside it lose 2.' } },
  mouse: { name: 'Mouse', title: 'Gossip', house: 'roots', tier: 1,
    blue: { n: 5, icons: [['R', 'n'], ['C']], text: 'Hit right for {n}, plus 1 for each foe you have turned on this floor.' },
    red: { s: 1, tag: 'Swarm', text: 'When dealt, gains 1 for each other foe in the row.' } },

  // ---- masks ----
  magpie: { name: 'Magpie', title: 'Pickpocket', house: 'masks', tier: 3,
    blue: { n: 9, icons: [['F', 'n']], text: 'Turn the next card on the right if its strength is {n} or less.' },
    red: { s: 3, tag: 'Thief', text: 'After you face it, it turns an ally beside it.' } },
  owl: { name: 'Owl', title: 'Chancellor', house: 'masks', tier: 2,
    blue: { n: 3, icons: [['D'], ['B', 'n']], text: 'Deal one more card into the row. Every ally in the row gains {n}.' },
    red: { s: 3, tag: 'Counsel', text: 'If you carry it over, every foe dealt next to it gains 1.' } },
  parrot: { name: 'Parrot', title: 'Interpreter', house: 'masks', tier: 2,
    blue: { n: 2, icons: [['M']], text: 'Do what your last card did, from here, with {n} added.' },
    red: { s: 1, tag: 'Mimic', text: 'When dealt, becomes as strong as the strongest foe in the row.' } },
  goat: { name: 'Goat', title: 'Fool', house: 'masks', tier: 1,
    blue: { n: 7, icons: [['B', 'n'], ['S']], text: 'The allies on both sides gain {n}.' },
    red: { s: 3, tag: 'Butt', text: 'After you face it, foes beside it gain 2.' } },
  crow: { name: 'Crow', title: 'Executioner', house: 'masks', tier: 1,
    blue: { n: 4, icons: [['A', 'n']], text: 'Hit every foe in the row for {n}.' },
    red: { s: 2, tag: 'Omen', text: 'After you face it, every foe in the row gains 1.' } },
  cat: { name: 'Cat', title: 'Assassin', house: 'masks', tier: 2,
    blue: { n: 5, icons: [['R', 'n'], ['2']], text: 'Hit right for {n}. Stays in the row to be played a second time.' },
    red: { s: 3, tag: 'Nine lives', text: 'The first time it would turn, it gets back up with 2.' } },

  // ---- royals ----
  fox: { name: 'Fox', title: 'The Jack', house: 'royal', tier: 9, boss: true,
    blue: { n: 7, icons: [['L', 'n'], ['R', 'n']], text: 'Hit both sides for {n}. Foes it turns gain 2.' },
    red: { s: 12, tag: 'Sly', text: 'If you carry him over, he hits you for 2 and turns an ally beside him.' } },
  swan: { name: 'Swan', title: 'The Queen', house: 'royal', tier: 9, boss: true,
    blue: { n: 5, icons: [['H', 'n'], ['B', 'n']], text: 'Heal {n}. Every ally in the row gains {n}.' },
    red: { s: 18, tag: 'Vain', text: 'If you carry her over, she hits you for 3 and every foe dealt beside her gains 1.' } },
  lion: { name: 'Lion', title: 'The King', house: 'royal', tier: 9, boss: true,
    blue: { n: 7, icons: [['A', 'n']], text: 'Hit every foe in the row for {n}.' },
    red: { s: 26, tag: 'Roar', text: 'If you carry him over, he breaks your guard and hits you for 3.' } },
};

export const STARTER = ['hare', 'hare', 'hare', 'hound', 'hound', 'hound', 'hedgehog', 'hedgehog', 'goose', 'mole'];

export const LAWS = {
  left: { name: 'The left-hand law', text: 'Hits to the left do 1 more.' },
  right: { name: 'The right-hand law', text: 'Hits to the right do 1 more.' },
  spoils: { name: 'Spoils', text: 'When a hit does more than it needs to, the rest becomes guard.' },
  welcome: { name: 'Open arms', text: 'Heal 1 each time you turn a foe.' },
  moat: { name: 'The moat', text: 'Start every floor with 6 guard.' },
  table: { name: 'The long table', text: 'Rows are five cards wide.' },
  zeal: { name: 'Zeal of the convert', text: 'Foes you turn gain 2.' },
  patience: { name: 'Patience', text: 'An ally you carry over gains 3.' },
  precedence: { name: 'Precedence', text: 'The first ally you play from each row gets 2 more.' },
  feast: { name: 'The feast', text: 'Your health goes up by 10, and you heal 10.' },
  mercy: { name: 'Mercy', text: 'A foe brought down to 1 turns at once.' },
  amnesty: { name: 'Amnesty', text: 'Deserters come back without a grudge.' },
};

// A door mixes two houses. Keys are the houses in alphabetical order.
export const DOORS = {
  'masks+masks': 'The Masquerade', 'masks+roots': 'The Apothecary', 'masks+shells': 'The Vault',
  'masks+teeth': 'The Gaming Room', 'roots+roots': 'The Orangery', 'roots+shells': 'The Wine Cellar',
  'roots+teeth': 'The Kitchens', 'shells+shells': 'The Gatehouse', 'shells+teeth': 'The Barracks',
  'teeth+teeth': 'The Kennels',
};
export const BOSS_DOORS = { fox: "The Jack's Gallery", swan: "The Queen's Bath", lion: 'The Throne Room' };
