// cena3d.js · modo 3D do Kagami. Leia referencias/3d.md antes de mexer, e veja exemplos/tabuleiro3d/cena3d.js inteiro.
// Este modelo roda com qualquer fala: os tempos sao fatias da fala. TROQUE cada um por quando('palavra').
import * as K from './kagami3d.js';
const { V, k01, eo, mola, pulso } = K;

const FIM = K.FIM_DA_FALA || 10;
const T_VIRA = FIM * .12;            // ex.: quando('burro')  -> a transformacao do gancho
const T_TAB = FIM * .25;             // ex.: quando('primeiro') -> mergulho no tabuleiro
const ITENS = [0, 1, 2].map(i => ({ t: T_TAB + i * FIM * .18, titulo: `ITEM ${i + 1}`, sub: 'o que esse item faz', curto: `Item ${i + 1}` }));
const T_FIM = FIM * .82;             // ex.: quando('agora') -> volta a ser gente, recompensa

const P = K.palco();                                  // { sala, ceu, desfoque, brilho } mudam o clima
const tab = K.tabuleiro({ casas: ITENS.length, colunas: 4 });
const b = K.boneco();                                 // { pele, cabelo, blusa, calca, tenis, letra, corLetra }
const conf = K.confete();
// um objeto por casa, com UMA acao que conta o item (aqui: um cubo que cai e quica)
const OBJ = ITENS.map((s, i) => { const o = K.caixa(.8, .8, .8, K.CORES_VIVAS[i % 5], 0, .4, 0, .08); tab.objeto(i, K.grupo(o)); return o });

const MOVES = ITENS.slice(1).map((s, i) => [s.t - .26, s.t + .02, i + 1]).concat([[T_FIM - .3, T_FIM, tab.chegada]]);
const itemEm = T => { let k = -1; ITENS.forEach((s, i) => { if (T >= s.t - .02) k = i }); return T >= T_FIM - .3 ? -1 : k };

K.cena({
  quadro(T) {
    OBJ.forEach((o, i) => { const k = k01(T, ITENS[i].t, ITENS[i].t + .45); o.position.y = .4 + (1 - eo(k)) * 2.5 * (T < ITENS[i].t ? 0 : 1); o.rotation.y = T * .8 });
    b.reset(T); b.burro(T >= T_VIRA && T < T_FIM); b.esticar(Math.max(pulso(T, T_VIRA - .1, .24), pulso(T, T_FIM - .1, .24)));
    let p, t;
    if (T < T_TAB) { b.raiz.position.set(0, 0, 5); b.expressao(T < T_VIRA ? 'uau' : 'triste'); p = V(.3, 1.8, 9.6 - T * .15); t = V(0, 1.4, 5) }
    else if (T < T_FIM) {
      let pos = tab.parada(0), salto = 0; MOVES.forEach(([a, c, al]) => { if (T >= c) pos = tab.parada(al) });
      const m = MOVES.find(([a, c]) => T >= a && T < c); b.raiz.position.copy(pos);
      if (m) { const u = K.eio(k01(T, m[0], m[1])); b.raiz.position.copy(tab.parada(m[2] - 1).lerp(tab.parada(m[2]), u)); salto = b.pulo(u) }
      if (T < T_TAB + .32) b.raiz.position.y = (1 - eo(k01(T, T_TAB, T_TAB + .32))) * 4;
      const i = Math.max(0, itemEm(T)), c = tab.camera(i, k01(T, ITENS[i].t, ITENS[i].t + 1)); p = c.p; t = c.t;
      if (T < T_TAB + .34) { const u = K.eio(k01(T, T_TAB, T_TAB + .34)), c0 = tab.camera(0); p = c0.t.clone().add(V(0, 9, 3)).lerp(c0.p, u); t = c0.t }
      if (m && m[2] < tab.chegada) { const u = K.eio(k01(T, m[0], m[1])), A = tab.camera(m[2] - 1, 1), B = tab.camera(m[2]); p = A.p.lerp(B.p, u); t = A.t.lerp(B.t, u) }
    } else { b.raiz.position.copy(tab.parada(tab.chegada)); b.expressao('feliz'); const k = mola(T, T_FIM + .1); b.bracos[0].rotation.z = -2.6 * k; b.bracos[1].rotation.z = 2.6 * k; t = tab.parada(tab.chegada).add(V(0, 1.4, 0)); p = t.clone().add(V(0, .4, 6.4)) }
    conf.tocar(T, T > T_FIM ? T_FIM : null, tab.parada(tab.chegada));
    P.mira(K.respira(p, T), t, 40);
  },
  tela(g, T) {
    if (T < T_TAB) return K.legenda(g, T, 300);
    if (T < T_FIM - .05) { const i = itemEm(T); K.lista(g, T, T_TAB + .3, ITENS.map(s => s.curto), i); if (i >= 0) { K.grande(g, T, ITENS[i].t, ITENS[i].titulo, 520, 100); K.pilula(g, T, ITENS[i].t + .06, ITENS[i].sub, 620, 38) } K.anel(g, T, T_TAB + .3, ITENS.length - Math.max(0, i), ITENS.length); return }
    K.legenda(g, T, 300);
  },
  borrao: [...MOVES.map(([a, c]) => [a + .02, c - .01, .05]), [T_TAB - .02, T_TAB + .3, .07], [T_VIRA - .12, T_VIRA + .1, .06], [T_FIM - .12, T_FIM + .1, .06]],
  sons: [[T_VIRA - .1, 'whooshForte'], [T_TAB, 'whooshForte'], [T_TAB + .3, 'impactoGrave', -3], ...ITENS.map(s => [s.t, 'popM']), [T_FIM, 'fanfarra', -3]],
  marcas: [T_VIRA + .3, ...ITENS.map(s => s.t + .6), T_FIM + .5],
});
