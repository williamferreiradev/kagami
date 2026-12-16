/* KAGAMI 鏡 · motor 3D
   Para espelhar video feito em 3D (bonequinho, maquete, sala, tabuleiro): luz de verdade, sombra macia,
   fundo desfocado de miniatura, camera que chicoteia com borrao de movimento e telas 2D por cima.
   Igual ao motor 2D: um relogio so. renderFrame(t) desenha o segundo t, entao o render sai sempre igual.
   O video de cada pessoa mora em cena3d.js, que importa daqui (veja referencias/3d.md). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
export { THREE, Reflector };

export const W = 1080, H = 1920;
export const ESTILO = window.ESTILO || {};
export const COR = Object.assign({ fundo: '#ead7be', texto: '#ffffff', destaque: '#E5341D' }, ESTILO.cores || {});
export const AMARELO = '#ffd23f';
export const FONTE = 'KTexto, "Segoe UI Black", Arial, sans-serif';

// ---------- contas ----------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const k01 = (t, a, b) => clamp((t - a) / (b - a || 1e-6));
export const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const eo = k => 1 - Math.pow(1 - k, 3);
export const ob = k => { const c = 1.70158, d = c + 1; return 1 + d * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2) };
export const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) };
/** 0 -> 1 -> 0 entre a e a+d */
export const pulso = (t, a, d = .25) => { const u = (t - a) / d; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI) };
/** entra com mola: 0 antes de a, passa um pouco de 1 e assenta */
export const mola = (t, a, d = .3) => t <= a ? 0 : ob(k01(t, a, a + d));
export const V = (x = 0, y = 0, z = 0) => Array.isArray(x) ? new THREE.Vector3(...x) : new THREE.Vector3(x, y, z);
/** escala que some de verdade no zero (nada de objeto achatado aparecendo) */
export const escala = (o, k) => { o.scale.setScalar(Math.max(.001, k)); o.visible = k > .001 };

// ---------- palavras: quando('ritmo') devolve o segundo em que a palavra e dita ----------
const PAL = (window.PALAVRAS || []).map(p => Array.isArray(p) ? { w: p[0], s: p[1], e: p[2] } : p);
const limpa = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}%$@]/gu, '');
/* quando('ritmo') · quando('tres horas') · quando('ritmo', 2) = 2a vez · quando('ritmo', {depois: 5}) · {fim: true} */
export function quando(frase, op = 1) {
  const o = typeof op === 'number' ? { vez: op } : op;
  const alvo = String(frase).split(/\s+/).map(limpa).filter(Boolean); let vez = o.vez || 1;
  for (let i = 0; i + alvo.length <= PAL.length; i++) {
    if (PAL[i].s < (o.depois || 0)) continue;
    if (alvo.every((a, j) => limpa(PAL[i + j].w) === a) && --vez === 0) return o.fim ? PAL[i + alvo.length - 1].e : PAL[i].s;
  }
  throw new Error(`quando('${frase}') nao achou essa palavra na fala. Confira palavras.json e use a grafia de la.`);
}
export const PALAVRAS = PAL;
export const FIM_DA_FALA = PAL.length ? PAL[PAL.length - 1].e : (window.VOZ_DUR || 0);

