// Exemplo do modo 3D: o personagem flopa, vira burro, passa por 3 estacoes de um tabuleiro e volta a ser gente.
// E a estrutura dos virais de "tabuleiro" feitos em 3D: gancho com transformacao, um objeto com uma acao por item,
// lista no topo, contador em anel, camera que chicoteia com borrao e fecha com recompensa + chamada.
import * as K from './kagami3d.js';
const { V, k01, eo, ob, mola, pulso, quando } = K;

// ---------- tempos: tudo preso na fala ----------
const T_BURRO = quando('burro'), T_FALTARAM = quando('faltaram'), T_TAB = quando('um gancho');
const ITENS = [
  { t: T_TAB, titulo: 'GANCHO EM 2 SEGUNDOS', sub: 'a primeira frase prende', curto: 'Gancho em 2 s' },
  { t: quando('uma novidade'), titulo: '1 NOVIDADE POR SEGUNDO', sub: 'algo muda na tela o tempo todo', curto: '1 novidade/s' },
  { t: quando('e legenda'), titulo: 'LEGENDA LIVRE', sub: 'nunca em cima do rosto', curto: 'Legenda livre' },
];
const T_PRONTO = quando('pronto'), T_AGORA = quando('agora'), T_SALVA = quando('salva');
const itemEm = T => { let k = -1; ITENS.forEach((s, i) => { if (T >= s.t - .02) k = i }); return T >= T_PRONTO - .3 ? -1 : k };

// ---------- mundo ----------
const P = K.palco();                                        // sala quente, luz de estudio, fundo desfocado
const tab = K.tabuleiro({ casas: 3, colunas: 4 });          // 3 casas + chegada
const b = K.boneco({ letra: 'K' });                         // troque as cores: pele, cabelo, blusa, calca, tenis
const conf = K.confete();
const ATUALIZA = [];

// celular na mao (mostra o video flopado)
const fone = K.telaViva(.45, .83, 360, 640, (g, w, h, T, n) => { g.fillStyle = '#2a2140'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `900 120px ${K.FONTE}`; g.textAlign = 'center'; g.fillText(n, w / 2, 340); g.font = `800 44px ${K.FONTE}`; g.fillText('views', w / 2, 410) }, T => Math.max(3, Math.round(240 - 237 * k01(T, .1, T_BURRO))));
const cel = K.grupo(K.caixa(.5, .9, .08, '#111114', 0, 0, 0, .08), fone); fone.position.z = .045; b.maos[1].add(cel); ATUALIZA.push(T => fone.up(T));

// estacao 1: anzol que fisga + cronometro de 2 s
{ const g = new K.THREE.Group(); g.add(K.caixa(.1, 1.8, .1, '#5a3a22', -.4, .9, 0), K.caixa(1.0, .08, .08, '#5a3a22', 0, 1.78, 0));
  const linha = K.caixa(.02, 1, .02, '#dddddd', .5, 1.28, 0, .005); const anzol = new K.THREE.Mesh(new K.THREE.TorusGeometry(.16, .035, 10, 30, Math.PI * 1.4), K.mat('#c9ccd6', { metalness: .8, roughness: .2 })); g.add(linha, anzol);
  const relo = K.telaViva(.6, .6, 256, 256, (c, w, h, T, n) => { c.fillStyle = '#fffdf7'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = K.COR.destaque; c.lineWidth = 20; c.beginPath(); c.arc(128, 128, 100, -Math.PI / 2, -Math.PI / 2 + n / 2 * Math.PI * 2); c.stroke(); c.fillStyle = '#20263d'; c.font = `900 90px ${K.FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.ceil(2 - n) + 's', 128, 134) }, T => Math.round(Math.min(2, Math.max(0, T - ITENS[0].t)) * 10) / 10, false);
  relo.position.set(.15, .7, .3); g.add(relo);
  tab.objeto(0, g, .3);
  ATUALIZA.push(T => { relo.up(T); const d = Math.sin(Math.max(0, T - ITENS[0].t) * 6) * .15; anzol.position.set(.5 + d, .72 + mola(T, ITENS[0].t + .3, .3) * .2, 0); anzol.rotation.z = Math.PI * .8 + d; linha.position.x = .5 + d / 2; linha.rotation.z = -d * .5 }) }
// estacao 2: tela que troca de cartao a cada 1/3 de segundo
{ const g = new K.THREE.Group(); g.add(K.caixa(.16, .6, .16, '#2a2a30', 0, .3, 0), K.caixa(1.5, 1.0, .1, '#1b1b22', 0, 1.1, 0, .05));
  const CS = K.CORES_VIVAS; const tl = K.telaViva(1.42, .92, 512, 330, (c, w, h, T, n) => { c.fillStyle = '#14121a'; c.fillRect(0, 0, w, h); c.fillStyle = CS[n % 5]; K.rr(c, 60, 50, w - 120, h - 100, 24); c.fill(); c.fillStyle = '#fff'; c.font = `900 110px ${K.FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['ZOOM', 'TEXTO', 'CORTE', 'SOM', 'PROVA'][n % 5], w / 2, h / 2) }, T => Math.max(0, Math.floor((T - ITENS[1].t) * 3)));
  tl.position.set(0, 1.1, .055); g.add(tl); tab.objeto(1, g, .4); ATUALIZA.push(T => tl.up(T)) }
