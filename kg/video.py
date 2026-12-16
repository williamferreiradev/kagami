"""Desenha o video: servidor local + navegador invisivel + ffmpeg. Cada processo desenha uma fatia."""
import hashlib, http.server, json, math, mimetypes, os, shutil, subprocess, sys, threading, time, urllib.parse
from pathlib import Path
from .base import SKILL, Erro, abrir_navegador, diz, ff, ffmpeg, gravar_json, info, ler_json, perfil, projeto
from . import fala, som

MOTOR = SKILL / 'motor'
MOTOR3D = SKILL / 'motor3d'   # modo 3D: projeto com cena3d.js em vez de cenas.js


def e_3d(proj):
    return (Path(proj) / 'cena3d.js').exists()
mimetypes.add_type('text/javascript', '.js'); mimetypes.add_type('font/woff2', '.woff2'); mimetypes.add_type('image/webp', '.webp')


def dados_js(proj):
    est = ler_json(proj / 'estilo.json', {}); p = {**perfil(), **est.get('perfil', {})}; est['perfil'] = p
    if p.get('foto') and not (proj / p['foto']).exists() and Path(p['foto']).is_file():
        shutil.copy(p['foto'], proj / ('perfil' + Path(p['foto']).suffix)); p['foto'] = 'perfil' + Path(p['foto']).suffix
    voz = proj / 'voz.wav'; d = info(voz)['dur'] if voz.exists() else 0
    j = lambda x: json.dumps(x, ensure_ascii=False).replace('</', '<\\/')
    return f"window.PALAVRAS={j(ler_json(proj / 'palavras.json', []))};window.ESTILO={j(est)};window.VOZ_DUR={d};window.VIDEO_INFO={j(ler_json(proj / '.cache' / 'videos.json', {}))};"


