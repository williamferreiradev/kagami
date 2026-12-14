/* KAGAMI 鏡 · pecas
   Cada K.xxx({...}) devolve uma peca. Campos que TODAS aceitam:
     em       segundo em que entra (use quando('palavra')); sem isso, entra junto com a cena
     sai      segundo em que some
     entra    sobe | desce | pula | zoom | lado | vira | espelho | mascara | seco
     x, y     tira da coluna e poe no lugar exato (x = centro, y = topo)
     largura, som (nome ou false), sobre (true = pode ficar por cima de outra peca) */
let K = {};
const peca = (nome, o, r) => ({ id: novoId(), nome, o, em: o.em, ...r });
const fmt = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'); // *palavra* fica na cor de destaque

// ---------- icones (traco de 24x24, desenhados para a Kagami) ----------
const IC = {
  play: '<path d="M7 4.5v15l12-7.5z"/>', pausa: '<path d="M8 5v14M16 5v14"/>', tesoura: '<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8 7.8 20 18M8 16.2 20 6"/>', olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  espelho: '<ellipse cx="12" cy="9.5" rx="6.5" ry="7.5"/><path d="M12 17v5M8.5 22h7M9 7.5l3-2.5M9 11.5l6-5"/>', relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', onda: '<path d="M3 10v4M7 6v12M11 9v6M15 4v16M19 8v8"/>', texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  camera: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3z"/>', musica: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', raio: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', fogo: '<path d="M12 22c4 0 7-2.8 7-7 0-5-4-6-4-11-3 1-5 4-5 7-1-.6-1.600-1.600-1.800-3C6 10 5 12.500 5 15c0 4.200 3 7 7 7z"/>',
  check: '<path d="m4.500 12.500 5 5 10-11"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', estrela: '<path d="m12 3 2.800 5.800 6.200.9-4.500 4.400 1.100 6.300L12 17.400 6.400 20.400l1.100-6.300L3 9.700l6.200-.9z"/>', coracao: '<path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 8.500 2.300c0 6.200-8.500 11.200-8.500 11.200z"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', celular: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M11 18.500h2"/>', laptop: '<rect x="4" y="5" width="16" height="10.500" rx="1.500"/><path d="M2 19h20"/>', codigo: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>', robo: '<rect x="4.500" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.500M9 13v1M15 13v1"/><circle cx="12" cy="3.500" r="1"/>',
  dinheiro: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.800"/>', grafico: '<path d="M4 4v16h16M8 15l4-4 3 3 5-7"/>', usuario: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.6-4.500 3.700-7 7.500-7s6.900 2.500 7.500 7"/>', lampada: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.7.600 1 1.300 1 2.200h5.200c0-.9.300-1.600 1-2.200A6 6 0 0 0 12 3z"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', presente: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7S8 7 8 4.500 12 3 12 7s4-5 4-2.500S12 7 12 7z"/>', foguete: '<path d="M12 2.500c4 3 5 7 4 12H8c-1-5 0-9 4-12zM8 12l-3 4 3 .500M16 12l3 4-3 .500M10.500 18l1.500 3.500 1.500-3.500"/><circle cx="12" cy="9" r="1.500"/>', mundo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  casa: '<path d="m3 11 9-8 9 8M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>', loja: '<path d="M4 10v10h16V10M3 6l1.500-3h15L21 6v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>', seta: '<path d="M4 12h15M13 6l6 6-6 6"/>', sobe: '<path d="M12 20V5M6 11l6-6 6 6"/>', desce: '<path d="M12 4v15M6 13l6 6 6-6"/>', sino: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4"/>', lupa: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>', escudo: '<path d="M12 2.500 4.500 5.500V11c0 5 3.200 8.500 7.500 10.500 4.300-2 7.500-5.500 7.500-10.500V5.500z"/>', documento: '<path d="M6 2.500h8l4.500 4.500v14.500H6zM14 2.500V7h4.500M9 12h6M9 16h6"/>', download: '<path d="M12 3v12M7 10.500l5 5 5-5M4 20h16"/>', camadas: '<path d="m12 3 9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5"/>'
};
function icone(n, tam = 64, cor = 'currentColor') {
  if (!n) return ''; if (/^<svg/.test(n)) return n; if (/\.(png|jpe?g|webp|svg)$/i.test(n)) return `<img src="${esc(n)}" style="width:${tam}px;height:${tam}px;object-fit:contain">`;
  if (IC[n]) return `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
  return `<span style="font-size:${tam * .86}px;line-height:1">${esc(n)}</span>`; // emoji ou sigla
}

// ---------- texto ----------
/* K.texto({texto:'O problema e o *ritmo*', tamanho:150, anima:'palavra', estilo:'cheio'})
   anima: palavra | letra | impacto | maquina | decifra | fala (cada palavra entra quando e dita)
   estilo: cheio | contorno | degrade | fita (tarja atras) */
K.texto = o => {
  const id = novoId(), modo = o.anima || 'palavra', limpo = String(o.texto); let k = 0; const pal = limpo.replace(/\n/g, ' \n ').split(/ +/).filter(Boolean); let marc = false;
  const html = pal.map(p => { if (p === '\n') return '<br>'; const ini = p[0] === '*', fim = /\*[.,!?:;]*$/.test(p) && p.length > 1; if (ini) marc = true; const m = marc, tx = p.replace(/\*/g, ''); if (fim) marc = false; const i = k++; return `<span class="pl${m ? ' ds' : ''}" data-i="${i}">${modo === 'letra' ? [...tx].map(c => `<i>${esc(c)}</i>`).join('') : esc(tx)}</span>`; }).join(' ');
  let pls, ts;
  return peca('texto', o, {
    entra: 'seco', som: modo === 'impacto' ? 'impacto' : modo === 'maquina' ? null : modo === 'decifra' ? 'decifrar' : 'popP', db: -2,
    html: `<div id="${id}" class="txt ${o.estilo || 'cheio'} ${o.alinhar || ''}" data-cabe="${o.largura || 930}" data-alto="${o.alto || 900}" style="font-size:${o.tamanho || 130}px;${classeFonte(o.fonte)}${o.cor ? `color:${o.cor};` : ''}${o.maiusculas ? 'text-transform:uppercase;' : ''}">${html}</div>`,
    init(el, em) { pls = [...$(id).querySelectorAll('.pl')]; let d = em; ts = pls.map((p, i) => { if (modo !== 'fala') return em + i * (o.passo ?? .07); try { d = quando(p.textContent, { depois: d - .02 }); } catch { d += .12; } return d; }); },
    sons: em => modo === 'maquina' ? [[em, 'digitar', -4]] : modo === 'fala' && o.som !== false ? pls.map((p, i) => [ts[i], 'popP', -5]) : [],
    anima(t) {
      const tot = limpo.length * .035;
      pls.forEach((p, i) => {
        const x = P(t, ts[i], .34);
        if (modo === 'impacto') { const y = P(t, ts[i], .26); css(p, { opacity: cl(y * 5), transform: `scale(${2.600 - 1.600 * eX(y)})`, filter: y < 1 ? `blur(${(1 - eX(y)) * 12}px)` : 'none' }); }
        else if (modo === 'letra') [...p.children].forEach((c, j) => { const y = P(t, ts[i] + j * .025, .3); css(c, { opacity: cl(y * 4), transform: `translateY(${(1 - eB(y)) * 70}px) rotate(${(1 - y) * (j % 2 ? 14 : -14)}deg)` }); });
        else if (modo === 'maquina') { const ant = pls.slice(0, i).reduce((n, q) => n + q.dataset.t.length + 1, 0); p.textContent = p.dataset.t.slice(0, cl(Math.floor((t - ts[0]) / .035) - ant, 0, 99)); }
        else if (modo === 'decifra') { const y = P(t, ts[0], o.dur || .8), A = 'ABCDEFGHKLMNPRSTUVXZ0123456789#%&'; p.textContent = [...p.dataset.t].map((c, j) => (i * 3 + j) / (limpo.length) < y * 1.15 ? c : A[Math.floor(acaso(i * 31 + j, Math.floor(t * 24)) * A.length)]).join(''); }
        else if (modo === 'fala') css(p, { opacity: mistura(.16, 1, cl(x * 4)), transform: `scale(${1 + Math.sin(cl(x) * Math.PI) * .12})` });   // a frase inteira ja aparece apagada e acende na fala
        else css(p, { opacity: cl(x * 4), transform: `translateY(${(1 - eX(x)) * 90}px) rotate(${(1 - eX(x)) * 5}deg)` });
      });
    },
    ...(modo === 'maquina' || modo === 'decifra' ? { _t: 1 } : {})
  });
};
{ const base = K.texto; K.texto = o => { const p = base(o), ini = p.init; p.init = (el, em) => { el.querySelectorAll('.pl').forEach(s => s.dataset.t = s.textContent); if (p._t) { const d = el.querySelector('.txt'); d.style.minHeight = d.offsetHeight ? '' : ''; } ini(el, em); }; return p; }; }

/* K.numero({de:0, ate:155825, prefixo:'R$ ', sufixo:'', casas:0, dur:1.4, rotulo:'views', tamanho:230}) */
K.numero = o => { const id = novoId(), d = o.dur ?? 1.300, f = v => `${o.prefixo || ''}${num(v, o.casas || 0)}${o.sufixo || ''}`; return peca('numero', o, { entra: 'pula', som: 'popM', sons: em => [...[0, .18, .34, .48, .6, .7, .79, .87, .94].map(x => [em + d * x, 'tique', -8]), [em + d, 'impacto', -3]],
  html: `<div class="num"><div id="${id}" class="dig" data-cabe="940" style="font-size:${o.tamanho || 230}px">${esc(f(o.ate))}</div>${o.rotulo ? `<div class="rot">${fmt(o.rotulo)}</div>` : ''}</div>`,
  anima(t, el, em) { const x = eX(P(t, em, d)), e = $(id); e.textContent = f(mistura(o.de || 0, o.ate, P(t, em, d) >= 1 ? 1 : x)); const b = P(t, em + d, .3); css(e, { transform: `scale(${1 + (b > 0 ? Math.sin(b * Math.PI) * .07 : 0)})` }); } }); };

/* K.cartao({icone:'tesoura', titulo:'Corte seco', sub:'sem transicao', selo:'DICA 1', destaque:true}) */
const cart = (o, cls = '') => `<div class="cart ${cls} ${o.destaque ? 'forte' : ''} ${o.ruim ? 'mau' : ''}">${o.selo ? `<div class="selinho">${esc(o.selo)}</div>` : ''}${o.imagem ? `<img class="foto" src="${esc(o.imagem)}">` : o.icone ? `<div class="ico">${icone(o.icone, cls ? 84 : 132)}</div>` : ''}${o.titulo ? `<div class="tit">${fmt(o.titulo)}</div>` : ''}${o.sub ? `<div class="sub">${fmt(o.sub)}</div>` : ''}</div>`;
K.cartao = o => peca('cartao', o, { entra: 'vira', flutua: true, som: 'popG', html: cart(o) });

/* K.fila({itens:[{icone, titulo, sub, em, ruim, destaque}]})  2 ou 3 cartoes lado a lado */
K.fila = o => { const ids = o.itens.map(novoId), T = (i, em) => o.itens[i].em ?? em + i * .16; return peca('fila', o, { entra: 'seco', sons: em => o.itens.map((x, i) => [T(i, em), 'popM', -2]), html: `<div class="fila n${o.itens.length}">${o.itens.map((x, i) => `<div id="${ids[i]}">${cart(x, 'mini')}</div>`).join('')}</div>`,
  anima(t, el, em) { ids.forEach((id, i) => { const x = P(t, T(i, em), .42); css($(id), { opacity: cl(x * 4), transform: `translateY(${(1 - eX(x)) * 110 + Math.sin(t * 1.500 + i * 1.300) * 6}px) scale(${.7 + .3 * eB(x)})` }); }); } }); };

/* K.lista({titulo:'3 cortes', numerada:true, itens:[{texto:'Corta o silencio', em:4.2, risca:6, ruim:false}]}) */
K.lista = o => { const ids = o.itens.map(novoId), T = (i, em) => o.itens[i].em ?? em + .2 + i * .35; return peca('lista', o, { entra: 'sobe', som: 'popG', sons: em => o.itens.flatMap((x, i) => [[T(i, em), x.ruim ? 'erroLeve' : 'popM', -2], x.risca && [x.risca, 'caneta', -2]].filter(Boolean)),
  html: `<div class="cart lista">${o.titulo ? `<div class="cab">${fmt(o.titulo)}</div>` : ''}${o.itens.map((x, i) => `<div class="vaga"><div class="it ${x.ruim ? 'mau' : ''}" id="${ids[i]}"><div class="mk">${o.numerada ? i + 1 : icone(x.icone || (x.ruim ? 'x' : 'check'), 42)}</div><div class="tx" data-cabe="640" data-alto="140">${fmt(x.texto)}<i class="risco"></i></div></div></div>`).join('')}</div>`,
  anima(t, el, em) { ids.forEach((id, i) => { const x = P(t, T(i, em), .4), e = $(id); e.parentElement.style.setProperty('--v', 1 - cl(x * 3)); css(e, { opacity: cl(x * 4), transform: `translateX(${(1 - eX(x)) * -90}px)` }); css(e.firstElementChild, { transform: `scale(${eB(x)})` }); const r = o.itens[i].risca; e.querySelector('.risco').style.width = (r != null ? eOut(P(t, r, .3)) * 100 : 0) + '%'; if (r != null) e.style.opacity = cl(x * 4) * (1 - .45 * P(t, r, .3)); }); } }); };

/* K.barras({itens:[{nome:'Reel A', valor:333, texto:'333', destaque:false}], dur:.8}) */
K.barras = o => { const ids = o.itens.map(novoId), m = o.max || Math.max(...o.itens.map(i => i.valor)), d = o.dur || .8, T = (i, em) => o.itens[i].em ?? em + .15 + i * .22; return peca('barras', o, { entra: 'sobe', som: 'popG', sons: em => o.itens.map((x, i) => [T(i, em), 'barra', -4]),
  html: `<div class="cart barras">${o.titulo ? `<div class="cab">${fmt(o.titulo)}</div>` : ''}${o.itens.map((x, i) => `<div class="br ${x.destaque ? 'forte' : ''}" id="${ids[i]}"><div class="ln"><span>${esc(x.nome)}</span><b></b></div><div class="tr"><i></i></div></div>`).join('')}</div>`,
  anima(t, el, em) { ids.forEach((id, i) => { const it = o.itens[i], p = P(t, T(i, em), d), x = eX(p), e = $(id); e.querySelector('i').style.width = Math.max(1.500, it.valor / m * 100) * x + '%'; e.querySelector('b').textContent = it.texto && (p >= 1 || !/\d/.test(it.texto)) ? it.texto : num(it.valor * x, it.casas || 0) + (it.sufixo || ''); e.style.opacity = cl(p * 6); }); } }); };

/* K.grafico({pontos:[3,5,4,9,30], valor:'+480%', rotulo:'views por semana', eixo:['sem 1','sem 4']}) */
K.grafico = o => { const id = novoId(), d = o.dur || 1.500, w = 820, h = 460, mx = Math.max(...o.pontos), mn = Math.min(0, ...o.pontos), X = i => i / (o.pontos.length - 1) * w, Y = v => h - (v - mn) / (mx - mn || 1) * h * .92, L = o.pontos.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return peca('grafico', o, { entra: 'sobe', som: 'popG', sons: em => [[em + .2, 'subida', -6], o.valor && [em + .2 + d, 'impacto', -4]].filter(Boolean), html: `<div class="cart graf">${o.rotulo ? `<div class="cab">${fmt(o.rotulo)}</div>` : ''}<svg id="${id}" width="${w}" height="${h + 20}" viewBox="0 -10 ${w} ${h + 20}" style="overflow:visible"><defs><linearGradient id="${id}g" x2="0" y2="1"><stop stop-color="var(--ds)" stop-opacity=".45"/><stop offset="1" stop-color="var(--ds)" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><rect x="-20" y="-40" width="0" height="${h + 80}"/></clipPath></defs>${[0, .33, .66, 1].map(k => `<path d="M0 ${h * k}H${w}" stroke="rgba(var(--txR),.14)" stroke-width="2"/>`).join('')}<g clip-path="url(#${id}c)"><polygon points="0,${h} ${L} ${w},${h}" fill="url(#${id}g)"/><polyline points="${L}" fill="none" stroke="var(--ds)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g><circle r="17" fill="var(--ds)" stroke="var(--tx)" stroke-width="6"/></svg>${o.eixo ? `<div class="eixo">${o.eixo.map(e => `<span>${esc(e)}</span>`).join('')}</div>` : ''}${o.valor ? `<div class="valor">${esc(o.valor)}</div>` : ''}</div>`,
    anima(t, el, em) { const x = eIO(P(t, em + .2, d)), s = $(id), n = o.pontos.length - 1, f = x * n, i = Math.min(n - 1, Math.floor(f)); s.querySelector('clipPath rect').setAttribute('width', 20 + x * w); const c = s.querySelector('circle'); c.setAttribute('cx', x * w); c.setAttribute('cy', mistura(Y(o.pontos[i]), Y(o.pontos[i + 1]), f - i)); const v = el.querySelector('.valor'); if (v) css(v, { opacity: cl(P(t, em + .2 + d, .1)), transform: `scale(${mola(t, em + .2 + d)}) rotate(-4deg)` }); } }); };