// estacao 3: legenda desce e libera o rosto
{ const g = new K.THREE.Group(); const t3 = ITENS[2].t;
  const tl = K.telaViva(.7, 1.26, 360, 640, (c, w, h, T, k) => { c.fillStyle = '#6d8fb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e3a877'; c.fillRect(100, 160, 160, 170); c.fillStyle = '#1b1411'; c.fillRect(90, 140, 180, 44); c.fillStyle = '#121212'; c.fillRect(135, 230, 22, 26); c.fillRect(203, 230, 22, 26);
    const y = 250 + k * 250; c.fillStyle = 'rgba(0,0,0,.8)'; K.rr(c, 30, y, 300, 90, 16); c.fill(); c.fillStyle = k ? '#ffd23f' : '#fff'; c.font = `900 40px ${K.FONTE}`; c.textAlign = 'center'; c.fillText('LEGENDA', 180, y + 58); if (k >= 1) K.visto(c, 300, 90, 34) }, T => Math.round(eo(k01(T, t3 + .25, t3 + .6)) * 10) / 10);
  const fone3 = K.grupo(K.caixa(.78, 1.38, .08, '#111114', 0, 0, 0, .08), tl); tl.position.z = .045; fone3.position.set(0, 1.0, 0); g.add(fone3, K.caixa(.5, .2, .3, '#2a2a30', 0, .1, .05));
  tab.objeto(2, g, .4); ATUALIZA.push(T => tl.up(T)) }

// ---------- personagem ----------
const MOVES = ITENS.slice(1).map((s, i) => [s.t - .26, s.t + .02, i + 1]).concat([[T_PRONTO - .3, T_PRONTO, tab.chegada]]);
const GANCHO = V(-.3, 0, 5);
function personagem(T) {
  b.reset(T); b.burro(T >= T_BURRO && T < T_AGORA); b.esticar(Math.max(pulso(T, T_BURRO - .1, .24), pulso(T, T_AGORA - .1, .24)));
  b.oculos.visible = T > T_AGORA; cel.visible = T < T_TAB;
  if (T < T_TAB) {   // gancho: olha o celular, flopa, vira burro
    b.raiz.position.copy(GANCHO); b.raiz.rotation.y = .2; b.bracos[1].rotation.set(-1.3, 0, .15); b.maos[1].rotation.set(1.3, -.3, 0); b.cabeca.rotation.x = .2;
    b.expressao(T < T_BURRO ? 'triste' : 'neutro'); if (T > T_FALTARAM) { b.cabeca.rotation.set(-.05, -.2, 0); b.bracos[0].rotation.z = -.4 - .3 * pulso(T, T_FALTARAM + .3, .5) }
    return;
  }
  if (T < T_AGORA) {   // tabuleiro: pula de casa em casa e aponta o objeto
    let pos = tab.parada(0), salto = 0; MOVES.forEach(([a, c, al]) => { if (T >= c) pos = tab.parada(al) });
    const m = MOVES.find(([a, c]) => T >= a && T < c); if (m) { const u = K.eio(k01(T, m[0], m[1])); pos = tab.parada(m[2] - 1).lerp(tab.parada(m[2]), u); b.raiz.position.copy(pos); salto = b.pulo(u) } else b.raiz.position.copy(pos);
    b.raiz.rotation.y = .25; if (T < T_TAB + .32) b.raiz.position.y = (1 - eo(k01(T, T_TAB, T_TAB + .32))) * 4;
    const i = itemEm(T); if (i >= 0 && !salto) { const k = eo(k01(T, ITENS[i].t + .05, ITENS[i].t + .3)); b.bracos[1].rotation.set(-1.0 * k, 0, .25); b.cabeca.rotation.y = .35 * k }
    return;
  }
  b.raiz.position.copy(tab.parada(tab.chegada)); b.expressao('feliz');   // chegou: gente de novo, comemora
  const k = mola(T, T_AGORA + .1, .3); b.bracos[0].rotation.z = -2.6 * k; b.bracos[1].rotation.z = 2.6 * k; b.raiz.position.y += pulso(T, T_AGORA + .1, .35) * .35;
}

