'use strict';
// Mélenchon27 — prototype web (canvas 2D, zéro dépendance).
// Logique reprise du SPEC « Bagnat Survivors » : bullet heaven, joystick flottant, armes automatiques.

const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmt = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// Vibration : l'API standard sur Android. Safari iPhone l'ignore ; depuis iOS 18, basculer un
// interrupteur natif (<input type="checkbox" switch>) déclenche un léger retour haptique : on s'en sert.
// iPhone : Safari n'expose pas navigator.vibrate. Seule astuce connue (iOS 18+) : « cliquer »
// un interrupteur <input switch>, ce qui produit un retour haptique… mais UNIQUEMENT pendant un
// geste de l'utilisateur (toucher qui se termine, clic). Un événement de jeu (estrade, coup)
// ne peut donc pas vibrer tout seul : on le met en attente et on le joue au prochain toucher.
function iosHaptic() {
  const label = document.createElement('label'); label.ariaHidden = 'true'; label.style.display = 'none';
  const input = document.createElement('input'); input.type = 'checkbox'; input.setAttribute('switch', '');
  label.appendChild(input); document.head.appendChild(label); label.click(); label.remove();
}
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let hapticPending = 0;
const inGesture = () => !!(navigator.userActivation && navigator.userActivation.isActive);
if (IOS) for (const ev of ['touchend', 'pointerdown', 'click']) addEventListener(ev, () => {
  if (hapticPending && performance.now() - hapticPending < 1500) { hapticPending = 0; try { iosHaptic(); } catch (e) {} }
}, { capture: true, passive: true });
// Android : chaque appel à navigator.vibrate annule la vibration en cours. Sans garde-fou,
// le petit « bzz » d'un coup reçu ou d'une montée de niveau effaçait aussitôt la grosse
// secousse de l'estrade. On ignore donc un motif plus court tant qu'un plus long tourne,
// et on allonge les impulsions trop brèves (sous ~50 ms, beaucoup de moteurs ne réagissent pas).
let vibEnd = 0, vibLen = 0, vibLast = null;
const vibrate = (p, force) => {
  try {
    if (save.novib && !force) return;
    if (navigator.vibrate) {
      const pat = (Array.isArray(p) ? p : [p]).map((d, i) => i % 2 ? d : Math.max(d, 55));
      const len = pat.reduce((a, b) => a + b, 0), now = performance.now();
      if (!force && now < vibEnd && len < vibLen) return;
      vibEnd = now + len; vibLen = len;
      vibLast = navigator.vibrate(pat);
    }
    else if (IOS) {
      if (force || inGesture()) iosHaptic(); else hapticPending = performance.now();
    }
  } catch (e) {}
};

// ───────── Écran ─────────
let VW = 0, VH = 0, DPR = 1, ZOOM = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = innerWidth; VH = innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  ZOOM = clamp(Math.min(VW, VH) / 680, 0.6, 1.1);
}
addEventListener('resize', resize); resize();

const SPR = {};
const spr = (id, s, m = 'normal') => SPR[id + s + m] || (SPR[id + s + m] = drawSprite(document.createElement('canvas'), id, s, m));

// ───────── Sauvegarde ─────────
const SAVE_KEY = 'm27-save-v1';
function freshSave() { return { voix: 0, up: { speed: 0, magnet: 0, vital: 0, dmg: 0 }, best: {}, top: {}, seen: {}, mute: false, wins: 0 }; }
const MODES_V = 2;
const save = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) { const f = freshSave(); return { ...f, ...s, up: { ...f.up, ...s.up } }; }
  } catch (e) {}
  return freshSave();
})();
if ((save.modesV || 1) < MODES_V) { for (const m of ['eclair', 'campagne']) { delete save.best[m]; delete save.top[m]; } save.modesV = MODES_V; }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

// ───────── Son (synthèse WebAudio) ─────────
let AC = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f, d = 0.08, type = 'square', v = 0.05, f2 = null, delay = 0) {
  if (save.mute || !AC) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
}
const lastSfx = {};
function sfx(n) {
  const now = performance.now(), gap = { shoot: 80, hit: 45, pick: 35, degage: 55 }[n] || 0;
  if (lastSfx[n] && now - lastSfx[n] < gap) return;
  lastSfx[n] = now;
  switch (n) {
    case 'shoot': tone(880, 0.05, 'square', 0.02, 440); break;
    case 'hit': tone(220, 0.04, 'square', 0.025, 130); break;
    case 'pick': tone(990, 0.05, 'triangle', 0.035, 1600); break;
    case 'hurt': tone(170, 0.2, 'sawtooth', 0.07, 60); break;
    case 'degage': tone(500, 0.1, 'triangle', 0.035, 1100); break;
    case 'level': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'square', 0.045, null, i * 0.08)); break;
    case 'boss': [220, 165, 220, 165].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.05, null, i * 0.2)); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, 'square', 0.05, null, i * 0.11)); break;
    case 'lose': [392, 311, 233, 155].forEach((f, i) => tone(f, 0.24, 'triangle', 0.06, null, i * 0.18)); break;
    case 'buy': tone(660, 0.08, 'square', 0.04, 1320); break;
  }
}

// ───────── Données de jeu ─────────
const ENEMIES = {
  troll: { name: 'Le Troll Anonyme', hp: 10, speed: 95, dmg: 4, xp: 1, scale: 2, r: 11, out: 'Signalé, masqué.' },
  skin: { name: 'Le Crâne Rasé', hp: 20, speed: 78, dmg: 7, xp: 1, scale: 2, r: 15, out: 'Renvoyé au vestiaire.' },
  chroniqueur: { name: 'Le Chroniqueur de Plateau', hp: 40, speed: 62, dmg: 11, xp: 5, scale: 2, r: 15, out: 'Coupé au montage.' },
  bardelune: { name: 'Jordan Bardelune', hp: 1400, speed: 70, dmg: 14, xp: 50, scale: 4, r: 34, boss: true, out: 'Reparti tourner un TikTok.' },
  zemoir: { name: 'Éric Zémoir', hp: 2600, speed: 55, dmg: 22, xp: 50, scale: 4, r: 34, boss: true, out: 'Reparti en séance de dédicaces.' },
  lapeine: { name: 'Marine La Peine', hp: 3200, speed: 66, dmg: 24, xp: 50, scale: 4, r: 34, boss: true, out: 'Dédiabolisée… puis dégagée.' },
  retaillo: { name: 'Bruno Retaillo', hp: 2800, speed: 60, dmg: 22, xp: 50, scale: 4, r: 34, boss: true, out: 'Reparti rétablir l’ordre ailleurs.' },
  lezard: { name: 'David Lézard', hp: 2400, speed: 72, dmg: 20, xp: 50, scale: 4, r: 34, boss: true, out: 'Reparti bronzer sur la Croisette.' },
  glucks: { name: 'Raphaël Glucksmou', hp: 900, speed: 58, dmg: 6, xp: 30, scale: 4, r: 34, boss: true, nul: true, out: 'Reparti écrire une tribune.' },
  magnat: { name: 'Le Magnat des Médias', hp: 4200, speed: 62, dmg: 30, xp: 50, scale: 4, r: 34, boss: true, out: 'Zappé.' },
  // Le plus gros boss du jeu : boss final de la Campagne.
  arno: { name: 'Bernard Arnô', hp: 7000, speed: 55, dmg: 34, xp: 80, scale: 5, r: 42, boss: true, out: 'Délocalisé.' },
};
const MOB_OUT = {
  troll: ['SIGNALE !', 'MASQUE !', 'COMPTE SUSPENDU !', 'BLOQUE !', 'RATIO !'],
  skin: ['AU VESTIAIRE !', 'DEGAGE !', 'RETOUR A LA SALLE DE MUSCU !', 'CASQUE PAS FOURNI !'],
  chroniqueur: ['COUPE AU MONTAGE !', 'PUB !', 'FIN DE L EMISSION !', 'RENDEZ L ANTENNE !', 'AUDIMAT ZERO !'],
};

// ───────── Répliques (parodie) ─────────
// Bulles au-dessus des personnages. Texte en capitales sans accents (police pixel).
const QUIPS = {
  arno: {
    intro: 'BONJOUR. JE RACHETE LE MEETING.',
    say: ['UN PETIT SAC ?', 'TAXE ZUCMAN ? JAMAIS !', 'JE PARS EN BELGIQUE', 'TOUT A UN PRIX', 'C EST DE LA MAROQUINERIE', 'COLLECTION PRINTEMPS-ETE', 'MOI, JE CREE DE LA VALEUR', 'MES AVOCATS VOUS APPELLERONT'],
    out: ['Délocalisé.', 'Parti en Belgique.', 'Exilé fiscalement.', 'Racheté par lui-même.'],
  },
  troll: ['SOURCE ?', 'LOL', 'T AS LU L ARTICLE ?', 'PREMIER !', 'JE DIS CA JE DIS RIEN', 'POUCE ROUGE', 'FAKE !', '+1'],
  skin: ['GRRR', 'BAGARRE !', 'QUI TU REGARDES ?', 'JE SAIS PAS LIRE MAIS JE VOTE', 'OU EST MON BOMBER ?'],
  chroniqueur: ['ON NE PEUT PLUS RIEN DIRE !', 'JE DIS CE QUE JE PENSE', 'C EST UN SCANDALE', 'APRES LA PUB', 'QUATRE HEURES D ANTENNE !', 'DEBAT ? QUEL DEBAT ?'],
  bardelune: {
    intro: 'SALUT LES ABONNES !',
    say: ['ABONNEZ-VOUS !', 'MON PROGRAMME ? BIENTOT.', 'QUELLE ENERGIE, HEIN ?', 'JE REPONDRAI EN STORY', 'UN SELFIE AVANT ?', 'PAS DE QUESTION, QUE DES VUES', 'JE PEUX REFAIRE LA PRISE ?', 'LIKEZ, PARTAGEZ, VOTEZ'],
    out: ['Reparti tourner un TikTok.', 'Parti vérifier ses likes.', 'A filmé sa défaite en vertical.', 'Son programme arrive… bientôt.'],
  },
  lapeine: {
    intro: 'NOUVEAU LOGO, MEME RECETTE !',
    say: ['ON A CHANGE LE NOM !', 'DEDIABOLISEE, PROMIS', 'C EST PAS MOI, C EST LE LOGO', 'RENFORTS, VITE !', 'JE SUIS TRES MODEREE', 'MES CHATS VOTENT POUR MOI'],
    out: ['Dédiabolisée… puis dégagée.', 'Repartie changer le nom du parti.', 'Repartie s’occuper de ses chats.'],
  },
  zemoir: {
    intro: 'EN 1515, DEJA...',
    say: ['C ETAIT MIEUX AVANT', 'J AI UN LIVRE A VENDRE', 'DEDICACE ?', 'LISEZ MON CHAPITRE 12', 'PETAIN... NON RIEN', 'L HISTOIRE ME DONNERA RAISON'],
    out: ['Reparti en séance de dédicaces.', 'Reparti réécrire l’Histoire.', 'Reparti en 1515.'],
  },
  retaillo: {
    intro: 'L ORDRE EST ARRIVE !',
    say: ['CIRCULEZ !', 'ORDRE ! ORDRE !', 'PAPIERS, S IL VOUS PLAIT', 'TOUT EST INTERDIT SAUF MOI', 'JE RETABLIS, TU RETABLIS...', 'ARTICLE 1 : C EST MOI QUI DECIDE'],
    out: ['Reparti rétablir l’ordre ailleurs.', 'Circulé. Rien à voir.', 'Reparti remplir des formulaires.'],
  },
  lezard: {
    intro: 'MOINS D ETAT, PLUS DE SOLEIL !',
    say: ['MOINS D ETAT !', 'JE COUPE TOUT', 'BUDGET : ZERO', 'ON SE VOIT A CANNES ?', 'PRIVATISONS LA PLAGE', 'LE SERVICE PUBLIC ? CONNAIS PAS', 'JE ME FAIS DISCRET...'],
    out: ['Reparti bronzer sur la Croisette.', 'Coupé dans son propre budget.', 'Reparti en tapis rouge.'],
  },
  glucks: {
    intro: 'BONJOUR... ON SE CONNAIT ?',
    say: ['UNISSONS-NOUS... SANS VOUS', 'J AI ECRIT UNE TRIBUNE', 'C EST TRES COMPLEXE', 'PLACE PUBLIQUE ! IL Y A QUELQU UN ?', 'DE GAUCHE, MAIS PAS TROP', 'ON EN DEBAT A SAINT-GERMAIN ?', 'JE RECULE, C EST STRATEGIQUE', 'ATTENTION A MON ECHARPE !'],
    out: ['Reparti écrire une tribune.', 'Reparti à Saint-Germain-des-Prés.', 'S’est désisté… en faveur de personne.', 'A perdu son écharpe dans la mêlée.'],
  },
  magnat: {
    intro: 'BIENVENUE SUR MA CHAINE !',
    say: ['C EST MA CHAINE', 'ON VOUS RAPPELLE', 'COUPEZ !', 'TOUT EST A VENDRE', 'J AI RACHETE LE DECOR', 'VOTRE TEMPS DE CERVEAU M APPARTIENT', 'CHRONIQUEURS, A L ANTENNE !'],
    out: ['Zappé.', 'Changé de chaîne.', 'Interrompu par une page de pub.'],
  },
  jlm: ['QU ILS S EN AILLENT TOUS !', 'DEGAGEZ !', 'LE BRUIT ET LA FUREUR !', 'A LA 6E !', 'RESISTANCE !', 'LA REPUBLIQUE, C EST MOI !', 'JE PARLE AU PEUPLE, MOI !', 'ON VA GAGNER !'],
  jlmBoss: ['UN DE MOINS !', 'AU SUIVANT !', 'ET UN DEGAGE DE PLUS !', 'ILS SONT TOUS PAREILS !', 'LE PEUPLE A PARLE !'],
};
function say(ent, text, T = 2.2, col = '#140c1c') {
  if (G.bubbles.length >= 3 && !ent.d?.boss && ent !== P) return;
  G.bubbles = G.bubbles.filter(b => b.ent !== ent);
  G.bubbles.push({ ent, s: text, t: T, T, col });
}