/* K.anel({valor:70, sufixo:'%', rotulo:'sai nos 3 primeiros segundos'}) */
K.anel = o => { const id = novoId(), C = 2 * Math.PI * 200, d = o.dur || 1; return peca('anel', o, { entra: 'pula', som: 'popG', sons: em => [[em, 'subida', -7], [em + d, 'impacto', -4]], html: `<div class="anel"><svg width="480" height="480" viewBox="0 0 480 480"><circle cx="240" cy="240" r="200" fill="none" stroke="rgba(var(--txR),.14)" stroke-width="44"/><circle id="${id}" cx="240" cy="240" r="200" fill="none" stroke="var(--ds)" stroke-width="44" stroke-linecap="round" stroke-dasharray="${C}" transform="rotate(-90 240 240)"/></svg><div id="${id}n" class="dig">0</div></div>${o.rotulo ? `<div class="rot">${fmt(o.rotulo)}</div>` : ''}`,
  anima(t, el, em) { const x = eX(P(t, em, d)), v = o.valor * (P(t, em, d) >= 1 ? 1 : x); $(id).style.strokeDashoffset = C * (1 - v / (o.max || 100)); $(id + 'n').textContent = num(v, o.casas || 0) + (o.sufixo ?? '%'); } }); };

/* K.janela({tipo:'terminal', titulo:'meu-projeto', linhas:[{texto:'kagami olhar video.mp4', em:3, digita:true}, {texto:'pronto', em:5, ok:true}]})
   tipo: terminal | codigo | site */
