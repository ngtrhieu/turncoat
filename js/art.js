// The whole court, drawn in code. Each head is described as its left half and mirrored;
// the mirrored half is a shade darker, so every face looks like folded paper lit from the left.
const INK = '#1b1626', PAPER = '#fff8ea', GOLD = '#ffc531', TAN = '#eeb06a', BROWN = '#9a5630', DARK = '#3b3554',
  GREY = '#a9aec4', PINK = '#f59a9f', GREEN = '#7fb04f', RUST = '#e8743a', CREAM = '#ffe6bd', SLATE = '#6d7391';
export const SIDE = {
  red: { bg: '#ee4a35', deep: '#a3211a', dark: '#7d1512' },
  blue: { bg: '#2f62e6', deep: '#173a9e', dark: '#102a78' },
};
const shade = (hex, k = 0.86) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const E = (x, y, a, b, f, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const L = (d, f, w = 2) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// fn(m) draws the left half; m maps a colour to its lit or shaded version
const sym = (fn) => fn((c) => c) + `<g transform="matrix(-1 0 0 1 100 0)">${fn((c) => shade(c))}</g>`;

function eyes(side, { x = 39, y = 44, r = 4.2, lid = INK, iris = null, night = false }) {
  const one = side === 'red'
    ? C(x, y, r, iris || PAPER) + C(x + r * 0.28, y + r * 0.15, r * 0.52, INK) + P(`M${x - r - 1.6} ${y - r - 1.2}L${x + r + 1.8} ${y - r * 0.1}L${x + r + 1.8} ${y - r - 3}L${x - r - 1.6} ${y - r - 3.6}Z`, lid)
    : night ? C(x, y, r * 1.1, iris || PAPER) + C(x, y, r * 0.66, INK) + C(x - r * 0.24, y - r * 0.28, r * 0.26, PAPER)
      : C(x, y, r, INK) + C(x - r * 0.3, y - r * 0.35, r * 0.36, PAPER);
  return one + `<g transform="matrix(-1 0 0 1 100 0)">${one}</g>`;
}

// ---------- heads ----------
const H = {
  hare: [(m) => P('M44 32C32 22 29 2 35-3C42-2 48 14 49 30Z', m(TAN)) + P('M44 27C37 18 34 6 36 2C41 4 45 16 46 27Z', m(PINK)) + P('M50 26C34 26 28 38 30 50C32 62 42 68 50 68Z', m(TAN)) + P('M50 50C42 50 38 56 41 62C44 67 50 67 50 67Z', m(PAPER)) + P('M50 53L45.5 53C46 56 48 57.5 50 57.5Z', m(PINK)) + P('M50 61L47 61L47 67L50 67Z', m(PAPER)), { x: 38, y: 43 }],
  hound: [(m) => P('M50 20C36 20 30 30 32 46C34 60 42 70 50 70Z', m(CREAM)) + P('M39 22C26 20 17 32 20 54C22 62 30 60 33 50C34 40 36 32 42 25Z', m(BROWN)) + P('M50 20C40 20 34 28 35 42C40 48 46 40 47 30Z', m(BROWN)) + P('M50 50L42 50C42 55 46 58 50 58Z', m(INK)) + L('M50 58L50 62C47 66 43 65 41 63', INK, 1.6), { x: 40.5, y: 42, lid: '#6b3517' }],
  hedgehog: [(m) => P('M50 12L44 19L37 13L35 22L25 20L27 29L17 31L22 39L13 45L21 50L15 59L25 60L23 69L50 69Z', m(DARK)) + P('M50 30C36 28 30 38 31 48C33 60 42 69 50 70Z', m(CREAM)) + E(28, 34, 5, 5, m(CREAM)) + P('M50 52L44.5 52C44.5 57 47 59 50 59Z', m(INK)), { x: 39, y: 45 }],
  goose: [(m) => P('M50 14C38 14 33 24 35 36C37 46 40 52 40 72L50 72Z', m(PAPER)) + P('M50 38C42 36 37 42 38 48C42 54 46 55 50 55Z', m(GOLD)) + L('M39 47C43 50 46 50.5 50 50.5', '#c77d12', 1.6) + E(47, 41.5, 1, 1.6, '#c77d12'), { x: 40, y: 30, r: 3.6 }],
  mole: [(m) => P('M50 26C34 26 27 38 29 52C31 64 42 70 50 70Z', m(DARK)) + P('M50 46C42 46 39 52 41 58C44 64 50 64 50 64Z', m(PINK)) + E(47, 53, 1.2, 1.8, INK) + P('M50 64L46.5 64L46.5 69L50 69Z', m(PAPER)) + P('M50 27L33 27L33 20C25 18 26 6 36 7C38 0 46 0 50 2Z', m(PAPER)) + P('M50 27L33 27L33 22L50 22Z', m(CREAM)), { night: true, x: 38, y: 42, r: 3, lid: '#241f38' }],

  stoat: [(m) => E(31, 28, 7, 7, m(BROWN), 0) + E(31.5, 29, 3.6, 3.8, m(PINK)) + P('M50 20C36 20 31 32 33 44C35 58 43 69 50 69Z', m(BROWN)) + P('M50 48C40 46 36 54 40 62C44 69 50 69 50 69Z', m(PAPER)) + P('M50 50L45 50C45 54 48 56 50 56Z', m(INK)) + P('M31 35L50 38L50 47L32 45Z', m(INK)), { night: true, x: 40, y: 41.5, r: 3.6, iris: GOLD, lid: '#57290f' }],
  boar: [(m) => P('M34 30L22 18L21 34L30 42Z', m(BROWN)) + P('M50 10L45 20L40 15L39 24L32 24C27 36 28 52 34 60C40 68 50 69 50 69Z', m('#70442f')) + P('M50 48C40 47 35 52 36 58C38 64 50 65 50 65Z', m(PINK)) + E(44.5, 56, 2.1, 3, INK) + P('M37 61C30 62 27 56 28 50C31 54 34 55 38 55Z', m(PAPER)), { x: 38.5, y: 40, r: 3.6, lid: '#3e2115' }],
  wolf: [(m) => P('M34 34L26 6L45 24Z', m(SLATE)) + P('M34 27L30 14L41 25Z', m(INK)) + P('M50 20C38 20 30 28 27 40L20 50L29 52L28 60L38 60C42 68 46 71 50 71Z', m(SLATE)) + P('M50 42C43 44 36 50 30 50C33 58 40 60 42 66C46 71 50 71 50 71Z', m(PAPER)) + P('M50 53L44 53C44.5 58 48 60 50 60Z', m(INK)) + P('M44 64L46 69L48 64Z', m(PAPER)), { x: 39, y: 41, iris: GOLD, lid: '#454a63' }],
  ram: [(m) => P('M44 20C26 12 10 24 13 42C15 56 30 58 32 48C33 41 25 39 24 44C20 36 28 28 42 32Z', m(GOLD)) + L('M37 17L36 27M27 19L30 29M18 27L25 34M14 40L22 41M19 51L25 46', '#d08f1b', 1.8) + P('M50 20C40 20 34 28 35 42C36 58 44 70 50 70Z', m(CREAM)) + P('M50 12C44 10 38 16 39 22C36 26 42 32 45 28C47 32 50 30 50 30Z', m(PAPER)) + P('M50 60L45 58C45 63 48 65 50 65Z', m(INK)), { x: 40.5, y: 43, lid: '#8a5a2b' }],
  rooster: [(m) => P('M50 4C45 0 41 6 43 12C37 7 32 13 36 20C31 20 31 28 37 29L50 29Z', m('#d8281c')) + P('M50 22C38 22 32 32 33 46C34 58 38 66 36 72L50 72Z', m(PAPER)) + P('M50 44L41 46C42 53 46 58 50 60Z', m(GOLD)) + P('M44 55C40 58 41 70 46 70C50 70 50 62 50 60Z', m('#d8281c')), { x: 39.5, y: 39, r: 4, lid: '#b0a48c' }],
  hawk: [(m) => P('M50 14C36 13 28 24 30 40C31 54 38 64 34 72L50 72Z', m(BROWN)) + P('M50 34C42 33 35 40 35 48C37 58 40 64 40 72L50 72Z', m(CREAM)) + L('M43 60L46 63M42 67L45 70', BROWN, 1.8) + P('M50 42L42 43C42 50 45 52 47 53C48 58 50 60 50 60Z', m(GOLD)) + P('M50 50L47 53C48 58 50 60 50 60Z', m(INK)), { x: 39.5, y: 37, r: 4.8, iris: GOLD, lid: '#5a2c12' }],

  tortoise: [(m) => P('M50 8C28 8 16 24 15 42L22 48L50 48Z', m('#56772f')) + P('M50 14L42 16L38 26L44 34L50 34ZM35 18L26 25L23 36L34 34L36 27Z', m(GREEN)) + P('M50 28C38 28 33 38 34 50C36 62 43 69 50 69Z', m('#a7c46a')) + L('M50 60C46 60 42 59 39 56', INK, 1.8) + E(47.5, 50, 0.9, 1.3, INK), { x: 40.5, y: 44, r: 4, lid: '#62833a' }],
  badger: [(m) => E(30, 27, 6, 7, m(INK)) + E(30.5, 28, 3, 3.6, m(PAPER)) + P('M50 18C34 18 28 32 30 46C32 60 43 70 50 70Z', m(PAPER)) + P('M44 19C36 22 32 32 34 48C36 58 42 62 44 56C47 46 46 30 45 19Z', m(INK)) + P('M50 56L44 56C44 61 47 64 50 64Z', m(INK)), { night: true, x: 39.5, y: 43, r: 3.6, iris: PAPER, lid: '#4b4560' }],
  porcupine: [(m) => P('M50 2L47 20L40 0L39 21L28 4L31 24L17 13L25 30L10 27L22 38L8 41L22 46L12 55L26 54L34 44L50 24Z', m(PAPER)) + P('M47 20L44 11L42 23ZM39 21L34 13L35 25ZM31 24L24 18L29 29ZM25 30L17 28L24 35Z', m(INK)) + P('M50 24C37 24 31 34 32 46C34 60 43 69 50 69Z', m(BROWN)) + P('M50 50C43 49 39 54 41 60C44 66 50 66 50 66Z', m(TAN)) + P('M50 52L45 52C45 56 48 58 50 58Z', m(INK)), { x: 39, y: 43, lid: '#5a2c12' }],
  ox: [(m) => P('M37 26C26 28 16 24 15 8C6 20 12 38 34 38Z', m(CREAM)) + P('M17 20C14 16 14 12 15 8C10 14 10 20 12 25Z', m(INK)) + E(25, 42, 8, 4.5, m('#7a3f24'), 18) + P('M50 18C38 18 33 26 33 40C34 56 36 70 50 70Z', m('#8a4a2c')) + P('M50 50C40 49 34 54 35 62C38 70 50 71 50 71Z', m(CREAM)) + E(43.5, 59, 2, 2.8, INK) + P('M50 16C44 15 41 20 43 27L50 31Z', m('#5d2f1a')), { x: 40, y: 41, lid: '#4f2614' }],
  toad: [(m) => C(33, 30, 10, m(GREEN)) + P('M50 32C34 30 22 42 23 54C25 66 40 70 50 70Z', m(GREEN)) + P('M50 56C38 58 30 56 25 52C26 64 40 70 50 70Z', m('#c9dd8c')) + L('M50 56C38 58 30 56 25 51', INK, 1.8) + C(30, 46, 2, m('#56772f')) + C(42, 41, 1.7, m('#56772f')) + E(47, 48, 1, 1.4, INK), { x: 33, y: 29, r: 5.2, iris: GOLD, lid: '#56772f' }],

  doe: [(m) => E(25, 33, 11, 5.5, m(TAN), 28) + E(26, 33.5, 7.5, 3, m(PINK), 28) + P('M50 18C38 18 32 28 34 42C36 58 43 70 50 70Z', m(TAN)) + C(44, 25, 1.7, m(PAPER)) + C(40, 30, 1.4, m(PAPER)) + P('M50 52C43 51 40 56 42 63C45 70 50 70 50 70Z', m(PAPER)) + P('M50 54L45 54C45 59 48 61 50 61Z', m(INK)), { x: 39.5, y: 41, r: 4.6, lid: '#a8692c' }],
  bat: [(m) => P('M42 30C28 26 18 12 22 1C34 2 46 12 47 28Z', m(DARK)) + P('M41 26C31 22 25 12 26 6C34 8 42 16 43 26Z', m(PINK)) + P('M50 24C37 23 30 32 31 44C32 58 42 67 50 67Z', m(DARK)) + P('M50 45C46 44 43 47 44 51C46 54 50 54 50 54Z', m(PINK)) + E(47.8, 49.5, 1, 1.6, INK) + P('M50 57L40 57C42 62 46 64 50 64Z', m(INK)) + P('M43 57L45 62L47 57Z', m(PAPER)), { night: true, x: 39, y: 41, iris: GOLD, lid: '#201b33' }],
  bear: [(m) => C(30, 24, 9, m(BROWN)) + C(30.5, 25, 4.8, m(TAN)) + P('M50 16C32 16 25 30 26 46C28 62 40 70 50 70Z', m(BROWN)) + P('M50 46C39 45 35 52 37 60C40 68 50 69 50 69Z', m(TAN)) + P('M50 48L43.5 48C43.5 54 47 56 50 56Z', m(INK)) + L('M50 56L50 61C47 64 44 63 42.5 61.5', INK, 1.7), { x: 38.5, y: 40, r: 3.6, lid: '#56290f' }],
  snake: [(m) => P('M50 10C30 10 16 26 18 44C20 58 34 62 38 72L50 72Z', m('#56772f')) + P('M50 20C40 20 35 28 35 40C36 52 42 60 50 61Z', m(GREEN)) + P('M25 34L30 38L27 46L22 42ZM28 24L33 27L30 33L26 30Z', m(GOLD)) + L('M50 53C45 53 41 51 38 48', INK, 1.7) + L('M50 55L50 64L46.5 69', '#d8281c', 2) + E(47.5, 46, 0.9, 1.3, INK), { x: 41.5, y: 38, r: 4, iris: GOLD, lid: '#3e5a20' }],
  mouse: [(m) => C(26, 25, 15, m(GREY)) + C(27, 26, 10, m(PINK)) + P('M50 26C37 25 31 36 33 48C35 60 44 68 50 68Z', m(GREY)) + P('M50 52C44 52 41 57 43 62C46 67 50 67 50 67Z', m(PAPER)) + C(50, 56, 3.4, m(PINK)) + L('M41 58L28 55M41 61L29 63', PAPER, 1.2), { x: 40, y: 44, r: 3.8, lid: '#6b7088' }],

  magpie: [(m) => P('M50 14C36 14 30 24 31 38C32 52 35 62 31 72L50 72Z', m(INK)) + P('M50 56C42 56 38 64 37 72L50 72Z', m(PAPER)) + P('M50 36L42 39C43 48 47 56 50 62Z', m(GREY)) + P('M34 28L44 26L45 30L35 33Z', m('#3d7fd6')), { night: true, x: 39, y: 37, r: 4, iris: PAPER, lid: '#4b4560' }],
  owl: [(m) => P('M32 30L24 8L46 20Z', m(BROWN)) + P('M50 16C32 16 24 30 26 46C28 62 40 71 50 71Z', m(BROWN)) + C(38.5, 41, 12, m(CREAM)) + P('M50 46L45.5 46C46 53 48 56 50 58Z', m(GOLD)) + L('M36 60L39 63M42 62L45 65M33 55L36 58', TAN, 1.8), { night: true, x: 39, y: 41, r: 6.4, iris: GOLD, lid: '#6b3517' }],
  parrot: [(m) => P('M50 12C34 11 27 24 29 40C30 54 35 62 32 72L50 72Z', m('#3fa35b')) + P('M50 12C40 11 33 18 32 27L50 30Z', m(GOLD)) + P('M50 30C39 28 33 36 34 44C36 52 42 54 45 50Z', m(PAPER)) + P('M50 34C42 34 40 42 42 50C44 56 47 58 50 61Z', m(INK)) + L('M36 46L41 47M37 49.5L41 50', '#3fa35b', 1.2), { x: 38, y: 38, r: 3.8, lid: '#23713a' }],
  goat: [(m) => P('M45 22C40 12 32 6 24 6C26 16 32 26 41 30Z', m(GREY)) + E(25, 37, 9, 4, m(PAPER), 14) + P('M50 18C39 18 34 28 35 42C37 56 42 64 45 66L50 66Z', m(PAPER)) + P('M50 62L43 60C43 68 46 76 50 80Z', m(CREAM)) + P('M50 53L45.5 53C46 57 48 58.5 50 58.5Z', m(PINK)), { x: 40, y: 41, iris: GOLD, lid: '#a39a86' }],
  crow: [(m) => P('M50 8C32 10 22 28 24 48C25 60 28 66 24 74L50 74Z', m('#2a2440')) + P('M50 8C40 12 33 24 33 40L50 42Z', m(INK)) + P('M50 40L41 42C42 54 46 64 50 70Z', m(GOLD)) + L('M43 50C46 51.5 48 52 50 52', '#c77d12', 1.5), { night: true, x: 39, y: 37, r: 4, iris: '#ff8b5e', lid: '#4b4560' }],
  cat: [(m) => P('M33 36L27 8L47 24Z', m(INK)) + P('M34 28L31 16L41 25Z', m(PINK)) + P('M50 21C35 21 28 32 29 46C31 60 42 68 50 68Z', m(INK)) + P('M50 52C44 51 40 55 42 60C45 65 50 65 50 65Z', m(PAPER)) + P('M50 52L46 52C46.5 55 48.5 56.5 50 56.5Z', m(PINK)) + L('M40 57L26 54M40 60L27 62', PAPER, 1.2), { night: true, x: 39, y: 43, r: 5, iris: '#c8e05a', lid: '#4b4560' }],

  fox: [(m) => P('M33 38L24 8L46 24Z', m(RUST)) + P('M33 29L28 15L41 25Z', m(INK)) + P('M50 20C36 20 28 30 24 44L16 52L30 58C38 64 46 71 50 71Z', m(RUST)) + P('M50 46C42 48 34 50 20 51L30 58C38 64 46 71 50 71Z', m(PAPER)) + P('M50 60L45 59C45.5 64 48 66 50 66Z', m(INK)), { x: 38.5, y: 42.5, iris: GOLD, lid: '#a8441a' }],
  swan: [(m) => P('M50 18C40 18 35 26 36 36C38 46 41 52 41 74L50 74Z', m(PAPER)) + P('M50 36C43 35 40 42 42 48C45 55 48 57 50 57Z', m('#ff8b3d')) + P('M50 30C44 29 37 30 37 34C41 36 42 38 43 41C46 38 50 38 50 38Z', m(INK)), { night: true, x: 41, y: 31, r: 3, iris: PAPER, lid: '#1b1626' }],
  lion: [(m) => P('M50 6L40 10L31 9L27 18L17 22L18 32L10 40L16 48L12 58L22 62L24 72L50 74Z', m('#c9651f')) + P('M50 14C36 14 24 26 24 44C25 60 38 70 50 70Z', m('#e28a2b')) + C(31, 26, 6, m(GOLD)) + P('M50 22C37 22 32 32 33 46C35 60 43 69 50 69Z', m(GOLD)) + P('M50 50C42 49 38 55 40 61C44 67 50 67 50 67Z', m(PAPER)) + P('M50 50L43.5 50C44 55 47 57 50 57Z', m(INK)), { x: 40.5, y: 42, r: 3.8, lid: '#a8641a' }],
};

// ---------- hats ----------
const crown = (pts, jewel) => sym((m) => P(pts, m(GOLD)) + jewel(m));
const HAT = {
  hare: () => P('M33 27C40 20 60 20 67 27L66 31C58 26 42 26 34 31Z', GOLD) ,
  hound: () => P('M34 21C40 8 60 8 66 21C58 17 42 17 34 21Z', INK) + P('M34 21C42 16 58 16 66 21L66 24C58 19 42 19 34 24Z', GOLD),
  goose: () => P('M36 17C40 5 60 5 64 17C56 13 44 13 36 17Z', GOLD) + P('M60 10C68-2 76 0 78 6C72 5 67 9 63 14Z', PAPER),
  tortoise: () => '',
  ram: () => '',
  hawk: () => P('M34 18C40 8 60 8 66 18L50 14Z', GOLD) + C(50, 9, 3, GOLD),
  owl: () => P('M30 17L50 8L70 17L50 24Z', INK) + L('M68 17L70 29', GOLD, 1.8) + C(70, 31, 2.4, GOLD),
  goat: () => sym((m) => P('M50 20C44 14 30 14 24 24C20 22 16 26 18 31C26 30 34 30 41 27L50 26Z', m(GOLD))) + C(19, 32, 3, PAPER) + C(81, 32, 3, PAPER),
  crow: () => '',
  doe: () => P('M36 21C38 9 62 9 64 21C56 17 44 17 36 21Z', PAPER) + P('M48.5 11H51.5V13.5H54V16H51.5V18.5H48.5V16H46V13.5H48.5Z', '#d8281c'),
  badger: () => P('M33 20C36 9 64 9 67 20L67 24C58 19 42 19 33 24Z', SLATE) + C(50, 15, 2.4, GOLD),
  boar: () => '',
  wolf: () => P('M40 21C42 8 60 6 66 20C58 16 48 17 40 21Z', '#56772f') + P('M62 15C68 2 74 0 77 2C74 8 70 14 65 19Z', '#d8281c'),
  parrot: () => '',
  cat: () => '',
  bat: () => `<circle cx="39" cy="41" r="6.6" fill="none" stroke="${GOLD}" stroke-width="1.6"/><circle cx="61" cy="41" r="6.6" fill="none" stroke="${GOLD}" stroke-width="1.6"/>` + L('M45.5 40.5L54.5 40.5', GOLD, 1.6),
  ox: () => P('M44 64a6 6 0 0 0 12 0', 'none') + `<path d="M45 63a5 5.5 0 1 0 10 0" fill="none" stroke="${GOLD}" stroke-width="2.4"/>`,
  mouse: () => P('M37 27C38 12 62 12 63 27C56 21 44 21 37 27Z', PAPER) + P('M36 27C42 21 58 21 64 27L63 30C57 25 43 25 37 30Z', CREAM),
  magpie: () => '',
  bear: () => P('M38 18C38 8 62 8 62 18C55 15 45 15 38 18Z', PAPER) + P('M37 18C45 14 55 14 63 18L63 21C55 17 45 17 37 21Z', GOLD),
  fox: () => crown('M50 21L34 24L32 13L39 17L43 8L50 15Z', (m) => C(43, 8, 2, m(PAPER))),
  swan: () => crown('M50 20L37 21L32 8L40 13L43 4L50 12Z', (m) => C(32, 8, 2, m('#ff8fa0')) + C(43, 4, 2.2, m('#ff8fa0'))),
  lion: () => crown('M50 20L31 22L27 4L36 11L42-1L50 9Z', (m) => C(27, 4, 2.4, m('#d8281c')) + C(42, -1, 2.6, m('#d8281c')) + P('M50 20L31 22L30.6 18L50 16Z', m('#f0a51e'))) + C(50, 15, 2.6, '#d8281c'),
};

// ---------- coats ----------
const COLLAR = {
  ruff: () => sym((m) => P('M50 66C36 64 20 68 14 78C18 84 26 80 27 84C32 82 36 84 38 87C42 84 46 86 50 88Z', m(PAPER)) + L('M26 72L24 80M34 69L34 82M43 68L44 84', shade(PAPER, 0.84), 1.4)),
  lapel: (c) => P('M50 92L32 68L24 74L40 100L60 100L76 74L68 68Z', PAPER) + P('M50 78L45 72L55 72Z', c.dark) + P('M50 76L46 100L54 100Z', c.dark),
  chain: () => P('M50 88L36 69L64 69Z', PAPER) + L('M26 73C32 92 44 95 50 95C56 95 68 92 74 73', GOLD, 3.2) + C(50, 96, 5, GOLD),
  scarf: () => sym((m) => P('M50 68C40 66 28 68 25 75C32 82 42 84 50 84Z', m(GOLD))) + P('M56 80L70 98L60 102L50 84Z', shade(GOLD)),
  steel: () => sym((m) => P('M50 68C40 66 28 70 22 78C30 90 42 94 50 96Z', m(GREY)) + C(36, 80, 1.8, m(PAPER))),
  ermine: () => sym((m) => P('M50 66C34 64 16 68 8 82L14 100L50 100Z', m(PAPER)) + P('M24 76L26 83L22 83ZM36 74L38 81L34 81ZM30 88L32 95L28 95ZM43 86L45 93L41 93Z', m(INK))),
};
const COAT = { // collar, pattern
  hare: ['ruff', 'dots'], hound: ['lapel', 'bands'], hedgehog: ['scarf', 'plain'], goose: ['ruff', 'checks'], mole: ['scarf', 'plain'],
  stoat: ['lapel', 'plain'], boar: ['steel', 'plain'], wolf: ['scarf', 'bands'], ram: ['lapel', 'bands'], rooster: ['ruff', 'bands'], hawk: ['lapel', 'checks'],
  tortoise: ['steel', 'dots'], badger: ['chain', 'plain'], porcupine: ['scarf', 'bands'], ox: ['steel', 'bands'], toad: ['ruff', 'dots'],
  doe: ['lapel', 'dots'], bat: ['lapel', 'plain'], bear: ['chain', 'dots'], snake: ['ruff', 'checks'], mouse: ['ruff', 'bands'],
  magpie: ['scarf', 'checks'], owl: ['chain', 'bands'], parrot: ['ruff', 'plain'], goat: ['ruff', 'checks'], crow: ['chain', 'plain'], cat: ['lapel', 'plain'],
  fox: ['ruff', 'bands'], swan: ['ermine', 'plain'], lion: ['ermine', 'plain'],
};
function coat(k, c) {
  const [collar, pat] = COAT[k];
  const body = 'M50 66C32 66 8 72 2 92L0 112L50 112Z';
  const deco = {
    plain: '',
    bands: (m) => P('M27 69L20 72L14 112L22 112ZM40 67L34 67.5L32 112L39 112Z', m(c.dark)),
    dots: (m) => [[14, 88], [24, 80], [26, 94], [12, 102], [36, 90], [36, 103]].map(([x, y]) => C(x, y, 2.3, m(GOLD))).join(''),
    checks: (m) => [[12, 84], [24, 76], [24, 92], [12, 100], [36, 84], [36, 100]].map(([x, y]) => P(`M${x} ${y - 7}L${x + 6} ${y}L${x} ${y + 7}L${x - 6} ${y}Z`, m(c.dark))).join(''),
  }[pat];
  return sym((m) => P(body, m(c.deep)) + (deco ? deco(m) : '')) + COLLAR[collar](c);
}

/** One figure as SVG markup. side: 'red' scowls, 'blue' doesn't. */
export function figure(k, side) {
  const c = SIDE[side], [head, eye] = H[k];
  return coat(k, c) + sym(head) + eyes(side, eye) + (HAT[k] ? HAT[k](c) : '');
}
export const portrait = (k, side, cls = '') => `<svg class="fig ${cls}" viewBox="0 -6 100 106" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${figure(k, side)}</svg>`;

// ---------- effect icons ----------
const ic = (d, x = '') => `<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" ${x}/></svg>`;
const ST = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
export const ICON = {
  L: ic('M12 2L3 10L12 18V13H18V7H12Z'),
  R: ic('M8 2L17 10L8 18V13H2V7H8Z'),
  G: ic('M10 1L18 4V10C18 15 14 18 10 19.5C6 18 2 15 2 10V4Z'),
  H: ic('M10 18C4 13 1 10 1 6.3C1 3.5 3 2 5.3 2C7.3 2 9 3 10 5C11 3 12.700 2 14.7 2C17 2 19 3.500 19 6.3C19 10 16 13 10 18Z'),
  T: ic('M10 1.500A8.500 8.500 0 1 0 10 18.500A8.500 8.500 0 1 0 10 1.500M10 6.500A3.500 3.500 0 1 1 10 13.500A3.500 3.500 0 1 1 10 6.500', 'fill-rule="evenodd"'),
  A: ic('M1 10L5 5V8H8V5L10 1L12 5V8H15V5L19 10L15 15V12H12V15L10 19L8 15V12H5V15Z'),
  B: ic('M10 1L18 10H13V19H7V10H2Z'),
  F: ic('M3 8A7 7 0 0 1 16 6M17 2V7H12M17 12A7 7 0 0 1 4 14M3 18V13H8', ST),
  D: ic('M3 3H12V17H3ZM15 6V14M19 10H11', ST),
  M: ic('M2 2H12V12H2ZM8 8H18V18H8Z', 'fill-rule="evenodd"'),
  P: ic('M2 3L9 10L2 17M10 3L17 10L10 17', ST),
  C: ic('M10 3V17M3 10H17', ST),
  X: ic('M4 4L16 16M16 4L4 16', ST),
  W: ic('M3 17C3 8 9 3 17 3C17 11 12 17 3 17Z'),
  V: ic('M4 17L16 3M4 4H8V8H4ZM12 12H16V16H12Z', ST),
  2: ic('M3 7H13A4 4 0 0 1 13 16H6M6 3L2 7L6 11', ST),
  S: ic('M6 5L1 10L6 15M14 5L19 10L14 15', ST),
};
