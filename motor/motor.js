/* KAGAMI 鏡 · motor
   Um relogio so: renderFrame(t) desenha o quadro do segundo t. O video de cada pessoa mora em cenas.js.
   Nada aqui usa setTimeout nem transition: tudo e funcao de t, por isso o render sai sempre igual. */
const W = 1080, H = 1920;
const $ = id => document.getElementById(id);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const P = (t, a, d) => cl((t - a) / (d || 1e-6));
const eOut = x => 1 - Math.pow(1 - x, 3);
const eIn = x => x * x * x;
const eIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eX = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const eB = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const mola = (t, a, d = .38) => { const x = P(t, a, d); return x <= 0 ? 0 : eB(x); };
const mistura = (a, b, k) => a + (b - a) * k;
const acaso = (a, b = 0) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const css = (el, o) => { if (el) for (const k in o) el.style[k] = o[k]; };
const num = (n, d = 0) => n.toLocaleString(window.ESTILO?.idioma || 'pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const digita = (s, t, a, d) => s.slice(0, Math.round(s.length * P(t, a, d)));
let _n = 0; const novoId = () => 'k' + (++_n);

// ---------- palavras: quando('ritmo') devolve o segundo em que a palavra e dita ----------
const PAL = window.PALAVRAS || [];
const limpa = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}%$@]/gu, '');
/* quando('ritmo')             1a vez que a palavra aparece
   quando('tres horas')        uma sequencia de palavras
   quando('ritmo', 2)          2a vez
   quando('ritmo', {depois:5}) 1a vez depois do segundo 5
   {fim:true}                  o fim da palavra, e nao o comeco */
function quando(frase, op = 1) {
  const o = typeof op === 'number' ? { vez: op } : op;
  const alvo = String(frase).split(/\s+/).map(limpa).filter(Boolean); let vez = o.vez || 1;
  for (let i = 0; i + alvo.length <= PAL.length; i++) {
    if (PAL[i].s < (o.depois || 0)) continue;
    if (alvo.every((a, j) => limpa(PAL[i + j].w) === a) && --vez === 0) return o.fim ? PAL[i + alvo.length - 1].e : PAL[i].s;
  }
  throw new Error(`quando('${frase}') nao achou essa palavra na fala. Confira palavras.json (o que foi ouvido) e use a grafia de la.`);
}

// ---------- efeitos sonoros: as pecas registram, o som.py toca ----------
const SONS = [];
function som(t, nome, db = 0) { if (nome && t != null && isFinite(t) && t >= 0) SONS.push({ t: +(+t).toFixed(3), som: nome, db }); }

// ---------- estilo ----------
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const luz = h => rgb(h).reduce((s, v, i) => s + [.2126, .7152, .0722][i] * Math.pow(v / 255, 2.2), 0);
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const FONTES = { inter: ['Inter', 900], anton: ['Anton', 400], bebas: ['Bebas Neue', 400], poppins: ['Poppins', 800], mono: ['JetBrains Mono', 700], serifa: ['Instrument Serif', 400], archivo: ['Archivo Black', 400], space: ['Space Grotesk', 700], bricolage: ['Bricolage Grotesque', 800], mao: ['Caveat', 700] };
let E = {}, CLARO = false;
function coresDe(f1, f2, tx, ds) {
  const sobre = contraste('#ffffff', ds) >= contraste('#111111', ds) * .62 ? '#ffffff' : '#111111';
  return { f1, f2, tx, ds, ds2: mix(ds, '#ffffff', .28), ds3: mix(ds, '#000000', .3), sobre, dsR: rgb(ds).join(','), txR: rgb(tx).join(','), f1R: rgb(f1).join(',') };
}
// cena com cor propria: o texto e o destaque se ajustam sozinhos para continuar legiveis
function coresDaCena(c) {
  const g = E.cores; if (!c.cor && !c.texto && !c.destaque) return null; const f = c.cor || g.fundo, op = [g.texto, g.fundo, '#FFFFFF', '#111111'];
  const tx = c.texto || (contraste(g.texto, f) >= 4.5 ? g.texto : op.sort((a, b) => contraste(b, f) - contraste(a, f))[0]);
  const ds = c.destaque || (contraste(g.destaque, f) >= 2.2 ? g.destaque : [g.apoio, tx].find(x => contraste(x, f) >= 3) || tx); return coresDe(f, c.cor2 || mix(f, '#000000', .22), tx, ds);
}
const PADRAO = {
  cores: { fundo: '#0E0D12', fundo2: '#24202E', texto: '#FFFFFF', destaque: '#E5341D', apoio: '#F2EBDD' },
  fundo: 'brilho', cartao: 'vidro', fonte: 'bricolage', fonte_texto: 'inter', cantos: 30, granulado: .05, camera: 1, transicao: 'zoom',
  legenda: { estilo: 'caixa', y: 1390, tamanho: 76, palavras: 3, maiusculas: false }
};
function estilo() {
  const u = window.ESTILO || {};
  E = { ...PADRAO, ...u, cores: { ...PADRAO.cores, ...(u.cores || {}) }, legenda: u.legenda === false ? false : { ...PADRAO.legenda, ...(u.legenda || {}) }, perfil: u.perfil || {} };
  const c = E.cores, r = document.documentElement.style; CLARO = luz(c.fundo) > .35;
  if (!u.cores?.fundo2) c.fundo2 = mix(c.fundo, CLARO ? '#000000' : '#ffffff', .1);
  const base = coresDe(c.fundo, c.fundo2, c.texto, c.destaque), v = { ...base, ap: c.apoio, sup: CLARO ? mix(c.fundo, '#ffffff', .6) : mix(c.fundo, '#ffffff', .08),
    ruim: '#F0443A', bom: '#23B26B', cantos: E.cantos + 'px', ft: `'${(FONTES[E.fonte] || FONTES.bricolage)[0]}'`, fp: (FONTES[E.fonte] || FONTES.bricolage)[1], fx: `'${(FONTES[E.fonte_texto] || FONTES.inter)[0]}'` };
  for (const k in v) r.setProperty('--' + k, v[k]); for (const k in base) r.setProperty('--g' + k, base[k]); // --g = cor geral: cartao solido usa ela mesmo em cena colorida
  document.body.className = `cart-${E.cartao} ${CLARO ? 'claro' : 'escuro'}`;
}
const classeFonte = f => FONTES[f] ? `font-family:'${FONTES[f][0]}';font-weight:${FONTES[f][1]};` : '';

