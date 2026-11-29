// ELSAP DSGN — pannello "Carica catalogo" (solo Admin DEV, versione web riservata)
// 1) trascini il PDF finito → qui si legge (pagine, segnalibri, sezioni, codici, marchio, copertina)
// 2) a destra i dati del catalogo, già compilati dal nome del file e dal contenuto
// 3) Pubblica → il PDF viene CIFRATO qui e caricato su GitHub in _carica/; GitHub Actions (_strumenti/carica.py) fa il resto
//    con gli stessi programmi del Mac: catalogo, sotto-cataloghi, ricerca codici, database, cifratura, sito online.
import * as pdfjs from './vendor/pdf.min.mjs';
import { COMPARTI, compartoDi, numCat, numeroInterno, SIGLE } from './comparti.js';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const REPO = 'LucaBodanza/LUBE', RAMO = 'main', MAX_MB = 95;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const TE = new TextEncoder(), TD = new TextDecoder();
const pulito = t => String(t).replace(/[^\p{L}\p{N}.-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 70) || 'catalogo';
const MARCHI = ['FRIWO', 'BJB', 'Amphenol Tuchel', 'Amphenol', 'Lumberg Automation', 'Belden', 'Hirschmann', 'CONEC', 'HELUKABEL', 'Murrelektronik', 'binder', 'Phoenix Contact', 'HARTING', 'Weidmüller', 'LAPP', 'TE Connectivity', 'Molex', 'ESCHA', 'Turck'];
const ICO = {
  su: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 38V11M12 22l12-12 12 12"/></svg>',
  gh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M8.2 11 15.8 7M8.2 13l7.6 4"/></svg>',
  lucc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
  srv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 10 12 4l8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9.5 20v-5h5v5"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};

let S = null, ACC = null, F = null, CAT = [], LETTO = null;

// ---------------------------------------------------------------- token GitHub: solo su questo dispositivo, cifrato con la chiave dei dati
async function token() {
  try { const t = JSON.parse(localStorage.getItem('elsap.gh') || 'null'); if (!t) return null; return TD.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(t.v) }, S.chiave, ub64(t.w))); } catch (e) { return null; }
}
async function salvaToken(t) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  localStorage.setItem('elsap.gh', JSON.stringify({ v: b64(iv), w: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, S.scrivi, TE.encode(t))) }));
}
async function gh(u, o = {}) {
  const t = await token();
  const r = await fetch(u.startsWith('http') ? u : `https://api.github.com/repos/${REPO}/${u}`, { ...o, headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${j.message || ''}`);
  return j;
}

// ---------------------------------------------------------------- cifratura ELSAPEC1 (stesso formato di build_pwa.py)
async function cifra(dati, avanza) {
  const C = 1 << 18, nonce = crypto.getRandomValues(new Uint8Array(8)), n = Math.ceil(dati.length / C);
  const out = new Uint8Array(32 + dati.length + 16 * n);
  out.set(TE.encode('ELSAPEC1')); const dv = new DataView(out.buffer);
  dv.setUint32(8, C); dv.setUint32(12, Math.floor(dati.length / 4294967296)); dv.setUint32(16, dati.length >>> 0); out.set(nonce, 20);
  let p = 32;
  for (let i = 0; i < n; i++) {
    const iv = new Uint8Array(12); iv.set(nonce); new DataView(iv.buffer).setUint32(8, i);
    const b = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, S.scrivi, dati.subarray(i * C, (i + 1) * C)));
    out.set(b, p); p += b.length;
    if (i % 8 === 0) avanza?.(i / n);
  }
  return out;
}

// ---------------------------------------------------------------- lettura del PDF (solo per mostrare e precompilare: il lavoro vero lo fa il server)
function dalNome(nome) {
  const base = nome.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim();
  const m = /^(\d{1,3})\s*[-·.]?\s*(.*)$/.exec(base);
  let num = m ? +m[1] : null, resto = (m ? m[2] : base).replace(/\b(catalogo|catalog|serie|series)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  resto = resto.replace(/\b(v\d+|def|definitivo|finale|final)\b/gi, '').trim();
  return { num, nome: resto };
}
async function leggiPdf(file, ui) {
  const dati = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: dati.slice() }).promise;
  ui.voce('pagine', `${doc.numPages} pagine`);
  // segnalibri → [{titolo, pagina, livello}]
  const seg = [];
  async function giro(voci, liv) {
    for (const v of voci || []) {
      try {
        let d = v.dest; if (typeof d === 'string') d = await doc.getDestination(d);
        if (Array.isArray(d)) seg.push({ titolo: v.title.replace(/\s+/g, ' ').trim(), pagina: (await doc.getPageIndex(d[0])) + 1, livello: liv });
      } catch (e) { /* segnalibro senza destinazione */ }
      await giro(v.items, liv + 1);
    }
  }
  await giro(await doc.getOutline(), 1);
  ui.voce('seg', seg.length ? `${seg.length} segnalibri` : 'nessun segnalibro (niente sotto-cataloghi automatici)', !seg.length);
  // copertina
  const p1 = await doc.getPage(1), vp = p1.getViewport({ scale: 1 }), sc = 420 / vp.width, cv = document.createElement('canvas');
  cv.width = 420; cv.height = Math.round(vp.height * sc);
  await p1.render({ canvasContext: cv.getContext('2d'), viewport: p1.getViewport({ scale: sc }) }).promise;
  ui.copertina(cv.toDataURL('image/jpeg', .85));
  // testo: codici e marchio
  const codici = new Set(), marchi = new Map();
  for (let i = 1; i <= doc.numPages; i++) {
    const t = (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' ');
    for (const m of t.matchAll(/\b([A-Z]\d{3}) (\d{2}[A-Z]\d{3}) (\d{3}) (\d{2})\b/g)) codici.add(m.slice(1).join(''));
    for (const w of t.split(/\s+/)) { const x = w.replace(/^[.,;:()[\]•·|]+|[.,;:()[\]•·|]+$/g, ''); if (/^[A-Z0-9][A-Z0-9\-_./+]{5,39}$/.test(x) && /\d/.test(x) && /[A-Z]/.test(x) && !/^(IP\d|M\d|ISO|EN\d|IEC|UL\d|AWG)/.test(x)) codici.add(x); }
    for (const mc of MARCHI) { const n = t.split(mc).length - 1; if (n) marchi.set(mc, (marchi.get(mc) || 0) + n); }
    if (i % 4 === 0 || i === doc.numPages) ui.avanza(i / doc.numPages, `Leggo il testo · pagina ${i}/${doc.numPages}`);
  }
  ui.voce('cod', `circa ${codici.size} codici articolo`);
  const marchio = [...marchi].sort((a, b) => b[1] - a[1]).map(x => x[0]).find((x, i, a) => !(x === 'Amphenol' && a.includes('Amphenol Tuchel')));
  ui.voce('marchio', marchio ? `marchio: ${marchio}` : 'marchio non trovato nel testo', !marchio);
  return { dati, pagine: doc.numPages, seg, marchio };
}

// ---------------------------------------------------------------- interfaccia
export async function apri(sess, acc) {
  S = sess; ACC = acc;
  document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="web/carica.css">');
  let el = $('#carica'); el?.remove();
  el = document.createElement('section'); el.id = 'carica';
  el.innerHTML = `
  <div class="cg-bolle"><i></i><i></i><i></i></div>
  <div class="cg-vetro cg-main">
    <button class="cg-x" title="Chiudi">✕</button>
    <div class="cg-testa"><span class="cg-logo"></span><div><b>Carica catalogo</b><span class="lab">Admin DEV · ELSAP NEXUS</span></div>
      <div class="cg-tab"><button type="button" class="on" data-t="carica">Carica</button><button type="button" data-t="sposta">Sposta</button></div></div>
    <div class="cg-corpo">
      <div class="cg-sx">
        <label class="cg-drop" tabindex="0"><input type="file" accept="application/pdf" hidden>
          <span class="cg-freccia">${ICO.su}</span>
          <b>Trascina qui il catalogo in PDF</b><span class="lab">oppure clicca e carica da File Explorer PC · max ${MAX_MB} MB</span>
        </label>
        <div class="cg-lettura" hidden>
          <div class="cg-file"><img class="cg-cop" alt=""><div><b class="cg-nome"></b><span class="lab cg-peso"></span></div></div>
          <div class="cg-barra"><i></i></div><div class="lab cg-stato"></div>
          <ul class="cg-voci"></ul>
        </div>
      </div>
      <form class="cg-dx cg-vetro" hidden></form>
    </div>
    <div class="cg-orbs">
      <button class="cg-orb blu" data-o="gh" title="GitHub">${ICO.gh}</button>
      <button class="cg-orb rosso" data-o="key" title="Cifratura">${ICO.lucc}</button>
      <button class="cg-orb giallo" data-o="srv" title="Server di elaborazione">${ICO.srv}</button>
    </div>
    <div class="cg-orb-info lab"></div>
  </div>`;
  document.body.appendChild(el);
  LOGO_ELSAP = await fetch('web/img/logo.svg').then(r => r.text()).catch(() => '');
  $('.cg-logo', el).innerHTML = LOGO_ELSAP;
  requestAnimationFrame(() => el.classList.add('su'));
  $('.cg-x', el).onclick = () => { el.classList.remove('su'); setTimeout(() => el.remove(), 500); };
  try { CAT = await fetch('dati/cataloghi.json').then(r => r.json()); } catch (e) { CAT = []; }
  stati();
  const drop = $('.cg-drop', el), inp = $('input', drop);
  inp.onchange = () => inp.files[0] && scelto(inp.files[0]);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('su'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('su'); }));
  drop.addEventListener('drop', e => { const f = [...e.dataTransfer.files].find(x => /\.pdf$/i.test(x.name)); if (f) scelto(f); });
  el.querySelectorAll('.cg-orb').forEach(b => b.onclick = () => orb(b.dataset.o));
  el.querySelectorAll('.cg-tab button').forEach(b => b.onclick = () => b.dataset.t === 'sposta' ? vistaSposta() : apri(S, ACC));
}

async function stati() {
  const el = $('#carica'), t = await token();
  const set = (o, ok, msg) => { const b = $(`.cg-orb[data-o="${o}"]`, el); b.classList.toggle('ok', ok); b.classList.toggle('no', !ok); b.dataset.msg = msg; };
  set('key', !!S.scrivi, S.scrivi ? 'Cifratura pronta su questo dispositivo' : 'Esci e rientra con la password per attivare la cifratura');
  set('gh', !!t, t ? 'Token GitHub salvato (cifrato) su questo browser' : 'Manca il token GitHub su questo browser: incollalo una volta qui sotto');
  if (!t && S.scrivi && !$('.cg-tok', el)) tokenForm();
  let srv = false;
  try { const w = await gh('actions/workflows'); srv = (w.workflows || []).some(x => /carica/i.test(x.path)); } catch (e) { /* senza token o senza rete */ }
  set('srv', srv, srv ? 'Elaborazione su GitHub pronta' : 'Elaborazione non raggiungibile (manca il token o il file .github/workflows/carica.yml)');
  $('.cg-orb-info', el).textContent = ['gh', 'key', 'srv'].every(o => $(`.cg-orb[data-o="${o}"]`, el).classList.contains('ok')) ? 'Tutto pronto' : 'Tocca un cerchio per i dettagli';
}
async function orb(o) {
  const el = $('#carica'), b = $(`.cg-orb[data-o="${o}"]`, el), info = $('.cg-orb-info', el);
  info.textContent = b.dataset.msg || '';
  if (o === 'gh' && S.scrivi) tokenForm();
}
// il token si incolla qui dentro (niente finestre di sistema: Safari e Chrome le bloccano). Resta su questo browser, cifrato.
function tokenForm() {
  const el = $('#carica'); let f = $('.cg-tok', el);
  if (f) { f.hidden = !f.hidden; return; }
  $('.cg-orbs', el).insertAdjacentHTML('afterend', `<form class="cg-tok"><input type="password" autocomplete="off" placeholder="Incolla qui il token GitHub (fine-grained · solo LUBE · Contents: Read and write · Actions: Read and write)"><button class="btn">Salva</button></form>`);
  f = $('.cg-tok', el);
  f.onsubmit = async e => {
    e.preventDefault(); const t = f.firstElementChild.value.trim(); if (!t) return;
    try { await salvaToken(t); try { navigator.storage?.persist?.(); } catch (x) { /* facoltativo */ } f.hidden = true; f.firstElementChild.value = ''; await stati(); }
    catch (x) { $('.cg-orb-info', el).textContent = 'Token non salvato: ' + x.message; }
  };
}

function uiLettura(file) {
  const el = $('#carica');
  $('.cg-drop', el).hidden = true; $('.cg-lettura', el).hidden = false;
  $('.cg-nome', el).textContent = file.name; $('.cg-peso', el).textContent = `${(file.size / 1048576).toFixed(1)} MB`;
  $('.cg-voci', el).innerHTML = ''; el.classList.add('aperto');
  return {
    voce(k, t, avviso) { $('.cg-voci', el).insertAdjacentHTML('beforeend', `<li class="${avviso ? 'avv' : ''}" style="--d:${$('.cg-voci', el).children.length * 60}ms"><span>${avviso ? '!' : ICO.ok}</span>${esc(t)}</li>`); },
    avanza(f, t) { $('.cg-barra i', el).style.width = `${Math.round(f * 100)}%`; if (t) $('.cg-stato', el).textContent = t; },
    copertina(u) { $('.cg-cop', el).src = u; },
  };
}

async function scelto(file) {
  if (!S.scrivi) return alert('Esci e rientra con la password: serve per attivare la cifratura su questo dispositivo.');
  F = file;
  const ui = uiLettura(file);
  if (file.size > MAX_MB * 1048576) ui.voce('peso', `File di ${(file.size / 1048576).toFixed(0)} MB: GitHub accetta al massimo 100 MB. Riesporta compresso.`, true);
  ui.avanza(.02, 'Apro il PDF…');
  try { LETTO = await leggiPdf(file, ui); } catch (e) { ui.voce('err', 'PDF non leggibile: ' + e.message, true); return; }
  ui.avanza(1, 'Lettura completata');
  modulo(file);
}

// scelta automatica dei sotto-cataloghi: il livello dei segnalibri con almeno 2 capitoli (di solito il 1°). Niente più menu da decifrare.
function capitoli(seg) {
  const salta = /^(indice|index|sommario|contents?|copertina|cover)$/i;
  for (const liv of [1, 2, 3]) {
    const v = seg.filter(s => s.livello === liv && !salta.test(s.titolo));
    if (v.length >= 2) return { liv, voci: v };
  }
  return { liv: 0, voci: [] };
}
// comparto suggerito dal marchio letto nel PDF (si può sempre cambiare)
const DEL_MARCHIO = { 'FRIWO': 'elettronica-industriale', 'BJB': 'sistemi-elettromeccanici' };
const comparti_base = m => DEL_MARCHIO[m] || (m ? 'connessione' : '');
const nn = n => String(n).padStart(2, '0');
const attendi = ms => new Promise(r => setTimeout(r, ms));
let LOGO_ELSAP = '';

function modulo(file) {
  const el = $('#carica'), f = $('.cg-dx', el), dn = dalNome(file.name), L = LETTO;
  const cap = capitoli(L.seg);
  const tutti = L.seg.filter(s => s.livello === cap.liv);
  const sottot = [...new Set(cap.voci.map(s => s.titolo === s.titolo.toUpperCase() ? s.titolo.toLowerCase().replace(/(^|[\s-])\p{L}/gu, x => x.toUpperCase()) : s.titolo))].join(' · ').slice(0, 140);
  const guess = comparti_base(L.marchio);
  const ST = { cert: false, comparto: guess, liv: cap.liv, pronto: { sotto: false, foto: false } };
  f.innerHTML = `
    <div class="cg-dove lab"></div>
    <div class="cg-r2"><label>Numero C.<input name="numero" type="number" min="1" max="99" value="${dn.num ?? ''}" required></label>
      <label class="lungo">Nome catalogo<input name="nome" value="${esc(dn.nome)}" required></label></div>
    <fieldset class="cg-sez"><legend>Sezione di appartenenza del catalogo</legend>
      <div class="cg-chips">${COMPARTI.map(c => `<label class="cg-chip" style="--cp:${c.colore}"><input type="radio" name="comparto" value="${c.id}" ${c.id === guess ? 'checked' : ''}><span class="pt"></span>${esc(c.nome)}</label>`).join('')}</div>
      <span class="lab cg-guess" ${guess ? '' : 'hidden'}>Scelta in automatico dal marchio${L.marchio ? ` «${esc(L.marchio)}»` : ''} · cambiala se non è giusta</span></fieldset>
    <label><span>Sotto-titolo <span class="lab">- vuoto = inserimento automatico</span></span><input name="sottotitolo" placeholder="${esc(sottot || 'automatico')}"></label>
    <button type="button" class="cg-cert" aria-pressed="false">
      <span class="cg-cert-ic"><svg viewBox="0 0 48 48" fill="none"><circle class="ring" cx="24" cy="24" r="20"/><path class="tick" d="m14 25 7 7 14-16"/></svg></span>
      <span class="cg-cert-tx"><b>Certificate ELSAP Official</b><span class="lab">Tocca per confermare: catalogo già approvato e consegnato a ELSAP</span></span>
      <span class="cg-cert-logo">${LOGO_ELSAP}</span></button>
    <button type="button" class="cg-step cg-sotto" data-k="sotto"><span class="cg-sp"><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
      <span class="cg-st-tx"><b>Sotto-cataloghi dai segnalibri</b><span class="lab cg-st-sub">Tocca per far leggere l'indice del PDF</span></span></button>
    <div class="cg-sezioni"></div>
    <button type="button" class="cg-step cg-foto" data-k="foto"><span class="cg-sp"><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
      <span class="cg-st-tx"><b>Foto della sezione</b><span class="lab cg-st-sub">Tocca per prendere la copertina (pagina 1)</span></span><img class="cg-mini" alt=""></button>
    <div class="cg-azioni"><button type="button" class="btn ghost cg-altro">Altro file</button><button class="btn cg-pub" disabled>Pubblica sul sito →</button></div>
    <div class="cg-nota lab" hidden></div>
    <div class="cg-passi" hidden></div>`;
  f.hidden = false;
  f._ST = ST;
  const dove = () => {
    const n = +f.numero.value, c = f.comparto.value, cp = COMPARTI.find(x => x.id === c), x = n && c ? CAT.find(k => compartoDi(k) === c && numCat(k) === n) : null;
    const stessi = CAT.filter(k => compartoDi(k) === c), prima = stessi.filter(k => numCat(k) < n).pop();
    const box = $('.cg-dove', f); box.classList.toggle('avv', !!x);
    box.innerHTML = !c ? 'Scegli la <b>sezione di appartenenza</b>: il numero vale solo dentro la sua sezione.' : !n ? 'Scrivi il <b>numero</b> del catalogo.' :
      x ? `Attenzione · sostituisce <b>${nn(n)} · ${esc(x.nome)}</b> in ${esc(cp.nome)}` :
      `Nuovo catalogo <b>${nn(n)}</b> in <b>${esc(cp.nome)}</b>${prima ? ` · va dopo ${nn(numCat(prima))} · ${esc(prima.nome)}` : ' · è il primo della sezione'}`;
    abilita();
  };
  const abilita = () => { $('.cg-pub', f).disabled = !(ST.cert && f.comparto.value && +f.numero.value && f.nome.value.trim()); };
  f.numero.oninput = dove; f.nome.oninput = abilita;
  f.querySelectorAll('[name=comparto]').forEach(r => r.onchange = () => {   // numero suggerito = prossimo libero nella sezione scelta
    const dentro = CAT.filter(k => compartoDi(k) === r.value), prossimo = Math.max(0, ...dentro.map(numCat)) + 1;
    if (!f.numero.value || f.numero.dataset.auto) { f.numero.value = prossimo; f.numero.dataset.auto = '1'; }
    $('.cg-guess', f).hidden = true; dove();
  });
  f.numero.addEventListener('input', () => { delete f.numero.dataset.auto; });
  if (!f.numero.value && guess) { f.numero.value = Math.max(0, ...CAT.filter(k => compartoDi(k) === guess).map(numCat)) + 1; f.numero.dataset.auto = '1'; }
  dove();

  // ---- Certificate ELSAP Official
  const cert = $('.cg-cert', f);
  cert.onclick = () => { ST.cert = !ST.cert; cert.setAttribute('aria-pressed', ST.cert); cert.classList.toggle('ok', ST.cert); abilita(); };

  // ---- sotto-cataloghi dai segnalibri: il motore apre l'indice, lo legge e sceglie da solo il livello giusto
  const sez = $('.cg-sezioni', f);
  const leggiIndice = async b => {
    b.className = 'cg-step cg-sotto run'; sez.innerHTML = ''; ST.pronto.sotto = false;
    $('.cg-st-sub', b).textContent = 'Apro il PDF e leggo l\'indice…'; await attendi(550);
    const c = capitoli(L.seg);
    if (!c.voci.length) {
      b.className = 'cg-step cg-sotto no'; ST.liv = 0; ST.pronto.sotto = true;
      $('.cg-st-sub', b).textContent = L.seg.length ? 'Nessuna divisione in capitoli: il catalogo si apre intero, senza sotto-cataloghi' : 'Questo PDF non ha segnalibri: il catalogo si apre intero, senza sotto-cataloghi'; return;
    }
    ST.liv = c.liv;
    for (const v of c.voci) { sez.insertAdjacentHTML('beforeend', `<span class="cg-in">${esc(v.titolo)} <i>p.${v.pagina}</i></span>`); await attendi(Math.min(90, 900 / c.voci.length)); }
    await attendi(250);
    b.className = 'cg-step cg-sotto ok'; ST.pronto.sotto = true;
    $('.cg-st-sub', b).textContent = `Indice letto · ${c.voci.length} sezioni${c.liv > 1 ? ` (dal livello ${c.liv} dei segnalibri)` : ''} · l'indicizzazione dello sfoglio è pronta`;
  };
  const prendiFoto = async b => {
    b.className = 'cg-step cg-foto run'; ST.pronto.foto = false;
    $('.cg-st-sub', b).textContent = 'Prendo la pagina 1…'; await attendi(700);
    $('.cg-mini', b).src = $('.cg-cop', el).src;
    b.className = 'cg-step cg-foto ok'; ST.pronto.foto = true;
    $('.cg-st-sub', b).textContent = 'Pagina 1 · copertina del catalogo';
  };
  $('.cg-sotto', f).onclick = e => leggiIndice(e.currentTarget);
  $('.cg-foto', f).onclick = e => prendiFoto(e.currentTarget);
  // partono da sole, una dopo l'altra, appena il PDF è letto; si possono rifare toccando il pulsante
  setTimeout(async () => { await leggiIndice($('.cg-sotto', f)); await prendiFoto($('.cg-foto', f)); }, 700);

  $('.cg-altro', f).onclick = () => apri(S, ACC);
  f.onsubmit = e => { e.preventDefault(); pubblica(f); };
}


// ---------------------------------------------------------------- sposta un catalogo da una sezione all'altra (senza ricaricare il PDF)
function vistaSposta() {
  const el = $('#carica'), corpo = $('.cg-corpo', el);
  el.querySelectorAll('.cg-tab button').forEach(b => b.classList.toggle('on', b.dataset.t === 'sposta'));
  const ord = [...CAT].sort((a, b) => COMPARTI.findIndex(c => c.id === compartoDi(a)) - COMPARTI.findIndex(c => c.id === compartoDi(b)) || numCat(a) - numCat(b));
  corpo.innerHTML = `<form class="cg-sposta cg-dx cg-vetro">
    <label class="cg-sez"><b>Quale catalogo?</b><select name="cat">${ord.map(c => `<option value="${esc(c.slug)}">${esc(COMPARTI.find(x => x.id === compartoDi(c)).nome)} · ${String(numCat(c)).padStart(2, '0')} · ${esc(c.nome)}</option>`).join('')}</select></label>
    <div class="cg-sez"><b>Nuova sezione</b><div class="cg-chips">${COMPARTI.map(c => `<label class="cg-chip" style="--cp:${c.colore}"><input type="radio" name="comparto" value="${c.id}"><span class="pt"></span>${esc(c.nome)}</label>`).join('')}</div></div>
    <label class="cg-sez"><b>Nuovo numero</b><input name="numero" type="number" min="1" max="99" inputmode="numeric"></label>
    <div class="cg-dove lab"></div>
    <div class="cg-azioni"><button class="btn cg-pub" disabled>Sposta →</button></div>
    <div class="cg-passi" hidden></div></form>`;
  const f = $('.cg-sposta', corpo), nn = n => String(n).padStart(2, '0');
  const cur = () => CAT.find(c => c.slug === f.cat.value);
  const dove = () => {
    const c = cur(), comp = f.comparto.value, n = +f.numero.value, cp = COMPARTI.find(x => x.id === comp);
    const occ = comp && n ? CAT.find(k => compartoDi(k) === comp && numCat(k) === n && k.slug !== c.slug) : null;
    const uguale = c && comp === compartoDi(c) && n === numCat(c);
    const box = $('.cg-dove', f); box.classList.toggle('avv', !!occ || uguale);
    box.innerHTML = !comp ? 'Scegli la <b>sezione di destinazione</b>.' : !n ? 'Scrivi il <b>numero</b>.' : uguale ? 'È già lì: scegli un\'altra sezione o un altro numero.' :
      occ ? `Il numero ${nn(n)} in ${esc(cp.nome)} è occupato da <b>${esc(occ.nome)}</b>: scegli un numero libero.` :
      `«${esc(c.nome)}» va in <b>${esc(cp.nome)}</b> come <b>${nn(n)}</b>. Il PDF non si ricarica: cambia solo la posizione.`;
    $('.cg-pub', f).disabled = !(comp && n >= 1 && n <= 99 && !occ && !uguale);
  };
  f.cat.onchange = () => { f.querySelectorAll('[name=comparto]').forEach(r => r.checked = false); f.numero.value = ''; dove(); };
  f.querySelectorAll('[name=comparto]').forEach(r => r.onchange = () => { f.numero.value = Math.max(0, ...CAT.filter(k => compartoDi(k) === r.value && k.slug !== f.cat.value).map(numCat)) + 1; dove(); });
  f.numero.oninput = dove; dove();
  f.onsubmit = async e => {
    e.preventDefault();
    const c = cur(), comp = f.comparto.value, n = +f.numero.value, btn = $('.cg-pub', f), passi = $('.cg-passi', f);
    if (!(await token())) { tokenForm(); return alert('Prima incolla il token GitHub (cerchio blu).'); }
    if (!confirm(`Sposto «${c.nome}» in ${COMPARTI.find(x => x.id === comp).nome} come numero ${nn(n)}?`)) return;
    btn.disabled = true; passi.hidden = false;
    const P = [['invia', 'Invio la richiesta a GitHub'], ['srv', 'Elaborazione sul server'], ['web', 'Il sito si aggiorna']];
    passi.innerHTML = P.map(([k, t]) => `<div class="cg-p" data-k="${k}"><span class="pt"></span><b>${t}</b><i></i><div class="sub"></div></div>`).join('');
    const st = (k, s, sub, pc) => { const p = $(`.cg-p[data-k="${k}"]`, passi); p.className = `cg-p ${s}`; if (sub != null) $('.sub', p).innerHTML = sub; if (pc != null) $('i', p).style.width = `${pc}%`; };
    try {
      st('invia', 'va', '', 30);
      const scheda = { azione: 'sposta', slug: c.slug, comparto: comp, num: n, quando: new Date().toISOString() };
      const ref = await gh(`git/ref/heads/${RAMO}`), base = await gh(`git/commits/${ref.object.sha}`);
      const bj = await gh('git/blobs', { method: 'POST', body: JSON.stringify({ content: b64(TE.encode(JSON.stringify(scheda, null, 1))), encoding: 'base64' }) });
      const tree = await gh('git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: [{ path: `_carica/sposta_${c.slug}.json`, mode: '100644', type: 'blob', sha: bj.sha }] }) });
      const cm = await gh('git/commits', { method: 'POST', body: JSON.stringify({ message: `Sposta ${c.nome} in ${COMPARTI.find(x => x.id === comp).nome} ${nn(n)}`, tree: tree.sha, parents: [ref.object.sha] }) });
      await gh(`git/refs/heads/${RAMO}`, { method: 'PATCH', body: JSON.stringify({ sha: cm.sha }) });
      st('invia', 'ok', `commit ${cm.sha.slice(0, 7)}`, 100);
      st('srv', 'va', 'in coda…', 3);
      await segui(cm.sha, st);
      btn.textContent = 'Spostato ✓';
    } catch (er) {
      const k = [...passi.querySelectorAll('.cg-p')].find(p => p.classList.contains('va'))?.dataset.k || 'invia';
      st(k, 'ko', esc(er.message)); btn.disabled = false; btn.textContent = 'Riprova';
    }
  };
}

// ---------------------------------------------------------------- pubblicazione
// elaborazione sul server + pubblicazione di GitHub Pages (usata da Carica e da Sposta)
async function segui(sha, st) {
    // elaborazione: si seguono i passi del workflow
    st('srv', 'va', 'in coda…', 3);
    let run = null;
    for (let i = 0; i < 400; i++) {
      await new Promise(r => setTimeout(r, run ? 3000 : 4000));
      if (!run) { const rr = await gh(`actions/runs?head_sha=${sha}`); run = (rr.workflow_runs || []).find(r => /carica/i.test(r.name) || /carica/i.test(r.path || '')); if (!run) continue; }
      const jj = await gh(`actions/runs/${run.id}/jobs`), job = (jj.jobs || [])[0];
      const steps = (job?.steps || []).filter(s => !/^(Set up job|Post |Complete job)/.test(s.name) && s.conclusion !== 'skipped');
      const fatti = steps.filter(s => s.status === 'completed').length, ora = steps.find(s => s.status === 'in_progress');
      st('srv', 'va', steps.map(s => `<span class="${s.conclusion === 'success' ? 'ok' : s.status === 'in_progress' ? 'va' : s.conclusion ? 'ko' : ''}">${esc(s.name)}</span>`).join(''), steps.length ? Math.max(5, fatti / steps.length * 100) : 5);
      if (job?.status === 'completed') {
        if (job.conclusion !== 'success') throw new Error(`il server si è fermato a "${(steps.find(s => s.conclusion === 'failure') || {}).name || 'un passo'}" · dettagli su GitHub → Actions`);
        break;
      }
    }
    st('srv', 'ok', null, 100);
    st('web', 'va', 'GitHub Pages pubblica la nuova versione…', 30);
    const t0 = Date.now(); let online = false;
    for (let i = 0; i < 150 && !online; i++) {
      await new Promise(r => setTimeout(r, 6000));
      const rr = await gh('actions/runs?per_page=10');
      const pg = (rr.workflow_runs || []).filter(r => /pages/i.test(r.name) && Date.parse(r.created_at) >= t0 - 300000).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
      if (!pg) continue;
      if (pg.status === 'completed' && pg.conclusion === 'success') { online = true; break; }
      if (pg.status === 'completed' && pg.conclusion === 'failure') st('web', 'va', 'GitHub ha dato un errore sul suo server: il sito riprova da solo, aspetta…', 45);
      else st('web', 'va', `GitHub Pages: ${pg.status === 'completed' ? 'in attesa' : 'in corso'}`, 60);
    }
    if (!online) throw new Error('GitHub Pages non ha pubblicato. I dati sono salvati: su GitHub → Actions apri l\'ultima riga rossa e premi «Re-run failed jobs».');
    st('web', 'ok', 'Online ✓ · ricarica il sito (2 volte) per vederlo', 100);
}

async function pubblica(f) {
  const passi = $('.cg-passi', f), btn = $('.cg-pub', f);
  if (!(await token())) return alert('Prima salva il token GitHub (cerchio blu).');
  if (F.size > MAX_MB * 1048576) return alert('Il PDF supera il limite di GitHub (100 MB).');
  const ST = f._ST, n = +f.numero.value, comp = f.comparto.value, nome = f.nome.value.trim();
  if (!comp || !(n >= 1 && n <= 99)) return alert('Scegli la sezione di appartenenza e un numero da 1 a 99.');
  if (!ST.cert) return alert('Prima tocca «Certificate ELSAP Official».');
  // stesso catalogo = stesso comparto + stesso numero DENTRO il comparto (mai solo il numero)
  const x = CAT.find(c => compartoDi(c) === comp && numCat(c) === n);
  if (x && !confirm(`Nella sezione ${COMPARTI.find(c => c.id === comp).nome} esiste già «${String(n).padStart(2, '0')} · ${x.nome}».\nVerrà SOSTITUITO da «${nome}». Continuo?`)) return;
  const numero = numeroInterno(comp, n), sigla = SIGLE[comp] || '';
  const slug = x ? x.slug : `${sigla}${String(n).padStart(2, '0')}_${pulito(nome)}`;
  const liv = ST.liv;
  const scheda = { numero, num: n, slug, nome, comparto: comp, sottotitolo: f.sottotitolo.value.trim(),
    marchi: (x?.marchi?.length ? x.marchi : (LETTO.marchio ? [LETTO.marchio] : [])),
    certificato_elsap: true, pagina_copertina: 1, ...(liv ? { sotto: { tipo: 'segnalibri', livello: liv, nome: 'sezioni', foto_dopo: 1 } } : {}),
    file_originale: F.name, caricato: new Date().toISOString() };
  btn.disabled = true; f.classList.add('lavora'); passi.hidden = false;
  const P = [['cifra', 'Cifro il PDF su questo dispositivo'], ['invia', 'Invio a GitHub'], ['srv', 'Elaborazione sul server'], ['web', 'Il sito si aggiorna']];
  passi.innerHTML = P.map(([k, t]) => `<div class="cg-p" data-k="${k}"><span class="pt"></span><b>${t}</b><i></i><div class="sub"></div></div>`).join('');
  const st = (k, s, sub, pc) => { const p = $(`.cg-p[data-k="${k}"]`, passi); p.className = `cg-p ${s}`; if (sub != null) $('.sub', p).innerHTML = sub; if (pc != null) $('i', p).style.width = `${pc}%`; };
  try {
    st('cifra', 'va', '', 0);
    const enc = await cifra(LETTO.dati, q => st('cifra', 'va', null, q * 100));
    st('cifra', 'ok', `${(enc.length / 1048576).toFixed(1)} MB cifrati`, 100);
    st('invia', 'va', 'carico il file…', 20);
    const ref = await gh(`git/ref/heads/${RAMO}`), base = await gh(`git/commits/${ref.object.sha}`);
    const blob = await gh('git/blobs', { method: 'POST', body: JSON.stringify({ content: b64(enc), encoding: 'base64' }) });
    st('invia', 'va', 'scheda del catalogo…', 75);
    const bj = await gh('git/blobs', { method: 'POST', body: JSON.stringify({ content: b64(TE.encode(JSON.stringify(scheda, null, 1))), encoding: 'base64' }) });
    const tree = await gh('git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: [
      { path: `_carica/${slug}.pdf.enc`, mode: '100644', type: 'blob', sha: blob.sha }, { path: `_carica/${slug}.json`, mode: '100644', type: 'blob', sha: bj.sha }] }) });
    const c = await gh('git/commits', { method: 'POST', body: JSON.stringify({ message: `Carica ${COMPARTI.find(c => c.id === comp).nome} ${String(n).padStart(2, '0')} ${nome}`, tree: tree.sha, parents: [ref.object.sha] }) });
    await gh(`git/refs/heads/${RAMO}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) });
    st('invia', 'ok', `commit ${c.sha.slice(0, 7)}`, 100);
    await segui(c.sha, st);
    btn.textContent = 'Pubblicato ✓';
  } catch (e) {
    const k = [...passi.querySelectorAll('.cg-p')].find(p => p.classList.contains('va'))?.dataset.k || 'invia';
    st(k, 'ko', esc(e.message));
    btn.disabled = false; btn.textContent = 'Riprova';
  }
  f.classList.remove('lavora');
}
