# KAGAMI - instalador do Windows. Nao precisa de administrador, nao mexe no PATH nem em programas do PC.
# Tudo fica em %USERPROFILE%\.kagami (apagar essa pasta desinstala).
# Uso:  powershell -ExecutionPolicy Bypass -File instalar.ps1 [-SemModelos]
param([switch]$SemModelos)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$Skill = $PSScriptRoot
$Casa = if ($env:KAGAMI_HOME) { $env:KAGAMI_HOME } else { Join-Path $env:USERPROFILE '.kagami' }
$t0 = Get-Date
function Write-Passo($n, $t) { Write-Host "[$n/5] $t" }
function Stop-Kagami($t) { Write-Host "ERRO: $t"; exit 1 }
New-Item -ItemType Directory -Force $Casa | Out-Null
try { $livre = (Get-Item $Casa).PSDrive.Free; if ($livre -and $livre -lt 3GB) { Stop-Kagami 'preciso de uns 3 GB livres no disco.' } } catch {}

Write-Passo 1 'preparando o uv (cuida do Python sozinho)'
$Uv = Join-Path $Casa 'uv\uv.exe'
if (-not (Test-Path $Uv)) {
  $achado = Get-Command uv -ErrorAction SilentlyContinue
  if ($achado) { $Uv = $achado.Source }
  else {
    $env:UV_INSTALL_DIR = Join-Path $Casa 'uv'; $env:UV_NO_MODIFY_PATH = '1'; $env:INSTALLER_NO_MODIFY_PATH = '1'
    $inst = Join-Path $Casa 'uv-instalar.ps1'
    Invoke-WebRequest -UseBasicParsing 'https://astral.sh/uv/install.ps1' -OutFile $inst
    $ErrorActionPreference = 'Continue'; & powershell -NoProfile -ExecutionPolicy Bypass -File $inst | Out-Null; $ErrorActionPreference = 'Stop'
    Remove-Item $inst -Force
    if (-not (Test-Path $Uv)) { Stop-Kagami 'nao consegui baixar o uv. Confira a internet e rode de novo.' }
  }
}
$env:UV_PYTHON_INSTALL_DIR = Join-Path $Casa 'python'
$Env2 = Join-Path $Casa 'env'; $Py = Join-Path $Env2 'Scripts\python.exe'
$ErrorActionPreference = 'Continue'

Write-Passo 2 'criando um Python so da Kagami'
if (-not (Test-Path $Py)) { & $Uv venv --quiet --seed --python 3.12 $Env2; if ($LASTEXITCODE) { Stop-Kagami 'nao consegui criar o Python.' } }

Write-Passo 3 'instalando as ferramentas (uns 600 MB)'
& $Uv pip install --quiet --python $Py -r (Join-Path $Skill 'requisitos.txt'); if ($LASTEXITCODE) { Stop-Kagami 'faltou instalar alguma ferramenta. Confira a internet e rode de novo: ele continua de onde parou.' }

Write-Passo 4 'conferindo o navegador que desenha os quadros'
$env:PYTHONUTF8 = '1'; $env:KAGAMI_HOME = $Casa
$nav = & $Py -c "import sys; sys.path.insert(0, sys.argv[1]); from kg.base import navegador_do_pc as n; print(n() or '')" $Skill
if (-not $nav) { & $Py -m playwright install chromium | Out-Null; if ($LASTEXITCODE) { Stop-Kagami 'nao consegui baixar o navegador.' } }

# atalho: ~\.kagami\kagami.cmd (PowerShell/cmd) e ~/.kagami/kagami (Git Bash)
$utf8 = New-Object System.Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $Casa 'skill.txt'), $Skill, $utf8)
[IO.File]::WriteAllText((Join-Path $Casa 'abrir.py'), "import os, runpy, sys`nfrom pathlib import Path`ncasa = Path(__file__).resolve().parent`nos.environ.setdefault('KAGAMI_HOME', str(casa))`nalvo = Path((casa / 'skill.txt').read_text(encoding='utf-8').strip()) / 'kagami.py'`nsys.argv[0] = str(alvo)`nrunpy.run_path(str(alvo), run_name='__main__')`n", $utf8)
[IO.File]::WriteAllText((Join-Path $Casa 'kagami.cmd'), "@echo off`r`nset PYTHONUTF8=1`r`n`"%~dp0env\Scripts\python.exe`" `"%~dp0abrir.py`" %*`r`n", $utf8)
[IO.File]::WriteAllText((Join-Path $Casa 'kagami'), "#!/usr/bin/env bash`nexport PYTHONUTF8=1`nd=`"`$(cd `"`$(dirname `"`$0`")`" && pwd)`"`nexec `"`$d/env/Scripts/python.exe`" `"`$d/abrir.py`" `"`$@`"`n", $utf8)
$K = Join-Path $Casa 'kagami.cmd'

Write-Passo 5 $(if ($SemModelos) { 'teste final' } else { 'baixando voz e transcricao (uns 680 MB) e teste final' })
if (-not $SemModelos) { & $K baixar; if ($LASTEXITCODE) { Write-Host 'aviso: os modelos nao baixaram agora; a Kagami baixa na hora de usar.' } }
& $K doutor; if ($LASTEXITCODE) { Stop-Kagami 'instalou, mas o teste final falhou (veja acima).' }
Write-Host ("KAGAMI INSTALADA em {0:n0} min. Comando: {1}" -f [Math]::Max(1, ((Get-Date) - $t0).TotalMinutes), $K)
exit 0