class Fila(http.server.ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 256   # o padrao (5) recusa conexao quando varias partes abrem juntas

    def handle_error(self, *a): pass


class Servidor:
    """Serve a pasta do video por cima do motor, so para este computador."""
    def __init__(self, proj, porta=0):
        dados = dados_js(proj).encode('utf-8'); m3 = e_3d(proj)
        class M(http.server.BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.1'
            def log_message(self, *a): pass
            def do_GET(self):
                u = urllib.parse.unquote(self.path.split('?')[0]).lstrip('/') or 'index.html'
                if u == 'dados.js':
                    return self.manda(dados_js(proj).encode('utf-8') if porta else dados, 'text/javascript')
                if m3:
                    bases = [MOTOR3D] if u in ('index.html', 'kagami3d.js') or u.startswith('three/') else [MOTOR] if u.startswith('fontes/') else [proj]
                else:
                    bases = [MOTOR] if u in ('index.html', 'motor.js', 'motor.css', 'pecas.js') or u.startswith('fontes/') else [proj]
                for b in bases:
                    f = (b / u).resolve()
                    if f.is_file() and f.is_relative_to(b.resolve()):
                        return self.manda(f.read_bytes(), mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
                self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers()
            def manda(self, b, tipo):
                ini, fim, cod = 0, len(b) - 1, 200; r = self.headers.get('Range')
                if r and r.startswith('bytes=') and b:
                    x, _, y = r[6:].split(',')[0].partition('-'); ini = int(x or 0); fim = min(int(y) if y else fim, fim); cod = 206
                self.send_response(cod); self.send_header('Content-Type', tipo + ('; charset=utf-8' if tipo.startswith('text/') else '')); self.send_header('Cache-Control', 'no-store'); self.send_header('Accept-Ranges', 'bytes')
                if cod == 206:
                    self.send_header('Content-Range', f'bytes {ini}-{fim}/{len(b)}')
                self.send_header('Content-Length', str(fim - ini + 1)); self.end_headers()
                try:
                    self.wfile.write(b[ini:fim + 1])
                except (BrokenPipeError, ConnectionError):
                    pass
        self.s = Fila(('127.0.0.1', porta), M)
        self.porta = self.s.server_address[1]; threading.Thread(target=self.s.serve_forever, daemon=True).start()

    def __enter__(self): return self
    def __exit__(self, *a): self.s.shutdown(); self.s.server_close()


def abrir(pw, porta, arquivo='cenas.js'):
    for vez in (1, 2):
        nav, pag = abrir_navegador(pw); caiu = []; pag.on('requestfailed', lambda r: caiu.append(r.url))
        try:
            pag.goto(f'http://127.0.0.1:{porta}/', wait_until='load', timeout=60000); pag.wait_for_function('window.PRONTO||window.DEU_ERRO', timeout=90000); e = pag.evaluate('window.DEU_ERRO||null')
        except Exception as x:
            e = 'o navegador demorou demais para abrir a cena (' + str(x).splitlines()[0][:100] + ')'; caiu.append('')
        if not e:
            return nav, pag
        nav.close()
        if not caiu:
            break      # erro de verdade no cenas.js: repetir nao adianta
    raise Erro(f'{arquivo}: ' + e)


def preparar(proj):
    """Abre uma vez para saber quais videos entram, extrai os quadros deles e devolve o resumo do motor."""
    from playwright.sync_api import sync_playwright
    if not (proj / 'cenas.js').exists() and not e_3d(proj):
        raise Erro(f'Falta cenas.js (ou cena3d.js, no modo 3D) em {proj}')
    cache = proj / '.cache'; cache.mkdir(exist_ok=True); arq = 'cena3d.js' if e_3d(proj) else 'cenas.js'
    def resumo():
        with Servidor(proj) as s, sync_playwright() as pw:
            nav, pag = abrir(pw, s.porta, arq); r = pag.evaluate('window.SAIDA'); nav.close(); return r
    r = resumo(); inf = ler_json(cache / 'videos.json', {}); mudou = False
    for v in r['videos']:
        arq = proj / v
        if not arq.exists():
            raise Erro(f'O cenas.js pede o video {v}, mas ele nao esta na pasta.')
        chave = hashlib.sha1(f'{v}{arq.stat().st_size}{arq.stat().st_mtime_ns}'.encode()).hexdigest()[:12]; pasta = cache / chave
        if inf.get(v, {}).get('pasta') == f'.cache/{chave}' and pasta.exists():
            continue
        i = info(arq); fps = min(30, i['fps'] or 30); pasta.mkdir(exist_ok=True); diz(f'preparando {v} ({i["dur"]:.1f}s)...')
        ff('-v', 'error', '-y', '-i', arq, '-vf', f"fps={fps},scale='min(1080,iw)':-2", '-q:v', 3, pasta / '%05d.jpg')
        inf[v] = {'pasta': f'.cache/{chave}', 'fps': fps, 'n': len(list(pasta.glob('*.jpg'))), 'dur': i['dur']}; mudou = True
    if mudou:
        gravar_json(cache / 'videos.json', inf); r = resumo()
    return r


def foto(cdp, qualidade=92):
    import base64
    return base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': qualidade, 'optimizeForSpeed': True})['data'])


def provas(proj, tempos=None, colunas=6):
    """Folha de quadros + revisor automatico."""
    import io
    from PIL import Image, ImageDraw, ImageFont
    from playwright.sync_api import sync_playwright
    proj = projeto(proj); r = preparar(proj)
    if not tempos:
        tempos = []
        for c in r['cenas']:
            e = [x for x in c['entradas'] if c['de'] - .3 <= x < c['ate']] or [c['de']]; tempos += [max(c['de'] + .2, min(c['ate'] - .16, x + .8)) for x in e]   # cada peca, ja assentada
        bons = [0.]
        for t in sorted(tempos):
            if t - bons[-1] < .5 and bons[-1] > 0:
                bons[-1] = t
            else:
                bons.append(t)
        passo = max(1.1, r['dur'] / 34); cheio = []
        for a, b in zip(bons, bons[1:] + [r['dur'] - .35]):     # sem buraco: a animacao de uma K.livre tambem aparece
            k = max(1, math.ceil((b - a) / passo)); cheio += [a + (b - a) * i / k for i in range(k)]
        tempos = cheio + [r['dur'] - .35] if tempos else [r['dur'] * (i + .5) / 10 for i in range(10)]
    tempos = sorted({round(min(max(0, t), r['dur'] - .03), 2) for t in tempos}); ims, ach = [], {}
    (proj / 'provas').mkdir(exist_ok=True); [f.unlink() for f in (proj / 'provas').glob('*.jpg')]
    with Servidor(proj) as s, sync_playwright() as pw:
        nav, pag = abrir(pw, s.porta, 'cena3d.js' if e_3d(proj) else 'cenas.js'); cdp = pag.context.new_cdp_session(pag)
        for t in tempos:
            pag.evaluate('t=>renderFrame(t)', t); b = foto(cdp, 86); (proj / 'provas' / f'{t:06.2f}.jpg').write_bytes(b); ims.append((t, Image.open(io.BytesIO(b)).resize((270, 480))))
        n = max(2, int(r['dur'] * 5))   # o revisor olha 5 instantes por segundo, nao so os da folha
        for i in range(n):
            t = i * r['dur'] / n; pag.evaluate('t=>renderFrame(t)', t)
            for m in pag.evaluate('t=>REVISAR(t)', t):
                k = __import__('re').sub(r'\(-?\d.*', '', m); ach.setdefault(k, [t, t, m, 0]); ach[k][1] = t; ach[k][3] += 1
        nav.close()
    colunas = min(colunas, len(ims)); lin = math.ceil(len(ims) / colunas); folha = Image.new('RGB', (colunas * 280 + 10, lin * 516 + 10), '#14110F'); d = ImageDraw.Draw(folha); f = ImageFont.load_default(20)
    for i, (t, im) in enumerate(ims):
        x, y = 10 + i % colunas * 280, 10 + i // colunas * 516; folha.paste(im, (x, y)); d.text((x + 4, y + 483), f'{t:.2f}s', fill='#F2EBDD', font=f)
    folha.save(proj / 'folha.jpg', quality=88)
    diz(f'{len(ims)} quadros em {proj / "folha.jpg"}  (grandes em provas/)')
    av = [a for a in r['avisos']] + [f'{v[2]}  [de {v[0]:.1f}s a {v[1]:.1f}s]' for k, v in ach.items() if v[3] >= (1 if '1o quadro' in k else 5 if 'legenda repete' in k else 4 if 'borda' in k else 2)]   # menos que isso = a peca so estava entrando
    diz('REVISOR: ' + ('nenhum problema achado' if not av else f'{len(av)} para olhar')); [diz('  - ' + a) for a in av]
    return av


def fatia(proj, porta, a, b, fps, saida, rapido):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        nav, pag = abrir(pw, porta, 'cena3d.js' if e_3d(proj) else 'cenas.js'); cdp = pag.context.new_cdp_session(pag)
        esc = ['-vf', 'scale=540:960'] if rapido else []
        p = subprocess.Popen([ffmpeg(), '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(fps), '-i', '-', *esc, '-c:v', 'libx264', '-crf', '25' if rapido else '17', '-preset', 'veryfast' if rapido else 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-bf', '0', '-g', str(fps), saida], stdin=subprocess.PIPE)
        for q in range(a, b):
            pag.evaluate('t=>renderFrame(t)', q / fps); p.stdin.write(foto(cdp, 80 if rapido else 93))
            if (q - a) % 60 == 59:
                print('.', end='', flush=True)
        p.stdin.close(); nav.close()
        if p.wait():
            raise Erro('o ffmpeg parou no meio da fatia')


def render(proj, fps=None, rapido=False, abas=None, musica=None, musica_db=-22, efeitos_db=-13, saida=None):
    proj = projeto(proj); t0 = time.time(); r = preparar(proj); est = ler_json(proj / 'estilo.json', {}); fps = fps or (24 if rapido else est.get('fps', 30))
    som.mixar(proj, r, musica=musica or est.get('musica'), musica_db=musica_db, efeitos_db=efeitos_db)
    n = max(1, round(r['dur'] * fps)); abas = abas or max(1, min(6, (os.cpu_count() or 4) // 2, math.ceil(n / 45))); tmp = proj / '.cache' / 'fatias'; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True)
    diz(f'desenhando {n} quadros ({r["dur"]:.1f}s a {fps} fps) em {abas} partes'); lim = [round(n * i / abas) for i in range(abas + 1)]
    with Servidor(proj) as s:
        ps = [subprocess.Popen([sys.executable, str(SKILL / 'kagami.py'), '_fatia', str(proj), str(s.porta), str(lim[i]), str(lim[i + 1]), str(fps), str(tmp / f'{i:02}.mp4'), '1' if rapido else '0']) for i in range(abas)]
        cod = [p.wait() for p in ps]
    diz('')
    if any(cod):
        raise Erro('uma das partes nao terminou. Tente de novo com --abas 2 (pode ser falta de memoria).')
    (tmp / 'lista.txt').write_text(''.join(f"file '{i:02}.mp4'\n" for i in range(abas)), encoding='utf-8')
    dst = Path(saida) if saida else proj / f'{proj.name}{"-rascunho" if rapido else ""}.mp4'
    ff('-v', 'error', '-y', '-f', 'concat', '-safe', 0, '-i', tmp / 'lista.txt', '-i', proj / 'mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', 48000, '-t', f'{n / fps:.3f}', '-movflags', '+faststart', dst)
    shutil.rmtree(tmp, ignore_errors=True); pal = ler_json(proj / 'palavras.json', [])
    if pal:
        fala.srt(pal, proj / 'legenda.srt')
    i = info(dst)
    if abs(i['dur'] - r['dur']) > .25 or not i['audio']:
        raise Erro(f'o video saiu diferente do esperado ({i["dur"]}s, audio: {i["audio"]})')
    diz(f'PRONTO: {dst}  |  {i["w"]}x{i["h"]}, {i["dur"]:.1f}s, {dst.stat().st_size / 1e6:.1f} MB, feito em {time.time() - t0:.0f}s')
    return dst


def previa(proj, porta=8765):
    proj = projeto(proj); preparar(proj)
    s = Servidor(proj, porta); diz(f'Previa ao vivo: http://127.0.0.1:{s.porta}/?tocar   (espaco toca e pausa; recarregue depois de mexer no cenas.js; Ctrl+C fecha)')
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        pass
