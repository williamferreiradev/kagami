"""OLHAR: baixa (ou abre) uma referencia e tira o DNA dela: ritmo, planos, cores, fala e som."""
import math, re, shutil, subprocess, sys
from pathlib import Path
from .base import Erro, audio, diz, ff, ffmpeg, gravar_json, info, limpar

FPS = 24; LG, AL = 72, 128


def baixar(link, pasta):
    """Video publico pelo yt-dlp. Se o site mudou, atualiza o yt-dlp uma vez e tenta de novo."""
    cmd = [sys.executable, '-m', 'yt_dlp', '--no-playlist', '--no-warnings', '--ffmpeg-location', ffmpeg(), '-f', 'bv*[height<=1920]+ba/b[height<=1920]/bv*+ba/b', '--merge-output-format', 'mp4', '--max-filesize', '600M', '-o', str(pasta / 'video.%(ext)s'), '--print', 'after_move:%(title).120B|%(uploader)s|%(like_count)s|%(view_count)s|%(webpage_url)s', link]
    for vez in (1, 2):
        r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')
        achou = [f for f in pasta.glob('video.*') if f.suffix in ('.mp4', '.mkv', '.webm', '.mov')]
        if r.returncode == 0 and achou:
            c = ((r.stdout.strip().splitlines() or [''])[-1].split('|') + [''] * 5)[:5]
            return achou[0], {'titulo': c[0], 'autor': c[1], 'curtidas': c[2], 'views': c[3], 'link': c[4] or link}
        if vez == 1:
            subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '-U', 'yt-dlp'], capture_output=True)
    m = (r.stderr.strip().splitlines() or ['sem detalhe'])[-1][:220]
    raise Erro('Nao consegui baixar esse link (o site pode pedir login, ou o video e privado).\n  Saida facil: grave a tela do celular com o video tocando, ou baixe o arquivo, e me mande o arquivo.\n  Detalhe: ' + m)


def quadros(arq, fps, w, h, cor=True):
    import numpy as np
    raw = ff('-v', 'error', '-i', arq, '-an', '-vf', f'fps={fps},scale={w}:{h}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24' if cor else 'gray', '-')
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3) if cor else np.frombuffer(raw, np.uint8).reshape(-1, h, w)


