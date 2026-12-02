// Woordjes op Niveau · kleine hulpjes: opslaan, voorlezen, foto verkleinen, server
// © 2026 Op Niveau. Alle rechten voorbehouden.
import { nieuweStaat, voegSamen, TALEN, leesTekst, nlKolomLinks, nieuwWoord } from './kern.js';

export const CONFIG = {
  server: (typeof window !== 'undefined' && window.WOORDJES_SERVER) || 'https://pgdnappzbdlukhtjpkhk.supabase.co',
  portaal: 'https://taalenrekenenopniveau.nl/account.html',
  gratisLijsten: 1,               // zonder ouderaccount: één lijst tegelijk, lezen in de browser
};
const KEY = 'won-v1', GEZIN_KEY = 'won-gezin';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- opslag op het apparaat ----------
export function laad() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) return Object.assign(nieuweStaat(), s); } catch (e) { /* leeg */ }
  return nieuweStaat();
}
export function bewaar(staat) { staat.upd = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(staat)); } catch (e) { /* vol of privémodus */ } }
export function gezin() { try { return JSON.parse(localStorage.getItem(GEZIN_KEY) || 'null'); } catch (e) { return null; } }
export function zetGezin(g) { try { if (g) localStorage.setItem(GEZIN_KEY, JSON.stringify(g)); else localStorage.removeItem(GEZIN_KEY); } catch (e) { /* leeg */ } }
export function heeftToegang() { const g = gezin(); if (!g) return false; const t = g.toegang; return !t || (t.ok !== false && (!t.tot || Date.now() < t.tot)); }

// ---------- server (ouderomgeving) ----------
async function post(pad, body, timeout = 30000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(CONFIG.server.replace(/\/$/, '') + '/functions/v1/' + pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    let j = null; try { j = await r.json(); } catch (e) { /* leeg */ }
    if (!r.ok || !j || j.ok === false) { const f = new Error((j && j.fout) || 'De server is even niet bereikbaar. Probeer het later opnieuw.'); f.status = r.status; throw f; }
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Dat duurde te lang. Controleer de internetverbinding.');
    if (e instanceof TypeError) throw new Error('Geen verbinding met internet.');
    throw e;
  } finally { clearTimeout(t); }
}
export async function koppel(code) {
  const j = await post('app?app=woordjes', { actie: 'koppel', code });
  const g = { id: j.id, code: j.code, naam: j.naam, klas: j.klas, toegang: j.toegang ? { ok: !!j.toegang.ok, tot: j.toegang.tot || 0, status: j.toegang.status || '' } : null };
  zetGezin(g);
  return { gezin: g, staat: j.staat };
}
let syncBezig = null;
export async function sync(staat) {
  const g = gezin(); if (!g) return null;
  if (syncBezig) return syncBezig;
  syncBezig = (async () => {
    try {
      const j = await post('app?app=woordjes', { actie: 'sync2', id: g.id, code: g.code, staat, events: [] }, 20000);
      if (j.toegang) zetGezin(Object.assign(g, { toegang: { ok: !!j.toegang.ok, tot: j.toegang.tot || 0, status: j.toegang.status || '' } }));
      return j.staat ? voegSamen(staat, j.staat) : null;
    } catch (e) {
      if (e.status === 401) { zetGezin(null); }
      throw e;
    } finally { syncBezig = null; }
  })();
  return syncBezig;
}
// Foto laten lezen door de server (AI). Alleen met een gekoppeld ouderaccount.
export async function leesViaServer(foto, taal) {
  const g = gezin(); if (!g) throw new Error('Niet gekoppeld');
  const j = await post('woordjes', { actie: 'lees', id: g.id, code: g.code, foto: foto.base64, type: foto.type, taal }, 60000);
  return { paren: (j.paren || []).map((p, i) => nieuwWoord(p, i)), titel: j.titel || '', taal: j.taal || taal };
}

// ---------- foto ----------
export async function verklein(bestand, max = 1600) {
  const url = URL.createObjectURL(bestand);
  try {
    const img = await new Promise((ok, nee) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nee(new Error('Deze foto kan ik niet openen. Probeer een JPG- of PNG-foto.')); i.src = url; });
    const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.82);
    return { dataUrl, base64: dataUrl.split(',')[1], type: 'image/jpeg', canvas: c };
  } finally { URL.revokeObjectURL(url); }
}

// Tekstherkenning in de browser (Tesseract, gratis; foto verlaat het apparaat niet). Minder goed dan de AI.
const TESS = { en: 'eng', de: 'deu', fr: 'fra', es: 'spa' };
let tessLaden = null;
function laadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  tessLaden ??= new Promise((ok, nee) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    s.onload = () => ok(window.Tesseract); s.onerror = () => { tessLaden = null; nee(new Error('Tekstherkenning kon niet laden. Controleer de internetverbinding.')); };
    document.head.appendChild(s);
  });
  return tessLaden;
}
export async function leesInBrowser(foto, taal, opVoortgang = () => {}) {
  const T = await laadTesseract();
  const r = await T.recognize(foto.canvas, `${TESS[taal] || 'eng'}+nld`, { logger: m => { if (m.status === 'recognizing text') opVoortgang(m.progress); } });
  const tekst = r.data.text || '';
  let { paren, overgeslagen } = leesTekst(tekst);
  if (nlKolomLinks(paren)) ({ paren, overgeslagen } = leesTekst(tekst, { nlLinks: true }));
  // woorden met lage zekerheid oranje maken
  const twijfel = new Set((r.data.words || []).filter(w => w.confidence < 70).map(w => w.text.toLowerCase()));
  paren.forEach(p => { p.twijfel = [...twijfel].some(w => w.length > 1 && (p.vreemd.toLowerCase().includes(w) || p.nl.toLowerCase().includes(w))); });
  return { paren, overgeslagen, tekst };
}

// ---------- voorlezen ----------
let stemmen = [];
function vulStemmen() { try { stemmen = speechSynthesis.getVoices(); } catch (e) { stemmen = []; } }
if (typeof speechSynthesis !== 'undefined') { vulStemmen(); speechSynthesis.onvoiceschanged = vulStemmen; }
export function kanSpreken(taal) { return typeof speechSynthesis !== 'undefined' && (!stemmen.length || stemmen.some(v => v.lang.replace('_', '-').startsWith(taal))); }
export function spreek(tekst, taal, langzaam = false) {
  if (typeof speechSynthesis === 'undefined' || !tekst) return;
  const code = TALEN[taal] ? TALEN[taal].stem : 'nl-NL';
  const u = new SpeechSynthesisUtterance(String(tekst).replace(/\(([^)]*)\)/g, '$1').replace(/,\s*[-¨]\S*$/, ''));
  u.lang = code; u.rate = langzaam ? 0.6 : 0.9;
  const kand = stemmen.filter(v => v.lang.replace('_', '-') === code);
  const v = kand.find(v => /google|natural|premium|enhanced/i.test(v.name)) || kand[0] || stemmen.find(v => v.lang.startsWith(code.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
