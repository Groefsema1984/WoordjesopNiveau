// Tests van de kern (node tests/kerntest.mjs)
import * as K from '../js/kern.js';

let n = 0, fout = 0;
function is(a, b, wat) { n++; const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { fout++; console.log('FOUT', wat, '\n  kreeg   ', JSON.stringify(a), '\n  verwacht', JSON.stringify(b)); } }
const oordeel = (a, v, t, s) => K.nakijken(a, v, t, s).oordeel;

// --- regels splitsen
is(K.splitsRegel('der Hund, -e – de hond'), { vreemd: 'der Hund, -e', nl: 'de hond' }, 'streepje');
is(K.splitsRegel('1. la maison = het huis'), { vreemd: 'la maison', nl: 'het huis' }, 'is-teken + nummer');
is(K.splitsRegel('to walk\tlopen'), { vreemd: 'to walk', nl: 'lopen' }, 'tab');
is(K.splitsRegel('beautiful     mooi'), { vreemd: 'beautiful', nl: 'mooi' }, 'spaties');
is(K.splitsRegel('le chat: de kat'), { vreemd: 'le chat', nl: 'de kat' }, 'dubbele punt');
is(K.splitsRegel('well-known - bekend'), { vreemd: 'well-known', nl: 'bekend' }, 'koppelteken in woord blijft');
is(K.splitsRegel('Hoofdstuk 3'), null, 'kop wordt overgeslagen');
const t = K.leesTekst('Woordenlijst H3\ndas Haus - het huis\nder Baum - de boom\n\n');
is(t.paren.map(p => p.vreemd), ['das Haus', 'der Baum'], 'leesTekst paren');
is(t.overgeslagen, ['Woordenlijst H3'], 'leesTekst overgeslagen');
is(K.leesTekst('het huis - das Haus', { nlLinks: true }).paren[0].vreemd, 'das Haus', 'nl links omdraaien');
is(K.nlKolomLinks([{ vreemd: 'het huis', nl: 'das Haus' }, { vreemd: 'de boom', nl: 'der Baum' }, { vreemd: 'een fiets', nl: 'das Fahrrad' }]), true, 'nl kolom herkennen');
is(K.nlKolomLinks([{ vreemd: 'das Haus', nl: 'het huis' }, { vreemd: 'der Baum', nl: 'de boom' }]), false, 'nl rechts');

// --- nakijken
is(oordeel('der Hund', 'der Hund, -e', 'de'), 'goed', 'meervoudsuitgang telt niet');
is(oordeel('die Hund', 'der Hund', 'de'), 'bijna', 'verkeerd lidwoord = bijna');
is(oordeel('die Hund', 'der Hund', 'de', { lidwoord: 'fout' }), 'fout', 'streng lidwoord');
is(K.nakijken('Hund', 'der Hund', 'de').reden, 'lidwoord', 'lidwoord vergeten');
is(K.nakijken('der hund', 'der Hund', 'de').reden, 'hoofdletter', 'Duitse hoofdletter');
is(oordeel('der hund', 'der Hund', 'de', { hoofdletters: false }), 'goed', 'hoofdletters uit');
is(oordeel('Strasse', 'die Straße', 'de'), 'bijna', 'lidwoord ontbreekt + ss');
is(oordeel('die Strasse', 'die Straße', 'de'), 'bijna', 'ß als ss = bijna');
is(oordeel('ecole', "l'école", 'fr'), 'bijna', 'lidwoord en accent');
is(oordeel("l'ecole", "l'école", 'fr'), 'bijna', 'accent = bijna');
is(oordeel("l'ecole", "l'école", 'fr', { accenten: 'goed' }), 'goed', 'accenten tellen niet');
is(oordeel("l’école", "l'école", 'fr'), 'goed', 'krul-apostrof');
is(oordeel('le maison', 'la maison', 'fr'), 'bijna', 'le/la');
is(oordeel('walk', 'to walk', 'en'), 'goed', 'to mag weg');
is(oordeel('to walk', 'walk', 'en'), 'goed', 'to mag erbij');
is(oordeel('large', 'big / large', 'en'), 'goed', 'varianten met /');
is(oordeel('large', 'big, large', 'en'), 'goed', 'varianten met komma');
is(oordeel('freuen', '(sich) freuen', 'de'), 'goed', 'deel tussen haakjes optioneel');
is(oordeel('sich freuen', '(sich) freuen', 'de'), 'goed', 'deel tussen haakjes mag');
is(oordeel('huis', 'het huis', 'nl'), 'goed', 'NL lidwoord niet nodig');
is(oordeel('de huis', 'het huis', 'nl'), 'goed', 'NL de/het telt niet');
is(oordeel('beautifull', 'beautiful', 'en'), 'bijna', 'tikfout lang woord');
is(oordeel('cot', 'cat', 'en'), 'fout', 'kort woord geen tikfout');
is(oordeel('', 'cat', 'en'), 'fout', 'leeg');
is(oordeel('Cat.', 'cat', 'en'), 'goed', 'hoofdletter/punt in Engels');

