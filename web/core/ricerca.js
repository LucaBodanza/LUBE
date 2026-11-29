// ELSAP NEXUS — cervello della ricerca: parti pure, senza DOM (si provano con node sorgenti/test/t_ricerca.mjs)
// Il motore dell'Interrogatore (dalle parole al prodotto) sta qui; cerca.js ci mette solo la pagina.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tutti i codici di una scheda (mai «+N»): codice, e accanto il nome alternativo se c'è.
export function codiciHtml(lista) {
  return lista.map(o => `<span>${esc(o.c)}</span>` + (o.a && o.a[0] ? `<span class="alt">${esc(o.a[0])}</span>` : '')).join('');
}

export const norm = t => String(t).toUpperCase().replace(/[\s.\-_/–,+]/g, '');
export const senzaAccenti = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const numero = v => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(v)); return m ? parseFloat(m[0].replace(',', '.')) : Infinity; };

// Numero del catalogo come si vede: Connessione «01», Elettronica Industriale «EI 01», Sistemi Elettromeccanici «SE 01».
// (numero interno = comparto × 100 + numero visibile: senza la sigla l'EI 01 e il Connessione 01 si confonderebbero)
export const SIGLA_CAT = { 'elettronica-industriale': 'EI', 'sistemi-elettromeccanici': 'SE' };
export function nCat(n, cat = {}) {
  const c = cat[n], s = c && SIGLA_CAT[c.comparto], v = c?.num ?? (n >= 100 ? n % 100 : n);
  return (s ? s + ' ' : '') + String(v).padStart(2, '0');
}
export const etichettaCat = (n, cat = {}) => cat[n] ? `${nCat(n, cat)} · ${cat[n].nome}` : '';
// Dall'etichetta («EI 01 · Alimentatori Industriali») al numero interno del catalogo (101), o null.
export function numeroCat(etichetta, cat = {}) {
  for (const n of Object.keys(cat)) if (etichettaCat(n, cat) === etichetta) return +n;
  return null;
}

// Caratteristiche che il catalogo dice a parole ma non come caratteristica: le ricavo, senza toccare quelle che ci sono.
function completa(o, c) {
  const f = o.f, testo = ((o.t || '') + ' ' + (o.s || []).join(' ') + ' ' + (o.b || '')).toLowerCase();
  // volanti (M16, DIN, Miniatura, Eco-Mate, alimentazione): si montano sul cavo
  if (!f.tipo && /\bvolant[ei]\b/.test(testo)) f.tipo = 'A cablare';
  // RAST e simili: le sezioni «per circuito stampato» sono da scheda anche quando la riga non lo dice
  if (!f.tipo && /per circuito stampato/.test(testo)) f.tipo = 'Da pannello / PCB';
  // accessori FRIWO: la forma del connettore di uscita vale come uscita del cavo
  if (!f.uscita && f.forma === 'diritto') f.uscita = 'Diritto';
  if (!f.uscita && f.forma === 'angolato') f.uscita = '90°';
  // catalogo «Accessori» (Elettronica Industriale): adattatori di rete e di uscita, cavi (con cavo), il resto accessori
  if (!f.tipo && /^accessori$/i.test(c?.nome || '')) f.tipo = /adapter|adattator/.test(testo) ? 'Adattatore' : /\bcav[oi]\b|cords?\b|cables?\b/.test(testo) ? 'Con cavo' : 'Accessori';
}

// Prodotti pronti per la ricerca: solo quelli dei cataloghi noti (cat = { numero: catalogo }), con testo di ricerca e catalogo per esteso.
export function prepara(prodotti, cat = {}) {
  const P = prodotti.filter(o => cat[o.n]);
  for (const o of P) {
    completa(o, cat[o.n]);
    o.f.cat = etichettaCat(o.n, cat);
    o._x = norm(o.c) + ' ' + o.a.map(norm).join(' ');
    o._w = senzaAccenti([o.c, o.a.join(' '), o.t, o.b, o.d, o.s.join(' '), Object.values(o.f).join(' ')].join(' '));
  }
  return P;
}
// Contesto del motore: i prodotti, i cataloghi e i valori già raccolti per caratteristica (niente stato globale)
export const contesto = (P, cat = {}) => ({ P, cat, VAL: {} });