// ---------- materiais e pecas de bloquinho ----------
const MATS = new Map();
export function mat(cor, o = {}) { const k = cor + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: cor, roughness: .55, metalness: 0, ...o })); return MATS.get(k) }
/** caixa de cantos redondos (a peca basica de tudo) */
export function caixa(w, h, d, cor, x = 0, y = 0, z = 0, r = .03, o) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.max(.001, Math.min(r, w / 2, h / 2, d / 2) - 1e-4)), typeof cor === 'string' ? mat(cor, o) : cor);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
export const grupo = (...ks) => { const g = new THREE.Group(); ks.forEach(k => g.add(k)); return g };
export const sombra = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } }); return o };
/** textura desenhada em canvas: texCanvas(512, 256, (g, w, h) => { ... }) */
export function texCanvas(w, h, desenha) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (desenha) desenha(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.cv = c; return t }
export function redesenha(t, desenha) { const g = t.cv.getContext('2d'); g.clearRect(0, 0, t.cv.width, t.cv.height); desenha(g, t.cv.width, t.cv.height); t.needsUpdate = true }
/** plano com textura. acesa=true: brilha como tela (nao pega sombra) */
export function tela(w, h, tex, x = 0, y = 0, z = 0, acesa = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), acesa ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }) : new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6 }));
  m.position.set(x, y, z); return m;
}
/** tela que muda com o tempo: so redesenha quando chave(T) muda. Chame m.up(T) a cada quadro */
export function telaViva(w, h, cw, ch, desenha, chave, acesa = true) {
  const tx = texCanvas(cw, ch); const m = tela(w, h, tx, 0, 0, 0, acesa); let k0 = {};
  m.up = T => { const k = chave(T); if (k === k0) return; k0 = k; redesenha(tx, (g, a, b) => desenha(g, a, b, T, k)) }; return m;
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r) }
/** visto verde desenhado no canvas */
export function visto(g, x, y, s, cor = '#2fbf71') { g.fillStyle = cor; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = s * .28; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - s * .45, y + s * .02); g.lineTo(x - s * .1, y + s * .38); g.lineTo(x + s * .5, y - s * .35); g.stroke() }
/** placa com texto (cartaz, etiqueta, preco) */
export function placa(txt, cor = '#20263d', fundo = '#fffdf6', w = .9, h = .4, tam = 90) {
  const tx = texCanvas(512, Math.round(512 * h / w), (c, a, b) => { c.fillStyle = fundo; c.fillRect(0, 0, a, b); c.fillStyle = cor; c.font = `900 ${tam}px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, a / 2, b / 2 + 4) });
  return tela(w, h, tx, 0, 0, 0, false);
}
const OURO = { metalness: .7, roughness: .25 };
export function chave(cor = '#ffc93d') { const ch = new THREE.Group(); const an = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 14, 32), mat(cor, OURO)); an.position.x = -.4; ch.add(an); ch.add(caixa(.7, .08, .08, cor, .05, 0, 0, .03, OURO), caixa(.08, .18, .08, cor, .32, -.12, 0, .02, OURO), caixa(.08, .13, .08, cor, .18, -.1, 0, .02, OURO)); return sombra(ch) }
export function cadeado(cor = '#ffc93d') { const g = new THREE.Group(); g.add(caixa(.56, .46, .22, cor, 0, 0, 0, .06, OURO)); const arco = new THREE.Mesh(new THREE.TorusGeometry(.17, .05, 12, 24, Math.PI), mat('#c9ccd6', OURO)); arco.position.y = .23; g.add(arco); g.add(caixa(.08, .14, .02, '#3a2a10', 0, -.02, .115, .02)); g.arco = arco; return sombra(g) }
export function celular(w = .5, h = .9, tex) { const g = grupo(caixa(w, h, .08, '#111114', 0, 0, 0, .08)); const s = tela(w * .9, h * .92, tex || texCanvas(360, 640, (c, a, b) => { c.fillStyle = '#1b1f33'; c.fillRect(0, 0, a, b) }), 0, 0, .045); g.add(s); g.tela = s; return sombra(g) }
export function moeda() { const m = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .05, 24), mat('#ffc93d', OURO)); m.castShadow = true; return m }

// ---------- palco: renderer, sala, luz, lente ----------
let P = null;
/* palco({ sala: true, ceu: '#ead7be', desfoque: .006, brilho: .28 })
   devolve { S, cam, luz: {ceu, sol, preenche, contra}, mira(p, alvo, fov), noite(k, cor), g2 (canvas 2D por cima) } */
export function palco(o = {}) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setSize(W, H); R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposicao ?? 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(R.domElement);
  const acc = document.createElement('canvas'); acc.width = W; acc.height = H; acc.style.display = 'none'; document.body.appendChild(acc);
  const ov = document.createElement('canvas'); ov.width = W; ov.height = H; document.body.appendChild(ov);
  const S = new THREE.Scene(), DIA = new THREE.Color(o.ceu || '#ead7be'); S.background = DIA.clone(); S.fog = new THREE.Fog(DIA.clone(), o.nevoa?.[0] ?? 24, o.nevoa?.[1] ?? 56);
  const cam = new THREE.PerspectiveCamera(40, W / H, .1, 200);
  // luz de estudio quente: ceu + sol com sombra macia + preenchimento azulado + contraluz
  const ceu = new THREE.HemisphereLight('#fff7ec', '#a08a76', 1.0); S.add(ceu);
  const sol = new THREE.DirectionalLight('#fff0dc', 2.7); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; S.add(sol, sol.target);
  const preenche = new THREE.DirectionalLight('#d8e6ff', .55); preenche.position.set(-8, 5, 6); S.add(preenche);
  const contra = new THREE.DirectionalLight('#ffd9a8', .9); contra.position.set(-3, 6, -8); S.add(contra);
  const comp = new EffectComposer(R); comp.setPixelRatio(1); comp.setSize(W, H); comp.addPass(new RenderPass(S, cam));
  const bokeh = new BokehPass(S, cam, { focus: 8, aperture: o.desfoque ?? .006, maxblur: .012 }); comp.addPass(bokeh);
  if (o.brilho !== 0) comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), o.brilho ?? .28, .45, .93));
  comp.addPass(new OutputPass());
  if (o.sala !== false) sala(S, o);
  const base = { ceu: 1.0, sol: 2.7, preenche: .55, contra: .9 }, NOITE = new THREE.Color();
  P = {
    R, S, cam, comp, bokeh, acc, ov, g2: ov.getContext('2d'), luz: { ceu, sol, preenche, contra },
    /** aponta a camera. foco = distancia ate o alvo (o resto fica desfocado) */
    mira(p, alvo, fov = 40, abertura) { cam.position.copy(p); cam.lookAt(alvo); cam.fov = fov; cam.updateProjectionMatrix(); sol.target.position.set(alvo.x, 0, alvo.z); sol.position.set(alvo.x + 5, 12, alvo.z + 8); bokeh.uniforms.focus.value = p.distanceTo(alvo); if (abertura != null) bokeh.uniforms.aperture.value = abertura },
    /** 0 = dia, 1 = noite (ceu escuro, luzes baixas: acenda luminaria, tela e neon por conta propria) */
    noite(k, cor = '#0d1226') { NOITE.set(cor); S.background.copy(DIA).lerp(NOITE, k); S.fog.color.copy(S.background); ceu.intensity = lerp(base.ceu, .12, k); sol.intensity = lerp(base.sol, .08, k); preenche.intensity = lerp(base.preenche, .05, k); contra.intensity = lerp(base.contra, .35, k); contra.color.set(k > .5 ? '#6d8cff' : '#ffd9a8') },
  };
  return P;
}
function sala(S, o) {
  const piso = texCanvas(1024, 1024, (g, w, h) => { g.fillStyle = o.piso || '#d9ae7e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(120,70,30,.07)' : 'rgba(255,255,255,.06)'; g.fillRect(i * 128, 0, 128, h); g.fillStyle = 'rgba(90,50,20,.22)'; g.fillRect(i * 128, 0, 3, h) } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(90,50,20,.18)'; g.fillRect(Math.floor(rnd(i) * 8) * 128, rnd(i + 7) * h, 128, 3) } });
  piso.wrapS = piso.wrapT = THREE.RepeatWrapping; piso.repeat.set(14, 14);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: piso, roughness: .8 })); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; S.add(p);
  const par = texCanvas(512, 512, (g, w, h) => { g.fillStyle = o.parede || '#f1e2cd'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,80,40,.1)'; g.fillRect(0, h * .74, w, h * .26); g.fillStyle = 'rgba(120,80,40,.3)'; g.fillRect(0, h * .74, w, 6) });
  par.wrapS = THREE.RepeatWrapping; par.repeat.set(8, 1);
  const pa = new THREE.Mesh(new THREE.PlaneGeometry(160, 22), new THREE.MeshStandardMaterial({ map: par, roughness: .95 })); pa.position.set(0, 11, o.fundoZ ?? -24); pa.receiveShadow = true; S.add(pa);
  for (let i = 0; i < 7; i++) {   // estantes e plantas nas laterais: o fundo desfocado ganha vida
    const s = i % 2 ? 1 : -1, z = -2 - i * 3;
    const est = grupo(caixa(1.2, 2.6, 2.2, '#b07a45', 0, 1.3, 0)); for (let j = 0; j < 3; j++) est.add(caixa(.9, .5, .6, ['#7fd1ae', '#f6c453', '#8fb6ff', '#ff9e7a', '#c6a3ff'][(i + j) % 5], .1, .6 + j * .8, (rnd(i * 3 + j) - .5) * 1.2));
    est.position.set(s * 11, 0, z); S.add(est);
    const pl = grupo(caixa(.8, .8, .8, '#c96f4a', 0, .4, 0)); for (let j = 0; j < 4; j++) { const f = caixa(.3, 1.1, .16, '#4caf6e', Math.cos(j * 1.6) * .2, 1.3, Math.sin(j * 1.6) * .2, .1); f.rotation.set(Math.sin(j) * .4, j, Math.cos(j * 2) * .5); pl.add(f) }
    pl.position.set(s * 9.2, 0, z + 1.4); S.add(pl);
  }
}

// ---------- tabuleiro de estacoes (um item da fala = uma casa com um objeto) ----------
const PASTEL = ['#f8c9d2', '#d2c4f6', '#c2ead6', '#fde4a9', '#c4dcf8'], BORDA = ['#e85a7a', '#8b6cf0', '#38b97c', '#f0a520', '#3d8ef0'];
export { BORDA as CORES_VIVAS };
/* tabuleiro({ casas: 10, colunas: 5, passo: 3 }) -> { pos(k), parada(k), topos[], chegada }
   As casas andam em zigue-zague, longe da camera. A casa "casas" (a ultima) e a chegada quadriculada. */
export function tabuleiro(o = {}) {
  const n = o.casas ?? 10, C = o.colunas ?? 5, PS = o.passo ?? 3, z0 = o.z0 ?? -3.6, filas = Math.ceil((n + 1) / C);
  const pos = k => { const r = Math.floor(k / C), c0 = k % C, c = r % 2 ? C - 1 - c0 : c0; return V((c - (C - 1) / 2) * PS, .24, z0 - r * PS) };
  const mesa = caixa(C * PS + .5, .2, filas * PS + .5, '#18161d', 0, .1, z0 - (filas - 1) * PS / 2, .05); mesa.castShadow = false; P.S.add(mesa);
  const topos = [];
  for (let k = 0; k <= n; k++) {
    const p = pos(k), fim = k === n, cor = PASTEL[k % 5], bor = BORDA[k % 5], L = PS * .9;
    const tx = texCanvas(512, 512, (g, w, h) => {
      if (fim) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#141414' : '#f6f6f6'; g.fillRect(i * 64, j * 64, 64, 64) } return }
      g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = bor; g.lineWidth = 22; rr(g, 11, 11, w - 22, h - 22, 30); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(170, 330, 110, 60, 0, 0, 7); g.fill();
      g.font = `italic 900 120px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = bor; g.fillText(String(k + 1), w / 2, h - 80);
    });
    P.S.add(caixa(L, .14, L, fim ? '#2a2a2a' : cor, p.x, .27, p.z, .04));
    const topo = new THREE.Mesh(new THREE.PlaneGeometry(L - .04, L - .04), new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: new THREE.Color(bor), emissiveIntensity: 0 }));
    topo.rotation.x = -Math.PI / 2; topo.position.set(p.x, .345, p.z); topo.receiveShadow = true; P.S.add(topo); topos.push(topo);
  }
  /** onde o personagem fica na casa k (canto esquerdo da frente; o objeto vai a direita) */
  const parada = k => { const p = pos(k); return k === n ? V(p.x, .345, p.z + .4) : V(p.x - PS * .27, .345, p.z + PS * .17) };
  /** poe um objeto na casa k, a direita do personagem */
  const objeto = (k, g, dx = .5) => { const p = pos(k); g.position.set(p.x + dx, .345, p.z - .3); sombra(g); P.S.add(g); return g };
  /** camera de estacao: proxima, um pouco de lado, o objeto e o personagem enchem a tela. u = 0..1 empurra devagar */
  const camera = (k, u = 0) => { const p = pos(k), s = (Math.floor(k / C) % 2) ? 1 : -1, t = V(p.x + .05, 1.15, p.z); return { p: t.clone().add(V(s * .9, 2.2 * (1 - .05 * u), 6.8 * (1 - .07 * u))), t } };
  return { pos, parada, objeto, camera, topos, chegada: n, casas: n, colunas: C, passo: PS };
}

