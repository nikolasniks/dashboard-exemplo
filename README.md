# Dashboard exemplo · Aurora Finance

Dashboard financeiro feito em **HTML, CSS e JavaScript puro**, com visual de vidro (estilo Apple),
paleta **Mint Luxe**, um **gráfico 3D** na tela inicial e gráficos em **SVG animados**.
Todos os números são **fictícios** (demonstrativos).

**Ver online:** https://nikolasniks.github.io/dashboard-exemplo/ (funciona no celular e no PC, sem instalar nada)

> Ideia de evolução: começar como página HTML e, no futuro, virar app. Por isso os dados ficam isolados
> em um único arquivo e a lógica de gráficos não depende de nenhuma biblioteca externa.

---

## Sumário

1. [Telas](#1-telas)
2. [Como rodar](#2-como-rodar)
3. [Tecnologias](#3-tecnologias)
4. [Gráficos](#4-gráficos)
5. [Gráfico 3D (hero)](#5-gráfico-3d-hero)
6. [Cores e significado](#6-cores-e-significado)
7. [Menu lateral](#7-menu-lateral)
8. [Dados demonstrativos](#8-dados-demonstrativos)
9. [Celular e desempenho](#9-celular-e-desempenho)
10. [Estrutura de arquivos](#10-estrutura-de-arquivos)
11. [Como evoluir para app](#11-como-evoluir-para-app)

---

## 1. Telas

As telas são trocadas pelo endereço (`#/nome`), sem recarregar a página.

| Tela | Endereço | O que mostra |
|---|---|---|
| **Visão Geral** | `#/overview` | Gráfico 3D, 6 indicadores (KPIs) e um resumo de cada demonstrativo |
| **DRE** | `#/dre` | Da receita bruta ao lucro líquido, com análise vertical (AV%) e horizontal (AH%) |
| **DFC** | `#/dfc` | Fluxo de caixa: operacional, investimento e financiamento |
| **BP** | `#/bp` | Balanço patrimonial, liquidez e endividamento |
| **EBITDA** | `#/ebitda` | EBITDA mensal, margem contra a meta e por segmento |
| **POC** | `#/poc` | Percentual de conclusão das obras e receita reconhecida |
| **BDI** | `#/bdi` | Simulador de BDI e comparação com o praticado em cada obra |
| **Configurações** | `#/config` | Área reservada (ainda sem conteúdo) |

O seletor **Ano** (2024 / 2025) no topo recalcula todas as telas.

---

## 2. Como rodar

**Online (mais simples):** https://nikolasniks.github.io/dashboard-exemplo/ — publicado pelo GitHub Pages
a partir da branch `main`; cada `push` atualiza o site em 1 a 2 minutos.

**No seu computador:** não precisa instalar nada além do Python (ou qualquer servidor de arquivos estáticos).

```
python -m http.server 5173
```

Abra **http://localhost:5173/** no navegador.

**Testar no celular pela rede Wi-Fi** (celular e PC na mesma rede): suba o servidor aceitando conexões da rede,
descubra o IP do PC com `ipconfig` e abra `http://IP-DO-PC:5173/` no celular.

```
python -m http.server 5173 --bind 0.0.0.0
```

**Arquivo único:** [`dashboard-exemplo.html`](dashboard-exemplo.html) tem o CSS e o JavaScript embutidos, para
enviar por WhatsApp, e-mail ou Drive e abrir direto no navegador do celular (no iPhone, prefira o link online).

> As fontes e o Bootstrap vêm de CDN, então é preciso ter internet.
> Abrir o `index.html` com duplo clique também funciona, mas o servidor local é o caminho recomendado.

---

## 3. Tecnologias

| Tecnologia | Para que serve neste projeto |
|---|---|
| **HTML5** | Estrutura da página (menu lateral, topo e área de conteúdo) |
| **CSS3** | Vidro (`backdrop-filter`), gradientes, animações (`@keyframes`), **transformações 3D** (`perspective`, `rotateX`, `translateZ`) e responsividade |
| **JavaScript (ES6, sem framework)** | Rotas por hash, montagem das telas, animações, tooltips e cálculos |
| **SVG** | Todos os gráficos são desenhados como SVG gerado por JavaScript |
| **Bootstrap 5.3** (CDN) | Grade (`row`/`col`), dropdown do ano, tabelas, barras de progresso, sliders e as variáveis de cor (`--bs-primary`, `--bs-success`, `--bs-danger`…) |
| **Google Fonts** | *Inter* (textos) e *Space Grotesk* (números e títulos) |

**O que não foi usado de propósito:** bibliotecas de gráficos (Chart.js, D3…), frameworks (React, Vue…) e
ferramentas de build. Isso deixa o projeto leve e fácil de entender; os gráficos podem ser trocados por
uma biblioteca no futuro sem mexer nas telas.

### Recursos visuais

- **Vidro:** fundo translúcido, borda com degradê, brilho que acompanha o cursor e leve inclinação 3D nos cartões. O desfoque real (`backdrop-filter`) ficou só no menu em gaveta do celular, no dropdown e no tooltip, porque em muitos cartões ao mesmo tempo pesa demais.
- **Fundo "aurora":** manchas de cor que se movem devagar (gradientes, sem filtro de desfoque).
- **Animações de entrada:** cartões sobem em sequência, barras crescem, linhas se desenham, roscas e medidores varrem o arco e os números contam até o valor final.
- **Acessibilidade:** respeita a preferência do sistema por *menos movimento* (`prefers-reduced-motion`).

---

## 4. Gráficos

Todos ficam em [`js/charts.js`](js/charts.js) e são acessados por `Charts.nome(elemento, opções)`.
Eles se **redesenham sozinhos** quando o tamanho do cartão muda, **ocupam a altura disponível do cartão** (com altura mínima) e mostram **tooltip** ao passar o mouse ou, no celular, **ao tocar**.

| Gráfico | Função | Onde aparece | Como é usado |
|---|---|---|---|
| **Cascata** (waterfall) | `Charts.waterfall` | DRE, DFC, EBITDA, Visão Geral | Mostra como cada item aumenta (verde) ou reduz (vermelho) o resultado; subtotais em tom claro |
| **Barras** | `Charts.bars` | Visão Geral, DRE, DFC, BP, EBITDA, BDI | Agrupadas, **empilhadas** ou com **linha em eixo secundário** (ex.: margem %). Aceita faixa de referência |
| **Área / linhas** | `Charts.area` | DRE, POC | Linhas suaves com degradê; na **curva S** pinta de verde onde o realizado está acima do planejado e de vermelho onde está abaixo |
| **Rosca** (donut) | `Charts.donut` | Visão Geral, DRE, BP, POC, BDI | Composição (ativo, custos, backlog, preço de venda) com valor no centro |
| **Medidor** (gauge) | `Charts.gauge` | Visão Geral, DFC, BP, EBITDA, BDI | Meia-lua com ponteiro e marcador da meta; a cor muda conforme o desempenho |
| **Anel de progresso** | `Charts.ring` | POC | % de conclusão de cada obra, com marcador branco no % planejado |
| **Mini gráfico** (sparkline) | `Charts.spark` | Cartões de KPI | Tendência dentro de cada indicador |
| **Barras horizontais** | `Charts.hbars` | Visão Geral, EBITDA | Progresso por obra / EBITDA por segmento (usa `progress` do Bootstrap) |
| **Legenda** | `Charts.legend` | Roscas | Lista com cor, nome e valor |
| **Contador** | `Charts.countUp` | KPIs | Anima o número de 0 até o valor |

### Qual gráfico em qual demonstrativo

| Demonstrativo | Gráficos |
|---|---|
| **DRE** | Cascata do resultado · rosca "para onde vai cada R$ 100" · barras de lucro com linha de margem · linhas receita bruta × líquida · tabela AV%/AH% |
| **DFC** | Barras de variação de caixa + linha do saldo · cascata do saldo inicial ao final · barras empilhadas por atividade · medidor de conversão de caixa |
| **BP** | Barras empilhadas Ativo × Passivo+PL · rosca da composição do ativo · 3 medidores (liquidez corrente, endividamento, dívida líquida/EBITDA) · tabelas |
| **EBITDA** | Barras (verde/vermelho vs. orçado) com linha de margem · medidor contra a meta · cascata do lucro líquido ao EBITDA · barras horizontais por segmento |
| **POC** | Curva S (planejado × realizado) · rosca do backlog · anéis por obra · tabela da carteira |
| **BDI** | Simulador com sliders · medidor do BDI · rosca da composição do preço · barras por obra com faixa de referência |

### Como funcionam por dentro

- Cada função monta uma **string SVG** e coloca no elemento; o CSS faz a animação (`stroke-dashoffset` para linhas, `scaleY` para barras, `stroke-dasharray` para roscas e medidores).
- Linhas suaves usam **interpolação monotônica cúbica**, que não "estoura" além dos valores reais.
- Os eixos usam uma escala "bonita" (`niceScale`) que arredonda para números fáceis de ler.
- O tooltip é único para a página: qualquer elemento com `data-tip` mostra seu conteúdo. Fica sempre dentro da tela; no toque, aparece ao tocar e some após alguns segundos ou ao tocar fora.

### Indicadores (setas e cores)

Os chips dos cartões e das tabelas seguem uma regra única: **seta e cor andam juntas**.

| Chip | Significado |
|---|---|
| Verde, seta para cima | Variação **favorável** |
| Vermelho, seta para baixo | Variação **desfavorável** |
| Azul | Neutro (só informativo; a seta segue o sinal da variação) |

Em itens em que subir é ruim (ex.: **passivo exigível**), o chip fica vermelho com a seta para baixo; o tooltip mostra a variação real (ex.: "+12,4% · Desfavorável").

### Exemplo de uso

```js
Charts.bars(document.querySelector('#meu-grafico'), {
  height: 280,
  labels: ['Jan', 'Fev', 'Mar'],
  series: [{ name: 'Lucro', data: [4.2, -1.1, 3.5], color: 'sign' }], // 'sign' = verde se ≥ 0, vermelho se < 0
  line: { name: 'Margem', data: [12, -3, 9], suffix: '%' }            // linha opcional em eixo secundário
});
```

---

## 5. Gráfico 3D (hero)

Está em [`js/hero3d.js`](js/hero3d.js) e usa **só CSS 3D** (sem WebGL nem Three.js).

- Cada barra é um **cubo** feito de 5 faces (`div`) posicionadas no espaço com `rotateX`, `rotateY` e `translateZ`.
- A **barra de vidro colorida** é o realizado; a **barra translúcida** atrás é o orçado.
  **Verde** = bateu o orçado · **vermelho** = ficou abaixo.
- Sem parede nem piso: ficam só os **números do eixo**, com **linhas guia tracejadas** flutuando atrás das barras, e a **linha do acumulado** do ano.
- O título e a explicação ficam **fora** do painel 3D, como cabeçalho normal.
- Os rótulos de valor e de mês são "placas" que ficam sempre de frente para quem olha.
- A vista é **fixa e reta** (sem girar), inclinada só o suficiente para o 3D ficar evidente. O gráfico cresce com a largura do cartão (até 1300 px).
  No celular (até 720 px) a vista é a mesma do desktop (barras finas); o piso vai de 600 a 640 px e a escala sobe até 1, sem salto em 720 px. Como a escala deixaria os textos miúdos, os **valores das barras, os meses e os números do eixo crescem** (cerca de 10 px aparentes, no máximo 1,75x) sem se sobreporem, mesmo em telas de 320 px.
- Ao passar o mouse (ou tocar) numa barra aparece o valor; os botões **Receita / EBITDA / Lucro líquido** trocam a métrica e as barras animam até a nova altura.
- **Animação leve:** a altura das barras é animada por `transform: translateZ() scale3d()` com transição CSS, que roda na placa de vídeo, em vez de recalcular a altura a cada quadro em JavaScript.

---

## 6. Cores e significado

Paleta base **Mint Luxe**:

| Cor | Código | Uso |
|---|---|---|
| Verde escuro | `#1B4332` | Fundo e sombras |
| Verde médio | `#52B788` | Destaques e item ativo do menu |
| Verde claro | `#95D5B2` | Detalhes, bordas e séries |
| Verde bem claro | `#D8F3DC` | Textos de destaque e brilhos |

Cores **semânticas** dos gráficos (têm significado fixo):

| Cor | Código | Significado |
|---|---|---|
| Verde vivo | `#3CF2A0` | **Positivo** (lucro, entrada de caixa, meta batida) |
| Coral | `#FF6B6B` | **Negativo** (prejuízo, saída, abaixo do orçado) |
| Âmbar | `#F4C95D` | **Atenção** (perto do limite, fora da faixa) |
| Azul-água | `#5CD6E0` | Neutro / complementar |

Para trocar a paleta, edite as variáveis no início de [`css/style.css`](css/style.css) e o objeto `C` no início de [`js/charts.js`](js/charts.js).

---

## 7. Menu lateral

- **Pílula de destaque** que desliza entre os itens com efeito elástico.
- **Recolhe** para uma barra só de ícones (com nome ao passar o mouse); o estado fica salvo no navegador. Só no computador (a partir de 992 px de largura).
  - **Ícones fixos:** logo, botão de recolher, lupa, ícones e pílula ficam no mesmo eixo, no centro da barra de 88 px, e **não se mexem durante a animação**. Recolher só fecha a "cortina" dos textos, que somem rápido enquanto a barra estreita (0,6 s); ao expandir, os textos voltam depois que a barra já abriu um pouco.
  - O logo e o botão deslizam para a nova posição (em vez de mudar de linha), e a pílula do item ativo acompanha a largura da barra.
  - Tocar na lupa do menu recolhido expande o menu.
- **Busca** no menu (atalho `Ctrl + K`), `Enter` abre o primeiro resultado.
- Painel **"Em destaque"** com alertas calculados dos dados (margem EBITDA, obra atrasada, liquidez). O menu não tem bloco de usuário no rodapé.
- Fica **fixo** na tela enquanto a página rola; em telas pequenas vira uma **gaveta** aberta por um botão (veja a seção 9).
- As barras de rolagem ficam **invisíveis** e só aparecem ao passar o mouse (ou ao rolar a página).

---

## 8. Dados demonstrativos

Ficam em [`js/data.js`](js/data.js) (valores em **R$ milhões**). São gerados de forma **determinística**:
o mesmo ano sempre produz os mesmos números.

- Encadeamento coerente: receita bruta → deduções → líquida → custos → lucro bruto → despesas → **EBITDA** → D&A → EBIT → financeiro → IR → **lucro líquido**.
- O **DFC** parte do EBITDA; o caixa final entra no **BP**, que fecha (Ativo = Passivo + PL).
- Dois meses "ruins" propositais (março e agosto) mostram os gráficos em vermelho.
- **POC:** `% POC = custo incorrido ÷ custo orçado`; receita reconhecida = contrato × % POC.
- **BDI** pela fórmula usual de obras públicas:

```
BDI = [ (1 + AC + S+R+G) × (1 + DF) × (1 + L) ÷ (1 − I) ] − 1
```
AC = administração central · S+R+G = seguro, risco e garantia · DF = despesas financeiras · L = lucro · I = impostos.

> A faixa de referência do BDI (22% a 28%) e todos os valores são **apenas ilustrativos**.

---

## 9. Celular e desempenho

Pensado para **iPhone 11 em diante** (largura de 320 px para cima) e **Android**, em pé ou deitado, e tablets.

- **Área segura:** respeita o notch e a barra inferior do iPhone (`viewport-fit=cover` e `env(safe-area-inset-*)`); a altura usa `dvh`, que acompanha a barra do navegador.
- **Menu em gaveta:** o modo recolhido não vale aqui (a gaveta sempre mostra ícones e nomes). Abre devagar, com os itens entrando em sequência; fecha ao tocar numa opção, tocar fora, apertar `Esc` ou deslizar para a esquerda. Com ele aberto, a página de trás não rola.
- **Toque:** alvos de pelo menos ~40 px, campos com 16 px (o iOS não dá zoom), efeitos de mouse que "grudavam" desligados e tooltips por toque.
- **Tabelas:** DRE e BP cabem na tela; a do POC (8 colunas) rola para o lado, com a primeira coluna fixa.
- **Desempenho:** sem `backdrop-filter` nos cartões, sem filtro de desfoque no fundo, brilho do menu por `transform`, efeito de mouse limitado a um quadro por vez (`requestAnimationFrame`) e barras 3D animadas na GPU. Em testes: troca de métrica de ~30 para ~57 quadros/s e rolagem sem travadas longas.
- **Respeita** `prefers-reduced-motion` (menos movimento).

**Compatibilidade:** testado em simulação de celular no Chromium (320 a 430 px, deitado 844×390 e tablet 768 px), não em aparelhos reais. Recursos que pedem iOS recente: `:has()` e `dvh` (iOS 15.4+) e `@property` (iOS 16.4+); em versões antigas os gráficos mantêm a altura mínima em vez de preencher o cartão e o brilho dos cartões pode ficar mais simples.

---

## 10. Estrutura de arquivos

```
dashboard-exemplo/
├── index.html              Página: menu lateral, topo e área de conteúdo
├── dashboard-exemplo.html  Mesma página em arquivo único (CSS e JS embutidos), para enviar e testar
├── css/
│   └── style.css           Design system: cores, vidro, animações, 3D e responsivo
└── js/
    ├── data.js             Dados demonstrativos e formatação pt-BR (Data, Fmt)
    ├── charts.js           Biblioteca de gráficos SVG (Charts)
    ├── hero3d.js           Gráfico 3D em CSS (Hero)
    └── app.js              Menu, rotas por hash e montagem de cada tela
```

Ordem de carregamento: `data.js` → `charts.js` → `hero3d.js` → `app.js`.

> O `dashboard-exemplo.html` é gerado a partir do `index.html` embutindo o CSS e os 4 scripts. Ao mudar qualquer arquivo, ele precisa ser gerado de novo para não ficar desatualizado.

---

## 11. Como evoluir para app

1. **Dados reais:** troque `Data.get(ano)` em `data.js` por uma chamada à sua API, mantendo o mesmo formato do objeto retornado.
2. **Novas telas:** adicione uma função em `views` no `app.js` (retorna `{ html, mount() }`) e um item em `NAV`.
3. **App instalável (PWA):** adicionar `manifest.json` e um *service worker* já permite instalar no celular/desktop.
4. **App nativo:** o front pode ser empacotado com Tauri/Electron (desktop) ou Capacitor (Android/iOS) sem reescrever.
5. **Próximos passos sugeridos:** tela de Configurações (metas, faixa de BDI), exportação para PDF/Excel, filtro por obra e modo claro.
