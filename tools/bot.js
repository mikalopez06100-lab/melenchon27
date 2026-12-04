// Bot d'équilibrage — à charger dans la console sur la page du jeu :
//   const s = document.createElement('script'); s.src = 'tools/bot.js'; document.body.append(s);
//   botReport('eclair', 6, 0.5)
// Le bot se déplace toujours à pleine vitesse, comme un humain. `skill` (0 à 1) règle
// son temps de réaction (de ~0,1 s à ~0,5 s) et l'erreur de direction (de 5° à 50°).
// `picks` : 'smart' (monte d'abord ses armes, comme un joueur attentif) ou 'random'.
// Attention : chaque partie simulée écrit la sauvegarde (voix, records) du navigateur.

window.__bot = true;
window.botRun = function (mode, maxT = 900, skill = 0.5, picks = 'smart') {
  const M = M27; M.startGame(mode);
  const dt = 1 / 30, hpLog = [], bossT = new Map();
  const react = Math.round(3 + (1 - skill) * 12), noise = (5 + (1 - skill) * 45) * Math.PI / 180;
  let dir = [0, 0], pauses = 0;
  const rank = o => o.t === 'w' ? (o.L > 1 ? 3 : 2) + o.L / 10 : o.t === 'p' ? 1 + o.L / 10 : 0;
  for (let i = 0; i < maxT * 30; i++) {
    if (M.G.modal === 'level') {
      const o = [...document.querySelectorAll('#cards .opt')];
      let k = Math.floor(Math.random() * o.length);
      if (picks === 'smart') k = M.G.opts.reduce((b, x, j, a) => rank(x) > rank(a[b]) ? j : b, 0);
      o[k].click(); pauses++;
    }
    if (M.G.over) break;
    const P = M.P, G = M.G;
    for (const e of G.enemies) if (e.d.boss && !e.dead) { if (!bossT.has(e)) bossT.set(e, [Math.round(G.time)]); bossT.get(e)[1] = Math.round(G.time); }
    if (i % react === 0) {
      let fx = 0, fy = 0;
      for (const e of G.enemies) {
        const dx = P.x - e.x, dy = P.y - e.y, d2 = dx * dx + dy * dy, R = e.d.boss ? 220 : 130;
        if (d2 < R * R) { const w = (e.d.boss ? 4 : 1) / Math.max(d2, 100); fx += dx * w; fy += dy * w; }
      }
      for (const s of G.eshots) { const dx = P.x - s.x, dy = P.y - s.y, d2 = dx * dx + dy * dy; if (d2 < 150 * 150) { fx += dx * 3 / d2; fy += dy * 3 / d2; } }
      let best = null, bd = 350 * 350;
      for (const p of G.pickups) { const d = (p.x - P.x) ** 2 + (p.y - P.y) ** 2; if (d < bd) { bd = d; best = p; } }
      if (best) { const dx = best.x - P.x, dy = best.y - P.y, d = Math.hypot(dx, dy) || 1; fx += dx / d * 0.004; fy += dy / d * 0.004; }
      const l = Math.hypot(fx, fy);
      if (l > 0) { const a = Math.atan2(fy, fx) + (Math.random() * 2 - 1) * noise; dir = [Math.cos(a), Math.sin(a)]; } else dir = [0, 0];
    }
    M.step(dt);
    if (!G.over) { P.x += dir[0] * G.S.speed * dt; P.y += dir[1] * G.S.speed * dt; }
    if (i % 900 === 0) hpLog.push(Math.round(P.hp));
  }
  const G = M.G;
  return {
    mode, t: Math.round(G.time), win: G.over && document.querySelector('#endTitle').textContent === 'VICTOIRE !',
    lvl: M.P.lvl, pauses, kills: G.kills, score: Math.floor(G.score), hp: hpLog.join(' '),
    boss: [...bossT].map(([e, v]) => `${e.type}:${v[0]}-${e.dead ? v[1] : '…'}`).join(' '),
    arms: Object.entries(M.P.weapons).map(([k, v]) => k + v).join(','),
  };
};

window.botReport = function (mode, n = 4, skill = 0.5, picks = 'smart', maxT = 900) {
  const rows = [];
  for (let k = 0; k < n; k++) rows.push(botRun(mode, maxT, skill, picks));
  const w = rows.filter(r => r.win).length;
  return `== ${mode} skill=${skill} picks=${picks} : ${w}/${n} victoires\n` +
    rows.map(r => `t=${r.t}s win=${r.win} niv=${r.lvl} pts=${r.score} pauses=${r.pauses} degages=${r.kills} PV/30s:${r.hp} [${r.arms}] | ${r.boss}`).join('\n');
};