K.janela = o => { const ids = o.linhas.map(novoId), T = (i, em) => o.linhas[i].em ?? em + .3 + i * .5; return peca('janela', o, { entra: 'sobe', som: 'popG', sons: em => o.linhas.map((l, i) => [T(i, em), l.ok ? 'sucesso' : l.ruim ? 'erro' : l.digita ? 'digitar' : 'tique', l.digita ? -5 : -4]),
  html: `<div class="jan ${o.tipo || 'terminal'}"><div class="barra"><i></i><i></i><i></i><span>${esc(o.titulo || '')}</span></div><div class="corpo">${o.linhas.map((l, i) => `<div id="${ids[i]}" class="${l.ok ? 'ok' : ''} ${l.ruim ? 'mau' : ''} ${l.forte ? 'forte' : ''}" data-cabe="800">${l.digita && (o.tipo || 'terminal') === 'terminal' ? '<b>$ </b>' : ''}<span>${esc(l.texto)}</span></div>`).join('')}</div></div>`,
  anima(t, el, em) { ids.forEach((id, i) => { const l = o.linhas[i], a = T(i, em), e = $(id); e.style.opacity = t >= a ? 1 : 0; if (l.digita) e.lastElementChild.textContent = digita(l.texto, t, a, l.dur || Math.min(1.200, l.texto.length * .03)) + (t < a + 1.500 && Math.floor(t * 4) % 2 ? '▌' : ''); else e.style.transform = `translateX(${(1 - eX(P(t, a, .3))) * -30}px)`; }); } }); };

