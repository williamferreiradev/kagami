#!/usr/bin/env python3
"""KAGAMI 鏡 - mostra um video que voce ama, recebe o reflexo com a sua cara.

  kagami doutor                          confere se tudo funciona (desenha 1 segundo de teste)
  kagami baixar                          baixa a voz gratis e a transcricao, para usar sem internet
  kagami olhar <link|arquivo> [pasta]    tira o DNA de uma referencia        [--modelo small|medium] [--lingua pt] [--sem-fala]
  kagami raiox <pasta-ref> --gancho "..."  refaz o raio-x com a 1a fala corrigida
  kagami quadro <video> 3.2 [4.1 ...]    quadros grandes desses segundos
  kagami novo <nome> [--ref pasta]       cria a pasta do video, ja com as cores da referencia [--exemplo ritmo] [--modo 3d]
  kagami voz <pasta>                     fala o roteiro.txt com a voz gratis [--voz pm_alex] [--ritmo 1.1] [--lingua pt-br]
  kagami cortar <gravacao> <pasta>       corta silencio de audio ou video    [--folga 0.06] [--limpar] [--limiar -35]
  kagami palavras <pasta>                ouve e marca o segundo de cada palavra [--modelo] [--lingua] [--dica "nomes"]
  kagami tirar <pasta> 3.2-5.8 [...]     tira erros de gravacao e refaz o corte
  kagami provas <pasta> [1.0 2.5 ...]    folha de quadros + revisor automatico
  kagami previa <pasta>                  abre o video ao vivo no navegador   [--porta 8765]
  kagami render <pasta>                  entrega o MP4 [--rascunho] [--fps 60] [--musica arq.mp3] [--musica-db -22] [--efeitos-db -13] [--abas 4]
  kagami comparar <pasta-ref> <video>    reflexo: nota de ritmo + trava de copia
  kagami perfil [nome=... arroba=...]    mostra ou guarda nome, arroba, foto e cor
"""
import argparse, shutil, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
for s in (sys.stdout, sys.stderr):
    if hasattr(s, 'reconfigure'):
        s.reconfigure(encoding='utf-8', errors='replace')

from kg.base import CASA, SKILL, Erro, diz, gravar_json, ler_json, perfil, projeto, slug  # noqa: E402

CENAS = """// Cada video e so este arquivo. quando('palavra') devolve o segundo em que ela e dita.
// Se a voz mudar, rode "kagami palavras" de novo e o video se acerta sozinho.
KAGAMI({
  destaques: [],
  cenas: [
    { de: 0, pecas: [ K.texto({ texto: 'Começa *aqui*', tamanho: 170, anima: 'impacto' }) ] },
  ],
});
"""


