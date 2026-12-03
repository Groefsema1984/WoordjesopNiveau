// Woordjes op Niveau · schermen
// © 2026 Op Niveau. Alle rechten voorbehouden.
import * as K from './kern.js';
import { CONFIG, esc, laad, bewaar, gezin, zetGezin, heeftToegang, koppel, sync, leesViaServer, verklein, leesInBrowser, spreek, kanSpreken } from './hulp.js';

const $ = s => document.querySelector(s);
const app = document.getElementById('app');
let S = laad();                       // staat van dit kind
let scherm = 'home', arg = {};
let O = null;                         // lopende oefensessie of proefoverhoring

// ---------------------------------------------------------------------------
// opbouw
// ---------------------------------------------------------------------------
const WM = () => `<a class="wm" href="#" data-ga="home"><img src="huisstijl/logo/woordmerk-woordjes-licht.svg" alt="Woordjes Op Niveau"></a>`;
function banner(held = '', rechts = '') {
  return `<header class="banner on-raster"><img class="golven" src="huisstijl/logo/golfpijl.svg" alt="">
    <div class="wrap"><div class="balk">${WM()}<div class="rechts">${rechts}</div></div>${held}</div></header>`;
}
function dunneBalk(titel, pct = null) {
  return `<header class="banner dun"><div class="wrap"><div class="balk">${WM()}<span class="klein" style="color:#C9D2EA;margin-left:6px">${esc(titel)}</span>
    <div class="rechts"><button class="knop licht klein" data-actie="stoppen">Stoppen</button></div></div></div></header>${pct == null ? '' : `<div class="voortgang"><i style="width:${pct}%"></i></div>`}`;
}
const VOET = () => `<footer class="on-onder"><div class="wrap on-in"><img class="on-woordmerk" src="huisstijl/logo/woordmerk-algemeen-licht.svg" alt="Op Niveau" style="height:28px">
  <span>© 2026 Op Niveau</span><a href="https://taalenrekenenopniveau.nl/privacy.html" target="_blank" rel="noopener">Privacy</a>
  <a href="https://taalenrekenenopniveau.nl/contact.html" target="_blank" rel="noopener">Contact</a>
  <a href="#" data-ga="instellingen">Instellingen</a>
  ${typeof sociaalKnoppen === 'function' ? sociaalKnoppen() : ''}</div></footer>`;  // socialemediaknoppen: js/sociaal.js

function go(naam, a = {}) {
  scherm = naam; arg = a;
  if (naam !== 'oefen' && naam !== 'proef' && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  render(); window.scrollTo(0, 0);
}
function render() {
  const f = SCHERMEN[scherm] || SCHERMEN.home;
  app.innerHTML = f(arg);
  const focus = app.querySelector('[autofocus]'); if (focus) setTimeout(() => focus.focus(), 30);
  if (NA[scherm]) NA[scherm](arg);
}
let meldTimer;
function melding(t, ms = 3500) {
  let m = $('.melding'); if (!m) { m = document.createElement('div'); m.className = 'melding'; m.setAttribute('role', 'status'); document.body.appendChild(m); }
  m.textContent = t; m.hidden = false; clearTimeout(meldTimer); meldTimer = setTimeout(() => { m.hidden = true; }, ms);
}
function opslaan(syncNu = true) { bewaar(S); if (syncNu) planSync(); }
let syncTimer;
function planSync(ms = 2500) {
  if (!gezin()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try { const m = await sync(S); if (m) { S = Object.assign(K.nieuweStaat(), m); bewaar(S); if (scherm === 'home') render(); } }
    catch (e) { if (!gezin()) { melding('Dit apparaat is ontkoppeld. Je woordjes blijven op dit apparaat staan.'); if (scherm === 'home') render(); } }
  }, ms);
}
const lijsten = () => Object.entries(S.lijsten).filter(([, l]) => !l.weg).map(([id, l]) => Object.assign({ id }, l)).sort((a, b) => (a.toets || '9999').localeCompare(b.toets || '9999') || (b.u || 0) - (a.u || 0));
const standen = id => (S.standen[id] ||= {});
const datumNL = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
function mooi(tekst, taal) {
  const g = K.geslacht(tekst, taal);
  if (!g) return esc(tekst);
  const [lw, ...rest] = String(tekst).split(' ');
  return `<span class="lw-${g}">${esc(lw)}</span> ${esc(rest.join(' '))}`;
}
const magLijstErbij = () => heeftToegang() || lijsten().length < CONFIG.gratisLijsten;

