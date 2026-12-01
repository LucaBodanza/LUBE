// ELSAP NEXUS — il nome che si muove: si forma all'ingresso (intro) e quando si entra in una delle tre aree.
// Il nome è un parametro (NOME): se cambia il nome, l'animazione resta uguale.
// Ingresso: rete di punti → i quattro mestieri finiscono in «US» → il nome si apre (NEX · US) → si richiude → vola nella barra.
// Aree: la prima volta per sessione il nome si forma nel colore dell'area e vola nella barra; poi solo un guizzo delle lettere.
// Con «riduci movimento» attivo nel sistema non c'è nessuna animazione.

export const NOME = { testo: 'NEXUS', taglio: 3, letture: ['Next generation', 'All of us'], sotto: 'Technical catalogue platform' };
const RUOLI = ['Commerciale', 'Back office', 'Cataloghi', 'Brand & Dev'];
const AREE = {   // stessi nomi e colori di web/schemi/moduli.json
  libreria: { nome: 'Libreria Tecnica', colore: '#2A9BE3' },
  commerciale: { nome: 'Commerciale & Offerte', colore: '#2BC4A0' },
  operations: { nome: 'Operations & Admin', colore: '#F2A33A' },
};
const EASE = 'cubic-bezier(.2,.8,.2,1)', EASE2 = 'cubic-bezier(.65,0,.35,1)';
const $ = s => document.querySelector(s);
const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const caratteri = () => document.fonts?.load ? document.fonts.load('600 1em "Source Sans 3"').catch(() => {}) : Promise.resolve();

// ---------------------------------------------------------------- utilità (tutto si può saltare)
let salta = false, attese = [];
const aspetta = ms => salta ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); attese.push(() => { clearTimeout(t); r(); }); });
const A = (el, kf, o = {}) => el.animate(kf, { fill: 'forwards', easing: EASE, ...o, duration: salta ? 0 : (o.duration ?? 400), delay: salta ? 0 : (o.delay || 0) }).finished.catch(() => {});
function saltaTutto(radice) {
  salta = true; attese.splice(0).forEach(f => f());
  radice?.getAnimations?.({ subtree: true }).forEach(a => { try { a.finish(); } catch (e) { /* niente */ } });
}
const centri = L => L.map(l => { const r = l.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });

// il nome scritto lettera per lettera, diviso nelle sue due parti (NEX · US)
function parole(el, letture = false) {
  const t = NOME.testo, k = NOME.taglio;
  const parti = k > 0 && k < t.length ? [t.slice(0, k), t.slice(k)] : [t];
  el.innerHTML = parti.map((p, i) => `<span class="nm-p nm-p${i}">${[...p].map(c => `<span class="nm-l">${c}</span>`).join('')}${
    letture && parti.length > 1 ? `<span class="nm-cap">${NOME.letture[i] || ''}</span>` : ''}</span>`).join('');
  el.setAttribute('aria-label', 'ELSAP ' + t);
}

// ---------------------------------------------------------------- barra
export function nomeBarra() {
  const app = $('#appNome'); if (!app) return;
  parole(app);
  app.insertAdjacentHTML('beforeend', '<span class="nm-bar"></span>');
}

// il nome vola da dove si è formato fino al suo posto nella barra (si allineano le prime lettere)
async function vola(da, dur) {
  const app = $('#appNome'); if (!app || !da) return;
  const barra = $('#barra');
  const r = da.getBoundingClientRect(), p = da.querySelector('.nm-l').getBoundingClientRect(), q = app.querySelector('.nm-l').getBoundingClientRect();
  let dy = 0; try { dy = new DOMMatrixReadOnly(getComputedStyle(barra).transform).m42; } catch (e) { /* niente */ }   // la barra entra scivolando: si punta alla posizione finale
  const k = parseFloat(getComputedStyle(app).fontSize) / parseFloat(getComputedStyle(da).fontSize);
  const c = da.cloneNode(true);
  c.removeAttribute('id'); c.classList.remove('nm-entra'); c.classList.add('nm-volo');
  Object.assign(c.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, transformOrigin: `${p.left - r.left}px ${p.top - r.top}px` });
  document.body.appendChild(c);
  da.style.visibility = 'hidden';
  app.style.opacity = 0;
  await c.animate([{ transform: 'none' }, { transform: `translate(${q.left - p.left}px, ${q.top - dy - p.top}px) scale(${k})` }],
    { duration: dur, easing: EASE2, fill: 'forwards' }).finished.catch(() => {});
  app.style.opacity = 1; c.remove(); da.style.visibility = '';
}