// ---------- cenas ----------
let CFG = null, DUR = 10; const CENAS = [], VIDEOS = new Set();
window.KAGAMI = c => { CFG = c; };
const usaVideo = a => { if (/\.(mp4|mov|webm|mkv|m4v)$/i.test(a || '')) VIDEOS.add(a); return a; };
const DUR_TR = { corte: 0, zoom: .34, flash: .3, desliza: .42, sobe: .42, chicote: .3, gira: .5, iris: .5, espelho: .56, queda: .5 };
const SOM_TR = { zoom: 'whooshSuave', flash: 'flash', desliza: 'swipe', sobe: 'swipe', chicote: 'whooshForte', gira: 'whoosh', iris: 'transicao', espelho: 'espelho', queda: 'whoosh' };

function area(c) { // onde as pecas podem ficar: foge da legenda e dos botoes do Instagram/TikTok
  const l = E.legenda; if (!l || CFG.legenda === false || c.legenda === false) return [230, 1560];
  return l.y < 700 ? [l.y + l.tamanho + 60, 1500] : [230, l.y - 70];
}
function montar() {
  const palco = $('cenas'); const cs = CFG.cenas || [];
  cs.forEach((c, i) => {
    if (i && !(c.de > cs[i - 1].de)) throw new Error(`A cena ${i + 1} comeca em ${c.de}, antes da cena ${i} (${cs[i - 1].de}). As cenas precisam estar em ordem.`);
    const el = document.createElement('div'); el.className = 'cena'; const a = i === 0 ? 0 : c.de, b = c.ate ?? (cs[i + 1]?.de ?? DUR);
    const sobreBase = CFG.base && !c.cobre; const tipoF = c.fundo || E.fundo;
    if (c.base) usaVideo(c.base.arquivo || c.base);
    const cor = coresDaCena(c); if (cor) for (const k in cor) el.style.setProperty('--' + k, cor[k]);
    el.innerHTML = (sobreBase ? '' : `<div class="bg bg-${tipoF}"><i></i><b></b></div>`) +
      (c.base ? `<div class="base"><img class="vid" data-video="${c.base.arquivo || c.base}" data-inicio="${c.base.inicio ?? 0}" data-de="${a}"></div>` : '') + `<div class="cont"></div>`;
    const cont = el.querySelector('.cont'), col = document.createElement('div'); col.className = 'coluna ' + (c.lugar || 'centro');
    const [y0, y1] = area(c); css(col, { top: y0 + 'px', height: (y1 - y0) + 'px', gap: (c.espaco ?? 44) + 'px' }); cont.appendChild(col);
    const pecas = (c.pecas || []).filter(Boolean).map((p, j) => {
      const w = document.createElement('div'); w.className = 'peca p-' + p.nome; w.id = p.id; w.innerHTML = `<div class="mov">${p.html}</div>`; p.j = j;
      // 1o quadro do video nunca nasce vazio: a 1a peca ja comeca entrando. jaNaTela: true = parada e pronta desde o comeco da cena.
      if (p.o.jaNaTela) { p.em = a - 1.2; p.ja = true; } else if (!i && !j && p.em == null && p.o.jaNaTela !== false && !sobreBase) { p.em = -.2; p.ja = true; }
      p.em = p.em ?? +(Math.max(0, a - (i && !sobreBase ? DUR_TR[c.transicao || E.transicao] || 0 : 0) / 2 + .03) + j * .14).toFixed(3);   // a 1a peca ja chega com a tela
      if (!p.ja && (p.em < a - .3 || p.em > b)) avisar(`cena ${i + 1}: "${p.nome}" entra em ${p.em}s, mas a cena vai de ${a.toFixed(2)} a ${b.toFixed(2)}s`);
      if (p.o.y != null || p.o.x != null) { w.classList.add('solta'); css(w, { left: (p.o.x ?? 540) + 'px', top: (p.o.y ?? 800) + 'px', width: p.o.largura ? p.o.largura + 'px' : 'max-content', maxWidth: '980px' }); cont.appendChild(w); }
      else { if (p.o.largura) w.style.width = p.o.largura + 'px'; col.appendChild(w); }
      return p;
    });
    palco.appendChild(el);
    const tr = i === 0 ? 'corte' : (c.transicao || E.transicao); if (!(tr in DUR_TR)) throw new Error(`Transicao "${tr}" nao existe. Use: ${Object.keys(DUR_TR).join(', ')}`);
    CENAS.push({ el, cor, col, cont, bg: el.querySelector('.bg'), base: el.querySelector('.base'), a, b, tr, d: sobreBase && !['corte', 'flash'].includes(tr) ? .26 : DUR_TR[tr], pecas, c, leve: sobreBase });
    if (i && c.som !== false && !sobreBase) som(a, c.som || SOM_TR[tr], -2);
  });
  CENAS.forEach(s => s.pecas.forEach(p => {
    p.el = $(p.id); p.mov = p.el.firstElementChild; p.init && p.init(p.el, p.em);
    if (p.o.som !== false) { const n = p.o.som || p.som; const z = p.o.jaNaTela ? 1e9 : p.em, emS = Math.max(0, p.em); if (z < 1e9) { n && som(emS, n, p.db || 0); } (p.sons ? p.sons(p.em) : []).forEach(x => (!p.o.jaNaTela || x[0] > p.em + 1) && som(Math.max(0, x[0]), x[1], x[2] || 0)); }
  }));
  (CFG.sons || []).forEach(x => som(x.t, x.som, x.db || 0)); (CFG.batidas || []).forEach(b => som(b.t ?? b, b.som === false ? null : b.som || 'impacto', -3));
  if (CFG.base) { usaVideo(CFG.base); $('baseg').innerHTML = `<img class="vid" data-video="${CFG.base}" data-inicio="0" data-de="0">`; }
}
const AVISOS = []; const avisar = m => AVISOS.push(m);

