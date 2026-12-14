# Peças e motor

O vídeo é um `cenas.js`. Tela de 1080x1920. Tempos em segundos da `voz.wav`.

## O arquivo

```js
KAGAMI({
  destaques: ['ritmo', 'três horas'],      // palavras que ganham cor na legenda (estilos simples, marca e selecao)
  batidas: [quando('morre')],              // soco de câmera + impacto. Ou { t, forca: 1, som: 'impactoGrave' | false }
  tremores: [quando('quebra')],            // tela treme. Ou { t, dur: .5, forca: 1 }
  sons: [{ t: 3.2, som: 'subida', db: -4 }],// efeito solto (as peças já trazem os delas)
  duracao: 20,                             // só para vídeo SEM voz. Com voz, é o fim da fala + 1 s
  base: 'base.mp4',                        // gravação da pessoa por baixo de tudo (ver gravacao.md)
  zooms: [{ de, ate, escala: 1.2, foco: [50, 38], suave: 0 }],   // só com base
  legenda: true,                           // false tira a legenda do vídeo todo
  cenas: [ ... ],
});
```

### `quando('palavra')`
O segundo em que ela é dita. Ignora acento, maiúscula e pontuação.
- `quando('três horas')` uma sequência
- `quando('ritmo', 2)` a segunda vez
- `quando('ritmo', { depois: 5 })` a primeira depois do segundo 5. Aceita outro `quando` dentro.
- `quando('ritmo', { fim: true })` o fim da palavra
- Dá para somar: `quando('ritmo') - .1`
- Palavra curta ou repetida (`um`, `dois`, `e`)? Leve a vizinha junto: `quando('um água')`

### Cena
```js
{ de: quando('olha'),        // quando entra. A anterior sai sozinha. Em ordem crescente
  transicao: 'espelho',      // corte | zoom | flash | desliza | sobe | chicote | gira | iris | espelho | queda
  fundo: 'grade',            // liso | brilho | vinheta | grade | pontos | listras | papel | sol
  cor: '#E5341D',            // fundo só desta cena. Texto, destaque e legenda se ajustam sozinhos para dar leitura
  lugar: 'centro',           // centro | cima | baixo
  espaco: 44,                // distância entre as peças
  zoom: .045,                // quanto a câmera empurra durante a cena. .12 = dramático, 0 = parada
  legenda: false,            // esconde a legenda só aqui (use quando o texto grande já é a fala)
  cresce: false,             // não aumenta as peças quando sobra espaço
  base: 'midia/rua.mp4',     // vídeo de fundo só desta cena. Ou { arquivo, inicio: 3 }
  cobre: true,               // com base geral: esta cena tapa a gravação
  som: 'whoosh',             // troca o som da transição. false tira
  pecas: [ ... ] }
```

## Em toda peça

| Campo | O que faz |
|---|---|
| `em` | quando entra. Sem isso, entra com a cena, uma depois da outra |
| `sai` | quando some (o lugar dela continua reservado) |
| `entra` | `sobe` `desce` `pula` `zoom` `lado` `vira` `espelho` `mascara` `seco` |
| `jaNaTela: true` | já está parada e pronta quando a cena abre. A 1ª peça do vídeo já nasce entrando: deixe sem `em` para o primeiro quadro não ficar vazio |
| `x`, `y` | tira da coluna: `x` é o centro, `y` é o topo. A coluna fica no meio e muda de altura, então confira nas provas se não bateu |
| `som` | outro efeito, ou `false` |
| `sobre: true` | avisa o revisor que é para ficar por cima de outra |

Em textos, `*palavra*` ganha a cor de destaque e `\n` quebra a linha.

## Que peça usar

