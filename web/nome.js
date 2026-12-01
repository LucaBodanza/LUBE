// ELSAP NEXUS — il logo che nasce: all'ingresso tutti i reparti dell'azienda convergono, formano il riquadro «US» (noi)
// e accanto arriva «NEX» (next generation). Poi il logo si apre, mostra le due letture, si richiude e va nella barra.
// Geometria dal logo ufficiale NEXUS_2026/NEXUS_v2_Corporate.svg (versione per fondo scuro).
// Entrando nelle aree non si ripete nessuna animazione: cambia solo il colore della linea sotto il logo.
// Con «riduci movimento» attivo nel sistema il logo compare già fatto.

export const NOME = { testo: 'NEXUS', letture: ['Next generation', 'All of us'], firma: 'An official product of ELSAP S.p.A – Copyright 2026' };
const REPARTI = ['Commerciale', 'Back office', 'Acquisti', 'Logistica', 'Amministrazione', 'Marketing', 'Cataloghi', 'Brand & Dev'];
const AREE = { libreria: '#2A9BE3', commerciale: '#2BC4A0', operations: '#F2A33A' };   // colori di web/schemi/moduli.json

const G = {
  box: 'M365.534 209.735 L481.813 209.735 C495.59 209.735 506.758 220.904 506.758 234.68 L506.758 360.595 C506.758 374.372 495.59 385.54 481.813 385.54 L365.534 385.54 C351.758 385.54 340.589 374.372 340.589 360.595 L340.589 234.68 C340.589 220.904 351.758 209.735 365.534 209.735 Z',
  N: 'M113.873 335.267 L113.873 260.009 L131.649 260.009 L150.925 297.061 C152.233 299.6 153.503 302.332 154.734 305.256 C155.965 308.18 157.158 311.104 158.312 314.028 L158.774 314.028 C158.389 309.95 157.927 305.487 157.389 300.639 C156.85 295.791 156.581 291.135 156.581 286.672 L156.581 260.009 L172.856 260.009 L172.856 335.267 L155.08 335.267 L135.804 298.215 C134.496 295.676 133.207 292.944 131.937 290.02 C130.667 287.096 129.455 284.171 128.301 281.247 L127.839 281.247 C128.301 285.403 128.801 289.885 129.34 294.694 C129.879 299.504 130.148 304.14 130.148 308.603 L130.148 335.267 Z',
  E: '193.517,335.267 193.517,260.009 240.611,260.009 240.611,274.322 210.485,274.322 210.485,289.443 236.11,289.443 236.11,303.64 210.485,303.64 210.485,320.954 241.765,320.954 241.765,335.267',
  X: 'M252.038 335.267 L272.931 296.599 L253.308 260.009 L272.238 260.009 L278.817 274.206 C279.664 275.899 280.53 277.746 281.414 279.747 C282.299 281.747 283.242 283.941 284.242 286.326 L284.704 286.326 C285.551 283.941 286.378 281.747 287.186 279.747 C287.994 277.746 288.783 275.899 289.552 274.206 L295.554 260.009 L313.676 260.009 L294.169 297.407 L314.946 335.267 L296.016 335.267 L288.513 319.915 C287.59 317.914 286.686 315.933 285.801 313.971 C284.916 312.008 283.935 309.873 282.857 307.564 L282.396 307.564 C281.549 309.873 280.703 312.008 279.856 313.971 C279.01 315.933 278.163 317.914 277.317 319.915 L270.276 335.267 Z',
  U: 'M388.642 336.652 C378.869 336.652 371.405 333.843 366.249 328.226 C361.093 322.608 358.516 313.644 358.516 301.331 L358.516 260.009 L375.599 260.009 L375.599 303.063 C375.599 310.065 376.715 314.971 378.946 317.78 C381.178 320.588 384.41 321.993 388.642 321.993 C392.874 321.993 396.145 320.588 398.453 317.78 C400.762 314.971 401.916 310.065 401.916 303.063 L401.916 260.009 L418.307 260.009 L418.307 301.331 C418.307 313.644 415.786 322.608 410.746 328.226 C405.706 333.843 398.338 336.652 388.642 336.652 Z',
  S: 'M460.437 336.652 C455.358 336.652 450.414 335.767 445.605 333.997 C440.795 332.227 436.467 329.457 432.619 325.686 L441.623 314.605 C444.316 316.991 447.375 318.819 450.799 320.088 C454.223 321.358 457.59 321.993 460.899 321.993 C464.439 321.993 467.074 321.339 468.806 320.031 C470.537 318.722 471.403 316.953 471.403 314.721 C471.403 312.335 470.422 310.585 468.459 309.469 C466.497 308.353 463.862 307.103 460.553 305.718 L450.741 301.678 C448.202 300.6 445.778 299.138 443.47 297.292 C441.161 295.445 439.276 293.175 437.814 290.481 C436.352 287.788 435.621 284.633 435.621 281.016 C435.621 276.861 436.756 273.09 439.026 269.705 C441.296 266.319 444.451 263.625 448.491 261.625 C452.531 259.624 457.167 258.624 462.399 258.624 C466.94 258.624 471.307 259.451 475.5 261.105 C479.694 262.76 483.407 265.088 486.639 268.089 L477.636 279.054 C475.173 277.284 472.653 275.88 470.075 274.841 C467.497 273.802 464.939 273.283 462.399 273.283 C459.475 273.283 457.148 273.879 455.416 275.072 C453.685 276.265 452.819 277.938 452.819 280.093 C452.819 282.401 453.916 284.133 456.109 285.287 C458.302 286.441 461.014 287.673 464.246 288.981 L473.942 292.905 C478.559 294.752 482.195 297.292 484.85 300.523 C487.505 303.755 488.832 308.026 488.832 313.336 C488.832 317.491 487.716 321.339 485.485 324.878 C483.253 328.418 480.021 331.265 475.789 333.42 C471.557 335.575 466.439 336.652 460.437 336.652 Z',
};
// il logo come SVG in linea: «NEX» (lettere) + blocco «US» (riquadro blu + lettere), così i pezzi si animano uno per uno
// Con «costruzione» (solo nell'intro) il logo porta anche la sua griglia di progetto: linee di base e delle maiuscole,
// bordi delle lettere e del riquadro, cerchi dei raccordi degli angoli; il riquadro si riempie dal basso (clipPath).
const GRIGLIA = {
  oriz: [209.735, 260.009, 335.267, 385.54],
  vert: [113.873, 172.856, 193.517, 241.765, 252.038, 314.946, 340.589, 506.758],
  angoli: [[365.534, 234.68], [481.813, 234.68], [481.813, 360.595], [365.534, 360.595]], r: 24.946,
};
const griglia = () => `<g class="nx-guida" aria-hidden="true">`
  + GRIGLIA.oriz.map(y => `<line class="gh" x1="72" y1="${y}" x2="548" y2="${y}"/>`).join('')
  + GRIGLIA.vert.map(x => `<line class="gv" x1="${x}" y1="186" x2="${x}" y2="409"/>`).join('')
  + GRIGLIA.angoli.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${GRIGLIA.r}"/>`).join('') + `</g>`;