const WEAPONS = {
  verbe: { name: 'Le Verbe Tribunicien', ico: '!', base: 'Des points d’exclamation perforants filent vers l’ennemi le plus proche.', up: ['', '+1 tir', 'Perce 2 ennemis, plus de dégâts', '+1 tir', '+1 tir, cadence accrue', '5 tirs, perce 3 ennemis'] },
  holo: { name: 'L’Hologramme', ico: 'H', base: '2 clones de Jean-Luc tournent autour de lui et repoussent les ennemis.', up: ['', '+1 clone', 'Rotation plus rapide', '+1 clone', '+1 clone', '6 clones, dégâts accrus'] },
  aura: { name: 'L’Aura de la 6e République', ico: '6', base: 'Une zone qui blesse en continu et ralentit les ennemis de 35 %.', up: ['', 'Rayon élargi', 'Ralentit de 43 %', 'Rayon élargi', 'Dégâts accrus', 'Rayon max, ralentit de 55 %'] },
  tract: { name: 'Le Tract Boomerang', ico: 'T', base: 'Un tract traverse les rangs ennemis puis revient : il touche deux fois.', up: ['', 'Plus de portée', '+1 tract', 'Dégâts accrus', '+1 tract', '4 tracts'] },
  pluie: { name: 'La Pluie de Bulletins', ico: 'V', base: '2 zones ciblées, un cercle d’alerte, puis un impact de zone.', up: ['', '+1 zone', 'Zones plus larges', '+1 zone', '+1 zone', '6 zones, dégâts accrus'] },
  fureur: { name: 'Le Bruit et la Fureur', ico: 'F', base: 'Une onde balaie devant Jean-Luc, avec un fort recul.', up: ['', 'Frappe aussi derrière', 'Onde plus large', 'Dégâts accrus', 'Cadence accrue', 'Onde maximale'] },
};
const PASSIVES = {
  conviction: { name: 'Conviction', ico: 'C', desc: '+15 % de dégâts par niveau.' },
  meeting: { name: 'Meeting en plein air', ico: 'M', desc: '-10 % de temps de recharge par niveau.' },
  colmao: { name: 'Col Mao', ico: '+', desc: '+25 PV max et +0,5 PV/s par niveau.' },
  aimant: { name: 'Aimant à voix', ico: 'A', desc: '+35 % de collecte et +8 % de vitesse par niveau.' },
};
const META = {
  speed: { name: 'Footing militant', desc: '+5 % de vitesse' },
  magnet: { name: 'Porte-à-porte', desc: '+10 % de rayon de collecte' },
  vital: { name: 'Coffre de tribun', desc: '+10 PV max' },
  dmg: { name: 'Éloquence', desc: '+5 % de dégâts' },
};
const META_COST = [30, 70, 130, 210, 320];

// ───────── Score ─────────
// Points par opposant dégagé, +10 pts par seconde tenue, et la Ferveur : un multiplicateur
// qui monte de ×0,5 tous les 40 dégagés sans être touché (jusqu'à ×4) et retombe à ×1 au premier coup reçu.
// Sans limite en Mandat infini : plus on tient, plus le score monte.
const PTS = { troll: 10, skin: 20, chroniqueur: 50 }, BOSS_PTS = 2000, TIME_PTS = 10, WIN_PTS = 5000;
const ferveur = () => 1 + Math.min(3, Math.floor(G.combo / 40) * 0.5);
const fmtPts = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function addScore(base) { G.score += base * ferveur(); }

// ───────── Classement en ligne ─────────
// Supabase (projet MasterPromptProject, table m27_scores). La clé est publique par conception :
// elle ne donne accès qu'aux fonctions m27_submit (avec garde-fous) et m27_top.
const LB_URL = 'https://vgdspxhuqdfilrkhipvx.supabase.co/rest/v1/rpc/', LB_KEY = 'sb_publishable_T8yShyymLrQ8v03mqxwIqw_7uuSDw43';
async function lbCall(fn, body) {
  const r = await fetch(LB_URL + fn, { method: 'POST', headers: { apikey: LB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.message) || 'HTTP ' + r.status);
  return j;
}
const PSEUDO_RE = /^[A-Za-z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜàâäçéèêëîïôöùûü _.-]{2,16}$/;
let lastRun = null;
const NAME_HELP = 'Nom de 2 à 16 caractères : lettres, chiffres, espace, . _ -';
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Fin de partie : sans nom enregistré, on le demande ; avec un nom, le score part tout seul.
function prepareSend() {
  const box = $('#lbSendBox'), ask = $('#nameAsk'), msg = $('#lbMsg');
  box.hidden = !lastRun || lastRun.score <= 0;
  $('#pseudo').value = save.pseudo || '';
  $('#bSend').disabled = false;
  msg.textContent = '';
  if (box.hidden) return;
  if (save.pseudo && !window.__bot) { ask.hidden = true; sendScore(); }
  else ask.hidden = false;
}
async function sendScore() {
  const msg = $('#lbMsg'), btn = $('#bSend'), ask = $('#nameAsk');
  const pseudo = (ask.hidden ? save.pseudo : $('#pseudo').value).trim();
  if (!PSEUDO_RE.test(pseudo)) { msg.textContent = NAME_HELP; ask.hidden = false; return; }
  if (!lastRun || lastRun.sent) return;
  save.pseudo = pseudo; persist();
  btn.disabled = true; msg.textContent = `Envoi au classement sous le nom ${pseudo.toUpperCase()}…`;
  try {
    const rank = await lbCall('m27_submit', { p_pseudo: pseudo, p_mode: lastRun.mode, p_score: lastRun.score, p_duree: Math.max(1, lastRun.t), p_degages: lastRun.k });
    lastRun.sent = true; ask.hidden = true;
    if (!lastRun.entry.n) { lastRun.entry.n = pseudo; persist(); const li = $('#endTop li.me span:nth-child(3)'); if (li) li.textContent = pseudo.toUpperCase().slice(0, 9); }
    msg.innerHTML = `<b>${esc(pseudo.toUpperCase())}</b> est <b>n°${rank}</b> du classement ${esc(MODES[lastRun.mode].name)}. <a href="#" id="chgName">Changer de nom</a>`;
    $('#chgName').onclick = ev => { ev.preventDefault(); showLeaderboard(lastRun.mode); };
  } catch (err) {
    btn.disabled = false; ask.hidden = false;
    msg.textContent = /trop/.test(err.message) ? 'Trop d’envois, réessaie dans une minute.' : navigator.onLine ? 'Envoi refusé : ' + err.message : 'Pas de connexion : le score n’est pas parti.';
  }
}
function setName() {
  const v = $('#pseudo2').value.trim(), m = $('#lbNameMsg');
  if (!PSEUDO_RE.test(v)) { m.textContent = NAME_HELP; return; }
  save.pseudo = v; persist();
  m.textContent = `Enregistré : tes prochains scores partiront sous le nom ${v.toUpperCase()}.`;
  showLeaderboard(lbMode, true);
}
let lbMode = 'infini';
async function showLeaderboard(mode = lbMode, keepMsg = false) {
  lbMode = mode; hideAll(); $('#lb').hidden = false;
  $('#pseudo2').value = save.pseudo || '';
  if (!keepMsg) $('#lbNameMsg').textContent = save.pseudo ? '' : 'Choisis ton nom : tes scores partiront tout seuls au classement.';
  document.querySelectorAll('#lbTabs button').forEach(b => b.classList.toggle('on', b.dataset.lb === mode));
  const box = $('#lbList'); box.innerHTML = '<li class="info">Chargement…</li>';
  try {
    const rows = await lbCall('m27_top', { p_mode: mode });
    if (lbMode !== mode) return;
    box.innerHTML = rows.length ? rows.map(r => `<li class="${save.pseudo && r.pseudo.toLowerCase() === save.pseudo.toLowerCase() ? 'me' : ''}"><span>${r.rang}.</span><b></b><span>${fmtPts(r.score)}</span><span>${fmt(r.duree)}</span></li>`).join('') : '<li class="info">Personne encore. Sois le premier !</li>';
    // Pseudo inséré en texte brut (jamais en HTML).
    rows.forEach((r, i) => { const b = box.children[i].querySelector('b'); if (b) b.textContent = r.pseudo; });
  } catch (err) {
    box.innerHTML = `<li class="info">${navigator.onLine ? 'Classement indisponible pour le moment.' : 'Pas de connexion.'}</li>`;
  }
}

// Renforts ponctuels : une carte d'adhérent apparaît près de Jean-Luc ; la ramasser fait venir un allié 20 s.
// Noms parodiques, comme pour les adversaires.
const ALLIES = {
  bompart: { name: 'Manu Bompart', role: 'Le Stratège : tire des notes de synthèse en rafale.', cry: 'ON A UN PLAN !', say: ['J AI UN TABLEUR POUR CA', 'TOUT EST CHIFFRE !', 'NOTE DE SYNTHESE !', 'C ETAIT PREVU'] },
  panache: { name: 'Mathilde Panache', role: 'La Présidente de groupe : motion de censure autour d’elle.', cry: 'MOTION DE CENSURE !', say: ['RAPPEL AU REGLEMENT !', 'ON DEPOSE UN AMENDEMENT', 'A L ASSEMBLEE !', 'SUSPENSION DE SEANCE !'] },
  boyart: { name: 'Louis Boyart', role: 'Le Benjamin : fonce dans le tas.', cry: 'ON LACHE RIEN !', say: ['EN DIRECT SUR MON STREAM !', 'LA JEUNESSE EST LA !', 'CHAUD DEVANT !', 'J ARRIVE !'] },
  hassane: { name: 'Rima Hassane', role: 'L’Eurodéputée : des threads interminables qui transpercent tout, de très loin.', cry: 'EN DIRECT DE STRASBOURG !', say: ['THREAD 1/47', 'JE SERAI SUR TOUS LES PLATEAUX', 'AU PARLEMENT EUROPEEN !', 'ON NE ME FERA PAS TAIRE', 'ABONNEZ-VOUS A MON THREAD'] },
  coquerelle: { name: 'Éric Coquerelle', role: 'Le Grand Argentier : redistribue des PV à Jean-Luc et taxe les opposants autour.', cry: 'ON VA TAXER !', say: ['TAXONS LES SUPERPROFITS !', 'MOI, J AI LU LE BUDGET', 'COMMISSION DES FINANCES !', 'ARTICLE 40 MON OEIL', 'REDISTRIBUTION !'] },
  guettee: { name: 'Clémence Guettée', role: 'La Planificatrice : trois exemplaires du programme tournent autour de Jean-Luc et cognent tout ce qui approche.', cry: 'TOUT EST PLANIFIE !', say: ['C EST DANS LE PROGRAMME', 'PLANIFICATION ECOLOGIQUE !', 'PAGE 47, ALINEA 3', 'J AI LE CHIFFRAGE', 'VICE-PRESIDENTE, MERCI'] },
  carotte: { name: 'Aymeric Carotte', role: 'L’Antispéciste : lance des carottes bio dans toutes les directions.', cry: 'LIBEREZ LES CAROTTES !', say: ['100 % VEGETAL !', 'PENSEZ AUX ANIMAUX !', 'ARRETEZ LA CORRIDA !', 'MANGEZ DES LEGUMES !', 'MEME LES TROLLS ONT DES DROITS'] },
  chicoree: { name: 'Sophia Chicorée', role: 'La Communicante : ses éléments de langage ralentissent tous les opposants autour.', cry: 'ELEMENTS DE LANGAGE !', say: ['ON RESTE SUR LE MESSAGE', 'PLAN MEDIA ACTIVE', 'J AI LA VIDEO', 'CA VA FAIRE LE BUZZ', 'PAS DE COMMENTAIRE'] },
};
const ALLY_DUR = 22, CARD_EVERY = 30, CARD_LIFE = 18;

// Estrades de meeting : une par bloc de 1100 px. Rester 1 s dessus déclenche un discours
// qui dégage tous les opposants autour (les boss perdent 8 % de leurs PV). Recharge 30 s.
const STAGE_CELL = 1100, STAGE_W = 180, STAGE_H = 96, STAGE_LIFT = 14, STAGE_R = 320, STAGE_CD = 30, STAGE_CHARGE = 1;
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function stageOf(cx, cy) {
  if (cx === 0 && cy === 0) return { k: '0,0', x: 0, y: 330 };
  return { k: cx + ',' + cy, x: cx * STAGE_CELL + 200 + hash2(cx, cy) * 700, y: cy * STAGE_CELL + 200 + hash2(cy + 7, cx - 3) * 700 };
}
function stagesAround(x, y, r) {
  const out = [], c0 = Math.floor((x - r) / STAGE_CELL), c1 = Math.floor((x + r) / STAGE_CELL), r0 = Math.floor((y - r) / STAGE_CELL), r1 = Math.floor((y + r) / STAGE_CELL);
  for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) out.push(stageOf(cx, cy));
  return out;
}
function stageAt(x, y) {
  const st = stageOf(Math.floor(x / STAGE_CELL), Math.floor(y / STAGE_CELL));
  return Math.abs(x - st.x) < STAGE_W / 2 && Math.abs(y - st.y) < STAGE_H / 2 ? st : null;
}
const stageReady = st => (G.stageCd[st.k] || 0) <= G.time;

