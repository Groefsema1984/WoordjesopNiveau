// Woordjes op Niveau · kern: woordenlijsten lezen, nakijken, slim herhalen en dagplanning
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Gewone JavaScript zonder afhankelijkheden: draait in de browser en in de tests (Node).

export const TALEN = {
  en: { naam: 'Engels', stem: 'en-GB', vlag: 'EN' },
  de: { naam: 'Duits', stem: 'de-DE', vlag: 'DE' },
  fr: { naam: 'Frans', stem: 'fr-FR', vlag: 'FR' },
  es: { naam: 'Spaans', stem: 'es-ES', vlag: 'ES' },
};
export const DAG = 864e5;

// ---------------------------------------------------------------------------
// 1. Tekst naar woordparen
// ---------------------------------------------------------------------------
// Scheidingstekens tussen woord en vertaling, in volgorde van voorkeur.
const SCHEIDERS = [/\t+/, /\s+[=]\s+|=/, /\s+[–—-]\s+/, /\s*:\s+/, /\s{3,}/, /\s*;\s*/];

// Een regel als "1. der Hund, -e  –  de hond" → { vreemd: 'der Hund, -e', nl: 'de hond' }
export function splitsRegel(regel) {
  let r = String(regel || '').replace(/ /g, ' ').replace(/^\s*(\d{1,3}[.)]|[•·*▪◦-])\s+/, '').trim();
  if (!r) return null;
  for (const s of SCHEIDERS) {
    const m = r.split(s);
    if (m.length >= 2) {
      const links = m[0].trim(), rechts = m.slice(1).join(' ').trim();
      if (links && rechts) return { vreemd: links, nl: rechts };
    }
  }
  return null;
}

// Hele tekst (geplakt of door de tekstherkenning gelezen). `nlLinks`: staat het Nederlands in de linkerkolom?
export function leesTekst(tekst, { nlLinks = false } = {}) {
  const paren = [], overgeslagen = [];
  for (const regel of String(tekst || '').split(/\r?\n/)) {
    if (!regel.trim()) continue;
    const p = splitsRegel(regel);
    if (!p) { overgeslagen.push(regel.trim()); continue; }
    paren.push(nlLinks ? { vreemd: p.nl, nl: p.vreemd } : p);
  }
  return { paren: paren.map((p, i) => nieuwWoord(p, i)), overgeslagen };
}

// Raadt welke kolom Nederlands is, aan veelvoorkomende Nederlandse woordjes.
const NL_TEKENS = /\b(de|het|een|zijn|hebben|worden|van|naar|met|voor|niet|ook|je|ik|wij|jullie|zij|uit|op|aan|bij)\b|ij\b|ijk|sch|oe|ui|aa|ee|oo/gi;
export function nlKolomLinks(paren) {
  let l = 0, r = 0;
  for (const p of paren) { l += (p.vreemd.match(NL_TEKENS) || []).length; r += (p.nl.match(NL_TEKENS) || []).length; }
  return l > r * 1.4 && l >= 3;
}

let teller = 0;
export function woordId() { teller = (teller + 1) % 1e6; return Date.now().toString(36) + teller.toString(36) + Math.random().toString(36).slice(2, 5); }
export function nieuwWoord(p, i = 0) {
  return { id: p.id || woordId(), vreemd: schoon(p.vreemd), nl: schoon(p.nl), twijfel: !!p.twijfel, nr: i };
}
function schoon(t) { return String(t || '').replace(/\s+/g, ' ').replace(/^[\s,;.]+|[\s,;]+$/g, '').trim().slice(0, 120); }

