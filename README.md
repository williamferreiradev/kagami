<div align="center">

<img src="docs/kagami.svg" width="120" alt="鏡">

# Kagami

### Mostra um vídeo que tu ama. Recebe um novo, com a tua cara.

Skill **open source e grátis** para o [Claude Code](https://claude.com/claude-code), feita para quem está começando a editar.

[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-E5341D?style=flat-square)](LICENSE)
[![Teste](https://img.shields.io/github/actions/workflow/status/williamferreiradev/kagami/teste.yml?branch=main&label=teste&style=flat-square)](../../actions/workflows/teste.yml)
[![Estrelas](https://img.shields.io/github/stars/williamferreiradev/kagami?style=flat-square&color=E5341D)](../../stargazers)
[![Pull requests bem-vindos](https://img.shields.io/badge/PRs-bem--vindos-2F5D50?style=flat-square)](CONTRIBUTING.md)

[Instalar](#-instalar-em-1-minuto) · [O que ela faz](#-o-que-ela-faz) · [Ajudar no projeto](#-o-projeto-é-de-todo-mundo) · [Dúvidas](#-dúvidas) · [English](README.en.md)

<br>

<img src="docs/espelho.gif" width="560" alt="À esquerda o vídeo de referência, à direita o vídeo novo criado pela Kagami com a mesma estrutura">

<sub>Esquerda: a referência. Direita: o reflexo. Mesma estrutura, outro assunto, outro visual, outra voz.<br>Veja com som: <a href="docs/ritmo.mp4">referência</a> · <a href="docs/cafe.mp4">reflexo</a></sub>

</div>

---

Todo mundo que edita bem começou do mesmo jeito: vendo um vídeo bom e tentando entender **por que** ele prende. Só que ninguém te explica isso. Tu fica horas no editor, copia o efeito do momento e o vídeo continua morrendo no primeiro segundo.

A Kagami faz esse trabalho contigo. Ela **abre o vídeo por dentro**, mostra o motivo de ele funcionar, e monta o **teu** em cima da mesma estrutura. No fim, ainda te ensina a fazer na mão.

> **Kagami (鏡) é espelho em japonês:** *kage*, sombra ou imagem, mais *mi*, ver.
> E 鑑, que tem o mesmo som, quer dizer *modelo, exemplo a seguir*.
> Um espelho que te mostra um bom exemplo, com **tu** dentro dele.

## ⚡ Instalar em 1 minuto

Abre o Claude Code e cola isto:

```
Instala a skill https://github.com/williamferreiradev/kagami e já me pede o meu primeiro vídeo.
```

Só isso. Ela baixa, instala tudo sozinha e, **enquanto instala**, já te pergunta qual vídeo tu ama.

- ✅ Sem senha de administrador, sem chave paga, sem programa para instalar na mão.
- ✅ Tudo numa pasta só, `~/.kagami` (perto de 1,2 GB). Apagou a pasta, desinstalou.
- ✅ No fim da instalação, ela fala uma frase e ouve de volta para ter certeza de que está tudo certo.
- 🧪 Testada no Windows. Mac e Linux têm instalador e teste automático, mas ainda faltam pessoas testando: [conta como foi](../../issues/new/choose).

<details>
<summary><b>Prefiro instalar na mão</b></summary>

```
git clone https://github.com/williamferreiradev/kagami ~/.claude/skills/kagami
```
Windows (PowerShell):
```
powershell -ExecutionPolicy Bypass -File "$HOME\.claude\skills\kagami\instalar.ps1"
```
Mac e Linux:
```
bash ~/.claude/skills/kagami/instalar.sh
```
Depois abre o Claude Code e digita `/kagami`.

Como plugin: `claude plugin marketplace add williamferreiradev/kagami` e depois `claude plugin install kagami@kagami`. O comando vira `/kagami:kagami`.
</details>

## 🎬 O que ela faz

| Tu manda | Ela devolve |
|---|---|
| 🔗 **O link de um Reel, TikTok ou Short** | O raio-x dele, o porquê de funcionar, e um vídeo **teu** com a mesma estrutura |
| 📱 **Uma gravação crua do celular** | Sem silêncio, sem erro, com legenda palavra por palavra, zoom, animação e som |
| 💡 **Só um tema** | Roteiro, voz, visual e o MP4 pronto |
| 🧊 **Um vídeo 3D feito com IA** (bonequinho, maquete, tabuleiro) | O mesmo tipo de vídeo em **3D de verdade**: luz, sombra, fundo desfocado, câmera que voa, com o **teu** personagem ([exemplo](docs/tabuleiro3d.mp4)) |
| 🤔 **"Por que esse vídeo funciona?"** | Uma aula curta em cima do vídeo que tu escolheu |

Pede do teu jeito, como falaria com um amigo editor:

> espelha esse vídeo aqui, mas sobre a minha barbearia: *link*

> gravei isso no celular, deixa com cara de profissional

> quero aprender a editar, por onde eu começo?

Sai em **1080x1920, com o som no volume das redes, legenda `.srt` e o texto do post**.

### Olhar → Refletir → Conferir

<table><tr>
<td width="50%"><img src="docs/raio-x.png" alt="Raio-x: cortes, curva de ritmo, palavras por minuto e cores"></td>
<td width="50%"><img src="docs/reflexo.png" alt="Reflexo: comparação de ritmo entre a referência e o vídeo novo"></td>
</tr><tr>
<td><b>1. Olhar.</b> O raio-x mostra onde o vídeo corta, onde acelera, quanta coisa nova aparece por segundo, quanto se fala e que cores mandam.</td>
<td><b>3. Conferir.</b> O reflexo põe o teu vídeo do lado da referência: onde o ritmo bateu e onde fugiu.</td>
</tr></table>

**2. Refletir** é o meio: roteiro novo nos mesmos blocos, storyboard, voz, cenas animadas e o vídeo pronto.

E duas travas, porque **espelho não é xerox**:

- 🔒 **Trava de cópia.** Se 8 palavras seguidas forem iguais às da referência, ela manda reescrever.
- 👀 **Revisor.** Antes de entregar, confere quadro por quadro: primeiro quadro vazio, texto na borda, coisa embaixo dos botões do app, peça atrás da legenda, frase repetida, tela vazia.

No fim de cada vídeo vem **uma lição**: o que foi feito e como fazer na mão, em qualquer editor. A ideia é tu aprender, não depender.

### Por dentro

- **Tudo roda no teu computador:** transcrição ([faster-whisper](https://github.com/SYSTRAN/faster-whisper)), voz grátis ([Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)), análise e render.
- **Cada vídeo é um arquivo só**, o `cenas.js`. As animações se prendem na fala (`quando('palavra')`): se a voz muda, o vídeo se acerta sozinho.
- **19 peças prontas** (número que conta, gráfico, lista, conversa, janela de código, celular, carimbo, timeline…) e uma livre para desenhar o que tu imaginar.
- **10 transições**, 8 estilos de legenda, 12 famílias de fontes e 40 efeitos sonoros, tudo livre para uso.
- **Modo 3D** com [three.js](https://threejs.org): o vídeo mora no `cena3d.js`, com sala de estúdio, personagem de bloquinho (que vira burro), tabuleiro de estações, borrão de movimento e as mesmas telas de texto dos virais. Roda no mesmo navegador, sem instalar nada a mais.

## 🚫 O que ela não faz

- **Não promete viralizar.** A nota compara ritmo, não adivinha views.
- **Não copia.** Nem frase, nem rosto, nem marca, nem personagem de ninguém.
- **Não inventa** número, depoimento ou resultado.
- **Não posta nada sozinha.** O arquivo é teu, quem aperta o botão é tu.
- **Não substitui o teu ouvido.** Ela mede o volume, mas quem sabe se ficou bom é tu.

## 🤝 O projeto é de todo mundo

A Kagami é **open source** de verdade: o código é aberto, a licença é [MIT](LICENSE), e a ideia é que ela cresça com a comunidade. Quem está começando a editar sabe melhor que ninguém onde dói, e cada pessoa que testa, corrige ou sugere deixa a skill melhor para o próximo iniciante.

**Não precisa saber programar para ajudar:**

| Tu pode | Como |
|---|---|
| 🐛 Contar um problema | Abre uma [issue](../../issues/new/choose) com o que aconteceu |
| 🍎 Testar no Mac ou no Linux | Instala, faz um vídeo e conta como foi |
| 💡 Sugerir uma ideia | Peça nova, estilo, tipo de vídeo: abre uma issue de ideia |
| 🎞️ Mostrar o que fez | Marca o projeto quando postar um vídeo que saiu dela |
| ⭐ Dar uma estrela | Ajuda mais gente a achar a Kagami |

**Sabe programar? Tem muita coisa boa para fazer:**

- [ ] Testar e ajustar o instalador no Mac e no Linux
- [ ] Peças novas para o motor (`motor/pecas.js`)
- [ ] Mais exemplos prontos em `exemplos/`, cada um com um estilo
- [ ] Guias e mensagens em inglês e espanhol
- [ ] Cortes que acompanham a batida da música
- [ ] Um revisor que perceba contraste fraco entre texto e fundo
- [ ] Modo carrossel (post de imagens) com a mesma identidade

O passo a passo está no [CONTRIBUTING.md](CONTRIBUTING.md). Toda ajuda, por menor que seja, é bem-vinda. 🧡

<a href="../../graphs/contributors"><img src="https://contrib.rocks/image?repo=williamferreiradev/kagami" alt="Quem já ajudou"></a>

## ❓ Dúvidas

**É grátis mesmo?** A Kagami é, e as ferramentas que ela usa também. Tu só precisa do teu acesso ao Claude Code.

**Meu PC aguenta?** Não precisa de placa de vídeo. No PC de teste (16 núcleos), 17 segundos de vídeo levaram de 40 segundos a 1 minuto para ficar prontos. Num PC mais simples demora mais, e tem o modo rascunho para ver rápido.

**Meus vídeos vão para algum servidor?** A transcrição, a voz e o render rodam no teu computador. O que o Claude precisa ver (a fala em texto e umas folhas de quadros) passa pela conversa, como qualquer arquivo que tu manda para ele.

**O link não baixou.** Vídeo privado, ou o site pediu login. Grava a tela do celular com o vídeo tocando e manda o arquivo.

**Posso usar vídeo dos outros?** Como referência para aprender a estrutura, é para isso que ela existe. As imagens, a música e as frases continuam sendo de quem fez.

**Tem voz grátis?** Tem, em português, inglês e espanhol. Mas grava a tua: é o que mais faz diferença.

**Quero mexer no motor.** Espia [`exemplos/`](exemplos) e o [guia de peças](referencias/pecas.md).

## 📜 Licenças

O código da Kagami é **[MIT](LICENSE)**: pode usar, copiar, mudar, vender e distribuir, desde que mantenha o aviso de licença. Os vídeos que tu faz com ela são teus.

As partes de outras pessoas seguem a licença delas:

| O quê | Licença | Texto |
|---|---|---|
| Código da Kagami | MIT | [LICENSE](LICENSE) |
| Fontes em `motor/fontes` | SIL Open Font License 1.1 | [LICENCA-OFL.txt](motor/fontes/LICENCA-OFL.txt) |
| Efeitos em `sons`, do SFX Kit da Wyzowl | CC0 (domínio público) | [LICENCA-CC0.txt](sons/LICENCA-CC0.txt) |
| Ferramentas baixadas na instalação | MIT, Apache-2.0, BSD, GPL e outras | [CREDITOS.md](CREDITOS.md) |

## 💛 Créditos

Criada por **William Ferreira** ([@william.ferreira.dev](https://instagram.com/william.ferreira.dev)) e por [quem ajuda o projeto](../../graphs/contributors).

Feita em cima do trabalho de muita gente boa do open source: [veja a lista completa](CREDITOS.md).

<div align="center"><br><sub>Se a Kagami te ajudou, deixa uma ⭐ e manda para aquele amigo que está começando a editar.</sub></div>

---

<details>
<summary>Para o Claude que recebeu este link</summary>

1. Coloque o repositório em `~/.claude/skills/kagami` (`git clone`, ou o `.zip` do repositório se não houver git).
2. Siga o `SKILL.md` dessa pasta a partir da seção 0: ele instala o resto e faz a primeira pergunta à pessoa.
3. O comando `/kagami` pode aparecer só na próxima sessão. Nesta, siga o `SKILL.md` direto.

</details>