const MODES = {
  // Meeting : partie express, on tient 1:30 et c'est gagné (Glucksmou + un boss tiré au sort).
  eclair: { name: 'Meeting', dur: 90, timeWin: true, bosses: [[20, 'glucks'], [50, '?']] },
  // Campagne : 3 min, La Peine + deux boss tirés au sort, le Magnat, puis Bernard Arnô à abattre (voir bossPlan).
  campagne: { name: 'Campagne', dur: 180, bosses: [[25, 'glucks'], [55, '?'], [90, '?'], [120, '?'], [150, 'magnat'], [180, 'arno']] },
  // Présidentielle : sans fin, et pas de victoire possible… pour l'instant.
  infini: { name: 'Présidentielle', dur: 0, bosses: null },
};
let CAMP_BOSS = 1.1, CAMP_MAGNAT = 1.1, CAMP_ARNO = 0.65, CAMP_SPAWN = 1.3;
const xpNext = l => Math.round(2 + l * 2.5 + Math.pow(l, 1.5));

// ───────── État ─────────
let G = null, P = null;

const MINI_BOSSES = ['bardelune', 'zemoir', 'retaillo', 'lezard'];
function bossPlan(mode) {
  const M = MODES[mode];
  if (!M.bosses) return null;
  const pool = MINI_BOSSES.slice().sort(() => Math.random() - 0.5);
  const minis = mode === 'eclair' ? pool : [...pool.slice(0, 2), 'lapeine'].sort(() => Math.random() - 0.5);
  let j = 0;
  return M.bosses.map(([t, k]) => [t, k === '?' ? minis[j++] : k]);
}

function stats() {
  const p = P.passives, u = save.up;
  return {
    dmgMul: (1 + 0.15 * (p.conviction || 0)) * (1 + 0.05 * u.dmg),
    cdMul: 1 - 0.1 * (p.meeting || 0),
    maxHp: 100 + 25 * (p.colmao || 0) + 10 * u.vital,
    regen: 0.5 * (p.colmao || 0),
    magnet: 150 * (1 + 0.35 * (p.aimant || 0)) * (1 + 0.1 * u.magnet),
    speed: 155 * (1 + 0.08 * (p.aimant || 0)) * (1 + 0.05 * u.speed),
  };
}

function startGame(mode) {
  audio();
  hideAll();
  P = { x: 0, y: 0, r: 14, face: 1, inv: 0, hp: 0, xp: 0, lvl: 1, next: xpNext(1), weapons: { verbe: 1 }, passives: {}, trail: 0 };
  G = {
    mode, time: 0, kills: 0, voix: 0, enemies: [], shots: [], eshots: [], hazards: [], pickups: [], zones: [], fx: [], fly: [], parts: [], texts: [],
    wt: {}, holoA: 0, holoPos: [], auraR: 0, spawnAcc: 0, nextWave: 18, bi: 0, bosses: bossPlan(mode), score: 0, combo: 0, bossKills: 0, allies: [], nextCard: 20, bubbles: [], nextQuip: 6, stageCd: {}, charge: 0, lift: 0, pending: 0, modal: null, over: false, shake: 0, lastQuote: -99, winAt: 0,
  };
  G.S = stats(); P.hp = G.S.maxHp;
  $('#hud').hidden = false;
  renderSlots();
}

// ───────── Grille spatiale ─────────
const CELL = 64; const grid = new Map();
function buildGrid() {
  grid.clear();
  for (const e of G.enemies) {
    if (e.dead) continue;
    const k = Math.floor(e.x / CELL) * 100003 + Math.floor(e.y / CELL);
    let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e);
  }
}
function query(x, y, r, cb) {
  const R = r + 40;
  const x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL), y0 = Math.floor((y - R) / CELL), y1 = Math.floor((y + R) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const a = grid.get(cx * 100003 + cy); if (a) for (const e of a) cb(e);
  }
}
// Boss le plus proche à portée : les armes ciblées lui réservent une partie de leurs tirs.
function nearBoss(maxR) {
  let best = null, bd = maxR * maxR;
  for (const e of G.enemies) { if (e.dead || !e.d.boss) continue; const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function nearest(x, y, maxR) {
  let best = null, bd = maxR * maxR;
  for (const e of G.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}

// ───────── Ennemis ─────────
function edgePos(extra = 60, near = G && G.time < 40) {
  const a = rnd(0, TAU), c = Math.cos(a), sn = Math.sin(a);
  // Début de partie : on apparaît juste derrière le bord réel de l'écran (et non sur le cercle
  // qui l'englobe, à ~800 px sur téléphone en portrait) pour que l'action démarre tout de suite.
  const hw = VW / ZOOM / 2, hh = VH / ZOOM / 2;
  const R = near ? Math.min(hw / Math.max(Math.abs(c), 1e-3), hh / Math.max(Math.abs(sn), 1e-3)) + 50 : Math.hypot(VW, VH) / ZOOM / 2 + extra;
  return [P.x + c * R, P.y + sn * R];
}
function makeEnemy(type, x, y, hpMul = 1) {
  const d = ENEMIES[type], img = spr(type, d.scale);
  const e = { type, d, x, y, hp: d.hp * hpMul, max: d.hp * hpMul, kx: 0, ky: 0, flash: 0, slow: 0, hcd: 0, ai: rnd(1.5, 2.5), dash: 0, dm: d.boss ? 1 : 1 + G.time / (G.mode === 'campagne' ? 85 : 150), sm: MODES[G.mode].dur ? 1 : 1 + Math.max(0, G.time - 300) / 600, img, w: img.width, h: img.height, dead: false };
  G.enemies.push(e);
  save.seen[type] = 1;
  return e;
}
function spawnMob(t, hpMul) {
  const r = Math.random();
  const type = t < 45 ? (r < 0.65 ? 'troll' : 'skin') : (r < 0.45 ? 'troll' : r < 0.8 ? 'skin' : 'chroniqueur');
  const [x, y] = edgePos();
  const n = type === 'troll' && Math.random() < 0.35 ? 4 : 1;
  for (let i = 0; i < n; i++) makeEnemy(type, x + rnd(-30, 30), y + rnd(-30, 30), hpMul);
}
function ring(type, n, hpMul) {
  // Arc de 270° : on laisse toujours une sortie au joueur.
  const R = Math.hypot(VW, VH) / ZOOM / 2 + 30, gap = rnd(0, TAU);
  for (let i = 0; i < n; i++) { const a = gap + TAU / 8 + i / (n - 1) * TAU * 0.75; makeEnemy(type, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, hpMul); }
}
function spawnBoss(type, hpMul = 1) {
  const [x, y] = edgePos(40, false); // les boss gardent leur entrée de loin
  const e = makeEnemy(type, x, y, hpMul);
  e.quip = rnd(5, 8);
  const nul = ENEMIES[type].nul;
  banner(nul ? 'ALERTE ?' : 'ALERTE', `${noAcc(ENEMIES[type].name).toUpperCase()} ${nul ? 'ESSAIE D ENTRER EN SCENE' : 'ENTRE EN SCENE'}`);
  say(e, QUIPS[type].intro, 3);
  if (nul) { say(P, 'LUI ? SERIEUSEMENT ?', 2.4); sfx('pick'); return e; }
  sfx('boss'); vibrate([60, 40, 60]);
  if (type === 'arno') { G.shake = 0.5; say(P, pick(['LE VOILA, LE VRAI PATRON !', 'ON VA LE TAXER, CELUI-LA !', 'L ARGENT N ACHETE PAS LE PEUPLE !']), 2.6); }
  // Un camarade accourt à chaque boss.
  if (G.allies.length < 2) G.allyAt = G.time + 1.8;
  return e;
}
function bossAI(e, dt, ux, uy) {
  e.ai -= dt;
  if (e.hide > 0) e.hide -= dt;
  if (e.ai > 0) return;
  const hm = 1 + G.time / 150;
  switch (e.type) {
    case 'bardelune':
      // Un sprint pour le selfie… puis une pause pour souffler.
      if (!e.phase) { e.phase = 1; e.ai = 1.1; e.dash = 0.5; addText(e.x, e.y - e.h / 2 - 8, 'SELFIE !', '#22e3ff', 1, 10); }
      else {
        e.phase = 0; e.ai = 2.7; e.rest = 1.6;
        say(e, pick(['OUF... PAUSE.', 'JE SOUFFLE 2 MINUTES', 'ON REFAIT LA PRISE ?']), 1.6);
        if (Math.random() < 0.6) {
          const hw = VW / ZOOM / 2 - 40, hh = VH / ZOOM / 2 - 60;
          const fan = G.enemies.find(c => c.type === 'chroniqueur' && !c.dead && Math.abs(c.x - P.x) < hw && Math.abs(c.y - P.y) < hh);
          if (fan) say(fan, 'MAIS OU TROUVE-T-IL TOUTE CETTE ENERGIE ?', 2.6);
          else say({ get x() { return e.x; }, get y() { return e.y - 40; }, get dead() { return e.dead; }, h: e.h, d: { boss: true } }, 'MAIS OU TROUVE-T-IL TOUTE CETTE ENERGIE ?', 2.6, '#b0186a');
        }
      }
      break;
    case 'zemoir':
      e.ai = 2.2;
      for (let i = -2; i <= 2; i++) {
        const a = Math.atan2(uy, ux) + i * 0.22;
        G.eshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, life: 4, txt: pick(['1515', '800', '1214', '1685', '987', '1066']), dmg: Math.round(10 * e.dm) });
      }
      break;
    case 'lapeine':
      e.ai = 4;
      if (G.enemies.length < 420) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; makeEnemy('skin', e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70, hm); }
      addText(e.x, e.y - e.h / 2 - 8, 'RENFORTS !', '#ffc93c', 1, 10);
      break;
    case 'glucks':
      // Au bout de 25 s, il se désiste tout seul.
      if (!e.born) e.born = G.time;
      if (G.time - e.born > 25) { e.desist = true; addText(e.x, e.y - e.h / 2 - 8, 'JE ME DESISTE !', '#a99bc9', 1.4, 10); hurt(e, 1e6, 0, 0, true); break; }
      // Une tribune lente et inoffensive… ou presque.
      e.ai = 3;
      G.eshots.push({ x: e.x, y: e.y, vx: ux * 85, vy: uy * 85, life: 6, txt: pick(['TRIBUNE', 'OP-ED', 'NUANCE']), dmg: 4 });
      if (Math.random() < 0.4) addText(e.x, e.y - e.h / 2 - 8, pick(['JE RECULE !', 'C EST COMPLEXE...', 'UNION ?']), '#a99bc9', 1, 9);
      break;
    case 'retaillo':
      // Rétablit l'ordre : un cercle de panneaux STOP qui s'élargit.
      e.ai = 3.4;
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd(0, 0.3); G.eshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 4.5, txt: 'STOP', dmg: Math.round(10 * e.dm) }); }
      addText(e.x, e.y - e.h / 2 - 8, 'ORDRE !', '#2d6bd6', 1, 10);
      break;
    case 'lezard':
      // Le lézard se camoufle (presque invisible, encaisse peu), puis réapparaît près de Jean-Luc et fonce.
      if (!e.hide || e.hide <= 0) {
        if (e.phase) { e.phase = 0; e.ai = 3.2; const a = rnd(0, TAU); e.x = P.x + Math.cos(a) * 190; e.y = P.y + Math.sin(a) * 190; e.dash = 0.45; addText(e.x, e.y - e.h / 2 - 8, 'COUPES BUDGETAIRES !', '#3fae4a', 1.2, 9); }
        else { e.phase = 1; e.hide = 1.3; e.ai = 1.3; addText(e.x, e.y - e.h / 2 - 8, 'CAMOUFLAGE !', '#3fae4a', 1, 10); }
      }
      break;
    case 'arno': {
      // Salve de sacs de luxe, et une fois sur trois une « vente privée » : des sacs tombent du ciel
      // sur des zones marquées au sol autour de Jean-Luc (1,1 s pour s'écarter).
      e.n = (e.n || 0) + 1;
      const rage = e.hp < e.max * 0.5;
      if (e.n % 3 === 0) {
        e.ai = 2.4;
        for (let i = 0; i < (rage ? 9 : 7); i++) G.hazards.push({ x: P.x + (i ? rnd(-200, 200) : 0), y: P.y + (i ? rnd(-200, 200) : 0), r: 46, t: 1.1, T: 1.1, dmg: 13 });
        say(e, pick(['VENTE PRIVEE !', 'SOLDES ? JAMAIS. CADEAU !', 'NOUVELLE COLLECTION !']), 1.6);
      } else {
        e.ai = rage ? 1.6 : 2.2;
        const a0 = Math.atan2(P.y - e.y, P.x - e.x), n = rage ? 7 : 5;
        for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.22; G.eshots.push({ k: 'sac', x: e.x, y: e.y - 10, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, rot: 0, life: 4, dmg: 9 }); }
        addText(e.x, e.y - e.h / 2 - 8, pick(['CADEAU !', 'UN PETIT SAC ?', 'MAROQUINERIE !']), '#e0b860', 1, 10);
      }
      break;
    }
    case 'magnat':
      e.ai = 3.2;
      if (G.enemies.length < 420) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(0, 1); makeEnemy('chroniqueur', e.x + Math.cos(a) * 80, e.y + Math.sin(a) * 80, hm); }
      addText(e.x, e.y - e.h / 2 - 8, 'ZAPPING !', '#ff4fa3', 1, 10);
      break;
  }
}