// ---------------------------------------------------------------------------
// 2. Nakijken
// ---------------------------------------------------------------------------
const LIDWOORDEN = {
  de: ['der', 'die', 'das'],
  fr: ['le', 'la', "l'", 'les', 'un', 'une'],
  en: ['the', 'a', 'an'],
  es: ['el', 'la', 'los', 'las', 'un', 'una'],
  nl: ['de', 'het', 'een'],
};
export function zonderAccenten(t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae'); }
function gelijkTekens(t) { return t.replace(/[’‘`´]/g, "'").replace(/[“”„]/g, '"').replace(/\s+/g, ' ').trim(); }
// alles wat voor nakijken niet telt: leestekens aan het eind, dubbele spaties, "to " bij Engelse werkwoorden, meervoudsuitgang na komma
function kaal(t, taal) {
  let s = gelijkTekens(t).toLowerCase().replace(/[.!?;]+$/, '').trim();
  s = s.replace(/,\s*(-|¨)\S*$/, '').trim();                  // "der Hund, -e" → "der hund"
  if (taal === 'en') s = s.replace(/^to\s+/, '');
  if (taal === 'nl') s = s.replace(/^(te)\s+/, '');
  return s;
}
function zonderLidwoord(s, taal) {
  const lw = LIDWOORDEN[taal] || [];
  for (const l of lw) {
    if (l.endsWith("'") && s.startsWith(l)) return { lw: l, rest: s.slice(l.length).trim() };
    if (s.startsWith(l + ' ')) return { lw: l, rest: s.slice(l.length + 1).trim() };
  }
  return { lw: '', rest: s };
}
// "(sich) freuen" → ["sich freuen", "freuen"]; "big / large" → ["big", "large"]
export function varianten(verwacht) {
  const delen = String(verwacht || '').split(/\s*[\/;]\s*|\s*,\s+(?![-¨])/).map(x => x.trim()).filter(Boolean);
  const uit = [];
  for (const d of delen.length ? delen : [String(verwacht || '')]) {
    if (/\(.*\)/.test(d)) {
      uit.push(d.replace(/[()]/g, '').replace(/\s+/g, ' ').trim());
      uit.push(d.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim());
    } else uit.push(d);
  }
  return [...new Set(uit.filter(Boolean))];
}
export function afstand(a, b) {                                   // Levenshtein, klein en snel genoeg voor woordjes
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const w = [i];
    for (let j = 1; j <= b.length; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    v = w;
  }
  return v[b.length];
}

// Kijkt één antwoord na. taal = taal van het VERWACHTE antwoord ('nl' als de leerling naar het Nederlands vertaalt).
// streng: { accenten: 'half'|'fout'|'goed', lidwoord: 'half'|'fout', hoofdletters: true|false }
// Uitkomst: { oordeel: 'goed'|'bijna'|'fout', reden, uitleg, juist }
export function nakijken(antwoord, verwacht, taal, streng = {}) {
  const st = Object.assign({ accenten: 'half', lidwoord: 'half', hoofdletters: true }, streng);
  const ruw = gelijkTekens(String(antwoord || ''));
  const juist = String(verwacht || '');
  if (!ruw) return { oordeel: 'fout', reden: 'leeg', uitleg: 'Je hebt niets ingevuld.', juist };
  let beste = null;
  for (const v of varianten(juist)) {
    const u = vergelijk(ruw, v, taal, st);
    if (!beste || rang(u.oordeel) > rang(beste.oordeel)) beste = u;
    if (beste.oordeel === 'goed') break;
  }
  return Object.assign(beste, { juist });
}
function rang(o) { return o === 'goed' ? 2 : o === 'bijna' ? 1 : 0; }
const GOED = { oordeel: 'goed', reden: '', uitleg: '' };
function vergelijk(ruw, v, taal, st) {
  const a = kaal(ruw, taal), b = kaal(v, taal);
  if (a === b) return hoofdletterCheck(ruw, v, taal, st);
  // lidwoord
  const A = zonderLidwoord(a, taal), B = zonderLidwoord(b, taal);
  if (A.rest === B.rest || zonderAccenten(A.rest) === zonderAccenten(B.rest)) {
    if (!B.lw) return GOED;                                        // lijst had geen lidwoord: extra lidwoord mag
    if (taal === 'nl' || taal === 'en') return GOED;               // de/het en the/a tellen niet mee
    if (A.lw === B.lw && A.rest !== B.rest) return accentOordeel(st, taal);
    const wat = A.lw ? `Het lidwoord is "${B.lw}", niet "${A.lw}".` : `Vergeet het lidwoord niet: "${B.lw}".`;
    return { oordeel: st.lidwoord === 'fout' ? 'fout' : 'bijna', reden: 'lidwoord', uitleg: wat + (taal === 'de' ? ' ' + geslachtTip(B.lw) : '') };
  }
  // accenten, ß
  if (zonderAccenten(a) === zonderAccenten(b)) return accentOordeel(st, taal);
  // tikfout: 1 letter verschil bij woorden vanaf 6 letters
  if (b.length >= 6 && afstand(zonderAccenten(a), zonderAccenten(b)) === 1) return { oordeel: 'bijna', reden: 'tikfout', uitleg: 'Bijna: er is één letter anders.' };
  return { oordeel: 'fout', reden: 'anders', uitleg: '' };
}
function accentOordeel(st, taal) {
  const tekst = taal === 'de' ? 'Let op de puntjes of de ß.' : 'Let op het accent.';
  if (st.accenten === 'goed') return GOED;
  return { oordeel: st.accenten === 'fout' ? 'fout' : 'bijna', reden: 'accent', uitleg: tekst };
}
function hoofdletterCheck(ruw, v, taal, st) {
  if (taal !== 'de' || !st.hoofdletters) return GOED;
  // Duits: zelfstandig naamwoord (met lidwoord in de lijst) met een hoofdletter
  const B = zonderLidwoord(gelijkTekens(v), 'de'), A = zonderLidwoord(gelijkTekens(ruw), 'de');
  const lijstLw = (LIDWOORDEN.de).includes(B.lw.toLowerCase());
  if (lijstLw && /^[A-ZÄÖÜ]/.test(B.rest) && /^[a-zäöüß]/.test(A.rest)) return { oordeel: 'bijna', reden: 'hoofdletter', uitleg: 'In het Duits krijgt een zelfstandig naamwoord altijd een hoofdletter.' };
  return GOED;
}
function geslachtTip(lw) { return lw === 'der' ? '(der = mannelijk, blauw)' : lw === 'die' ? '(die = vrouwelijk, rood)' : lw === 'das' ? '(das = onzijdig, groen)' : ''; }
export function geslacht(vreemd, taal) {
  const s = String(vreemd || '').trim().toLowerCase();
  if (taal === 'de') { if (s.startsWith('der ')) return 'm'; if (s.startsWith('die ')) return 'v'; if (s.startsWith('das ')) return 'o'; }
  if (taal === 'fr') { if (s.startsWith('le ') || s.startsWith('un ')) return 'm'; if (s.startsWith('la ') || s.startsWith('une ')) return 'v'; }
  if (taal === 'es') { if (s.startsWith('el ') || s.startsWith('un ')) return 'm'; if (s.startsWith('la ') || s.startsWith('una ')) return 'v'; }
  return '';
}

// ---------------------------------------------------------------------------
// 3. Slim herhalen: elk woord doorloopt vijf stapjes
// ---------------------------------------------------------------------------
//   0 nieuw → 1 herkennen (meerkeuze) → 2 met hint → 3 zelf typen → 4 zeker
// Stap 3 → 4 pas na goed op twee verschillende dagen. Fout = een stap terug, en het woord komt snel terug.
export const STAPPEN = ['Nieuw', 'Herkennen', 'Met hint', 'Zelf typen', 'Zeker'];
export const WACHT = [0, 0, 0, 1, 2, 4, 8].map(d => d * DAG);  // dagen tot het volgende moment, per keer zeker goed

export function nieuweStand() { return { stap: 0, goed: 0, fout: 0, dagen: [], volgende: 0, laatst: 0, reeks: 0, u: 0 }; }
export function dagNr(t) {                                       // dagnummer in Nederlandse tijd (voor "goed op twee dagen")
  const d = new Date(t);
  const s = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return Math.round(Date.parse(s + 'T00:00:00Z') / DAG);
}
export function vorm(stand, richting) {
  // oefenvorm bij de stap; richting 'nv' = Nederlands → vreemde taal (moeilijkst), 'vn' = vreemde taal → Nederlands
  const s = stand ? stand.stap : 0;
  if (s === 0) return 'kennismaken';
  if (s === 1) return 'meerkeuze';
  if (s === 2) return 'hint';
  return 'typen';
}
// verwerkt een antwoord; geeft een NIEUWE stand terug
export function verwerk(stand, oordeel, nu = Date.now()) {
  const s = Object.assign(nieuweStand(), stand || {});
  const dag = dagNr(nu);
  s.laatst = nu; s.u = nu;
  if (oordeel === 'gezien') { s.stap = Math.max(s.stap, 1); s.volgende = nu; return s; }
  if (oordeel === 'goed') {
    s.goed++; s.reeks++;
    if (s.stap < 3) s.stap++;
    else {
      if (!s.dagen.includes(dag)) s.dagen = s.dagen.concat(dag).slice(-6);
      if (s.stap === 3 && s.dagen.length >= 2) s.stap = 4;
    }
    const keer = Math.min(WACHT.length - 1, s.stap >= 3 ? 2 + s.dagen.length : s.stap);
    s.volgende = s.stap < 3 ? nu + 60e3 : nu + Math.max(WACHT[keer], DAG * 0.6);
  } else if (oordeel === 'bijna') {
    s.reeks = 0; s.volgende = nu + 30e3;                            // nog een keer in deze sessie, geen stap terug
  } else {
    s.fout++; s.reeks = 0;
    s.stap = Math.max(1, s.stap - 1);
    if (s.stap < 4) s.dagen = s.dagen.slice(-1);
    s.volgende = nu + 20e3;
  }
  return s;
}
export function zeker(stand) { return !!stand && stand.stap >= 4; }

// Bouwt een oefensessie: eerst woorden die terug moeten komen, dan nieuwe (hooguit `nieuw` stuks).
export function sessie(woorden, standen, { nu = Date.now(), max = 12, nieuw = 6 } = {}) {
  const st = id => standen[id] || nieuweStand();
  const bezig = woorden.filter(w => st(w.id).stap > 0 && st(w.id).stap < 4).sort((a, b) => st(a.id).volgende - st(b.id).volgende);
  const toeDue = bezig.filter(w => st(w.id).volgende <= nu);
  const later = bezig.filter(w => st(w.id).volgende > nu);
  const herhaalZeker = woorden.filter(w => st(w.id).stap >= 4 && st(w.id).volgende <= nu);
  const nieuwe = woorden.filter(w => st(w.id).stap === 0).slice(0, nieuw);
  const lijst = [...toeDue, ...herhaalZeker, ...nieuwe, ...later];
  return lijst.slice(0, max);
}

// ---------------------------------------------------------------------------
// 4. Dagplan richting de toets
// ---------------------------------------------------------------------------
// Alle nieuwe woorden uiterlijk 2 dagen voor de toets gezien; de laatste dag is voor de proefoverhoring.
export function dagplan(woorden, standen, toets, nu = Date.now()) {
  const st = id => standen[id] || nieuweStand();
  const totaal = woorden.length;
  const nieuwOver = woorden.filter(w => st(w.id).stap === 0).length;
  const bezig = woorden.filter(w => st(w.id).stap > 0 && st(w.id).stap < 4).length;
  const klaar = totaal - nieuwOver - bezig;
  const vandaag = dagNr(nu);
  const toetsDag = toets ? dagNr(Date.parse(toets + 'T12:00:00Z')) : null;
  const dagenTot = toetsDag == null ? null : toetsDag - vandaag;
  let nieuwVandaag;
  if (dagenTot == null) nieuwVandaag = Math.min(nieuwOver, 10);
  else if (dagenTot <= 2) nieuwVandaag = nieuwOver;
  else nieuwVandaag = Math.min(nieuwOver, Math.ceil(nieuwOver / Math.max(1, dagenTot - 2)));
  nieuwVandaag = Math.max(nieuwVandaag, Math.min(nieuwOver, 4));
  const herhaal = woorden.filter(w => { const s = st(w.id); return s.stap > 0 && s.volgende <= nu + DAG / 2; }).length;
  const minuten = Math.max(nieuwVandaag + herhaal ? 3 : 0, Math.round((nieuwVandaag * 3 + herhaal * 1.5) * 8 / 60));
  let advies;
  if (dagenTot == null) advies = 'Kies een toetsdatum, dan plant de app het oefenen voor je.';
  else if (dagenTot < 0) advies = 'De toets is geweest. Je kunt de lijst bewaren of weggooien.';
  else if (dagenTot === 0) advies = 'Vandaag is de toets. Doe nog één proefoverhoring en je bent er klaar voor.';
  else if (dagenTot === 1) advies = 'Morgen is de toets. Oefen de laatste woorden en doe daarna een proefoverhoring.';
  else advies = `Nog ${dagenTot} dagen tot de toets. Vandaag ${nieuwVandaag ? nieuwVandaag + ' nieuwe woorden' : 'geen nieuwe woorden'}${herhaal ? ' en ' + herhaal + ' herhalen' : ''}.`;
  return { totaal, nieuwOver, bezig, klaar, nieuwVandaag, herhaal, minuten, dagenTot, advies, procent: totaal ? Math.round(100 * klaar / totaal) : 0 };
}

// ---------------------------------------------------------------------------
// 5. Meerkeuze, hint en proefoverhoring
// ---------------------------------------------------------------------------
export function hussel(a, rnd = Math.random) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
// vier opties uit dezelfde lijst; liefst met hetzelfde lidwoord/lengte zodat raden niet helpt
export function opties(woord, woorden, kant, rnd = Math.random) {
  const juist = woord[kant];
  const anderen = woorden.filter(w => w.id !== woord.id && w[kant].toLowerCase() !== juist.toLowerCase());
  const score = w => Math.abs(w[kant].length - juist.length) + (w[kant].split(' ')[0] === juist.split(' ')[0] ? -3 : 0) + rnd() * 4;
  const gekozen = anderen.sort((a, b) => score(a) - score(b)).slice(0, 3).map(w => w[kant]);
  return hussel([juist, ...new Set(gekozen)], rnd);
}
// hint: lidwoord + eerste letter(s), de rest als puntjes: "der H _ _ _"
export function hint(verwacht, taal) {
  const v = varianten(verwacht)[0] || '';
  const { lw, rest } = zonderLidwoord(v.toLowerCase(), taal === 'nl' ? 'nl' : taal);
  const echt = lw ? v.slice(v.length - rest.length) : v;
  const n = echt.length > 7 ? 2 : 1;
  const voor = lw ? v.slice(0, v.length - rest.length) : '';
  return voor + echt.slice(0, n) + echt.slice(n).replace(/[^\s'-]/g, '·');
}
export function cijfer(goed, totaal, half = 0) {
  if (!totaal) return null;
  const p = (goed + half / 2) / totaal;
  return Math.max(1, Math.round((1 + 9 * p) * 10) / 10);
}
export function oordeelCijfer(c) {
  if (c == null) return '';
  if (c >= 8) return 'Klaar voor de toets!';
  if (c >= 7) return 'Bijna klaar. Oefen de woorden hieronder nog even.';
  if (c >= 5.5) return 'Voldoende, maar er gaat nog te veel mis. Oefen nog een rondje.';
  return 'Nog niet klaar. Oefen eerst verder en probeer het morgen nog eens.';
}

// ---------------------------------------------------------------------------
// 6. Opslag: één staat per kind, samen te voegen tussen apparaten
// ---------------------------------------------------------------------------
// Vorm (zelfde samenvoegregels als de ouderomgeving: objecten met `u` → nieuwste wint):
//   { v: 1, upd, lijsten: { id: { u, naam, taal, toets, richting, woorden: [...], weg } }, standen: { lijstId: { woordId: stand } },
//     week: { 'JJJJ-Www': { aantal, goed, sessies } }, dag: { 'JJJJ-MM-DD': minuten }, proef: [ { eid, tijd, lijst, cijfer, n } ], instelling: { u, ... } }
export function nieuweStaat() { return { v: 1, upd: 0, lijsten: {}, standen: {}, week: {}, dag: {}, proef: [], instelling: { u: 0, accenten: 'half', lidwoord: 'half', stem: true } }; }
export function weekCode(t = Date.now()) {
  const d = new Date(dagNr(t) * DAG); const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);
  const jaar = d.getUTCFullYear(), eerste = new Date(Date.UTC(jaar, 0, 4));
  const wk = 1 + Math.round(((d - eerste) / DAG - 3 + ((eerste.getUTCDay() + 6) % 7)) / 7);
  return `${jaar}-W${String(wk).padStart(2, '0')}`;
}
export function datumCode(t = Date.now()) { return new Date(dagNr(t) * DAG).toISOString().slice(0, 10); }
export function telOefening(staat, goedOfNiet, nu = Date.now()) {
  const w = weekCode(nu), d = datumCode(nu);
  const wk = staat.week[w] || { aantal: 0, goed: 0, sessies: 0 };
  staat.week[w] = { aantal: wk.aantal + 1, goed: wk.goed + (goedOfNiet ? 1 : 0), sessies: wk.sessies };
  staat.dag[d] = (staat.dag[d] || 0) + 1;
}
// eenvoudige samenvoeging (zelfde regels als platform/regels.js merge)
export function voegSamen(a, b) {
  if (a == null) return b; if (b == null) return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    const ab = a.concat(b);
    if (ab.every(x => x && typeof x === 'object' && x.eid)) { const s = new Set(), u = []; for (const x of ab) if (!s.has(x.eid)) { s.add(x.eid); u.push(x); } return u.sort((x, y) => (x.tijd || 0) - (y.tijd || 0)); }
    return b;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    if ('u' in a || 'u' in b) return (a.u || 0) > (b.u || 0) ? a : b;
    const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = voegSamen(a[k], b[k]); return o;
  }
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  return b;
}
// Samenvatting voor het ouderportaal en het beginscherm
export function samenvatting(staat, nu = Date.now()) {
  const wk = staat.week[weekCode(nu)] || { aantal: 0, goed: 0 };
  const dagenDezeWeek = Object.keys(staat.dag).filter(d => weekCode(Date.parse(d + 'T12:00:00Z')) === weekCode(nu)).length;
  const lijsten = Object.entries(staat.lijsten).filter(([, l]) => !l.weg).map(([id, l]) => {
    const p = dagplan(l.woorden, staat.standen[id] || {}, l.toets, nu);
    return { id, naam: l.naam, taal: l.taal, toets: l.toets, woorden: p.totaal, zeker: p.klaar, procent: p.procent };
  });
  const laatsteProef = staat.proef.slice(-1)[0] || null;
  return { dezeWeek: { oefeningen: wk.aantal, goed: wk.goed, dagen: dagenDezeWeek }, lijsten, laatsteProef };
}