export const logoNexus = (cls = '', { costruzione = false } = {}) => `<svg class="nx-logo ${cls}" viewBox="112 208 396 179" role="img" aria-label="ELSAP NEXUS">`
  + (costruzione ? `<defs><clipPath id="nx-taglio"><rect x="338" y="207" width="171" height="181"/></clipPath></defs>${griglia()}` : '')
  + `<g class="nx-nex"><path class="nx-l" d="${G.N}"/><polygon class="nx-l" points="${G.E}"/><path class="nx-l" d="${G.X}"/></g>`
  + `<g class="nx-blocco">${costruzione ? `<path class="nx-box-linea" d="${G.box}"/>` : ''}<path class="nx-box" d="${G.box}"${costruzione ? ' clip-path="url(#nx-taglio)"' : ''}/>`
  + `<g class="nx-us"><path class="nx-l" d="${G.U}"/><path class="nx-l" d="${G.S}"/></g></g></svg>`;

const EASE = 'cubic-bezier(.2,.8,.2,1)', EASE2 = 'cubic-bezier(.65,0,.35,1)';
const $ = s => document.querySelector(s);
const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- utilità (tutto si può saltare)
let salta = false, attese = [];
const aspetta = ms => salta ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); attese.push(() => { clearTimeout(t); r(); }); });
const A = (el, kf, o = {}) => el.animate(kf, { fill: 'forwards', easing: EASE, ...o, duration: salta ? 0 : (o.duration ?? 400), delay: salta ? 0 : (o.delay || 0) }).finished.catch(() => {});
function saltaTutto(radice) {
  salta = true; attese.splice(0).forEach(f => f());
  radice?.getAnimations?.({ subtree: true }).forEach(a => { try { a.finish(); } catch (e) { /* niente */ } });
}
const centri = L => L.map(l => { const r = l.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });

// ---------------------------------------------------------------- barra
export function nomeBarra() {
  const app = $('#appNome'); if (!app) return;
  app.innerHTML = logoNexus() + '<span class="nm-bar"></span>';
}

// il logo vola da dove è nato fino al suo posto nella barra
async function vola(da, dur) {
  const dest = $('#appNome .nx-logo'); if (!dest || !da) return;
  const r = da.getBoundingClientRect(), q = dest.getBoundingClientRect();
  let dy = 0; try { dy = new DOMMatrixReadOnly(getComputedStyle($('#barra')).transform).m42; } catch (e) { /* niente */ }   // la barra entra scivolando
  const c = document.createElement('div'); c.className = 'nm-volo';
  Object.assign(c.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  c.innerHTML = logoNexus();
  document.body.appendChild(c);
  da.style.visibility = 'hidden'; dest.style.opacity = 0;
  await c.animate([{ transform: 'none' }, { transform: `translate(${q.left - r.left}px, ${q.top - dy - r.top}px) scale(${q.width / r.width})` }],
    { duration: dur, easing: EASE2, fill: 'forwards' }).finished.catch(() => {});
  dest.style.opacity = 1; c.remove(); da.style.visibility = '';
}

// la rete: i reparti partono dai bordi e si uniscono nel riquadro «US»; gli altri punti si posano sulle lettere
function rete(cv, lettere, arrivi, D) {
  return new Promise(fine => {
    const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const P = [];
    lettere.forEach(l => { for (let i = 0; i < 6; i++) P.push({ sx: rnd(0, W), sy: rnd(0, H), tx: l.x + rnd(-.3, .3) * l.w, ty: l.y + rnd(-.36, .36) * l.h }); });
    for (let i = 0; i < 26; i++) { const x = rnd(0, W), y = rnd(0, H); P.push({ sx: x, sy: y, tx: x + rnd(-40, 40), ty: y + rnd(-40, 40), amb: 1 }); }
    const cx = W / 2, cy = H / 2, rx = Math.min(W * .42, 620), ry = Math.min(H * .38, 330);
    REPARTI.forEach((n, i) => {
      const ang = -Math.PI / 2 + i * Math.PI * 2 / REPARTI.length + Math.PI / REPARTI.length, d = arrivi[i % arrivi.length];
      P.push({ n, sx: cx + Math.cos(ang) * rx, sy: cy + Math.sin(ang) * ry, tx: d[0], ty: d[1], rep: 1, rit: i * .025 });
    });
    const R = 150, t0 = performance.now(), io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    ctx.font = '500 12px "Plex Mono", monospace';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.textAlign = 'center';
    (function frame(now) {
      const t = salta ? 1 : Math.min(1, (now - t0) / D), e = io(t);
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {   // i reparti restano fermi un momento (si leggono), poi convergono
        const k = p.rep ? io(Math.min(1, Math.max(0, (t - .28 - p.rit) / .6))) : e;
        p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y), rr = a.rep && b.rep ? R * 2.2 : R;
        if (d < rr) { ctx.strokeStyle = `rgba(42,155,227,${(1 - d / rr) * (a.rep && b.rep ? .6 : .45)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (const p of P) {
        ctx.fillStyle = p.amb ? 'rgba(108,192,245,.35)' : 'rgba(143,211,255,.95)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.rep ? 4.5 : 1.7, 0, 7); ctx.fill();
        if (p.rep) {
          ctx.strokeStyle = 'rgba(143,211,255,.5)'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, 7); ctx.stroke();
          const a = Math.min(1, t / .12) * (1 - Math.min(1, Math.max(0, (t - .62) / .25)));
          if (a > 0) { ctx.fillStyle = `rgba(243,247,250,${a})`; ctx.fillText(p.n.toUpperCase(), p.x, p.y - 22); }
        }
      }
      if (t < 1) requestAnimationFrame(frame); else fine();
    })(t0);
  });
}

// ---------------------------------------------------------------- ingresso (dopo l'accesso): circa 7,5 secondi
export async function nomeIntro() {
  const tit = $('#introTit'), sub = $('.intro-sub'); if (!tit) return;
  tit.innerHTML = logoNexus('nx-entra', { costruzione: true });
  if (sub) sub.textContent = NOME.firma;
  const svg = tit.querySelector('svg');
  if (fermo()) { svg.classList.remove('nx-entra'); svg.querySelector('.nx-guida')?.remove(); svg.querySelector('.nx-box-linea')?.remove(); svg.querySelector('.nx-box').removeAttribute('clip-path'); if (sub) sub.style.opacity = 1; return; }
  salta = false;
  const linea = svg.querySelector('.nx-box-linea'), taglio = svg.querySelector('#nx-taglio rect');
  const nex = [...svg.querySelectorAll('.nx-nex .nx-l')], us = [...svg.querySelectorAll('.nx-us .nx-l')];
  const guide = [...svg.querySelectorAll('.nx-guida line')], cerchi = [...svg.querySelectorAll('.nx-guida circle')];
  // ogni contorno parte «non disegnato»: si traccia come una penna (stroke-dashoffset)
  const traccia = el => { const L = el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = L; return L; };
  const Lb = traccia(linea);
  // gli otto punti d'arrivo dei reparti: i centri dei quattro raccordi degli angoli e le quattro metà dei lati del riquadro
  const b = linea.getBoundingClientRect(), cc = centri(cerchi);
  const arrivi = [[cc[0].x, cc[0].y], [b.left + b.width / 2, b.top], [cc[1].x, cc[1].y], [b.right, b.top + b.height / 2],
    [cc[2].x, cc[2].y], [b.left + b.width / 2, b.bottom], [cc[3].x, cc[3].y], [b.left, b.top + b.height / 2]];
  const cv = document.createElement('canvas'); cv.className = 'nm-rete'; $('#intro').prepend(cv);
  const D = 3000;
  await Promise.all([
    rete(cv, centri([...nex, ...us]), arrivi, D),
    // 1,5 s: mentre i reparti si avvicinano, si apre la griglia di progetto
    (async () => {
      await aspetta(1500);
      guide.forEach((l, i) => A(l, [{ opacity: 0, transform: l.classList.contains('gh') ? 'scaleX(0)' : 'scaleY(0)' }, { opacity: .5, transform: 'none' }],
        { duration: 700, delay: i * 45, easing: EASE2 }));
      await aspetta(400);
      cerchi.forEach((c, i) => A(c, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: .7, transform: 'none' }], { duration: 500, delay: i * 70 }));
    })(),
    // 2,16 s: il contorno del riquadro «US» si traccia passando per i punti dove arrivano i reparti
    (async () => { await aspetta(D * .72); await A(linea, [{ strokeDashoffset: Lb }, { strokeDashoffset: 0 }], { duration: 1000, easing: EASE2 }); })(),
  ]);
  A(cv, [{ opacity: 1 }, { opacity: 0 }], { duration: 800 }).then(() => cv.remove());
  // il riquadro si riempie dal basso; il contorno e i raccordi di costruzione si spengono; «US» si traccia e si riempie
  const disegna = (l, i, passo, dur) => {
    const L = traccia(l); l.style.stroke = '#fff';
    return A(l, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, delay: i * passo, easing: 'cubic-bezier(.45,0,.2,1)' })
      .then(() => Promise.all([A(l, [{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 260 }), A(l, [{ strokeOpacity: 1 }, { strokeOpacity: 0 }], { duration: 260 })]));
  };
  await Promise.all([
    A(taglio, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 620, easing: 'cubic-bezier(.7,0,.2,1)' }),
    A(linea, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 420 }),
    ...cerchi.map(c => A(c, [{ opacity: .7 }, { opacity: 0 }], { duration: 380, delay: 300 })),
    ...us.map((l, i) => aspetta(100).then(() => disegna(l, i, 110, 420))),
  ]);
  await aspetta(250);
  // «NEX»: le tre lettere si tracciano una dopo l'altra sulla griglia, poi si riempiono
  await Promise.all(nex.map((l, i) => disegna(l, i, 120, 480)));
  // la griglia si ritira: resta il logotipo pulito
  await Promise.all(guide.map((l, i) => A(l, [{ opacity: .5, transform: 'none' }, { opacity: 0, transform: l.classList.contains('gh') ? 'scaleX(0)' : 'scaleY(0)' }],
    { duration: 300, delay: i * 12, easing: EASE2 })));
  svg.querySelector('.nx-guida')?.remove();
  // il logo si apre: NEX ← → US, con le due letture
  const gN = svg.querySelector('.nx-nex'), gU = svg.querySelector('.nx-blocco'), s = svg.getBoundingClientRect().width / 396, g = 22;
  const caps = NOME.letture.map((t, i) => {
    const el = document.createElement('span'); el.className = 'nm-cap'; el.textContent = t;
    const r = (i ? gU : gN).getBoundingClientRect(), base = tit.getBoundingClientRect();
    el.style.left = `${r.left + r.width / 2 - base.left + (i ? g : -g) * s}px`;
    tit.appendChild(el); return el;
  });
  await Promise.all([
    A(gN, [{ transform: 'none' }, { transform: `translateX(${-g}px)` }], { duration: 620, easing: EASE2 }),
    A(gU, [{ transform: 'none' }, { transform: `translateX(${g}px)` }], { duration: 620, easing: EASE2 }),
    ...caps.map((c, i) => A(c, [{ opacity: 0, transform: 'translate(-50%, 8px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 450, delay: 250 + i * 140 })),
  ]);
  await aspetta(1400);
  await Promise.all([
    ...caps.map(c => A(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 })),
    A(gN, [{ transform: `translateX(${-g}px)` }, { transform: 'none' }], { duration: 520, delay: 140, easing: EASE2 }),
    A(gU, [{ transform: `translateX(${g}px)` }, { transform: 'none' }], { duration: 520, delay: 140, easing: EASE2 }),
  ]);
  caps.forEach(c => c.remove());
  if (sub) A(sub, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 600 });
}

// dall'intro alla Dashboard: il logo va nella barra
export async function nomeEntra() {
  const svg = $('#introTit .nx-logo');
  saltaTutto($('#intro')); $('#intro .nm-rete')?.remove(); document.querySelectorAll('#introTit .nm-cap').forEach(c => c.remove());
  if (fermo() || !svg) return;
  await vola(svg, 760);
}

// ---------------------------------------------------------------- aree: solo il colore della linea, nessuna animazione ripetuta
export function nomeArea(id) {
  const app = $('#appNome'); if (!app) return;
  app.classList.toggle('in-area', !!AREE[id]);
  if (AREE[id]) app.style.setProperty('--area', AREE[id]);
}