// ---------------------------------------------------------------------------
// schermen
// ---------------------------------------------------------------------------
const SCHERMEN = {
home() {
  const g = gezin(), ls = lijsten(), sv = K.samenvatting(S);
  const held = `<div class="held"><div class="eyb">${g ? 'Hoi ' + esc(g.naam) : 'Engels · Duits · Frans'}</div>
    <h1>${ls.length ? 'Wat ga je vandaag leren?' : 'Foto van je woordenlijst, klaar voor de toets'}</h1>
    <p>${ls.length ? `Deze week ${sv.dezeWeek.oefeningen} woorden geoefend op ${sv.dezeWeek.dagen} ${sv.dezeWeek.dagen === 1 ? 'dag' : 'dagen'}.` : 'Maak een foto van de lijst die je hebt gekregen. De app leest de woorden en plant het oefenen tot je toets.'}</p>
    <div class="rij" style="margin-top:14px"><button class="knop oranje" data-actie="nieuw">+ Nieuwe woordenlijst</button></div></div>`;
  const kaarten = ls.map(l => {
    const p = K.dagplan(l.woorden, standen(l.id), l.toets);
    const wanneer = l.toets ? (p.dagenTot < 0 ? 'toets geweest' : p.dagenTot === 0 ? 'toets vandaag' : p.dagenTot === 1 ? 'toets morgen' : 'toets ' + datumNL(l.toets)) : 'geen toetsdatum';
    return `<button class="lijst" data-ga="lijst" data-id="${l.id}"><span class="vlag ${l.taal}">${K.TALEN[l.taal].vlag}</span>
      <span><b>${esc(l.naam)}</b><br><span class="sub">${K.TALEN[l.taal].naam} · ${l.woorden.length} woorden · ${wanneer}</span></span>
      <span class="pct">${p.procent}%</span><span class="balkje"><i style="width:${p.procent}%"></i></span></button>`;
  }).join('');
  const koppelKaart = g ? '' : `<div class="kaart"><span class="eyebrow">Gratis proberen of met ouderaccount</span>
    <p>Zonder account kun je <b>één woordenlijst</b> tegelijk oefenen, en leest je telefoon de foto zelf. Met een ouderaccount lees je de foto met de slimme tekstherkenning, heb je onbeperkt lijsten, staat alles op al je apparaten en ziet je ouder hoe het gaat.</p>
    <div class="rij"><button class="knop" data-ga="koppelen">Ik heb een koppelcode</button><a class="knop link" href="${CONFIG.portaal}" target="_blank" rel="noopener">Ouderaccount maken</a></div></div>`;
  const gesloten = g && !heeftToegang() ? `<div class="kaart" style="border-color:var(--oranje)"><b>Het abonnement loopt op dit moment niet.</b> Je kunt je lijsten nog oefenen, maar de slimme tekstherkenning en het opslaan bij je ouder staan even uit. Vraag je ouder om in het ouderportaal te kijken.</div>` : '';
  return banner(held) + `<main><div class="wrap">${gesloten}
    ${ls.length ? `<h2 style="margin-bottom:12px">Jouw lijsten</h2><div class="lijsten">${kaarten}</div>` : `<div class="kaart leeg"><p style="font-size:2.4rem;margin:0">📸</p><p><b>Nog geen woordenlijst.</b><br>Tik op <b>Nieuwe woordenlijst</b> en maak een foto van de lijst uit je boek of van je docent.</p></div>`}
    <div style="height:16px"></div>${koppelKaart}
    ${hoeWerktHet()}</div></main>` + VOET();
},

nieuw(a) {
  if (!magLijstErbij()) return banner() + `<main><div class="wrap"><div class="kaart"><h2>Eén lijst tegelijk</h2>
    <p>Zonder ouderaccount kun je één woordenlijst tegelijk oefenen. Gooi je oude lijst weg (bij de lijst onder <b>Bewerken</b>), of vraag je ouder om een ouderaccount met Woordjes op Niveau.</p>
    <div class="rij"><button class="knop" data-ga="home">Terug</button><button class="knop vol" data-ga="koppelen">Ik heb een koppelcode</button></div></div></div></main>` + VOET();
  const t = a.taal || S.instelling.laatsteTaal || 'en';
  return banner() + `<main><div class="wrap"><div class="kaart">
    <span class="eyebrow">Nieuwe woordenlijst</span><h2 style="margin:4px 0 6px">Welke taal en wanneer is de toets?</h2>
    <label class="l" for="taal">Taal</label><select id="taal">${Object.entries(K.TALEN).map(([k, v]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${v.naam}</option>`).join('')}</select>
    <label class="l" for="naam">Naam van de lijst</label><input type="text" id="naam" maxlength="40" placeholder="bijvoorbeeld Hoofdstuk 3" value="${esc(a.naam || '')}">
    <label class="l" for="toets">Datum van de toets <span class="zacht klein">(mag leeg)</span></label><input type="date" id="toets" value="${esc(a.toets || '')}" min="${K.datumCode()}">
    </div>
    <h2 style="margin:6px 0 4px">Hoe komen de woorden erin?</h2>
    <div class="keuzes">
      <label class="keuze"><span class="ico">📸</span><span>Foto maken<small>Van de lijst in je boek of op papier</small></span><input type="file" accept="image/*" capture="environment" id="camera" hidden></label>
      <label class="keuze"><span class="ico">🖼️</span><span>Foto kiezen<small>Een foto of schermafbeelding die je al hebt</small></span><input type="file" accept="image/*" id="kies" hidden></label>
      <button class="keuze" data-actie="plakken"><span class="ico">📋</span><span>Plakken of typen<small>Uit een document of de mail van je docent</small></span></button>
    </div>
    <p class="klein zacht">Tip voor een goede foto: leg de lijst plat, zorg voor genoeg licht en zet alleen de woordenlijst in beeld.</p>
    <div class="rij"><button class="knop" data-ga="home">Annuleren</button></div></div></main>` + VOET();
},

lezen(a) {
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">Even geduld</span><h2>De woorden worden gelezen</h2>
    ${a.foto ? `<img class="foto" src="${a.foto.dataUrl}" alt="Jouw foto">` : ''}
    <div class="bezig"><span class="draai"></span><span id="leesStand">${a.via === 'ai' ? 'De slimme tekstherkenning leest je lijst…' : 'Je telefoon leest de tekst op de foto…'}</span></div>
    <p class="klein zacht">Daarna kun je alles controleren en verbeteren.</p></div></div></main>`;
},