/* K.conversa({itens:[{quem:'eu', texto:'me manda o guia', em:2}, {quem:'outro', texto:'ta na mao', em:3}]}) */
K.conversa = o => { const ids = o.itens.map(novoId), T = (i, em) => o.itens[i].em ?? em + .1 + i * .8; return peca('conversa', o, { entra: 'seco', sons: em => o.itens.map((x, i) => [T(i, em), x.quem === 'eu' ? 'enviada' : 'recebida', -3]), html: `<div class="conv">${o.itens.map((x, i) => `<div id="${ids[i]}" class="bal ${x.quem === 'eu' ? 'eu' : 'dele'}">${x.nome ? `<b>${esc(x.nome)}</b>` : ''}${fmt(x.texto)}</div>`).join('')}</div>`,
  anima(t, el, em) { ids.forEach((id, i) => { const x = P(t, T(i, em), .36); css($(id), { opacity: cl(x * 5), transform: `translateY(${(1 - eX(x)) * 60}px) scale(${.6 + .4 * eB(x)})` }); }); } }); };

/* K.midia({arquivo:'midia/foto.jpg', formato:'cartao', zoom:[1,1.15], inicio:0, legenda:''})
   formato: cheio | cartao | foto (polaroide) | celular | circulo.  Video (.mp4) toca junto com a cena. */
