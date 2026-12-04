// Bot d'équilibrage — à charger dans la console sur la page du jeu :
//   const s = document.createElement('script'); s.src = 'tools/bot.js'; document.body.append(s);
//   botReport('eclair', 4, 0.6)
// Le bot s'écarte des ennemis proches, va chercher les voix et choisit ses améliorations au hasard.
// `skill` (0 à 1) règle sa vitesse d'esquive : 0.6 ≈ joueur moyen qui reste au contact.
// Attention : chaque partie simulée écrit la sauvegarde (voix, records) du navigateur.

window.botRun = function (mode, maxT = 900, skill = 0.6) {
  const M = M27; M.startGame(mode);
  const dt = 1 / 30, hpLog = [], bossT = {};
  for (let i = 0; i < maxT * 30; i++) {
    if (M.G.modal === 'level') { const o = [...document.querySelectorAll('#cards .opt')]; o[Math.floor(Math.random() * o.length)].click(); }
    if (M.G.over) break;
    const P = M.P, G = M.G;
    let fx = 0, fy = 0;
    for (const e of G.enemies) {
      if (e.d.boss) { (bossT[e.type] = bossT[e.type] || [Math.round(G.time)])[1] = Math.round(G.time); }
      const dx = P.x - e.x, dy = P.y - e.y, d2 = dx * dx + dy * dy, R = e.d.boss ? 220 : 130;
      if (d2 < R * R) { const w = (e.d.boss ? 4 : 1) / Math.max(d2, 100); fx += dx * w; fy += dy * w; }
    }
    for (const s of G.eshots) { const dx = P.x - s.x, dy = P.y - s.y, d2 = dx * dx + dy * dy; if (d2 < 150 * 150) { fx += dx * 3 / d2; fy += dy * 3 / d2; } }
    let best = null, bd = 350 * 350;
    for (const p of G.pickups) { const d = (p.x - P.x) ** 2 + (p.y - P.y) ** 2; if (d < bd) { bd = d; best = p; } }
    if (best) { const dx = best.x - P.x, dy = best.y - P.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * 0.004; fy += dy / d * 0.004; }
    const l = Math.hypot(fx, fy);
    M.step(dt);
    if (!G.over && l > 0) { P.x += fx / l * G.S.speed * dt * skill; P.y += fy / l * G.S.speed * dt * skill; }
    if (i % 900 === 0) hpLog.push(Math.round(P.hp));
  }
  const G = M.G;
  return {
    mode, t: Math.round(G.time), win: G.over && document.querySelector('#endTitle').textContent === 'VICTOIRE !',
    lvl: M.P.lvl, kills: G.kills, hp: hpLog.join(' '),
    boss: Object.entries(bossT).map(([k, v]) => `${k}:${v[0]}-${v[1]}`).join(' '),
  };
};

window.botReport = function (mode, n = 4, skill = 0.6, maxT = 900) {
  const rows = [];
  for (let k = 0; k < n; k++) rows.push(botRun(mode, maxT, skill));
  return rows.map(r => `${r.mode} t=${r.t}s win=${r.win} niv=${r.lvl} degages=${r.kills} PV/30s:${r.hp} | ${r.boss}`).join('\n');
};