// ───────── Dégâts ─────────
function addText(x, y, s, c = '#fff', T = 0.6, size = 9) {
  G.texts.push({ x, y, s, c, t: T, T, size });
}
function hurt(e, base, kx = 0, ky = 0, quiet = false) {
  if (e.dead) return;
  const dmg = Math.max(1, Math.round(base * G.S.dmgMul * rnd(0.9, 1.1) * (e.hide > 0 ? 0.25 : 1)));
  e.hp -= dmg; e.flash = 0.08;
  // Les opposants encaissent de mieux en mieux le recul : passé quelques minutes, on ne peut plus les tenir à distance indéfiniment.
  const kb = e.d.boss ? 0.06 : 1 / (1 + G.time / (MODES[G.mode].dur ? 900 : 240)); e.kx += kx * kb; e.ky += ky * kb;
  if (G.texts.length < 70) addText(e.x + rnd(-6, 6), e.y - e.h / 2, '-' + dmg, quiet ? '#ffb3d6' : '#fff', 0.6, quiet ? 7 : 9);
  if (!quiet) sfx('hit');
  if (e.hp <= 0) degage(e);
}
function drop(x, y, k) {
  const v = { b1: 1, b5: 5, urne: 50, soin: 0 }[k];
  if (G.pickups.length > 450 && k !== 'soin') { const p = pick(G.pickups); p.v += v; p.k = p.k === 'urne' ? 'urne' : 'b5'; return; }
  G.pickups.push({ x, y, k, v, mag: k === 'urne', sp: 0 });
}
function degage(e) {
  e.dead = true; G.kills++;
  const side = Math.sign(e.x - P.x) || 1, T = e.d.boss ? 1.4 : 0.8;
  G.fly.push({ img: e.img, x: e.x, y: e.y, vx: side * rnd(160, 260), vy: rnd(-420, -300), rot: 0, vr: side * rnd(6, 12), t: T, T });
  for (let i = 0; i < (e.d.boss ? 40 : 6); i++) {
    G.parts.push({ x: e.x, y: e.y, vx: rnd(-160, 160), vy: rnd(-220, 40), t: rnd(0.4, 0.9), c: pick(['#ff2d3b', '#ffc93c', '#22e3ff', '#ff4fa3', '#fff6e9']), s: rnd(2, 4) });
  }
  G.combo++;
  if (e.d.boss && !e.d.nul) G.bossKills++;
  addScore(e.d.nul ? 300 : e.d.boss ? BOSS_PTS * (1 + 0.25 * (G.bossKills - 1)) : PTS[e.type] || 10);
  if (e.d.boss) {
    drop(e.x, e.y, 'urne');
    for (let i = 0; i < 12; i++) drop(e.x + rnd(-60, 60), e.y + rnd(-60, 60), 'b5');
    banner(e.desist ? 'DESISTEMENT !' : 'DEGAGE !', noAcc(e.desist ? 'S’est désisté… en faveur de personne.' : pick(QUIPS[e.type].out)).toUpperCase());
    say(P, e.d.nul ? pick(['MEME PAS EU BESOIN DE FORCER', 'IL ETAIT LA, LUI ?', 'TROP FACILE']) : pick(QUIPS.jlmBoss), 2);
    sfx('win'); vibrate([80, 50, 80]); G.shake = 0.3;
    if (e.final && MODES[G.mode].dur) G.winAt = G.time + 1.6;
  } else {
    drop(e.x, e.y, e.d.xp >= 5 ? 'b5' : 'b1');
    if (Math.random() < (e.type === 'chroniqueur' ? 0.04 : 0.006)) drop(e.x + 10, e.y, 'soin');
    sfx('degage');
    if (Math.random() < 0.06) addText(e.x, e.y - 30, pick(MOB_OUT[e.type]), '#22e3ff', 1, 8);
  }
}
function hurtPlayer(d) {
  if (G.combo >= 40) addText(P.x, P.y - 70, 'FERVEUR PERDUE', '#a99bc9', 1, 8);
  G.combo = 0;
  P.hp -= d; P.inv = 0.55; G.shake = 0.22;
  sfx('hurt'); vibrate(35);
  if (G.time - G.lastQuote > 8) { G.lastQuote = G.time; say(P, pick(QUIPS.jlm), 1.6); }
  if (P.hp <= 0) { P.hp = 0; endGame(false); }
}

// ───────── Estrade et renforts ─────────
function discours(st) {
  G.charge = 0; G.stageCd[st.k] = G.time + STAGE_CD;
  let n = 0;
  for (const e of G.enemies) {
    if (e.dead || Math.hypot(e.x - P.x, e.y - P.y) > STAGE_R) continue;
    if (e.d.boss) hurt(e, e.max * 0.08 / G.S.dmgMul, 0, 0);
    else { hurt(e, 1e6, 0, 0, true); n++; }
  }
  G.fx.push({ k: 'ring', x: P.x, y: P.y, r: STAGE_R, t: 0.5, T: 0.5 }, { k: 'ring', x: P.x, y: P.y, r: STAGE_R * 0.6, t: 0.35, T: 0.35 });
  addText(P.x, P.y - 70, pick(['DISCOURS !', 'LA 6E REPUBLIQUE !', 'RESISTANCE !', 'ON VA GAGNER !']), '#ffc93c', 1.6, 12);
  if (n) addText(P.x, P.y - 52, `${n} DEGAGES`, '#22e3ff', 1.4, 9);
  G.shake = 0.35; sfx('win'); vibrate([60, 40, 60, 40, 120]);
}
function summonAlly(want) {
  const free = Object.keys(ALLIES).filter(id => !G.allies.some(a => a.type === id));
  if (!free.length) { G.allies.forEach(a => a.t = ALLY_DUR); return; }
  const type = free.includes(want) ? want : pick(free), d = ALLIES[type], img = spr(type, 2);
  G.allies.push({ type, d, img, x: P.x + rnd(-40, 40), y: P.y + 60, t: ALLY_DUR, cd: 0.5, dash: 0, vx: 0, vy: 0, hit: new Set(), face: 1, slot: G.allies.length });
  banner('RENFORT !', `${noAcc(d.name).toUpperCase()} REJOINT LE MEETING`);
  if (!save.allies) save.allies = {};
  if (!save.allies[type]) { save.allies[type] = 1; persist(); }
  say(G.allies[G.allies.length - 1], d.cry, 2.4);
  sfx('level'); vibrate([30, 30, 30]);
}
function updateAllies(dt) {
  const pw = 1 + G.time / 300;
  for (const a of G.allies) {
    a.t -= dt; a.cd -= dt;
    if ((a.quip = (a.quip ?? rnd(6, 9)) - dt) <= 0) { a.quip = rnd(7, 11); say(a, pick(a.d.say), 2); }
    if (a.dash > 0) {
      a.dash -= dt; a.x += a.vx * dt; a.y += a.vy * dt;
      query(a.x, a.y, 34, e => { if (e.dead || a.hit.has(e) || Math.hypot(e.x - a.x, e.y - a.y) > e.d.r + 18) return; a.hit.add(e); hurt(e, 22 * pw, a.vx * 0.9, a.vy * 0.9); });
    } else {
      // Suit Jean-Luc, un peu en retrait, chacun à sa place.
      const ang = G.time * 0.8 + a.slot * TAU / 3, tx = P.x + Math.cos(ang) * 80, ty = P.y + Math.sin(ang) * 55;
      const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
      if (d > 700) { a.x = tx; a.y = ty; }
      else if (d > 4) { const v = Math.min(d, 230 * dt * (d > 150 ? 2 : 1)); a.x += dx / d * v; a.y += dy / d * v; if (Math.abs(dx) > 3) a.face = Math.sign(dx); }
    }
    // La Communicante ralentit en continu tout ce qui l'approche.
    if (a.type === 'chicoree') query(a.x, a.y, 190, e => { if (!e.dead && Math.hypot(e.x - a.x, e.y - a.y) < 190) e.slow = Math.max(e.slow, e.d.boss ? 0.2 : 0.45); });
    // La Planificatrice : trois programmes en orbite autour de Jean-Luc.
    if (a.type === 'guettee') {
      a.orb = (a.orb || 0) + dt * 3.2; a.tick = (a.tick || 0) - dt;
      if (a.tick <= 0) {
        a.tick = 0.25;
        for (let i = 0; i < 3; i++) {
          const ox = P.x + Math.cos(a.orb + i * TAU / 3) * 85, oy = P.y + Math.sin(a.orb + i * TAU / 3) * 85;
          query(ox, oy, 30, e => { if (!e.dead && Math.hypot(e.x - ox, e.y - oy) < 24 + e.d.r * 0.5) hurt(e, 7 * pw, (e.x - P.x) * 0.6, (e.y - P.y) * 0.6); });
        }
      }
    }
    if (a.cd > 0) continue;
    if (a.type === 'carotte') {
      a.cd = 1.6;
      const off = Math.random() * TAU;
      for (let i = 0; i < 8; i++) { const ang = off + i * TAU / 8; G.shots.push({ k: 'carotte', ally: true, x: a.x, y: a.y - 6, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380, rot: ang, life: 0.75, dmg: 11 * pw, pierce: 1, hit: new Set() }); }
    } else if (a.type === 'hassane') {
      const tgt = nearBoss(700) || nearest(a.x, a.y, 650);
      a.cd = 0.9;
      if (tgt) {
        const ang = Math.atan2(tgt.y - a.y, tgt.x - a.x);
        G.shots.push({ k: 'thread', txt: pick(['THREAD', '2/47', '3/47', 'RT', '#DIRECT']), ally: true, x: a.x, y: a.y - 8, vx: Math.cos(ang) * 600, vy: Math.sin(ang) * 600, life: 1.4, dmg: 9 * pw, pierce: 6, hit: new Set() });
        a.face = Math.sign(tgt.x - a.x) || a.face;
      }
    } else if (a.type === 'coquerelle') {
      a.cd = 2.5;
      const gain = Math.min(4, G.S.maxHp - P.hp);
      if (gain > 0) { P.hp += gain; addText(P.x, P.y - 60, '+' + Math.round(gain) + ' PV', '#7dff8a', 0.8, 8); }
      query(a.x, a.y, 110, e => { if (!e.dead && Math.hypot(e.x - a.x, e.y - a.y) < 110 + e.d.r * 0.5) hurt(e, 14 * pw, 0, 0); });
      G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 110, t: 0.3, T: 0.3, c: '125,255,138' });
    } else if (a.type === 'bompart') {
      const tgt = nearBoss(520) || nearest(a.x, a.y, 480);
      a.cd = 0.45;
      if (tgt) {
        const ang = Math.atan2(tgt.y - a.y, tgt.x - a.x);
        G.shots.push({ k: 'verbe', ally: true, x: a.x, y: a.y - 8, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, life: 1, dmg: 10 * pw, pierce: 2, hit: new Set() });
        a.face = Math.sign(tgt.x - a.x) || a.face;
      }
    } else if (a.type === 'panache') {
      a.cd = 1.4;
      query(a.x, a.y, 140, e => { if (e.dead) return; const dx = e.x - a.x, dy = e.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 140 + e.d.r * 0.5) hurt(e, 24 * pw, dx / d * 420, dy / d * 420); });
      G.fx.push({ k: 'ring', x: a.x, y: a.y, r: 140, t: 0.3, T: 0.3, c: '255,79,163' });
    } else if (a.type === 'boyart') {
      const tgt = nearest(a.x, a.y, 380);
      a.cd = 1.1;
      if (tgt) { const dx = tgt.x - a.x, dy = tgt.y - a.y, d = Math.hypot(dx, dy) || 1; a.vx = dx / d * 520; a.vy = dy / d * 520; a.dash = Math.min(0.55, d / 520 + 0.15); a.hit.clear(); a.face = Math.sign(dx) || a.face; }
    }
  }
  const before = G.allies.length;
  G.allies = G.allies.filter(a => a.t > 0);
  if (G.allies.length < before) addText(P.x, P.y - 52, 'MERCI LES CAMARADES !', '#22e3ff', 1.2, 8);
}

