"""Junta voz + efeitos + musica e deixa no volume das redes (-14 LUFS, pico -1 dB)."""
import re
from .base import SKILL, VIDEO, Erro, audio, diz, ff, ler_json

SONS = SKILL / 'sons'; SR = 48000


def medir(arq):
    t = ff('-i', arq, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-', texto=True).split('Summary:')[-1]
    i, p = re.search(r'I:\s*(-?[\d.]+|-inf) LUFS', t), re.search(r'Peak:\s*(-?[\d.]+|-inf) dBFS', t)
    f = lambda m: float(m.group(1)) if m and 'inf' not in m.group(1) else -70.0
    return f(i), f(p)


def mixar(proj, r, musica=None, musica_db=-22, efeitos_db=-13):
    import numpy as np
    n = int(r['dur'] * SR) + 1; mix = np.zeros((n, 2), np.float32); voz = None; tab = ler_json(SONS / 'sons.json')['sons']
    if (proj / 'voz.wav').exists():
        voz = audio(proj / 'voz.wav')[:n]; mix[:len(voz)] += voz
    ref = -20.0
    if voz is not None and len(voz):   # efeitos e musica seguem a altura da voz, seja ela gravada baixa ou alta
        e = np.sqrt((voz ** 2).mean(1)); ref = 20 * np.log10(np.percentile(e[e > e.max() * .05], 70) + 1e-6)
    ganho = ref + 20.0; cache, faltou, ult, usados = {}, set(), {}, 0
    for s in r['sons']:
        nome = s['som']
        if nome in tab:
            p, sync = SONS / tab[nome]['arquivo'], tab[nome]['sync']
        elif (proj / nome).is_file():
            p, sync = proj / nome, 0
        else:
            faltou.add(nome); continue
        if s['t'] - ult.get(nome, -9) < .06:
            continue   # dois iguais colados viram um estalo
        ult[nome] = s['t']; x = cache.setdefault(p, None)
        if x is None:
            x = cache[p] = audio(p)
        a = int((s['t'] - sync) * SR); x = x[-a:] if a < 0 else x; a = max(0, a); m = min(len(x), n - a)
        if m > 0:
            mix[a:a + m] += x[:m] * 10 ** ((efeitos_db + ganho + s.get('db', 0)) / 20); usados += 1
    if faltou:
        diz('aviso: som que nao existe: ' + ', '.join(sorted(faltou)))
    if musica:
        p = proj / musica
        if not p.is_file():
            raise Erro(f'Nao achei a musica {musica}')
        m = audio(p); m = np.tile(m, (n // max(1, len(m)) + 1, 1))[:n]; m *= 10 ** ((ref + musica_db + 12) / 20) / (np.sqrt((m ** 2).mean()) + 1e-6)
        if voz is not None:   # a musica abaixa quando ha voz
            e = np.zeros(n, np.float32); e[:len(voz)] = np.abs(voz).max(1); k = SR // 100; env = e[:n // k * k].reshape(-1, k).max(1); f = np.ones(25) / 25; env = np.clip(np.convolve(env, f, 'same') / (env.max() * .25 + 1e-6), 0, 1)
            m *= (1 - .6 * np.interp(np.arange(n), np.arange(len(env)) * k, env))[:, None]
        q = min(n, int(SR * 1.2)); m[-q:] *= np.linspace(1, 0, q)[:, None]; mix += m.astype(np.float32)
    cru, dst = proj / '.cache' / 'cru.wav', proj / 'mix.wav'; cru.parent.mkdir(exist_ok=True)
    ff('-v', 'error', '-f', 'f32le', '-ar', SR, '-ac', 2, '-i', '-', '-c:a', 'pcm_f32le', cru, entrada=mix.tobytes())
    lufs, _ = medir(cru)
    if lufs <= -69:
        ff('-v', 'error', '-y', '-i', cru, '-c:a', 'pcm_s16le', dst); diz('som: video mudo'); return
    g = -14 - lufs
    for _ in range(3):   # ganho + limitador; repete porque o limitador come um pouco do volume
        ff('-v', 'error', '-y', '-i', cru, '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=false', '-ar', SR, '-c:a', 'pcm_s16le', dst); l, pk = medir(dst)
        if abs(l + 14) < .4:
            break
        g += -14 - l
    cru.unlink(); diz(f'som: {usados} efeitos{" + musica" if musica else ""}{" + voz" if voz is not None else ""} | {l:.1f} LUFS, pico {pk:.1f} dB')
