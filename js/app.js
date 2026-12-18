/* ==========================================================================
   Aurora Finance · app (menu, rotas por hash, views)
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const C = Charts.C;
  const pctCh = (cur, prev) => (cur - prev) / Math.abs(prev) * 100;
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* ---------- ícones ---------- */
  const ICON = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    dre: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    dfc: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    bp: '<path d="M12 3v18M6 21h12M4 7h16"/><path d="M4 7l-2.5 6a2.8 2.8 0 005 0zM20 7l-2.5 6a2.8 2.8 0 005 0z"/>',
    ebitda: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    poc: '<path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-6h6v6"/>',
    bdi: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M3 7l12-3v3"/><circle cx="16.5" cy="13.5" r="1"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.7c0-1 1.1-1.6 2.5-1.6s2.5.6 2.5 1.7-1 1.5-2.5 1.8-2.5.7-2.5 1.8 1.1 1.6 2.5 1.6 2.5-.6 2.5-1.6"/>',
    pie: '<path d="M12 3a9 9 0 109 9h-9z"/><path d="M15 3.5A9 9 0 0120.5 9H15z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"/>'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24">${ICON[n]}</svg>`;
  const arrow = '<path d="M12 19V5M5 12l7-7 7 7"/>';

  /* ---------- estado ---------- */
  const NAV = [
    { g: 'Principal' },
    { id: 'overview', label: 'Visão Geral', sub: 'Resumo 360°', icon: 'home' },
    { g: 'Demonstrativos' },
    { id: 'dre', label: 'DRE', sub: 'Resultado', icon: 'dre' },
    { id: 'dfc', label: 'DFC', sub: 'Fluxo de caixa', icon: 'dfc' },
    { id: 'bp', label: 'BP', sub: 'Balanço', icon: 'bp' },
    { id: 'ebitda', label: 'EBITDA', sub: 'Operacional', icon: 'ebitda' },
    { g: 'Obras' },
    { id: 'poc', label: 'POC', sub: '% de conclusão', icon: 'poc' },
    { id: 'bdi', label: 'BDI', sub: 'Simulador', icon: 'bdi', tag: 'NOVO' },
    { g: 'Sistema' },
    { id: 'config', label: 'Configurações', sub: '', icon: 'gear' }
  ];
  const TITLES = Object.fromEntries(NAV.filter(n => n.id).map(n => [n.id, n.label]));
  const FULL = { overview: 'Visão Geral', dre: 'DRE · Demonstração do Resultado', dfc: 'DFC · Fluxo de Caixa', bp: 'BP · Balanço Patrimonial', ebitda: 'EBITDA', poc: 'POC · Percentual de Conclusão', bdi: 'BDI · Bonificação e Despesas Indiretas', config: 'Configurações' };

  let ano = 2025, current = 'overview', pend = [], kid = 0;
  const META_EBITDA = 18.5;

  /* ==========================================================================
     MENU LATERAL
     ========================================================================== */
  const nav = $('#nav'), pill = $('#pill'), appEl = $('#app');
  let idx = 0;
  NAV.forEach(n => {
    if (n.g) { nav.insertAdjacentHTML('beforeend', `<div class="sb-group">${n.g}</div>`); return; }
    nav.insertAdjacentHTML('beforeend',
      `<a class="sb-item" href="#/${n.id}" data-id="${n.id}" data-label="${n.label}" data-search="${norm(n.label + ' ' + n.sub)}" style="--i:${idx++}">` +
      `${ic(n.icon)}<span class="lbl">${n.label}</span>${n.tag ? `<span class="tag">${n.tag}</span>` : ''}<span class="sub">${n.sub}</span></a>`);
  });
  nav.insertAdjacentHTML('beforeend', '<div class="sb-empty" id="sbEmpty">Nenhum item encontrado.</div>');

  function placePill(animate) {
    const it = $(`.sb-item[data-id="${current}"]`, nav);
    if (!it || it.classList.contains('hide')) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.height = it.offsetHeight + 'px';
    pill.style.transform = `translateY(${it.offsetTop}px)`;
    if (animate) { pill.classList.remove('squish'); void pill.offsetWidth; pill.classList.add('squish'); }
  }
  function syncPill(ms) {                       // acompanha o menu enquanto ele anima (recolher/expandir)
    pill.style.transition = 'right .6s cubic-bezier(.65, 0, .35, 1), opacity .3s';   // o translateY é recalculado a cada quadro
    const t0 = performance.now();
    const f = t => { placePill(false); if (t - t0 < ms) requestAnimationFrame(f); else pill.style.transition = ''; };
    requestAnimationFrame(f);
  }
  function setActive() {
    $$('.sb-item', nav).forEach(a => a.classList.toggle('active', a.dataset.id === current));
    placePill(true);
  }

  $('#sbToggle').addEventListener('click', () => {
    appEl.classList.toggle('collapsed');
    localStorage.setItem('aurora.sb', appEl.classList.contains('collapsed') ? '1' : '0');
    syncPill(800);
  });
  if (localStorage.getItem('aurora.sb') === '1') appEl.classList.add('collapsed');
  $('.sb-search').addEventListener('click', () => { if (appEl.classList.contains('collapsed') && matchMedia('(min-width: 992px)').matches) $('#sbToggle').click(); });   // tocar na lupa do menu recolhido expande
  $('#menuBtn').addEventListener('click', () => document.body.classList.add('sidebar-open'));
  $('#backdrop').addEventListener('click', () => document.body.classList.remove('sidebar-open'));
  nav.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
  addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('sidebar-open'); });
  { /* deslizar o menu para a esquerda fecha */
    let sx = null, sy = 0;
    const sb = $('#sidebar');
    sb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    sb.addEventListener('touchend', e => {
      if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx < -60 && dy < 40) document.body.classList.remove('sidebar-open'); sx = null;
    }, { passive: true });
  }

  /* busca no menu */
  const search = $('#sbSearch');
  function filterNav() {
    const q = norm(search.value.trim());
    let any = false;
    let group = null, groupHas = false;
    const flush = () => { if (group) group.classList.toggle('hide', !groupHas && !!q); };
    $$('.sb-group, .sb-item', nav).forEach(el => {
      if (el.classList.contains('sb-group')) { flush(); group = el; groupHas = false; el.style.display = ''; return; }
      const ok = !q || el.dataset.search.includes(q);
      el.classList.toggle('hide', !ok);
      if (ok) { any = true; groupHas = true; }
    });
    flush();
    $$('.sb-group', nav).forEach(gp => { gp.style.display = gp.classList.contains('hide') ? 'none' : ''; });
    $('#sbEmpty').style.display = any ? 'none' : 'block';
    placePill(false);
  }
  search.addEventListener('input', filterNav);
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const f = $('.sb-item:not(.hide)', nav); if (f) { location.hash = f.getAttribute('href'); search.value = ''; filterNav(); search.blur(); } }
    if (e.key === 'Escape') { search.value = ''; filterNav(); search.blur(); }
  });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (appEl.classList.contains('collapsed')) $('#sbToggle').click(); search.focus(); }
  });
  addEventListener('resize', () => placePill(false));

  /* destaques do menu */
  function renderSpot(d) {
    const worst = [...d.obras].sort((a, b) => a.desvio - b.desvio)[0];
    const lc = d.bp.ind.liqCorr, me = d.tot.mEbitda;
    const rows = [
      { c: me >= META_EBITDA ? 'pos' : 'warn', t: `Margem EBITDA ${Fmt.pct(me)}`, s: me >= META_EBITDA ? 'Acima da meta de ' + Fmt.pct(META_EBITDA) : 'Abaixo da meta de ' + Fmt.pct(META_EBITDA), go: 'ebitda' },
      { c: worst.status === 'ok' ? 'pos' : 'neg', t: `${worst.nome}`, s: worst.desvio < 0 ? `${Math.abs(worst.desvio)} p.p. atrás do planejado` : 'No ritmo planejado', go: 'poc' },
      { c: lc >= 1.2 ? 'pos' : 'warn', t: `Liquidez corrente ${Fmt.num(lc, 2)}`, s: lc >= 1.2 ? 'Folga de curto prazo' : 'Atenção ao curto prazo', go: 'bp' }
    ];
    $('#spot').innerHTML = '<h6>Em destaque</h6>' + rows.map(r => `<div class="spot ${r.c}" data-go="${r.go}"><i></i><div>${r.t}<small>${r.s}</small></div></div>`).join('');
  }

  /* ==========================================================================
     Pequenos construtores de HTML
     ========================================================================== */
  /* A seta acompanha a cor: verde = favorável (seta para cima), vermelho = desfavorável (seta para baixo).
     Itens em que subir é ruim (inv, ex.: passivo) ficam vermelhos com a seta para baixo; o movimento real
     (ex.: +12,4%) aparece no tooltip. Sem julgamento (neutro) a seta segue o sinal da variação. */
  function chip(delta, inv, suffix) {
    const flat = Math.abs(delta) < 0.05, good = inv ? delta <= 0 : delta >= 0, down = flat ? delta < 0 : !good;
    const col = good ? Charts.C.pos : Charts.C.neg, suf = suffix || '%';
    const tip = flat ? '' : ` data-tip="${Charts.tip('Variação', Charts.tipRow(col, 'Mudança', Fmt.signed(delta, 1) + suf) + Charts.tipRow(col, 'Efeito', good ? 'Favorável' : 'Desfavorável'))}"`;
    return `<span class="chip ${flat ? 'flat' : good ? 'up' : 'down'}"${tip}><svg class="${down ? 'rot' : ''}" viewBox="0 0 24 24">${arrow}</svg>${Fmt.num(Math.abs(delta), 1)}${suf}</span>`;
  }
  function kpi(o) {
    const id = 'sp' + (++kid);
    if (o.spark) pend.push(() => Charts.spark($('#' + id), { data: o.spark, color: o.sc || o.acc }));
    return `<div class="${o.col || 'col-sm-6 col-xl-3'}"><article class="glass kpi tilt rise ${o.go ? 'clickable' : ''}" style="--i:${o.i || 0};--acc:${o.acc}" ${o.go ? `data-go="${o.go}"` : ''}>` +
      `<div class="kpi-top"><span class="kpi-ic">${ic(o.icon)}</span><span class="kpi-lbl">${o.label}</span>${o.delta != null ? chip(o.delta, o.inv, o.dsuf) : ''}</div>` +
      `<div class="kpi-val"><span data-count="${o.value}" data-dec="${o.dec != null ? o.dec : 1}" data-pre="${o.pre || ''}" data-suf="${o.suf || ''}">0</span></div>` +
      `<div class="kpi-sub">${o.sub || ''}</div><div class="kpi-spark" id="${id}"></div></article></div>`;
  }
  const head = (eyebrow, title, desc, extra) => `<div class="page-head"><div><span class="eyebrow">${eyebrow}</span><h2>${title}</h2><p>${desc}</p></div><div>${extra || ''}</div></div>`;
  function card(o) {
    return `<div class="${o.col}"><section class="glass card-g tilt rise" style="--i:${o.i || 0}"><header><div><h3>${o.title}</h3><p>${o.sub || ''}</p></div>${o.right || ''}</header>${o.body}</section></div>`;
  }
  const go = id => `<a class="go" href="#/${id}">Abrir <svg class="ic" style="width:14px;height:14px" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>`;
  const keyRow = items => items.map(i => `<span class="key"><i style="background:${i[0]}"></i>${i[1]}</span>`).join('');
  const stColor = s => ({ ok: C.pos, warn: C.warn, bad: C.neg, pos: C.pos, neg: C.neg })[s];

  /* ==========================================================================
     VIEWS
     ========================================================================== */
  const views = {};

  /* ---------- VISÃO GERAL ---------- */
  views.overview = d => {
    const T = d.tot, P = d.prev.tot, m = d.m, bdi = Data.calcBdi(Data.BDI_BASE).bdi;
    const kpis =
      kpi({ i: 2, icon: 'coin', label: 'Receita líquida', value: T.rl, pre: 'R$ ', suf: ' mi', delta: pctCh(T.rl, P.rl), sub: 'vs. ' + (d.ano - 1), spark: m.rl, acc: C.violet, sc: C.pink2, col: 'col-md-6 col-xl-4', go: 'dre' }) +
      kpi({ i: 3, icon: 'ebitda', label: 'EBITDA', value: T.ebitda, pre: 'R$ ', suf: ' mi', delta: pctCh(T.ebitda, P.ebitda), sub: 'Margem ' + Fmt.pct(T.mEbitda), spark: m.ebitda, acc: C.info, col: 'col-md-6 col-xl-4', go: 'ebitda' }) +
      kpi({ i: 4, icon: 'target', label: 'Lucro líquido', value: T.ll, pre: 'R$ ', suf: ' mi', delta: pctCh(T.ll, P.ll), sub: 'Margem ' + Fmt.pct(T.mLiq), spark: m.ll, acc: C.pink, sc: C.pos, col: 'col-md-6 col-xl-4', go: 'dre' }) +
      kpi({ i: 5, icon: 'wallet', label: 'Caixa no fim do ano', value: d.dfc.saldoFim, pre: 'R$ ', suf: ' mi', delta: pctCh(d.dfc.saldoFim, d.dfc.saldoIni), sub: 'vs. início do ano', spark: d.dfc.saldo, acc: C.pos, col: 'col-md-6 col-xl-4', go: 'dfc' }) +
      kpi({ i: 6, icon: 'poc', label: '% POC médio', value: d.pocTot.pocMedio, suf: '%', delta: null, sub: 'Backlog ' + Fmt.mi(d.pocTot.backlog, 0), spark: d.sCurve.real, acc: C.violet, sc: C.info, col: 'col-md-6 col-xl-4', go: 'poc' }) +
      kpi({ i: 7, icon: 'bdi', label: 'BDI de referência', value: bdi, suf: '%', delta: null, sub: 'Faixa ' + d.bdiFaixa.join('–') + '%', spark: d.bdiObras.map(o => o.v), acc: C.pink2, col: 'col-md-6 col-xl-4', go: 'bdi' });

    const ativoItems = [
      { label: 'Caixa e equivalentes', value: d.bp.ac.caixa, color: C.pos }, { label: 'Contas a receber', value: d.bp.ac.receber, color: C.info },
      { label: 'Obras em andamento', value: d.bp.ac.obras, color: C.violet }, { label: 'Outros circulantes', value: d.bp.ac.outros, color: C.pink2 },
      { label: 'Imobilizado e intangível', value: d.bp.anc.imob + d.bp.anc.intang, color: C.pink }, { label: 'Realizável a longo prazo', value: d.bp.anc.rlp, color: C.warn }];

    const html = head('Painel executivo', 'Visão Geral ' + d.ano, 'Resultado, caixa, balanço e carteira de obras em um só lugar. Todos os números são demonstrativos.') +
      `<section class="glass hero rise" style="--i:1">
        <div class="hero-top">
          <div><span class="eyebrow">Gráfico 3D interativo</span><h2 id="heroTitle">Receita líquida mensal</h2><p>Barras: realizado vs. orçado · <span class="pos-t">verde</span> = acima do orçado · <span class="neg-t">vermelho</span> = abaixo</p><p class="hero-note">Linha: acumulado no ano · valores em R$ milhões</p></div>
          <div class="d-flex gap-2 align-items-center flex-wrap">
            <div class="seg" id="heroSeg"><span class="thumb"></span><button class="on" data-mode="receita">Receita</button><button data-mode="ebitda">EBITDA</button><button data-mode="ll">Lucro líquido</button></div>
          </div>
        </div>
        <div class="hero-scene" id="heroScene"></div>
        <div class="hero-stats" id="heroStats"></div>
      </section>
      <div class="row g-3">${kpis}</div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 2, title: 'DRE em cascata', sub: 'Da receita líquida ao lucro · R$ mi', right: go('dre'), body: '<div id="o-dre"></div>' })}
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 3, title: 'Variação de caixa mensal', sub: 'Verde entrou · vermelho saiu · R$ mi', right: go('dfc'), body: '<div id="o-dfc"></div>' })}
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 4, title: 'Composição do ativo', sub: 'Balanço patrimonial · R$ mi', right: go('bp'), body: '<div class="d-flex flex-wrap align-items-center gap-3 justify-content-center"><div id="o-bp"></div><div style="flex:1;min-width:170px">' + Charts.legend(ativoItems, v => Fmt.num(v, 1)) + '</div></div>' })}
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 5, title: 'EBITDA e margem', sub: 'Verde ≥ orçado · linha = margem %', right: go('ebitda'), body: '<div id="o-eb"></div>' })}
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 6, title: 'Obras · % de conclusão', sub: 'Custo incorrido ÷ custo orçado (POC)', right: go('poc'), body: Charts.hbars(d.obras.map(o => ({ label: o.nome, value: o.poc, max: 100, text: o.poc + '%', color: stColor(o.status), sub: o.status === 'ok' ? 'No ritmo' : `${Math.abs(o.desvio)} p.p. ${o.desvio < 0 ? 'atrás' : 'à frente'} do planejado` }))) })}
        ${card({ col: 'col-12 col-lg-6 col-xl-4', i: 7, title: 'BDI praticado', sub: 'Dentro da faixa de ' + d.bdiFaixa.join('–') + '% = verde', right: go('bdi'), body: '<div id="o-bdi"></div><p class="band-note text-center mt-2">Cálculo pela fórmula do acórdão do TCU (valores demonstrativos).</p>' })}
      </div>`;

    return {
      html, mount() {
        Charts.waterfall($('#o-dre'), { height: 230, bottom: 40, items: [
          { label: 'Receita Líquida', short: 'Receita', value: T.rl, total: true }, { label: 'Custos', short: 'Custos', value: -T.custos }, { label: 'Despesas', short: 'Desp.', value: -T.desp },
          { label: 'D&A, financeiro e IR', short: 'D&A / IR', value: -T.da + T.fin - T.ir }, { label: 'Lucro Líquido', short: 'Lucro', value: T.ll, total: true }] });
        Charts.bars($('#o-dfc'), { height: 230, labels: d.meses, series: [{ name: 'Variação líquida', data: d.dfc.net, color: 'sign' }] });
        Charts.donut($('#o-bp'), { size: 170, items: ativoItems, center: { big: Fmt.num(d.bp.ativo, 0), small: 'R$ mi' } });
        Charts.bars($('#o-eb'), { height: 230, labels: d.meses, series: [{ name: 'EBITDA', data: m.ebitda, colors: m.ebitda.map((v, i) => v >= m.orcEb[i] ? C.pos : C.neg) }], line: { name: 'Margem EBITDA', data: m.ebitda.map((v, i) => v / m.rl[i] * 100), suffix: '%', fmt: v => Fmt.pct(v), color: C.pink2 } });
        const b = Data.calcBdi(Data.BDI_BASE).bdi, inBand = b >= d.bdiFaixa[0] && b <= d.bdiFaixa[1];
        Charts.gauge($('#o-bdi'), { value: b, min: 15, max: 35, status: inBand ? 'pos' : b > d.bdiFaixa[1] ? 'warn' : 'neg', fmt: v => Fmt.pct(v), size: 250, label: 'Limite superior', target: d.bdiFaixa[1] });
        Hero.init($('#heroScene'), $('#heroStats'), d);
        const seg = $('#heroSeg');
        segInit(seg, mode => {
          Hero.setMode(mode);
          $('#heroTitle').textContent = { receita: 'Receita líquida mensal', ebitda: 'EBITDA mensal', ll: 'Lucro líquido mensal' }[mode];
        });
      }
    };
  };

  /* seletor segmentado com "thumb" deslizante */
  function segInit(seg, cb) {
    const th = $('.thumb', seg), btns = $$('button', seg);
    const move = () => { const b = $('button.on', seg); th.style.width = b.offsetWidth + 'px'; th.style.transform = `translateX(${b.offsetLeft}px)`; };
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.classList.toggle('on', x === b)); move(); cb(b.dataset.mode); }));
    requestAnimationFrame(move); addEventListener('resize', move);
  }

  /* ---------- DRE ---------- */
  views.dre = d => {
    const T = d.tot, P = d.prev.tot, m = d.m;
    const idx = Object.fromEntries(d.dre.map(l => [l.short, l.v]));
    const rows = d.dre.map((l, i) => {
      const pv = d.prev.dre[i].v, ah = pctCh(l.v, pv), good = ah >= 0, av = l.v / T.rl * 100;
      return `<tr class="${l.t === 'total' ? 'tot' : ''}"><td>${l.k}</td><td class="r ${l.v < 0 ? 'neg-t' : ''}">${Fmt.num(l.v, 1)}</td><td class="r text-secondary">${Fmt.num(av, 1)}%</td>` +
        `<td class="r text-secondary">${Fmt.num(pv, 1)}</td><td class="r"><span class="chip ${Math.abs(ah) < .05 ? 'flat' : good ? 'up' : 'down'}"><svg class="${ah < 0 ? 'rot' : ''}" viewBox="0 0 24 24">${arrow}</svg>${Fmt.num(Math.abs(ah), 1)}%</span></td></tr>`;
    }).join('');
    const split = [
      { label: 'Deduções e impostos', value: T.ded, color: C.warn }, { label: 'Custos das obras', value: T.custos, color: C.violet }, { label: 'Despesas operacionais', value: T.desp, color: C.pink },
      { label: 'Depreciação e amortização', value: T.da, color: C.indigo }, { label: 'Resultado financeiro', value: -T.fin, color: C.pink2 }, { label: 'IR e CSLL', value: T.ir, color: C.info }, { label: 'Lucro líquido', value: T.ll, color: C.pos }];
    const html = head('Demonstrativo', 'DRE · Demonstração do Resultado', `Da receita bruta ao lucro líquido em ${d.ano}, com comparação contra ${d.ano - 1}. Valores em R$ milhões.`, keyRow([[C.pos, 'Aumenta o resultado'], [C.neg, 'Reduz o resultado'], [C.total, 'Subtotal']])) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'coin', label: 'Receita líquida', value: T.rl, pre: 'R$ ', suf: ' mi', delta: pctCh(T.rl, P.rl), sub: 'Bruta ' + Fmt.mi(T.rb, 1), spark: m.rl, acc: C.violet, sc: C.pink2 })}
        ${kpi({ i: 2, icon: 'layers', label: 'Lucro bruto', value: T.lb, pre: 'R$ ', suf: ' mi', delta: pctCh(T.lb, P.lb), sub: 'Margem bruta ' + Fmt.pct(T.mBruta), spark: m.lb, acc: C.info })}
        ${kpi({ i: 3, icon: 'ebitda', label: 'EBITDA', value: T.ebitda, pre: 'R$ ', suf: ' mi', delta: pctCh(T.ebitda, P.ebitda), sub: 'Margem ' + Fmt.pct(T.mEbitda), spark: m.ebitda, acc: C.pink2 })}
        ${kpi({ i: 4, icon: 'target', label: 'Lucro líquido', value: T.ll, pre: 'R$ ', suf: ' mi', delta: pctCh(T.ll, P.ll), sub: 'Margem líquida ' + Fmt.pct(T.mLiq), spark: m.ll, acc: C.pink, sc: C.pos })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-8', i: 2, title: 'Cascata do resultado', sub: 'Cada barra mostra o que entra ou sai da conta · R$ mi', body: '<div id="d-wf"></div>' })}
        ${card({ col: 'col-12 col-xl-4', i: 3, title: 'Para onde vai cada R$ 100', sub: 'Distribuição da receita bruta', body: '<div class="d-flex flex-column align-items-center gap-3"><div id="d-dn"></div><div class="w-100">' + Charts.legend(split.map(s => ({ ...s, value: s.value })), v => 'R$ ' + Fmt.num(v / T.rb * 100, 1)) + '</div></div>' })}
        ${card({ col: 'col-12 col-xl-7', i: 4, title: 'Lucro líquido mensal e margem', sub: 'Verde lucro · vermelho prejuízo · linha = margem líquida %', body: '<div id="d-ll"></div>' })}
        ${card({ col: 'col-12 col-xl-5', i: 5, title: 'Receita bruta × líquida', sub: 'Evolução mensal · R$ mi', body: '<div id="d-rb"></div>' })}
        <div class="col-12"><section class="glass card-g rise" style="--i:6"><header><div><h3>DRE detalhada</h3><p>AV% = análise vertical (sobre a receita líquida) · AH% = variação contra ${d.ano - 1}</p></div></header>
          <div class="table-responsive"><table class="table table-g table-hover"><thead><tr><th>Conta</th><th class="r">${d.ano}</th><th class="r">AV%</th><th class="r">${d.ano - 1}</th><th class="r">AH%</th></tr></thead><tbody>${rows}</tbody></table></div></section></div>
      </div>`;
    return {
      html, mount() {
        Charts.waterfall($('#d-wf'), { height: 340, bottom: 54, items: d.dre.map(l => ({ label: l.k.replace('(−) ', '').replace('(+/−) ', ''), short: l.short, value: l.v, total: l.t === 'total' })) });
        Charts.donut($('#d-dn'), { size: 210, items: split, center: { big: Fmt.pct(T.ll / T.rb * 100), small: 'lucro líquido' }, fmt: v => Fmt.mi(v, 1) });
        Charts.bars($('#d-ll'), { height: 290, labels: d.meses, series: [{ name: 'Lucro líquido', data: m.ll, color: 'sign' }], line: { name: 'Margem líquida', data: m.ll.map((v, i) => v / m.rl[i] * 100), suffix: '%', fmt: v => Fmt.pct(v), color: C.pink2 } });
        Charts.area($('#d-rb'), { height: 290, labels: d.meses, series: [{ name: 'Receita bruta', data: m.rb, color: C.pink2 }, { name: 'Receita líquida', data: m.rl, color: C.info }] });
      }
    };
  };

  /* ---------- DFC ---------- */
  views.dfc = d => {
    const F = d.dfc, conv = F.tFco / d.tot.ebitda * 100;
    const html = head('Demonstrativo', 'DFC · Fluxo de Caixa', `Como o caixa entrou e saiu em ${d.ano}: operações, investimentos e financiamentos. Valores em R$ milhões.`, keyRow([[C.pos, 'Entrada líquida'], [C.neg, 'Saída líquida']])) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'wallet', label: 'Caixa operacional (FCO)', value: F.tFco, pre: 'R$ ', suf: ' mi', delta: null, sub: 'Conversão ' + Fmt.pct(conv) + ' do EBITDA', spark: F.fco, acc: C.pos })}
        ${kpi({ i: 2, icon: 'layers', label: 'Investimentos (FCI)', value: F.tFci, pre: 'R$ ', suf: ' mi', delta: null, sub: 'Capex e obras próprias', spark: F.fci, acc: C.violet, sc: C.neg })}
        ${kpi({ i: 3, icon: 'bank', label: 'Financiamentos (FCF)', value: F.tFcf, pre: 'R$ ', suf: ' mi', delta: null, sub: 'Captações − amortizações', spark: F.fcf, acc: C.pink })}
        ${kpi({ i: 4, icon: 'coin', label: 'Saldo final de caixa', value: F.saldoFim, pre: 'R$ ', suf: ' mi', delta: pctCh(F.saldoFim, F.saldoIni), sub: 'Início ' + Fmt.mi(F.saldoIni, 1), spark: F.saldo, acc: C.info, sc: C.pos })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-7', i: 2, title: 'Variação líquida de caixa por mês', sub: 'Barras = variação do mês · linha = saldo acumulado', body: '<div id="f-net"></div>' })}
        ${card({ col: 'col-12 col-xl-5', i: 3, title: 'Ponte do caixa no ano', sub: 'Saldo inicial → atividades → saldo final', body: '<div id="f-wf"></div>' })}
        ${card({ col: 'col-12 col-xl-8', i: 4, title: 'Fluxo por atividade', sub: 'Operacional · investimento · financiamento (empilhado)', right: '<div>' + keyRow([[C.info, 'Operacional'], [C.violet, 'Investimento'], [C.pink, 'Financiamento']]) + '</div>', body: '<div id="f-st"></div>' })}
        ${card({ col: 'col-12 col-xl-4', i: 5, title: 'Conversão de caixa', sub: 'FCO ÷ EBITDA · meta ≥ 80%', body: '<div id="f-gg"></div><p class="band-note text-center mt-2">Quanto do resultado operacional virou caixa de fato.</p>' })}
      </div>`;
    return {
      html, mount() {
        Charts.bars($('#f-net'), { height: 300, labels: d.meses, series: [{ name: 'Variação líquida', data: F.net, color: 'sign' }], line: { name: 'Saldo acumulado', data: F.saldo, color: C.pink2, fmt: v => Fmt.mi(v, 1) } });
        Charts.waterfall($('#f-wf'), { height: 300, bottom: 46, items: [
          { label: 'Saldo inicial', short: 'Saldo inicial', value: F.saldoIni, total: true }, { label: 'Operacional', short: 'Operac.', value: F.tFco }, { label: 'Investimento', short: 'Invest.', value: F.tFci },
          { label: 'Financiamento', short: 'Financ.', value: F.tFcf }, { label: 'Saldo final', short: 'Saldo final', value: F.saldoFim, total: true }] });
        Charts.bars($('#f-st'), { height: 300, stacked: true, labels: d.meses, series: [{ name: 'Operacional', data: F.fco, color: C.info }, { name: 'Investimento', data: F.fci, color: C.violet }, { name: 'Financiamento', data: F.fcf, color: C.pink }] });
        Charts.gauge($('#f-gg'), { value: conv, min: 0, max: 120, target: 80, label: 'Meta', fmt: v => Fmt.pct(v, 0), minLabel: '0%', maxLabel: '120%', size: 260 });
      }
    };
  };

  /* ---------- BP ---------- */
  views.bp = d => {
    const B = d.bp, Bp = d.prev.bp, I = B.ind;
    const lineT = (k, v, pv, strong) => {
      const ah = pctCh(v, pv);
      return `<tr class="${strong ? 'tot' : ''}"><td>${k}</td><td class="r">${Fmt.num(v, 1)}</td><td class="r text-secondary">${Fmt.num(v / B.ativo * 100, 1)}%</td><td class="r"><span class="chip flat"><svg class="${ah < 0 ? 'rot' : ''}" viewBox="0 0 24 24">${arrow}</svg>${Fmt.num(Math.abs(ah), 1)}%</span></td></tr>`;
    };
    const tbl = rows => `<div class="table-responsive"><table class="table table-g table-hover"><thead><tr><th>Conta</th><th class="r">R$ mi</th><th class="r">AV%</th><th class="r">AH%</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const ativoRows =
      lineT('Ativo circulante', B.tAc, Bp.tAc, 1) + lineT('Caixa e equivalentes', B.ac.caixa, Bp.ac.caixa) + lineT('Contas a receber', B.ac.receber, Bp.ac.receber) + lineT('Obras em andamento', B.ac.obras, Bp.ac.obras) + lineT('Outros', B.ac.outros, Bp.ac.outros) +
      lineT('Ativo não circulante', B.tAnc, Bp.tAnc, 1) + lineT('Imobilizado', B.anc.imob, Bp.anc.imob) + lineT('Intangível', B.anc.intang, Bp.anc.intang) + lineT('Realizável a longo prazo', B.anc.rlp, Bp.anc.rlp) + lineT('Total do ativo', B.ativo, Bp.ativo, 1);
    const passRows =
      lineT('Passivo circulante', B.tPc, Bp.tPc, 1) + lineT('Fornecedores', B.pc.forn, Bp.pc.forn) + lineT('Empréstimos (curto prazo)', B.pc.empCP, Bp.pc.empCP) + lineT('Obrigações fiscais e trabalhistas', B.pc.trab, Bp.pc.trab) + lineT('Adiantamento de clientes', B.pc.adiant, Bp.pc.adiant) +
      lineT('Passivo não circulante', B.tPnc, Bp.tPnc, 1) + lineT('Empréstimos (longo prazo)', B.pnc.empLP, Bp.pnc.empLP) + lineT('Provisões', B.pnc.prov, Bp.pnc.prov) +
      lineT('Patrimônio líquido', B.pl, Bp.pl, 1) + lineT('Total do passivo + PL', B.ativo, Bp.ativo, 1);
    const ativoItems = [
      { label: 'Caixa e equivalentes', value: B.ac.caixa, color: C.pos }, { label: 'Contas a receber', value: B.ac.receber, color: C.info }, { label: 'Obras em andamento', value: B.ac.obras, color: C.violet },
      { label: 'Outros circulantes', value: B.ac.outros, color: C.pink2 }, { label: 'Imobilizado e intangível', value: B.anc.imob + B.anc.intang, color: C.pink }, { label: 'Realizável LP', value: B.anc.rlp, color: C.warn }];
    const html = head('Demonstrativo', 'BP · Balanço Patrimonial', `Posição patrimonial em 31/12/${d.ano}, com indicadores de liquidez e endividamento. Valores em R$ milhões.`) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'layers', label: 'Ativo total', value: B.ativo, pre: 'R$ ', suf: ' mi', delta: pctCh(B.ativo, Bp.ativo), sub: 'Circulante ' + Fmt.mi(B.tAc, 1), acc: C.violet })}
        ${kpi({ i: 2, icon: 'bank', label: 'Passivo exigível', value: B.exigivel, pre: 'R$ ', suf: ' mi', delta: pctCh(B.exigivel, Bp.exigivel), inv: true, sub: 'Dívida bruta ' + Fmt.mi(I.dividaBruta, 1), acc: C.pink })}
        ${kpi({ i: 3, icon: 'pie', label: 'Patrimônio líquido', value: B.pl, pre: 'R$ ', suf: ' mi', delta: pctCh(B.pl, Bp.pl), sub: 'ROE ' + Fmt.pct(I.roe), acc: C.pos })}
        ${kpi({ i: 4, icon: 'wallet', label: 'Liquidez corrente', value: I.liqCorr, dec: 2, suf: 'x', delta: pctCh(I.liqCorr, Bp.ind.liqCorr), sub: 'Seca ' + Fmt.num(I.liqSeca, 2) + 'x', acc: C.info })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-7', i: 2, title: 'Ativo × Passivo + Patrimônio líquido', sub: 'As duas colunas fecham no mesmo valor · R$ mi', right: '<div class="text-end">' + keyRow([[C.info, 'Ativo circ.'], [C.violet, 'Ativo não circ.']]) + '<br>' + keyRow([[C.warn, 'Passivo circ.'], [C.pink, 'Passivo não circ.'], [C.pos, 'PL']]) + '</div>', body: '<div id="b-st"></div>' })}
        ${card({ col: 'col-12 col-xl-5', i: 3, title: 'Composição do ativo', sub: 'Onde está o patrimônio', body: '<div class="d-flex flex-column align-items-center gap-3"><div id="b-dn"></div><div class="w-100">' + Charts.legend(ativoItems, v => Fmt.num(v, 1)) + '</div></div>' })}
        ${card({ col: 'col-md-4', i: 4, title: 'Liquidez corrente', sub: 'Meta ≥ 1,20x', body: '<div id="b-g1"></div>' })}
        ${card({ col: 'col-md-4', i: 5, title: 'Endividamento', sub: '(Passivo exigível ÷ ativo) · meta ≤ 60%', body: '<div id="b-g2"></div>' })}
        ${card({ col: 'col-md-4', i: 6, title: 'Dívida líquida ÷ EBITDA', sub: 'Meta ≤ 2,5x', body: '<div id="b-g3"></div>' })}
        ${card({ col: 'col-12 col-xl-6', i: 7, title: 'Ativo', sub: 'AV% sobre o ativo total · AH% vs. ' + (d.ano - 1), body: tbl(ativoRows) })}
        ${card({ col: 'col-12 col-xl-6', i: 8, title: 'Passivo e Patrimônio líquido', sub: 'AV% sobre o total · AH% vs. ' + (d.ano - 1), body: tbl(passRows) })}
      </div>`;
    return {
      html, mount() {
        Charts.bars($('#b-st'), { height: 340, maxBar: 130, labels: ['Ativo', 'Passivo + PL'], padL: 40, valueLabels: false, stacked: true, series: [
          { name: 'Ativo circulante', data: [B.tAc, 0], color: C.info }, { name: 'Ativo não circulante', data: [B.tAnc, 0], color: C.violet },
          { name: 'Passivo circulante', data: [0, B.tPc], color: C.warn }, { name: 'Passivo não circulante', data: [0, B.tPnc], color: C.pink }, { name: 'Patrimônio líquido', data: [0, B.pl], color: C.pos }] });
        Charts.donut($('#b-dn'), { size: 200, items: ativoItems, center: { big: Fmt.num(B.ativo, 0), small: 'R$ mi' } });
        Charts.gauge($('#b-g1'), { value: I.liqCorr, min: 0, max: 2.5, target: 1.2, fmt: v => Fmt.num(v, 2) + 'x', size: 240 });
        Charts.gauge($('#b-g2'), { value: I.endiv, min: 0, max: 100, target: 60, lowerBetter: true, fmt: v => Fmt.pct(v, 0), minLabel: '0%', maxLabel: '100%', size: 240 });
        Charts.gauge($('#b-g3'), { value: I.dlEbitda, min: 0, max: 5, target: 2.5, lowerBetter: true, fmt: v => Fmt.num(v, 2) + 'x', size: 240 });
      }
    };
  };

  /* ---------- EBITDA ---------- */
  views.ebitda = d => {
    const T = d.tot, P = d.prev.tot, m = d.m;
    const ok = m.ebitda.map((v, i) => v >= m.orcEb[i]);
    const best = m.ebitda.indexOf(Math.max(...m.ebitda));
    const orcT = Data.sum(m.orcEb);
    const html = head('Demonstrativo', 'EBITDA', `Geração operacional de caixa antes de juros, impostos, depreciação e amortização em ${d.ano}. Meta de margem: ${Fmt.pct(META_EBITDA)}.`, keyRow([[C.pos, 'Mês ≥ orçado'], [C.neg, 'Mês < orçado']])) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'ebitda', label: 'EBITDA do ano', value: T.ebitda, pre: 'R$ ', suf: ' mi', delta: pctCh(T.ebitda, P.ebitda), sub: 'vs. ' + (d.ano - 1), spark: m.ebitda, acc: C.info })}
        ${kpi({ i: 2, icon: 'pie', label: 'Margem EBITDA', value: T.mEbitda, suf: '%', delta: T.mEbitda - META_EBITDA, dsuf: ' p.p.', sub: 'Meta ' + Fmt.pct(META_EBITDA) + ' · ' + (d.ano - 1) + ': ' + Fmt.pct(P.mEbitda), acc: C.pink2 })}
        ${kpi({ i: 3, icon: 'target', label: 'Realizado × orçado', value: Math.abs(pctCh(T.ebitda, orcT)), suf: '%', delta: pctCh(T.ebitda, orcT), sub: 'Orçado ' + Fmt.mi(orcT, 1), acc: C.violet })}
        ${kpi({ i: 4, icon: 'coin', label: 'Melhor mês', value: m.ebitda[best], pre: 'R$ ', suf: ' mi', delta: null, sub: d.meses[best] + ' · margem ' + Fmt.pct(m.ebitda[best] / m.rl[best] * 100), acc: C.pos })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-8', i: 2, title: 'EBITDA mensal e margem', sub: 'Barras: verde se bateu o orçado · linha: margem EBITDA %', body: '<div id="e-cb"></div>' })}
        ${card({ col: 'col-12 col-xl-4', i: 3, title: 'Margem EBITDA × meta', sub: 'Marcador branco = meta de ' + Fmt.pct(META_EBITDA), body: '<div id="e-gg"></div><p class="band-note text-center mt-2">' + (T.mEbitda >= META_EBITDA ? 'Meta superada no acumulado do ano.' : 'Abaixo da meta no acumulado do ano.') + '</p>' })}
        ${card({ col: 'col-12 col-xl-6', i: 4, title: 'Da lucro líquido ao EBITDA', sub: 'Ponte de reconciliação · R$ mi', body: '<div id="e-br"></div>' })}
        ${card({ col: 'col-12 col-xl-6', i: 5, title: 'EBITDA por segmento', sub: 'Margem verde ≥ meta · âmbar até 3 p.p. abaixo · vermelho abaixo disso', body: Charts.hbars(d.seg.map(s => ({ label: s.k, value: s.ebitda, text: Fmt.mi(s.ebitda, 1) + ' · ' + Fmt.pct(s.m), color: s.m >= META_EBITDA ? C.pos : s.m >= META_EBITDA - 3 ? C.warn : C.neg, sub: 'Receita líquida ' + Fmt.mi(s.rl, 1) }))) })}
      </div>`;
    return {
      html, mount() {
        Charts.bars($('#e-cb'), { height: 320, labels: d.meses, series: [{ name: 'EBITDA', data: m.ebitda, colors: m.ebitda.map((v, i) => ok[i] ? C.pos : C.neg) }, { name: 'Orçado', data: m.orcEb, color: 'rgba(216, 243, 220,.35)' }], line: { name: 'Margem EBITDA', data: m.ebitda.map((v, i) => v / m.rl[i] * 100), suffix: '%', fmt: v => Fmt.pct(v), color: C.pink2 } });
        Charts.gauge($('#e-gg'), { value: T.mEbitda, min: 0, max: 30, target: META_EBITDA, label: 'Meta', fmt: v => Fmt.pct(v), minLabel: '0%', maxLabel: '30%', size: 270 });
        Charts.waterfall($('#e-br'), { height: 300, bottom: 46, items: [
          { label: 'Lucro líquido', short: 'Lucro líq.', value: T.ll, total: true }, { label: 'IR e CSLL', short: 'IR/CSLL', value: T.ir }, { label: 'Resultado financeiro', short: 'Financeiro', value: -T.fin },
          { label: 'Depreciação e amortização', short: 'Deprec.', value: T.da }, { label: 'EBITDA', short: 'EBITDA', value: T.ebitda, total: true }] });
      }
    };
  };

  /* ---------- POC ---------- */
  views.poc = d => {
    const O = d.obras, PT = d.pocTot, S = d.sCurve;
    const dv = S.real.map((v, i) => v - S.plan[i]), up = Math.max(...dv), low = Math.min(...dv);
    const stTxt = { ok: 'No prazo', warn: 'Atenção', bad: 'Atrasada' };
    const rows = O.map(o => `<tr><td><b>${o.nome}</b><div class="sub-t">${o.seg}</div></td><td class="r">${Fmt.num(o.contrato, 1)}</td>` +
      `<td style="min-width:150px"><div class="d-flex justify-content-between small mb-1"><b>${o.poc}%</b><span class="text-secondary">plan. ${o.plan}%</span></div><div class="progress position-relative"><div class="progress-bar" style="width:${o.poc}%;--c:${stColor(o.status)}"></div><span class="mk" style="left:${o.plan}%"></span></div></td>` +
      `<td class="r">${Fmt.num(o.rec, 1)}</td><td class="r text-secondary">${Fmt.num(o.backlog, 1)}</td><td class="r">${Fmt.pct(o.margem)}</td>` +
      `<td class="r ${o.saldo >= 0 ? 'pos-t' : 'neg-t'}">${Fmt.signed(o.saldo, 1)}</td><td class="r"><span class="chip ${o.status}">${stTxt[o.status]}</span></td></tr>`).join('');
    const bk = O.map((o, i) => ({ label: o.nome, value: o.backlog, color: Charts.SERIES[i % 6] }));
    const html = head('Obras', 'POC · Percentual de Conclusão', 'Receita reconhecida conforme o avanço do custo incorrido sobre o custo orçado de cada contrato. Valores em R$ milhões.', keyRow([[C.pos, 'À frente / no ritmo'], [C.warn, 'Atenção (até 5 p.p.)'], [C.neg, 'Atrasada']])) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'layers', label: 'Carteira de contratos', value: PT.contratos, pre: 'R$ ', suf: ' mi', delta: null, sub: O.length + ' obras em andamento', acc: C.violet })}
        ${kpi({ i: 2, icon: 'coin', label: 'Receita reconhecida (POC)', value: PT.rec, pre: 'R$ ', suf: ' mi', delta: null, sub: 'Backlog ' + Fmt.mi(PT.backlog, 1), acc: C.pos })}
        ${kpi({ i: 3, icon: 'poc', label: '% POC médio', value: PT.pocMedio, suf: '%', delta: null, sub: 'Ponderado pelo custo orçado', acc: C.info })}
        ${kpi({ i: 4, icon: 'pie', label: 'Margem projetada', value: PT.margem, suf: '%', delta: null, sub: 'Contrato − custo orçado', acc: C.pink })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-8', i: 2, title: 'Curva S da carteira', sub: 'Avanço físico acumulado · planejado × realizado', right: `<div class="d-flex gap-2 flex-wrap justify-content-end"><span class="chip up">Pico +${Fmt.num(up, 1)} p.p.</span><span class="chip down">Maior atraso ${Fmt.num(low, 1)} p.p.</span></div>`, body: '<div id="p-s"></div><div class="mt-2">' + keyRow([[C.pos, 'Realizado acima do plano'], [C.neg, 'Realizado abaixo do plano'], [C.pink2, 'Realizado'], ['#5CD6E0', 'Planejado']]) + '</div>' })}
        ${card({ col: 'col-12 col-xl-4', i: 3, title: 'Backlog por obra', sub: 'Receita ainda a reconhecer · R$ mi', body: '<div class="d-flex flex-column align-items-center gap-3"><div id="p-dn"></div><div class="w-100">' + Charts.legend(bk, v => Fmt.num(v, 1)) + '</div></div>' })}
        ${card({ col: 'col-12', i: 4, title: 'Avanço por obra', sub: 'Anel = % POC · marcador branco = % planejado', body: '<div class="rings">' + O.map((o, i) => `<div class="ring-i"><div id="p-r${i}"></div><b>${o.nome}</b>${o.desvio >= 0 ? '+' : '−'}${Math.abs(o.desvio)} p.p. vs. plano</div>`).join('') + '</div>' })}
        <div class="col-12"><section class="glass card-g rise" style="--i:5"><header><div><h3>Carteira detalhada</h3><p>Saldo contratual = reconhecido − faturado · positivo (verde) = a faturar · negativo (vermelho) = adiantamento recebido</p></div></header>
          <div class="table-responsive"><table class="table table-g table-hover"><thead><tr><th>Obra</th><th class="r">Contrato</th><th>% POC</th><th class="r">Reconhecido</th><th class="r">A reconhecer</th><th class="r">Margem</th><th class="r">Saldo contr.</th><th class="r">Status</th></tr></thead><tbody>${rows}</tbody></table></div></section></div>
      </div>`;
    return {
      html, mount() {
        Charts.area($('#p-s'), { height: 320, labels: d.meses, smooth: false, min: 0, max: 100, band: { a: 0, b: 1 }, yfmt: v => v + '%', fmt: v => Fmt.pct(v, 1),
          series: [{ name: 'Planejado', data: S.plan, color: '#5CD6E0', dash: true, fill: false }, { name: 'Realizado', data: S.real, color: C.pink2, fill: false }] });
        Charts.donut($('#p-dn'), { size: 200, items: bk, center: { big: Fmt.num(PT.backlog, 0), small: 'R$ mi a reconhecer' }, fmt: v => Fmt.mi(v, 1) });
        O.forEach((o, i) => Charts.ring($('#p-r' + i), { value: o.poc, plan: o.plan, color: stColor(o.status), size: 100 }));
      }
    };
  };

  /* ---------- BDI ---------- */
  views.bdi = d => {
    const B0 = Data.BDI_BASE, R0 = Data.calcBdi(B0), [bl, bh] = d.bdiFaixa;
    const sl = (k, label, min, max, step) => `<div class="sl"><div class="sl-top"><span>${label}</span><b id="v-${k}">${Fmt.num(B0[k], 2)}%</b></div><input type="range" class="form-range" id="s-${k}" min="${min}" max="${max}" step="${step}" value="${B0[k]}"></div>`;
    const inBand = d.bdiObras.filter(o => o.v >= bl && o.v <= bh).length;
    const html = head('Obras', 'BDI · Bonificação e Despesas Indiretas', 'Simule o BDI com a fórmula usual de orçamento de obras públicas e compare com o praticado em cada contrato. Mexa nos controles — tudo recalcula na hora.', keyRow([[C.pos, 'Dentro da faixa'], [C.warn, 'Acima (menos competitivo)'], [C.neg, 'Abaixo (risco de margem)']])) +
      `<div class="row g-3">
        ${kpi({ i: 1, icon: 'bdi', label: 'BDI calculado', value: R0.bdi, suf: '%', delta: null, sub: 'Referência da simulação', acc: C.pink2 })}
        ${kpi({ i: 2, icon: 'target', label: 'Lucro (L)', value: B0.l, suf: '%', dec: 2, delta: null, sub: 'Sobre custo + indiretos', acc: C.pos })}
        ${kpi({ i: 3, icon: 'bank', label: 'Impostos (I)', value: B0.i, suf: '%', dec: 2, delta: null, sub: 'PIS, COFINS e ISS', acc: C.warn })}
        ${kpi({ i: 4, icon: 'layers', label: 'Obras na faixa', value: inBand, dec: 0, suf: ' de ' + d.bdiObras.length, delta: null, sub: 'Faixa ' + bl + '% a ' + bh + '%', acc: C.violet })}
      </div>
      <div class="row g-4">
        ${card({ col: 'col-12 col-xl-5', i: 2, title: 'Simulador de BDI', sub: 'Ajuste os componentes (% sobre a base)', body:
          sl('ac', 'Administração central (AC)', 0, 10, .05) + sl('sg', 'Seguro, risco e garantia (S+R+G)', 0, 6, .05) + sl('df', 'Despesas financeiras (DF)', 0, 5, .05) + sl('l', 'Lucro (L)', 0, 15, .05) + sl('i', 'Impostos (I)', 0, 20, .05) +
          '<div class="formula">BDI = [ (1 + <b>AC</b> + <b>S+R+G</b>) × (1 + <b>DF</b>) × (1 + <b>L</b>) ÷ (1 − <b>I</b>) ] − 1</div>' })}
        ${card({ col: 'col-12 col-xl-7', i: 3, title: 'Resultado da simulação', sub: 'BDI e composição do preço de venda para cada R$ 100 de custo direto', body:
          '<div class="row align-items-center g-3"><div class="col-md-6"><div id="b-gg"></div><p class="text-center band-note mt-1" id="b-note"></p></div><div class="col-md-6"><div class="d-flex flex-column align-items-center gap-3"><div id="b-dn"></div><div class="w-100" id="b-lg"></div></div></div></div>' })}
        ${card({ col: 'col-12', i: 4, title: 'BDI praticado por obra', sub: 'Faixa de referência demonstrativa: ' + bl + '% a ' + bh + '% (área verde)', body: '<div id="b-ob"></div>' })}
      </div>`;
    return {
      html, mount() {
        const inputs = {};
        ['ac', 'sg', 'df', 'l', 'i'].forEach(k => { inputs[k] = $('#s-' + k); });
        const parts = [C.info, C.violet, C.pink2, C.pink, C.pos, C.warn];
        const read = () => Object.fromEntries(Object.keys(inputs).map(k => [k, parseFloat(inputs[k].value)]));
        function draw(first) {
          const p = read(), r = Data.calcBdi(p);
          Object.keys(p).forEach(k => { $('#v-' + k).textContent = Fmt.num(p[k], 2) + '%'; });
          const st = r.bdi >= bl && r.bdi <= bh ? 'pos' : r.bdi > bh ? 'warn' : 'neg';
          Charts.gauge($('#b-gg'), { value: r.bdi, min: 10, max: 40, status: st, fmt: v => Fmt.pct(v), size: 280, label: 'Limite superior', target: bh, minLabel: '10%', maxLabel: '40%' });
          const items = r.partes.map((x, i) => ({ label: x.k, value: x.v, color: parts[i] }));
          Charts.donut($('#b-dn'), { size: 190, items, center: { big: Fmt.num(r.preco, 1), small: 'preço por R$ 100' }, fmt: v => 'R$ ' + Fmt.num(v, 2) });
          $('#b-lg').innerHTML = Charts.legend(items, v => 'R$ ' + Fmt.num(v, 2));
          $('#b-note').innerHTML = st === 'pos' ? '<span class="pos-t">Dentro da faixa de referência.</span>' : st === 'warn' ? '<span class="warn-t">Acima da faixa: proposta menos competitiva.</span>' : '<span class="neg-t">Abaixo da faixa: risco para a margem.</span>';
          if (!first) ['#b-gg', '#b-dn'].forEach(s => $(s).classList.add('no-anim'));
        }
        Object.values(inputs).forEach(i => i.addEventListener('input', () => draw(false)));
        draw(true);
        Charts.bars($('#b-ob'), { height: 280, labels: d.bdiObras.map(o => o.nome), padL: 44, refBand: { lo: bl, hi: bh }, yfmt: v => v + '%', fmt: v => Fmt.pct(v),
          series: [{ name: 'BDI praticado', data: d.bdiObras.map(o => o.v), colors: d.bdiObras.map(o => o.v >= bl && o.v <= bh ? C.pos : o.v > bh ? C.warn : C.neg) }], valueLabels: true, vfmt: v => Fmt.num(v, 1) + '%', maxBar: 70 });
      }
    };
  };

  /* ---------- Configurações ---------- */
  views.config = () => ({
    html: head('Sistema', 'Configurações', 'Área reservada para integrações, usuários e parâmetros (metas, faixas de BDI, plano de contas).') +
      `<section class="glass card-g rise soon" style="--i:1">${ic('gear')}<h3>Em breve</h3><p class="sub-t">Aqui entram a conexão com o ERP, as metas do orçamento e a gestão de acessos.</p></section>`,
    mount() { }
  });

  /* ==========================================================================
     ROTEADOR
     ========================================================================== */
  const viewEl = $('#view');
  let busy = false;
  function render(first) {
    const name = (location.hash.replace(/^#\/?/, '') || 'overview');
    current = views[name] ? name : 'overview';
    setActive();
    $('#pageTitle').textContent = TITLES[current];
    $('#crumb').innerHTML = `Aurora Finance / <b>${FULL[current]}</b> · ${ano}`;
    document.title = `${TITLES[current]} · Aurora Finance`;
    const swap = () => {
      Hero.destroy(); Charts.dispose(); pend = []; kid = 0;
      const d = Data.get(ano), v = views[current](d);
      viewEl.className = '';
      viewEl.innerHTML = v.html;
      v.mount(); pend.forEach(f => f()); pend = [];
      Charts.countUp(viewEl);
      renderSpot(d);
      scrollTo({ top: 0, behavior: 'smooth' });
    };
    if (first) swap();
    else { viewEl.classList.add('leave'); setTimeout(swap, 230); }
  }
  addEventListener('hashchange', () => render(false));

  /* período */
  const menu = $('#periodMenu');
  Data.anos.slice().reverse().forEach(a => menu.insertAdjacentHTML('beforeend', `<li><a class="dropdown-item" href="#" data-ano="${a}">Ano ${a}</a></li>`));
  menu.addEventListener('click', e => {
    const a = e.target.closest('[data-ano]'); if (!a) return;
    e.preventDefault();
    ano = +a.dataset.ano; $('#periodBtn').textContent = 'Ano ' + ano;
    $$('.dropdown-item', menu).forEach(x => x.classList.toggle('active', x === a));
    render(false);
  });
  $('.dropdown-item[data-ano="2025"]', menu).classList.add('active');

  /* cliques em cartões / destaques */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) location.hash = '#/' + t.dataset.go;
  });

  /* brilho do vidro + inclinação 3D (no máximo uma atualização por quadro) */
  let ptrEv = null, ptrRaf = 0;
  const ptrApply = () => {
    ptrRaf = 0; const e = ptrEv; ptrEv = null; if (!e) return;
    const gl = e.target.closest && e.target.closest('.glass');
    if (gl) {
      const r = gl.getBoundingClientRect();
      gl.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      gl.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }
    const t = e.target.closest && e.target.closest('.tilt');
    if (t && e.pointerType !== 'touch') {
      const r = t.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      t.style.setProperty('--ty', ((px - .5) * 6).toFixed(2) + 'deg');
      t.style.setProperty('--tx', ((.5 - py) * 6).toFixed(2) + 'deg');
      t.classList.add('hot');
    }
  };
  document.addEventListener('pointermove', e => { ptrEv = { target: e.target, clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }; if (!ptrRaf) ptrRaf = requestAnimationFrame(ptrApply); }, { passive: true });
  document.addEventListener('pointerout', e => {
    const t = e.target.closest && e.target.closest('.tilt');
    if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) { t.classList.remove('hot'); t.style.setProperty('--tx', '0deg'); t.style.setProperty('--ty', '0deg'); }
  });

  /* barra de rolagem da página: aparece ao rolar ou ao aproximar o mouse da borda direita */
  const rootEl = document.documentElement; let sbTimer;
  const flashBar = () => { rootEl.classList.add('sb-show'); clearTimeout(sbTimer); sbTimer = setTimeout(() => rootEl.classList.remove('sb-show'), 900); };
  addEventListener('scroll', flashBar, { passive: true });
  document.addEventListener('mousemove', e => { if (innerWidth - e.clientX < 24) flashBar(); });

  /* ---------- início ---------- */
  render(true);
  requestAnimationFrame(() => placePill(false));
  addEventListener('load', () => placePill(false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePill(false));
})();
