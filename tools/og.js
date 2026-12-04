// Génère og.jpg (image d'aperçu des liens partagés) : node tools/og.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await pg.goto('file://' + path.join(__dirname, 'og.html')); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(500);
  await pg.screenshot({ path: path.join(__dirname, '..', 'og.jpg'), type: 'jpeg', quality: 88 }); await b.close();
})();