// ---------- camera ----------
const plano = K.trilha([
  [0, T_BURRO - .1, { p: [.4, 1.8, 10.2], t: [0, 1.4, 5] }, { p: [.3, 1.75, 9.3], t: [0, 1.4, 5] }],
  [T_BURRO - .1, T_FALTARAM, { p: [-.2, 1.7, 8.2], t: [-.2, 1.55, 5] }, { p: [-.2, 1.7, 7.6], t: [-.2, 1.55, 5] }],
  [T_FALTARAM, T_TAB, { p: [.6, 2.6, 10.5], t: [0, 1.2, 4] }, { p: [.6, 3.2, 10.8], t: [0, 1.0, 3] }],
]);
function camera(T) {
  let p, t, f = 40;
  if (T < T_TAB) ({ p, t, fov: f } = plano(T));
  else if (T < T_PRONTO - .3) {
    const i = Math.max(0, itemEm(T)), m = MOVES.find(([a, c, al]) => T >= a && T < c && al < tab.chegada);
    if (T < T_TAB + .34) { const u = K.eio(k01(T, T_TAB, T_TAB + .34)), c0 = tab.camera(0); p = c0.t.clone().add(V(0, 9, 3)).lerp(c0.p, u); t = c0.t }   // mergulho
    else if (m) { const u = K.eio(k01(T, m[0], m[1])), A = tab.camera(m[2] - 1, 1), B = tab.camera(m[2]); p = A.p.lerp(B.p, u); t = A.t.lerp(B.t, u) }   // chicote
    else { const t1 = i < ITENS.length - 1 ? ITENS[i + 1].t - .26 : T_PRONTO - .3, c = tab.camera(i, k01(T, ITENS[i].t, t1)); p = c.p; t = c.t }   // empurra devagar
  } else { const al = tab.parada(tab.chegada).add(V(0, 1.4, 0)), u = K.eio(k01(T, T_PRONTO - .3, T_PRONTO + .1)), A = tab.camera(ITENS.length - 1, 1); p = A.p.lerp(al.clone().add(V(0, .4, 6.4 - .6 * k01(T, T_AGORA, K.FIM_DA_FALA))), u); t = A.t.lerp(al, u) }
  P.mira(K.respira(p, T), t, f, T > T_TAB && T < T_PRONTO ? .007 : .005);
}

// ---------- luz ----------
const brilho = new K.THREE.PointLight('#fff1b8', 0, 10, 1.4); P.S.add(brilho);
function luz(T) {
  tab.topos.forEach((m, k) => m.material.emissiveIntensity = T < T_TAB ? .9 * pulso(T, T_FALTARAM + k * .15, .5) : 0);   // "faltaram tres": as casas acendem no fundo
  const c = tab.parada(tab.chegada); brilho.position.set(c.x + .8, 2.8, c.z + 1.6); brilho.intensity = T > T_AGORA ? 1.2 + 5 * pulso(T, T_AGORA, .6) : 0;
}

// ---------- cena ----------
K.cena({
  quadro(T) {
    luz(T); ATUALIZA.forEach(f => f(T)); personagem(T); conf.tocar(T, T > T_AGORA ? T_AGORA : null, tab.parada(tab.chegada)); camera(T);
  },
  tela(g, T) {
    if (T < T_TAB) { K.legenda(g, T, 300, ['flopou', 'burro', 'tres']); if (T > T_BURRO && T < T_FALTARAM) K.carimbo(g, T, T_BURRO + .05, 'FLOPOU', '#ff3d4f', 560); return }
    if (T < T_PRONTO - .05) { const i = itemEm(T); K.lista(g, T, T_TAB + .3, ITENS.map(s => s.curto), i); if (i >= 0) { K.grande(g, T, ITENS[i].t, ITENS[i].titulo, 520, 96); K.pilula(g, T, ITENS[i].t + .06, ITENS[i].sub, 620, 38) } K.anel(g, T, T_TAB + .3, ITENS.length - Math.max(0, i), ITENS.length); return }
    K.grande(g, T, T_PRONTO, 'AGORA É VÍDEO', 280, 110, '#ffffff'); K.grande(g, T, T_AGORA + .2, 'DE VERDADE', 400, 130); K.botao(g, T, T_SALVA - .1, 'Salvar', 1480, K.COR.destaque, T_SALVA + .35, 'Salvo ✓');
  },
  borrao: [...MOVES.map(([a, c]) => [a + .02, c - .01, .05]), [T_TAB - .02, T_TAB + .3, .07], [T_BURRO - .12, T_BURRO + .1, .06], [T_AGORA - .12, T_AGORA + .1, .06]],
  sons: [[.05, 'popM'], [T_BURRO - .1, 'whooshForte'], [T_BURRO + .05, 'impacto', -2], [T_FALTARAM, 'subida', -4], [T_TAB, 'whooshForte'], [T_TAB + .3, 'impactoGrave', -3],
    ...ITENS.slice(1).map(s => [s.t - .24, 'whoosh', -4]), [ITENS[0].t + .3, 'tique'], [ITENS[1].t + .1, 'digitarCurto', -4], [ITENS[2].t + .6, 'sucesso', -2],
    [T_PRONTO - .3, 'whooshForte'], [T_AGORA - .1, 'espelho'], [T_AGORA + .1, 'fanfarra', -3], [T_SALVA + .35, 'clique']],
  marcas: [T_BURRO + .3, T_FALTARAM + .4, ...ITENS.map(s => s.t + .7), T_AGORA + .5, T_SALVA + .5],
});