// Dalle parole alle caratteristiche. Ogni concetto: come si dice (in italiano e in inglese) → caratteristica e valori.
// 'alt' = più strade equivalenti (basta una); 'peso' serve a decidere cosa togliere per ultimo se non si trova niente.
const CONCETTI = [
  // --- prima le espressioni lunghe che altrimenti verrebbero prese a pezzi dalle regole generali (cavo, spina, presa, incasso, potenza…)
  // RAST (Lumberg serie 33/35/36): passo 1,5 / 2,5 → catalogo 25; passo 5 / 7,5 → catalogo 26
  { rx: /\brast ?(1[.,]5|2[.,]5)( power)?\b|\bpasso (1[.,]5|2[.,]5)( ?mm)?\b/, k: 'cat', v: (m, x) => catPerNumero(x, 25), dico: m => 'RAST ' + (m[1] || m[3]).replace('.', ',') },
  { rx: /\brast ?(5|7[.,]5)( power)?\b|\bpasso (5|5[.,]0|7[.,]5)( ?mm)?\b/, k: 'cat', v: (m, x) => catPerNumero(x, 26), dico: m => 'RAST ' + (m[1] || m[3]).replace('.', ',') },
  { rx: /\brast\b/, k: 'cat', v: (m, x) => catPerNumero(x, 25, 26), dico: 'RAST' },
  { rx: /per (cavo|filo) singolo|(cavo|filo) singolo|single wire/, alt: [{ k: '_t', v: ['per cavo singolo'] }], largo: false, dico: 'per cavo singolo' },
  // connettori di alimentazione a spinotto (jack DC, Lumberg serie 16): la misura dello spinotto, come la scrive il catalogo
  { rx: /\b(\d)[,.](\d{1,2}) ?(mm)? ?[x×] ?(\d)[,.](\d) ?(mm)?\b/, alt: [{ k: '_t', v: m => [`${m[1]}.${m[2]} mm x ${m[4]}.${m[5]}`, `${m[1]},${m[2]} × ${m[4]},${m[5]}`] }], largo: false, dico: m => `spinotto ${m[1]},${m[2]} × ${m[4]},${m[5]} mm` },
  { rx: /\bjack\b|connettor\w* di alimentazione|pres\w* di alimentazione|spin\w* di alimentazione|spinott\w* (dc|di alimentazione)|\bdc ?(jack|plug|socket)\b|\bbarrel\b|\b2[,.]35 ?(mm)? ?x ?0[,.]7\b|\b4[,.]0 ?(mm)? ?x ?1[,.]7\b/, k: 'cat', v: (m, x) => catPerNumero(x, 24), dico: 'connettore di alimentazione (jack)' },
  // Elettronica Industriale (FRIWO): alimentatori, caricabatterie, battery pack, adattatori
  { rx: /\b(100|110|115|120|200|220|230) ?(-|–|\/|a) ?(240|250|264) ?v?(olt)? ?(ac|ca)?\b|ingresso universale|universal input|tensione di rete/, k: 'vin', v: (m, x) => valoriCon(x, 'vin', ' V AC'), dico: 'ingresso da rete (V AC)' },
  { rx: /spin\w* (di rete )?intercambiabil\w*|adattator\w* (di rete )?intercambiabil\w*|interchangeable/, alt: [{ k: 'montaggio', v: ['Spina intercambiabile'] }, { k: '_t', v: ['primary adapter'] }], largo: false, dico: 'spina di rete intercambiabile' },
  { rx: /da tavolo|desktop|da banco|table ?top/, k: 'montaggio', v: ['Da tavolo'], dico: 'da tavolo' },
  { rx: /spina fissa|wall ?plug|da muro|a muro/, k: 'montaggio', v: ['Spina fissa'], dico: 'spina fissa (da muro)' },
  { rx: /da incasso|\bincasso\b|open ?frame|built-?in/, alt: [{ k: 'montaggio', v: ['Da incasso'] }, { k: 'tipo', v: ['Da pannello / PCB'] }], largo: false, dico: 'da incasso' },
  { rx: /caricabatteri\w*|carica ?batteri\w*|caricator\w*|charger\w*/, k: 'cat', v: (m, x) => catPerNumero(x, 103), dico: 'caricabatterie' },
  { rx: /battery ?pack|pacc\w* (di )?batteri\w*|\bbatteri[ae]\b|e-?mobility/, k: 'cat', v: (m, x) => catPerNumero(x, 103), dico: 'batterie / battery pack' },
  { rx: /alimentator\w*|power ?suppl\w*|\bpsu\b|switching|trasformator\w*/, k: 'cat', v: (m, x) => catPerNumero(x, 101, 102), dico: 'alimentatore' },
  { rx: /medical\w*|medicale|ospedal\w*|elettromedical\w*|sanitari\w*/, k: 'uso', v: ['Medicale'], dico: 'uso medicale' },
  { rx: /\bite\b|informatic\w*|ufficio|office|telecomunicazion\w*/, k: 'uso', v: ['ITE'], dico: 'uso ITE (informatica e ufficio)' },
  { rx: /li-?ion\w*|\blitio\b|lithium|li-?po\w*/, k: 'chimica', v: (m, x) => valoriCon(x, 'chimica', 'Li-Ion'), dico: 'Li-Ion' },
  { rx: /piombo|\bpb\b|lead[- ]acid|\bagm\b|\bsla\b/, k: 'chimica', v: (m, x) => valoriCon(x, 'chimica', 'Piombo'), dico: 'piombo' },
  { rx: /\bnimh\b|nichel[- ]?metal\w*/, k: 'chimica', v: (m, x) => valoriCon(x, 'chimica', 'NiMH'), dico: 'NiMH' },
  { rx: /\bnicd\b|nichel[- ]?cadmio/, k: 'chimica', v: (m, x) => valoriCon(x, 'chimica', 'NiCd'), dico: 'NiCd' },
  { rx: /\b(\d{1,2}) ?(celle|cell[ae]|cells)\b/, k: 'celle', v: (m, x) => valoriComprendono(x, 'celle', +m[1]), dico: m => m[1] + ' celle' },
  { rx: /\b(\d{1,4}(?:[.,]\d+)?) ?(w|watt)\b/, k: 'w', v: (m, x) => valoriNum(x, 'w', parseFloat(m[1].replace(',', '.')), 'min'), dico: m => `almeno ${m[1]} W` },
  { rx: /adattator\w* primari\w*|primary adapter\w*|spin\w* di rete|adattator\w* (di|per la) (rete|presa)|adattator\w* (da|per il) viaggio/, alt: [{ k: '_t', v: ['primary adapter'] }], largo: false, dico: 'adattatore di rete (primario)' },
  { rx: /coassial\w*|coaxial|adattator\w* secondar\w*|spinott\w* di uscita|connettor\w* di uscita/, alt: [{ k: '_t', v: ['coaxial', 'adattatori secondari'] }], largo: false, dico: 'connettore di uscita (coassiale)' },
  ...[['regno unito|\\buk\\b|ingles\\w*|britannic\\w*|inghilterra', /regno unito/i, 'Regno Unito'], ['europ\\w*|schuko', /europa/i, 'Europa'], ['australi\\w*', /australia/i, 'Australia'],
    ['\\busa\\b|americ\\w*|stati uniti', /usa/i, 'USA'], ['giappon\\w*|japan\\w*', /giappone/i, 'Giappone'], ['sud ?afric\\w*|south africa', /sudafrica/i, 'Sudafrica'], ['brasil\\w*|brazil\\w*', /brasile/i, 'Brasile'],
    ['\\bcorea\\b|korea\\w*|corean\\w*', /corea|korea/i, 'Corea'], ['\\bcina\\b|cines\\w*|china', /cina/i, 'Cina'], ['\\bindia\\b|indian\\w*', /india/i, 'India'], ['argentin\\w*', /argentina/i, 'Argentina'],
    ['presa iec|\\biec c\\d+\\b', /iec/i, 'presa IEC']]
    .map(([dire, rx, nome]) => ({ rx: new RegExp(dire), k: 'paese', v: (m, x) => valori(x, 'paese').filter(v => rx.test(v)), dico: 'spina ' + nome })),
  { rx: /\b(ner[oia]|bianc[oaih]+|ross[oia]|blu|verd[ei]|giall[oia]|arancio(ne)?|viola|grigi[oa])\b/, k: 'colore', v: (m, x) => valori(x, 'colore').filter(v => v.startsWith(m[1].slice(0, 4))), dico: m => 'colore ' + m[1] },
  // famiglie Connessione 16–23
  { rx: /eco ?[-|]? ?mate|ecomate|amphenol|tuchel/, k: 'cat', v: (m, x) => catPerNumero(x, 16), dico: 'Eco-Mate' },
  { rx: /\baisg\b|antenn\w*|\bret\b|tilt elettric\w*/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 19) }], largo: false, dico: 'M16 AISG (antenne)' },
  { rx: /\bm ?16 ?b\b( (a |con )?(baionett\w*|bayonet))?/, k: 'cat', v: (m, x) => catPerNumero(x, 21), dico: 'M16B a baionetta' },
  { rx: /baionett\w*|bayonet/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 21, 14, 11, 15) }], largo: false, dico: 'innesto a baionetta' },
  { rx: /guida din|din rail|barra din/, k: 'cat', v: [], dico: '' },      // la guida DIN non è un connettore DIN: la parola si toglie e basta
  { rx: /\bdin\b|connettor\w* din\b/, k: 'cat', v: (m, x) => catPerNumero(x, 22), dico: 'DIN' },
  { rx: /miniatur\w*|subminiatur\w*/, k: 'cat', v: (m, x) => catPerNumero(x, 23), dico: 'miniatura' },
  // tipo
  { rx: /\b(a|da) cablare\b|\bcablare\b|\bcablabil\w*|da montare|da assemblare|field (attachable|installable)|volante|sfus[oi]\b|senza cavo/, k: 'tipo', v: ['A cablare'], dico: 'a cablare (si monta sul cavo)' },
  { rx: /\bcon cavo\b|precablat\w*|pre-?assemblat\w*|sovrastampat\w*|costampat\w*|moldizzat\w*|cordset|prolunga|\bcavett[oi]\b|cavo gia|patch/, k: 'tipo', v: ['Con cavo', 'Cavo con due connettori'], dico: 'già con cavo' },
  { rx: /\bcav[oi]\b/, k: 'tipo', v: ['Con cavo', 'Cavo con due connettori'], dico: 'con cavo' },
  { rx: /due connettori|doppio connettore|maschio[- ]femmina|double[- ]ended|da entrambi i lati|prolunga/, k: 'tipo', v: ['Cavo con due connettori'], dico: 'cavo con due connettori' },
  { rx: /\bpannello\b|da incasso|incasso|flangia\w*|passaparete|\bpcb\b|circuito stampato|scheda elettronica|da scheda|receptacle|presa da quadro|a quadro|retro ?quadro/, k: 'tipo', v: ['Da pannello / PCB'], dico: 'da pannello o da scheda' },
  { rx: /adattator\w*|sdoppiator\w*|splitter|derivazione a t|\ba t\b/, k: 'tipo', v: ['Adattatore'], dico: 'adattatore' },
  { rx: /modul[oi] (i\/?o|di ingress\w+|remot\w+)|\bi\/o\b|ingressi e uscite|io-?link master|\bmaster\b/, k: 'tipo', v: ['Modulo I/O'], dico: 'modulo I/O' },
  { rx: /distributor\w*|ripartitor\w*|scatola di derivazione|box passiv\w*|multipresa/, k: 'tipo', v: ['Distributore'], dico: 'distributore passivo' },
  { rx: /accessori\w*|tapp[oi]\b|guarnizion\w*|cappucci\w*|ricambi\w*/, k: 'tipo', v: ['Accessori'], dico: 'accessori' },
  // formato
  { rx: /\bm ?(5|8|12|16|23|40)\b/, k: 'formato', v: m => ['M' + m[1]], dico: m => 'M' + m[1] },
  { rx: /7\/8/, k: 'formato', v: ['7/8"'], dico: '7/8"' },
  { rx: /\brj ?45\b/, k: 'formato', v: ['RJ45'], dico: 'RJ45' },
  { rx: /\b(forma|form|tipo|type) ([abc])\b/, k: 'formato', v: m => ['Forma ' + m[2].toUpperCase()], dico: m => 'forma ' + m[2].toUpperCase() },
  { rx: /x-?lok/, k: 'cat', v: (m, x) => catPerNumero(x, 15), dico: 'X-Lok' },
  { rx: /\b(large|standard|middle|mini|micro) size\b/, k: 'formato', v: m => ['X-Lok ' + m[1][0].toUpperCase() + m[1].slice(1)], dico: m => 'X-Lok ' + m[1] },
  // codifica
  { rx: /\b([abdxlykst])[- ]?(cod\w*|codifica)\b|\bcodifica ([abdxlykst])\b/, k: 'codifica', v: m => [(m[1] || m[3]).toUpperCase()], dico: m => 'codifica ' + (m[1] || m[3]).toUpperCase() },
  // poli
  { rx: /\b(\d{1,2})\s?(poli|pin|contatti|vie|pol\b|pos\w*|fili|conduttori)\b|\b(poli|pin|contatti) (\d{1,2})\b/, k: 'poli', v: m => { const n = String(+(m[1] || m[4])); return [n, n + '+PE', (n - 1) + '+PE']; }, dico: m => (m[1] || m[4]) + ' poli' },
  // genere
  { rx: /\bfemmin\w*|\bfemale\b|\bpresa\b|con (i )?fori|bussol\w*/, k: 'genere', v: ['Femmina', 'Maschio + Femmina'], dico: 'femmina' },
  { rx: /\bmaschi\w*|\bmale\b|\bspina\b|spinott\w*|con (i )?pin\b/, k: 'genere', v: ['Maschio', 'Maschio + Femmina'], dico: 'maschio' },
  // uscita
  { rx: /90 ?°|90 gradi|\bangol\w*|a squadra|a gomito|\ba l\b|piegat\w*/, k: 'uscita', v: ['90°'], dico: 'uscita a 90°' },
  { rx: /\bdiritt\w*|\bdritt\w*|assial\w*|\blinear\w*|straight/, k: 'uscita', v: ['Diritto'], dico: 'uscita diritta' },
  // schermatura
  { rx: /non schermat\w*|senza scherm\w*|unshielded/, k: 'schermo', v: ['Non schermato'], dico: 'non schermato' },
  { rx: /schermat\w*|shielded|\bemc\b|disturbi (elettromagnetici|elettrici)|interferenz\w*/, k: 'schermo', v: ['Schermato'], dico: 'schermato' },
  // connessione
  { rx: /\ba vite\b|\bvite\b|morsett\w* a vite|screw/, k: 'conn', v: ['Vite'], dico: 'connessione a vite' },
  { rx: /\bcrimp\w*|a crimpare/, k: 'conn', v: ['Crimp'], dico: 'a crimpare' },
  { rx: /a saldare|saldatur\w*|\bsolder\w*/, k: 'conn', v: ['A saldare'], dico: 'a saldare' },
  { rx: /a molla|push-?in|senza attrezzi|innesto rapido dei fili/, k: 'conn', v: ['A molla', 'IDC'], dico: 'a molla / senza attrezzi' },
  { rx: /\bidc\b|perforazione/, k: 'conn', v: ['IDC'], dico: 'IDC' },
  // IP
  { rx: /\bip ?(\d{2}k?)\b/, k: 'ip', v: (m, x) => valoriCon(x, 'ip', 'IP' + m[1].toUpperCase()), dico: m => 'IP' + m[1].toUpperCase() },
  { rx: /lavaggi\w*|alta pressione|idropulitric\w*|alimentare|food|washdown/, k: 'ip', v: (m, x) => valoriCon(x, 'ip', 'IP69K'), dico: 'lavaggi ad alta pressione (IP69K)' },
  { rx: /imper?meabil\w*|stagn\w*|\bacqua\b|umid\w*|all'?aperto|esterno|pioggia|immersion\w*/, k: 'ip', v: (m, x) => [...valoriCon(x, 'ip', 'IP67'), ...valoriCon(x, 'ip', 'IP68'), ...valoriCon(x, 'ip', 'IP69K')], dico: 'protetto da acqua (IP67 o più)' },
  // materiale
  { rx: /\binox\b|acciaio inox|inossidabile/, k: 'mat', v: ['Inox'], dico: 'inox' },
  { rx: /metall\w*|ghiera metall\w*|\bottone\b/, k: 'mat', v: ['Metallo'], dico: 'metallo' },
  { rx: /plastic\w*/, k: 'mat', v: ['Plastica'], dico: 'plastica' },
  // tensione, corrente, lunghezza
  { rx: /\b(\d{1,4}(?:[.,]\d+)?)\s?v(olt|ac|dc|cc|ca)?\b/, k: 'v', v: (m, x, frase) => tensione(x, parseFloat(m[1].replace(',', '.')), frase), dico: (m, frase) => PER_ALIMENTARE.test(frase) ? `${m[1]} V` : `almeno ${m[1]} V` },
  { rx: /\b(\d{1,3}(?:[.,]\d)?)(a\b|\s?amp\w*)/, k: 'a', v: (m, x) => valoriNum(x, 'a', parseFloat(m[1].replace(',', '.')), 'min'), dico: m => `almeno ${m[1]} A` },
  { rx: /\b(\d{1,3}(?:[.,]\d+)?)\s?(m|mt|metri|metro)\b/, k: 'lung', v: (m, x) => valoriNum(x, 'lung', parseFloat(m[1].replace(',', '.')), 'uguale'), dico: m => `cavo da ${m[1]} m` },
  // protocolli e mondi applicativi
  { rx: /profibus/, alt: [{ k: 'proto', v: ['PROFIBUS'] }, { k: 'codifica', v: ['B'] }], dico: 'Profibus (codifica B)' },
  { rx: /profinet|ethercat|ethernet\/?ip|industrial ethernet/, alt: [{ k: 'proto', v: ['PROFINET', 'EtherCAT', 'EtherNet/IP', 'Ethernet', 'Ethernet Cat.5e', 'Ethernet Cat.6A', 'Ethernet Cat.6'] }, { k: 'codifica', v: ['D', 'X'] }, { k: 'formato', v: ['RJ45'] }], dico: 'Ethernet industriale' },
  { rx: /\bethernet\b|\bdati\b|\brete\b|\blan\b|trasmissione dati|\bcat\.? ?(5e?|6a?|7)\b|gigabit/, alt: [{ k: 'proto', v: ['Ethernet', 'Ethernet Cat.5e', 'Ethernet Cat.6A', 'Ethernet Cat.6', 'PROFINET', 'EtherCAT', 'EtherNet/IP', 'Single Pair Ethernet'] }, { k: 'codifica', v: ['D', 'X'] }, { k: 'formato', v: ['RJ45'] }], dico: 'dati / Ethernet' },
  { rx: /single pair|\bspe\b|monocoppia|una coppia/, alt: [{ k: 'proto', v: ['Single Pair Ethernet'] }, { k: 'cat', v: (m, x) => catPerNumero(x, 9) }], dico: 'Single Pair Ethernet' },
  { rx: /io-?link/, alt: [{ k: 'proto', v: ['IO-Link'] }], dico: 'IO-Link' },
  { rx: /canopen|devicenet|\bcan\b/, alt: [{ k: 'proto', v: ['CANopen', 'DeviceNet'] }, { k: 'codifica', v: ['A'] }], dico: 'CAN / DeviceNet' },
  { rx: /\busb\b/, alt: [{ k: 'proto', v: ['USB'] }, { k: 'formato', v: ['USB'] }], dico: 'USB' },
  { rx: /alimentazion\w*|\bpotenza\b|\bpower\b|\bmotor\w*|azionament\w*|inverter|carico elettrico|forza motrice/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 3) }, { k: 'codifica', v: ['L', 'K', 'S', 'T'] }, { k: 'formato', v: ['7/8"', 'RD24', 'M23', 'M40'] }], dico: 'alimentazione / potenza' },
  { rx: /sensor\w*|attuator\w*|fotocellul\w*|prossimit\w*|finecorsa|trasduttor\w*|encoder/, alt: [{ k: 'codifica', v: ['A'] }, { k: 'cat', v: (m, x) => [...catPerNumero(x, 1), ...catPerNumero(x, 8)] }], dico: 'sensori e attuatori' },
  { rx: /elettrovalvol\w*|valvol\w*|solenoid\w*|pneumatic\w*|idraulic\w*|oleodinamic\w*|bobin\w*/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 7) }], dico: 'elettrovalvole' },
  { rx: /ferrovi\w*|\btren[oi]\b|rotabil\w*|railway|metropolitan\w*|\btram\b/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 13) }], dico: 'ferroviario' },
  { rx: /sicurezza|safety|emergenza/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 6) }], dico: 'sicurezza (Safety)' },
  { rx: /push-?pull|innesto rapido|aggancio rapido|sgancio rapido|senza avvitare|quick ?lock/, alt: [{ k: 'cat', v: (m, x) => [...catPerNumero(x, 14), ...catPerNumero(x, 11), ...catPerNumero(x, 15)] }], dico: 'innesto rapido' },
  { rx: /mpronto|m-?pronto/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 14) }], dico: 'MPronto' },
  { rx: /quicklock/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 11) }], dico: 'Quicklock' },
  { rx: /agricol\w*|movimento terra|macchine da cantiere|trattor\w*/, alt: [{ k: 'cat', v: (m, x) => catPerNumero(x, 4) }], dico: 'macchine agricole e da cantiere' },
];
// parole che non dicono niente sul prodotto
const VUOTE = new Set('un uno una il lo la i gli le di del dello della dei degli delle a ad al allo alla ai agli alle da dal dalla in nel nella con su per tra fra e ed o che mi ci si serve servono cerco cercando vorrei voglio devo bisogno ho abbiamo avrei necessito trovare comprare acquistare ordinare tipo tensione corrente uscita ingresso specifico specifica giusto giusti giusta adatto adatta adatti buono qualcosa prodotto prodotti articolo codice connettore connettori connessione connessioni applicazione applicazioni industriale industriali impianto impianti elettrico elettrici elettrica macchina macchine macchinario macchinari uso utilizzo sistema sistemi the for and with of to mio nostra nostro molto piu come quale quali essere deve devono sia sono anche ma se non'.split(' '));

