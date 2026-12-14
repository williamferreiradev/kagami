"""REFLEXO: o raio-x (imagem para mostrar) e a comparacao entre a referencia e o video novo."""
import base64, html, io, json, math
from pathlib import Path
from .base import MODELOS, SKILL, Erro, abrir_navegador, diz, gravar_json, ler_json, limpar

TINTA, WASHI, SHU = '#14110F', '#F2EBDD', '#E5341D'
E = lambda s: html.escape(str(s))
DICA = {'Velocidade das novidades': 'ponha (ou tire) um elemento nas cenas mais longas, ate chegar perto do ritmo da referencia.',
        'Força dos 3 primeiros segundos': 'o comeco tem menos novidade que a referencia: mais uma peca, batida ou corte antes do segundo 3.',
        'Tamanho dos planos': 'junte cenas curtas ou divida as longas, perto do plano tipico da referencia.',
        'Desenho do ritmo': 'a referencia acelera em momentos diferentes. Compare as duas curvas do reflexo.png e mova as entradas.',
        'Velocidade da fala': 'mude o --ritmo da voz, ou a quantidade de palavras do roteiro.'}
N = lambda v, c=1: f'{v:.{c}f}'.replace('.', ',')


def barras(q, n=180, alt=300):
    """Codigo de barras do filme: cada risco e a cor de um instante, de cima a baixo."""
    import numpy as np
    from PIL import Image
    x = q[np.linspace(0, len(q) - 1, min(n, len(q))).astype(int)].mean(2).transpose(1, 0, 2).astype('uint8'); b = io.BytesIO(); Image.fromarray(x).resize((960, alt), Image.BICUBIC).save(b, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()


def curva(d, w=960, h=150, n=64):
    """Novidades ao longo do tempo: onde o video acelera e onde respira."""
    r = [0.0] * n
    for x in d['novidades']:
        c = x / d['dur'] * (n - 1)
        for i in range(n):
            r[i] += math.exp(-((i - c) ** 2) / 5)
    m = max(r) or 1; p = [(i / (n - 1) * w, h - v / m * h * .94) for i, v in enumerate(r)]
    return ' '.join(f'{a:.1f},{b:.1f}' for a, b in p)


def foto_html(corpo, w, h, destino):
    from playwright.sync_api import sync_playwright
    f = lambda n: base64.b64encode((SKILL / 'motor' / 'fontes' / n).read_bytes()).decode()
    doc = f"""<!DOCTYPE html><meta charset="utf-8"><style>@font-face{{font-family:B;src:url(data:font/woff2;base64,{f('bricolage-grotesque-800.woff2')})}}@font-face{{font-family:I;font-weight:400;src:url(data:font/woff2;base64,{f('inter-400.woff2')})}}@font-face{{font-family:I;font-weight:600;src:url(data:font/woff2;base64,{f('inter-600.woff2')})}}@font-face{{font-family:I;font-weight:800;src:url(data:font/woff2;base64,{f('inter-800.woff2')})}}
*{{box-sizing:border-box;margin:0}}body{{width:{w}px;height:{h}px;background:{WASHI};color:{TINTA};font:600 26px/1.3 I;overflow:hidden;position:relative}}.p{{position:absolute}}.b{{font-family:B;letter-spacing:-.02em;line-height:1}}small{{font:600 22px/1.25 I;opacity:.62}}.hanko{{background:{SHU};color:{WASHI};border-radius:14px;display:flex;align-items:center;justify-content:center}}.hanko svg{{display:block}}</style>{corpo}"""
    with sync_playwright() as pw:
        nav, pag = abrir_navegador(pw, w, h); pag.set_content(doc); pag.evaluate('document.fonts.ready'); pag.screenshot(path=str(destino)); nav.close()


# 鏡 em contorno (Shippori Mincho, OFL): assim sai igual em PC sem fonte japonesa
def kanji(tam, cor=WASHI):
    p = SKILL / 'docs' / 'kagami.svg'
    return p.read_text(encoding='utf-8').replace('<svg', f'<svg width="{tam}" height="{tam}"').replace('currentColor', cor) if p.exists() else f'<span style="font-size:{tam}px">鏡</span>'


def raio_x(d, q, destino):
    r, f, s, c = d['ritmo'], d['fala'], d['som'], d['cores']; W, X = 960, 60
    nums = [(N(d['dur'], 0) + ' s', 'duração'), (str(r['cortes']), 'cortes'), (N(r['plano_mediano']) + ' s', 'plano típico'), (N(r['novidades_por_seg'], 2), 'novidades por segundo')]
    nums += [(str(f['palavras_por_min']), 'palavras por minuto')] if f else [('0', 'sem fala')]; nums += [(N(r['maior_tempo_parado']) + ' s', 'maior tempo parado')]
    cor = ''.join(f'<div style="flex:{max(6, x["parte"] * 100):.0f};background:{x["cor"]}"></div>' for x in c['cores'][:7]); riscos = ''.join(f'<div class="p" style="left:{x / d["dur"] * W:.1f}px;top:-14px;width:4px;height:328px;background:{SHU}"></div>' for x in d['cortes'])
    g = E(f.get('gancho', '')[:120]) if f else 'Vídeo sem fala: quem conta a história é a imagem.'
    foto_html(f"""<div class="p hanko" style="left:{X}px;top:56px;width:118px;height:118px">{kanji(88)}</div><div class="p" style="left:204px;top:62px"><div class="b" style="font-size:62px">Raio-x do vídeo</div><small>{E((d.get('autor') and d['autor'] != 'NA' and 'de ' + d['autor']) or (d.get('titulo') or d['arquivo'])[:52])}</small></div>
<div class="p" style="left:{X}px;top:232px;width:{W}px;height:300px"><img src="{barras(q)}" style="width:{W}px;height:300px;display:block;border-radius:10px">{riscos}</div>
<div class="p" style="left:{X}px;top:560px;width:{W}px;display:flex;justify-content:space-between"><small>0 s</small><small>cada traço vermelho é um corte</small><small>{N(d['dur'], 0)} s</small></div>
<svg class="p" style="left:{X}px;top:616px" width="{W}" height="156"><polygon points="0,150 {curva(d)} {W},150" fill="{SHU}" opacity=".16"/><polyline points="{curva(d)}" fill="none" stroke="{SHU}" stroke-width="6" stroke-linejoin="round"/><path d="M0 152H{W}" stroke="{TINTA}" stroke-width="3"/></svg><div class="p" style="left:{X}px;top:782px"><small>ritmo: quanto mais alto, mais coisa nova na tela</small></div>
<div class="p" style="left:{X}px;top:846px;width:{W}px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px 20px">{''.join(f'<div style="border-top:3px solid {TINTA};padding-top:12px"><div class="b" style="font-size:66px">{a}</div><small>{b}</small></div>' for a, b in nums)}</div>
<div class="p" style="left:{X}px;top:1146px;width:{W}px"><small>os 3 primeiros segundos</small><div class="b" style="font-size:40px;line-height:1.12;margin-top:6px;max-height:92px;overflow:hidden">{g}</div></div>
<div class="p" style="left:0;bottom:0;width:1080px;height:54px;display:flex">{cor}</div>""", 1080, 1350, destino)


def perto(a, b, folga):
    """1 = igual. Cai pela metade quando um e 'folga' vezes o outro."""
    if not a or not b:
        return 1.0 if (a or 0) == (b or 0) else 0.0
    return .5 ** (abs(math.log(a / b)) / math.log(folga))


def copia(a, b):
    """Maior sequencia de palavras igual e quanto do texto novo ja estava na referencia (blocos de 5)."""
    A, B = [limpar(p['w']) for p in a], [limpar(p['w']) for p in b]; maior, fim = 0, 0; ant = [0] * (len(A) + 1)
    for j, y in enumerate(B):
        at = [0] * (len(A) + 1)
        for i, x in enumerate(A):
            if x == y and x:
                at[i + 1] = ant[i] + 1
                if at[i + 1] > maior:
                    maior, fim = at[i + 1], j + 1
        ant = at
    g = lambda z: {tuple(z[i:i + 5]) for i in range(len(z) - 4)}; ga, gb = g(A), g(B)
    return maior, ' '.join(p['w'] for p in b[fim - maior:fim]), round(100 * len(ga & gb) / len(gb)) if gb else 0


def comparar(ref, novo, destino=None):
    from .olhar import LG, AL, FPS, analisar, quadros
    ref, novo = Path(ref).resolve(), Path(novo).resolve(); ref = ref / 'dna.json' if ref.is_dir() else ref; a = ler_json(ref)
    if not a:
        raise Erro('Nao achei o dna.json da referencia. Rode "kagami olhar" primeiro.')
    pal = ler_json(novo.parent / 'palavras.json'); b, qb, _ = analisar(novo, pal=pal); va = next(ref.parent.glob('video.*'), None); qa = quadros(va, 4, LG, AL) if va else qb
    R, S = a['ritmo'], b['ritmo']
    def forma(d, n=12):
        v = [sum(i / n <= x / d['dur'] < (i + 1) / n for x in d['novidades']) / max(1, len(d['novidades'])) for i in range(n)]; return v
    fa, fb = forma(a), forma(b); desenho = max(0, 1 - sum(abs(x - y) for x, y in zip(fa, fb)) / 1.2)
    eixos = [('Velocidade das novidades', perto(R['novidades_por_seg'], S['novidades_por_seg'], 2), f"{N(R['novidades_por_seg'], 2)} por s", f"{N(S['novidades_por_seg'], 2)} por s"), ('Força dos 3 primeiros segundos', perto(R['novidades_nos_3s'] + 1, S['novidades_nos_3s'] + 1, 2) if S['novidades_nos_3s'] < R['novidades_nos_3s'] else 1.0, f"{R['novidades_nos_3s']} novidades", f"{S['novidades_nos_3s']} novidades"),
             ('Tamanho dos planos', perto(R['plano_mediano'], S['plano_mediano'], 2), f"{N(R['plano_mediano'])} s", f"{N(S['plano_mediano'])} s"), ('Desenho do ritmo', desenho, 'os picos caem', 'no mesmo lugar?')]
    if a['fala'] and b['fala']:
        eixos.append(('Velocidade da fala', perto(a['fala']['palavras_por_min'], b['fala']['palavras_por_min'], 1.5), f"{a['fala']['palavras_por_min']} pal/min", f"{b['fala']['palavras_por_min']} pal/min"))
    nota = round(100 * sum(x[1] for x in eixos) / len(eixos)); maior, trecho, pct = copia(a['palavras'], b['palavras']); copiou = maior >= 8 or pct >= 15; destino = Path(destino) if destino else novo.parent / 'reflexo.png'
    linhas = ''.join(f'<div style="display:grid;grid-template-columns:390px 1fr 78px;gap:18px;align-items:center;margin-top:20px"><div style="font:800 25px/1.15 I">{E(n)}<br><small style="font-size:20px">{E(x)} {'' if 'picos' in x else '→ '}{E(y)}</small></div><div style="height:22px;background:rgba(20,17,15,.12);border-radius:99px"><div style="height:22px;width:{max(3, v * 100):.0f}%;background:{SHU};border-radius:99px"></div></div><div class="b" style="font-size:36px;text-align:right">{v * 100:.0f}</div></div>' for n, v, x, y in eixos); W = 960
    ris = lambda d: ''.join(f'<div class="p" style="left:{x / d["dur"] * W:.1f}px;top:0;width:3px;height:170px;background:{SHU}"></div>' for x in d['cortes'])
    foto_html(f"""<div class="p hanko" style="left:60px;top:52px;width:104px;height:104px">{kanji(78)}</div><div class="p" style="left:188px;top:58px"><div class="b" style="font-size:56px">O reflexo</div><small>referência em cima, o teu vídeo embaixo</small></div><div class="p b" style="right:60px;top:46px;font-size:118px;color:{SHU}">{nota}</div><div class="p" style="right:60px;top:162px"><small>ritmo parecido, de 0 a 100</small></div>
<svg class="p" style="left:60px;top:216px" width="{W}" height="100"><polygon points="0,96 {curva(a, W, 96)} {W},96" fill="{SHU}"/></svg><div class="p" style="left:60px;top:312px;width:{W}px;height:170px;overflow:hidden"><img src="{barras(qa, alt=170)}" style="width:{W}px;height:170px">{ris(a)}</div><div class="p" style="left:30px;top:486px;width:1020px;height:4px;background:{TINTA}"></div>
<div class="p" style="left:60px;top:494px;width:{W}px;height:170px;overflow:hidden;transform:scaleY(-1)"><img src="{barras(qb, alt=170)}" style="width:{W}px;height:170px">{ris(b)}</div><svg class="p" style="left:60px;top:664px;transform:scaleY(-1)" width="{W}" height="100"><polygon points="0,96 {curva(b, W, 96)} {W},96" fill="{SHU}"/></svg>
<div class="p" style="left:60px;top:780px;width:{W}px">{linhas}</div><div class="p" style="left:60px;bottom:44px;width:{W}px;border-top:3px solid {TINTA};padding-top:16px"><b style="font:800 27px/1.3 I;color:{SHU if copiou else TINTA}">{'Atenção: tem texto copiado da referência' if copiou else 'Texto próprio: nada copiado da referência'}</b><br><small>{E(f'maior trecho igual: {maior} palavras' + (f' ("{trecho[:70]}")' if copiou else '')) if a['palavras'] and b['palavras'] else 'um dos vídeos não tem fala para comparar'}</small></div>""", 1080, 1350, destino)
    out = {'nota': nota, 'eixos': [{'nome': n, 'nota': round(v * 100), 'referencia': x, 'novo': y} for n, v, x, y in eixos], 'copia': {'maior_sequencia': maior, 'trecho': trecho, 'pct_blocos_iguais': pct, 'alerta': copiou}}; gravar_json(destino.with_suffix('.json'), out); diz(f'REFLEXO {nota}/100 (parecido no ritmo; nao e promessa de views)')
    for e in out['eixos']:
        diz(f"  {e['nota']:>3}  {e['nome']}" + ('' if 'picos' in e['referencia'] else f": {e['referencia']} -> {e['novo']}"))
    pior = min(out['eixos'], key=lambda e: e['nota'])
    if pior['nota'] < 70:
        diz(f"  PARA SUBIR: {DICA[pior['nome']]}")
    diz('  (70 ou mais ja e um bom espelho; fugir de proposito tambem vale)')
    diz(f'  TRAVA DE COPIA: {"REESCREVA: " if copiou else "ok, "}maior trecho igual tem {maior} palavras' + (f' ("{trecho[:140]}...")' if copiou else '')); diz(f'imagem: {destino}')
    return out
