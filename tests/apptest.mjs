// Test van de app in een echte browser (Playwright).
//   python3 -m http.server 8790 --bind 127.0.0.1 &   (in de map van de app)
//   node tests/apptest.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const URL = process.env.APP_URL || 'http://127.0.0.1:8790/';
const SHOTS = process.env.SHOTS || '';

let n = 0, fout = 0;
function is(a, b, wat) { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fout++; console.log('FOUT', wat, '| kreeg', JSON.stringify(a), '| verwacht', JSON.stringify(b)); } }
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, locale: 'nl-NL' });
const p = await ctx.newPage();
const fouten = []; p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|speech/i.test(m.text())) fouten.push(m.text()); });
const shot = async naam => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${naam}.png`, fullPage: true }); };
const staat = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__won.S)));

await p.goto(URL); await p.waitForSelector('[data-actie=nieuw]');
await shot('1-start');

// nieuwe lijst via plakken (Nederlands links: de app moet dat zelf omdraaien)
await p.click('[data-actie=nieuw]');
await p.selectOption('#taal', 'fr'); await p.fill('#naam', 'Chapitre 2'); await p.fill('#toets', '2030-06-14');
await p.click('[data-actie=plakken]');
await p.fill('#plak', 'het huis - la maison\nde school - l’école\nde hond - le chien\nde kat - le chat\nsnel - rapide\nhet boek - le livre\nde vrouw - la femme');
await p.click('[data-actie=plakKlaar]');
is(await p.$$eval('#rijen tr', r => r.length), 7, 'zeven rijen');
is(await p.$eval('#rijen tr input', i => i.value), 'la maison', 'kolommen automatisch omgedraaid');
await shot('2-controleren');
await p.click('[data-actie=rijErbij]'); await p.keyboard.type('le pain'); await p.keyboard.press('Tab'); await p.keyboard.type('het brood');
await p.click('[data-actie=lijstOpslaan]');
let S = await staat(); const id = Object.keys(S.lijsten)[0];
is(S.lijsten[id].woorden.length, 8, 'acht woorden bewaard');
is(S.lijsten[id].taal, 'fr', 'taal');
await shot('3-lijst');

// gratis: tweede lijst kan niet
await p.click('[data-ga=home]'); await p.click('[data-actie=nieuw]');
is(await p.isVisible('text=Eén lijst tegelijk'), true, 'zonder account één lijst');
await p.click('[data-ga=home]');

// oefenen: speel een hele sessie, steeds goed (en één keer fout)
await p.click('.lijst'); await p.click('[data-actie=oefen]');
let stappen = 0, foutGedaan = false;
while (stappen++ < 80) {
  if (await p.$('.feest')) break;
  if (await p.$('[data-actie=gezien]')) { await p.click('[data-actie=gezien]'); continue; }
  if (await p.$('[data-actie=volgende]')) { await p.click('[data-actie=volgende]'); continue; }
  const o = await p.evaluate(() => { const w = window.__won; return null; });
  const info = await p.evaluate(() => {
    const S = window.__won.S, eyb = document.querySelector('.vraag .eyb').textContent;
    const groot = document.querySelector('.woord .groot').textContent.replace('🔊', '').trim();
    const l = Object.values(S.lijsten)[0];
    const w = l.woorden.find(x => x.vreemd === groot || x.nl === groot);
    return { eyb, w, vreemdGetoond: w && w.vreemd === groot };
  });
  if (await p.$('.optie')) {
    const juist = info.vreemdGetoond ? info.w.nl : info.w.vreemd;
    await p.click(`.optie:has-text("${juist}")`); continue;
  }
  const antw = info.vreemdGetoond ? info.w.nl : info.w.vreemd;
  if (!foutGedaan && !info.vreemdGetoond && /é/.test(antw)) { await p.fill('#antw', antw.replace('é', 'e')); foutGedaan = true; await p.click('[data-actie=controleer]'); is(await p.textContent('.terug b'), 'Bijna goed', 'accent vergeten = bijna'); await shot('4-bijna'); continue; }
  await p.fill('#antw', antw.replace(/^(le|la|l’|l')\s*/, m => m)); await p.click('[data-actie=controleer]');
}
is(!!(await p.$('.feest')), true, 'sessie afgerond');
await shot('5-einde');
S = await staat();
const st = Object.values(S.standen[id]);
is(st.length >= 4, true, 'standen bewaard');
is(st.some(x => x.stap >= 2), true, 'woorden gaan vooruit');
is(Object.values(S.week)[0].aantal > 5, true, 'oefeningen geteld');

// proefoverhoring, alles goed behalve één
await p.click('[data-ga=lijst]'); await p.click('[data-actie=proefKies]'); await p.selectOption('#pRichting', 'nv'); await p.click('[data-actie=proefStart]');
for (let i = 0; i < 8; i++) {
  const vraag = (await p.textContent('.woord .groot')).trim();
  const w = (await staat()).lijsten[id].woorden.find(x => x.nl === vraag);
  await p.fill('#antw', i === 0 ? 'iets anders' : w.vreemd);
  await p.click('[data-actie=proefVolgende]');
}
is((await p.textContent('.cijfer')).trim(), '8,9', 'cijfer 7 van 8 goed');
await shot('6-proef');
S = await staat(); is(S.proef.length, 1, 'proef bewaard'); is(S.proef[0].cijfer, 8.9, 'cijfer bewaard');

// instellingen
await p.click('[data-ga=lijst]'); await p.click('[data-ga=instellingen]'); await p.selectOption('#iAcc', 'goed'); await p.click('[data-actie=instBewaar]');
S = await staat(); is(S.instelling.accenten, 'goed', 'instelling bewaard');

// na herladen is alles er nog
await p.reload(); await p.waitForSelector('.lijst');
is(await p.$$eval('.lijst', x => x.length), 1, 'lijst na herladen');

// koppelscherm via link
await p.goto(URL + '?koppel=ABCD-EFGH'); await p.waitForSelector('#kcode');
is(await p.inputValue('#kcode'), 'ABCD-EFGH', 'koppelcode uit link');

// lijst weggooien
await p.goto(URL); await p.click('.lijst'); await p.click('[data-actie=bewerk]'); p.once('dialog', d => d.accept()); await p.click('[data-actie=lijstWeg]');
is(await p.isVisible('text=Nog geen woordenlijst'), true, 'lijst weg');

is(fouten, [], 'geen fouten in de console');
await b.close();
console.log(`${n - fout} van ${n} controles goed`);
process.exit(fout ? 1 : 0);