plakken(a) {
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">${K.TALEN[a.taal].naam} · ${esc(a.naam)}</span><h2>Plak of typ de woorden</h2>
    <p class="zacht klein">Eén woord per regel, met een streepje, is-teken of tab ertussen. Bijvoorbeeld: <b>${a.taal === 'de' ? 'der Hund - de hond' : a.taal === 'fr' ? 'le chien - de hond' : a.taal === 'es' ? 'el perro - de hond' : 'dog - hond'}</b></p>
    <textarea id="plak" autofocus placeholder="${a.taal === 'de' ? 'der Hund - de hond\ndie Katze - de kat' : 'dog - hond\ncat - kat'}"></textarea>
    <div class="rij eind" style="margin-top:12px"><button class="knop" data-ga="nieuw">Terug</button><button class="knop vol" data-actie="plakKlaar">Verder</button></div></div></div></main>` + VOET();
},

controleren(a) {
  const rijen = a.paren.map((p, i) => rijHtml(p, i)).join('');
  const twijfels = a.paren.filter(p => p.twijfel).length;
  return banner() + `<main><div class="wrap"><div class="kaart">
    <span class="eyebrow">${K.TALEN[a.taal].naam} · ${esc(a.naam)}</span><h2>Klopt het? Controleer de woorden</h2>
    <p>${a.paren.length ? `Er ${a.paren.length === 1 ? 'is 1 woord' : 'zijn ' + a.paren.length + ' woorden'} gevonden.${twijfels ? ` <b>${twijfels} in het oranje</b>: daar twijfelde de app. Vergelijk ze met je lijst.` : ' Vergelijk ze even met je lijst.'}` : 'Er zijn geen woorden gevonden. Typ ze hieronder of maak een nieuwe foto.'}</p>
    ${a.foto ? `<details><summary class="klein">Foto bekijken</summary><img class="foto" src="${a.foto.dataUrl}" alt="Jouw foto"></details>` : ''}
    ${a.melding ? `<p class="klein" style="color:var(--bijna)">${esc(a.melding)}</p>` : ''}
    <table class="tabel"><thead><tr><th>${K.TALEN[a.taal].naam}</th><th>Nederlands</th><th></th></tr></thead><tbody id="rijen">${rijen}</tbody></table>
    <div class="rij" style="margin-top:8px"><button class="knop klein" data-actie="rijErbij">+ Woord toevoegen</button><button class="knop klein" data-actie="omdraaien">Kolommen omdraaien</button></div>
    <div class="rij eind" style="margin-top:16px"><button class="knop" data-ga="nieuw">Opnieuw</button><button class="knop vol" data-actie="lijstOpslaan">Opslaan en oefenen</button></div>
    </div></div></main>` + VOET();
},

lijst(a) {
  const l = S.lijsten[a.id]; if (!l || l.weg) return SCHERMEN.home();
  const st = standen(a.id), p = K.dagplan(l.woorden, st, l.toets);
  const proeven = S.proef.filter(x => x.lijst === a.id).slice(-3).reverse();
  return banner(`<div class="held"><div class="eyb">${K.TALEN[l.taal].naam} · ${l.woorden.length} woorden</div><h1>${esc(l.naam)}</h1>
    <p>${l.toets ? 'Toets: ' + datumNL(l.toets) : 'Nog geen toetsdatum'}</p></div>`) + `<main><div class="wrap">
    <div class="kaart"><div class="plan"><b>Vandaag</b><br>${esc(p.advies)}${p.minuten ? ` Ongeveer ${p.minuten} minuten.` : ''}</div>
    <div class="stats"><div class="stat"><b>${p.nieuwOver}</b><span>nieuw</span></div><div class="stat"><b>${p.bezig}</b><span>bezig</span></div><div class="stat"><b>${p.klaar}</b><span>zeker</span></div><div class="stat"><b>${proeven[0] ? String(proeven[0].cijfer).replace('.', ',') : '–'}</b><span>laatste proef</span></div></div>
    <div class="rij"><button class="knop vol" data-actie="oefen" data-id="${a.id}" autofocus>${p.nieuwOver === p.totaal ? 'Begin met oefenen' : 'Verder oefenen'}</button>
      <button class="knop" data-actie="proefKies" data-id="${a.id}">Proefoverhoring</button></div></div>
    <div class="kaart"><div class="rij" style="justify-content:space-between"><h3>Woorden</h3><button class="knop klein" data-actie="bewerk" data-id="${a.id}">Bewerken</button></div>
    <table class="tabel" style="margin-top:8px">${l.woorden.map(w => { const s = st[w.id] || K.nieuweStand(); return `<tr><td>${mooi(w.vreemd, l.taal)} ${kanSpreken(l.taal) ? `<button class="spreek" style="width:30px;height:30px;font-size:.85rem" data-actie="spreek" data-t="${esc(w.vreemd)}" data-taal="${l.taal}" aria-label="Voorlezen">🔊</button>` : ''}</td><td>${esc(w.nl)}</td><td class="klein zacht" style="text-align:right;white-space:nowrap">${K.STAPPEN[s.stap]}</td></tr>`; }).join('')}</table></div>
    <div class="kaart"><h3>Instellingen voor deze lijst</h3>
      <label class="l" for="lToets">Datum van de toets</label><input type="date" id="lToets" value="${esc(l.toets || '')}">
      <label class="l" for="lRichting">Hoe overhoort je docent?</label><select id="lRichting">
        <option value="nv" ${l.richting === 'nv' ? 'selected' : ''}>Van Nederlands naar ${K.TALEN[l.taal].naam}</option>
        <option value="vn" ${l.richting === 'vn' ? 'selected' : ''}>Van ${K.TALEN[l.taal].naam} naar Nederlands</option>
        <option value="beide" ${!l.richting || l.richting === 'beide' ? 'selected' : ''}>Allebei</option></select>
      <div class="rij eind" style="margin-top:12px"><button class="knop klein" data-actie="lijstInst" data-id="${a.id}">Bewaren</button></div></div>
    <div class="rij"><button class="knop" data-ga="home">Terug</button></div></div></main>` + VOET();
},

bewerk(a) {
  const l = S.lijsten[a.id];
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">Bewerken</span>
    <label class="l" for="bNaam">Naam</label><input type="text" id="bNaam" maxlength="40" value="${esc(l.naam)}">
    <table class="tabel" style="margin-top:12px"><thead><tr><th>${K.TALEN[l.taal].naam}</th><th>Nederlands</th><th></th></tr></thead><tbody id="rijen">${l.woorden.map((w, i) => rijHtml(w, i)).join('')}</tbody></table>
    <div class="rij" style="margin-top:8px"><button class="knop klein" data-actie="rijErbij">+ Woord toevoegen</button></div>
    <div class="rij eind" style="margin-top:16px"><button class="knop" data-actie="lijstWeg" data-id="${a.id}" style="color:var(--fout);margin-right:auto">Lijst weggooien</button><button class="knop" data-ga="lijst" data-id="${a.id}">Annuleren</button><button class="knop vol" data-actie="bewerkOpslaan" data-id="${a.id}">Opslaan</button></div>
    </div></div></main>` + VOET();
},