// encolhe texto ate caber; se a coluna inteira for alta demais, encolhe a coluna
function caber() {
  document.querySelectorAll('.cena').forEach(e => e.style.display = 'block');
  document.querySelectorAll('[data-cabe]').forEach(el => {
    const max = +el.dataset.cabe || 920, maxH = +el.dataset.alto || 1e9; let f = parseFloat(getComputedStyle(el).fontSize); const f0 = f;
    for (let i = 0; i < 60 && (el.scrollWidth > max + 1 || el.offsetHeight > maxH); i++) { f *= .96; el.style.fontSize = f + 'px'; }
    if (f < 24 && f0 > f) avisar(`texto longo demais, ficou com ${f.toFixed(0)}px: "${el.textContent.slice(0, 40)}"`);
  });
  document.querySelectorAll('.txt').forEach(el => { const w = Math.ceil(el.offsetWidth) + 3, h = el.offsetHeight; css(el, { width: w + 'px', minHeight: h + 'px' }); }); // letra que muda nao pode mexer no tamanho
  CENAS.forEach((s, i) => {
    let alt = 0; [...s.col.children].forEach(c => alt += c.offsetHeight); alt += Math.max(0, s.col.children.length - 1) * (s.c.espaco ?? 44);
    const livre = s.col.clientHeight; let lg = 1; [...s.col.children].forEach(c => lg = Math.max(lg, c.firstElementChild.offsetWidth * (/p-(carimbo|fila|versus|lista)/.test(c.className) ? 1.05 : 1)));
    const largo = 1004 / (lg * (1.03 + (s.c.zoom ?? .045))), alto = livre / Math.max(1, alt);      // conta o zoom da camera, para nada sair da tela
    s.k = Math.min(largo, alto, s.c.cresce === false ? 1 : Math.max(1, Math.min(1.35, alto * .78))); s.k = Math.max(.55, s.k); // sobrou espaco: a cena cresce
    if (alt * s.k > livre + 4) avisar(`cena ${i + 1} tem peca demais: nao cabe nem encolhendo. Divida em duas cenas.`);
    s.col.style.transform = s.k !== 1 ? `scale(${s.k})` : ''; s.col.style.transformOrigin = alt > livre ? '50% 50%' : { cima: '50% 0', baixo: '50% 100%' }[s.c.lugar] || '50% 50%';
    if (alt > livre) { s.col.style.height = alt + 'px'; s.col.style.top = (parseFloat(s.col.style.top) - (alt - livre) / 2) + 'px'; }
  });
}

