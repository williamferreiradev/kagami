// Exemplo da Kagami: 10 cenas, quase todas presas na fala com quando('palavra').
const VERMELHO = { cor: '#E5341D' }, TINTA = { cor: '#14110F', cor2: '#2A2420' }; // a Kagami ajusta o texto sozinha
const corta = quando('corta');

KAGAMI({
  destaques: ['primeiro', 'ritmo', 'buracos', 'embora', 'silêncio', 'frase', 'som', 'espelho'],
  batidas: [quando('morre'), quando('ritmo')],
  cenas: [
    { de: 0, fundo: 'sol', espaco: 60, pecas: [
      K.texto({ texto: 'Teu vídeo', tamanho: 150, anima: 'impacto' }),
      K.carimbo({ em: quando('morre'), texto: 'morreu', tamanho: 190, giro: -9 }),
      K.selo({ em: quando('segundo'), texto: 'no 1º segundo', icone: 'relogio', tamanho: 52 }),
    ] },
    { de: quando('e não'), transicao: 'chicote', pecas: [
      K.icone({ icone: 'camera', tamanho: 420, cor: 'var(--tx)', flutua: false }),
      K.anotar({ em: quando('câmera') + .1, tipo: 'x', x: 540, y: 590, w: 420, h: 420, traco: 26 }),
    ] },
    { de: quando('é o'), transicao: 'iris', ...VERMELHO, fundo: 'listras', zoom: .12, legenda: false, pecas: [
      K.texto({ texto: 'É o', tamanho: 120 }),
      K.texto({ em: quando('ritmo'), texto: 'RITMO', fonte: 'anton', tamanho: 360, anima: 'letra' }),
    ] },
    { de: quando('olha a'), transicao: 'sobe', pecas: [
      K.timeline({ rotulo: 'a tua timeline', clipes: [5, 2.4, 4, 2, 5, 2.8, 4], vazio: [1, 3, 5], dur: 9 }),
      K.texto({ em: quando('buracos') - .1, texto: 'buraco. buraco. *buraco.*', tamanho: 74, passo: .22 }),
    ] },
    { de: quando('é ali'), transicao: 'queda', ...TINTA, fundo: 'grade', pecas: [
      K.grafico({ rotulo: 'quem ainda está assistindo', pontos: [100, 96, 91, 52, 44, 41, 17, 12], dur: 1.5, eixo: ['0 s', 'ilustração', '30 s'] }),
    ] },
    { de: quando('primeiro', { depois: quando('embora') }), transicao: 'desliza', pecas: [
      K.selo({ texto: 'ajuste 1', cheio: true }),
      K.timeline({ clipes: [5, 2.4, 4, 2, 5, 2.8, 4], vazio: [1, 3, 5], cortaEm: corta + .1, dur: 3 }),
      K.texto({ em: quando('silêncio'), texto: 'sem silêncio', tamanho: 120, estilo: 'fita', entra: 'seco' }),
    ] },
    { de: quando('depois'), transicao: 'espelho', ...VERMELHO, fundo: 'pontos', pecas: [
      K.selo({ texto: 'ajuste 2', cheio: true }),
      K.fila({ itens: [{ icone: 'texto', titulo: 'Frase nova', em: quando('troca') }, { icone: 'camadas', titulo: 'Tela nova', em: quando('tela') }] }),
    ] },
    { de: quando('e põe'), transicao: 'espelho', pecas: [
      K.selo({ texto: 'ajuste 3', cheio: true }),
      K.lista({ em: quando('som') - .15, itens: [{ icone: 'onda', texto: 'Texto entrou? Som', em: quando('som') }, { icone: 'onda', texto: 'Tela girou? Som', em: quando('coisa') }, { icone: 'onda', texto: 'Bateu? Som', em: quando('mexe') }] }),
    ] },
    { de: quando('três'), transicao: 'flash', ...TINTA, fundo: 'vinheta', legenda: false, pecas: [
      K.numero({ ate: 3, dur: .3, tamanho: 420, rotulo: 'ajustes' }),
      K.texto({ em: quando('outro'), texto: 'Outro *vídeo.*', tamanho: 160, anima: 'impacto' }),
    ] },
    { de: quando('quer'), transicao: 'sobe', legenda: false, pecas: [
      K.cta({ palavra: 'ESPELHO', titulo: 'Comenta', sub: 'que eu te mando o passo a passo', digitaEm: quando('espelho'), nome: 'Kagami' }),
    ] },
  ],
});
