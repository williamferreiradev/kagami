// Espelho do exemplo "ritmo": mesmos blocos e mesmo ritmo, com outro assunto, outro visual e outra voz.
const AMBAR = { cor: '#FFB238' }, ESCURO = { cor: '#0E1512', cor2: '#1B2A23' };
const despeja = quando('despeja');

// Peca so deste video: a chaleira que ferve. fogo(t) diz o quanto ela ferve, de 0 a 1.
const chaleira = (o, fogo) => K.livre({ ...o,
  html: id => `<svg id="${id}s" viewBox="0 0 520 460" width="620" style="overflow:visible">${[0, 1, 2].map(i => `<path id="${id}v${i}" d="M${210 + i * 55} 120 q-34 -36 0 -72 t0 -72" fill="none" stroke="var(--tx)" stroke-width="14" stroke-linecap="round"/>`).join('')}
    <g id="${id}c"><path d="M120 400 Q96 190 260 180 Q424 190 400 400 Z" fill="var(--ds)"/><path d="M398 250 Q470 250 486 168" fill="none" stroke="var(--ds)" stroke-width="34" stroke-linecap="round"/><path d="M128 300 Q18 300 60 200 Q90 150 150 208" fill="none" stroke="var(--ap)" stroke-width="22" stroke-linecap="round"/><rect x="196" y="158" width="128" height="30" rx="15" fill="var(--ap)"/><circle cx="260" cy="142" r="18" fill="var(--ap)"/></g></svg>`,
  anima: (t, id, em) => {
    const f = fogo(t), x = mola(t, em, .5);
    css($(id + 's'), { transform: `scale(${x})` });
    $(id + 'c').setAttribute('transform', `translate(${Math.sin(t * 47) * 7 * f} ${Math.sin(t * 61) * 5 * f}) rotate(${Math.sin(t * 39) * 1.6 * f} 260 300)`);
    for (let i = 0; i < 3; i++) { const k = (t * (.5 + f) + i / 3) % 1; $(id + 'v' + i).setAttribute('transform', `translate(0 ${-k * 70})`); $(id + 'v' + i).style.opacity = Math.sin(k * Math.PI) * (.15 + .85 * f); }
  } });

// A agua caindo em circulos, vista de cima.
const circulos = o => K.livre({ ...o,
  html: id => `<svg viewBox="0 0 600 600" width="640"><circle cx="300" cy="300" r="280" fill="var(--sup)"/><circle cx="300" cy="300" r="236" fill="#4A2A17"/><path id="${id}e" fill="none" stroke="var(--ds)" stroke-width="20" stroke-linecap="round"/><circle id="${id}g" r="24" fill="var(--tx)"/></svg>`,
  anima: (t, id, em) => { const p = eIO(P(t, em + .1, 1.9)), pts = []; for (let i = 0; i <= 160 * p; i++) { const a = i / 160 * Math.PI * 7, r = 20 + i / 160 * 185; pts.push([300 + Math.cos(a) * r, 300 + Math.sin(a) * r]); } if (!pts.length) pts.push([320, 300]); $(id + 'e').setAttribute('d', 'M' + pts.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')); const u = pts[pts.length - 1]; $(id + 'g').setAttribute('cx', u[0]); $(id + 'g').setAttribute('cy', u[1]); },
  sons: em => [[em, 'bolha', -3], [em + .5, 'bolha', -6], [em + 1, 'bolha', -6]] });

KAGAMI({
  destaques: ['café', 'primeiro gole', 'água', 'fervura', 'amargo', 'desliga', 'minutinho', 'círculos', 'conta'],
  batidas: [quando('amarga'), quando('água')],
  cenas: [
    { de: 0, fundo: 'sol', espaco: 50, pecas: [
      K.texto({ texto: 'Teu café', tamanho: 190, anima: 'impacto' }),
      K.carimbo({ em: quando('amarga'), texto: 'amargou', ruim: true, tamanho: 170, giro: 7 }),
      K.selo({ em: quando('primeiro gole'), texto: 'antes do 1º gole', icone: 'relogio', tamanho: 52 }),
    ] },
    { de: quando('e não'), transicao: 'desliza', pecas: [
      K.versus({ a: { icone: 'x', titulo: 'O pó', ruim: true }, b: { icone: 'alvo', titulo: 'A água', destaque: true }, ou: '?', bEm: quando('é a água') }),
    ] },
    { de: quando('água') - .05, transicao: 'iris', ...AMBAR, fundo: 'pontos', zoom: .12, legenda: false, pecas: [
      K.texto({ texto: 'É a', tamanho: 120 }), K.texto({ em: quando('água'), texto: 'ÁGUA', fonte: 'anton', tamanho: 380, anima: 'letra' }),
    ] },
    { de: quando('olha a'), transicao: 'queda', pecas: [ chaleira({}, t => P(t, quando('vendo'), 1)) ] },
    { de: quando('é aí'), transicao: 'chicote', ...ESCURO, fundo: 'brilho', pecas: [
      K.texto({ texto: 'passou do ponto,', tamanho: 110 }), K.texto({ em: quando('amargo'), texto: '*amargou*', tamanho: 210, anima: 'impacto' }),
    ] },
    { de: quando('primeiro', { depois: quando('aparece') }), transicao: 'sobe', espaco: 110, pecas: [
      K.selo({ texto: 'cuidado 1', cheio: true }), chaleira({ altura: 300 }, t => 1 - P(t, quando('desliga'), .5)), K.texto({ em: quando('desliga'), texto: 'ferveu, *desligou*', tamanho: 100, entra: 'seco' }),
    ] },
    { de: quando('depois'), transicao: 'espelho', ...AMBAR, fundo: 'listras', pecas: [
      K.selo({ texto: 'cuidado 2', cheio: true }), K.anel({ em: quando('espera'), de: 0, valor: 60, max: 60, sufixo: ' s', dur: 1.1, rotulo: 'só esperar' }),
    ] },
    { de: despeja - .15, transicao: 'espelho', pecas: [ K.selo({ texto: 'cuidado 3', cheio: true }), circulos({ em: despeja }) ] },
    { de: quando('três'), transicao: 'flash', ...ESCURO, fundo: 'vinheta', legenda: false, pecas: [
      K.numero({ ate: 3, dur: .3, tamanho: 420, rotulo: 'cuidados' }), K.texto({ em: quando('outro'), texto: 'Outro *café.*', tamanho: 190, anima: 'impacto' }),
    ] },
    { de: quando('e tu'), transicao: 'queda', pecas: [
      K.conversa({ itens: [{ quem: 'outro', nome: 'Kagami', texto: 'E tu, como faz o teu?' }, { quem: 'eu', texto: 'eu faço assim...', em: quando('conta') }] }), K.selo({ em: quando('aqui'), texto: 'conta nos comentários', icone: 'chat', cheio: true }),
    ] },
  ],
});