// ---------- entradas das pecas ----------
const ENTRA = {
  sobe: (x, p) => ({ transform: `translateY(${(1 - eX(x)) * 130}px)`, opacity: cl(x * 3) }),
  desce: x => ({ transform: `translateY(${-(1 - eX(x)) * 130}px)`, opacity: cl(x * 3) }),
  pula: x => ({ transform: `scale(${x <= 0 ? 0 : .55 + .45 * eB(x)})`, opacity: cl(x * 4) }),
  zoom: x => ({ transform: `scale(${2.1 - 1.1 * eX(x)})`, opacity: cl(x * 3), filter: x < 1 ? `blur(${(1 - eX(x)) * 18}px)` : 'none' }),
  lado: (x, p) => ({ transform: `translateX(${(1 - eX(x)) * (p.j % 2 ? 420 : -420)}px) rotate(${(1 - eX(x)) * (p.j % 2 ? 5 : -5)}deg)`, opacity: cl(x * 3) }),
  vira: x => ({ transform: `perspective(1400px) rotateX(${(1 - eX(x)) * -88}deg)`, opacity: cl(x * 4) }),
  espelho: x => ({ transform: `perspective(1400px) rotateY(${(1 - eX(x)) * 180}deg)`, opacity: cl(x * 5), filter: x < 1 ? `brightness(${1 + Math.sin(x * Math.PI) * .9})` : 'none' }),
  mascara: x => ({ clipPath: x < 1 ? `inset(${(1 - eX(x)) * 100}% -20% -20% -20%)` : 'none', transform: `translateY(${(1 - eX(x)) * 60}px)`, opacity: x > 0 ? 1 : 0 }),
  seco: x => ({ opacity: x > 0 ? 1 : 0 })
};
function animaPeca(p, t) {
  const x = P(t, p.em, p.o.dur_entrada || .42), tipo = p.o.entra || p.entra || 'sobe'; if (!ENTRA[tipo]) throw new Error(`entra: "${tipo}" nao existe. Use: ${Object.keys(ENTRA).join(', ')}`);
  if (x <= 0) { p.el.style.visibility = 'hidden'; return; }
  const e = { transform: 'none', opacity: 1, filter: 'none', clipPath: 'none', ...ENTRA[tipo](x, p) };
  if (p.o.sai != null) { const y = eIn(P(t, p.o.sai, .24)); if (y >= 1) { p.el.style.visibility = 'hidden'; return; } e.opacity *= 1 - y; e.transform = (e.transform === 'none' ? '' : e.transform) + ` scale(${1 + y * .14})`; if (y > 0) e.filter = `blur(${y * 16}px)`; }
  if (p.o.flutua !== false && p.flutua) e.transform = (e.transform === 'none' ? '' : e.transform) + ` translateY(${Math.sin(t * 1.5 + p.j * 1.7) * 7}px) rotate(${Math.sin(t * .9 + p.j) * .5}deg)`;
  p.el.style.visibility = 'visible'; css(p.mov, e); p.anima && p.anima(t, p.el, p.em);
}

