"""Tudo que e voz: ouvir (Whisper), falar (Kokoro, gratis e local), cortar silencio, achar repeticao, legenda .srt."""
import difflib, hashlib, os, re, shutil, time, urllib.error, urllib.request
from pathlib import Path
from .base import CASA, MODELOS, VIDEO, Erro, audio, diz, ff, gravar_json, info, ler_json, limpar, projeto

VOZ_URL = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/'
VOZ_ARQ = {'kokoro-v1.0.fp16.onnx': 'f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96',
           'voices-v1.0.bin': 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'}
VOZES = {'pt-br': ('pm_alex', 'pf_dora', 'pm_santa'), 'en-us': ('am_michael', 'af_heart', 'am_puck'), 'es': ('em_alex', 'ef_dora', 'em_santa')}


WHISPER = 'https://huggingface.co/Systran/faster-whisper-{}/resolve/main/'
WHISPER_ARQ = ('config.json', 'tokenizer.json', 'vocabulary.txt', 'model.bin')
WHISPER_SHA = {'small': '3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671', 'medium': '9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae'}


def conta(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        while b := f.read(1 << 22):
            h.update(b)
    return h.hexdigest()


def baixar(url, destino, sha=None, nome=''):
    """Baixa com retomada: se a internet cair ou o site pedir calma, continua de onde parou."""
    destino = Path(destino); destino.parent.mkdir(parents=True, exist_ok=True); tmp = destino.with_name(destino.name + '.baixando'); erro = None
    for vez in range(7):
        ja = tmp.stat().st_size if tmp.exists() else 0
        try:
            q = urllib.request.Request(url, headers={'User-Agent': 'kagami', **({'Range': f'bytes={ja}-'} if ja else {})})
            with urllib.request.urlopen(q, timeout=40) as r:
                tot = int(r.headers.get('Content-Length') or 0); cont = ja and r.status == 206; tot += ja if cont else 0; feito = ja if cont else 0; marco = 0
                with open(tmp, 'ab' if cont else 'wb') as f:
                    while b := r.read(1 << 20):
                        f.write(b); feito += len(b)
                        if tot > 3e7 and feito * 4 // tot > marco:
                            marco = feito * 4 // tot; diz(f'  {nome}: {marco * 25}%')
            if tot and tmp.stat().st_size != tot:
                raise OSError('veio incompleto')
            if sha and conta(tmp) != sha:
                tmp.unlink(); raise OSError('veio diferente do original')
            tmp.replace(destino); return
        except urllib.error.HTTPError as e:
            erro = e
            if e.code == 416:
                tmp.unlink(missing_ok=True)
            elif e.code in (401, 403, 404):
                break
        except OSError as e:
            erro = e
        if vez < 6:
            time.sleep(min(60, 3 * 2 ** vez))
    raise Erro(f'Nao consegui baixar {nome or url} ({erro}). Confira a internet e rode o mesmo comando: ele continua de onde parou.')


def baixar_voz():
    for nome, sha in VOZ_ARQ.items():
        if not (MODELOS / nome).exists():
            diz(f'baixando a voz gratis ({nome})...'); baixar(VOZ_URL + nome, MODELOS / nome, sha, 'voz')


def baixar_whisper(tam='small'):
    if tam not in ('base', 'small', 'medium'):
        raise Erro('Modelos de transcricao: base (rapido), small (padrao), medium (mais certeiro e lento)')
    p = MODELOS / f'whisper-{tam}'
    for f in WHISPER_ARQ:
        if not (p / f).exists():
            if f == 'model.bin':
                diz(f'baixando a transcricao ({tam})...')
            baixar(WHISPER.format(tam) + f, p / f, WHISPER_SHA.get(tam) if f == 'model.bin' else None, 'transcricao')
    return p


def _sem_acento(pasta):
    """No Windows, o espeak (pronuncia) fecha o programa se a pasta tem acento, como C:\\Users\\Jose com acento. Ai usa uma copia de 18 MB."""
    pasta = str(pasta)
    if os.name != 'nt' or pasta.isascii():
        return pasta
    copia = Path(os.environ.get('ProgramData') or 'C:/ProgramData') / 'kagami-voz' / Path(pasta).name
    if not (copia / 'phontab').exists():
        shutil.copytree(pasta, copia, dirs_exist_ok=True)
    return str(copia)


def falar(roteiro, destino, voz=None, ritmo=1.1, lingua='pt-br'):
    baixar_voz()
    import onnxruntime; onnxruntime.set_default_logger_severity(3)   # sem avisos tecnicos na tela
    from kokoro_onnx import EspeakConfig, Kokoro
    import espeakng_loader
    destino = Path(destino).resolve(); txt = Path(roteiro).read_text(encoding='utf-8-sig').strip()
    if not txt:
        raise Erro('O roteiro esta vazio.')
    if lingua not in VOZES:
        raise Erro(f'Lingua {lingua} sem voz aqui. Use: ' + ', '.join(VOZES))
    k = Kokoro(str(MODELOS / 'kokoro-v1.0.fp16.onnx'), str(MODELOS / 'voices-v1.0.bin'), espeak_config=EspeakConfig(data_path=_sem_acento(espeakng_loader.get_data_path())))
    _voz(k, txt, destino, voz, ritmo, lingua)


def _voz(k, txt, destino, voz, ritmo, lingua):
    import soundfile as sf
    voz = voz or VOZES[lingua][0]
    if voz not in k.get_voices():
        raise Erro(f'Voz {voz} nao existe. Em {lingua}: ' + ', '.join(VOZES[lingua]))
    a, sr = k.create(re.sub(r'\s+', ' ', txt), voice=voz, speed=ritmo, lang=lingua)
    sf.write(str(destino), a, sr)
    diz(f'voz pronta: {len(a) / sr:.1f}s ({voz})')


def _modelo(nome):
    from faster_whisper import WhisperModel
    return WhisperModel(str(baixar_whisper(nome)), device='cpu', compute_type='int8')


def ouvir(arq, modelo='small', lingua=None, dica=None):
    """Lista de palavras [{w,s,e}] e a lingua."""
    segs, inf = _modelo(modelo).transcribe(str(arq), language=lingua, word_timestamps=True, vad_filter=True, initial_prompt=dica, beam_size=5)
    ps = [{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for s in segs for w in s.words or [] if w.word.strip()]
    out = []
    for p in ps:   # "100" + "%", "claude" + ".ai" chegam separados
        if out and re.match(r'^([%°ºª]|[.,]\d|\.[a-z]{2,3}\b|-\w)', p['w']) and p['s'] - out[-1]['e'] < .12:
            out[-1]['w'] += p['w']; out[-1]['e'] = p['e']
        else:
            out.append(p)
    return out, inf.language


def casar_roteiro(pal, roteiro):
    """O Whisper erra nomes; se ha roteiro, fica o tempo do Whisper com a grafia do roteiro."""
    rot = [w for w in roteiro.split() if limpar(w)]
    a, b = [limpar(p['w']) for p in pal], [limpar(w) for w in rot]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    if sm.ratio() < .6:
        diz('aviso: o roteiro e bem diferente do que foi falado; fiquei com o que ouvi.'); return pal, False
    out = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal':
            out += [{**pal[i1 + k], 'w': rot[j1 + k]} for k in range(i2 - i1)]
        elif op == 'insert':      # o Whisper engoliu: divide o espaco entre as vizinhas
            s = out[-1]['e'] if out else 0; e = pal[i1]['s'] if i1 < len(pal) else s + .25 * (j2 - j1); d = max(.06, (e - s) / (j2 - j1))
            out += [{'w': rot[j1 + k], 's': round(s + d * k, 3), 'e': round(s + d * (k + 1), 3)} for k in range(j2 - j1)]
        elif op == 'replace':
            s, e = pal[i1]['s'], pal[i2 - 1]['e']; tam = [max(1, len(limpar(w))) for w in rot[j1:j2]]; t = s
            for w, n in zip(rot[j1:j2], tam):
                d = (e - s) * n / sum(tam); out.append({'w': w, 's': round(t, 3), 'e': round(t + d, 3)}); t += d
    return out, True


def silencios(arq, limiar=None, minimo=.16):
    """Onde ninguem fala. Gravacao limpa: pelo volume. Com ruido de fundo: por um detector de voz."""
    import numpy as np
    x = audio(arq, 16000, 1); n = 160; m = len(x) // n
    if not m:
        return [], 0, -90, False
    db = 20 * np.log10(np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-7)
    piso, fala = np.percentile(db, 8), np.percentile(db, 92); ruido = bool(piso > -48 and fala - piso < 34)
    lim = limiar if limiar is not None else float(min(max(piso + (fala - piso) * .32, -55), fala - 14)); q = db < lim
    if limiar is None and ruido:
        from faster_whisper.vad import VadOptions, get_speech_timestamps
        q = np.ones(m, bool)
        for s in get_speech_timestamps(x, VadOptions(threshold=.45, min_silence_duration_ms=120, speech_pad_ms=20, min_speech_duration_ms=60)):
            q[s['start'] // n:s['end'] // n + 1] = False
    out = []; i = 0
    while i < m:
        if q[i]:
            j = i
            while j < m and q[j]:
                j += 1
            if (j - i) / 100 >= minimo:
                out.append((i / 100, j / 100))
            i = j
        else:
            i += 1
    return out, len(x) / 16000, lim, ruido


def cortar(entrada, proj, folga=.06, limiar=None, tirar=(), limpar_ruido=False):
    """Corta silencio (e os trechos de --tirar) de um audio ou video. Gera voz.wav e, se for video, base.mp4."""
    proj = projeto(proj); inf = info(entrada)
    if not inf['audio']:
        raise Erro('Esse arquivo nao tem som para cortar.')
    sil, dur, lim, ruido = silencios(entrada, limiar)
    fora = [(0 if a <= .02 else a + folga, b - folga if b < dur - .02 else dur) for a, b in sil] + list(tirar)
    fora = sorted((a, b) for a, b in fora if b - a > .04); junto = []
    for a, b in fora:
        if junto and a <= junto[-1][1]:
            junto[-1][1] = max(b, junto[-1][1])
        else:
            junto.append([a, b])
    fica, c = [], 0.0
    for a, b in junto:
        if a - c > .05:
            fica.append((c, a))
        c = b
    if dur - c > .05:
        fica.append((c, dur))
    if not fica:
        raise Erro('So achei silencio. Tente --limiar -50, ou confira se o arquivo tem voz.')
    video = inf['video'] and Path(entrada).suffix.lower() in VIDEO
    fps = 30
    if video:   # encaixa no quadro para o video e o som nunca desencontrarem
        fica = [(round(a * fps) / fps, round(b * fps) / fps) for a, b in fica]; fica = [(a, b) for a, b in fica if b > a]
    an = ''.join(f'[0:a:0]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={max(0, b - a - .006):.4f}:d=0.006[a{i}];' for i, (a, b) in enumerate(fica))
    grafo = proj / '.corte.txt'; limpa = ',highpass=f=75,afftdn=nr=14:nf=-32:tn=1' if limpar_ruido else ''
    grafo.write_text(an + ''.join(f'[a{i}]' for i in range(len(fica))) + f'concat=n={len(fica)}:v=0:a=1{limpa}[o]', encoding='utf-8')
    ff('-v', 'error', '-y', '-i', entrada, '-/filter_complex', grafo, '-map', '[o]', '-ar', 48000, '-ac', 2, proj / 'voz.wav')
    if video:
        sel = '+'.join(f'between(n,{round(a * fps)},{round(b * fps) - 1})' for a, b in fica)
        grafo.write_text(f"[0:v:0]fps={fps},select='{sel}',setpts=N/({fps}*TB),scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1[v]", encoding='utf-8')
        ff('-v', 'error', '-y', '-i', entrada, '-/filter_complex', grafo, '-map', '[v]', '-an', '-r', fps, '-c:v', 'libx264', '-crf', 16, '-preset', 'fast', '-pix_fmt', 'yuv420p', proj / 'base.mp4')
    grafo.unlink()
    novo = sum(b - a for a, b in fica)
    gravar_json(proj / 'cortes.json', {'origem': str(Path(entrada).resolve()), 'limiar': limiar, 'folga': folga, 'limpar': limpar_ruido, 'antes': round(dur, 2), 'depois': round(novo, 2), 'fica': [[round(a, 3), round(b, 3)] for a, b in fica]}, None)
    diz(f'{len(fica) - 1} cortes | {dur:.1f}s viraram {novo:.1f}s' + (' | base.mp4 e voz.wav prontos' if video else ' | voz.wav pronto'))
    if ruido and not limpar_ruido:
        diz('a gravacao tem ruido de fundo; para limpar, rode de novo com --limpar')
    return video


def repeticoes(pal):
    """Frase recomecada: 3+ palavras iguais ditas de novo em ate 12 s. A 1a tentativa quase sempre e o erro."""
    L = [limpar(p['w']) for p in pal]; out = []; i = 0
    while i < len(L) - 3:
        achou = None
        for j in range(i + 3, min(len(L) - 2, i + 45)):
            if pal[j]['s'] - pal[i]['s'] > 12:
                break
            n = 0
            while j + n < len(L) and i + n < j and L[i + n] == L[j + n]:
                n += 1
            if n >= 3:
                achou = (j, n)
        if achou:
            j, n = achou; out.append({'de': pal[i]['s'], 'ate': pal[j]['s'], 'repetiu': ' '.join(p['w'] for p in pal[j:j + n]), 'tirar': ' '.join(p['w'] for p in pal[i:j])}); i = j
        else:
            i += 1
    return out


def palavras(proj, modelo='small', lingua=None, dica=None):
    proj = projeto(proj); voz = proj / 'voz.wav'
    if not voz.exists():
        raise Erro('Falta voz.wav. Rode "kagami cortar" ou "kagami voz" antes.')
    rot = proj / 'roteiro.txt'; pal, ling = ouvir(voz, modelo, lingua, dica)
    if not pal:
        raise Erro('Nao ouvi nenhuma fala nesse audio.')
    casou = False
    if rot.exists():
        pal, casou = casar_roteiro(pal, rot.read_text(encoding='utf-8-sig'))
    gravar_json(proj / 'palavras.json', pal, None)
    diz(f'{len(pal)} palavras ({ling}){" com a grafia do roteiro" if casou else ""}')
    diz(' '.join(f"{p['w']}[{p['s']:.2f}]" for p in pal))
    rep = repeticoes(pal)
    if rep and not casou:
        diz('\nPARECE ERRO DE GRAVACAO (frase recomecada):')
        for r in rep:
            diz(f'  {r["de"]:.2f} a {r["ate"]:.2f}s  tirar "{r["tirar"]}"  (ele recomeca em "{r["repetiu"]}")')
        diz('  Para tirar: kagami tirar <pasta> DE-ATE (aceita varios)')
    return pal


def tirar(proj, trechos):
    """Tira trechos (segundos do voz.wav ja cortado) e refaz tudo a partir da gravacao original."""
    proj = projeto(proj); c = ler_json(proj / 'cortes.json')
    if not c:
        raise Erro('Nao achei cortes.json nessa pasta.')
    def volta(t):   # tempo do audio cortado -> tempo da gravacao original
        for a, b in c['fica']:
            if t <= b - a + 1e-6:
                return a + t
            t -= b - a
        return c['fica'][-1][1]
    ja = c.get('tirados', []); novos = ja + [[volta(a), volta(b)] for a, b in trechos]
    cortar(c['origem'], proj, c['folga'], c['limiar'], [tuple(x) for x in novos], c['limpar'])
    d = ler_json(proj / 'cortes.json'); d['tirados'] = novos; gravar_json(proj / 'cortes.json', d, None)


def srt(pal, destino, por_bloco=6):
    def f(t):
        ms = round(max(0, t) * 1000); return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'
    bl, at = [], []
    for i, p in enumerate(pal):
        at.append(p)
        if len(at) >= por_bloco or re.search(r'[.!?…]$', p['w']) or (i + 1 < len(pal) and pal[i + 1]['s'] - p['e'] > .6):
            bl.append(at); at = []
    if at:
        bl.append(at)
    Path(destino).write_text('\n'.join(f"{i + 1}\n{f(b[0]['s'])} --> {f(max(b[-1]['e'], b[0]['s'] + .2))}\n{' '.join(p['w'] for p in b)}\n" for i, b in enumerate(bl)), encoding='utf-8')