oefen() {
  const o = O; if (!o) return SCHERMEN.home();
  const l = S.lijsten[o.lijst];
  if (o.klaar) return dunneBalk(l.naam, 100) + `<main><div class="wrap">${einde(o, l)}</div></main>`;
  const w = o.rij[o.i], s = standen(o.lijst)[w.id] || K.nieuweStand();
  const pct = Math.round(100 * o.gedaan / Math.max(1, o.doel));
  const vorm = o.vorm, nv = o.nv;
  const vraagTekst = nv ? w.nl : w.vreemd, vraagTaal = nv ? 'nl' : l.taal;
  const stapjes = `<div class="stapjes" aria-label="Stap ${s.stap} van 4">${[1, 2, 3, 4].map(i => `<i class="${s.stap >= i ? 'aan' : ''}"></i>`).join('')}</div>`;
  const spreekKnop = (t, taal) => taal !== 'nl' && kanSpreken(taal) && S.instelling.stem !== false ? `<button class="spreek" data-actie="spreek" data-t="${esc(t)}" data-taal="${taal}" aria-label="Voorlezen">🔊</button>` : '';
  let body = '';
  if (vorm === 'kennismaken') {
    body = `<div class="eyb">Nieuw woord</div><div class="woord"><div class="groot">${mooi(w.vreemd, l.taal)}${spreekKnop(w.vreemd, l.taal)}</div><div class="onder" style="font-size:1.3rem;color:var(--ink)">${esc(w.nl)}</div></div>
      <p class="mid zacht klein">${tipBijWoord(w, l.taal)}</p>
      <button class="knop vol" data-actie="gezien" autofocus>Volgende</button>`;
  } else if (vorm === 'meerkeuze') {
    const kant = nv ? 'vreemd' : 'nl';
    o.opties ||= K.opties(w, l.woorden, kant);
    body = `<div class="eyb">Kies de vertaling</div><div class="woord"><div class="groot">${nv ? esc(w.nl) : mooi(w.vreemd, l.taal)}${nv ? '' : spreekKnop(w.vreemd, l.taal)}</div></div>
      <div class="opties">${o.opties.map((x, i) => `<button class="optie ${o.antwoord ? (x === w[kant] ? 'goed' : x === o.antwoord.gegeven ? 'fout' : '') : ''}" data-actie="kies" data-i="${i}" ${o.antwoord ? 'disabled' : ''}><b>${'ABCD'[i]}</b>${kant === 'vreemd' ? mooi(x, l.taal) : esc(x)}</button>`).join('')}</div>`;
  } else {
    const verwachtTaal = nv ? l.taal : 'nl';
    const verwacht = nv ? w.vreemd : w.nl;
    body = `<div class="eyb">${vorm === 'hint' ? 'Typ het woord, de eerste letter staat er al' : 'Typ de vertaling'}</div>
      <div class="woord"><div class="groot">${nv ? esc(vraagTekst) : mooi(vraagTekst, vraagTaal)}${nv ? '' : spreekKnop(w.vreemd, l.taal)}</div><div class="onder">${nv ? 'in het ' + K.TALEN[l.taal].naam : 'in het Nederlands'}</div></div>
      ${vorm === 'hint' && !o.antwoord ? `<div class="hintregel">${esc(K.hint(verwacht, verwachtTaal))}</div>` : ''}
      <input type="text" class="invoer ${o.antwoord ? o.antwoord.oordeel : ''}" id="antw" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="${verwachtTaal === 'nl' ? 'nl' : l.taal}" ${o.antwoord ? 'readonly' : 'autofocus'} value="${esc(o.antwoord ? o.antwoord.gegeven : '')}" aria-label="Jouw antwoord">
      ${!o.antwoord && nv ? accentKnoppen(l.taal) : ''}
      ${o.antwoord ? '' : `<div class="rij eind"><button class="knop link" data-actie="weetNiet">Weet ik niet</button><button class="knop vol" data-actie="controleer">Controleer</button></div>`}`;
  }
  return dunneBalk(l.naam, pct) + `<main><div class="wrap"><div class="vraag">${stapjes}${body}${o.antwoord ? terugkoppeling(o, w, l) : ''}</div></div></main>`;
},

proefKies(a) {
  const l = S.lijsten[a.id];
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">Proefoverhoring · ${esc(l.naam)}</span><h2>Net als bij je docent</h2>
    <p>Je krijgt de woorden door elkaar. Je ziet pas aan het eind wat goed was, en je krijgt een cijfer.</p>
    <label class="l" for="pRichting">Richting</label><select id="pRichting">
      <option value="nv" ${l.richting !== 'vn' ? 'selected' : ''}>Nederlands → ${K.TALEN[l.taal].naam}</option><option value="vn" ${l.richting === 'vn' ? 'selected' : ''}>${K.TALEN[l.taal].naam} → Nederlands</option></select>
    <label class="l" for="pAantal">Aantal woorden</label><select id="pAantal">
      ${[10, 20, 30].filter(n => n < l.woorden.length).map(n => `<option value="${n}">${n} woorden</option>`).join('')}<option value="${l.woorden.length}" selected>Alle ${l.woorden.length} woorden</option></select>
    <div class="rij eind" style="margin-top:14px"><button class="knop" data-ga="lijst" data-id="${a.id}">Terug</button><button class="knop vol" data-actie="proefStart" data-id="${a.id}">Start</button></div></div></div></main>` + VOET();
},

proef() {
  const o = O, l = S.lijsten[o.lijst];
  if (o.klaar) return dunneBalk('Proefoverhoring', 100) + `<main><div class="wrap">${proefUitslag(o, l)}</div></main>`;
  const w = o.rij[o.i];
  return dunneBalk('Proefoverhoring', Math.round(100 * o.i / o.rij.length)) + `<main><div class="wrap"><div class="vraag">
    <div class="eyb">Woord ${o.i + 1} van ${o.rij.length}</div>
    <div class="woord"><div class="groot">${o.nv ? esc(w.nl) : esc(w.vreemd)}</div><div class="onder">${o.nv ? 'in het ' + K.TALEN[l.taal].naam : 'in het Nederlands'}</div></div>
    <input type="text" class="invoer" id="antw" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" autofocus aria-label="Jouw antwoord">
    ${o.nv ? accentKnoppen(l.taal) : ''}
    <div class="rij eind"><button class="knop vol" data-actie="proefVolgende">${o.i + 1 === o.rij.length ? 'Inleveren' : 'Volgende'}</button></div></div></div></main>`;
},

koppelen() {
  const code = new URLSearchParams(location.search).get('koppel') || '';
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">Ouderaccount</span><h2>Koppel dit apparaat</h2>
    <p>Je ouder of verzorger maakt in het ouderportaal een koppelcode voor Woordjes op Niveau. Vul die hier in.</p>
    <label class="l" for="kcode">Koppelcode</label><input type="text" id="kcode" autocapitalize="characters" autocomplete="off" maxlength="12" placeholder="ABCD-EFGH" value="${esc(code.toUpperCase())}" autofocus>
    <div class="rij eind" style="margin-top:12px"><button class="knop" data-ga="home">Terug</button><button class="knop vol" data-actie="koppel">Koppelen</button></div>
    <p class="klein zacht">Nog geen code? Je ouder maakt die op <a href="${CONFIG.portaal}" target="_blank" rel="noopener">het ouderportaal</a>. Een code werkt één keer en 15 minuten lang.</p></div></div></main>` + VOET();
},