// ---------- transicoes: cada cena sabe entrar e sair ----------
function transforma(s, t, prox) {
  const inA = s.a - s.d / 2, xi = s === CENAS[0] || !s.d ? (t >= s.a ? 1 : 0) : P(t, inA, s.d);
  const dO = prox ? prox.d : 0, xo = prox ? (dO ? P(t, prox.a - dO / 2, dO) : (t >= prox.a ? 1 : 0)) : 0, fim = s.c.ate != null && (!prox || s.c.ate < prox.a) ? P(t, s.c.ate - .12, .24) : 0;
  if (xi <= 0 || xo >= 1 || fim >= 1) return null;
  const r = { transform: '', opacity: 1, filter: '', clipPath: 'none', cont: '', zIndex: 1, op: 1 - fim };
  const ent = (tp, x) => {
    const e = eIO(x);
    if (s.leve) { r.op *= x; return; }
    if (tp === 'zoom') { r.op *= cl(x * 1.6 - .5); r.cont += ` scale(${.8 + .2 * eOut(x)})`; r.bgop = x; }
    else if (tp === 'flash') { r.op *= x > .5 ? 1 : 0; r.bgop = x > .5 ? 1 : 0; r.cont += ` scale(${1 + (1 - eOut(x)) * .14})`; }
    else if (tp === 'desliza') r.transform = `translateX(${(1 - e) * W}px)`;
    else if (tp === 'sobe') r.transform = `translateY(${(1 - e) * H}px)`;
    else if (tp === 'chicote') { r.transform = `translateX(${(1 - e) * W * 1.1}px) skewX(${(1 - e) * -12}deg)`; r.filter = `blur(${Math.sin(x * Math.PI) * 14}px)`; }
    else if (tp === 'iris') { r.clipPath = `circle(${eIO(x) * 1150}px at 50% 46%)`; r.zIndex = 3; }
    else if (tp === 'gira' || tp === 'espelho') { if (x < .5) r.esconde = 1; r.transform = `perspective(2200px) rotateY(${(1 - e) * (tp === 'gira' ? 90 * 2 : -90 * 2)}deg) scale(${1 - Math.sin(x * Math.PI) * .16})`; if (tp === 'espelho') r.brilho = Math.sin(x * Math.PI); }
    else if (tp === 'queda') r.zIndex = 0;
  };
  const sai = (tp, x) => {
    const e = eIO(x);
    if (s.leve) { r.op *= 1 - x; return; }
    if (prox.leve) { r.op *= 1 - x; r.bgop = 1 - x; return; }
    if (tp === 'zoom') { r.op *= 1 - cl(x * 1.7); r.cont += ` scale(${1 + eIn(x) * 1.3})`; r.blur = x * 16; }
    else if (tp === 'flash') r.op *= x > .5 ? 0 : 1;
    else if (tp === 'desliza') r.transform = `translateX(${-e * W * .5}px)`, r.filter = `brightness(${1 - e * .5})`;
    else if (tp === 'sobe') r.transform = `translateY(${-e * H * .5}px)`, r.filter = `brightness(${1 - e * .5})`;
    else if (tp === 'chicote') { r.transform = `translateX(${-e * W * 1.1}px) skewX(${e * -12}deg)`; r.filter = `blur(${Math.sin(x * Math.PI) * 14}px)`; }
    else if (tp === 'iris') r.transform = `scale(${1 + e * .12})`;
    else if (tp === 'gira' || tp === 'espelho') { if (x >= .5) r.esconde = 1; r.transform = `perspective(2200px) rotateY(${-e * (tp === 'gira' ? 180 : -180)}deg) scale(${1 - Math.sin(x * Math.PI) * .16})`; if (tp === 'espelho') r.brilho = Math.sin(x * Math.PI); }
    else if (tp === 'queda') { r.transform = `translateY(${eIn(x) * H * 1.15}px) rotate(${eIn(x) * 14}deg)`; r.zIndex = 4; }
  };
  if (xi < 1) ent(s.tr, xi); if (xo > 0) sai(prox.tr, xo);
  return r;
}