| A fala... | Peça |
|---|---|
| é uma frase de efeito | `K.texto` |
| tem número | `K.numero`, `K.anel` (porcentagem) |
| compara | `K.barras`, `K.versus`, `K.fila` |
| mostra subida ou queda | `K.grafico` |
| lista passos, dicas, erros | `K.lista` |
| apresenta uma coisa | `K.cartao`, `K.icone` |
| mostra app, código, comando | `K.janela` |
| é diálogo, pergunta, objeção | `K.conversa` |
| tem foto, print ou vídeo | `K.midia` |
| dá um veredito | `K.carimbo` |
| aponta para algo | `K.anotar` |
| fala de edição | `K.timeline` |
| marca capítulo | `K.selo` |
| pede ação | `K.cta` |
| é uma metáfora só sua | `K.livre` |

## As peças

```js
K.texto({ texto: 'O problema é o *ritmo*', tamanho: 150, anima: 'palavra', estilo: 'cheio', fonte: 'anton', maiusculas: false, alinhar: 'esquerda', passo: .07 })
//   anima:  palavra | letra | impacto | maquina | decifra | fala (cada palavra entra quando é dita)
//   estilo: cheio | contorno | degrade | fita (tarja atrás)

K.numero({ de: 0, ate: 1500, prefixo: 'R$ ', sufixo: '', casas: 0, dur: 1.3, rotulo: 'por mês', tamanho: 230 })
K.anel({ valor: 70, sufixo: '%', max: 100, rotulo: 'sai no começo', dur: 1 })

K.cartao({ icone: 'tesoura', titulo: 'Corte seco', sub: 'sem transição', selo: 'DICA 1', destaque: true, imagem: 'midia/eu.jpg' })
K.fila({ itens: [{ icone: 'x', titulo: 'Antes', ruim: true, em }, { icone: 'check', titulo: 'Depois', destaque: true, em }] })   // 2 ou 3
K.versus({ a: { icone, titulo, ruim: true }, b: { icone, titulo, destaque: true }, ou: 'x', bEm: quando('depois') })

K.lista({ titulo: 'Três cortes', numerada: true, itens: [{ texto: 'Tira o silêncio', em, icone, ruim: false, risca: 6.2 }] })     // até 5, textos curtos
K.barras({ titulo: '', itens: [{ nome: 'Antes', valor: 12, texto: '12 s' }, { nome: 'Depois', valor: 30, texto: '30 s', destaque: true, em }], max: 40, dur: .8 })
K.grafico({ rotulo: 'views por semana', pontos: [3, 5, 4, 9, 30], eixo: ['sem 1', 'sem 5'], valor: '10x', dur: 1.5 })

K.janela({ tipo: 'terminal', titulo: 'meu-projeto', linhas: [{ texto: 'instalar', em, digita: true }, { texto: 'pronto', em, ok: true }, { texto: 'erro', em, ruim: true }] })   // terminal | codigo | site
K.conversa({ itens: [{ quem: 'eu', texto: 'Quanto custa?', em }, { quem: 'outro', nome: 'Ana', texto: 'É grátis', em }] })

K.midia({ arquivo: 'midia/foto.jpg', formato: 'cartao', zoom: [1, 1.12], foco: [50, 30], legenda: '', inicio: 0, altura: 620, w: 860 })
//   formato: cheio (tela toda) | cartao | foto (polaroide) | celular | circulo.   .mp4 toca mudo e repete (repete: false para parar no fim)

K.icone({ icone: 'olho', tamanho: 320, rotulo: 'olha isso', cor: '#fff' })
K.selo({ texto: 'passo 1', icone: 'raio', cheio: true, tamanho: 46 })
K.carimbo({ texto: 'aprovado', ruim: false, giro: -7, tamanho: 104 })
K.anotar({ tipo: 'circulo', x: 540, y: 700, w: 420, h: 200, traco: 13 })       // circulo | seta | linha | x. Sempre com x e y

K.timeline({ rotulo: 'a tua timeline', clipes: [5, 2, 4, 2, 6], vazio: [1, 3], cortaEm: quando('corta'), dur: 4 })   // os vazios somem em cortaEm

K.cta({ palavra: 'ESPELHO', titulo: 'Comenta', sub: 'que eu te mando o guia', digitaEm: quando('espelho') })
K.cta({ seguir: true, toqueEm: quando('segue') })                              // nome, arroba e foto vêm de "kagami perfil"
```

