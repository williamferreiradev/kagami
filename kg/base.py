"""Coisas que todos os comandos usam: pastas, ffmpeg, navegador, erros em portugues claro."""
import json, os, re, subprocess, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
CASA = Path(os.environ.get('KAGAMI_HOME') or Path.home() / '.kagami')   # ambiente, modelos e perfil (sobrevive a atualizacao)
MODELOS = CASA / 'modelos'
VIDEO = ('.mp4', '.mov', '.webm', '.mkv', '.m4v', '.avi')


class Erro(Exception):
    """Erro com explicacao para a pessoa; vira uma linha, nunca um traceback."""


def ler_json(p, padrao=None):
    p = Path(p)
    if not p.exists():
        return padrao
    try:
        return json.loads(p.read_text(encoding='utf-8-sig'))
    except json.JSONDecodeError as e:
        raise Erro(f'{p.name} esta com erro de escrita na linha {e.lineno}: {e.msg}')


def gravar_json(p, d, recuo=1):
    Path(p).write_text(json.dumps(d, ensure_ascii=False, indent=recuo), encoding='utf-8')


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def ff(*args, entrada=None, texto=False):
    """Roda o ffmpeg. Devolve a saida (bytes) ou, com texto=True, o relatorio que ele escreve no stderr."""
    r = subprocess.run([ffmpeg(), '-hide_banner', '-nostdin' if entrada is None else '-y', *map(str, args)], input=entrada, capture_output=True)
    err = r.stderr.decode('utf-8', 'replace')
    if r.returncode:
        raise Erro('O ffmpeg nao conseguiu: ' + ' | '.join([l for l in err.splitlines() if l.strip()][-3:]))
    return err if texto else r.stdout


def info(arq):
    """Duracao, tamanho, fps e se tem audio."""
    import av
    arq = Path(arq)
    if not arq.exists():
        raise Erro(f'Nao achei o arquivo {arq}')
    try:
        with av.open(str(arq)) as c:
            v = next((s for s in c.streams.video), None)
            a = bool(c.streams.audio)
            dur = c.duration / 1e6 if c.duration else 0
            d = {'dur': round(dur, 3), 'audio': a, 'video': bool(v)}
            if v:
                w, h = v.codec_context.width, v.codec_context.height
                q = next(c.decode(v), None)
                giro = abs(int(getattr(q, 'rotation', 0) or 0)) if q is not None else 0
                if giro in (90, 270):
                    w, h = h, w
                d.update(w=w, h=h, fps=round(float(v.average_rate or v.base_rate or 30), 3))
            return d
    except Erro:
        raise
    except Exception as e:
        raise Erro(f'Nao consegui abrir {arq.name}: {e}')


def audio(arq, sr=48000, canais=2):
    import numpy as np
    raw = ff('-v', 'error', '-i', arq, '-vn', '-f', 'f32le', '-ac', canais, '-ar', sr, '-')
    x = np.frombuffer(raw, np.float32)
    return x.reshape(-1, canais).copy() if canais > 1 else x.copy()


def navegador_do_pc():
    """Chrome, Edge ou Chromium ja instalado. None = usar o que o Playwright baixou."""
    L, PF, P86 = os.environ.get('LOCALAPPDATA', ''), os.environ.get('ProgramFiles', r'C:\Program Files'), os.environ.get('ProgramFiles(x86)', r'C:\Program Files (x86)')
    c = [os.environ.get('CHROME_PATH')]
    if os.name == 'nt':
        c += [rf'{b}\Google\Chrome\Application\chrome.exe' for b in (PF, P86, L)] + [rf'{b}\Microsoft\Edge\Application\msedge.exe' for b in (P86, PF)]
    elif sys.platform == 'darwin':
        c += ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium']
    else:
        c += ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge']
    return next((p for p in c if p and os.path.exists(p)), None)


def abrir_navegador(pw, largura=1080, altura=1920):
    args = ['--force-color-profile=srgb', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--enable-webgl', '--enable-unsafe-swiftshader']   # webgl: modo 3D (sem placa de video, cai no desenho por software)
    if os.name == 'nt':
        args += ['--use-angle=d3d11', '--ignore-gpu-blocklist']
    exe = navegador_do_pc()
    for tentativa in ([exe, None] if exe else [None]):
        try:
            b = pw.chromium.launch(executable_path=tentativa, headless=True, args=args)
            return b, b.new_page(viewport={'width': largura, 'height': altura})
        except Exception as e:
            ultimo = e
    raise Erro('Nao consegui abrir o navegador que desenha o video. Rode o instalador de novo. Detalhe: ' + str(ultimo).splitlines()[0])


def projeto(p):
    p = Path(p).resolve()
    if not p.is_dir():
        raise Erro(f'Nao achei a pasta do video: {p}')
    return p


def perfil():
    return ler_json(CASA / 'perfil.json', {})


def slug(s):
    import unicodedata
    s = unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:48] or 'video'


def limpar(s):
    """Palavra sem acento, pontuacao nem caixa: a mesma conta do quando() no motor."""
    import unicodedata
    s = unicodedata.normalize('NFD', str(s).lower())
    return ''.join(c for c in s if c.isalnum() or c in '%$@')


def diz(*a):
    print(*a, flush=True)
