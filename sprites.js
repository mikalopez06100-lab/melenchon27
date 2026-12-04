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
    // 26 x 36 : plus grand que les opposants, crinière blanche rejetée en arrière,
    // sourcils sombres, lunettes, bouche de tribun, col Mao et badge rouge.
    pal: { N: '#232a4f', n: '#151a35', P: '#1a1f3d', E: '#5a4a48', G: '#8f8a9c', L: '#d6e6f5' },
    rows: [
      '.........KKKKKKK..........',
      '......KKKWWWWWWWKK........',
      '....KKWWWWWWWWWWWWK.......',
      '...KWWWWWWWWWWWWWWWK......',
      '..KWWWwWWWWWWWWWWWWWK.....',
      '..KWWwWWWwWWWWWWwWWWK.....',
      '.KWWwWWwWWSSSSSSSWWWK.....',
      '.KWwWWWWSSSSSSSSSSWK......',
      '.KWWWWWSSSSSSSSSSSSK......',
      '.KWWwWSEEEESSSEEEESK......',
      '..KWWSGGGGGSSGGGGGSK......',
      '..KWWGGLKLGGGGLKLGSK..KK..',
      '..KSSSGGGGGSsGGGGGSK.KSSK.',
      '..KsSSSSSSSsSSSSSSSK.KSSK.',
      '...KSSSSSSssSSSSSSK..KSSK.',
      '...KSSSSKMMMMMKSSSK..KSSK.',
      '...KsSSSKMRRRMKSSsK..KSSKK',
      '....KsSSSKKKKKSSsK..KSSSSK',
      '....KssSSSSSSSSssK..KSSSSK',
      '.....KKsssssssKK...KNNSSK.',
      '......KKNNNNNNKK...KNNNK..',
      '...KKKNNNNNNNNNNKKKNNNK...',
      '..KNNNNNnNNNNNNNNNNNNK....',
      '.KNNNNNNnNNNNNNNNNNNK.....',
      '.KNNnNNNnNNNNRRNNNNK......',
      '.KNNnNNNnNNNNRZNNNNK......',
      '.KNNnKNNnNNNNNNNNNNK......',
      '.KNNnKNNnNNNNNNNNNNK......',
      '.KSSKKNNnNNNNNNNNNNK......',
      '.KSSK.KNNnNNNNNNNNK.......',
      '..KK..KNNNnNNNNNNNK.......',
      '......KPPPPKKPPPPK........',
      '......KPPPPK.KPPPK........',
      '......KPPPK..KPPPK........',
      '.....KKKKKK..KKKKKK.......',
      '.....KKKKK....KKKKK.......',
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
  retaillo: {
    name: 'Bruno Retaillo',
    pal: { N: '#1f2a44', n: '#121a2e', U: '#2d6bd6', P: '#1f2a44' },
    rows: [
      '......KKKKKKKK......',
      '.....KwwwwwwwwK.....',
      '....KwSSSSSSSSwK....',
      '....KwSSSSSSSSwK....',
      '....KSSSSSSSSSSK....',
      '....KSwwSSSSwwSK....',
      '....KKKKKSSKKKKK....',
      '....KKLLKKKKLLKK....',
      '....KSKKKsSKKKSK....',
      '....KSSSSssSSSSK....',
      '....KsSSKKKKSSsK....',
      '.....KsSSSSSSsK.....',
      ...BODY_SUIT,
    ],
  },
  lezard: {
    name: 'David Lézard',
    pal: { N: '#2b3346', n: '#1a1f2c', U: '#3fae4a', P: '#2b3346' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBBBBBBBK.....',
      '....KBBBBBBBbBBK....',
      '....KBBBSSSSSSBK....',
      '....KBSSSSSSSSSK....',
      '....KSBBSSSSBBSK....',
      '....KSKKSSSSKKSK....',
      '....KSSSSsSSSSSK....',
      '....KSSSSssSSSSK....',
      '....KSKMMMMMMKSK....',
      '.....KsSKKKKSsK.....',
      '......KKSSSSKK......',
      ...BODY_SUIT,
    ],
  },
  glucks: {
    name: 'Raphaël Glucksmou',
    pal: { N: '#2a3350', n: '#1a2036', U: '#f4f4fa', P: '#3b4466', H: '#b8b0a8', h: '#8a2b3a' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBbBBBbBK.....',
      '....KBBBBbBBBBBK....',
      '....KBbBSSSSBBBK....',
      '....KBSSSSSSSSBK....',
      '....KSBBSSSSBBSK....',
      '....KSWKSSSSWKSK....',
      '....KSSSSsSSSSSK....',
      '....KSSSSssSSSSK....',
      '....KSSSKMMKSSSK....',
      '.....KsSSSSSSsK.....',
      '....KHHHHHHHHHHK....',
      '...KKhHHhHHhHHhKK...',
      '..KNNNHHNCCNHHNNNK..',
      '..KNNNNHNCCNHNNNNK..',
      '..KNNNNNhCCNNNNNNK..',
      '..KNnNNNhCCNNNNnNK..',
      '..KNnKNNHCCNNNKnNK..',
      '..KNnKNNNCCNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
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

  // ───────── ALLIÉS (renforts ponctuels) ─────────
  bompart: {
    name: 'Manu Bompart, le Stratège',
    pal: { N: '#2b2d3a', n: '#1a1b24', U: '#f4f4fa', P: '#2b2d3a', D: '#2a1a12' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBBBBBBBK.....',
      '....KBBBBBBBBBBK....',
      '....KBSSSSSSSSBK....',
      '....KSSSSSSSSSSK....',
      '....KSBBSSSSBBSK....',
      '....KSKKSSSSKKSK....',
      '....KSSSSsSSSSSK....',
      '....KDSSSssSSSDK....',
      '....KDDSKKKKSDDK....',
      '....KDDDDDDDDDDK....',
      '.....KDDDDDDDDK.....',
      '......KKCCCCKK......',
      '...KKKNNCCCCNNKKK...',
      '..KNNNNNCCCCNNNNNK..',
      '..KNNNNNNCCNNNNNNK..',
      '..KNnNNNNCCNNNRNnK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
    ],
  },
  panache: {
    name: 'Mathilde Panache, la Présidente de groupe',
    pal: { N: '#c41f2e', n: '#8a1420', U: '#140c1c', P: '#232a4f' },
    rows: [
      '......KKKKKKKK......',
      '.....KbbbbbbbbK.....',
      '....KbbbbbbbbbbK....',
      '...KbbbSSSSSbbbbK...',
      '...KbbSSSSSSSSbbK...',
      '...KbSBBSSSSBBSbK...',
      '...KbSKKSSSSKKSbK...',
      '...KbSSSSsSSSSSbK...',
      '...KbSSSSssSSSSbK...',
      '...KbSSSMMMMSSSbK...',
      '...KbbsSSSSSSsbbK...',
      '...KbbbKSSSSKbbbK...',
      '......KKUUUUKK......',
      '...KKKNNUUUUNNKKK...',
      '..KNNNNNUUUUNNNNNK..',
      '..KNNNNNNUUNNNNNNK..',
      '..KNnNNNNNNNNNNnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
    ],
  },
  boyart: {
    name: 'Louis Boyart, le Benjamin',
    pal: { N: '#7d3cff', n: '#5226b0', U: '#ff2d3b', P: '#232a4f' },
    rows: [
      '.....KKKKKKKKKK.....',
      '....KBbBBbBBbBBK....',
      '...KBBBbBBBbBBBBK...',
      '...KBbBBBBBBBbBBK...',
      '....KBSSSSSSSSBK....',
      '....KSBBSSSSBBSK....',
      '....KSKKSSSSKKSK....',
      '....KSSSSsSSSSSK....',
      '....KSSSSssSSSSK....',
      '....KSSKMMMMKSSK....',
      '....KsSSKKKKSSsK....',
      '.....KsSSSSSSsK.....',
      '......KKNNNNKK......',
      '...KKKNNNNNNNNKKK...',
      '..KNNNNNNUUNNNNNNK..',
      '..KNNNNNUNNUNNNNNK..',
      '..KNnNNNNUUNNNNnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNKKKKNNKnNK..',
      '..KSKKNNKnnKNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
    ],
  },
  hassane: {
    name: 'Rima Hassane, l’Eurodéputée',
    pal: { N: '#1d1d26', n: '#0e0e14', U: '#f4f4fa', P: '#1d1d26' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBBBBBBBK.....',
      '....KBBBBBBBBBBK....',
      '...KBBBSSSSSBBBBK...',
      '...KBBSSSSSSSSBBK...',
      '...KBSBBSSSSBBSBK...',
      '...KBSKKSSSSKKSBK...',
      '...KBSSSSsSSSSSBK...',
      '...KBSSSSssSSSSBK...',
      '...KBSSSMMMMSSSBK...',
      '...KBBsSSSSSSsBBK...',
      '..KBBBBKSSSSKBBBBK..',
      '..KBBBKKUUUUKKBBBK..',
      '..KBBNNNUUUUNNNBBK..',
      '..KBNNNNNUUNNNNNBK..',
      '..KNNNNNNUUNNNNNNK..',
      '..KNnNNNNNNNNNNnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
    ],
  },
  coquerelle: {
    name: 'Éric Coquerelle, le Grand Argentier',
    pal: { N: '#2a3350', n: '#1a2036', P: '#2a3350', G: '#8f8a9c' },
    rows: [
      '......KKKKKKKK......',
      '.....KWWWWWWWWK.....',
      '....KWWWWWWWWWWK....',
      '....KWSSSSSSSSWK....',
      '....KSSSSSSSSSSK....',
      '....KSwwSSSSwwSK....',
      '....KGGGGSSGGGGK....',
      '....KGKLGGGGKLGK....',
      '....KwGGGssGGGwK....',
      '....KwwSKKKKSwwK....',
      '....KwwwwwwwwwwK....',
      '.....KwwwwwwwwK.....',
      '......KKCCCCKK......',
      '...KKKNNCRRCNNKKK...',
      '..KNNNNNCRRCNNNNNK..',
      '..KNNNNNNRRNNNNNNK..',
      '..KNnNNNNRRNNNNnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
    ],
  },
  chicoree: {
    name: 'Sophia Chicorée, la Communicante',
    pal: { N: '#f0eef5', n: '#c9c4d6', P: '#140c1c' },
    rows: [
      '......KKKKKKKK......',
      '.....KBBBBBBBBK.....',
      '....KBBBBBBBBBBK....',
      '...KBBBBBBBSSSBBK...',
      '...KBBSSSSSSSSBBK...',
      '...KBSBBSSSSBBSBK...',
      '...KBSKKSSSSKKSBK...',
      '...KBSSSSsSSSSSBK...',
      '...KBSSSSssSSSSBK...',
      '...KBSSSRRRRSSSBK...',
      '...KBBsSSSSSSsBBK...',
      '...KBBBKSSSSKBBBK...',
      '...KBBKKNNNNKKBBK...',
      '...KBKNNNNNNNNKBK...',
      '..KNNNNNNNNNNNNNNK..',
      '..KNNNNNNZZNNNNNNK..',
      '..KNnNNNNNNNNNNnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KNnKNNNNNNNNKnNK..',
      '..KSKKNNNnNNNNKKSK..',
      '..KKK.KNNNnNNNK.KKK.',
      '......KPPPKPPPK.....',
      '......KPPPKPPPK.....',
      '......KPPK.KPPK.....',
      '.....KKKKK.KKKKK....',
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