// ---------- personagem de bloquinho (e a versao burro) ----------
function rostoTex(expr, cab) {
  return texCanvas(256, 256, g => {
    const olho = (x, ab = 1, ol = 0) => { g.fillStyle = '#fbfaf6'; g.fillRect(x, 96 + 34 * (1 - ab), 46, 52 * ab); g.fillStyle = '#121212'; g.fillRect(x + 14 + ol, 104 + 34 * (1 - ab), 22, 40 * ab) };
    const sob = (x, i) => { g.save(); g.translate(x + 26, 78); g.rotate(i); g.fillStyle = cab; g.fillRect(-28, -8, 56, 16); g.restore() };
    if (expr === 'feliz') { g.fillStyle = '#121212'; [62, 148].forEach(x => { g.fillRect(x, 118, 46, 14); g.fillRect(x + 4, 108, 38, 12) }); g.fillStyle = '#7a2e22'; g.fillRect(96, 172, 64, 26); g.fillStyle = '#fff'; g.fillRect(100, 172, 56, 9); sob(62, -.1); sob(148, .1) }
    else if (expr === 'triste') { olho(62, .6, -2); olho(148, .6, -2); sob(62, .35); sob(148, -.35); g.fillStyle = '#7a2e22'; g.fillRect(104, 188, 48, 10); g.fillStyle = '#8fd0ff'; g.fillRect(70, 150, 10, 26) }
    else if (expr === 'uau') { olho(62, 1.15, 0); olho(148, 1.15, 0); sob(62, -.25); sob(148, .25); g.fillStyle = '#5a1e16'; g.fillRect(110, 170, 36, 40) }
    else if (expr === 'serio') { olho(62, .8, 0); olho(148, .8, 0); sob(62, .2); sob(148, -.2); g.fillStyle = '#7a2e22'; g.fillRect(100, 184, 56, 10) }
    else if (expr === 'orgulho') { olho(62, .75, 4); olho(148, .75, 4); sob(62, -.15); sob(148, .15); g.fillStyle = '#7a2e22'; g.fillRect(100, 176, 70, 14); g.fillRect(160, 168, 12, 12) }
    else { olho(62, 1, 0); olho(148, 1, 0); sob(62, 0); sob(148, 0); g.fillStyle = '#7a2e22'; g.fillRect(98, 180, 60, 12) }
  });
}
/* boneco({ pele, cabelo, blusa, calca, tenis, letra, corLetra, cordao })
   -> { raiz, corpo, tronco, cabeca, bracos[esq, dir], pernas[esq, dir], maos[esq, dir],
        expressao('neutro'|'feliz'|'triste'|'uau'|'serio'|'orgulho'), burro(sim), oculos, capelo, esticar(k), reset(T) }
   Unidade: o boneco tem ~2,1 de altura. bracos[i].rotation.x negativo levanta pra frente. */