K.midia = o => { const f = o.formato || 'cartao', id = novoId(), v = /\.(mp4|mov|webm|mkv|m4v)$/i.test(o.arquivo); usaVideo(o.arquivo); const alt = o.altura || { cartao: 620, foto: 720, celular: 1000, circulo: 620 }[f]; const esti = f === 'cheio' ? '' : f === 'celular' ? `height:${alt}px;width:${alt * .486}px` : f === 'circulo' ? `height:${alt}px;width:${alt}px` : `height:${alt}px;width:${o.w || 860}px`;
  return peca(f === 'cheio' ? 'midiaCheia' : 'midia', o, { entra: f === 'cheio' ? 'seco' : 'vira', sobre: f === 'cheio', flutua: f !== 'cheio', som: f === 'cheio' ? null : 'whoosh', html: `<div class="mid ${f}" style="${esti}"><div class="jl"><img id="${id}" ${v ? `class="vid" data-video="${esc(o.arquivo)}" data-inicio="${o.inicio || 0}" ${o.repete === false ? '' : 'data-repete="1"'}` : `src="${esc(o.arquivo)}"`} style="object-position:${(o.foco || [50, 50]).join('% ')}%"></div>${o.legenda ? `<div class="lg">${fmt(o.legenda)}</div>` : ''}</div>`,
    init(el, em) { $(id).dataset.de = em; if (f === 'cheio') { el.classList.add('cheia'); el.parentElement.parentElement.prepend(el); } }, anima(t, el, em) { const z = o.zoom || [1, 1.120]; $(id).style.transform = `scale(${mistura(z[0], z[1], P(t, em, o.dur || 4))})`; } }); };