// ───────── Armes ─────────
const WEAP = {
  verbe(L, S) {
    if (G.wt.verbe > 0) return;
    const tgt = nearest(P.x, P.y, 640) || nearBoss(820);
    if (!tgt) { G.wt.verbe = 0.1; return; }
    G.wt.verbe = (0.62 - 0.05 * (L - 1)) * S.cdMul;
    const n = [1, 2, 2, 3, 4, 5][L - 1], boss = nearBoss(820);
    const nb = boss ? Math.ceil(n / 2) : 0, aim = e => Math.atan2(e.y - P.y, e.x - P.x);
    for (let i = 0; i < n; i++) {
      const grp = i < nb, k = grp ? i : i - nb, m = grp ? nb : n - nb;
      const a = aim(grp ? boss : tgt) + (k - (m - 1) / 2) * 0.14;
      G.shots.push({ k: 'verbe', x: P.x, y: P.y - 8, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, life: 1.1, dmg: 10 + 2.5 * (L - 1), pierce: L >= 6 ? 3 : L >= 3 ? 2 : 1, hit: new Set() });
    }
    sfx('shoot');
  },
  holo(L, S, dt) {
    const n = [2, 3, 3, 4, 5, 6][L - 1], R = 72 + 5 * L, spin = 2.4 + (L >= 3 ? 0.8 : 0) + 0.15 * L, dmg = 7 + 2.5 * L;
    G.holoA += spin * dt; G.holoPos = [];
    for (let i = 0; i < n; i++) {
      const a = G.holoA + i / n * TAU, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
      G.holoPos.push([x, y]);
      query(x, y, 20, e => {
        if (e.dead || e.hcd > 0 || Math.hypot(e.x - x, e.y - y) > 18 + e.d.r) return;
        e.hcd = 0.35;
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
        hurt(e, dmg, dx / d * 320, dy / d * 320);
      });
    }
  },
  aura(L) {
    const R = 62 + 14 * L, slow = 0.35 + 0.04 * (L - 1), tick = G.wt.aura <= 0;
    G.auraR = R;
    if (tick) G.wt.aura = 0.4;
    query(P.x, P.y, R, e => {
      if (e.dead || Math.hypot(e.x - P.x, e.y - P.y) > R + e.d.r * 0.5) return;
      e.slow = Math.max(e.slow, slow);
      if (tick) hurt(e, 4 + 2.2 * L, 0, 0, true);
    });
  },
  tract(L, S) {
    if (G.wt.tract > 0) return;
    G.wt.tract = (2.3 - 0.15 * L) * S.cdMul;
    const tgt = nearBoss(650) || nearest(P.x, P.y, 400), n = [1, 1, 2, 2, 3, 4][L - 1];
    const base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : rnd(0, TAU);
    for (let i = 0; i < n; i++) {
      const a = base + i / n * TAU;
      G.shots.push({ k: 'tract', x: P.x, y: P.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, dist: 0, range: 220 + 15 * L, back: false, life: 4, dmg: 14 + 4 * L, pierce: 999, hit: new Set(), rot: 0 });
    }
  },
  pluie(L, S) {
    if (G.wt.pluie > 0) return;
    G.wt.pluie = (2.6 - 0.17 * L) * S.cdMul;
    const n = [2, 3, 3, 4, 5, 6][L - 1], R = 42 + 4 * L + (L >= 3 ? 8 : 0);
    const hw = VW / ZOOM / 2, hh = VH / ZOOM / 2;
    const vis = G.enemies.filter(e => !e.dead && Math.abs(e.x - P.x) < hw && Math.abs(e.y - P.y) < hh);
    const boss = nearBoss(Math.max(hw, hh));
    for (let i = 0; i < n; i++) {
      const e = i === 0 && boss ? boss : vis.length ? pick(vis) : null;
      G.zones.push({ x: e ? e.x : P.x + rnd(-220, 220), y: e ? e.y : P.y + rnd(-220, 220), r: R, t: 0.4, dmg: 24 + 7 * L });
    }
  },
  fureur(L, S) {
    if (G.wt.fureur > 0) return;
    G.wt.fureur = (1.45 - 0.09 * L) * S.cdMul;
    const W = 150 + 14 * L, H = 64, dmg = 18 + 7 * L;
    for (const f of (L >= 2 ? [P.face, -P.face] : [P.face])) {
      G.fx.push({ k: 'wave', f, w: W, h: H, t: 0.22, T: 0.22 });
      query(P.x + f * W / 2, P.y, W / 2 + 10, e => {
        if (e.dead) return;
        const rx = (e.x - P.x) * f;
        if (rx > -10 && rx < W + e.d.r && Math.abs(e.y - P.y) < H / 2 + e.d.r) hurt(e, dmg, f * 420, 0);
      });
    }
    sfx('shoot');
  },
};

// ───────── Mise à jour ─────────
const keys = {};
const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

function step(dt) {
  const S = G.S, t = (G.time += dt);
  G.score += TIME_PTS * dt;
  const M = MODES[G.mode];

  // Boss
  if (G.bosses) {
    // Boss légers au Meeting, costauds en Campagne (de plus en plus au fil des 3 min).
    while (G.bi < G.bosses.length && t >= G.bosses[G.bi][0]) {
      const k = G.bosses[G.bi][1];
      const b = spawnBoss(k, G.mode === 'eclair' ? 0.55 : k === 'arno' ? CAMP_ARNO : k === 'magnat' ? CAMP_MAGNAT : CAMP_BOSS + t / 300); G.bi++;
      if (b && G.bi === G.bosses.length && !M.timeWin) b.final = true; // le dernier boss du plan décide de la victoire
    }
    // Campagne : 2 min pour abattre le boss final, sinon il a gagné (évite les parties sans fin).
    if (!M.timeWin && M.dur && t >= M.dur + 120 && !G.winAt && !G.over) { G.lostTo = G.enemies.find(e => e.final && !e.dead); if (G.lostTo) endGame(false); }
    if (M.timeWin && t >= M.dur && !G.winAt) { G.winAt = t + 1.2; banner('MEETING REUSSI !', 'LA SALLE EST CONQUISE'); }
  } else if (t >= (G.bi + 1) * 90) {
    const cyc = ['glucks', 'bardelune', 'lezard', 'zemoir', 'retaillo', 'lapeine', 'magnat', 'arno'];
    spawnBoss(cyc[G.bi % cyc.length], 1 + Math.floor(G.bi / cyc.length) * 0.8 + G.bi * 0.08); G.bi++;
  }
  // Essaims
  // En Mandat infini, la difficulté s'emballe après 5 minutes.
  const hard = G.mode === 'campagne';
  const hpMul = (1 + t / 170) * (hard ? 1 + t / 900 : 1) + (M.dur ? 0 : Math.pow(Math.max(0, t - 300) / 200, 2));
  G.spawnAcc += dt * Math.min(Math.max(t < 3 ? 0 : 2.2, 0.7 + t / 22), hard ? 18 : M.dur ? 15 : 18) * (hard ? CAMP_SPAWN : G.mode === 'eclair' ? 0.8 : 1);
  const cap = M.dur ? 380 : Math.min(620, 380 + Math.max(0, t - 300) / 2);
  while (G.spawnAcc >= 1) { G.spawnAcc--; if (G.enemies.length < cap) spawnMob(t, hpMul); }
  if (!G.opened && t >= 0.6) { G.opened = 1; for (let i = 0; i < 14; i++) { const [x, y] = edgePos(); makeEnemy('troll', x, y, hpMul); } }
  if (t >= G.nextWave) { G.nextWave += 35; ring('troll', 18 + Math.floor(t / 35) * 3, hpMul); }

  // Joueur
  let mx = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.q || keys.a ? 1 : 0);
  let my = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.z || keys.w ? 1 : 0);
  if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
  else if (joy.active) { mx = joy.dx / 55; my = joy.dy / 55; }
  P.x += mx * S.speed * dt; P.y += my * S.speed * dt;
  if (Math.abs(mx) > 0.15) P.face = Math.sign(mx);
  if ((mx || my) && (P.trail -= dt) <= 0) {
    P.trail = 0.05;
    G.parts.push({ x: P.x + rnd(-8, 8), y: P.y + 22, vx: 0, vy: -10, t: 0.4, c: pick(['#ff2d3b', '#ffc93c']), s: 3 });
  }
  P.hp = Math.min(S.maxHp, P.hp + S.regen * dt);
  P.inv -= dt; G.shake -= dt;

  // Ennemis
  buildGrid();
  const far = Math.hypot(VW, VH) / ZOOM * 0.9, dec = Math.exp(-8 * dt);
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy) || 1;
    let sp = e.d.speed * e.sm * (1 - e.slow); e.slow = 0;
    // Un boss semé hors écran revient vite : on ne peut pas le laisser derrière soi.
    if (e.d.boss && dist > far * 0.55) sp *= 2.6;
    if (e.dash > 0) { e.dash -= dt; sp *= 2.3; }
    if (e.rest > 0) { e.rest -= dt; sp = 0; }
    if (e.d.nul && dist < 260) sp *= -0.8; // Glucksmou garde ses distances.
    e.x += dx / dist * sp * dt + e.kx * dt; e.y += dy / dist * sp * dt + e.ky * dt;
    e.kx *= dec; e.ky *= dec; e.flash -= dt; e.hcd -= dt;
    if (e.d.boss) bossAI(e, dt, dx / dist, dy / dist);
    else if (e.type === 'chroniqueur' && !M.dur && t >= 120 && dist < 480 && (e.ai -= dt) <= 0) {
      // Polémique à tête chercheuse : passe par-dessus le recul et l'Aura.
      e.ai = rnd(4, 6) / (1 + t / 600);
      if (G.eshots.length < 70) G.eshots.push({ x: e.x, y: e.y, vx: dx / dist * 120, vy: dy / dist * 120, life: 5, home: 1, txt: pick(['POLEMIQUE', 'CLASH', 'BUZZ', 'FAKE']), dmg: Math.round(6 * e.dm) });
    }
    else if (dist > far) { const [x, y] = edgePos(); e.x = x; e.y = y; }
    if (dist < e.d.r + P.r && P.inv <= 0 && !G.over) { hurtPlayer(Math.round(e.d.dmg * e.dm)); if (e.d.boss) { e.kx -= dx / dist * 260; e.ky -= dy / dist * 260; e.dash = 0; } }
  }
  for (const e of G.enemies) {
    if (e.dead || e.d.boss) continue;
    query(e.x, e.y, 30, o => {
      if (o === e || o.dead) return;
      const dx = e.x - o.x, dy = e.y - o.y, d2 = dx * dx + dy * dy, min = (e.d.r + o.d.r) * 0.8;
      if (d2 > 0.01 && d2 < min * min) { const d = Math.sqrt(d2), push = (min - d) * 0.5; e.x += dx / d * push; e.y += dy / d * push; }
    });
  }

  // Estrade
  const st = stageAt(P.x, P.y);
  G.lift += ((st ? STAGE_LIFT : 0) - G.lift) * Math.min(1, dt * 14);
  if (st && stageReady(st)) { G.charge += dt; if (G.charge >= STAGE_CHARGE) discours(st); }
  else G.charge = Math.max(0, G.charge - dt * 2);

  // Renforts
  if (t >= G.nextCard && !G.pickups.some(p => p.k === 'carte')) {
    G.nextCard = t + CARD_EVERY;
    const a = rnd(0, TAU), d = rnd(220, 320);
    G.pickups.push({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, k: 'carte', v: 0, mag: false, sp: 0, life: CARD_LIFE });
  }
  if (G.allyAt && t >= G.allyAt) { G.allyAt = 0; summonAlly(); }
  updateAllies(dt);

  // Armes
  for (const id in G.wt) G.wt[id] -= dt;
  for (const [id, L] of Object.entries(P.weapons)) WEAP[id](L, S, dt);

  // Projectiles
  for (const s of G.shots) {
    s.life -= dt;
    if (s.k === 'tract') {
      s.rot += dt * 14;
      if (!s.back) { s.dist += Math.hypot(s.vx, s.vy) * dt; if (s.dist >= s.range) { s.back = true; s.hit.clear(); } }
      else {
        const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx = dx / d * 440; s.vy = dy / d * 440;
        if (d < 20) s.life = 0;
      }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    query(s.x, s.y, 16, e => {
      if (s.pierce <= 0 || e.dead || s.hit.has(e) || Math.hypot(e.x - s.x, e.y - s.y) > e.d.r + 8) return;
      s.hit.add(e);
      hurt(e, s.dmg, s.vx * 0.3, s.vy * 0.3);
      if (s.k === 'verbe') s.pierce--;
    });
  }
  G.shots = G.shots.filter(s => s.life > 0 && s.pierce > 0);

  for (const s of G.eshots) {
    s.life -= dt;
    if (s.home) { const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy) || 1, sp = 120 + G.time / 10; s.vx += (dx / d * sp - s.vx) * dt * 0.9; s.vy += (dy / d * sp - s.vy) * dt * 0.9; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.hypot(P.x - s.x, P.y - s.y) < P.r + 10 && P.inv <= 0 && !G.over) { hurtPlayer(s.dmg); s.life = 0; }
  }
  G.eshots = G.eshots.filter(s => s.life > 0);
  for (const h of G.hazards) {
    h.t -= dt;
    if (h.t <= 0 && !h.done) {
      h.done = 1; G.fx.push({ k: 'ring', x: h.x, y: h.y, r: h.r, t: 0.25, T: 0.25, c: '224,184,96' });
      if (Math.hypot(P.x - h.x, P.y - h.y) < h.r + P.r * 0.5 && P.inv <= 0 && !G.over) hurtPlayer(h.dmg);
    }
  }
  G.hazards = G.hazards.filter(h => h.t > -0.3);

  for (const z of G.zones) {
    z.t -= dt;
    if (z.t <= 0) {
      query(z.x, z.y, z.r, e => {
        if (e.dead) return;
        const dx = e.x - z.x, dy = e.y - z.y, d = Math.hypot(dx, dy) || 1;
        if (d < z.r + e.d.r * 0.5) hurt(e, z.dmg, dx / d * 150, dy / d * 150);
      });
      G.fx.push({ k: 'ring', x: z.x, y: z.y, r: z.r, t: 0.3, T: 0.3 });
    }
  }
  G.zones = G.zones.filter(z => z.t > 0);
  G.enemies = G.enemies.filter(e => !e.dead);

  // Voix
  for (const p of G.pickups) {
    const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (p.k === 'carte') { p.life -= dt; if (p.life <= 0) p.got = true; }
    else if (!p.mag && d < S.magnet) p.mag = true;
    if (p.mag) { p.sp += dt * 700; const v = Math.min(d, (360 + p.sp) * dt); p.x += dx / d * v; p.y += dy / d * v; }
    if (d < P.r + 10) {
      p.got = true;
      if (p.k === 'carte') summonAlly();
      else if (p.k === 'soin') { P.hp = Math.min(S.maxHp, P.hp + 30); addText(P.x, P.y - 40, '+30 PV', '#7dff8a', 0.9, 9); sfx('buy'); }
      else gainXP(p.v);
    }
  }
  G.pickups = G.pickups.filter(p => !p.got);

  // Effets
  for (const f of G.fly) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; f.rot += f.vr * dt; }
  G.fly = G.fly.filter(f => f.t > 0);
  for (const p of G.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; }
  G.parts = G.parts.filter(p => p.t > 0);
  for (const x of G.texts) { x.t -= dt; x.y -= 32 * dt; }
  for (const b of G.bubbles) b.t -= dt;
  G.bubbles = G.bubbles.filter(b => b.t > 0 && !b.ent.dead && (!b.ent.slot && b.ent.slot !== 0 || G.allies.includes(b.ent)));
  for (const e of G.enemies) if (e.d.boss && !e.dead && (e.quip -= dt) <= 0) { e.quip = rnd(6, 10); say(e, pick(QUIPS[e.type].say), 2.4); }
  if ((G.nextQuip -= dt) <= 0) {
    G.nextQuip = rnd(3, 6);
    const hw = VW / ZOOM / 2 - 40, hh = VH / ZOOM / 2 - 60;
    const vis = G.enemies.filter(e => !e.d.boss && !e.dead && Math.abs(e.x - P.x) < hw && Math.abs(e.y - P.y) < hh && Math.hypot(e.x - P.x, e.y - P.y) > 90);
    if (vis.length) { const e = pick(vis); say(e, pick(QUIPS[e.type]), 1.8); }
  }
  G.texts = G.texts.filter(x => x.t > 0);
  for (const f of G.fx) f.t -= dt;
  G.fx = G.fx.filter(f => f.t > 0);

  if (G.winAt && t >= G.winAt) endGame(true);
}