function catPerNumero(x, ...n) { return n.filter(k => x.cat[k]).map(k => etichettaCat(k, x.cat)); }
function valori(x, k) { if (!x.VAL[k]) { const s = new Set(); for (const o of x.P) if (o.f[k]) s.add(o.f[k]); x.VAL[k] = [...s]; } return x.VAL[k]; }
function valoriCon(x, k, pezzo) { return valori(x, k).filter(v => v.includes(pezzo)); }
function valoriNum(x, k, n, modo) { return valori(x, k).filter(v => { const m = numero(v); return modo === 'min' ? m >= n && m < n * 40 : Math.abs(m - n) < 0.001; }); }
// valori che comprendono n: «3», «2–6», «10.8–11.4 V», «3, 4»
function valoriComprendono(x, k, n) {
  return valori(x, k).filter(v => {
    const s = String(v).replace(/(\d),(\d)/g, '$1.$2'), r = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/.exec(s);
    if (r) return n >= +r[1] - 1e-9 && n <= +r[2] + 1e-9;
    return (s.match(/\d+(?:\.\d+)?/g) || []).some(y => Math.abs(+y - n) < 0.001);
  });
}
// tensione: per alimentatori e caricabatterie conta il valore esatto in uscita, per i connettori basta che regga almeno quella
const PER_ALIMENTARE = /alimentator|caricabatter|carica ?batter|charger|power suppl|battery|batteri|uscita/;
const tensione = (x, n, frase) => PER_ALIMENTARE.test(frase) ? valoriComprendono(x, 'v', n) : valoriNum(x, 'v', n, 'min');

