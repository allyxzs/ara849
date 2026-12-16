# ARA 849 · Colorização Histórica

![demo](assets/demo.gif)

![logo](assets/logo.svg)

**Preto e branco ganhando cor fiel — com a justificativa de cada cor.**

O ARA 849 é um agente local e privado de colorização histórica. Você descreve
a foto P&B por regiões (nome, tom de cinza, categoria — pele, céu, roupa,
madeira…) e escolhe a época; ele devolve cada região colorida com a **paleta
da época** (1900, 1920, 1940 ou 1960), ajustada para preservar exatamente a
**luminância original** — o cinza manda no claro/escuro, a época manda no
matiz. Cada cor vem com justificativa histórica e nível de confiança, porque
colorização é interpretação, não recuperação. TypeScript no Node 22+, zero
dependências.

## O que ele faz

- **4 paletas de época** com 10 categorias cada: corantes naturais de 1900,
  Art Déco de 1920, austeridade utilitária de 1940, cor industrial de 1960.
- **Fidelidade de luminância**: a cor final tem a mesma luminância do cinza
  original (fidelidade medida e reportada, tipicamente > 99/100).
- **Confiança por região**: céu e vegetação são previsíveis; roupa é o
  palpite mais fraco — e ele avisa isso explicitamente.
- **Justificativa histórica** de cada cor ("tecido utilitário
  azul-acinzentado do racionamento", "cromo brilhante de eletrodoméstico"…).
- **Antes/depois em SVG** procedural e determinístico.

## Exemplo (saída real da demo)

```text
$ ./bin/ara849 demo
ARA 849 · Colorização Histórica — Retrato de família na varanda (1942)
paleta da época de 1940 · 10 regiões

 região              cinza  cor       conf.  justificativa
 céu da tarde         196  #a5cae5   76%  céu sóbrio, filmes de guerra
 parede da casa       168  #b1a893   74%  concreto e pedra sem pintura nova
 telhado e porta       96  #835a34   72%  madeira reaproveitada, pouco verniz
 árvore do quintal     88  #406335   84%  verde de horta e quintal produtivo
 chão de terra        128  #a37b4d   78%  terra de quintal e estrada
 rosto da mãe         158  #d0946a   82%  pele sem cosmético, trabalho ao sol
 vestido da mãe        74  #444a5c   52%  tecido utilitário azul-acinzentado do racionamento
 camisa do pai        214  #ded6c1   48%  algodão de lençol e camisa de domingo
 tanque d'água        110  #4c7685   80%  água de tanque e rio
 bicicleta             66  #404245   61%  metal escasso, fosco e remendado

confiança média 74.2% · fidelidade de luminância 99.6/100
```

![print do álbum de família](assets/print.png)

![gráfico de confiança](assets/grafico.svg)

## Como rodar

Requer Node 22+ (type stripping nativo). Sem dependências: nada é baixado.

```sh
./bin/ara849 demo                                            # retrato de 1942
./bin/ara849 colorizar exemplo/foto-demo.json --svg antes-depois.svg
./bin/ara849 grafico assets/grafico.svg                      # determinístico
./bin/ara849 serve                                           # http://127.0.0.1:8490
make test                                                    # testes
make check                                                   # testes + gráfico byte a byte
```

O JSON da foto aceita `titulo`, `ano`, `epoca` (`1900`/`1920`/`1940`/`1960`)
e `regioes[]` com `nome`, `cinza` (0–255), `categoria` (`pele`, `ceu`,
`vegetacao`, `roupa`, `madeira`, `pedra`, `metal`, `tecido-claro`, `terra`,
`agua`) e `areaPct`. Veja `exemplo/foto-demo.json`.

## Interface web — álbum de família

`./bin/ara849 serve` abre o álbum em `127.0.0.1:8490`: página de papel
cartão com as fotos presas por **cantoneiras**, legendas manuscritas, abas de
época para ver a mesma foto com outra paleta e as notas de justificativa de
cada cor.

## API local

| Rota | Método | O que devolve |
|---|---|---|
| `/api/health` | GET | `{"ok":true,"agente":"ara849","porta":8490,...}` |
| `/api/demo` | GET | retrato de 1942 colorizado + SVG antes/depois |
| `/api/colorizar` | POST | corpo = JSON da foto → mesmo formato |

## Testes

```sh
node --test tests/*.test.ts
```

9 testes cobrindo preservação de luminância, demo fixa, confiança
roupa < céu, paletas distintas por época, determinismo do antes/depois e do
gráfico, validação e as rotas do servidor.

## Privacidade

Tudo roda na sua máquina: o servidor escuta só em `127.0.0.1:8490`, sem rede
externa, sem CDN, sem telemetria e sem dependências. As fotos da família não
vão para nuvem nenhuma.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