function gainXP(v) {
  G.voix += v; P.xp += v; sfx('pick');
  while (P.xp >= P.next) { P.xp -= P.next; P.lvl++; P.next = xpNext(P.lvl); G.pending++; }
  if (G.pending && !G.modal && !G.over) processLevels();
}

// Le jeu ne s'arrête que pour choisir une nouveauté (arme ou passif), à des paliers espacés.
// Les autres niveaux améliorent automatiquement ce qu'on possède déjà, sans pause.
const PICK_LEVELS = [2, 4, 7, 10, 14, 18, 23, 29, 36];
function novelties() {
  const wk = Object.keys(P.weapons), pk = Object.keys(P.passives);
  const w = wk.length < 4 ? Object.keys(WEAPONS).filter(id => !P.weapons[id]).map(id => ({ t: 'w', id, L: 1 })) : [];
  const p = pk.length < 4 ? Object.keys(PASSIVES).filter(id => !P.passives[id]).map(id => ({ t: 'p', id, L: 1 })) : [];
  // Au premier choix, deux armes au moins : le Verbe seul ne suffit pas.
  const sh = a => a.sort(() => Math.random() - 0.5);
  if (wk.length === 1) return [...sh(w).slice(0, 2), ...sh([...w.slice(2), ...p]).slice(0, 1)];
  return sh([...w, ...p]);
}
function processLevels() {
  while (G.pending > 0) {
    const lvl = P.lvl - G.pending + 1;
    const due = PICK_LEVELS.includes(lvl) || (lvl > 36 && lvl % 8 === 0);
    if (due && novelties().length) { openLevelUp(true); return; }
    G.pending--;
    autoUpgrade();
  }
}
function autoUpgrade() {
  const pool = [];
  for (const [id, L] of Object.entries(P.weapons)) if (L < 6) pool.push({ t: 'w', id, L: L + 1, w: 3 });
  for (const [id, L] of Object.entries(P.passives)) if (L < 5) pool.push({ t: 'p', id, L: L + 1, w: 2 });
  let txt;
  if (pool.length) {
    let r = Math.random() * pool.reduce((s, o) => s + o.w, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    const o = pool[i];
    if (o.t === 'w') P.weapons[o.id] = o.L; else { P.passives[o.id] = o.L; if (o.id === 'colmao') P.hp += 25; }
    txt = `${noAcc((o.t === 'w' ? WEAPONS : PASSIVES)[o.id].name).toUpperCase()} N.${o.L}`;
  } else { P.hp += 30; txt = '+30 PV'; }
  G.S = stats(); P.hp = Math.min(P.hp, G.S.maxHp);
  addText(P.x, P.y - 52, txt, '#ffc93c', 1.4, 9);
  renderSlots(); sfx('level');
}

// ───────── Montée de niveau ─────────
function choices() {
  const pool = [], wk = Object.keys(P.weapons), pk = Object.keys(P.passives);
  for (const id in WEAPONS) { const L = P.weapons[id]; if (L) { if (L < 6) pool.push({ t: 'w', id, L: L + 1, w: 3 }); } else if (wk.length < 4) pool.push({ t: 'w', id, L: 1, w: 2 }); }
  for (const id in PASSIVES) { const L = P.passives[id]; if (L) { if (L < 5) pool.push({ t: 'p', id, L: L + 1, w: 2 }); } else if (pk.length < 4) pool.push({ t: 'p', id, L: 1, w: 1.5 }); }
  const out = [];
  // Premier niveau : deux nouvelles armes garanties, pour éviter les départs sans issue.
  if (P.lvl <= 2 && wk.length === 1) for (let k = 0; k < 2; k++) { const nw = pool.filter(o => o.t === 'w' && o.L === 1); if (nw.length) { const o = pick(nw); out.push(o); pool.splice(pool.indexOf(o), 1); } }
  while (out.length < 3 && pool.length) {
    let r = Math.random() * pool.reduce((s, o) => s + o.w, 0), i = 0;
    for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; }
    out.push(pool.splice(i, 1)[0]);
  }
  if (!out.length) out.push({ t: 'heal' }, { t: 'voix' });
  return out;
}
function openLevelUp(onlyNew = false) {
  G.modal = 'level'; sfx('level'); vibrate([20, 30, 20]);
  G.opts = onlyNew ? novelties().slice(0, 3) : choices();
  const box = $('#cards'); box.innerHTML = '';
  G.opts.forEach((o, i) => {
    let ico, name, tag, desc;
    if (o.t === 'w') { const w = WEAPONS[o.id]; ico = w.ico; name = w.name; tag = o.L === 1 ? 'NOUVELLE ARME' : `NIV. ${o.L}`; desc = o.L === 1 ? w.base : w.up[o.L - 1]; }
    else if (o.t === 'p') { const p = PASSIVES[o.id]; ico = p.ico; name = p.name; tag = o.L === 1 ? 'NOUVEAU PASSIF' : `NIV. ${o.L}`; desc = p.desc; }
    else if (o.t === 'heal') { ico = '♥'; name = 'Pause sandwich'; tag = 'SOIN'; desc = 'Récupère 30 PV.'; }
    else { ico = '$'; name = 'Dons militants'; tag = 'BONUS'; desc = 'Des dons militants : +100 voix.'; }
    const b = document.createElement('button');
    b.className = 'opt' + (o.t === 'p' ? ' passive' : '');
    b.innerHTML = `<span class="ico">${ico}</span><span class="txt"><em>${tag}</em><b>${noAcc(name).toUpperCase()}</b><span>${desc}</span></span><kbd>${i + 1}</kbd>`;
    b.onclick = () => applyChoice(o);
    box.appendChild(b);
  });
  $('#levelup').hidden = false;
}
function applyChoice(o) {
  if (!o || G.modal !== 'level') return;
  if (o.t === 'w') P.weapons[o.id] = o.L;
  else if (o.t === 'p') { P.passives[o.id] = o.L; if (o.id === 'colmao') P.hp += 25; }
  else if (o.t === 'heal') P.hp += 30;
  else G.voix += 100;
  G.S = stats(); P.hp = Math.min(P.hp, G.S.maxHp);
  G.pending--; G.modal = null; $('#levelup').hidden = true;
  renderSlots(); sfx('buy');
  if (G.pending > 0) processLevels();
}

// ───────── Fin de partie ─────────
function grade(win, t) {
  if (win) return G.mode === 'eclair' ? 'STAR DU MEETING' : 'PRESIDENT DE LA 6E REPUBLIQUE';
  if (t >= 300) return 'INSOUMIS D\'HONNEUR';
  if (t >= 150) return 'TRIBUN DE MEETING';
  if (t >= 60) return 'ORATEUR DE PREAU';
  return 'MILITANT DE BASE';
}
function endGame(win) {
  if (G.over) return;
  G.over = true; G.modal = 'end';
  const gain = Math.floor(G.voix / 5);
  save.voix += gain;
  if (win) G.score += WIN_PTS + Math.round(P.hp) * 20;
  const score = Math.floor(G.score);
  if (G.time > (save.best[G.mode] || 0)) save.best[G.mode] = Math.floor(G.time);
  save.top = save.top || {};
  const top = save.top[G.mode] = save.top[G.mode] || [];
  const entry = { s: score, t: Math.floor(G.time), k: G.kills, d: new Date().toISOString().slice(0, 10), n: save.pseudo || '' };
  top.push(entry); top.sort((a, b) => b.s - a.s); top.length = Math.min(top.length, 5);
  const rank = top.indexOf(entry);
  lastRun = { mode: G.mode, score, t: Math.floor(G.time), k: G.kills, sent: false, entry };
  if (win) save.wins++;
  persist();
  sfx(win ? 'win' : 'lose'); vibrate(win ? [60, 40, 60, 40, 120] : 200);
  $('#endTitle').textContent = win ? 'VICTOIRE !' : G.lostTo ? 'IL A TOUT RACHETE' : G.mode === 'infini' ? 'ELIMINE AU 1ER TOUR' : G.mode === 'eclair' ? 'MEETING ECOURTE' : 'FIN DE CAMPAGNE';
  $('#endSub').textContent = win ? (G.mode === 'eclair' ? 'La salle est conquise. Prochaine étape : la Campagne.' : 'Bernard Arnô est délocalisé. La 6e République est proclamée.')
    : G.lostTo ? `${G.lostTo.d.name} a racheté le meeting, la salle et les militants. Il fallait l’abattre avant 5:00.`
    : G.mode === 'infini' ? 'La Présidentielle ne se gagne pas encore… mais combien de temps tiendras-tu ?' : 'Jean-Luc est à court d’arguments… pour cette fois.';
  $('#endGrade').textContent = grade(win, G.time);
  $('#endScore').innerHTML = `<b>${fmtPts(score)}</b> PTS${rank === 0 && top.length > 1 ? '<em>NOUVEAU RECORD !</em>' : ''}`;
  $('#endTop').innerHTML = top.map((r, i) => `<li class="${r === entry ? 'me' : ''}"><span>${i + 1}.</span><b>${fmtPts(r.s)}</b><span>${esc((r.n || '—').toUpperCase().slice(0, 9))}</span><span>${fmt(r.t)}</span></li>`).join('');
  prepareSend();
  $('#endStats').innerHTML = `<li><b>${fmt(G.time)}</b>tenu</li><li><b>${G.kills}</b>dégagés</li><li><b>${P.lvl}</b>niveau</li><li><b>+${gain}</b>voix au QG</li>`;
  $('#levelup').hidden = true; $('#pause').hidden = true;
  $('#end').hidden = false;
}