// ---------- legenda ----------
let BLOCOS = [], CHAVE = new Set();
const aparar = s => s.replace(/^[\s"“”'(«]+|[\s"“”'.,!?;:…)»]+$/g, ''); // so as pontas: claude.ai continua claude.ai
function montarLegenda() {
  const l = E.legenda; if (!l) return; CHAVE = new Set((CFG.destaques || []).flatMap(d => String(d).split(/\s+/)).map(limpa)); let b = null;
  const ws = []; PAL.forEach(w => { if (/^[%‰°º]/.test(w.w) && ws.length) { const u = ws[ws.length - 1]; u.w += w.w; u.e = w.e; } else ws.push({ ...w }); });
  const frases = []; ws.forEach((w, i) => {   // frase = ate a pontuacao ou uma pausa
    const tx = aparar(w.w); if (!tx) return; const prev = ws[i - 1]; if (!b || (prev && w.s - prev.e > .7)) frases.push(b = []);
    b.push({ tx: l.maiusculas ? tx.toLocaleUpperCase() : tx, s: w.s, e: w.e, k: CHAVE.has(limpa(tx)) }); if (/[.,!?;:…]$/.test(w.w)) b = null;
  });
  const juntos = (CFG.destaques || []).map(d => String(d).split(/\s+/).map(limpa)).filter(d => d.length > 1), FRACAS = new Set('a o e as os um uma de da do das dos na no nas nos em que se te me tu eu com por pra para ao the an of to in and'.split(' '));
  frases.forEach(f => {   // melhor divisao: sem palavra sozinha, sem partir destaque ("Navalha 9") e sem terminar em "de", "que"...
    const n = f.length, colado = new Set(); juntos.forEach(d => { for (let i = 0; i + d.length <= n; i++) if (d.every((x, k) => limpa(f[i + k].tx) === x)) for (let k = 1; k < d.length; k++) colado.add(i + k); });
    const C = [0], de = [0]; for (let j = 1; j <= n; j++) { C[j] = 1e9; for (let i = Math.max(0, j - l.palavras - 2); i < j; i++) { const q = j - i, let_ = f.slice(i, j).reduce((s, x) => s + x.tx.length, 0), x = C[i] + (q > l.palavras ? 60 * (q - l.palavras) : (l.palavras - q) ** 2) + (q === 1 && n > 1 ? 7 : 0) + (q > 1 && let_ > 24 ? (let_ - 24) * 5 : 0) + (colado.has(i) ? 200 : 0) + (j < n && FRACAS.has(limpa(f[j - 1].tx)) ? 2 : 0); if (x < C[j]) { C[j] = x; de[j] = i; } } }
    const cortes = []; for (let j = n; j > 0; j = de[j]) cortes.unshift([de[j], j]); cortes.forEach(([i, j]) => BLOCOS.push({ p: f.slice(i, j) }));
  });
  BLOCOS.forEach((b, i) => { b.s = b.p[0].s - .05; b.e = Math.min(BLOCOS[i + 1] ? BLOCOS[i + 1].p[0].s - .05 : 1e9, b.p[b.p.length - 1].e + .6); });
}
let ult = '', corLeg = null;
function legenda(t) {
  const l = E.legenda, el = $('leg'); if (!l || CFG.legenda === false) return; const s = CENAS.find(s => t >= s.a && t < s.b); const b = s?.c.legenda === false ? null : BLOCOS.find(b => t >= b.s && t < b.e); let h = '';
  if (b) {
    const at = b.p.filter(p => t >= p.s - .04).length - 1;
    h = b.p.map((p, i) => {
      const x = P(t, p.s - .04, .14), vis = l.estilo === 'karaoke' || i <= at; if (!vis) return '';
      const c = [i === at ? 'ag' : '', p.k ? 'ch' : '', l.estilo === 'karaoke' && i > at ? 'fut' : ''].join(' ');
      return `<span class="${c}" style="--x:${eOut(x).toFixed(3)};transform:translateY(${((1 - eOut(x)) * 20).toFixed(1)}px) scale(${(.86 + .14 * eB(x)).toFixed(3)})">${esc(p.tx)}</span>`;
    }).join('');
  }
  const cr = s && !CFG.base ? s.cor : null; if (cr !== corLeg) { corLeg = cr; el.classList.toggle('limpa', !!cr && luz(cr.tx) < .35); ['tx', 'ds', 'ds2', 'sobre', 'dsR'].forEach(k => cr ? el.style.setProperty('--' + k, cr[k]) : el.style.removeProperty('--' + k)); }
  if (h !== ult) { el.innerHTML = h; ult = h; el.style.fontSize = l.tamanho + 'px'; if (el.scrollWidth > 960) el.style.fontSize = l.tamanho * 960 / el.scrollWidth + 'px'; }
}

// ---------- videos dentro do video: quadros extraidos antes, um por instante ----------
const INFO = window.VIDEO_INFO || {}; const CACHE = new Map();
async function quadrosDeVideo(t) {
  const espera = [];
  document.querySelectorAll('img.vid').forEach(im => {
    const d = INFO[im.dataset.video]; if (!d || !im.offsetParent && im.closest('#baseg') == null) return;
    let s = t - +im.dataset.de + +im.dataset.inicio; s = im.dataset.repete ? ((s % d.dur) + d.dur) % d.dur : cl(s, 0, d.dur);
    const i = cl(Math.floor(s * d.fps + 1e-4), 0, d.n - 1), src = `${d.pasta}/${String(i + 1).padStart(5, '0')}.jpg`;
    if (im.dataset.atual !== src) { im.dataset.atual = src; im.src = src; espera.push(im.decode().catch(() => { })); }
  });
  if (espera.length) await Promise.all(espera);
}

// ---------- quadro ----------
window.renderFrame = async function (t) {
  let ba = 0, tr = 0; (CFG.batidas || []).forEach(b => { const x = P(t, b.t ?? b, .45); if (x > 0 && x < 1) ba = Math.max(ba, (1 - eOut(x)) * (b.forca ?? 1)); });
  (CFG.tremores || []).forEach(b => { const x = P(t, b.t ?? b, b.dur || .5); if (x > 0 && x < 1) tr = Math.max(tr, (1 - x) * (b.forca ?? 1)); });
  const k = E.camera, f = Math.floor(t * 30);
  css($('cam'), { transform: `translate(${Math.sin(t * .7) * 7 * k + (acaso(f, 1) - .5) * 50 * tr}px,${Math.cos(t * .53) * 9 * k + (acaso(f, 2) - .5) * 50 * tr}px) rotate(${Math.sin(t * .41) * .3 * k}deg) scale(${1.02 + ba * .07})` });
  css($('grao'), { transform: `translate(${-acaso(f, 3) * 180}px,${-acaso(f, 4) * 180}px)` });
  let flash = 0, brilho = 0;
  CENAS.forEach((s, i) => {
    const r = transforma(s, t, CENAS[i + 1]); if (!r || r.esconde) { s.el.style.display = 'none'; return; }
    const prog = cl((t - s.a) / Math.max(.1, s.b - s.a)), z = s.c.zoom ?? .045;
    css(s.el, { display: 'block', transform: r.transform || 'none', filter: r.filter || 'none', clipPath: r.clipPath, zIndex: r.zIndex });
    css(s.cont, { opacity: r.op, transform: `${r.cont} scale(${s.leve ? 1 : 1 + z * prog})`, filter: r.blur ? `blur(${r.blur}px)` : 'none' });
    if (s.bg) { s.bg.style.opacity = r.bgop ?? 1; css(s.bg.firstElementChild, { transform: `translate(${Math.sin(t * .35) * 40}px,${Math.cos(t * .28) * 50}px)` }); s.bg.lastElementChild.style.backgroundPosition = `0 ${(t * 22) % 72}px`; }
    if (s.base) { s.base.style.opacity = r.op; s.base.firstElementChild.style.transform = `scale(${1 + z * prog})`; }
    brilho = Math.max(brilho, r.brilho || 0); s.pecas.forEach(p => animaPeca(p, t));
  });
  CENAS.forEach(s => { if (s.tr === 'flash') flash = Math.max(flash, 1 - Math.abs(t - s.a) / .16); });
  css($('flash'), { opacity: cl(flash) }); css($('brilho'), { opacity: brilho * .8, transform: `translateX(${(brilho - .5) * 600}px) rotate(18deg)` });
  if (CFG.base) { // zoom de corte no video da pessoa
    let e = 1, fx = 50, fy = 38; (CFG.zooms || []).forEach(z => { if (t >= z.de && t < (z.ate ?? 1e9)) { const x = z.suave ? eIO(P(t, z.de, z.suave)) : 1; e = 1 + ((z.escala || 1.15) - 1) * x + P(t, z.de, 6) * .03; fx = z.foco?.[0] ?? 50; fy = z.foco?.[1] ?? 38; } });
    css($('baseg'), { transform: `scale(${e})`, transformOrigin: `${fx}% ${fy}%` });
  }
  legenda(t); await quadrosDeVideo(t);
};

// ---------- revisor: acha sozinho os erros que o olho deixa passar ----------
const limpaF = s => limpa(s.replace(/\s+/g, ''));
window.REVISAR = function (t) {
  const ruim = [], s = CENAS.filter(s => t >= s.a && t < s.b)[0]; if (!s) { if (!CFG.base) ruim.push('tela sem cena'); return ruim; }
  const vis = s.pecas.filter(p => p.el.style.visibility !== 'hidden' && +p.mov.style.opacity > .5 && p.nome !== 'midiaCheia'), leg = $('leg').innerHTML ? $('leg').getBoundingClientRect() : null;
  const N = p => { const x = (p.el.querySelector('.txt,.tit,.selo,.carimbo')?.textContent || '').trim().replace(/\s+/g, ' '); return `${p.nome}${x ? ` '${x.slice(0, 22)}'` : ''}`; }, cena = `cena ${CENAS.indexOf(s) + 1}: `;
  if (t < .04 && !CFG.base && !s.c.base && !s.pecas.some(p => p.el.style.visibility !== 'hidden' && +p.mov.style.opacity > .4)) ruim.push('O 1o quadro do video esta vazio. Tire o "em" da 1a peca ou use jaNaTela: true');
  const R = vis.map(p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.mov.querySelectorAll('*').forEach(e => { if (e.closest('[data-livre]') || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; a = Math.min(a, r.left); b = Math.min(b, r.top); c = Math.max(c, r.right); d = Math.max(d, r.bottom); }); return { p, a, b, c, d }; }).filter(r => r.c > r.a);
  if (!vis.length && !s.leve && !s.c.base && t > s.a + .5 && t < s.b - .3) ruim.push(cena + 'tela vazia');
  R.forEach(r => {
    if (r.a < 16 || r.c > W - 16) ruim.push(`${cena}"${N(r.p)}" encosta na borda lateral (${r.a.toFixed(0)} a ${r.c.toFixed(0)})`);
    if (r.b < 110 || r.d > H - 250) ruim.push(`${cena}"${N(r.p)}" cai embaixo dos botoes do app (y ${r.b.toFixed(0)} a ${r.d.toFixed(0)})`);
    if (leg && leg.height && Math.min(r.d, leg.bottom) - Math.max(r.b, leg.top) > 12 && Math.min(r.c, leg.right) - Math.max(r.a, leg.left) > 12) ruim.push(`${cena}"${N(r.p)}" esta atras da legenda`);
  });
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.p.o.sobre || b.p.o.sobre || a.p.sobre || b.p.sobre) continue; const w = Math.min(a.c, b.c) - Math.max(a.a, b.a), h = Math.min(a.d, b.d) - Math.max(a.b, b.b); if (w > 30 && h > 30) ruim.push(`${cena}"${N(a.p)}" e "${N(b.p)}" estao um em cima do outro`); }
  if (leg && leg.height) { const L = limpaF($('leg').textContent); vis.forEach(p => { if (p.nome === 'texto' && L.length > 7 && limpaF(p.el.textContent).includes(L)) ruim.push(`${cena}a legenda repete o "${N(p)}" (ponha legenda: false na cena)`); }); }
  return ruim;
};

