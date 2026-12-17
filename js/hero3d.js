/* ==========================================================================
   Hero 3D interativo (CSS 3D transforms puro, sem WebGL)
   - arraste para girar · parallax com o mouse · hover nas barras · troca de métrica animada
   - realizado = barra de vidro colorida (verde ≥ orçado, vermelho < orçado)
   - orçado   = barra fantasma translúcida atrás
   ========================================================================== */
(function (g) {
  'use strict';
  const W = 640, D = 300, N = 12, BW = 26, MAXH = 185;
  const RGB = { pos: '60, 242, 160', neg: '255, 107, 107' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => { const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }; // easeOutBack

  const MODES = {
    receita: { nome: 'Receita líquida', real: d => d.m.rl, orc: d => d.m.orcRl },
    ebitda: { nome: 'EBITDA', real: d => d.m.ebitda, orc: d => d.m.orcEb },
    ll: { nome: 'Lucro líquido', real: d => d.m.ll, orc: d => d.m.orcLl }
  };

  function cuboid(w, d, cls) {
    const e = document.createElement('div');
    e.className = 'cub ' + cls;
    e.style.width = w + 'px'; e.style.height = d + 'px';
    e.innerHTML = '<i class="f top"></i><i class="f fr"></i><i class="f bk"></i><i class="f lf"></i><i class="f rt"></i>';
    return e;
  }
  function billboard(cls, text) {
    const b = document.createElement('div');
    b.className = 'bb ' + cls;
    b.innerHTML = `<span>${text}</span>`;
    return b;
  }

  const H = {
    scene: null, stage: null, stats: null, raf: 0, bars: [], wall: null,
    mode: 'receita', data: null, base: { rx: 58, rz: -32 }, cur: { rx: 58, rz: -32 }, par: { x: 0, y: 0 }, drag: null, tween: 0, off: [],

    init(scene, stats, data) {
      this.destroy();
      this.scene = scene; this.stats = stats; this.data = data;
      scene.innerHTML = '';
      const orb = document.createElement('div'); orb.className = 'orb'; scene.appendChild(orb);
      for (let i = 0; i < 7; i++) {
        const s = document.createElement('i'); s.className = 'spark-dot';
        s.style.cssText = `left:${8 + Math.random() * 84}%;top:${6 + Math.random() * 60}%;animation-delay:${-Math.random() * 4}s;transform:scale(${.6 + Math.random()})`;
        scene.appendChild(s);
      }
      const hint = document.createElement('div'); hint.className = 'hint';
      hint.textContent = 'Passe o mouse nas barras para ver os valores'; scene.appendChild(hint);

      const stage = this.stage = document.createElement('div');
      stage.className = 'hero-stage';
      const glow = document.createElement('div'); glow.className = 'glow-floor'; stage.appendChild(glow);
      const slab = cuboid(W, D, 'slab'); slab.style.setProperty('--h', '14px'); slab.style.transform = 'translateZ(-14px)'; stage.appendChild(slab);

      this.wall = document.createElement('div'); this.wall.className = 'backwall'; stage.appendChild(this.wall);

      this.bars = [];
      for (let i = 0; i < N; i++) {
        const cx = (i + .5) * W / N;
        const ghost = cuboid(BW + 2, BW + 2, 'ghost');
        ghost.style.left = (cx - BW / 2 - 1) + 'px'; ghost.style.top = (D * .3 - BW / 2 - 1) + 'px';
        const real = cuboid(BW, BW, 'real');
        real.style.left = (cx - BW / 2) + 'px'; real.style.top = (D * .68 - BW / 2) + 'px';
        const m = billboard('m', Data.MESES[i]); m.style.cssText = `--x:${cx}px;--y:${D + 18}px;--z:0px`;
        const v = billboard('v', '0'); v.style.cssText = `--x:${cx}px;--y:${D * .68}px;--z:30px`;
        stage.append(ghost, real, m, v);
        this.bars.push({ real, ghost, v, cx, hr: 0, ho: 0 });
      }
      scene.appendChild(stage);
      this.bind();
      this.fit();
      this.setData(data, this.mode, true);
      this.loop();
    },

    fit() {
      if (!this.scene) return;
      const f = clamp(this.scene.clientWidth / 800, .42, 1.12);
      this.stage.style.setProperty('--fit', f.toFixed(3));
    },

    /* vista fixa (sem girar): só reajusta o tamanho ao redimensionar a janela */
    bind() {
      const self = this, fn = () => self.fit();
      window.addEventListener('resize', fn);
      self.off.push(() => window.removeEventListener('resize', fn));
    },

    loop() {
      this.stage.style.setProperty('--rz', this.base.rz + 'deg');
      this.stage.style.setProperty('--rx', this.base.rx + 'deg');
    },

    setMode(m) { this.mode = m; this.setData(this.data, m, false); },

    setData(d, mode, first) {
      this.data = d; this.mode = mode || this.mode;
      const M = MODES[this.mode], real = M.real(d), orc = M.orc(d);
      const mx = Math.max(...real.map(Math.abs), ...orc.map(Math.abs)) || 1, k = MAXH / mx;
      const to = real.map((v, i) => ({ hr: v * k, ho: orc[i] * k, ok: v >= orc[i] }));
      this.bars.forEach((b, i) => {
        b.ok = to[i].ok;
        b.real.style.setProperty('--c', to[i].ok ? RGB.pos : RGB.neg);
        const pct = (real[i] - orc[i]) / Math.abs(orc[i]) * 100;
        b.real.setAttribute('data-tip', Charts.tipRaw(`${Data.MESES[i]} · ${M.nome}`,
          Charts.tipRow(to[i].ok ? Charts.C.pos : Charts.C.neg, 'Realizado', Fmt.mi(real[i], 2)) +
          Charts.tipRow('#BFE5CF', 'Orçado', Fmt.mi(orc[i], 2)) +
          Charts.tipRow(to[i].ok ? Charts.C.pos : Charts.C.neg, 'Variação', Fmt.signed(pct, 1) + '%')));
        b.ghost.setAttribute('data-tip', Charts.tipRaw(`${Data.MESES[i]} · orçado`, Charts.tipRow('#BFE5CF', M.nome + ' orçada', Fmt.mi(orc[i], 2))));
        b.v.firstChild.textContent = Fmt.num(real[i], 1);
      });
      this.drawWall(real, M);
      this.drawStats(real, orc, M);
      this.animate(to, first);
    },

    animate(to, first) {
      cancelAnimationFrame(this.tween);
      const from = this.bars.map(b => ({ hr: b.hr, ho: b.ho })), t0 = performance.now(), dur = reduce ? 1 : (first ? 1700 : 1000);
      const set = (b, hr, ho) => {
        b.hr = hr; b.ho = ho;
        const ar = Math.abs(hr), ao = Math.abs(ho);
        b.real.style.setProperty('--h', ar.toFixed(2) + 'px'); b.real.style.transform = `translateZ(${hr < 0 ? -ar : 0}px)`;
        b.ghost.style.setProperty('--h', ao.toFixed(2) + 'px'); b.ghost.style.transform = `translateZ(${ho < 0 ? -ao : 0}px)`;
        b.v.style.setProperty('--z', (hr >= 0 ? hr + 22 : 22) + 'px');
      };
      const step = now => {
        let done = true;
        this.bars.forEach((b, i) => {
          const k = clamp((now - t0 - i * 38) / dur, 0, 1);
          if (k < 1) done = false;
          const e = ease(k);
          set(b, from[i].hr + (to[i].hr - from[i].hr) * e, from[i].ho + (to[i].ho - from[i].ho) * e);
        });
        if (!done) this.tween = requestAnimationFrame(step);
      };
      this.tween = requestAnimationFrame(step);
    },

    drawWall(real, M) {
      let acc = 0; const ys = real.map(v => (acc += v));
      const w = W, h = 250, P = { l: 52, r: 24, t: 54, b: 34 };
      const mn = Math.min(0, ...ys), mx = Math.max(...ys);
      const X = i => P.l + i * (w - P.l - P.r) / (N - 1), Y = v => P.t + (mx - v) / (mx - mn || 1) * (h - P.t - P.b);
      const pts = ys.map((v, i) => [X(i), Y(v)]);
      const path = 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' L');
      const gid = Charts.uid('hw');
      let ticks = '';
      for (let k = 0; k <= 3; k++) {
        const v = mn + (mx - mn) * k / 3, y = Y(v);
        ticks += `<line x1="${P.l}" x2="${w - P.r}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 5"/><text x="${P.l - 10}" y="${y + 4}" class="axis" text-anchor="end">${Fmt.num(v, 0)}</text>`;
      }
      const xl = [0, 2, 4, 6, 8, 10, 11].map(i => `<text x="${X(i)}" y="${h - 12}" class="axis" text-anchor="middle">${Data.MESES[i]}</text>`).join('');
      this.wall.innerHTML = `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8F3DC" stop-opacity=".5"/><stop offset="1" stop-color="#2FA58A" stop-opacity="0"/></linearGradient></defs>` +
        `<text x="${P.l}" y="26" fill="#fff" font-family="Space Grotesk" font-weight="600" font-size="14">Acumulado no ano · ${M.nome}</text>` +
        `<text x="${P.l}" y="42" class="axis">R$ milhões</text>${ticks}${xl}` +
        `<path d="${path} L${X(N - 1)},${Y(Math.max(mn, 0))} L${X(0)},${Y(Math.max(mn, 0))}Z" fill="url(#${gid})"/>` +
        `<path d="${path}" pathLength="1" class="line" stroke="#D8F3DC" style="filter:drop-shadow(0 0 8px #95D5B2)"/>` +
        pts.map((p, i) => i % 2 ? '' : `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff"/>`).join('') +
        `<circle cx="${pts[N - 1][0]}" cy="${pts[N - 1][1]}" r="6" fill="#fff" stroke="#95D5B2" stroke-width="3"/></svg>`;
    },

    drawStats(real, orc, M) {
      if (!this.stats) return;
      const bi = real.indexOf(Math.max(...real)), wi = real.indexOf(Math.min(...real));
      const tr = Data.sum(real), to = Data.sum(orc), dv = (tr - to) / Math.abs(to) * 100;
      const cell = (l, v, s, cls) => `<div class="hstat"><small>${l}</small><b class="${cls || ''}">${v}</b><small>${s}</small></div>`;
      this.stats.innerHTML =
        cell('Melhor mês', Fmt.mi(real[bi], 1), Data.MESES[bi], 'pos-t') +
        cell('Pior mês', Fmt.mi(real[wi], 1), Data.MESES[wi], real[wi] < 0 ? 'neg-t' : 'warn-t') +
        cell('Média mensal', Fmt.mi(tr / N, 1), M.nome, '') +
        cell('Acumulado vs. orçado', Fmt.signed(dv, 1) + '%', `${Fmt.mi(tr, 1)} de ${Fmt.mi(to, 1)}`, dv >= 0 ? 'pos-t' : 'neg-t');
    },

    destroy() {
      cancelAnimationFrame(this.raf); cancelAnimationFrame(this.tween);
      this.off.forEach(f => f()); this.off = [];
      document.body.classList.remove('dragging');
      this.scene = null;
    }
  };

  g.Hero = H;
})(window);