// ───────── Rendu ─────────
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#0b0620'; ctx.fillRect(0, 0, VW, VH);
  if (!G) return;
  const sh = G.shake > 0 && !G.modal ? 5 : 0, sx = rnd(-sh, sh), sy = rnd(-sh, sh);
  ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, DPR * (VW / 2 + sx - P.x * ZOOM), DPR * (VH / 2 + sy - P.y * ZOOM));
  ctx.imageSmoothingEnabled = false;
  const hw = VW / ZOOM / 2 + 80, hh = VH / ZOOM / 2 + 100;
  const vis = (x, y) => Math.abs(x - P.x) < hw && Math.abs(y - P.y) < hh;

  // Sol : pavés parisiens en éventail (motif précalculé, répété)
  ctx.fillStyle = pavePattern || (pavePattern = ctx.createPattern(makePaves(), 'repeat'));
  ctx.fillRect(P.x - hw, P.y - hh, hw * 2, hh * 2);
  if (vis(0, 0) || Math.hypot(P.x, P.y) < hw + 160) {
    ctx.strokeStyle = '#ff4fa3'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 130, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#7d3cff'; ctx.beginPath(); ctx.arc(0, 0, 96, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#3a1b6b'; ctx.fillRect(-14, -40, 28, 64); ctx.fillStyle = '#7d3cff'; ctx.fillRect(-6, -70, 12, 32);
    ctx.font = '10px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff4fa3';
    ctx.fillText('PLACE DE LA REPUBLIQUE', 0, 160);
  }

  // Estrades
  for (const st of stagesAround(P.x, P.y, Math.max(hw, hh) + STAGE_W)) if (vis(st.x, st.y)) drawStage(st);

  // Aura
  if (G.auraR) {
    const pulse = 1 + Math.sin(G.time * 6) * 0.03;
    ctx.fillStyle = 'rgba(125,60,255,0.13)'; ctx.strokeStyle = 'rgba(125,60,255,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(P.x, P.y, G.auraR * pulse, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // Zones d'alerte
  for (const z of G.zones) {
    ctx.strokeStyle = '#ff2d3b'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,45,59,0.15)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (1 - z.t / 0.4), 0, TAU); ctx.fill();
    const b = spr('bulletin', 3); ctx.drawImage(b, z.x - b.width / 2, z.y - b.height / 2 - 220 * (z.t / 0.4));
  }
  // Voix au sol
  for (const p of G.pickups) {
    if (!vis(p.x, p.y)) continue;
    if (p.k === 'soin') { drawSandwich(p.x, p.y + Math.sin(G.time * 5) * 2); continue; }
    if (p.k === 'carte') { if (p.life > 4 || Math.floor(G.time * 8) % 2) drawCard(p.x, p.y + Math.sin(G.time * 4) * 4); continue; }
    const img = p.k === 'urne' ? spr('urne', 3) : spr('bulletin', p.k === 'b5' ? 3 : 2);
    ctx.drawImage(img, p.x - img.width / 2, p.y - img.height / 2 + Math.sin(G.time * 5 + p.x) * 2);
  }
  // Ennemis (essaims puis boss)
  for (const pass of [false, true]) for (const e of G.enemies) {
    if (!!e.d.boss !== pass || !vis(e.x, e.y)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(e.x - e.w * 0.3, e.y + e.h / 2 - 4, e.w * 0.6, 5);
    const img = e.flash > 0 ? spr(e.type, e.d.scale, 'white') : e.img;
    if (e.hide > 0) ctx.globalAlpha = 0.18;
    const bob = (Math.sin(G.time * 10 + e.x * 0.1) > 0 ? 0 : 2) + (stageAt(e.x, e.y) ? STAGE_LIFT : 0);
    if (e.x > P.x) { ctx.save(); ctx.translate(e.x, 0); ctx.scale(-1, 1); ctx.drawImage(img, -e.w / 2, e.y - e.h / 2 - bob); ctx.restore(); }
    else ctx.drawImage(img, e.x - e.w / 2, e.y - e.h / 2 - bob);
    ctx.globalAlpha = 1;
  }
  // Joueur
  const blink = P.inv > 0 && Math.floor(G.time * 20) % 2;
  const pimg = blink ? spr('jlm', 2, 'white') : spr('jlm', 2), ph = pimg.height, py = P.y - G.lift;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(P.x - 18, P.y + ph / 2 - 8, 36, 6);
  if (G.charge > 0) {
    ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(P.x, py, 46, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(G.charge / STAGE_CHARGE, 0, 1)); ctx.stroke();
  }
  if (P.face < 0) { ctx.save(); ctx.translate(P.x, 0); ctx.scale(-1, 1); ctx.drawImage(pimg, -pimg.width / 2, py - ph / 2 - 6); ctx.restore(); }
  else ctx.drawImage(pimg, P.x - pimg.width / 2, py - ph / 2 - 6);
  ctx.fillStyle = '#000'; ctx.fillRect(P.x - 24, py + ph / 2 - 2, 48, 6);
  ctx.fillStyle = P.hp / G.S.maxHp > 0.3 ? '#ff2d3b' : '#ffc93c'; ctx.fillRect(P.x - 23, py + ph / 2 - 1, 46 * clamp(P.hp / G.S.maxHp, 0, 1), 4);
  // Alliés
  ctx.textAlign = 'center';
  for (const a of G.allies) {
    const ay = a.y - (stageAt(a.x, a.y) ? STAGE_LIFT : 0), blinkA = a.t < 3 && Math.floor(G.time * 8) % 2;
    if (blinkA) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(a.x - 12, a.y + a.img.height / 2 - 4, 24, 5);
    if (a.face < 0) { ctx.save(); ctx.translate(a.x, 0); ctx.scale(-1, 1); ctx.drawImage(a.img, -a.img.width / 2, ay - a.img.height / 2); ctx.restore(); }
    else ctx.drawImage(a.img, a.x - a.img.width / 2, ay - a.img.height / 2);
    ctx.font = '7px "Press Start 2P"'; ctx.fillStyle = '#140c1c'; ctx.fillText(noAcc(a.d.name).toUpperCase(), a.x + 1, ay - a.img.height / 2 - 5);
    ctx.fillStyle = '#ff4fa3'; ctx.fillText(noAcc(a.d.name).toUpperCase(), a.x, ay - a.img.height / 2 - 6);
    ctx.fillStyle = '#000'; ctx.fillRect(a.x - 16, a.y + a.img.height / 2 + 2, 32, 4);
    ctx.fillStyle = '#22e3ff'; ctx.fillRect(a.x - 15, a.y + a.img.height / 2 + 3, 30 * a.t / ALLY_DUR, 2);
  }
  // Programmes en orbite de la Planificatrice
  for (const a of G.allies) if (a.type === 'guettee' && a.orb != null) for (let i = 0; i < 3; i++) {
    const ox = P.x + Math.cos(a.orb + i * TAU / 3) * 85, oy = P.y + Math.sin(a.orb + i * TAU / 3) * 85;
    ctx.fillStyle = '#140c1c'; ctx.fillRect(ox - 10, oy - 13, 20, 26);
    ctx.fillStyle = '#2f7a4a'; ctx.fillRect(ox - 8, oy - 11, 16, 22);
    ctx.fillStyle = '#f4f4fa'; ctx.fillRect(ox - 5, oy - 7, 10, 2); ctx.fillRect(ox - 5, oy - 3, 10, 2); ctx.fillRect(ox - 5, oy + 1, 7, 2);
    ctx.fillStyle = '#ff2d3b'; ctx.fillRect(ox - 5, oy + 6, 4, 3);
  }
  // Hologrammes
  const hol = spr('jlm', 1, 'holo');
  for (const [x, y] of G.holoPos) ctx.drawImage(hol, x - hol.width / 2, y - hol.height / 2);
  // Projectiles
  ctx.textAlign = 'center';
  for (const s of G.shots) {
    if (s.k === 'carotte') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.fillStyle = '#140c1c'; ctx.fillRect(-9, -4, 18, 8); ctx.fillStyle = '#ff8a1f'; ctx.fillRect(-7, -3, 14, 6); ctx.fillStyle = '#d96a10'; ctx.fillRect(-2, -3, 2, 6); ctx.fillStyle = '#3fae4a'; ctx.fillRect(-12, -4, 5, 3); ctx.fillRect(-12, 1, 5, 3); ctx.restore(); }
    else if (s.k === 'thread') { ctx.font = '9px "Press Start 2P"'; const w = s.txt.length * 9 + 6; ctx.fillStyle = '#22e3ff'; ctx.fillRect(s.x - w / 2, s.y - 9, w, 14); ctx.fillStyle = '#140c1c'; ctx.fillText(s.txt, s.x, s.y + 2); }
    else if (s.k === 'verbe') { ctx.font = '16px "Press Start 2P"'; ctx.fillStyle = s.ally ? '#7d3cff' : '#ff2d3b'; ctx.fillText('!', s.x + 2, s.y + 8); ctx.fillStyle = s.ally ? '#22e3ff' : '#ffc93c'; ctx.fillText('!', s.x, s.y + 6); }
    else { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.fillStyle = '#fff6e9'; ctx.fillRect(-9, -6, 18, 12); ctx.fillStyle = '#ff2d3b'; ctx.fillRect(-6, -3, 12, 2); ctx.fillRect(-6, 1, 8, 2); ctx.restore(); }
  }
  ctx.font = '9px "Press Start 2P"';
  for (const h of G.hazards) {
    const k = clamp(1 - h.t / h.T, 0, 1);
    if (h.t > 0) {
      ctx.fillStyle = `rgba(224,184,96,${0.12 + 0.2 * k})`; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * k, 0, TAU); ctx.stroke();
      drawBag(h.x, h.y - 260 * (1 - k), 1.4); // le sac tombe
    } else drawBag(h.x, h.y, 1.4);
  }
  for (const s of G.eshots) {
    if (s.k === 'sac') { s.rot += 0.25; drawBag(s.x, s.y, 1, Math.sin(s.rot) * 0.5); continue; }
    const w = s.txt.length * 9 + 6;
    ctx.fillStyle = s.home ? '#ff4fa3' : '#140c1c'; ctx.fillRect(s.x - w / 2, s.y - 9, w, 14);
    ctx.fillStyle = s.home ? '#140c1c' : '#ffc93c'; ctx.fillText(s.txt, s.x, s.y + 2);
  }
  // Effets
  for (const f of G.fx) {
    const k = f.t / f.T;
    if (f.k === 'wave') {
      ctx.fillStyle = `rgba(255,79,163,${0.45 * k})`;
      const x = f.f > 0 ? P.x : P.x - f.w;
      ctx.fillRect(x, P.y - f.h / 2, f.w, f.h);
      ctx.fillStyle = `rgba(255,246,233,${k})`; ctx.font = '14px "Press Start 2P"';
      ctx.fillText('!!!', P.x + f.f * f.w * (1 - k * 0.5), P.y + 6);
    } else {
      ctx.strokeStyle = `rgba(${f.c || '255,201,60'},${k})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.2 - k * 0.4), 0, TAU); ctx.stroke();
    }
  }
  for (const f of G.fly) {
    ctx.save(); ctx.globalAlpha = clamp(f.t / f.T * 1.5, 0, 1);
    ctx.translate(f.x, f.y); ctx.rotate(f.rot); const s = 0.5 + 0.5 * f.t / f.T; ctx.scale(s, s);
    ctx.drawImage(f.img, -f.img.width / 2, -f.img.height / 2); ctx.restore();
  }
  for (const p of G.parts) { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); }
  ctx.textAlign = 'center';
  for (const x of G.texts) {
    ctx.globalAlpha = clamp(x.t / x.T * 2, 0, 1);
    // Les petits chiffres de dégâts restent discrets ; les mots doivent rester lisibles sur téléphone.
    const word = !/^[-+]?\d/.test(x.s);
    ctx.font = `${word ? Math.max(x.size, 9 / ZOOM) : x.size}px "Press Start 2P"`;
    ctx.fillStyle = '#140c1c'; ctx.fillText(x.s, x.x + 1, x.y + 1);
    ctx.fillStyle = x.c; ctx.fillText(x.s, x.x, x.y);
  }
  ctx.globalAlpha = 1;

  // Joystick (écran)
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBubbles(sx, sy);
  if (!G.modal) {
    const card = G.pickups.find(p => p.k === 'carte');
    if (card) edgeArrow(card.x, card.y, '#ff4fa3', 'RENFORT');
    let best = null, bd = 1600;
    for (const st of stagesAround(P.x, P.y, 1600)) { const d = Math.hypot(st.x - P.x, st.y - P.y); if (d < bd && stageReady(st)) { bd = d; best = st; } }
    if (best) edgeArrow(best.x, best.y, '#ffc93c', 'ESTRADE');
  }
  if (joy.active && !G.modal) {
    ctx.strokeStyle = 'rgba(34,227,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 55, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(34,227,255,0.55)';
    ctx.beginPath(); ctx.arc(joy.ox + joy.dx, joy.oy + joy.dy, 22, 0, TAU); ctx.fill();
  }
}

// Bulles de dialogue : dessinées en coordonnées écran pour garder une taille lisible
// quel que soit le zoom, coupées sur plusieurs lignes et empilées sans se chevaucher.
const BUB_FONT = 10, BUB_LH = 14;
function wrapText(s, maxW) {
  const out = []; let line = '';
  for (const w of s.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function drawBubbles(sx, sy) {
  ctx.font = `${BUB_FONT}px "Press Start 2P"`; ctx.textAlign = 'center';
  const maxW = Math.min(VW * 0.62, 250), placed = [];
  const list = G.bubbles.map(b => {
    const ent = b.ent, h = ent === P ? 80 : ent.h || (ent.img && ent.img.height) || 50;
    const ax = VW / 2 + sx + (ent.x - P.x) * ZOOM, ay = VH / 2 + sy + (ent.y - h / 2 - (ent === P ? G.lift : 0) - P.y) * ZOOM - 6;
    const lines = wrapText(b.s, maxW), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 14, hh = lines.length * BUB_LH + 8;
    return { b, ent, ax, ay, lines, w, hh };
  }).sort((a, c) => (c.ent === P) - (a.ent === P) || c.ay - a.ay);
  for (const q of list) {
    let x = clamp(q.ax, q.w / 2 + 6, VW - q.w / 2 - 6), y = q.ay - 8 - q.hh; // y = haut de la bulle
    for (let k = 0; k < 6; k++) {
      const hit = placed.find(r => Math.abs(r.x - x) < (r.w + q.w) / 2 + 4 && y < r.y + r.h + 4 && y + q.hh + 4 > r.y);
      if (!hit) break;
      y = hit.y - q.hh - 4;
    }
    y = Math.max(y, 50);
    placed.push({ x, y, w: q.w, h: q.hh });
    ctx.globalAlpha = clamp(q.b.t / q.b.T * 4, 0, 1);
    const fill = q.ent === P ? '#ffc93c' : q.ent.d && q.ent.d.boss ? '#fff6e9' : '#e9dcff';
    ctx.fillStyle = '#140c1c'; ctx.fillRect(x - q.w / 2 - 2, y - 2, q.w + 4, q.hh + 4);
    ctx.fillStyle = fill; ctx.fillRect(x - q.w / 2, y, q.w, q.hh);
    const tx = clamp(q.ax, x - q.w / 2 + 8, x + q.w / 2 - 8);
    if (q.ay - (y + q.hh) < 40) { ctx.beginPath(); ctx.moveTo(tx - 5, y + q.hh); ctx.lineTo(tx + 5, y + q.hh); ctx.lineTo(tx, Math.min(q.ay, y + q.hh + 8)); ctx.fill(); }
    ctx.fillStyle = q.b.col || '#140c1c';
    q.lines.forEach((l, i) => ctx.fillText(l, x, y + 4 + BUB_FONT + i * BUB_LH));
  }
  ctx.globalAlpha = 1;
}

// Sac de luxe en pixels (toile marron, motif doré, poignée)
function drawBag(x, y, sc = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.fillStyle = '#140c1c'; ctx.fillRect(-10, -6, 20, 16); ctx.fillRect(-6, -12, 12, 3); ctx.fillRect(-7, -11, 2, 6); ctx.fillRect(5, -11, 2, 6);
  ctx.fillStyle = '#8a5a24'; ctx.fillRect(-8, -4, 16, 12);
  ctx.fillStyle = '#e0b860'; for (const [a, b] of [[-6, -2], [2, -2], [-2, 2], [-6, 5], [2, 5]]) ctx.fillRect(a, b, 3, 2);
  ctx.fillStyle = '#c99a3a'; ctx.fillRect(-6, -11, 12, 1);
  ctx.restore();
}

// Pavés en éventail (« queue de paon ») : demi-disques de 64 px empilés en quinconce,
// chaque anneau découpé en pavés aux teintes légèrement variées. Tuile 128×64 raccordable.
let pavePattern = null;
function makePaves() {
  const W = 128, H = 64, R = 64, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shades = ['#1e0f38', '#22113f', '#1b0d33', '#251443', '#200f3b'];
  g.fillStyle = '#120726'; g.fillRect(0, 0, W, H);
  for (let j = -1; j <= 4; j++) for (let i = -1; i <= 2; i++) {
    const cx = i * W + (j & 1 ? W / 2 : 0), cy = j * (H / 2);
    g.fillStyle = '#120726'; g.beginPath(); g.moveTo(cx - R, cy); g.arc(cx, cy, R, Math.PI, TAU); g.fill();
    for (let r = R - 4; r > 4; r -= 8) {
      const n = Math.max(3, Math.round(Math.PI * r / 10));
      for (let k = 0; k < n; k++) {
        const a0 = Math.PI + k * Math.PI / n + 0.04, a1 = Math.PI + (k + 1) * Math.PI / n - 0.04;
        g.strokeStyle = shades[Math.floor(rand() * shades.length)]; g.lineWidth = 6.5;
        g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
      }
    }
    g.strokeStyle = '#2b1850'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R - 0.5, Math.PI, TAU); g.stroke();
  }
  return c;
}

// Sandwich de soin (pain, jambon, salade) dessiné en pixels
function drawStage(st) {
  const ready = stageReady(st), W = STAGE_W, H = STAGE_H, x = st.x - W / 2, y = st.y - H / 2 - STAGE_LIFT, F = 26;
  // Façade (volume), plateau, marches
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x + 6, y + H + F - 4, W, 10);
  ctx.fillStyle = '#2a1150'; ctx.fillRect(x, y + H, W, F);
  ctx.fillStyle = ready ? '#ff2d3b' : '#6b2a3a'; ctx.fillRect(x + 8, y + H + 4, W - 16, F - 8);
  ctx.font = '8px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e9'; ctx.fillText('6E REPUBLIQUE', st.x, y + H + 15);
  ctx.fillStyle = ready ? '#4b2392' : '#2f1b52'; ctx.fillRect(x, y, W, H);
  ctx.fillStyle = ready ? '#5a2cab' : '#36205e'; for (let i = 1; i < 5; i++) ctx.fillRect(x, y + i * H / 5, W, 2);
  ctx.fillStyle = '#1e0d3a'; ctx.fillRect(x + W / 2 - 22, y + H + F, 44, 6); ctx.fillRect(x + W / 2 - 30, y + H + F + 6, 60, 6);
  // Pupitre
  ctx.fillStyle = '#140c1c'; ctx.fillRect(st.x - 13, y - 4, 26, 24);
  ctx.fillStyle = '#7d3cff'; ctx.fillRect(st.x - 11, y - 2, 22, 20);
  ctx.fillStyle = '#ff2d3b'; ctx.font = '12px "Press Start 2P"'; ctx.fillText('φ', st.x, y + 14);
  // Contour : prêt (pulsation) ou recharge
  if (ready) {
    ctx.strokeStyle = `rgba(255,201,60,${0.55 + 0.45 * Math.sin(G.time * 6)})`; ctx.lineWidth = 3; ctx.strokeRect(x - 2, y - 2, W + 4, H + F + 4);
    ctx.font = '8px "Press Start 2P"'; ctx.fillStyle = '#ffc93c'; ctx.fillText('MONTE !', st.x, y - 10);
  } else {
    ctx.font = '9px "Press Start 2P"'; ctx.fillStyle = '#a99bc9'; ctx.fillText(Math.ceil(G.stageCd[st.k] - G.time) + 's', st.x, y - 10);
  }
}
function drawCard(x, y) {
  ctx.fillStyle = 'rgba(255,79,163,0.25)'; ctx.beginPath(); ctx.arc(x, y, 26 + Math.sin(G.time * 6) * 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#140c1c'; ctx.fillRect(x - 15, y - 11, 30, 22);
  ctx.fillStyle = '#ff2d3b'; ctx.fillRect(x - 13, y - 9, 26, 18);
  ctx.fillStyle = '#fff6e9'; ctx.fillRect(x - 10, y + 3, 20, 2);
  ctx.font = '10px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.fillText('φ', x, y + 1);
}
// Flèche au bord de l'écran vers un point du monde hors champ.
function edgeArrow(wx, wy, col, label) {
  const sx = VW / 2 + (wx - P.x) * ZOOM, sy = VH / 2 + (wy - P.y) * ZOOM, m = 34, top = 150;
  if (sx > m && sx < VW - m && sy > top && sy < VH - m) return;
  const ang = Math.atan2(sy - VH / 2, sx - VW / 2);
  const x = clamp(sx, m, VW - m), y = clamp(sy, top, VH - m);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = '7px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.fillStyle = col;
  ctx.fillText(label, clamp(x - Math.cos(ang) * 30, 34, VW - 34), y - Math.sin(ang) * 22 + 3);
}
function drawSandwich(x, y) {
  const c = [['#140c1c', -11, -8, 22, 16], ['#e0a14a', -10, -7, 20, 5], ['#7dff8a', -10, -2, 20, 2], ['#ff8fa6', -10, 0, 20, 3], ['#e0a14a', -10, 3, 20, 4], ['#fff6e9', -6, -6, 3, 1], ['#fff6e9', 2, -6, 3, 1]];
  for (const [f, a, b, w, h] of c) { ctx.fillStyle = f; ctx.fillRect(x + a, y + b, w, h); }
}

// ───────── HUD ─────────
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function hud() {
  if (!G) return;
  $('#xpbar').style.width = `${clamp(P.xp / P.next, 0, 1) * 100}%`;
  setText('#lvl', `NIV. ${P.lvl}`);
  setText('#time', fmt(G.time));
  setText('#kills', `${G.kills} DEGAGES`);
  setText('#voix', `${G.voix} VOIX`);
  setText('#score', `${fmtPts(G.score)} PTS`);
  const fv = ferveur();
  setText('#ferveur', fv > 1 ? `FERVEUR ×${String(fv).replace('.', ',')}` : '');
  const boss = G.enemies.find(e => e.d.boss && !e.dead);
  $('#boss').hidden = !boss;
  if (boss) { setText('#bossName', noAcc(boss.d.name).toUpperCase()); $('#bossbar').style.width = `${clamp(boss.hp / boss.max, 0, 1) * 100}%`; }
}
function renderSlots() {
  const el = $('#slots'); el.innerHTML = '';
  for (const [id, L] of Object.entries(P.weapons)) el.insertAdjacentHTML('beforeend', `<span title="${WEAPONS[id].name}">${WEAPONS[id].ico}<em>N.${L}</em></span>`);
  for (const [id, L] of Object.entries(P.passives)) el.insertAdjacentHTML('beforeend', `<span class="p" title="${PASSIVES[id].name}">${PASSIVES[id].ico}<em>N.${L}</em></span>`);
}
function banner(a, b) {
  const el = $('#banner');
  el.innerHTML = `<b>${a}</b><span>${b}</span>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}

// ───────── Écrans ─────────
function hideAll() { document.querySelectorAll('.screen').forEach(s => s.hidden = true); }
function showMenu() {
  hideAll(); G = null; $('#hud').hidden = true;
  for (const m in MODES) { const r = (save.top || {})[m]?.[0], b = save.best[m]; $(`#best-${m}`).textContent = r ? `Record : ${fmtPts(r.s)} pts · ${fmt(r.t)}.` : b ? `Record : ${fmt(b)}.` : ''; }
  $('#menuVoix').textContent = `${save.voix} VOIX AU QG`;
  $('#menu').hidden = false;
}
function showQG() {
  hideAll();
  $('#qgVoix').textContent = `${save.voix} VOIX DISPONIBLES`;
  const box = $('#qgList'); box.innerHTML = '';
  for (const k in META) {
    const L = save.up[k], cost = META_COST[L];
    const row = document.createElement('div'); row.className = 'qgrow';
    row.innerHTML = `<div><b>${noAcc(META[k].name).toUpperCase()}</b><span>${META[k].desc} par niveau</span><i>${'■'.repeat(L)}${'□'.repeat(5 - L)}</i></div>`;
    const btn = document.createElement('button');
    btn.textContent = L >= 5 ? 'MAX' : `${cost} VOIX`;
    btn.disabled = L >= 5 || save.voix < cost;
    btn.onclick = () => { save.voix -= cost; save.up[k]++; persist(); sfx('buy'); showQG(); };
    row.appendChild(btn); box.appendChild(row);
  }
  // Les camarades : Jean-Luc et les renforts LFI, présentés comme dans le bestiaire.
  const team = $('#qgTeam'); team.innerHTML = '';
  const cards = [['jlm', 'Jean-Luc', 'Le Tribun : c’est toi. Verbe, fureur, aura, et l’estrade pour tout balayer.', 'JE NE LACHERAI RIEN !', true],
    ...Object.entries(ALLIES).map(([k, d]) => [k, d.name, d.role, d.cry, (save.allies || {})[k]])];
  for (const [k, name, role, cry, seen] of cards) {
    const card = document.createElement('div'); card.className = 'cx';
    card.appendChild(drawSprite(document.createElement('canvas'), k, k === 'jlm' ? 3 : 4));
    card.insertAdjacentHTML('beforeend', `<b>${noAcc(name).toUpperCase()}</b><span>${role}</span><p>« ${cry} »</p>`
      + (seen ? '' : '<span class="todo">Jamais encore en renfort : ramasse une carte RENFORT en partie.</span>'));
    team.appendChild(card);
  }
  $('#qg').hidden = false;
}
function showCodex() {
  hideAll();
  const box = $('#codexList'); box.innerHTML = '';
  for (const k in ENEMIES) {
    const d = ENEMIES[k], seen = save.seen[k];
    const card = document.createElement('div'); card.className = 'cx';
    const c = drawSprite(document.createElement('canvas'), k, k === 'troll' ? 4 : 3, seen ? 'normal' : 'silhouette');
    card.appendChild(c);
    card.insertAdjacentHTML('beforeend', seen
      ? `<b>${noAcc(d.name).toUpperCase()}</b><span>${d.boss ? 'BOSS · ' : ''}${Math.round(d.hp)} PV</span><p>Dégagé → ${d.out}</p>`
      : `<b>???</b><span>Pas encore croisé</span>`);
    box.appendChild(card);
  }
  $('#codex').hidden = false;
}
function togglePause() {
  if (!G || G.over || (G.modal && G.modal !== 'pause')) return;
  if (G.modal === 'pause') { G.modal = null; $('#pause').hidden = true; }
  else { G.modal = 'pause'; $('#pause').hidden = false; }
}
const canVib = !!navigator.vibrate || IOS;
function setVib(off) { save.novib = off; persist(); document.querySelectorAll('.vibBtn').forEach(b => b.textContent = !canVib ? 'VIBRATION : NON DISPO' : off ? 'VIBRATION : NON' : 'VIBRATION : OUI'); }
function setMute(m) { save.mute = m; persist(); document.querySelectorAll('.muteBtn').forEach(b => b.textContent = m ? 'SON : NON' : 'SON : OUI'); $('#bMute').textContent = m ? '×' : '♪'; }

// ───────── Entrées ─────────
addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement) { if (e.key === 'Enter') (e.target.id === 'pseudo2' ? setName : sendScore)(); return; }
  const k = e.key.toLowerCase(); keys[k] = true;
  if (k === 'escape' || k === 'p') togglePause();
  if (G && G.modal === 'level' && '123'.includes(k)) applyChoice(G.opts[+k - 1]);
  if (k.startsWith('arrow') || k === ' ') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy.active = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.modal && !G.over) togglePause(); });