// ---------- previa ao vivo ----------
function previa() {
  const est = $('palco'); const aj = () => { const k = Math.min((innerHeight - 70) / H, innerWidth / W); est.style.transform = `scale(${k})`; est.style.left = (innerWidth - W * k) / 2 + 'px'; }; aj(); addEventListener('resize', aj); document.documentElement.style.background = '#000';
  const au = new Audio('mix.wav'); au.onerror = () => { if (!au.src.endsWith('voz.wav')) au.src = 'voz.wav'; }; const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:64px;background:#141110;display:flex;gap:14px;align-items:center;padding:0 16px;font:16px monospace;color:#fff;z-index:99';
  bar.innerHTML = `<button id="pp" style="font:inherit;padding:8px 18px">tocar</button><input id="sk" type="range" min="0" max="${DUR}" step="0.01" value="0" style="flex:1"><span id="tt"></span>`; document.body.appendChild(bar); let T = 0, t0 = 0, toc = false;
  $('pp').onclick = () => { toc = !toc; $('pp').textContent = toc ? 'pausar' : 'tocar'; if (toc) { if (T >= DUR) T = 0; t0 = performance.now() - T * 1000; au.currentTime = T; au.play().catch(() => { }); } else au.pause(); };
  $('sk').oninput = e => { T = +e.target.value; t0 = performance.now() - T * 1000; au.currentTime = T; }; addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); $('pp').click(); } });
  const volta = async () => { if (toc) { T = !au.paused && au.currentTime ? au.currentTime : (performance.now() - t0) / 1000; if (T >= DUR) { T = DUR; $('pp').click(); } } await renderFrame(T); $('sk').value = T; $('tt').textContent = T.toFixed(2) + 's'; requestAnimationFrame(volta); }; volta();
}