export function interpreta(frase, x) {
  let t = ' ' + senzaAccenti(frase).replace(/["“”]/g, '"') + ' ';
  const tutta = t, dico = (c, m) => typeof c.dico === 'function' ? c.dico(m, tutta) : c.dico;
  const vincoli = [];
  for (const c of CONCETTI) {
    const m = c.rx.exec(t);
    if (!m) continue;
    const alt = (c.alt || [{ k: c.k, v: c.v }]).map(a => ({ k: a.k, v: new Set(typeof a.v === 'function' ? a.v(m, x, tutta) : a.v) })).filter(a => a.v.size);
    t = t.replace(m[0], ' ');
    if (!alt.length) continue;
    const gia = vincoli.find(v => !c.alt && v.alt.length === 1 && v.alt[0].k === c.k && !v.multi);
    if (gia) { for (const x of alt[0].v) gia.alt[0].v.add(x); gia.dico += ' o ' + dico(c, m); continue; }
    vincoli.push({ alt, dico: dico(c, m), largo: c.largo ?? !!c.alt });
  }
  const resto = t.split(/[^a-z0-9/"-]+/).filter(w => w.length >= 3 && !VUOTE.has(w) && !/^\d+$/.test(w));
  return { vincoli, resto };
}

// k '_t' = una frase che deve stare nel testo del prodotto (titoli e sezioni del catalogo), per ciò che non è una caratteristica
const vaBene = (o, v) => v.alt.some(a => a.k === '_t' ? [...a.v].some(s => o._w.includes(s)) : a.v.has(o.f[a.k]));

// Dai vincoli ai prodotti: se non c'è niente con tutte le richieste, toglie una richiesta alla volta. x = contesto(prodotti, cat)
export function risolvi(vincoli, resto, x) {
  const tolti = [];
  let V = [...vincoli];
  const filtra = () => x.P.filter(o => V.every(v => vaBene(o, v)));
  let L = filtra();
  // niente con tutte le richieste: tolgo una richiesta alla volta, partendo dalle più generiche
  while (!L.length && V.length > 1) {
    let migliore = null;
    for (const v of V) {
      const prova = x.P.filter(o => V.every(y => y === v || vaBene(o, y)));
      if (prova.length && (!migliore || (v.largo && !migliore.v.largo) || (v.largo === migliore.v.largo && prova.length > migliore.L.length))) migliore = { v, L: prova };
    }
    if (!migliore) { const v = V.find(y => y.largo) || V[V.length - 1]; tolti.push(v); V = V.filter(y => y !== v); L = filtra(); continue; }
    tolti.push(migliore.v); V = V.filter(y => y !== migliore.v); L = migliore.L;
  }
  // le parole non capite: se si trovano nei testi dei prodotti servono a ordinare (e a filtrare, se bastano)
  const trovabili = resto.filter(w => L.some(o => o._w.includes(w)));
  if (trovabili.length) {
    for (const o of L) { o._p = 0; for (const w of trovabili) if (o._w.includes(w)) o._p += 1; }
    const tutti = L.filter(o => o._p === trovabili.length);
    if (tutti.length >= 1 && V.length) L = tutti; else if (!V.length) L = L.filter(o => o._p > 0);
    L.sort((a, b) => b._p - a._p || a.n - b.n || a.p - b.p);
  }
  const guidato = !V.length && !trovabili.length;       // niente di riconosciuto: si parte dalle domande, su tutti i prodotti
  // raggruppo per scheda (catalogo + pagina + blocco)
  const G = new Map();
  for (const o of L) {
    const id = `${o.n}|${o.p}|${o.b}`;
    if (!G.has(id)) G.set(id, { o, lista: [] });
    G.get(id).lista.push(o);
  }
  return { tolti, usate: trovabili, attivi: V, lista: L, gruppi: [...G.values()], guidato };
}

// Una risposta cliccata a una domanda (caratteristica k, valore v) → richiesta in più
export const vincoloRisposta = (k, v) => ({ alt: [{ k, v: new Set([v]) }], dico: k === 'poli' ? v + ' poli' : (k === 'cat' ? v.replace(/^(?:[A-Z]{2} )?\d+ · /, '') : v), largo: false });

// Frase → prodotti, come fa l'Interrogatore ma senza pagina. prodotti = già passati da prepara().
// opzioni.risposte = [{ k, v }]: le risposte date alle domande, come i clic nella pagina.
// opzioni.contesto = un contesto già costruito con contesto(prodotti, cat): si riusa tra una frase e l'altra (stessi risultati).
export function cercaFrase(frase, prodotti, cat = {}, opzioni = {}) {
  const x = opzioni.contesto || contesto(prodotti, cat);
  const { vincoli, resto } = interpreta(frase, x);
  for (const r of opzioni.risposte || []) vincoli.push(vincoloRisposta(r.k, r.v));
  return { vincoli, ...risolvi(vincoli, resto, x) };
}

// La frase che direbbe una persona partendo dalle caratteristiche di un prodotto (serve all'autotest di tutti i prodotti).
// Ogni valore diventa una parola che i CONCETTI capiscono; se un valore non ha parola (RD24, 4+FE…) resta fuori e viene segnalato.
const parolaDa = (m, v) => Object.hasOwn(m, v) ? m[v] : null;      // solo chiavi proprie (niente «constructor»…)
const PAROLA_TIPO = { 'A cablare': 'a cablare', 'Con cavo': 'con cavo', 'Cavo con due connettori': 'cavo con due connettori', 'Da pannello / PCB': 'da pannello', 'Adattatore': 'adattatore', 'Modulo I/O': 'modulo i/o', 'Distributore': 'distributore', 'Accessori': 'accessori' };
const PAROLA_GENERE = { 'Maschio': 'maschio', 'Femmina': 'femmina', 'Maschio + Femmina': 'maschio femmina' };
const PAROLA_USCITA = { 'Diritto': 'diritto', '90°': '90 gradi' };
const parolaFormato = v => /^M(5|8|12|16|23|40)$/.test(v) || v === 'RJ45' || v === '7/8"' ? v
  : /^Forma [ABC]$/.test(v) ? v.toLowerCase()
  : /^X-Lok (Large|Standard|Middle|Mini|Micro)$/.test(v) ? 'X-Lok ' + v.slice(6).toLowerCase() + ' size' : null;
const parolaPoli = v => /^\d{1,2}(\+PE)?$/.test(v) ? parseInt(v, 10) + ' poli' : null;
const parolaCodifica = v => /^[ABDXLYKST]$/.test(v) ? 'codifica ' + v : null;
export function frasePerDettaglio(o) {
  const parole = [], senzaParola = [];
  const metti = (k, p) => { const v = o.f[k]; if (v == null || v === '') return; if (p == null) senzaParola.push({ k, v }); else parole.push(p); };
  metti('formato', o.f.formato == null ? null : parolaFormato(o.f.formato));
  metti('tipo', parolaDa(PAROLA_TIPO, o.f.tipo));
  metti('uscita', parolaDa(PAROLA_USCITA, o.f.uscita));
  metti('genere', parolaDa(PAROLA_GENERE, o.f.genere));
  metti('poli', o.f.poli == null ? null : parolaPoli(String(o.f.poli)));
  metti('codifica', o.f.codifica == null ? null : parolaCodifica(o.f.codifica));
  return { frase: parole.join(' '), senzaParola };
}
export const frasePer = o => frasePerDettaglio(o).frase;