instellingen() {
  const i = S.instelling, g = gezin();
  return banner() + `<main><div class="wrap"><div class="kaart"><span class="eyebrow">Instellingen</span><h2>Hoe streng nakijken?</h2>
    <p class="klein zacht">Stel het in zoals je docent nakijkt.</p>
    <label class="l" for="iAcc">Accent of puntjes vergeten (é, ü, ß)</label><select id="iAcc">
      <option value="half" ${i.accenten === 'half' ? 'selected' : ''}>Bijna goed: nog een keer oefenen</option><option value="fout" ${i.accenten === 'fout' ? 'selected' : ''}>Fout</option><option value="goed" ${i.accenten === 'goed' ? 'selected' : ''}>Goed</option></select>
    <label class="l" for="iLw">Verkeerd lidwoord (der/die/das, le/la)</label><select id="iLw">
      <option value="half" ${i.lidwoord !== 'fout' ? 'selected' : ''}>Bijna goed: nog een keer oefenen</option><option value="fout" ${i.lidwoord === 'fout' ? 'selected' : ''}>Fout</option></select>
    <label class="l" for="iStem">Voorlezen</label><select id="iStem"><option value="1" ${i.stem !== false ? 'selected' : ''}>Aan</option><option value="0" ${i.stem === false ? 'selected' : ''}>Uit</option></select>
    <div class="rij eind" style="margin-top:12px"><button class="knop" data-ga="home">Terug</button><button class="knop vol" data-actie="instBewaar">Bewaren</button></div></div>
    <div class="kaart"><h3>Account</h3>${g ? `<p>Gekoppeld aan het ouderaccount van <b>${esc(g.naam)}</b>.</p><button class="knop klein" data-actie="ontkoppel">Ontkoppel dit apparaat</button>` : `<p>Niet gekoppeld. Je woordjes staan alleen op dit apparaat.</p><button class="knop klein" data-ga="koppelen">Koppelcode invullen</button>`}</div></div></main>` + VOET();
},
};

