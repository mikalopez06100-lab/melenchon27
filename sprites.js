// Mélenchon27 — sprites pixel art 16-bit (grilles 20 px de large).
// Chaque lettre = une couleur de la palette ; "." = transparent.
// Données réutilisables telles quelles dans le jeu (web ou SpriteKit).

const BASE_PAL = {
  K: '#140c1c', // contour
  S: '#f3c39c', s: '#d48f6a', // peau / ombre
  W: '#f7f3ea', w: '#bdb6ad', // cheveux blancs / gris
  B: '#3a2418', b: '#6b4428', // cheveux bruns
  Y: '#f5d36b', y: '#c99a3a', // blond
  C: '#f4f4fa', c: '#b9bfd0', // chemise
  M: '#8a2b2b', // bouche
  R: '#ff2d3b', // rouge insoumis
  A: '#22e3ff', // reflet cyan
  L: '#9fb0c8', // verre
  Z: '#ffc93c', // or
  h: '#3a2f4a', // chapeau
  V: '#7d3cff', // violet
};

const LEGS = [
  '......KPPPKPPPK.....',
  '......KPPPKPPPK.....',
  '......KPPK.KPPK.....',
  '.....KKKKK.KKKKK....',
];

const BODY_SUIT = [
  '......KKCCCCKK......',
  '...KKKNNCUUCNNKKK...',
  '..KNNNNNCUUCNNNNNK..',
  '..KNNNNNNUUNNNNNNK..',
  '..KNnNNNNUUNNNNnNK..',
  '..KNnKNNNUUNNNKnNK..',
  '..KNnKNNNNNNNNKnNK..',
  '..KSKKNNNnNNNNKKSK..',
  '..KKK.KNNNnNNNK.KKK.',
  ...LEGS,
];

const BODY_MAO_RAISED = [
  '......KKNNNNKK...KNK',
  '...KKKNNNnNNNKKKKNNK',
  '..KNNNNNNnNNNNNNNNK.',
  '..KNNNNNNnNNNNNNNK..',
  '..KNnNNNNnNNNRNNNK..',
  '..KNnKNNNnNNNNNNNK..',
  '..KNnKNNNnNNNNNNNK..',
  '..KSKKNNNnNNNNNNNK..',
  '..KKK.KNNNnNNNK.....',
  ...LEGS,
];

