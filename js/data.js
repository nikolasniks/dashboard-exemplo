/* ==========================================================================
   Aurora Finance · dados DEMONSTRATIVOS
   Tudo aqui é fictício e gerado de forma determinística (mesmo ano = mesmos números).
   Valores em R$ milhões. Para virar app: troque Data.get(ano) por uma chamada de API.
   ========================================================================== */
(function (g) {
  'use strict';

  const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const sum = a => a.reduce((x, y) => x + y, 0);

  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  /* ---------- formatação pt-BR ---------- */
  const Fmt = {
    num: (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }),
    mi: (v, d = 1) => 'R$ ' + Fmt.num(v, d) + ' mi',
    pct: (v, d = 1) => Fmt.num(v, d) + '%',
    signed: (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Fmt.num(Math.abs(v), d),
    ax: v => Fmt.num(v, Number.isInteger(v) ? 0 : 1)
  };

  /* ---------- BDI: fórmula do acórdão TCU ---------- */
  const BDI_BASE = { ac: 4.0, sg: 2.07, df: 1.2, l: 7.4, i: 8.65 }; // % (sg = seguro + risco + garantia)
  function calcBdi(p) {
    const ac = p.ac / 100, sg = p.sg / 100, df = p.df / 100, l = p.l / 100, i = p.i / 100;
    const b1 = 1 + ac + sg, b2 = b1 * (1 + df), pre = b2 * (1 + l), preco = pre / (1 - i);
    return {
      bdi: (preco - 1) * 100,
      partes: [                    // composição de R$ 100 de custo direto -> preço de venda
        { k: 'Custo direto', v: 100 },
        { k: 'Adm. central', v: 100 * ac },
        { k: 'Seguro, risco e garantia', v: 100 * sg },
        { k: 'Desp. financeiras', v: 100 * b1 * df },
        { k: 'Lucro', v: 100 * b2 * l },
        { k: 'Impostos', v: 100 * preco * i }
      ],
      preco: preco * 100
    };
  }

  /* ---------- geração do ano ---------- */
  function gerar(ano, comAnterior) {
    const rand = rng(ano * 131 + 17);
    const esc = ano >= 2025 ? 1 : 0.89;
    const A = { rb: [], ded: [], rl: [], custos: [], lb: [], desp: [], ebitda: [], da: [], ebit: [], fin: [], lair: [], ir: [], ll: [], orcRl: [], orcEb: [], orcLl: [] };

    for (let i = 0; i < 12; i++) {
      const sazon = 1 + Math.sin((i - 1) / 12 * Math.PI * 2) * 0.06;
      const rb = (10.6 + i * 0.26) * esc * sazon * (0.96 + rand() * 0.08);
      const ded = rb * (0.097 + rand() * 0.008);
      const rl = rb - ded;
      const choque = i === 2 ? 0.18 : i === 7 ? 0.075 : 0;         // meses ruins (provisões / retrabalho)
      const custos = rl * (0.698 + rand() * 0.014 + choque);
      const lb = rl - custos;
      const desp = rl * (0.082 + rand() * 0.01);
      const ebitda = lb - desp;
      const da = rl * 0.024;
      const ebit = ebitda - da;
      const fin = -rl * (0.016 + rand() * 0.012) + (i === 10 ? rl * 0.02 : 0);
      const lair = ebit + fin;
      const ir = lair > 0 ? lair * 0.30 : 0;
      const ll = lair - ir;
      const orcRl = rl * (1 + (rand() - 0.5) * 0.10);
      Object.entries({ rb, ded, rl, custos, lb, desp, ebitda, da, ebit, fin, lair, ir, ll, orcRl, orcEb: orcRl * 0.185, orcLl: orcRl * 0.092 })
        .forEach(([k, v]) => A[k].push(v));
    }

    const T = {};
    ['rb', 'ded', 'rl', 'custos', 'lb', 'desp', 'ebitda', 'da', 'ebit', 'fin', 'lair', 'ir', 'll'].forEach(k => (T[k] = sum(A[k])));
    T.mBruta = T.lb / T.rl * 100;
    T.mEbitda = T.ebitda / T.rl * 100;
    T.mLiq = T.ll / T.rl * 100;

    /* DRE anual (linhas) */
    const dre = [
      { k: 'Receita Bruta', short: 'Receita Bruta', v: T.rb, t: 'total' },
      { k: '(−) Deduções e impostos', short: 'Deduções', v: -T.ded, t: 'delta' },
      { k: 'Receita Líquida', short: 'Receita Líquida', v: T.rl, t: 'total' },
      { k: '(−) Custos das obras e serviços', short: 'Custos', v: -T.custos, t: 'delta' },
      { k: 'Lucro Bruto', short: 'Lucro Bruto', v: T.lb, t: 'total' },
      { k: '(−) Despesas operacionais', short: 'Despesas', v: -T.desp, t: 'delta' },
      { k: 'EBITDA', short: 'EBITDA', v: T.ebitda, t: 'total' },
      { k: '(−) Depreciação e amortização', short: 'Deprec.', v: -T.da, t: 'delta' },
      { k: 'EBIT', short: 'EBIT', v: T.ebit, t: 'total' },
      { k: '(+/−) Resultado financeiro', short: 'Financeiro', v: T.fin, t: 'delta' },
      { k: '(−) IR e CSLL', short: 'IR/CSLL', v: -T.ir, t: 'delta' },
      { k: 'Lucro Líquido', short: 'Lucro Líquido', v: T.ll, t: 'total' }
    ];

    /* DFC mensal */
    const fco = [], fci = [], fcf = [], net = [], saldo = [];
    let s = 18.6 * esc;
    const saldoIni = s;
    for (let i = 0; i < 12; i++) {
      const cg = (rand() - 0.46) * 3.4;                                  // variação do capital de giro
      const a = A.ebitda[i] * 0.88 - A.ir[i] - cg;
      const b = -(A.rl[i] * 0.045 + rand() * 0.9) - (i === 5 ? 3.8 : 0); // capex
      const c = (rand() - 0.55) * 4.2 + (i === 3 ? 5.5 : 0);             // captações / amortizações
      fco.push(a); fci.push(b); fcf.push(c); net.push(a + b + c);
      s += a + b + c; saldo.push(s);
    }
    const dfc = { fco, fci, fcf, net, saldo, saldoIni, saldoFim: s, tFco: sum(fco), tFci: sum(fci), tFcf: sum(fcf) };

    /* BP (fim do ano) */
    const ac = { caixa: s, receber: 34.2 * esc, obras: 22.8 * esc, outros: 6.1 * esc };
    const anc = { imob: 41.5 * esc, intang: 6.2 * esc, rlp: 9.8 * esc };
    const pc = { forn: 18.7 * esc, empCP: 14.2 * esc, trab: 11.6 * esc, adiant: 9.3 * esc };
    const pnc = { empLP: 36.4 * esc, prov: 5.1 * esc };
    const tAc = sum(Object.values(ac)), tAnc = sum(Object.values(anc));
    const tPc = sum(Object.values(pc)), tPnc = sum(Object.values(pnc));
    const ativo = tAc + tAnc, pl = ativo - tPc - tPnc;
    const plc = { capital: 30 * esc, reservas: 8 * esc };
    plc.lucros = pl - plc.capital - plc.reservas;
    const dividaBruta = pc.empCP + pnc.empLP, dividaLiq = dividaBruta - s;
    const bp = {
      ac, anc, pc, pnc, plc, tAc, tAnc, tPc, tPnc, ativo, pl, exigivel: tPc + tPnc,
      ind: {
        liqCorr: tAc / tPc,
        liqSeca: (tAc - ac.obras) / tPc,
        endiv: (tPc + tPnc) / ativo * 100,
        dividaBruta, dividaLiq,
        dlEbitda: dividaLiq / T.ebitda,
        roe: T.ll / pl * 100
      }
    };

    /* EBITDA por segmento */
    const seg = [
      { k: 'Residencial', share: 0.31, m: 19.8 + (rand() - 0.5) },
      { k: 'Comercial', share: 0.27, m: 18.4 + (rand() - 0.5) },
      { k: 'Infraestrutura', share: 0.24, m: 15.6 + (rand() - 0.5) },
      { k: 'Industrial', share: 0.18, m: 21.5 + (rand() - 0.5) }
    ].map(x => ({ ...x, rl: T.rl * x.share, ebitda: T.rl * x.share * x.m / 100 }));

    /* POC */
    const f = ano >= 2025 ? 1 : 0.72;
    const obras = [
      { nome: 'Residencial Alfa', seg: 'Residencial', contrato: 48.0, orc: 38.4, poc: 76, plan: 82, fat: 1.04 },
      { nome: 'Torre Beta', seg: 'Comercial', contrato: 72.0, orc: 58.5, poc: 54, plan: 52, fat: 0.97 },
      { nome: 'Viaduto Gama', seg: 'Infraestrutura', contrato: 95.0, orc: 80.0, poc: 31, plan: 40, fat: 1.08 },
      { nome: 'Galpão Delta', seg: 'Industrial', contrato: 36.0, orc: 28.6, poc: 92, plan: 90, fat: 0.99 },
      { nome: 'Hospital Épsilon', seg: 'Comercial', contrato: 64.0, orc: 52.0, poc: 43, plan: 44, fat: 1.02 },
      { nome: 'Condomínio Zeta', seg: 'Residencial', contrato: 27.0, orc: 21.4, poc: 12, plan: 10, fat: 0.93 }
    ].map(o => {
      const poc = Math.round(o.poc * f), plan = Math.round(o.plan * f);
      const rec = o.contrato * poc / 100, desvio = poc - plan;
      return {
        ...o, poc, plan, desvio, rec,
        backlog: o.contrato - rec,
        incorrido: o.orc * poc / 100,
        margem: (o.contrato - o.orc) / o.contrato * 100,
        faturado: rec * o.fat,
        saldo: rec - rec * o.fat,          // >0 ativo de contrato (a faturar) · <0 passivo de contrato (adiantamento)
        status: desvio >= 0 ? 'ok' : desvio >= -5 ? 'warn' : 'bad'
      };
    });
    const sCurve = { plan: [], real: [] };
    for (let i = 0; i < 12; i++) {
      const p = 100 / (1 + Math.exp(-(i - 5.2) * 0.62));
      const pn = Math.max(1, Math.min(99, p));
      sCurve.plan.push(pn);
      sCurve.real.push(Math.max(0.5, Math.min(99.5, pn + Math.sin(i / 2.1) * 6.5 - i * 0.75)));
    }
    const pocTot = {
      contratos: sum(obras.map(o => o.contrato)),
      rec: sum(obras.map(o => o.rec)),
      backlog: sum(obras.map(o => o.backlog)),
      orc: sum(obras.map(o => o.orc))
    };
    pocTot.pocMedio = sum(obras.map(o => o.incorrido)) / pocTot.orc * 100;
    pocTot.margem = (pocTot.contratos - pocTot.orc) / pocTot.contratos * 100;

    /* BDI por obra (praticado x faixa de referência) */
    const bdiObras = [
      { nome: 'Residencial Alfa', v: 26.4 }, { nome: 'Torre Beta', v: 24.8 }, { nome: 'Viaduto Gama', v: 21.3 },
      { nome: 'Galpão Delta', v: 28.9 }, { nome: 'Hospital Épsilon', v: 25.7 }, { nome: 'Condomínio Zeta', v: 27.2 }
    ];

    const out = { ano, meses: MESES, m: A, tot: T, dre, dfc, bp, seg, obras, sCurve, pocTot, bdiObras, bdiFaixa: [22, 28] };
    if (comAnterior) {
      const p = gerar(ano - 1, false);
      out.prev = p;
    }
    return out;
  }

  const cache = {};
  g.Data = {
    MESES, calcBdi, BDI_BASE, sum,
    anos: [2024, 2025],
    get(ano) { return cache[ano] || (cache[ano] = gerar(ano, true)); }
  };
  g.Fmt = Fmt;
})(window);