// ---------------------------------------------------------------------------
// stukjes
// ---------------------------------------------------------------------------
function hoeWerktHet() {
  return `<div class="kaart"><h3>Zo werkt het</h3><ol class="klein" style="padding-left:1.2rem;margin:.5rem 0 0">
    <li><b>Foto maken</b> van je woordenlijst. De app maakt er woordparen van.</li>
    <li><b>Even controleren.</b> Twijfelwoorden staan in het oranje.</li>
    <li><b>Toetsdatum invullen.</b> De app verdeelt de woorden over de dagen tot de toets.</li>
    <li><b>Elke dag een paar minuten.</b> Elk woord gaat van herkennen naar zelf typen. Pas als je het op twee dagen goed weet, is het zeker.</li>
    <li><b>Proefoverhoring</b> zoals je docent het doet, met een cijfer.</li></ol></div>`;
}
function rijHtml(p, i) {
  return `<tr class="${p.twijfel ? 'twijfel' : ''}" data-id="${esc(p.id || '')}"><td><input type="text" value="${esc(p.vreemd)}" aria-label="Woord ${i + 1}, vreemde taal" maxlength="120"></td><td><input type="text" value="${esc(p.nl)}" aria-label="Woord ${i + 1}, Nederlands" maxlength="120"></td><td><button class="weg" data-actie="rijWeg" aria-label="Weghalen">×</button></td></tr>`;
}
function leesRijen() {
  return [...document.querySelectorAll('#rijen tr')].map((tr, i) => {
    const [a, b] = tr.querySelectorAll('input');
    return { id: tr.dataset.id || undefined, vreemd: a.value, nl: b.value, nr: i };
  }).filter(p => p.vreemd.trim() && p.nl.trim()).map((p, i) => K.nieuwWoord(p, i));
}
const ACCENTEN = { de: ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'], fr: ['é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'œ'], es: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'], en: [] };
function accentKnoppen(taal) { const a = ACCENTEN[taal] || []; return a.length ? `<div class="accenten">${a.map(c => `<button type="button" data-actie="teken" data-c="${c}" tabindex="-1">${c}</button>`).join('')}</div>` : ''; }
function tipBijWoord(w, taal) {
  const g = K.geslacht(w.vreemd, taal);
  if (taal === 'de' && g) return g === 'm' ? 'der = mannelijk (blauw)' : g === 'v' ? 'die = vrouwelijk (rood)' : 'das = onzijdig (groen)';
  if ((taal === 'fr' || taal === 'es') && g) return g === 'm' ? 'mannelijk woord (blauw)' : 'vrouwelijk woord (rood)';
  return 'Zeg het woord hardop na. Dat helpt bij het onthouden.';
}
function terugkoppeling(o, w, l) {
  const a = o.antwoord;
  const kop = a.oordeel === 'goed' ? (o.reeks >= 3 ? `Goed! ${o.reeks} op rij.` : 'Goed!') : a.oordeel === 'bijna' ? 'Bijna goed' : 'Niet goed';
  const juist = o.nv ? mooi(w.vreemd, l.taal) : esc(w.nl);
  return `<div class="terug ${a.oordeel}" role="status"><b>${kop}</b>${a.uitleg ? `<div>${esc(a.uitleg)}</div>` : ''}
    ${a.oordeel !== 'goed' || o.vorm === 'meerkeuze' ? `<div class="juist">${o.nv ? '' : esc(w.vreemd) + ' = '}${juist}</div>` : ''}</div>
    <div class="rij eind">${a.oordeel !== 'goed' && o.vorm !== 'meerkeuze' && a.gegeven ? `<button class="knop link" data-actie="tochGoed">Ik had het goed</button>` : ''}<button class="knop vol" data-actie="volgende" autofocus>Volgende</button></div>`;
}
function einde(o, l) {
  const p = K.dagplan(l.woorden, standen(o.lijst), l.toets);
  const lastig = [...new Set(o.fouten)].map(id => l.woorden.find(w => w.id === id)).filter(Boolean);
  return `<div class="feest"><div class="eyb" style="color:var(--geel);font-family:var(--kop);font-weight:700;font-size:.75rem;letter-spacing:.12em">KLAAR VOOR VANDAAG</div>
    <div class="cijfer">${o.goed}/${o.gedaan}</div><p>goed beantwoord. ${p.klaar} van de ${p.totaal} woorden zitten er al zeker in.</p></div>
    <div class="kaart" style="margin-top:14px"><div class="plan">${esc(p.advies)}</div>
    ${lastig.length ? `<h3>Deze woorden waren lastig</h3><ul class="foutlijst">${lastig.map(w => `<li>${mooi(w.vreemd, l.taal)} = ${esc(w.nl)}</li>`).join('')}</ul>` : ''}
    <div class="rij eind" style="margin-top:12px"><button class="knop" data-ga="lijst" data-id="${o.lijst}">Naar de lijst</button><button class="knop vol" data-actie="oefen" data-id="${o.lijst}">Nog een rondje</button></div></div>`;
}
function proefUitslag(o, l) {
  const c = K.cijfer(o.uit.filter(x => x.oordeel === 'goed').length, o.uit.length, o.uit.filter(x => x.oordeel === 'bijna').length);
  const mis = o.uit.filter(x => x.oordeel !== 'goed');
  return `<div class="feest"><div class="eyb" style="color:var(--geel);font-family:var(--kop);font-weight:700;font-size:.75rem;letter-spacing:.12em">JOUW CIJFER</div>
    <div class="cijfer">${String(c).replace('.', ',')}</div><p>${esc(K.oordeelCijfer(c))}</p></div>
    <div class="kaart" style="margin-top:14px">${mis.length ? `<h3>Nog even oefenen (${mis.length})</h3><table class="tabel">${mis.map(x => `<tr><td>${esc(x.vraag)}</td><td><s class="zacht">${esc(x.gegeven || '–')}</s> <b>${o.nv ? mooi(x.juist, l.taal) : esc(x.juist)}</b>${x.uitleg ? `<div class="klein" style="color:var(--bijna)">${esc(x.uitleg)}</div>` : ''}</td></tr>`).join('')}</table>` : '<p><b>Alles goed!</b></p>'}
    <div class="rij eind" style="margin-top:12px"><button class="knop" data-ga="lijst" data-id="${o.lijst}">Naar de lijst</button>${mis.length ? `<button class="knop vol" data-actie="oefenFouten" data-id="${o.lijst}">Oefen deze woorden</button>` : ''}</div></div>`;
}

// ---------------------------------------------------------------------------
// oefenen
// ---------------------------------------------------------------------------
function startOefen(id, alleen) {
  const l = S.lijsten[id], st = standen(id);
  let rij = alleen ? l.woorden.filter(w => alleen.includes(w.id)) : K.sessie(l.woorden, st, { max: 12, nieuw: Math.max(4, K.dagplan(l.woorden, st, l.toets).nieuwVandaag) });
  if (!rij.length) rij = K.hussel(l.woorden).slice(0, 10);          // alles zeker: een herhaalrondje
  O = { soort: 'oefen', lijst: id, rij, i: 0, gedaan: 0, goed: 0, reeks: 0, doel: Math.min(30, rij.length * 3), fouten: [], terug: [], keer: {}, klaar: false };
  kiesVorm(); go('oefen');
}
function kiesVorm() {
  const o = O, l = S.lijsten[o.lijst], w = o.rij[o.i], s = standen(o.lijst)[w.id] || K.nieuweStand();
  o.vorm = K.vorm(s); o.antwoord = null; o.opties = null;
  const r = l.richting || 'beide';
  if (o.vorm === 'meerkeuze') o.nv = false;                       // herkennen: vreemd woord → Nederlands
  else if (o.vorm === 'hint') o.nv = r !== 'vn';
  else o.nv = r === 'nv' ? true : r === 'vn' ? false : (s.goed + s.fout) % 2 === 0;
}
function antwoord(gegeven) {
  const o = O, l = S.lijsten[o.lijst], w = o.rij[o.i];
  let a;
  if (o.vorm === 'meerkeuze') { const kant = o.nv ? 'vreemd' : 'nl'; a = { oordeel: gegeven === w[kant] ? 'goed' : 'fout', uitleg: '', gegeven }; }
  else { const r = K.nakijken(gegeven, o.nv ? w.vreemd : w.nl, o.nv ? l.taal : 'nl', S.instelling); a = Object.assign(r, { gegeven }); }
  o.antwoord = a;
  verwerkAntwoord(a.oordeel);
  render();
  if (a.oordeel === 'goed' && o.nv && S.instelling.stem !== false) spreek(w.vreemd, l.taal);
}
function verwerkAntwoord(oordeel, herzien = false) {
  const o = O, w = o.rij[o.i], st = standen(o.lijst);
  if (herzien) { st[w.id] = o.vorige; o.goed--; o.fouten = o.fouten.filter(x => x !== w.id); o.terug.pop(); }
  o.vorige = st[w.id] || K.nieuweStand();
  st[w.id] = K.verwerk(st[w.id], oordeel);
  if (!herzien) o.gedaan++;
  if (oordeel === 'goed') { o.goed++; o.reeks++; } else { o.reeks = 0; o.fouten.push(w.id); }
  if (oordeel !== 'goed') o.terug.push(w);                         // komt deze sessie nog een keer
  else if (!herzien && st[w.id].stap < 3 && (o.keer[w.id] = (o.keer[w.id] || 0) + 1) < 3) o.rij.push(w);   // in één sessie: herkennen → hint → typen
  K.telOefening(S, oordeel === 'goed');
  S.lijsten[o.lijst].gebruikt = Date.now();
  opslaan(false);
}
function volgende() {
  const o = O;
  o.i++;
  // fout beantwoorde woorden komen terug na 3 andere woorden
  if (o.terug.length && (o.i >= o.rij.length || o.i % 4 === 0)) { const w = o.terug.shift(); o.rij.splice(Math.min(o.i, o.rij.length), 0, w); }
  if (o.i >= o.rij.length || o.gedaan >= o.doel) { o.klaar = true; S.week[K.weekCode()] && (S.week[K.weekCode()].sessies = (S.week[K.weekCode()].sessies || 0) + 1); opslaan(); render(); return; }
  kiesVorm(); render();
}

