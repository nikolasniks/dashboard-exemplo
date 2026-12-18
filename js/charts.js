/* ==========================================================================
   Aurora Finance · biblioteca de gráficos (SVG + CSS/JS, sem dependências)
   Cores semânticas: verde = positivo · vermelho = negativo · âmbar = atenção
   ========================================================================== */
(function (g) {
  'use strict';

  const C = {
    pos: '#3CF2A0', neg: '#FF6B6B', warn: '#F4C95D', info: '#5CD6E0',
    violet: '#2FA58A', indigo: '#1B6B50', pink: '#95D5B2', pink2: '#D8F3DC', total: '#B7E4C7',
    text: 'rgba(232, 246, 238,.92)', muted: 'rgba(190, 222, 205,.58)', grid: 'rgba(255,255,255,.07)'
  };
  const SERIES = [C.info, C.violet, C.pink, C.pink2, C.warn, C.pos];

  let UID = 0;
  const uid = p => p + (++UID);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ax = v => Fmt.ax(v);

  /* ---------- montagem responsiva ---------- */
  const observers = new Set();
  /* Se o gráfico é o corpo direto de um cartão (.card-g), ele ocupa toda a altura que sobra
     (o cartão estica para acompanhar o vizinho da mesma linha); o valor de `height` vira a altura mínima. */
  function mount(el, draw) {
    if (!el) return;
    if (el._ro) { el._ro.disconnect(); observers.delete(el._ro); }
    const minH = el._minH || 0; el._minH = 0;
    const fill = !!minH && !!el.parentElement && el.parentElement.classList.contains('card-g');
    if (fill) { el.classList.add('chart-fill'); el.style.setProperty('--min', minH + 'px'); }
    const st = { w: 0, h: 0 };
    const run = anim => {
      st.w = Math.max(160, el.clientWidth);
      st.h = fill ? Math.max(minH, el.clientHeight) : 0;
      el.innerHTML = draw(st.w, st.h);
      el.classList.toggle('no-anim', !anim);
    };
    const ro = new ResizeObserver(() => { if (Math.abs(el.clientWidth - st.w) > 3 || (fill && Math.abs(el.clientHeight - st.h) > 3)) run(false); });
    el._ro = ro; observers.add(ro);
    if (fill) requestAnimationFrame(() => { if (el._ro === ro) run(true); });   // espera o layout da linha fechar para medir a altura final
    else run(true);
    ro.observe(el);
  }
  const fillOf = (o, def) => o.fill === false ? 0 : (o.height || def);
  function dispose() { observers.forEach(o => o.disconnect()); observers.clear(); }

  /* ---------- matemática ---------- */
  function niceScale(min, max, ticks) {
    if (min === max) max = min + 1;
    const raw = (max - min) / (ticks || 4);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / pow;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
    return { lo: Math.floor(min / step + 1e-9) * step, hi: Math.ceil(max / step - 1e-9) * step, step };
  }
  function smoothPath(p) {
    const n = p.length;
    if (n < 2) return '';
    if (n === 2) return `M${p[0][0]},${p[0][1]} L${p[1][0]},${p[1][1]}`;
    const dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
      const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
    }
    let d = `M${p[0][0]},${p[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += ` C${p[i][0] + h},${p[i][1] + t[i] * h} ${p[i + 1][0] - h},${p[i + 1][1] - t[i + 1] * h} ${p[i + 1][0]},${p[i + 1][1]}`;
    }
    return d;
  }
  function wrap(label, max) {
    const words = String(label).split(' '), lines = [];
    let cur = '';
    words.forEach(w => {
      if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  }
  const grad = (id, c, a0, a1, vertical) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical === false ? 1 : 0}" y2="${vertical === false ? 0 : 1}">` +
    `<stop offset="0" stop-color="${c}" stop-opacity="${a0}"/><stop offset="1" stop-color="${c}" stop-opacity="${a1}"/></linearGradient>`;
  const tipRow = (c, n, v) => `<div class="tr"><i style="background:${c}"></i><span>${esc(n)}</span><b>${esc(v)}</b></div>`;
  const tipRaw = (head, rows) => `<div class="th">${esc(head)}</div>${rows}`;   // para setAttribute
  const tip = (head, rows) => esc(tipRaw(head, rows));                           // para atributos em string HTML

  /* ---------- tooltip global ---------- */
  const tipEl = document.createElement('div');
  tipEl.className = 'ctip';
  document.body.appendChild(tipEl);
  function place(e) {
    const r = tipEl.getBoundingClientRect();
    let x = e.clientX + 16, y = e.clientY + 18;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 16;
    x = Math.max(8, Math.min(x, innerWidth - r.width - 8)); y = Math.max(8, y);   // nunca sai da tela (celulares estreitos)
    tipEl.style.transform = `translate(${x}px,${y}px)`;
  }
  /* mouse: aparece ao passar; toque: aparece ao tocar e some ao tocar fora (ou depois de uns segundos) */
  let tipTimer;
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) { tipEl.innerHTML = t.getAttribute('data-tip'); tipEl.classList.add('on'); place(e); }
  });
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && tipEl.classList.contains('on')) place(e); });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) tipEl.classList.remove('on');
  });
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    clearTimeout(tipTimer);
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tipEl.classList.remove('on'); return; }
    tipEl.innerHTML = t.getAttribute('data-tip'); tipEl.classList.add('on'); place(e);
    tipTimer = setTimeout(() => tipEl.classList.remove('on'), 3500);
  }, { passive: true });
  addEventListener('scroll', () => tipEl.classList.remove('on'), { passive: true });

  /* ---------- eixos ---------- */
  function yAxis(P, w, lo, hi, step, Y, fmt) {
    let s = '';
    for (let v = lo; v <= hi + step * 1e-6; v += step) {
      const y = Y(v);
      s += `<line x1="${P.l}" x2="${w - P.r}" y1="${y}" y2="${y}" class="grid${Math.abs(v) < 1e-9 ? ' zero' : ''}"/>` +
        `<text x="${P.l - 10}" y="${y + 4}" class="axis" text-anchor="end">${(fmt || ax)(+v.toFixed(6))}</text>`;
    }
    return s;
  }
  function xLabels(labels, X, y, w) {
    const every = X(1) - X(0) < 26 ? 2 : 1;   // pula rótulos só quando não cabem
    return labels.map((l, i) => (l && i % every === 0) ? `<text x="${X(i)}" y="${y}" class="axis" text-anchor="middle">${esc(l)}</text>` : '').join('');
  }

  /* ==========================================================================
     ÁREA / LINHAS
     ========================================================================== */
  function area(el, o) {
    el._minH = fillOf(o, 260);
    mount(el, (w, H) => {
      const h = H || o.height || 260, P = { t: 18, r: 18, b: 30, l: o.padL || 46 };
      const n = o.labels.length, all = o.series.flatMap(s => s.data);
      let { lo, hi, step } = niceScale(o.min != null ? o.min : Math.min(...all), o.max != null ? o.max : Math.max(...all), 4);
      if (o.zero) lo = Math.min(lo, 0);
      const iw = w - P.l - P.r, ih = h - P.t - P.b;
      const X = i => P.l + (n === 1 ? iw / 2 : i * iw / (n - 1));
      const Y = v => P.t + (hi - v) / (hi - lo) * ih;
      const yf = o.yfmt || ax, vf = o.fmt || (v => Fmt.num(v, 1));
      let defs = '', body = '';

      /* faixa entre duas séries: verde = acima, vermelho = abaixo */
      if (o.band) {
        const A = o.series[o.band.a].data, B = o.series[o.band.b].data;
        let pos = '', neg = '';
        const seg = (x0, a0, b0, x1, a1, b1, sg) => {
          const p = `M${x0},${Y(a0)} L${x1},${Y(a1)} L${x1},${Y(b1)} L${x0},${Y(b0)}Z`;
          if (sg > 0) pos += p; else neg += p;
        };
        for (let i = 0; i < n - 1; i++) {
          const d0 = B[i] - A[i], d1 = B[i + 1] - A[i + 1];
          if (d0 === 0 && d1 === 0) continue;
          if (d0 * d1 >= 0) seg(X(i), A[i], B[i], X(i + 1), A[i + 1], B[i + 1], d0 || d1);
          else {
            const t = d0 / (d0 - d1), xm = X(i) + (X(i + 1) - X(i)) * t, vm = A[i] + (A[i + 1] - A[i]) * t;
            seg(X(i), A[i], B[i], xm, vm, vm, d0); seg(xm, vm, vm, X(i + 1), A[i + 1], B[i + 1], d1);
          }
        }
        const gp = uid('gp'), gn = uid('gn');
        defs += grad(gp, C.pos, .55, .12) + grad(gn, C.neg, .12, .55);
        body += `<path d="${pos}" fill="url(#${gp})" class="fade"/><path d="${neg}" fill="url(#${gn})" class="fade"/>`;
      }

      o.series.forEach((s, si) => {
        const pts = s.data.map((v, i) => [X(i), Y(v)]);
        const d = o.smooth === false ? 'M' + pts.map(p => p.join(',')).join(' L') : smoothPath(pts);
        const col = s.color || SERIES[si % SERIES.length];
        if (s.fill !== false && !o.band) {
          const id = uid('ga');
          defs += grad(id, col, .38, 0);
          body += `<path d="${d} L${pts[n - 1][0]},${Y(Math.max(lo, 0) === lo ? lo : lo)} L${pts[0][0]},${Y(lo)}Z" fill="url(#${id})" class="fade" style="--d:.35s"/>`;
        }
        body += `<path d="${d}" pathLength="1" class="line${s.dash ? ' dashed' : ''}" stroke="${col}" style="filter:drop-shadow(0 0 7px ${col}99);--d:${si * .15}s" ${s.dash ? 'data-dash="1"' : ''}/>`;
      });

      /* ponto final pulsante na 1ª série */
      const s0 = o.series[o.band ? o.band.b : 0], c0 = s0.color || SERIES[0];
      body += `<g class="endpt" style="--d:1.2s"><circle cx="${X(n - 1)}" cy="${Y(s0.data[n - 1])}" r="9" fill="${c0}" opacity=".25" class="pulse"/><circle cx="${X(n - 1)}" cy="${Y(s0.data[n - 1])}" r="4.5" fill="#fff" stroke="${c0}" stroke-width="2"/></g>`;

      /* hover */
      const sw = iw / Math.max(1, n - 1);
      let slots = '';
      for (let i = 0; i < n; i++) {
        const rows = o.series.map((s, si) => tipRow(s.color || SERIES[si % SERIES.length], s.name, vf(s.data[i]))).join('');
        const dots = o.series.map((s, si) => `<circle cx="${X(i)}" cy="${Y(s.data[i])}" r="4.5" fill="#062117" stroke="${s.color || SERIES[si % SERIES.length]}" stroke-width="2.2"/>`).join('');
        slots += `<g class="slot"><rect x="${X(i) - sw / 2}" y="${P.t}" width="${sw}" height="${ih}" fill="transparent" data-tip="${tip(o.labels[i], rows)}"/>` +
          `<g class="xh"><line x1="${X(i)}" x2="${X(i)}" y1="${P.t}" y2="${P.t + ih}" class="cross"/>${dots}</g></g>`;
      }
      return `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>` +
        yAxis(P, w, lo, hi, step, Y, yf) + xLabels(o.labels, X, h - 8, w) + body + slots + `</svg>`;
    });
  }

  /* ==========================================================================
     BARRAS (agrupadas / empilhadas) + linha opcional em eixo secundário
     ========================================================================== */
  function bars(el, o) {
    el._minH = fillOf(o, 260);
    mount(el, (w, H) => {
      const h = H || o.height || 260, P = { t: 22, r: o.line ? 46 : 12, b: 30, l: o.padL || 42 };
      const n = o.labels.length, S = o.series, stacked = !!o.stacked;
      let mx = 0, mn = 0;
      for (let i = 0; i < n; i++) {
        if (stacked) {
          let p = 0, q = 0;
          S.forEach(s => { const v = s.data[i]; if (v >= 0) p += v; else q += v; });
          mx = Math.max(mx, p); mn = Math.min(mn, q);
        } else S.forEach(s => { mx = Math.max(mx, s.data[i]); mn = Math.min(mn, s.data[i]); });
      }
      const { lo, hi, step } = niceScale(mn, mx * 1.06 || 1, 4);
      const iw = w - P.l - P.r, ih = h - P.t - P.b;
      const bw = iw / n, gw = bw * 0.78;
      const X = i => P.l + bw * i + bw / 2;
      const Y = v => P.t + (hi - v) / (hi - lo) * ih;
      const vf = o.fmt || (v => Fmt.num(v, 1));
      const per = stacked ? 1 : S.length, barW = Math.min(o.maxBar || 999, Math.max(3, stacked ? gw : gw / per - (per > 1 ? 3 : 0)));
      const gwEff = per > 1 ? gw : barW;                       // largura do grupo (centraliza quando há maxBar)
      let refBand = '';
      if (o.refBand) {
        const yt = Y(o.refBand.hi), yb = Y(o.refBand.lo);
        refBand = `<rect x="${P.l}" y="${yt}" width="${iw}" height="${yb - yt}" fill="rgba(60, 242, 160,.08)" class="fade"/>` +
          `<line x1="${P.l}" x2="${w - P.r}" y1="${yt}" y2="${yt}" stroke="rgba(60, 242, 160,.5)" stroke-dasharray="4 4"/><line x1="${P.l}" x2="${w - P.r}" y1="${yb}" y2="${yb}" stroke="rgba(60, 242, 160,.5)" stroke-dasharray="4 4"/>`;
      }
      const colorOf = (s, v, i, si) => s.color === 'sign' ? (v >= 0 ? C.pos : C.neg) : s.colors ? s.colors[i] : (s.color || SERIES[si % SERIES.length]);
      const gm = {}; let defs = '';
      const gid = c => gm[c] || (gm[c] = (() => { const id = uid('gb'); defs += grad(id, c, 1, .42); return id; })());

      let rects = '', labels = '';
      for (let i = 0; i < n; i++) {
        let pb = 0, nb = 0;
        S.forEach((s, si) => {
          const v = s.data[i], col = colorOf(s, v, i, si);
          let y0, y1, x;
          if (stacked) { x = X(i) - barW / 2; if (v >= 0) { y0 = pb; y1 = pb + v; pb = y1; } else { y0 = nb; y1 = nb + v; nb = y1; } }
          else { x = X(i) - gwEff / 2 + si * (gwEff / per) + (per > 1 ? 1.5 : 0); y0 = 0; y1 = v; }
          const top = Y(Math.max(y0, y1)), bot = Y(Math.min(y0, y1)), hh = Math.max(1.5, bot - top);
          rects += `<rect x="${x}" y="${top}" width="${barW}" height="${hh}" rx="${Math.min(5, barW / 2)}" fill="url(#${gid(col)})" class="bar ${v >= 0 ? 'pos' : 'neg'}" style="--d:${i * 45 + si * 70}ms;filter:drop-shadow(0 4px 10px ${col}55)"/>`;
          if (o.valueLabels && S.length === 1) {
            const ty = v >= 0 ? top - 6 : bot + 13;
            labels += `<text x="${X(i)}" y="${ty}" class="vlab" text-anchor="middle" style="--d:${i * 45 + 500}ms">${(o.vfmt || vf)(v)}</text>`;
          }
        });
      }

      /* linha secundária */
      let lineSvg = '', rAxis = '';
      if (o.line) {
        const L = o.line, sc2 = niceScale(L.min != null ? L.min : Math.min(...L.data), L.max != null ? L.max : Math.max(...L.data), 4);
        const Y2 = v => P.t + (sc2.hi - v) / (sc2.hi - sc2.lo) * ih;
        const pts = L.data.map((v, i) => [X(i), Y2(v)]);
        const lc = L.color || C.pink2;
        lineSvg = `<path d="${smoothPath(pts)}" pathLength="1" class="line" stroke="${lc}" style="filter:drop-shadow(0 0 7px ${lc}99);--d:.5s"/>` +
          pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="#062117" stroke="${lc}" stroke-width="2" class="fade" style="--d:${.9 + i * .04}s"/>`).join('');
        for (let v = sc2.lo; v <= sc2.hi + 1e-9; v += sc2.step) rAxis += `<text x="${w - P.r + 8}" y="${Y2(v) + 4}" class="axis" fill="${lc}">${ax(+v.toFixed(6))}${L.suffix || ''}</text>`;
      }

      let slots = '';
      for (let i = 0; i < n; i++) {
        let rows = S.map((s, si) => tipRow(colorOf(s, s.data[i], i, si), s.name, vf(s.data[i]))).join('');
        if (o.line) rows += tipRow(o.line.color || C.pink2, o.line.name, (o.line.fmt || vf)(o.line.data[i]));
        slots += `<rect x="${P.l + bw * i}" y="${P.t}" width="${bw}" height="${ih}" class="hov" data-tip="${tip(o.labels[i], rows)}"/>`;
      }
      return `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>` +
        yAxis(P, w, lo, hi, step, Y, o.yfmt) + refBand + rAxis + xLabels(o.labels, X, h - 8, w) + rects + labels + lineSvg + slots + `</svg>`;
    });
  }

  /* ==========================================================================
     CASCATA (waterfall)
     ========================================================================== */
  function waterfall(el, o) {
    el._minH = fillOf(o, 300);
    mount(el, (w, H) => {
      const h = H || o.height || 300, P = { t: 28, r: 8, b: o.bottom || 50, l: 40 };
      let cum = 0;
      const rows = o.items.map(it => {
        let a, b;
        if (it.total) { a = 0; b = it.value; cum = it.value; } else { a = cum; b = cum + it.value; cum = b; }
        return { ...it, a, b };
      });
      const mx = Math.max(0, ...rows.map(r => Math.max(r.a, r.b))), mn = Math.min(0, ...rows.map(r => Math.min(r.a, r.b)));
      const { lo, hi, step } = niceScale(mn, mx * 1.08, 4);
      const n = rows.length, iw = w - P.l - P.r, ih = h - P.t - P.b, bw = iw / n, barW = Math.min(88, bw * 0.7), tight = bw < 70;
      const X = i => P.l + bw * i + bw / 2, Y = v => P.t + (hi - v) / (hi - lo) * ih;
      const vf = o.fmt || (v => Fmt.num(v, 1));
      const idT = uid('wt'), idP = uid('wp'), idN = uid('wn');
      let defs = grad(idT, C.total, 1, .5) + grad(idP, C.pos, 1, .5) + grad(idN, C.neg, 1, .5);
      let body = '', lab = '';
      rows.forEach((r, i) => {
        const top = Y(Math.max(r.a, r.b)), hh = Math.max(2, Math.abs(Y(r.a) - Y(r.b)));
        const col = r.total ? C.total : r.value >= 0 ? C.pos : C.neg, id = r.total ? idT : r.value >= 0 ? idP : idN;
        body += `<rect x="${X(i) - barW / 2}" y="${top}" width="${barW}" height="${hh}" rx="6" fill="url(#${id})" class="bar ${r.total || r.value >= 0 ? 'pos' : 'neg'}" style="--d:${i * 70}ms;filter:drop-shadow(0 5px 12px ${col}55)" ` +
          `data-tip="${tip(r.label, tipRow(col, r.total ? 'Total' : r.value >= 0 ? 'Aumenta' : 'Reduz', (r.total ? '' : Fmt.signed(r.value, 1) + ' · ') + Fmt.mi(r.total ? r.value : r.value)))}"/>`;
        if (i < n - 1) body += `<line x1="${X(i) + barW / 2}" x2="${X(i + 1) - barW / 2}" y1="${Y(r.b)}" y2="${Y(r.b)}" class="conn"/>`;
        const txt = r.total ? vf(r.value) : Fmt.signed(r.value, 1);
        const up = r.total || r.value >= 0;
        lab += `<text x="${X(i)}" y="${up ? top - 7 : top + hh + 14}" class="vlab" text-anchor="middle" fill="${r.total ? '#fff' : col}" style="--d:${i * 70 + 500}ms">${txt}</text>`;
        wrap(r.short || r.label, 9).forEach((ln, k) => { lab += `<text x="${X(i)}" y="${h - P.b + 18 + k * 12}" class="axis" text-anchor="middle"${tight ? ' style="font-size:10px"' : ''}>${esc(ln)}</text>`; });
      });
      return `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${yAxis(P, w, lo, hi, step, Y)}${body}${lab}</svg>`;
    });
  }

  /* ==========================================================================
     ROSCA
     ========================================================================== */
  function donut(el, o) {
    mount(el, w => {
      const size = Math.min(w, o.size || 230), th = o.thick || size * 0.13, r = (size - th) / 2 - 6, c = size / 2;
      const total = o.items.reduce((s, i) => s + i.value, 0), gap = 1.1;
      let off = 0, segs = '';
      o.items.forEach((it, i) => {
        const pct = it.value / total * 100, len = Math.max(0.1, pct - gap);
        segs += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${th}" pathLength="100" class="seg" ` +
          `stroke-dasharray="${len} ${100 - len}" stroke-dashoffset="${-off - gap / 2}" transform="rotate(-90 ${c} ${c})" style="--d:${i * 110}ms;filter:drop-shadow(0 0 8px ${it.color}66)" ` +
          `data-tip="${tip(it.label, tipRow(it.color, o.unit ? 'Valor' : 'Participação', (o.fmt || (v => Fmt.num(v, 1)))(it.value)) + tipRow(it.color, 'Participação', Fmt.pct(pct)))}"/>`;
        off += pct;
      });
      const ctr = o.center ? `<text x="${c}" y="${c + 2}" text-anchor="middle" class="dn-big" font-size="${size * 0.13}">${esc(o.center.big)}</text>` +
        `<text x="${c}" y="${c + size * 0.1}" text-anchor="middle" class="dn-sm" font-size="${size * 0.058}">${esc(o.center.small || '')}</text>` : '';
      return `<svg class="ch center" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="${th}"/>${segs}${ctr}</svg>`;
    });
  }

  /* ==========================================================================
     MEDIDOR (semicírculo)
     ========================================================================== */
  function status(value, target, lowerBetter) {
    const ratio = lowerBetter ? target / value : value / target;
    return ratio >= 1 ? 'pos' : ratio >= 0.88 ? 'warn' : 'neg';
  }
  function gauge(el, o) {
    mount(el, w => {
      const s = Math.min(w, o.size || 270), cx = s / 2, cy = s * 0.54, r = s * 0.4, th = s * 0.075;
      const pct = clamp((o.value - o.min) / (o.max - o.min), 0, 1) * 100;
      const st = o.status || (o.target != null ? status(o.value, o.target, o.lowerBetter) : 'pos');
      const col = { pos: C.pos, warn: C.warn, neg: C.neg }[st];
      const arc = `M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`;
      let tick = '';
      if (o.target != null) {
        const tp = clamp((o.target - o.min) / (o.max - o.min), 0, 1), th2 = Math.PI - tp * Math.PI;
        const x1 = cx + (r - th * .85) * Math.cos(th2), y1 = cy - (r - th * .85) * Math.sin(th2);
        const x2 = cx + (r + th * .85) * Math.cos(th2), y2 = cy - (r + th * .85) * Math.sin(th2);
        tick = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="2.5" stroke-linecap="round" data-tip="${tip('Meta', tipRow('#fff', o.label || 'Meta', o.fmt(o.target)))}"/>`;
      }
      const ang = -90 + pct * 1.8, hh = cy + s * 0.2, id = uid('gg');
      return `<svg class="ch center" width="${s}" height="${hh}" viewBox="0 0 ${s} ${hh}"><defs>${grad(id, col, 1, .55, false)}</defs>` +
        `<path d="${arc}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${th}" stroke-linecap="round"/>` +
        `<path d="${arc}" fill="none" stroke="url(#${id})" stroke-width="${th}" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.max(.01, pct)} 100" class="seg" style="filter:drop-shadow(0 0 10px ${col}88)"/>` +
        tick +
        `<g class="needle" style="transform-origin:${cx}px ${cy}px;transform:rotate(${ang}deg)"><path d="M${cx - 4},${cy} L${cx},${cy - r + th * 1.3} L${cx + 4},${cy}Z" fill="#fff" opacity=".92"/></g>` +
        `<circle cx="${cx}" cy="${cy}" r="7" fill="#072a1d" stroke="${col}" stroke-width="3"/>` +
        `<text x="${cx}" y="${cy + s * 0.135}" text-anchor="middle" class="dn-big" font-size="${s * 0.09}" fill="${col}">${esc(o.fmt(o.value))}</text>` +
        `<text x="${cx - r}" y="${cy + s * 0.075}" text-anchor="middle" class="axis">${esc(o.minLabel != null ? o.minLabel : o.min)}</text>` +
        `<text x="${cx + r}" y="${cy + s * 0.075}" text-anchor="middle" class="axis">${esc(o.maxLabel != null ? o.maxLabel : o.max)}</text></svg>`;
    });
  }

  /* ==========================================================================
     ANEL de progresso (com marcador do planejado)
     ========================================================================== */
  function ring(el, o) {
    mount(el, () => {
      const s = o.size || 96, th = o.thick || 9, r = (s - th) / 2 - 3, c = s / 2;
      const col = o.color || C.pos;
      let mark = '';
      if (o.plan != null) {
        const a = o.plan / 100 * Math.PI * 2 - Math.PI / 2;
        mark = `<line x1="${c + (r - th * .8) * Math.cos(a)}" y1="${c + (r - th * .8) * Math.sin(a)}" x2="${c + (r + th * .8) * Math.cos(a)}" y2="${c + (r + th * .8) * Math.sin(a)}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
      }
      return `<svg class="ch center" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="${th}"/>` +
        `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${col}" stroke-width="${th}" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.max(.01, o.value)} 100" transform="rotate(-90 ${c} ${c})" class="seg" style="filter:drop-shadow(0 0 7px ${col}88)"/>${mark}` +
        `<text x="${c}" y="${c + 5}" text-anchor="middle" class="dn-big" font-size="${s * 0.2}">${Math.round(o.value)}%</text></svg>`;
    });
  }

  /* ==========================================================================
     SPARKLINE
     ========================================================================== */
  function spark(el, o) {
    mount(el, w => {
      const h = o.height || 42, P = 3, d = o.data;
      const mn = Math.min(...d), mx = Math.max(...d), rg = mx - mn || 1;
      const pts = d.map((v, i) => [P + i * (w - 2 * P) / (d.length - 1), P + (1 - (v - mn) / rg) * (h - 2 * P - 4) + 2]);
      const id = uid('sp'), col = o.color || C.info, line = smoothPath(pts);
      return `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${grad(id, col, .35, 0)}</defs>` +
        `<path d="${line} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h}Z" fill="url(#${id})" class="fade"/>` +
        `<path d="${line}" pathLength="1" class="line" stroke="${col}" stroke-width="2" style="filter:drop-shadow(0 0 5px ${col}99)"/>` +
        `<circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="3" fill="#fff" stroke="${col}" stroke-width="2" class="fade" style="--d:1s"/></svg>`;
    });
  }

  /* ==========================================================================
     HTML helpers
     ========================================================================== */
  function legend(items, fmt) {
    const tot = items.reduce((s, i) => s + i.value, 0);
    return '<ul class="lg">' + items.map(i =>
      `<li><i style="background:${i.color};box-shadow:0 0 10px ${i.color}88"></i><span>${esc(i.label)}</span><b>${fmt ? fmt(i.value) : Fmt.pct(i.value / tot * 100)}</b></li>`).join('') + '</ul>';
  }
  function hbars(items) {
    const mx = Math.max(...items.map(i => i.max != null ? i.max : i.value));
    return items.map((i, k) => {
      const pct = clamp(i.value / (i.max != null ? i.max : mx) * 100, 0, 100);
      return `<div class="hb"><div class="hb-top"><span>${esc(i.label)}</span><b style="color:${i.color}">${esc(i.text)}</b></div>` +
        `<div class="progress" role="progressbar" aria-valuenow="${pct.toFixed(0)}" aria-valuemin="0" aria-valuemax="100">` +
        `<div class="progress-bar" style="width:${pct}%;--c:${i.color};--d:${k * 80}ms"></div></div>${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</div>`;
    }).join('');
  }

  /* contadores animados */
  function countUp(root) {
    (root || document).querySelectorAll('[data-count]').forEach(el => {
      const to = parseFloat(el.dataset.count), d = parseInt(el.dataset.dec || '1', 10);
      const pre = el.dataset.pre || '', suf = el.dataset.suf || '';
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const dur = reduce ? 1 : 1300, t0 = performance.now();
      const step = t => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
        el.textContent = pre + Fmt.num(to * e, d) + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  g.Charts = { C, SERIES, area, bars, waterfall, donut, gauge, ring, spark, legend, hbars, countUp, dispose, status, uid, esc, tip, tipRaw, tipRow };
})(window);
