# Gravação da pessoa

Celular na vertical, rosto e voz. É o caminho de mais resultado para quem está começando: gente confia em gente.

## Passos
```
kagami novo kagami/<nome>
kagami cortar "<gravação>" kagami/<nome>      # sai base.mp4 + voz.wav, sem silêncio e sincronizados
kagami palavras kagami/<nome> --dica "nomes difíceis, marcas"
```
- Avisou ruído de fundo? Rode `cortar` de novo com `--limpar`.
- Ficou corrido? `--folga 0.12`. Quer mais seco? `--folga 0.03`.
- `PARECE ERRO DE GRAVACAO`: frase que ela recomeçou. Leia a fala, confirme que a primeira tentativa é o erro e rode `kagami tirar kagami/<nome> 3.2-5.8` (aceita vários trechos, e já refaz as palavras).
- Gaguejo ou "ééé" que sobrou: ache o tempo em `palavras.json` e use `tirar` também.

Áudio sem vídeo: igual, mas sai só `voz.wav`. Siga como um vídeo normal, sem `base`.

## cenas.js com `base`
```js
KAGAMI({
  base: 'base.mp4',
  destaques: ['três horas', 'ritmo'],
  zooms: [
    { de: quando('só que'), ate: quando('o segredo'), escala: 1.2 },            // corte de zoom
    { de: quando('comenta'), escala: 1.2, suave: 1.5 },                          // aproxima devagar
  ],
  cenas: [
    { de: 0, lugar: 'cima', pecas: [ K.selo({ texto: 'erro nº 1', cheio: true }) ] },   // por cima da gravação
    { de: quando('olha a timeline'), cobre: true, transicao: 'chicote', pecas: [ K.timeline({ ... }) ] },   // tapa a gravação
    { de: quando('por isso'), pecas: [] },                                       // volta para a pessoa, sem nada
  ],
});
```

## Como editar bem
- **Primeiro segundo:** o rosto já falando, com o texto do gancho na tela. Sem respirar antes.
- **Zoom troca quando a frase troca.** Aberto, fechado, aberto. Entre 1.12 e 1.25. Esconde os cortes e dá energia.
- **Nunca tape olhos e boca.** Peça em cima da cabeça (`lugar: 'cima'`) e legenda abaixo do queixo (`"y": 1400`, confira na folha). Olhe na folha onde está o rosto e ajuste `foco: [x%, y%]` do zoom.
- **Saia do rosto quando a fala citar algo que dá para ver:** cena com `cobre: true`, de 2 a 5 s, e volte. Um terço do vídeo é uma boa medida.
- **O pedido final é com o rosto.**
- Legenda `contorno` ou `caixa`: precisam ler em cima de qualquer fundo.

A gravação ficou ruim demais (escura, áudio estourado)? Diga com carinho e dê 3 dicas: janela na frente, celular na altura dos olhos, um palmo e meio de distância.