def novo(a):
    p = Path(a.nome); p = p if p.is_absolute() else Path.cwd() / p.parent / slug(p.name)
    if (p / 'cenas.js').exists() or (p / 'cena3d.js').exists():
        raise Erro(f'Ja existe um video em {p}. Escolha outro nome.')
    if a.exemplo:
        o = SKILL / 'exemplos' / a.exemplo
        if not o.is_dir():
            raise Erro('Exemplos: ' + ', '.join(x.name for x in (SKILL / 'exemplos').iterdir() if x.is_dir()))
        shutil.copytree(o, p, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.cache', 'provas', '*.mp4', 'mix.wav', 'folha.jpg', 'reflexo.*')); diz(f'copiei o exemplo em {p}'); return
    p.mkdir(parents=True, exist_ok=True); (p / 'midia').mkdir(exist_ok=True)
    e = {'cores': {'fundo': '#0E0D12', 'texto': '#FFFFFF', 'destaque': '#E5341D'}, 'fundo': 'brilho', 'cartao': 'vidro', 'fonte': 'bricolage', 'transicao': 'zoom', 'fps': 30, 'legenda': {'estilo': 'caixa', 'palavras': 3}}
    if a.ref:
        d = ler_json(Path(a.ref) / 'dna.json')
        if not d:
            raise Erro('Nao achei dna.json na pasta da referencia.')
        c = d['cores']; e['cores'].update({k: c[k] for k in ('fundo', 'texto', 'destaque') if c.get(k)}); e['_referencia'] = Path(a.ref).name
    if perfil().get('cor'):
        e['cores']['destaque'] = perfil()['cor']
    gravar_json(p / 'estilo.json', e)
    if a.modo == '3d':   # espelho de video feito em 3D: luz, sombra, lente e camera de verdade (referencias/3d.md)
        shutil.copy(SKILL / 'motor3d' / 'modelo.js', p / 'cena3d.js'); diz(f'pasta pronta (modo 3D): {p}\nfalta: voz (kagami voz ou kagami cortar), kagami palavras, cena3d.js'); return
    (p / 'cenas.js').write_text(CENAS, encoding='utf-8'); diz(f'pasta pronta: {p}\nfalta: voz (kagami voz ou kagami cortar), kagami palavras, cenas.js')


def doutor(_):
    import platform, tempfile, time
    from importlib.metadata import version
    from kg import base, fala, video
    diz(f'Kagami em {SKILL}\ncasa em {CASA}\n{platform.system()} {platform.release()}, Python {platform.python_version()}')
    for m in ('faster-whisper', 'av', 'kokoro-onnx', 'playwright', 'yt-dlp', 'imageio-ffmpeg'):
        diz(f'  ok  {m} {version(m)}')
    diz(f'  ok  ffmpeg\n  ok  navegador: {base.navegador_do_pc() or "Chromium da Kagami"}'); base.ffmpeg(); t = time.time()
    tem_voz = all((base.MODELOS / n).exists() for n in fala.VOZ_ARQ); ouve = (base.MODELOS / 'whisper-small' / 'model.bin').exists()
    diz('  ' + ('ok  voz gratis baixada' if tem_voz else '--  voz gratis: baixa sozinha na 1a vez'))
    diz('  ' + ('ok  transcricao baixada' if ouve else '--  transcricao: baixa sozinha na 1a vez'))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        p = Path(d) / 'teste'; p.mkdir(); gravar_json(p / 'estilo.json', {'fps': 24}); (p / 'cenas.js').write_text("KAGAMI({duracao:1,cenas:[{de:0,pecas:[K.texto({texto:'ok'})]}]})", encoding='utf-8'); video.render(p, rapido=True, abas=1)
        p3 = Path(d) / 'teste3d'; p3.mkdir(); gravar_json(p3 / 'estilo.json', {'fps': 24})   # modo 3D: precisa de WebGL no navegador
        (p3 / 'cena3d.js').write_text("import * as K from './kagami3d.js'; const P = K.palco(); const b = K.boneco(); K.cena({ dur: .5, quadro(T) { b.reset(T); P.mira(K.V(0, 1.6, 6), K.V(0, 1.2, 0)) } });", encoding='utf-8')
        try:
            video.render(p3, rapido=True, abas=1); diz('  ok  modo 3D (WebGL)')
        except Erro as x:
            diz(f'  --  modo 3D indisponivel neste PC: {x}')
        if tem_voz and ouve:   # fala uma frase e ouve de volta
            diz('testando a voz e a transcricao...'); (p / 'r.txt').write_text('Olá, eu sou a Kagami, e já estou pronta.', encoding='utf-8'); fala.falar(p / 'r.txt', p / 'v.wav'); pal, _ = fala.ouvir(p / 'v.wav', lingua='pt')
            if len(pal) < 4:
                raise Erro('a voz ou a transcricao nao funcionou.')
            diz('  ouvi: ' + ' '.join(x['w'].strip() for x in pal))
    diz(f'\nTUDO PRONTO (teste em {time.time() - t:.0f}s)')


def main():
    ap = argparse.ArgumentParser(prog='kagami', description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = ap.add_subparsers(dest='c', metavar='comando')
    def c(nome, *args, **kw):
        q = s.add_parser(nome)
        for x in args:
            q.add_argument(x)
        for k, v in kw.items():
            n = '--' + k.replace('_', '-'); q.add_argument(n, action='store_true') if v is False else q.add_argument(n, type=v[0], default=v[1])
        return q
    S, F, I = str, float, int
    c('doutor'); c('baixar', modelo=(S, 'small')); c('novo', 'nome', ref=(S, None), exemplo=(S, None), modo=(S, None)); c('voz', 'pasta', voz=(S, None), ritmo=(F, 1.1), lingua=(S, 'pt-br'))
    c('olhar', 'alvo', modelo=(S, 'small'), lingua=(S, None), sem_fala=False).add_argument('pasta', nargs='?', default='referencia')
    c('raiox', 'pasta', gancho=(S, None)); c('quadro', 'video').add_argument('tempos', nargs='+', type=F); c('cortar', 'gravacao', 'pasta', folga=(F, .06), limiar=(F, None), limpar=False); c('palavras', 'pasta', modelo=(S, 'small'), lingua=(S, None), dica=(S, None)); c('tirar', 'pasta').add_argument('trechos', nargs='+')
    c('provas', 'pasta').add_argument('tempos', nargs='*', type=F); c('previa', 'pasta', porta=(I, 8765)); c('render', 'pasta', rascunho=False, fps=(I, None), musica=(S, None), musica_db=(F, -22), efeitos_db=(F, -13), abas=(I, None), saida=(S, None)); c('comparar', 'ref', 'video', saida=(S, None)); c('perfil').add_argument('campos', nargs='*')
    if sys.argv[1:2] == ['_fatia']:
        from kg.video import fatia
        p, porta, a, b, fps, saida, rap = sys.argv[2:]; return fatia(Path(p), int(porta), int(a), int(b), int(fps), saida, rap == '1')
    a = ap.parse_args()
    if not a.c:
        return diz(__doc__)
    if a.c == 'doutor':
        doutor(a)
    elif a.c == 'baixar':
        from kg import fala
        fala.baixar_voz(); fala.baixar_whisper(a.modelo); diz('modelos prontos')
    elif a.c == 'novo':
        novo(a)
    elif a.c == 'olhar':
        from kg.olhar import olhar
        olhar(a.alvo, a.pasta, a.modelo, a.lingua, not a.sem_fala)
    elif a.c == 'raiox':
        from kg.olhar import AL, FPS, LG, quadros
        from kg.reflexo import raio_x
        p = Path(a.pasta).resolve(); d = ler_json(p / 'dna.json'); v = next(iter(p.glob('video.*')), None)
        if not d or not v:
            raise Erro('Essa pasta nao e de uma referencia. Rode kagami olhar antes.')
        if a.gancho and d['fala']:
            d['fala']['gancho'] = a.gancho; gravar_json(p / 'dna.json', d, None)
        raio_x(d, quadros(v, FPS if d['dur'] <= 200 else 10, LG, AL), p / 'raio-x.png'); diz(f'refeito: {p / "raio-x.png"}')
    elif a.c == 'quadro':
        from kg.base import ff
        for t in a.tempos:
            o = Path(a.video).with_name(f'quadro-{t:.2f}s.jpg'); ff('-v', 'error', '-y', '-ss', t, '-i', a.video, '-frames:v', 1, '-q:v', 2, o); diz(o)
    elif a.c in ('voz', 'cortar', 'palavras', 'tirar'):
        from kg import fala
        if a.c == 'voz':
            p = projeto(a.pasta)
            if not (p / 'roteiro.txt').exists():
                raise Erro('Escreva o texto em roteiro.txt, dentro da pasta do video.')
            fala.falar(p / 'roteiro.txt', p / 'voz-crua.wav', a.voz, a.ritmo, a.lingua); fala.cortar(p / 'voz-crua.wav', p, folga=.07)
        elif a.c == 'cortar':
            fala.cortar(a.gravacao, a.pasta, a.folga, a.limiar, limpar_ruido=a.limpar)
        elif a.c == 'palavras':
            fala.palavras(a.pasta, a.modelo, a.lingua, a.dica)
        else:
            try:
                fala.tirar(a.pasta, [tuple(map(float, t.replace(',', '.').split('-'))) for t in a.trechos])
            except ValueError:
                raise Erro('Escreva os trechos assim: 3.2-5.8')
            fala.palavras(a.pasta)
    elif a.c == 'provas':
        from kg.video import provas
        provas(a.pasta, a.tempos)
    elif a.c == 'previa':
        from kg.video import previa
        previa(a.pasta, a.porta)
    elif a.c == 'render':
        from kg.video import render
        render(a.pasta, a.fps, a.rascunho, a.abas, a.musica, a.musica_db, a.efeitos_db, a.saida)
    elif a.c == 'comparar':
        from kg.reflexo import comparar
        comparar(a.ref, a.video, a.saida)
    elif a.c == 'perfil':
        d = perfil()
        for x in a.campos:
            k, _, v = x.partition('=')
            if k not in ('nome', 'arroba', 'foto', 'cor', 'nicho', 'voz'):
                raise Erro('Campos do perfil: nome, arroba, foto, cor, nicho, voz')
            d[k] = str(Path(v).resolve()) if k == 'foto' else v
        if a.campos:
            CASA.mkdir(exist_ok=True); gravar_json(CASA / 'perfil.json', d)
        diz('\n'.join(f'{k}: {v}' for k, v in d.items()) or 'perfil vazio')


if __name__ == '__main__':
    try:
        main()
    except Erro as e:
        print(f'\nERRO: {e}', file=sys.stderr); sys.exit(1)
    except KeyboardInterrupt:
        sys.exit(130)