cv.addEventListener('pointerdown', e => {
  audio();
  if (joy.active || !G || G.modal) return;
  Object.assign(joy, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 });
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  if (!joy.active || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy);
  if (d > 55) { dx = dx / d * 55; dy = dy / d * 55; }
  joy.dx = dx; joy.dy = dy;
});
const endJoy = e => { if (e.pointerId === joy.id) { joy.active = false; joy.dx = joy.dy = 0; } };
cv.addEventListener('pointerup', endJoy);
cv.addEventListener('pointercancel', endJoy);

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => startGame(b.dataset.mode));
$('#bQG').onclick = showQG;
$('#bCodex').onclick = showCodex;
$('#bLb').onclick = () => showLeaderboard();
$('#bSend').onclick = sendScore;
$('#bName').onclick = setName;
document.querySelectorAll('#lbTabs button').forEach(b => b.onclick = () => showLeaderboard(b.dataset.lb));
document.querySelectorAll('.back').forEach(b => b.onclick = showMenu);
document.querySelectorAll('.muteBtn').forEach(b => b.onclick = () => { audio(); setMute(!save.mute); });
// Test + diagnostic : dit ce que le navigateur répond, pour savoir si le blocage vient du jeu,
// du navigateur ou des réglages du téléphone.
document.querySelectorAll('.vibBtn').forEach(b => b.onclick = () => {
  const diag = b.nextElementSibling && b.nextElementSibling.classList.contains('vibDiag') ? b.nextElementSibling : null;
  const show = t => { if (diag) diag.textContent = t; };
  if (!canVib) return show('Ce navigateur ne gère pas la vibration (Firefox Android ne la gère plus : essaie Chrome).');
  setVib(!save.novib);
  if (save.novib) return show('Vibration coupée.');
  if (!navigator.vibrate) { vibrate(0, true); return show('iPhone : vibre seulement sous iOS 18+, au toucher.'); }
  vibLast = null; vibrate([200, 100, 200], true);
  show(vibLast === true ? 'Le navigateur a accepté. Si rien ne vibre : réglages du téléphone (économie d’énergie, vibrations/retour haptique, mode silencieux).'
    : vibLast === false ? 'Le navigateur a refusé la vibration (blocage du navigateur).' : 'Pas de réponse du navigateur.');
});
setVib(!!save.novib);
$('#bMute').onclick = () => { audio(); setMute(!save.mute); };
$('#bPause').onclick = togglePause;
$('#bResume').onclick = togglePause;
$('#bQuit').onclick = showMenu;
$('#bAgain').onclick = () => startGame(G.mode);
$('#bMenu').onclick = showMenu;

// ───────── Boucle ─────────
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (G && !G.modal && !G.over) step(dt);
  render(); hud();
  requestAnimationFrame(frame);
}
setMute(save.mute);
showMenu();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(frame));

// Accès pour les tests automatisés
window.M27 = { get G() { return G; }, get P() { return P; }, startGame, step, save, summonAlly };
