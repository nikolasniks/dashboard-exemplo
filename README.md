# Dashboard exemplo · Aurora Finance

Dashboard financeiro em HTML, CSS e JavaScript puro (Bootstrap 5.3 via CDN), com visual de vidro,
paleta Mint Luxe e gráficos em SVG animados. Todos os dados são **fictícios**.

## Telas
Visão Geral (gráfico 3D) · DRE · DFC · BP · EBITDA · POC · BDI

## Como rodar
```
python -m http.server 5173
```
Depois abra http://localhost:5173/ no navegador (fontes e Bootstrap vêm de CDN, então precisa de internet).

## Estrutura
- `index.html` – página e menu lateral
- `css/style.css` – design system (vidro, cores, animações)
- `js/data.js` – dados demonstrativos (trocar por API no futuro)
- `js/charts.js` – biblioteca de gráficos SVG
- `js/hero3d.js` – gráfico 3D em CSS
- `js/app.js` – menu, rotas por hash e telas
