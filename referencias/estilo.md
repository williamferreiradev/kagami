# Estilo

`estilo.json` na pasta do vídeo:

```json
{
 "cores": {"fundo": "#F2EBDD", "fundo2": "#E3D9C6", "texto": "#14110F", "destaque": "#E5341D", "apoio": "#2F5D50"},
 "fundo": "papel", "cartao": "papel", "fonte": "bricolage", "fonte_texto": "inter",
 "cantos": 22, "granulado": 0.05, "camera": 1, "transicao": "desliza", "fps": 30,
 "legenda": {"estilo": "caixa", "y": 1390, "tamanho": 74, "palavras": 3, "maiusculas": false},
 "musica": "midia/trilha.mp3"
}
```

| Campo | Opções |
|---|---|
| `fundo` | `liso` `brilho` `vinheta` `grade` `pontos` `listras` `papel` `sol` |
| `cartao` | `vidro` (fundo escuro) · `papel` (borda e sombra dura) · `solido` · `contorno` |
| `fonte` | `bricolage` moderna · `anton` e `bebas` altas, de impacto · `archivo` pesada · `poppins` amigável · `space` tecnologia · `mono` código · `serifa` elegante · `mao` escrita à mão · `inter` neutra |
| `legenda.estilo` | `simples` · `caixa` (tarja na palavra) · `marca` (marca-texto nos destaques) · `contorno` (borda grossa, para cima de vídeo) · `karaoke` (frase toda, acende) · `selecao` (moldura nos destaques). `"legenda": false` tira |
| `cantos` | 0 reto · 24 comum · 44 fofo |
| `camera` | 0 parada · 1 respira · 2 solta |
| `fps` | 30, ou 60 para movimento muito liso (demora o dobro) |

O fundo `sol` é um círculo na cor de destaque: texto com `*destaque*` some em cima dele. Use texto sem asterisco ou outra cena.

A legenda nunca separa um destaque de várias palavras: ponha `'Navalha 9'` em `destaques` e o nome fica junto.

## Traduzir o visual da referência
1. Olhe as folhas e descreva em 5 palavras ("papel, recorte, vermelho, letra grossa, torto").
2. Ache o equivalente na tabela e **mude uma coisa de propósito**: a cor da marca da pessoa, outra fonte, outro fundo. Tem que lembrar a energia, não o perfil do outro.
3. O `--ref` do `kagami novo` traz as cores medidas. Confira com os olhos e corrija.

## Pontos de partida

| Clima | fundo / cartao / fonte / legenda / transição |
|---|---|
| Papel e recorte | `papel` / `papel` / `bricolage` / `caixa` / `desliza` |
| Tecnologia à noite | `brilho` ou `grade` / `vidro` / `space` / `selecao` / `zoom` |
| Impacto | `liso` / `contorno` / `anton` / `contorno` / `chicote` |
| Elegante | `vinheta` / `solido` / `serifa` / `simples` / `iris` |
| Divertido | `pontos` / `papel` / `poppins` / `marca` / `queda` |

## O que separa amador de profissional
- **Uma cor que manda.** O resto é neutro.
- **Contraste de tamanho.** Um elemento enorme e os outros pequenos. Tudo médio é tudo fraco.
- **Uma cena que quebra o padrão** (fundo na cor de destaque, só uma palavra) no ponto mais importante. Uma ou duas, não todas.
- **Duas ou três transições por vídeo**, cada uma com motivo. A `espelho` é para a virada.
- **Respiro.** Depois de um impacto, meio segundo de calma.
- **Nada escondido:** botões do app ficam no lado direito e embaixo. O revisor cuida das bordas; você cuida do rosto.

## Música
Só se a pessoa quiser. Arquivo dela ou de licença livre (o áudio em alta do app ela põe na hora de postar, e aí entregue sem música). `--musica midia/x.mp3 --musica-db -22`. Ela abaixa sozinha quando há voz.