/* K.versus({a:{titulo, icone, ruim}, b:{titulo, icone, destaque}, ou:'x', bEm:3}) */
K.versus = o => { const a = novoId(), b = novoId(), m = novoId(), B = em => o.bEm ?? em + .5; return peca('versus', o, { entra: 'seco', sons: em => [[em, 'whoosh', -2], [B(em), 'whoosh', -2], [B(em) + .12, 'impacto', -3]], html: `<div class="vs"><div id="${a}">${cart(o.a, 'mini')}</div><div id="${m}" class="ou">${esc(o.ou || 'x')}</div><div id="${b}">${cart(o.b, 'mini')}</div></div>`,
  anima(t, el, em) { const x = eX(P(t, em, .45)), y = eX(P(t, B(em), .45)); css($(a), { opacity: cl(P(t, em, .1)), transform: `translateX(${(1 - x) * -500}px) rotate(${-3 - (1 - x) * 20}deg)` }); css($(b), { opacity: cl(P(t, B(em), .1)), transform: `translateX(${(1 - y) * 500}px) rotate(${3 + (1 - y) * 20}deg)` }); css($(m), { transform: `scale(${mola(t, B(em) + .12)})` }); } }); };

/* K.carimbo({texto:'APROVADO', ruim:false, giro:-8}) */
K.carimbo = o => peca('carimbo', o, { entra: 'zoom', som: 'impactoForte', sobre: true, html: `<div class="carimbo ${o.ruim ? 'mau' : ''}" style="transform:rotate(${o.giro ?? -7}deg);font-size:${o.tamanho || 104}px" data-cabe="820">${esc(o.texto)}</div>` });