def movimento(q, fps):
    """Cortes (a tela vira outra) e novidades (algo entra ou muda)."""
    import numpy as np
    g = q.astype(np.float32).mean(3); n = len(g)
    if n < 4:
        return [], [], np.zeros(n)
    d = np.zeros(n, np.float32); d[1:] = np.abs(np.diff(g, axis=0)).mean((1, 2))
    p = g[:, :AL // 4 * 4, :LG // 4 * 4].reshape(n, AL // 4, 4, LG // 4, 4).mean((2, 4))          # 32x18: ignora detalhe fino
    fundo = np.median(p[::max(1, n // 200)], axis=0); f = p - fundo                              # tira o que nunca muda (fundo, logo)
    hb = (q.reshape(n, -1, 3) >> 6).astype(np.int32); hb = hb[..., 0] * 16 + hb[..., 1] * 4 + hb[..., 2]
    H = np.stack([np.bincount(x, minlength=64) for x in hb]).astype(np.float32) / hb.shape[1]
    v = max(3, round(fps * .2)); dif = np.zeros(n)                                                 # compara 0,2 s antes com 0,2 s depois
    for i in range(v, n - v):
        a, b = f[i - v].ravel(), f[i + v].ravel(); na, nb = np.sqrt((a * a).mean()), np.sqrt((b * b).mean())
        cor = float((a * b).mean() / (na * nb + 1e-6)) if min(na, nb) > 2 else (0. if max(na, nb) > 7 else 1.)
        dif[i] = .62 * (1 - max(0, cor)) + .38 * min(1, 1.6 * np.abs(H[i - v] - H[i + v]).sum() / 2) if max(na, nb) > 2 else 0
    cortes = []
    for i in range(v, n - v):
        jan = dif[max(0, i - v):i + v + 1]
        if dif[i] > .5 and dif[i] >= jan.max() - 1e-9:
            viz = np.r_[dif[max(0, i - 3 * v):max(0, i - 2 * v)], dif[i + 2 * v:i + 3 * v]]        # corte e pico: dos dois lados acalma
            seco = d[max(1, i - v):i + v + 1]; k = max(1, i - v) + int(seco.argmax()); estalo = seco.max() > 4 * (np.median(seco) + .6)
            if estalo or (len(viz) and dif[i] - np.median(viz) > .16):
                t = (k if estalo else i) / fps
                if (not cortes or t - cortes[-1] > .36) and (t > .6 or estalo and t > .1):
                    cortes.append(round(t, 3))
    s = np.convolve(d, np.ones(3) / 3, 'same'); base = np.array([np.median(s[max(0, i - fps):i + fps]) for i in range(n)]); nov = []
    for i in range(2, n - 1):
        if s[i] > base[i] * 1.7 + .5 and s[i] == s[max(0, i - 4):i + 5].max() and (not nov or i / fps - nov[-1] > .25):
            nov.append(round(i / fps, 3))
    for c in cortes:
        if not any(abs(c - x) < .25 for x in nov):
            nov.append(c)
    return cortes, sorted(nov), s


def paleta(q):
    """Fundo, destaque e texto, por quantidade e por forca da cor."""
    import numpy as np
    x = q[::max(1, len(q) // 60)].reshape(-1, 3).astype(np.float32); x = x[np.random.default_rng(1).choice(len(x), min(len(x), 24000), False)]
    c = x[np.random.default_rng(2).choice(len(x), 9, False)].copy()
    for _ in range(14):
        k = ((x[:, None] - c[None]) ** 2).sum(2).argmin(1)
        for i in range(9):
            if (k == i).any():
                c[i] = x[k == i].mean(0)
    peso = np.bincount(k, minlength=9) / len(x); hx = lambda v: '#' + ''.join(f'{int(round(min(255, max(0, a)))):02X}' for a in v)
    ordem = peso.argsort()[::-1]; l = lambda v: v @ np.array([.3, .59, .11], np.float32); f = c[ordem[0]]; lx = l(x)
    ponta = x[lx >= np.percentile(lx, 99.3)] if l(f) < 128 else x[lx <= np.percentile(lx, .7)]; ponta = ponta[(ponta.max(1) - ponta.min(1)).argsort()[:max(8, len(ponta) // 3)]]; txt = np.median(ponta, 0)     # texto = a ponta oposta ao fundo
    mx, mn = x.max(1), x.min(1); croma = mx - mn; viva = (croma > 90) & (mx > 110); dest = None
    if viva.sum() > 60:                                                                                                  # destaque = a cor forte mais comum
        v, cr, m = x[viva], croma[viva], mx[viva]; r, g, b = v.T
        tom = np.where(m == r, ((g - b) / cr) % 6, np.where(m == g, (b - r) / cr + 2, (r - g) / cr + 4)) * 60
        h = np.bincount((tom // 12).astype(int) % 30, weights=cr, minlength=30); k = (h + .5 * np.roll(h, 1) + .5 * np.roll(h, -1)).argmax(); fam = np.abs((tom - (k * 12 + 6) + 180) % 360 - 180) < 16
        w = v[fam]; cw = cr[fam]; dest = hx(np.median(w[cw >= np.percentile(cw, 75)], 0))
    return {'fundo': hx(f), 'texto': hx(txt), 'destaque': dest, 'cores': [{'cor': hx(c[i]), 'parte': round(float(peso[i]), 3)} for i in ordem if peso[i] > .01]}


def ouvido(arq, pal, cortes):
    import numpy as np
    x = audio(arq, 22050, 1); hop = 441; n = len(x) // hop - 2
    if n < 20:
        return {}, np.zeros(1)
    win = np.hanning(1024); S = np.abs(np.fft.rfft(np.stack([np.pad(x[i * hop:i * hop + 1024], (0, max(0, 1024 - len(x[i * hop:i * hop + 1024])))) * win for i in range(n)]), axis=1)); flux = np.zeros(n); flux[1:] = np.maximum(0, np.diff(np.log1p(S * 4), axis=0)).mean(1)
    rms = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)); db = 20 * np.log10(rms + 1e-6); falando = np.zeros(n, bool)
    for p in pal:
        falando[int(p['s'] * 50):int(p['e'] * 50) + 1] = True
    f = flux - np.convolve(flux, np.ones(51) / 51, 'same'); f[f < 0] = 0; ac = np.correlate(f, f, 'full')[n - 1:]; lg = np.arange(18, min(50, n - 1)); r = {}   # 60 a 166 bpm
    if len(lg) > 5 and ac[0] > 0:
        b = lg[ac[lg].argmax()]; conf = ac[b] / ac[0]
        if conf > .28:
            r['bpm'] = round(3000 / b); r['bpm_confianca'] = round(float(conf), 2)
    pausa = db[~falando]; r['silencio_pct'] = round(float((db < np.percentile(db, 95) - 34).mean() * 100), 1)
    if pal and len(pausa) > 15:
        r['som_por_baixo_da_voz'] = bool(np.median(pausa) > np.median(db[falando]) - 26)
    on = [i / 50 for i in range(3, n - 3) if flux[i] == flux[i - 3:i + 4].max() and flux[i] > np.percentile(flux, 90)]
    if cortes:
        r['cortes_com_som_pct'] = round(100 * sum(any(abs(c - o) < .1 for o in on) for c in cortes) / len(cortes))
    return r, db


def folha(arq, tempos, destino, colunas=8, larg=200):
    import io
    from PIL import Image, ImageDraw, ImageFont
    i = info(arq); alt = round(larg * i['h'] / i['w']); tempos = [t for t in tempos if t < i['dur'] - .02] or [0]; fps = 30
    sel = '+'.join(f'eq(n,{round(t * fps)})' for t in tempos); raw = ff('-v', 'error', '-i', arq, '-an', '-vf', f"fps={fps},select='{sel}',scale={larg}:{alt}", '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-')
    ims = [Image.frombytes('RGB', (larg, alt), raw[k:k + larg * alt * 3]) for k in range(0, len(raw) - larg * alt * 3 + 1, larg * alt * 3)]; lin = math.ceil(len(ims) / colunas)
    f = Image.new('RGB', (colunas * (larg + 8) + 8, lin * (alt + 32) + 8), '#14110F'); d = ImageDraw.Draw(f); ft = ImageFont.load_default(17)
    for k, (t, im) in enumerate(zip(sorted({round(t * fps) / fps for t in tempos}), ims)):
        x, y = 8 + k % colunas * (larg + 8), 8 + k // colunas * (alt + 32); f.paste(im, (x, y)); d.text((x + 3, y + alt + 4), f'{t:.2f}s', fill='#F2EBDD', font=ft)
    f.save(destino, quality=87)


def analisar(arq, pal=None, lingua=None, modelo='small', transcrever=True):
    """Devolve o DNA e os quadros pequenos (para o codigo de barras do raio-x)."""
    from .fala import ouvir
    i = info(arq)
    if not i['video']:
        raise Erro('Esse arquivo nao tem imagem.')
    if i['dur'] > 600:
        raise Erro('A Kagami olha videos de ate 10 minutos. Mande so o trecho que interessa.')
    fps = FPS if i['dur'] <= 200 else 10; q = quadros(arq, fps, LG, AL); cortes, nov, curva = movimento(q, fps); dur = i['dur'] or len(q) / fps
    if pal is None:
        pal = []
        if i['audio'] and transcrever:
            try:
                pal, lingua = ouvir(arq, modelo, lingua)
            except Exception as e:
                diz('aviso: nao consegui transcrever:', str(e)[:120])
    som, db = ouvido(arq, pal, cortes) if i['audio'] else ({}, None)
    marcas = [0.] + cortes + [dur]; planos = []
    for a, b in zip(marcas, marcas[1:]):
        planos.append({'de': round(a, 2), 'ate': round(b, 2), 'dur': round(b - a, 2), 'novidades': sum(a + .12 < x < b - .05 for x in nov), 'fala': ' '.join(p['w'] for p in pal if a <= (p['s'] + p['e']) / 2 < b)})
    ds = sorted(p['dur'] for p in planos); falado = sum(p['e'] - p['s'] for p in pal); bur = [b - a for a, b in zip([0.] + nov, nov + [dur])]
    ritmo = {'cortes': len(cortes), 'plano_medio': round(dur / len(planos), 2), 'plano_mediano': round(ds[len(ds) // 2], 2), 'novidades_por_seg': round(len(nov) / dur, 2), 'primeira_novidade': nov[0] if nov else None, 'primeiro_corte': cortes[0] if cortes else None,
             'novidades_nos_3s': sum(x <= 3 for x in nov), 'maior_tempo_parado': round(max(bur), 2)}
    f = {}
    if len(pal) > 3:
        t = pal[-1]['e'] - pal[0]['s']; fr, at = [], []
        for k, p in enumerate(pal):
            at.append(p)
            if re.search(r'[.!?…]$', p['w']) or k == len(pal) - 1:
                fr.append({'de': at[0]['s'], 'ate': at[-1]['e'], 'texto': ' '.join(x['w'] for x in at)}); at = []
        f = {'lingua': lingua, 'palavras': len(pal), 'palavras_por_min': round(len(pal) / t * 60), 'comeca_em': pal[0]['s'], 'gancho': ' '.join(p['w'] for p in pal if p['s'] < 3), 'frases': fr}
        if cortes:
            f['cortes_no_comeco_de_palavra_pct'] = round(100 * sum(any(abs(c - p['s']) <= .12 for p in pal) for c in cortes) / len(cortes))
    dna = {'arquivo': Path(arq).name, 'dur': round(dur, 2), 'w': i['w'], 'h': i['h'], 'fps': i['fps'], 'ritmo': ritmo, 'fala': f, 'som': som, 'cores': paleta(q), 'cortes': cortes, 'novidades': nov, 'planos': planos, 'palavras': pal}
    return dna, q, curva


def relatorio(d):
    r, f, s, c = d['ritmo'], d['fala'], d['som'], d['cores']; L = [f"# DNA de {d.get('titulo') or d['arquivo']}", '']
    if d.get('link'):
        L += [f"{d['link']}" + (f"  ({d['autor']})" if d.get('autor') else ''), '']
    L += ['Numeros medidos por programa. O **porque** de funcionar e a **funcao** de cada bloco voce descobre olhando as folhas de quadros.', '', '| O que | Valor |', '|---|---|', f"| Duracao | {d['dur']} s, {d['w']}x{d['h']}, {d['fps']} fps |", f"| Cortes | {r['cortes']} (plano medio de {r['plano_medio']} s, mediano {r['plano_mediano']} s) |",
          f"| Novidades na tela | {r['novidades_por_seg']} por segundo, {r['novidades_nos_3s']} nos 3 primeiros segundos |", f"| Primeira novidade | {r['primeira_novidade']} s |", f"| Maior tempo sem nada novo | {r['maior_tempo_parado']} s |"]
    if f:
        L += [f"| Fala | {f['palavras_por_min']} palavras por minuto, comeca em {f['comeca_em']} s, lingua {f['lingua']} |"]
        if 'cortes_no_comeco_de_palavra_pct' in f:
            L += [f"| Cortes no comeco de uma palavra | {f['cortes_no_comeco_de_palavra_pct']}% |"]
    if s.get('bpm'):
        L += [f"| Batida | perto de {s['bpm']} bpm (confianca {s['bpm_confianca']}) |"]
    if 'som_por_baixo_da_voz' in s:
        L += [f"| Musica ou ambiente por baixo da voz | {'parece que sim' if s['som_por_baixo_da_voz'] else 'parece que nao'} |"]
    if 'cortes_com_som_pct' in s:
        L += [f"| Cortes com um som junto | {s['cortes_com_som_pct']}% |"]
    L += [f"| Cores | fundo {c['fundo']}, texto {c['texto']}, destaque {c['destaque'] or 'nenhuma cor forte'} |", '']
    if f:
        L += [f"**Gancho (3 s):** {f['gancho']}", '']
    L += ['## Planos', '', '| # | De | Ate | Dura | Novidades | O que e dito | Funcao (preencha) |', '|---|---|---|---|---|---|---|'] + [f"| {i + 1} | {p['de']} | {p['ate']} | {p['dur']} | {p['novidades']} | {p['fala'].replace('|', '/')} | |" for i, p in enumerate(d['planos'])]
    return '\n'.join(L) + '\n'


def olhar(alvo, destino, modelo='small', lingua=None, transcrever=True):
    from .reflexo import raio_x
    destino = Path(destino).resolve(); destino.mkdir(parents=True, exist_ok=True); extra = {}
    if re.match(r'https?://', alvo):
        diz('baixando a referencia...'); [x.unlink() for x in destino.glob('video.*')]; arq, extra = baixar(alvo, destino)
    else:
        o = Path(alvo).resolve(); info(o); extra = {'titulo': o.name}; arq = destino / ('video' + o.suffix.lower())
        if arq != o:
            shutil.copy(o, arq)
    diz('medindo ritmo, cores, fala e som...'); dna, q, curva = analisar(arq, lingua=lingua, modelo=modelo, transcrever=transcrever); dna.update(extra); dna['curva'] = [round(float(x), 2) for x in curva[::max(1, len(curva) // 240)]]
    gravar_json(destino / 'dna.json', dna, None); (destino / 'dna.md').write_text(relatorio(dna), encoding='utf-8')
    passo = .5 if dna['dur'] <= 75 else dna['dur'] / 150; todos = [i * passo for i in range(int(dna['dur'] / passo) + 1)]; [x.unlink() for x in destino.glob('folha-*.jpg')]
    for k in range(0, len(todos), 40):
        folha(arq, todos[k:k + 40], destino / f'folha-{k // 40 + 1}.jpg')
    folha(arq, [i / 6 for i in range(18)], destino / 'gancho.jpg', 6, 260)
    raio_x(dna, q, destino / 'raio-x.png'); r = dna['ritmo']
    diz(f"{dna['dur']}s | {r['cortes']} cortes | {r['novidades_por_seg']} novidades/s | " + (f"{dna['fala']['palavras_por_min']} palavras/min" if dna['fala'] else 'sem fala'))
    diz(f'Veja nesta ordem: {destino / "gancho.jpg"}, folha-1.jpg..., dna.md. Para mostrar a pessoa: raio-x.png')
    return dna
