# Problemas

Comece sempre por `kagami doutor`: ele confere as ferramentas e desenha 1 segundo de teste.

| Aconteceu | Faça |
|---|---|
| A instalação parou no meio | Rode o instalador de novo. Ele continua de onde parou |
| O antivírus ou o PC da empresa bloqueou | Avise a pessoa e deixe ela decidir. Não desligue proteção |
| `Nao consegui baixar esse link` | Vídeo privado ou o site pede login. Peça a gravação de tela ou o arquivo |
| `quando('x') nao achou essa palavra` | Abra `palavras.json` e use a palavra como foi ouvida, ou conserte o `w` |
| `cenas.js: ... linha N` | Erro de escrita naquela linha: quase sempre vírgula, aspas ou chave |
| Palavra errada na legenda | Conserte o `w` em `palavras.json`. Muitos erros? `kagami palavras <pasta> --modelo medium --dica "nomes"` |
| Cortou o fim das palavras | `kagami cortar ... --folga 0.12` |
| Não cortou silêncio nenhum | `--limiar -35` (ambiente barulhento) ou `-30` |
| Voz saiu de sincronia com as peças | A voz mudou e as palavras não: rode `kagami palavras` |
| Render parou ou o PC travou | `kagami render <pasta> --abas 2` |
| Texto pequeno demais | O texto é longo. Corte palavras, não aumente a fonte |
| Ficou lento | `--rascunho` para ver rápido. `fps` 30 em vez de 60 |
| Linux: o navegador não abre | `sudo ~/.kagami/env/bin/python -m playwright install-deps chromium` (a pessoa roda) |
| Chrome da empresa bloqueado | `KAGAMI_NAVEGADOR=proprio` e `~/.kagami/env/.../python -m playwright install chromium` |

**Desinstalar:** apagar `~/.kagami` e a pasta da skill. Em alguns PCs com acento no nome do usuário sobra também `C:\ProgramData\kagami-voz`, que pode ir junto.

**Privacidade:** tudo roda no computador da pessoa. A internet só é usada para baixar as ferramentas e o vídeo do link que ela mandou. O que o Claude lê (fala, folhas de quadros) passa pela conversa, como qualquer arquivo.

**Não resolveu?** Monte um relato com o texto do `kagami doutor` e o erro, **sem** nome de usuário nem caminho pessoal, e ofereça para a pessoa abrir uma issue no GitHub.