/* K.selo({texto:'GRATIS', icone:'presente', cheio:true}) */
K.selo = o => peca('selo', o, { entra: 'pula', som: 'popP', html: `<div class="selo ${o.cheio ? 'forte' : ''}" data-cabe="900" style="font-size:${o.tamanho || 46}px">${o.icone ? icone(o.icone, (o.tamanho || 46) * 1.100) : ''}<span>${fmt(o.texto)}</span></div>` });

/* K.icone({icone:'olho', tamanho:340, rotulo:'olha isso'}) */
K.icone = o => peca('icone', o, { entra: 'pula', flutua: true, som: 'popG', html: `<div class="icg" style="color:${o.cor || 'var(--ds)'}">${icone(o.icone, o.tamanho || 320)}</div>${o.rotulo ? `<div class="rot">${fmt(o.rotulo)}</div>` : ''}` });

/* K.timeline({clipes:[4,2,3,5], cortes:[3.1,3.6], vazio:[1], rotulo:'sua timeline'})  a timeline do editor, com agulha
   clipes = tamanhos relativos; vazio = indices que sao silencio; cortaEm = segundo em que os vazios somem */
K.timeline = o => { const id = novoId(), cs = o.clipes || [5, 2, 4, 1.500, 6, 2, 4], vz = new Set(o.vazio || []), tot = cs.reduce((a, b) => a + b, 0), L = 860, dr = o.dur || 4; const fx = (k, h) => `<div class="fx" style="height:${h}px">${cs.map((c, i) => `<div data-i="${i}" class="cp f${k} ${vz.has(i) ? 'vz' : ''}" style="width:${c / tot * L}px">${k === 1 && !vz.has(i) ? Array.from({ length: Math.floor(c / tot * L / 13) }, (_, j) => `<u style="height:${18 + acaso(i, j) * 66}%"></u>`).join('') : ''}</div>`).join('')}</div>`;
  return peca('timeline', o, { entra: 'sobe', som: 'popG', sons: () => o.cortaEm != null ? [...vz].map((v, i) => [o.cortaEm + i * .12, 'tesoura', -1]) : [], html: `<div class="cart tl" id="${id}">${o.rotulo ? `<div class="cab">${fmt(o.rotulo)}</div>` : ''}<div class="reg">${Array.from({ length: 22 }, (_, i) => `<i style="height:${i % 5 ? 12 : 24}px"></i>`).join('')}</div>${fx(0, 120)}${fx(1, 100)}${fx(2, 46)}<div class="ag"><b></b></div></div>`,
    anima(t, el, em) { const e = $(id); e.querySelector('.ag').style.transform = `translateX(${cl((t - em) / dr) * (L - 4)}px)`; const v = [...vz]; e.querySelectorAll('.vz').forEach(c => { const n = v.indexOf(+c.dataset.i), x = o.cortaEm == null ? 0 : eIO(P(t, o.cortaEm + n * .12, .3)); c.style.width = cs[+c.dataset.i] / tot * L * (1 - x) + 'px'; c.style.opacity = 1 - x; c.style.borderWidth = x > .95 ? '0' : ''; }); } }); };

/* K.anotar({tipo:'circulo', x:540, y:700, w:400, h:200})  risco a mao: circulo | seta | linha | x */
K.anotar = o => { const id = novoId(), w = o.w || 420, h = o.h || 200, d = { circulo: `M${w * .55} 8C${w * .15} -6 -8 ${h * .3} 8 ${h * .6}S${w * .4} ${h + 8} ${w * .7} ${h * .94}S${w + 12} ${h * .5} ${w * .9} ${h * .22}S${w * .5} -8 ${w * .3} 14`, seta: `M10 ${h * .2}C${w * .3} ${h * .9} ${w * .6} ${h} ${w - 20} ${h * .7}M${w - 90} ${h * .5}L${w - 16} ${h * .7}L${w - 80} ${h * .98}`, linha: `M6 ${h * .5}C${w * .3} ${h * .2} ${w * .7} ${h * .8} ${w - 6} ${h * .4}`, x: `M10 10L${w - 10} ${h - 10}M${w - 14} 12L12 ${h - 8}` }[o.tipo || 'circulo']; return peca('anotar', { x: 540, y: 800, ...o }, { entra: 'seco', sobre: true, som: 'caneta', html: `<svg data-livre width="${w}" height="${h}" style="overflow:visible;display:block"><path id="${id}" pathLength="100" d="${d}" fill="none" stroke="${o.cor || 'var(--ds)'}" stroke-width="${o.traco || 13}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="100"/></svg>`, anima(t, el, em) { $(id).style.strokeDashoffset = 100 * (1 - eIO(P(t, em, o.dur || .5))); } }); };