const SPRITES = {
  // ───────── HÉROS ─────────
  jlm: {
    name: 'Jean-Luc, le Tribun',
    pal: { N: '#232a4f', n: '#151a35', P: '#232a4f' },
    rows: [
      '......KKKKKKKK......',
      '.....KWWWWWWWWK.....',
      '....KWWWWWWWWWWK..K.',
      '....KWWwWWWWwWWK.KSK',
      '....KWSSSSSSSSWK.KSK',
      '....KSwwwSSwwwSK.KSK',
      '....KSKKSSSSKKSKKSSK',
      '....KSSSSSsSSSSKKSSK',
      '....KSSSSssSSSSKKSSK',
      '....KSSSMMMMSSSK.KNK',
      '....KsSSSSSSSSsK.KNK',
      '.....KsSSSSSSsK..KNK',
      ...BODY_MAO_RAISED,
    ],
  },

  // ───────── ESSAIMS ─────────
  troll: {
    name: 'Le Troll Anonyme',
    pal: { W: '#efe4cf' },
    rows: [
      '....KKKK....',
      '...KWWWWK...',
      '..KWWWWWWK..',
      '.KWKKWWKKWK.',
      '.KWWKWWKWWK.',
      '.KWWWWWWWWK.',
      '.KWWKKKKWWK.',
      '.KWWWWWWWWK.',
      '..KWWWWWWK..',
      '...KKKKKK...',
    ],
  },
  skin: {
    name: 'Le Crâne Rasé',
    pal: { N: '#4b5a2a', n: '#2f3a18', U: '#f4f4fa', P: '#3b5a9a' },
    rows: [
      '......KKKKKKKK......',
      '.....KsSsSsSsSK.....',
      '....KSsSSsSSsSSK....',
      '....KSSSSSSSSSSK....',
      '...KSSSSSSSSSSSSK...',
      '...KsKKKKSSKKKKsK...',
      '...KSSSKSSSSKSSSK...',
      '...KSSSSSssSSSSSK...',
      '...KSSSSSSSSSSSSK...',
      '...KSSSKKKKKKSSSK...',
      '....KsSSSSSSSSsK....',
      '.....KKKKKKKKKK.....',
      ...BODY_SUIT,
    ],
  },
  chroniqueur: {
    name: 'Le Chroniqueur de Plateau',
    pal: { N: '#4a5a8a', n: '#2f3b63', U: '#ffc93c', P: '#2f3b63' },
    rows: [
      '......KKKKKKKK......',
      '.....KbbbbbbbbK.....',
      '....KbbbbbbbbbbK....',
      '....KbSSSSSSSSbK....',
      '....KSSSSSSSSSSK....',
      '....KSKKSSSSKKSK....',
      '....KSSKSSSSKSSK....',
      '....KSSSSsSSSSSK....',
      '....KSSKMMMMKSSK....',
      '....KSSKMMMMKSSK....',
      '....KsSSKKKKSSsK....',
      '.....KsSSSSSSsK.....',
      ...BODY_SUIT,
    ],
  },

  // ───────── BOSS ─────────
  bardelune: {
    name: 'Jordan Bardelune',
    pal: { N: '#1d2a5c', n: '#111a3d', U: '#1d2a5c', P: '#1d2a5c' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBBBBBBBK.....',
      '....KBBBbBBBBBBK....',
      '....KBbBBBBBBBBK....',
      '....KBSSSSSSBBBK....',
      '....KSBBSSSSBBSK....',
      '....KSKKSSSSKKSK....',
      '....KSSSSsSSSSSK....',
      '....KSSSSssSSSSK....',
      '....KSSKCCCCKSSK....',
      '....KsSSKKKKSSsK....',
      '.....KsSSSSSSsK.....',
      ...BODY_SUIT,
    ],
  },
  lapeine: {
    name: 'Marine La Peine',
    pal: { N: '#2a3f8f', n: '#1a2a66', U: '#2a3f8f', P: '#1a2a66' },
    rows: [
      '......KKKKKKKK......',
      '.....KYYYYYYYYK.....',
      '....KYYYYyYYYYYK....',
      '...KYYYyYYYYYYYYK...',
      '...KYYSSSSSSSSYYK...',
      '...KYSyySSSSyySYK...',
      '...KYSKKSSSSKKSYK...',
      '...KYSSSSsSSSSSYK...',
      '...KYSSSSssSSSSYK...',
      '...KYSSSMMMMSSSYK...',
      '...KYYsSSSSSSsYYK...',
      '...KYYYKSSSSKYYYK...',
      ...BODY_SUIT,
    ],
  },
  zemoir: {
    name: 'Éric Zémoir',
    pal: { N: '#3d3f4f', n: '#25262f', U: '#7a1f2b', P: '#25262f' },
    rows: [
      '......KKKKKKKK......',
      '.....KSSSSSSSSK.....',
      '....KBSSSSSSSSBK....',
      '....KBBSSSSSSBBK....',
      '....KBSSSSSSSSBK....',
      '....KSKKKSSKKKSK....',
      '....KKLAKKKKALKK....',
      '....KSKKKsSKKKSK....',
      '....KSSSSssSSSSK....',
      '....KSSSKKKKSSSK....',
      '.....KsSSSSSSsK.....',
      '......KsSSSSsK......',
      ...BODY_SUIT,
    ],
  },
  magnat: {
    name: 'Le Magnat des Médias',
    pal: { N: '#1b1626', n: '#0d0a14', U: '#ffc93c', P: '#1b1626' },
    rows: [
      '......KKKKKKKK......',
      '......KhhhhhhK......',
      '......KhhhhhhK......',
      '......KZZZZZZK......',
      '...KKKKKKKKKKKKKK...',
      '....KwSSSSSSSSwK....',
      '....KwKKKSSKKKwK....',
      '....KSSKSSSSZKZK....',
      '....KSSSSssSSZZK....',
      '....KSwwwwwwwwSK....',
      '....KsSSKKKKSSsK....',
      '.....KsSSSSSSsK.....',
      ...BODY_SUIT,
    ],
  },

  // ───────── COLLECTABLES ─────────
  bulletin: {
    name: 'Bulletin (1 voix)',
    pal: {},
    rows: [
      'KKKKKKK.',
      'KCCCCCKK',
      'KCKKKCCK',
      'KCCCCCCK',
      'KCKKKKCK',
      'KCCCCCCK',
      'KCKKCCRK',
      'KCCCCRCK',
      'KCCRCCCK',
      'KKKKKKKK',
    ],
  },
  urne: {
    name: 'Urne dorée (50 voix)',
    pal: {},
    rows: [
      '...KKKKKK...',
      '...KCCCCK...',
      'KKKKKKKKKKKK',
      'KZZZKKKKZZZK',
      'KZZZZZZZZZZK',
      'KZyZZZZZZyZK',
      'KZZZZRRZZZZK',
      'KZZZZRRZZZZK',
      'KZyZZZZZZyZK',
      'KyyyyyyyyyyK',
      'KKKKKKKKKKKK',
    ],
  },
};

// Rendu d'un sprite dans un canvas, à l'échelle entière (net, sans lissage).
function drawSprite(canvas, id, scale = 6, mode = 'normal') {
  const sp = SPRITES[id];
  const pal = { ...BASE_PAL, ...sp.pal };
  const w = Math.max(...sp.rows.map(r => r.length));
  const h = sp.rows.length;
  sp.rows.forEach(r => { if (r.length !== w) console.warn(`[${id}] ligne de ${r.length} px :`, r); });
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  sp.rows.forEach((row, y) => {
    [...row.padEnd(w, '.')].forEach((ch, x) => {
      if (ch === '.') return;
      let col = pal[ch] || '#ff00ff';
      if (mode === 'holo') col = holo(col, y);
      if (mode === 'silhouette') col = '#4a2d80';
      if (mode === 'white') col = '#ffffff';
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    });
  });
  return canvas;
}

// Variante « Hologramme » : luminance → dégradé violet/cyan + lignes de balayage.
function holo(hex, y) {
  const n = parseInt(hex.slice(1), 16);
  const l = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  const a = y % 2 ? 0.55 : 0.9;
  const r = Math.round(60 + l * 80), g = Math.round(80 + l * 175), b = 255;
  return `rgba(${r},${g},${b},${a})`;
}
