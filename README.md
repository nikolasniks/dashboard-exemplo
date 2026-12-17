# Dashboard exemplo · Aurora Finance

Dashboard financeiro feito em **HTML, CSS e JavaScript puro**, com visual de vidro (estilo Apple),
paleta **Mint Luxe**, um **gráfico 3D** na tela inicial e gráficos em **SVG animados**.
Todos os números são **fictícios** (demonstrativos).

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
9. [Estrutura de arquivos](#9-estrutura-de-arquivos)
10. [Como evoluir para app](#10-como-evoluir-para-app)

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

Não precisa instalar nada além do Python (ou qualquer servidor de arquivos estáticos).

```
python -m http.server 5173
```

Abra **http://localhost:5173/** no navegador.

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

- **Vidro:** fundo translúcido com desfoque, borda com degradê, brilho que acompanha o cursor e leve inclinação 3D nos cartões.
- **Fundo "aurora":** manchas de cor desfocadas que se movem devagar.
- **Animações de entrada:** cartões sobem em sequência, barras crescem, linhas se desenham, roscas e medidores varrem o arco e os números contam até o valor final.
- **Acessibilidade:** respeita a preferência do sistema por *menos movimento* (`prefers-reduced-motion`).

---

## 4. Gráficos

Todos ficam em [`js/charts.js`](js/charts.js) e são acessados por `Charts.nome(elemento, opções)`.
Eles se **redesenham sozinhos** quando a largura do cartão muda e mostram **tooltip** ao passar o mouse.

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
- O tooltip é único para a página: qualquer elemento com `data-tip` mostra seu conteúdo.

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
- Uma **parede de vidro** ao fundo mostra o acumulado do ano em linha.
- Os rótulos de valor e de mês são "placas" que ficam sempre de frente para quem olha.
- A vista é **fixa** em um ângulo que deixa o 3D evidente (sem girar).
- Ao passar o mouse numa barra aparece o valor; os botões **Receita / EBITDA / Lucro líquido** trocam a métrica e as barras animam até a nova altura.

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
- **Recolhe** para uma barra só de ícones (com nome ao passar o mouse); o estado fica salvo no navegador.
- **Busca** no menu (atalho `Ctrl + K`), `Enter` abre o primeiro resultado.
- Painel **"Em destaque"** com alertas calculados dos dados (margem EBITDA, obra atrasada, liquidez).
- Fica **fixo** na tela enquanto a página rola; em telas pequenas abre por um botão.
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

## 9. Estrutura de arquivos

```
dashboard-exemplo/
├── index.html          Página: menu lateral, topo e área de conteúdo
├── css/
│   └── style.css       Design system: cores, vidro, animações, 3D e responsivo
└── js/
    ├── data.js         Dados demonstrativos e formatação pt-BR (Data, Fmt)
    ├── charts.js       Biblioteca de gráficos SVG (Charts)
    ├── hero3d.js       Gráfico 3D em CSS (Hero)
    └── app.js          Menu, rotas por hash e montagem de cada tela
```

Ordem de carregamento: `data.js` → `charts.js` → `hero3d.js` → `app.js`.

---

## 10. Como evoluir para app

1. **Dados reais:** troque `Data.get(ano)` em `data.js` por uma chamada à sua API, mantendo o mesmo formato do objeto retornado.
2. **Novas telas:** adicione uma função em `views` no `app.js` (retorna `{ html, mount() }`) e um item em `NAV`.
3. **App instalável (PWA):** adicionar `manifest.json` e um *service worker* já permite instalar no celular/desktop.
4. **App nativo:** o front pode ser empacotado com Tauri/Electron (desktop) ou Capacitor (Android/iOS) sem reescrever.
5. **Próximos passos sugeridos:** tela de Configurações (metas, faixa de BDI), exportação para PDF/Excel, filtro por obra e modo claro.