**Ícones:** play pausa tesoura olho espelho relogio onda texto camera musica raio fogo check x alvo estrela coracao chat celular laptop codigo robo dinheiro grafico usuario lampada cadeado presente foguete mundo casa loja seta sobe desce sino lupa escudo documento download camadas. Também vale emoji, sigla curta ou `midia/logo.png`.

## `K.livre`: o momento que ninguém esquece

```js
K.livre({
  html: id => `<div id="${id}bola" style="width:300px;height:300px;border-radius:50%;background:var(--ds)"></div>`,
  anima: (t, id, em) => {
    const x = mola(t, em, .5);                                // 0 → 1 com quique
    css($(id + 'bola'), { transform: `scale(${x}) translateY(${Math.sin(t * 3) * 20}px)` });
  },
  sons: em => [[em, 'impacto', 0]],                           // [segundo, som, dB]
})
```

- **Tamanho:** desenhe com até 900 de largura e 900 de altura. A cena cresce ou encolhe tudo para caber; se mudar o tamanho não muda nada na tela, ponha `cresce: false` na cena.
- **Entrada:** ela aparece seca em `em`, e o movimento é teu. Quer uma entrada pronta? `entra: 'pula'`.
- **Desenho:** SVG é o melhor caminho. Crie funções fora do `KAGAMI({...})` e use a mesma em várias cenas, mudando um parâmetro: é assim que um personagem muda de expressão. Veja a chaleira em `exemplos/cafe/cenas.js`.
- **Trocar uma coisa por outra no mesmo lugar:** ponha as duas na mesma `K.livre`, com `position:absolute`, e cruze as opacidades. Com `sai`, o lugar da primeira continua reservado.

**Tudo em função de `t`.** Nada de `setTimeout`, `transition`, `@keyframes` ou `Math.random()`: cada quadro é desenhado sozinho e fora de ordem.

| Função | Para quê |
|---|---|
| `P(t, a, d)` | progresso de 0 a 1, de `a` até `a + d` |
| `eOut eIn eIO eX eB` | curvas (suave no fim, no começo, nos dois, explosiva, com quique) |
| `mola(t, a, d)` | entrada com quique |
| `mistura(a, b, k)` | valor entre `a` e `b` |
| `acaso(n, m)` | aleatório que sai igual em todo quadro |
| `css(el, {...})`, `$(id)` | mexer no elemento |
| `digita(txt, t, a, d)`, `num(n, casas)`, `icone(nome, tam)` | texto digitado, número formatado, ícone |

**Cores:** `var(--ds)` destaque, `--ds2` claro, `--ds3` escuro, `--tx` texto, `--f1` e `--f2` fundo, `--sup` cartão, `--ap` apoio, `--sobre` texto em cima do destaque. Com transparência: `rgba(var(--dsR), .4)`, `rgba(var(--txR), .2)`. **Fontes:** `var(--ft)` título, `var(--fx)` texto. **Classes prontas:** `cart`, `cart forte`, `tit`, `sub`, `dig`, `txt`, `rot`.

## Sons

`popP popM popG bolha` entradas · `whoosh whooshSuave whooshForte transicao reverso swipe` movimento · `flash espelho brilho` luz · `impacto impactoForte impactoGrave subgrave` peso · `subida subidaLonga` tensão · `tique barra relogio` contagem · `digitar digitarCurto clique toque` tela · `sucesso fanfarra erro erroLeve` resultado · `decifrar falha` digital · `enviada recebida` mensagem · `caneta tesoura papel camera moeda registradora` objetos. Também vale um arquivo da pasta: `som: 'midia/gato.wav'`.

Regra de ouro: o som cai **no** movimento, e quando tudo faz barulho nada tem peso. Deixe o `impactoGrave` para um momento só.