export function boneco(o = {}) {
  const L = Object.assign({ pele: '#e3a877', cabelo: '#1b1411', blusa: '#1e1e26', calca: '#3a4150', tenis: '#f0f0f0', letra: (window.ESTILO?.perfil?.nome || 'K').trim()[0]?.toUpperCase() || 'K', corLetra: COR.destaque, cordao: true }, o);
  const raiz = new THREE.Group(), corpo = new THREE.Group(); raiz.add(corpo); P.S.add(raiz);
  const pernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .16, .64, 0); p.add(caixa(.27, .52, .3, L.calca, 0, -.26, 0, .02), caixa(.29, .13, .36, L.tenis, 0, -.575, .03, .02)); corpo.add(p); return p });
  const tronco = new THREE.Group(); tronco.position.y = .64; corpo.add(tronco);
  tronco.add(caixa(.72, .68, .4, L.blusa, 0, .34, 0, .03));
  if (L.letra) { const t = texCanvas(256, 256, (g, w, h) => { g.font = `900 150px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = L.corLetra; g.fillText(L.letra, w / 2, h / 2 + 8) }); tronco.add(tela(.36, .36, t, 0, .4, .203, false)) }
  if (L.cordao) tronco.add(caixa(.04, .2, .03, '#dddddd', -.1, .58, .21, .01), caixa(.04, .2, .03, '#dddddd', .1, .58, .21, .01));
  const bracos = [-1, 1].map(s => { const sh = new THREE.Group(); sh.position.set(s * .47, .6, 0); sh.add(caixa(.21, .5, .24, L.blusa, 0, -.24, 0, .02), caixa(.2, .15, .23, L.pele, 0, -.56, 0, .02)); tronco.add(sh); return sh });
  const maos = bracos.map(b => { const m = new THREE.Group(); m.position.set(0, -.62, .08); b.add(m); return m });
  const cabeca = new THREE.Group(); cabeca.position.y = .7; tronco.add(cabeca);
  const gente = new THREE.Group(); cabeca.add(gente);
  gente.add(caixa(.76, .7, .72, L.pele, 0, .35, 0, .03));
  gente.add(caixa(.8, .18, .76, L.cabelo, 0, .74, 0, .03), caixa(.8, .52, .12, L.cabelo, 0, .46, -.33, .02), caixa(.8, .12, .08, L.cabelo, 0, .63, .35, .02), caixa(.08, .3, .62, L.cabelo, -.4, .56, 0, .02), caixa(.08, .3, .62, L.cabelo, .4, .56, 0, .02));
  const ROST = {}; ['neutro', 'feliz', 'triste', 'uau', 'serio', 'orgulho'].forEach(e => ROST[e] = rostoTex(e, L.cabelo));
  const rosto = tela(.7, .66, ROST.neutro, 0, .33, .362, false); gente.add(rosto);
  const oculos = grupo(caixa(.3, .17, .05, '#050505', -.17, .39, .38, .02), caixa(.3, .17, .05, '#050505', .17, .39, .38, .02), caixa(.68, .04, .05, L.corLetra, 0, .48, .38, .01)); gente.add(oculos); oculos.visible = false;
  // cabeca de burro, no mesmo bloquinho (o topete do personagem fica)
  const burroCab = new THREE.Group(); cabeca.add(burroCab); burroCab.visible = false;
  const olhosB = texCanvas(256, 128, g => { [40, 150].forEach(x => { g.fillStyle = '#fbfaf6'; g.fillRect(x, 30, 66, 70); g.fillStyle = '#121212'; g.fillRect(x + 22, 52, 26, 40); g.fillStyle = '#6e6a74'; g.fillRect(x - 4, 22, 74, 34) }) });
  burroCab.add(caixa(.74, .68, .7, '#8e8a93', 0, .34, 0, .03), caixa(.54, .34, .28, '#efe6d6', 0, .16, .44, .04), caixa(.08, .06, .02, '#3a3036', -.12, .24, .585, .01), caixa(.08, .06, .02, '#3a3036', .12, .24, .585, .01), caixa(.11, .13, .05, '#ffffff', -.06, -.04, .5, .01), caixa(.11, .13, .05, '#ffffff', .06, -.04, .5, .01), tela(.7, .35, olhosB, 0, .5, .352, false), caixa(.32, .16, .32, L.cabelo, 0, .74, .04, .03));
  const orelhas = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .22, .66, 0); e.rotation.z = -s * .35; e.add(caixa(.16, .62, .1, '#8e8a93', 0, .31, 0, .03), caixa(.08, .46, .02, '#f2a7b5', 0, .31, .055, .01)); burroCab.add(e); return e });
  const capelo = grupo(caixa(.95, .06, .95, '#16141c', 0, 0, 0, .01), caixa(.6, .2, .6, '#16141c', 0, -.12, 0, .03), caixa(.04, .3, .04, AMARELO, .42, -.15, .42, .01)); capelo.position.y = .9; cabeca.add(capelo); capelo.visible = false;
  sombra(raiz);
  const b = {
    raiz, corpo, tronco, cabeca, bracos, pernas, maos, rosto, oculos, capelo, orelhas, gente, burroCab,
    expressao(e) { rosto.material.map = ROST[e] || ROST.neutro },
    burro(sim) { gente.visible = !sim; burroCab.visible = !!sim },
    /** esticada da transformacao (k 0..1). Junte com borrao() no mesmo instante */
    esticar(k) { corpo.scale.set(1 + k * .7, 1 - k * .2, 1) },
    /** pose de descanso que respira. Chame no comeco de cada quadro e mexa depois */
    reset(T) {
      raiz.rotation.set(0, 0, 0); corpo.position.set(0, 0, 0); corpo.scale.set(1, 1, 1); tronco.rotation.set(0, 0, 0); cabeca.rotation.set(0, Math.sin(T * 1.3) * .08, 0);
      bracos.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * .08 + Math.sin(T * 2 + i) * .02)); pernas.forEach(l => l.rotation.set(0, 0, 0)); maos.forEach(m => m.rotation.set(0, 0, 0));
      orelhas.forEach((e, i) => e.rotation.z = (i ? -1 : 1) * (.35 + Math.sin(T * 5 + i) * .08)); tronco.position.y = .64 + Math.sin(T * 2.2) * .008;
    },
    /** pulo de uma casa: k 0..1 do salto. Pernas e bracos acompanham */
    pulo(k) { const s = Math.sin(k * Math.PI); raiz.position.y += s * .9; pernas[0].rotation.x = -s * .6; pernas[1].rotation.x = s * .4; bracos[0].rotation.x = -s * .9; bracos[1].rotation.x = -s * .9; return s },
  };
  return b;
}

/* confete 3D: const c = confete(); no quadro: c.tocar(T, t0, centro) */
export function confete(n = 90) {
  const cs = [...Array(n)].map((_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.09, .14), new THREE.MeshStandardMaterial({ color: [COR.destaque, AMARELO, '#3d8ef0', '#38b97c', '#c6a3ff', '#ffffff'][i % 6], side: THREE.DoubleSide, roughness: .6 })); m.castShadow = true; m.visible = false; P.S.add(m); return m });
  return { tocar(T, t0, c) { cs.forEach((m, i) => { const u = T - t0 - rnd(i) * .25; m.visible = t0 != null && u > 0 && u < 4.5; if (!m.visible) return; const a = rnd(i + 9) * Math.PI * 2, r = .4 + rnd(i + 3) * 2.2; m.position.set(c.x + Math.cos(a) * r + Math.sin(u * 3 + i) * .15, Math.max(.36, c.y + 3.6 + rnd(i + 1) * 1.4 - u * 1.1), c.z + Math.sin(a) * r * .6 + .6); m.rotation.set(u * 6 + i, u * 4, i) }) } };
}

/* trilha de camera: planos [t0, t1, {p:[x,y,z], t:[x,y,z]}, {p, t}, fov?]
   dentro do plano a camera anda de um ponto ao outro (empurra, sobe, orbita). Entre planos, corte seco */
export function trilha(planos) {
  const ps = planos.map(([a, b, de, ate, fov]) => [a, b, { p: V(de.p), t: V(de.t) }, { p: V(ate.p), t: V(ate.t) }, fov || 40]);
  return T => { const s = ps.find(x => T >= x[0] && T < x[1]) || (T < ps[0][0] ? ps[0] : ps[ps.length - 1]); const k = eio(k01(T, s[0], s[1])); return { p: s[2].p.clone().lerp(s[3].p, k), t: s[2].t.clone().lerp(s[3].t, k), fov: s[4] } };
}
/** camera que respira (nunca fica parada de todo) */
export const respira = (p, T, a = 1) => { p.x += Math.sin(T * .9) * .025 * a; p.y += Math.sin(T * 1.3) * .02 * a; return p };

// ---------- telas 2D por cima (o texto do video) ----------
export function contorno(g, txt, x, y, fill, lw = 16, cor = 'rgba(18,16,22,.96)') { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = cor; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y) }
/** texto grande inclinado com contorno, entra com mola */
export function grande(g, T, t0, txt, y, tam = 120, cor = AMARELO, lw = 20) { if (T < t0) return; const k = ob(clamp((T - t0) / .2)); g.save(); g.translate(W / 2, y); g.scale(k, k); g.font = `italic 900 ${tam}px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width; if (tw > 980) g.scale(980 / tw, 980 / tw); contorno(g, txt, 0, 0, cor, lw); g.restore() }
/** pilula branca de subtitulo */
export function pilula(g, T, t0, txt, y, tam = 40) { if (T < t0) return; const k = ob(clamp((T - t0) / .2)); g.save(); g.translate(W / 2, y); g.scale(k, k); g.font = `800 ${tam}px ${FONTE}`; const tw = Math.min(980, g.measureText(txt).width + 64); g.fillStyle = '#ffffff'; rr(g, -tw / 2, -tam * .85, tw, tam * 1.7, tam * .85); g.fill(); g.strokeStyle = '#141218'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#141218'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 3, tw - 40); g.restore() }
/** carimbo que bate na tela */
export function carimbo(g, T, t0, txt, cor = '#ff3d4f', y = 600) { if (T < t0) return; const k = clamp((T - t0) / .14), s = lerp(2.3, 1, eo(k)); g.save(); g.font = `italic 900 130px ${FONTE}`; const tw = Math.min(1000, g.measureText(txt).width + 90); g.translate(W / 2, y); g.rotate(-.1); g.scale(s, s); g.globalAlpha = clamp(k * 2); g.strokeStyle = cor; g.lineWidth = 16; rr(g, -tw / 2, -100, tw, 200, 30); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; contorno(g, txt, 0, 8, cor, 12); g.restore() }
/** lista do topo que vai se preenchendo (itens: textos curtos; atual: indice do item da vez, -1 = nada) */
export function lista(g, T, t0, itens, atual, y = 260) {
  const a = ob(clamp((T - t0) / .3)); if (a <= 0) return; const cols = itens.length > 8 ? 2 : 1, porCol = Math.ceil(itens.length / cols), lh = Math.min(40, 250 / porCol), h = porCol * lh + 46, CN = ['#c6a3ff', '#8fb6ff', '#7fd1ae', '#f6c453', '#ff9e7a', '#ff8fb1', '#9be7ff'];
  g.save(); g.translate(W / 2, y); g.scale(a, a); g.fillStyle = 'rgba(20,19,26,.93)'; rr(g, -450, -h / 2, 900, h, 26); g.fill(); g.textBaseline = 'middle'; const fs = Math.round(lh * .82);
  itens.forEach((s, i) => { const c = Math.floor(i / porCol), r = i % porCol, x = -420 + c * 450, yy = -h / 2 + 23 + lh / 2 + r * lh; g.font = `900 ${fs}px ${FONTE}`; g.fillStyle = CN[r % 7]; g.textAlign = 'right'; g.fillText(String(i + 1), x + 30, yy); g.textAlign = 'left'; if (i <= atual) { g.fillStyle = i === atual ? AMARELO : '#ffffff'; g.font = `800 ${fs}px ${FONTE}`; g.fillText(s, x + 44, yy, 380) } else { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 44, yy - 3, 150, 6) } });
  g.restore();
}
/** contador em anel (canto de baixo): quantos faltam */
export function anel(g, T, t0, falta, total, x = 900, y = 1330) { const k = ob(clamp((T - t0) / .3)); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#16141c'; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); g.strokeStyle = AMARELO; g.beginPath(); g.arc(0, 0, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * falta / total); g.stroke(); g.fillStyle = '#fff'; g.font = `900 44px ${FONTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(falta), 0, 3); g.restore() }
/** botao (seguir, comentar, direct). tocado: muda de cor quando o dedo bate */
export function botao(g, T, t0, txt, y = 1480, cor = COR.destaque, tocadoEm = null, txtTocado = null) { if (T < t0) return; const k = ob(clamp((T - t0) / .25)), tc = tocadoEm != null && T > tocadoEm, s = k * (1 - .08 * pulso(T, tocadoEm ?? -9, .2)); g.save(); g.translate(W / 2, y); g.scale(s, s); g.font = `900 48px ${FONTE}`; const tw = g.measureText(tc && txtTocado ? txtTocado : txt).width + 110; g.fillStyle = tc ? '#2b2930' : cor; rr(g, -tw / 2, -52, tw, 104, 52); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tc && txtTocado ? txtTocado : txt, 0, 3); g.restore() }
/** legenda palavra a palavra, em grupos de ate 3, palavra-chave em amarelo */
let GR = null;
export function legenda(g, T, y = 330, destaques = []) {
  if (!GR) { GR = []; let c = []; PAL.forEach(p => { c.push({ w: String(p.w).replace(/[.,!?…"]+$/, ''), s: p.s, e: p.e }); if (c.length >= 3 || /[.,!?…]$/.test(p.w)) { GR.push(c); c = [] } }); if (c.length) GR.push(c) }
  const ds = destaques.map(limpa); let gi = -1;
  for (let i = 0; i < GR.length; i++) { const a = GR[i][0].s - .03, b = GR[i + 1] ? Math.min(GR[i + 1][0].s - .03, GR[i].at(-1).e + .5) : GR[i].at(-1).e + .6; if (T >= a && T < b) { gi = i; break } }
  if (gi < 0) return; const gr = GR[gi], pop = ob(clamp((T - gr[0].s + .03) / .14));
  g.save(); g.font = `italic 900 86px ${FONTE}`; g.textBaseline = 'middle'; const gap = 24, ws = gr.map(w => g.measureText(w.w.toUpperCase()).width), tot = ws.reduce((a, b) => a + b, 0) + gap * (gr.length - 1), sc = Math.min(1, 960 / tot) * (.85 + .15 * pop);
  g.translate(W / 2, y); g.scale(sc, sc); let x = -tot / 2;
  gr.forEach((w, i) => { const at = T >= w.s - .02 && T < w.e + .05, sw = at ? 1 + .08 * Math.sin(clamp((T - w.s) / .16) * Math.PI) : 1; g.save(); g.translate(x + ws[i] / 2, 0); g.scale(sw, sw); g.textAlign = 'center'; contorno(g, w.w.toUpperCase(), 0, 0, ds.includes(limpa(w.w)) ? AMARELO : '#ffffff', 18); g.restore(); x += ws[i] + gap });
  g.restore();
}

// ---------- a cena: liga tudo ao relogio do Kagami ----------
/* cena({
     quadro(T)      monta o mundo no segundo T (luz, objetos, personagem, camera: chame P.mira no fim)
     tela(g, T)     desenha o texto 2D por cima (g = canvas 1080x1920 ja limpo)
     borrao: [[de, ate, abertura]]   trechos com borrao de movimento (chicote de camera, transformacao). abertura ~ .05 s
     sons: [[t, 'nome', db]]         efeitos (nomes de sons/sons.json do Kagami)
     marcas: [t...]                  instantes importantes (a folha de provas mira neles)
     dur                             duracao (padrao: fim da fala + 0,9 s)
   }) */
export function cena(o) {
  if (!P) throw new Error('chame palco() antes de cena()');
  const dur = o.dur ?? Math.max(window.VOZ_DUR || 0, FIM_DA_FALA + .9), BL = o.borrao || [], g2 = P.g2, ga = P.acc.getContext('2d');
  const quadro = T => { o.quadro(T); P.comp.render() };
  window.renderFrame = async t => {
    const bl = BL.find(([a, b]) => t >= a && t < b);
    if (!bl) { P.acc.style.display = 'none'; quadro(t) }
    else { const n = 8, sp = bl[2] ?? .05; ga.clearRect(0, 0, W, H); for (let i = 0; i < n; i++) { quadro(t - sp / 2 + sp * i / (n - 1)); ga.globalAlpha = 1 / (i + 1); ga.drawImage(P.R.domElement, 0, 0) } ga.globalAlpha = 1; P.acc.style.display = 'block' }
    g2.clearRect(0, 0, W, H); if (o.tela) o.tela(g2, t);
  };
  const avisos = [], sons = (o.sons || []).map(s => Array.isArray(s) ? { t: s[0], som: s[1], db: s[2] || 0 } : s).filter(s => s.t >= 0 && s.t < dur).sort((a, b) => a.t - b.t);
  if (!window.PALAVRAS?.length) avisos.push('sem palavras.json: rode kagami palavras para prender a cena na fala');
  const m = [...new Set([0, ...(o.marcas || []), dur - .4])].filter(t => t >= 0 && t < dur).sort((a, b) => a - b);
  window.REVISAR = () => [];
  window.SAIDA = { dur, sons, videos: [], avisos, cenas: m.map((t, i) => ({ de: t, ate: m[i + 1] ?? dur, entradas: [t] })) };
  document.fonts.ready.then(async () => {
    const q = new URLSearchParams(location.search); await window.renderFrame(+(q.get('t') || 0)); window.PRONTO = true;
    if (q.has('tocar')) previa(dur);
  });
}
function previa(dur) {   // kagami previa: toca com a voz (espaco = toca/pausa)
  const au = new Audio('voz.wav'); let t0 = performance.now(), toc = true; au.play().catch(() => { });
  addEventListener('keydown', e => { if (e.code === 'Space') { toc = !toc; toc ? au.play() : au.pause() } });
  const volta = async () => { const T = !au.paused && au.currentTime ? au.currentTime : (performance.now() - t0) / 1000 % dur; if (toc) await window.renderFrame(Math.min(T, dur)); requestAnimationFrame(volta) }; volta();
}