window.comecar = async () => {
  try {
    if (window.ERRO_CENAS) throw new Error(window.ERRO_CENAS);
    if (!CFG) throw new Error('cenas.js nao chamou KAGAMI({...})');
    estilo(); const q = new URLSearchParams(location.search);
    await Promise.all(Object.values(FONTES).map(([f, p]) => document.fonts.load(`${p} 40px '${f}'`)).concat([400, 600, 800].map(p => document.fonts.load(`${p} 40px 'Inter'`))));
    const ult = Math.max(PAL.length ? PAL[PAL.length - 1].e + 1 : 0, window.VOZ_DUR || 0, (CFG.cenas || []).length ? CFG.cenas[CFG.cenas.length - 1].de + 2 : 0);
    DUR = CFG.duracao || (CFG.base && INFO[CFG.base]?.dur) || ult; if (!(DUR > 0)) throw new Error('Nao sei quanto dura o video: grave a voz ou ponha duracao: 20 no KAGAMI({...})'); window.DURACAO = DUR;
    const l = E.legenda; if (l) { $('leg').className = 'leg-' + l.estilo + (l.contorno ? ' ct' : ''); css($('leg'), { top: l.y + 'px', ...(l.fonte ? { fontFamily: `'${FONTES[l.fonte][0]}'`, fontWeight: FONTES[l.fonte][1] } : {}) }); }
    montarLegenda(); montar(); await Promise.all([...document.images].filter(i => i.src).map(i => i.decode().catch(() => avisar('imagem nao abriu: ' + i.getAttribute('src'))))); caber();
    const g = $('grao'); if (E.granulado > 0) { const x = g.getContext('2d'), d = x.createImageData(g.width, g.height); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); g.style.opacity = E.granulado; } else g.remove(), document.body.insertAdjacentHTML('beforeend', '<i id="grao" hidden></i>');
    SONS.sort((a, b) => a.t - b.t); window.SAIDA = { dur: DUR, sons: SONS, videos: [...VIDEOS], avisos: AVISOS, cenas: CENAS.map(s => ({ de: s.a, ate: s.b, entradas: s.pecas.map(p => p.em) })) };
    await renderFrame(+(q.get('t') || 0)); window.PRONTO = true; if (q.has('tocar')) previa();
  } catch (e) { window.DEU_ERRO = String(e && e.message || e) + (e?.stack ? '\n' + e.stack.split('\n').filter(l => /cenas\.js|pecas\.js/.test(l)).slice(0, 3).join('\n') : ''); document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:0;color:#f66;font:28px monospace;padding:40px;white-space:pre-wrap;z-index:999;background:#000d">${esc(window.DEU_ERRO)}</pre>`); }
};
