#!/usr/bin/env bash
# KAGAMI - instalador de Mac e Linux. Sem sudo, sem mexer no PATH. Tudo fica em ~/.kagami (apagar desinstala).
# Uso: bash instalar.sh [--sem-modelos]
set -u
SKILL="$(cd "$(dirname "$0")" && pwd)"; CASA="${KAGAMI_HOME:-$HOME/.kagami}"; SEM=0; [ "${1:-}" = "--sem-modelos" ] && SEM=1
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) # Git Bash no Windows: usa o instalador certo
  X=""; [ $SEM = 1 ] && X="-SemModelos"; exec powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$SKILL/instalar.ps1")" $X;; esac
passo(){ echo "[$1/5] $2"; }; para(){ echo "ERRO: $1"; exit 1; }
mkdir -p "$CASA"
passo 1 "preparando o uv (cuida do Python sozinho)"
UV="$CASA/uv/uv"; if [ ! -x "$UV" ]; then
  if command -v uv >/dev/null 2>&1; then UV="$(command -v uv)"; else
    curl -LsSf https://astral.sh/uv/install.sh -o "$CASA/uv-instalar.sh" || para "nao consegui baixar o uv. Confira a internet."
    UV_INSTALL_DIR="$CASA/uv" UV_NO_MODIFY_PATH=1 INSTALLER_NO_MODIFY_PATH=1 sh "$CASA/uv-instalar.sh" >/dev/null 2>&1; rm -f "$CASA/uv-instalar.sh"; [ -x "$UV" ] || para "o uv nao instalou."
  fi; fi
export UV_PYTHON_INSTALL_DIR="$CASA/python" KAGAMI_HOME="$CASA" PYTHONUTF8=1; PY="$CASA/env/bin/python"
passo 2 "criando um Python so da Kagami"; [ -x "$PY" ] || "$UV" venv --quiet --seed --python 3.12 "$CASA/env" || para "nao consegui criar o Python."
passo 3 "instalando as ferramentas (uns 600 MB)"; "$UV" pip install --quiet --python "$PY" -r "$SKILL/requisitos.txt" || para "faltou instalar alguma ferramenta. Rode de novo: ele continua de onde parou."
passo 4 "conferindo o navegador que desenha os quadros"
NAV="$("$PY" -c "import sys; sys.path.insert(0, sys.argv[1]); from kg.base import navegador_do_pc as n; print(n() or '')" "$SKILL")"
[ -n "$NAV" ] || "$PY" -m playwright install chromium || para "nao consegui baixar o navegador."
printf '%s' "$SKILL" > "$CASA/skill.txt"
cat > "$CASA/abrir.py" <<'P'
import os, runpy, sys
from pathlib import Path
casa = Path(__file__).resolve().parent
os.environ.setdefault('KAGAMI_HOME', str(casa))
alvo = Path((casa / 'skill.txt').read_text(encoding='utf-8').strip()) / 'kagami.py'
sys.argv[0] = str(alvo)
runpy.run_path(str(alvo), run_name='__main__')
P
cat > "$CASA/kagami" <<'P'
#!/usr/bin/env bash
export PYTHONUTF8=1
d="$(cd "$(dirname "$0")" && pwd)"
exec "$d/env/bin/python" "$d/abrir.py" "$@"
P
chmod +x "$CASA/kagami"
passo 5 "voz, transcricao (uns 680 MB) e teste final"
[ $SEM = 1 ] || "$CASA/kagami" baixar || echo "aviso: os modelos nao baixaram agora; a Kagami baixa na hora de usar."
"$CASA/kagami" doutor || para "instalou, mas o teste final falhou. No Linux pode faltar biblioteca do navegador: sudo $PY -m playwright install-deps chromium"
echo "KAGAMI INSTALADA. Comando: $CASA/kagami"
