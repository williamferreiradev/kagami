# Quer ajudar?

Bom para começar: uma **peça** nova, uma **receita de roteiro**, um **exemplo** ou testar num PC diferente.

**Peça nova** (`motor/pecas.js`): copie uma parecida. Regras: tudo em função de `t` (sem `setTimeout`, `@keyframes` ou `Math.random`), cores só por variável (`var(--ds)`), som no pico do movimento. Documente em `referencias/pecas.md` e mande a `folha.jpg` no pull request.

**Exemplo novo** (`exemplos/<nome>/`): só `cenas.js`, `estilo.json`, `roteiro.txt`, `palavras.json` e `voz.wav`. Nada de terceiros: nem vídeo, nem print, nem rosto, nem marca.

**Guia novo** (`referencias/`): curto e no imperativo. Se dá para o Claude decidir sozinho, não escreva.

Antes de mandar:
```
kagami doutor
kagami provas <teu teste>      # o REVISOR tem que sair limpo
claude plugin validate .
```

**Achou um defeito?** Abra uma issue com a saída do `kagami doutor` e o erro. Tire o teu nome de usuário dos caminhos.

Pedidos que não entram: copiar vídeo alheio tal e qual, clonar rosto ou voz sem permissão, tirar marca d'água.

Ao participar, tu concorda com o [combinado de convivência](CODE_OF_CONDUCT.md).