// ---------------------------------------------------------------------------
// acties
// ---------------------------------------------------------------------------
const ACTIES = {
  nieuw: () => go('nieuw'),
  plakken() { const a = leesNieuw(); if (a) go('plakken', a); },
  plakKlaar() {
    const t = $('#plak').value;
    let { paren } = K.leesTekst(t);
    if (K.nlKolomLinks(paren)) paren = K.leesTekst(t, { nlLinks: true }).paren;
    go('controleren', Object.assign({}, arg, { paren }));
  },
  rijErbij() { const tb = $('#rijen'); tb.insertAdjacentHTML('beforeend', rijHtml({ vreemd: '', nl: '' }, tb.children.length)); tb.lastElementChild.querySelector('input').focus(); },
  rijWeg(el) { el.closest('tr').remove(); },
  omdraaien() { for (const tr of document.querySelectorAll('#rijen tr')) { const [a, b] = tr.querySelectorAll('input'); [a.value, b.value] = [b.value, a.value]; } },
  lijstOpslaan() {
    const woorden = leesRijen();
    if (woorden.length < 2) { melding('Een lijst heeft minstens 2 woorden.'); return; }
    if (woorden.length > 300) { melding('Een lijst kan hooguit 300 woorden hebben. Verdeel hem in twee lijsten.'); return; }
    const id = 'l' + K.woordId();
    S.lijsten[id] = { u: Date.now(), naam: arg.naam, taal: arg.taal, toets: arg.toets || '', richting: 'beide', woorden, gemaakt: Date.now() };
    S.instelling = Object.assign({}, S.instelling, { u: Date.now(), laatsteTaal: arg.taal });
    opslaan(); melding(`${woorden.length} woorden bewaard.`); go('lijst', { id });
  },
  oefen: el => startOefen(el.dataset.id),
  gezien() {
    const w = O.rij[O.i], st = standen(O.lijst);
    st[w.id] = K.verwerk(st[w.id], 'gezien'); opslaan(false);
    O.rij.push(w);                                                 // nieuw woord komt in deze sessie terug als meerkeuze
    volgende();
  },
  kies(el) { if (O.antwoord) return; antwoord(O.opties[+el.dataset.i]); },
  controleer() { const v = $('#antw').value; if (!v.trim()) { melding('Typ eerst een antwoord, of tik op Weet ik niet.'); return; } antwoord(v); },
  weetNiet: () => antwoord(''),
  tochGoed() { verwerkAntwoord('goed', true); O.antwoord = Object.assign(O.antwoord, { oordeel: 'goed', uitleg: '' }); volgende(); },
  volgende: () => volgende(),
  teken(el) { const i = $('#antw'); if (!i || i.readOnly) return; const s = i.selectionStart ?? i.value.length, e = i.selectionEnd ?? s; i.value = i.value.slice(0, s) + el.dataset.c + i.value.slice(e); i.focus(); i.setSelectionRange(s + 1, s + 1); },
  spreek: el => spreek(el.dataset.t, el.dataset.taal),
  stoppen() { const id = O && O.lijst; O = null; id ? go('lijst', { id }) : go('home'); },
  proefKies: el => go('proefKies', { id: el.dataset.id }),
  proefStart(el) {
    const id = el.dataset.id, l = S.lijsten[id];
    O = { soort: 'proef', lijst: id, nv: $('#pRichting').value === 'nv', rij: K.hussel(l.woorden).slice(0, +$('#pAantal').value), i: 0, uit: [], klaar: false };
    go('proef');
  },
  proefVolgende() {
    const o = O, l = S.lijsten[o.lijst], w = o.rij[o.i], g = $('#antw').value;
    const r = K.nakijken(g, o.nv ? w.vreemd : w.nl, o.nv ? l.taal : 'nl', S.instelling);
    o.uit.push({ id: w.id, vraag: o.nv ? w.nl : w.vreemd, juist: o.nv ? w.vreemd : w.nl, gegeven: g, oordeel: r.oordeel, uitleg: r.oordeel === 'bijna' ? r.uitleg : '' });
    o.i++;
    if (o.i >= o.rij.length) {
      o.klaar = true;
      const c = K.cijfer(o.uit.filter(x => x.oordeel === 'goed').length, o.uit.length, o.uit.filter(x => x.oordeel === 'bijna').length);
      S.proef = S.proef.concat({ eid: 'p' + K.woordId(), tijd: Date.now(), lijst: o.lijst, cijfer: c, n: o.uit.length, richting: o.nv ? 'nv' : 'vn' }).slice(-60);
      const st = standen(o.lijst);
      for (const x of o.uit) { if (x.oordeel === 'fout') st[x.id] = K.verwerk(st[x.id], 'fout'); K.telOefening(S, x.oordeel === 'goed'); }
      opslaan();
    }
    render();
  },
  oefenFouten(el) { const ids = O.uit.filter(x => x.oordeel !== 'goed').map(x => x.id); startOefen(el.dataset.id, ids); },
  bewerk: el => go('bewerk', { id: el.dataset.id }),
  bewerkOpslaan(el) {
    const id = el.dataset.id, l = S.lijsten[id], woorden = leesRijen();
    if (woorden.length < 2) { melding('Een lijst heeft minstens 2 woorden.'); return; }
    S.lijsten[id] = Object.assign({}, l, { u: Date.now(), naam: $('#bNaam').value.trim().slice(0, 40) || l.naam, woorden });
    opslaan(); go('lijst', { id });
  },
  lijstWeg(el) {
    if (!confirm('Deze lijst en alle oefenresultaten weggooien?')) return;
    const id = el.dataset.id; S.lijsten[id] = { u: Date.now(), weg: true, naam: '', taal: 'en', woorden: [] }; delete S.standen[id];
    opslaan(); go('home');
  },
  lijstInst(el) {
    const id = el.dataset.id;
    S.lijsten[id] = Object.assign({}, S.lijsten[id], { u: Date.now(), toets: $('#lToets').value || '', richting: $('#lRichting').value });
    opslaan(); melding('Bewaard.'); go('lijst', { id });
  },
  async koppel(el) {
    const code = $('#kcode').value.trim();
    if (code.replace(/[^A-Za-z0-9]/g, '').length !== 8) { melding('Een koppelcode heeft 8 tekens, bijvoorbeeld ABCD-EFGH.'); return; }
    el.disabled = true; el.textContent = 'Bezig…';
    try {
      const { gezin: g, staat } = await koppel(code);
      if (staat) S = Object.assign(K.nieuweStaat(), K.voegSamen(S, staat));
      bewaar(S); try { history.replaceState(null, '', location.pathname); } catch (e) { /* leeg */ }
      melding('Welkom, ' + g.naam + '!'); go('home'); planSync(500);
    } catch (e) { el.disabled = false; el.textContent = 'Koppelen'; melding(e.message, 6000); }
  },
  ontkoppel() { if (!confirm('Dit apparaat ontkoppelen? Je woordjes blijven op dit apparaat staan.')) return; zetGezin(null); go('home'); },
  instBewaar() {
    S.instelling = Object.assign({}, S.instelling, { u: Date.now(), accenten: $('#iAcc').value, lidwoord: $('#iLw').value, stem: $('#iStem').value === '1' });
    opslaan(); melding('Bewaard.'); go('home');
  },
};
function leesNieuw() {
  const naam = $('#naam').value.trim().slice(0, 40) || 'Woordenlijst ' + new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  return { taal: $('#taal').value, naam, toets: $('#toets').value || '' };
}
async function fotoGekozen(bestand) {
  const a = leesNieuw();
  let foto;
  try { foto = await verklein(bestand); } catch (e) { melding(e.message, 6000); return; }
  const viaAI = !!gezin() && heeftToegang();
  go('lezen', Object.assign({}, a, { foto, via: viaAI ? 'ai' : 'browser' }));
  let paren = [], meld = '';
  try {
    if (viaAI) {
      try { paren = (await leesViaServer(foto, a.taal)).paren; }
      catch (e) { meld = 'De slimme tekstherkenning lukte even niet (' + e.message + '). Je telefoon heeft de foto zelf gelezen; controleer extra goed.'; paren = (await leesInBrowser(foto, a.taal, p => { const x = $('#leesStand'); if (x) x.textContent = 'Je telefoon leest de tekst… ' + Math.round(p * 100) + '%'; })).paren; }
    } else {
      paren = (await leesInBrowser(foto, a.taal, p => { const x = $('#leesStand'); if (x) x.textContent = 'Je telefoon leest de tekst… ' + Math.round(p * 100) + '%'; })).paren;
      meld = paren.length ? 'Je telefoon heeft de foto gelezen. Dat gaat niet altijd foutloos: controleer de woorden goed.' : '';
    }
  } catch (e) { meld = e.message; }
  if (scherm === 'lezen') go('controleren', Object.assign({}, a, { foto, paren, melding: meld }));
}