/* K.cta({palavra:'ESPELHO', titulo:'Comenta', sub:'que eu te mando o guia', digitaEm:20.1})  ou  K.cta({seguir:true, toqueEm:22}) */
K.cta = o => {
  const id = novoId(), p = E.perfil || {}, pf = window.ESTILO?.perfil || {}, nome = o.nome || pf.nome || 'Seu nome', arr = o.arroba || pf.arroba || '@seuperfil', foto = o.foto || pf.foto, av = foto ? `<img src="${esc(foto)}">` : `<span>${esc(nome[0])}</span>`;
  if (o.seguir) { const T = em => o.toqueEm ?? em + 1; return peca('cta', o, { entra: 'vira', som: 'popG', sons: em => [[T(em), 'clique', 0], [T(em) + .08, 'sucesso', -3]], html: `<div class="cart cta"><div class="av">${av}</div><div class="tit">${esc(nome)}</div><div class="sub">${esc(arr)}</div><div class="bot" id="${id}">Seguir</div></div>`, anima(t, el, em) { const a = T(em), b = $(id), x = P(t, a, .25), ja = t >= a; b.textContent = ja ? (o.feito || 'Seguindo') : (o.botao || 'Seguir'); b.classList.toggle('ja', ja); b.style.transform = `scale(${1 - Math.sin(x * Math.PI) * .12})`; } }); }
  const pal = o.palavra || 'QUERO', T = em => o.digitaEm ?? em + .6, d = Math.max(.35, pal.length * .07);
  return peca('cta', o, { entra: 'sobe', som: 'popG', sons: em => [[T(em), 'digitarCurto', -2], [T(em) + d + .25, 'enviada', 0]], html: `<div class="ctac">${o.titulo !== '' ? `<div class="t1">${fmt(o.titulo || 'Comenta')}</div>` : ''}<div class="pal" data-cabe="900" id="${id}p">${esc(pal)}</div><div class="cxc"><div class="av">${av}</div><div class="cp" id="${id}"></div><div class="env" id="${id}e">${icone('sobe', 54)}</div></div>${o.sub ? `<div class="sub">${fmt(o.sub)}</div>` : ''}</div>`,
    anima(t, el, em) { const a = T(em), s = digita(pal, t, a, d), env = P(t, a + d + .25, .3); $(id).innerHTML = s ? esc(s) + (Math.floor(t * 4) % 2 ? '<i>|</i>' : '') : '<em>Adicione um comentário...</em>'; css($(id + 'e'), { transform: `scale(${1 + Math.sin(env * Math.PI) * .35})` }); css($(id + 'p'), { transform: `scale(${1 + Math.sin(env * Math.PI) * .1})` }); } });
};

/* K.livre({html: id => `<div id="${id}a">...</div>`, anima: (t, id, em) => {...}, sons: em => [[em,'popM',0]]})  quando nada acima serve */
K.livre = o => { const id = novoId(); return peca('livre', o, { entra: 'seco', html: typeof o.html === 'function' ? o.html(id) : (o.html || ''), init: (el, em) => o.init && o.init(id, em), anima: (t, el, em) => o.anima && o.anima(t, id, em), sons: o.sons }); };

for (const k in K) { const f = K[k]; K[k] = (o = {}) => { if (typeof o !== 'object') throw new Error(`K.${k} recebe um objeto: K.${k}({...})`); for (const c of ['em', 'sai']) if (c in o && !(typeof o[c] === 'number' && isFinite(o[c]))) throw new Error(`K.${k}: "${c}" precisa ser um numero em segundos, veio ${o[c]}`); return f(o); }; }
K = new Proxy(K, { get: (o, n) => { if (n in o || typeof n === 'symbol') return o[n]; throw new Error(`A peca K.${n} nao existe. Use: ${Object.keys(o).join(', ')}`); } });