// --- hint, varianten
is(K.hint('der Hund', 'de'), 'der H···', 'hint met lidwoord');
is(K.hint('beautiful', 'en'), 'be·······', 'hint lang woord');
is(K.varianten('(sich) freuen'), ['sich freuen', 'freuen'], 'varianten haakjes');

// --- herhalen
const nu = Date.parse('2026-12-07T15:00:00Z');
let s = K.nieuweStand();
s = K.verwerk(s, 'gezien', nu); is(s.stap, 1, 'gezien → stap 1');
s = K.verwerk(s, 'goed', nu); is(s.stap, 2, 'goed → 2');
s = K.verwerk(s, 'goed', nu); is(s.stap, 3, 'goed → 3');
s = K.verwerk(s, 'goed', nu); is(s.stap, 3, 'zelf typen: blijft 3 op dag 1');
s = K.verwerk(s, 'goed', nu + K.DAG); is(s.stap, 4, 'goed op 2e dag → zeker');
is(K.zeker(s), true, 'zeker');
s = K.verwerk(s, 'fout', nu + 2 * K.DAG); is(s.stap, 3, 'fout → stap terug');
s = K.verwerk(s, 'bijna', nu + 2 * K.DAG); is(s.stap, 3, 'bijna → geen stap terug');

// --- sessie en dagplan
const woorden = Array.from({ length: 20 }, (_, i) => ({ id: 'w' + i, vreemd: 'v' + i, nl: 'n' + i }));
is(K.sessie(woorden, {}, { nu, nieuw: 6 }).length, 6, 'sessie: 6 nieuwe');
const standen = { w0: Object.assign(K.nieuweStand(), { stap: 2, volgende: nu - 1 }) };
is(K.sessie(woorden, standen, { nu })[0].id, 'w0', 'herhalen eerst');
const plan = K.dagplan(woorden, {}, '2026-12-14', nu);
is(plan.dagenTot, 7, 'dagen tot toets');
is(plan.nieuwVandaag, 4, 'nieuw per dag: 20 / 5 = 4');
is(K.dagplan(woorden, {}, '2026-12-08', nu).nieuwVandaag, 20, 'morgen toets: alles');
is(K.dagplan(woorden, {}, null, nu).nieuwVandaag, 10, 'zonder datum 10');

// --- cijfer, opties, week
is(K.cijfer(20, 20), 10, 'cijfer 10');
is(K.cijfer(0, 20), 1, 'cijfer 1');
is(K.cijfer(15, 20, 2), 8.2, 'cijfer met half goed');
const o = K.opties(woorden[0], woorden, 'nl', () => 0.5);
is(o.length, 4, '4 opties'); is(o.includes('n0'), true, 'juiste optie erbij');
is(K.weekCode(Date.parse('2026-12-07T12:00:00Z')), '2026-W50', 'weekcode');
is(K.weekCode(Date.parse('2027-01-01T12:00:00Z')), '2026-W53', 'weekcode jaargrens');
is(K.datumCode(Date.parse('2026-12-07T23:30:00Z')), '2026-12-08', 'datum in NL-tijd');

// --- samenvoegen
const a = K.nieuweStaat(), b = K.nieuweStaat();
a.lijsten.x = { u: 1, naam: 'oud' }; b.lijsten.x = { u: 2, naam: 'nieuw' }; b.lijsten.y = { u: 1, naam: 'y' };
a.proef = [{ eid: 'p1', tijd: 1 }]; b.proef = [{ eid: 'p2', tijd: 2 }, { eid: 'p1', tijd: 1 }];
const m = K.voegSamen(a, b);
is(m.lijsten.x.naam, 'nieuw', 'nieuwste lijst wint'); is(Object.keys(m.lijsten).sort(), ['x', 'y'], 'lijsten samen'); is(m.proef.length, 2, 'proeven uniek');

const st = K.nieuweStaat(); st.lijsten.l = { u: 1, naam: 'H3', taal: 'de', toets: '2026-12-14', woorden };
K.telOefening(st, true, nu); K.telOefening(st, false, nu);
const sv = K.samenvatting(st, nu);
is(sv.dezeWeek, { oefeningen: 2, goed: 1, dagen: 1 }, 'samenvatting week');
is(sv.lijsten[0].woorden, 20, 'samenvatting lijst');

console.log(`${n - fout} van ${n} controles goed`);
process.exit(fout ? 1 : 0);