// klikken en toetsen
document.addEventListener('click', e => {
  const ga = e.target.closest('[data-ga]');
  if (ga) { e.preventDefault(); if (ga.dataset.ga === 'home') O = null; go(ga.dataset.ga, ga.dataset.id ? { id: ga.dataset.id } : {}); return; }
  const el = e.target.closest('[data-actie]');
  if (el && ACTIES[el.dataset.actie]) { e.preventDefault(); ACTIES[el.dataset.actie](el); }
});
document.addEventListener('change', e => { if ((e.target.id === 'camera' || e.target.id === 'kies') && e.target.files[0]) fotoGekozen(e.target.files[0]); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  if (scherm === 'oefen' && O && !O.klaar) {
    if (O.antwoord) { e.preventDefault(); volgende(); }
    else if (e.target.id === 'antw') { e.preventDefault(); ACTIES.controleer(); }
  } else if (scherm === 'proef' && O && !O.klaar && e.target.id === 'antw') { e.preventDefault(); ACTIES.proefVolgende(); }
  else if (scherm === 'koppelen' && e.target.id === 'kcode') { e.preventDefault(); ACTIES.koppel($('[data-actie=koppel]')); }
  else if (scherm === 'controleren' && e.target.tagName === 'INPUT') { e.preventDefault(); const ins = [...document.querySelectorAll('#rijen input')]; const n = ins[ins.indexOf(e.target) + 1]; if (n) n.focus(); else ACTIES.rijErbij(); }
});
// meerkeuze met toetsen 1-4 of A-D
document.addEventListener('keydown', e => {
  if (scherm !== 'oefen' || !O || O.vorm !== 'meerkeuze' || O.antwoord) return;
  const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
  if (i >= 0 && O.opties[i] != null) ACTIES.kies({ dataset: { i } });
});
const NA = {
  oefen() { if (O && O.vorm === 'kennismaken' && !O.klaar && S.instelling.stem !== false) { const w = O.rij[O.i]; spreek(w.vreemd, S.lijsten[O.lijst].taal); } },
};
window.addEventListener('online', () => planSync(500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') planSync(800); });

// start
if (new URLSearchParams(location.search).get('koppel') && !gezin()) go('koppelen'); else go('home');
planSync(1200);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__won = { get S() { return S; }, K };                     // voor de browsertest