// rete di punti: i punti convergono sulle lettere, i quattro mestieri finiscono nella seconda parte del nome
function rete(cv, lettere, finali) {
  return new Promise(fine => {
    const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const P = [];
    lettere.forEach(l => { for (let i = 0; i < 7; i++) P.push({ sx: rnd(0, W), sy: rnd(0, H), tx: l.x + rnd(-.32, .32) * l.w, ty: l.y + rnd(-.38, .38) * l.h }); });
    for (let i = 0; i < 24; i++) { const x = rnd(0, W), y = rnd(0, H); P.push({ sx: x, sy: y, tx: x + rnd(-40, 40), ty: y + rnd(-40, 40), amb: 1 }); }
    const angoli = [[.13, .3], [.87, .3], [.13, .82], [.87, .82]], dest = finali.length ? finali : lettere;
    RUOLI.forEach((n, i) => { const d = dest[i % dest.length]; P.push({ n, sx: angoli[i][0] * W, sy: angoli[i][1] * H, tx: d.x, ty: d.y, ruolo: 1 }); });
    const D = 1300, R = 150, t0 = performance.now(), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    ctx.font = '600 12px "Plex Mono", monospace';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.textAlign = 'center';
    (function frame(now) {
      const t = salta ? 1 : Math.min(1, (now - t0) / D), e = io(t);
      ctx.clearRect(0, 0, W, H);
      for (const p of P) { const k = p.ruolo ? io(Math.max(0, (t - .15) / .85)) : e; p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k; }
      ctx.lineWidth = 1;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < R) { ctx.strokeStyle = `rgba(42,155,227,${(1 - d / R) * .45})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (const p of P) {
        ctx.fillStyle = p.amb ? 'rgba(108,192,245,.35)' : 'rgba(143,211,255,.95)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.ruolo ? 4.5 : 1.7, 0, 7); ctx.fill();
        if (p.ruolo) {
          ctx.strokeStyle = 'rgba(143,211,255,.5)'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.stroke();
          const a = 1 - Math.min(1, Math.max(0, (t - .45) / .35));
          if (a > 0) { ctx.fillStyle = `rgba(243,247,250,${a})`; ctx.fillText(p.n.toUpperCase(), p.x, p.y - 22); }
        }
      }
      if (t < 1) requestAnimationFrame(frame); else fine();
    })(t0);
  });
}

// lettere che entrano, il nome che si apre e si richiude
const entrano = (L, dur, passo) => Promise.all(L.map((l, i) => A(l,
  [{ opacity: 0, filter: 'blur(12px)', transform: 'translateY(.12em) scale(.96)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }],
  { duration: dur, delay: i * passo })));
async function apriChiudi(el) {
  const ps = el.querySelectorAll('.nm-p'); if (ps.length < 2) return;
  const g = parseFloat(getComputedStyle(el).fontSize) * .24, caps = [...el.querySelectorAll('.nm-cap')];
  await Promise.all([
    A(ps[0], [{ transform: 'none' }, { transform: `translateX(${-g}px)` }], { duration: 520, easing: EASE2 }),
    A(ps[1], [{ transform: 'none' }, { transform: `translateX(${g}px)` }], { duration: 520, easing: EASE2 }),
    ...caps.map((c, i) => A(c, [{ opacity: 0, transform: 'translate(-50%, 8px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 420, delay: 220 + i * 120 })),
  ]);
  await aspetta(800);
  await Promise.all([
    ...caps.map(c => A(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 260 })),
    A(ps[0], [{ transform: `translateX(${-g}px)` }, { transform: 'none' }], { duration: 460, delay: 120, easing: EASE2 }),
    A(ps[1], [{ transform: `translateX(${g}px)` }, { transform: 'none' }], { duration: 460, delay: 120, easing: EASE2 }),
  ]);
}

// ---------------------------------------------------------------- ingresso (dopo l'accesso)
export async function nomeIntro() {
  const tit = $('#introTit'), sub = $('.intro-sub'); if (!tit) return;
  parole(tit, true); if (sub) sub.textContent = NOME.sotto;
  if (fermo()) { tit.classList.remove('nm-entra'); tit.querySelectorAll('.nm-cap').forEach(c => c.remove()); if (sub) sub.style.opacity = 1; return; }
  salta = false;
  await caratteri();
  const L = [...tit.querySelectorAll('.nm-l')], C = centri(L);
  const fin = [...tit.querySelectorAll('.nm-p1 .nm-l')].map(l => C[L.indexOf(l)]);
  const cv = document.createElement('canvas'); cv.className = 'nm-rete'; $('#intro').prepend(cv);
  await rete(cv, C, fin);
  A(cv, [{ opacity: 1 }, { opacity: 0 }], { duration: 600 }).then(() => cv.remove());
  await entrano(L, 560, 60);
  await aspetta(200);
  await apriChiudi(tit);
  if (sub) A(sub, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 500 });
}

// dall'intro alla Dashboard: il nome va nella barra
export async function nomeEntra() {
  const tit = $('#introTit');
  saltaTutto($('#intro')); $('#intro .nm-rete')?.remove();
  if (fermo() || !tit) return;
  await vola(tit, 760);
}

// ---------------------------------------------------------------- aree
const viste = new Set(); let ultima;
export function nomeArea(id) {
  const app = $('#appNome'); if (!app || id === ultima) return;
  ultima = id;
  const a = AREE[id];
  app.classList.toggle('in-area', !!a);
  if (!a) return;
  app.style.setProperty('--area', a.colore);
  if (fermo()) return;
  if (!viste.has(id)) { viste.add(id); return palco(a); }
  app.querySelectorAll('.nm-l').forEach((l, i) => l.animate(
    [{ opacity: 0, transform: 'translateY(-70%)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }],
    { duration: 340, delay: i * 40, easing: EASE, fill: 'backwards' }));
}

// prima volta in un'area: il nome si forma al centro nel colore dell'area, poi va nella barra
async function palco(a) {
  document.getElementById('nmPalco')?.remove();
  salta = false;
  const p = document.createElement('div'); p.id = 'nmPalco'; p.style.setProperty('--area', a.colore);
  p.innerHTML = `<div class="nm-velo"></div><div class="nm-blocco"><div class="nm-parola nm-entra"></div><div class="nm-riga"></div><div class="nm-area">${a.nome}</div></div>`;
  document.body.appendChild(p);
  const app = $('#appNome'); app.style.opacity = 0;   // il nome è uno solo: finché si forma al centro, la barra resta vuota
  const parola = p.querySelector('.nm-parola'); parola.style.setProperty('--area', a.colore);
  parole(parola);
  const via = () => saltaTutto(p);
  p.addEventListener('click', via); addEventListener('keydown', via, { once: true });
  await caratteri();
  await A(p.querySelector('.nm-velo'), [{ opacity: 0 }, { opacity: .92 }], { duration: 200 });
  await entrano([...parola.querySelectorAll('.nm-l')], 380, 35);
  await Promise.all([
    A(p.querySelector('.nm-riga'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 450, easing: EASE2 }),
    A(p.querySelector('.nm-area'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 120 }),
  ]);
  await aspetta(350);
  const fuori = [p.querySelector('.nm-velo'), p.querySelector('.nm-riga'), p.querySelector('.nm-area')]
    .map((el, i) => A(el, [{ opacity: i ? 1 : .92 }, { opacity: 0 }], { duration: i ? 220 : 480, delay: i ? 0 : 100 }));
  if (salta) { p.remove(); app.style.opacity = 1; removeEventListener('keydown', via); return; }
  await Promise.all([vola(parola, 560), ...fuori]);
  removeEventListener('keydown', via);
  p.remove();
}
