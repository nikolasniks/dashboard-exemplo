/* ==========================================================================
   Hero 3D interativo (CSS 3D transforms puro, sem WebGL)
   - arraste para girar · parallax com o mouse · hover nas barras · troca de métrica animada
   - realizado = barra de vidro colorida (verde ≥ orçado, vermelho < orçado)
   - orçado   = barra fantasma translúcida atrás
   ========================================================================== */
(function (g) {
  'use strict';
  const N = 12;
  let W = 640, D = 300, BW = 26, MAXH = 185, WH = 250;   // geometria: recalculada conforme a largura do cartão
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
    mode: 'receita', data: null, base: { rx: 60, rz: 0 }, cur: { rx: 60, rz: 0 }, par: { x: 0, y: 0 }, drag: null, tween: 0, off: [],

    init(scene, stats, data) {
      this.destroy();
      this.scene = scene; this.stats = stats; this.data = data;
      this.geo = this.calc(); this.applyGeo(this.geo);
      scene.innerHTML = '';
      for (let i = 0; i < 7; i++) {
        const s = document.createElement('i'); s.className = 'spark-dot';
        s.style.cssText = `left:${8 + Math.random() * 84}%;top:${6 + Math.random() * 60}%;animation-delay:${-Math.random() * 4}s;transform:scale(${.6 + Math.random()})`;
        scene.appendChild(s);
      }
      const hint = document.createElement('div'); hint.className = 'hint';
      hint.textContent = matchMedia('(hover: none)').matches ? 'Toque nas barras para ver os valores' : 'Passe o mouse nas barras para ver os valores'; scene.appendChild(hint);

      const stage = this.stage = document.createElement('div');
      stage.className = 'hero-stage';
      stage.style.cssText = `top:${this.geo.c}px;width:${W}px;height:${D}px;margin:${-D / 2}px 0 0 ${-W / 2}px`;

      this.wall = document.createElement('div'); this.wall.className = 'backwall';
      this.wall.style.cssText = `width:${W}px;height:${WH}px;top:${-WH}px`; stage.appendChild(this.wall);

      this.bars = [];
      for (let i = 0; i < N; i++) {
        const cx = (i + .5) * W / N;
        const ghost = cuboid(BW + 2, BW + 2, 'ghost');
        ghost.style.left = (cx - BW / 2 - 1) + 'px'; ghost.style.top = (D * .3 - BW / 2 - 1) + 'px';
        const real = cuboid(BW, BW, 'real');
        real.style.left = (cx - BW / 2) + 'px'; real.style.top = (D * .68 - BW / 2) + 'px';
        const m = billboard('m', Data.MESES[i]); m.style.cssText = `--x:${cx}px;--y:${D * .68 + BW / 2 + 22}px;--z:0px`;
        const v = billboard('v', '0'); v.style.cssText = `--x:${cx}px;--y:${D * .68}px;--z:30px`;
        // faces com a altura máxima; a altura real é um scale3d no eixo Z (veja animate)
        for (const el of [ghost, real]) { el.style.setProperty('--h', MAXH + 'px'); el.style.transform = 'scale3d(1,1,.001)'; }
        v.style.transform = this.labelT(cx, 22);
        stage.append(ghost, real, m, v);
        this.bars.push({ real, ghost, v, cx });
      }
      scene.appendChild(stage);
      this.bind();
      scene.style.height = this.geo.S + 'px';
      stage.style.setProperty('--fit', this.geo.f.toFixed(3));
      stage.style.setProperty('--ls', this.geo.ls.toFixed(3));
      void stage.offsetWidth;            // fixa o estado inicial (barras zeradas) antes de animar
      this.setData(data, this.mode, true);
      this.loop();
    },

    /* o piso ocupa a largura do cartão (até 1300px); em telas estreitas mantém 640px e reduz a escala */
    calc() {
      const sw = this.scene.clientWidth;
      if (sw <= 720) {
        /* celular: mesma vista do desktop (barras finas), só um pouco maior que o simples encolhimento:
           o piso passa de 600 px (tela de 360) a 640 px (720) e a escala sobe até 1. Como a escala deixa
           os textos miúdos, os números e os meses crescem por --ls (tamanho aparente ~10,4 px).
           Em 720 px chega exatamente nos valores do desktop (sem salto). */
        const t = clamp((sw - 360) / 360, 0, 1);
        const w = 600 + t * 40, d = Math.round(280 + t * 20), wh = Math.round(240 + t * 10);
        const f = clamp(sw / (w + 36), .4, 1);
        const c = Math.round(70 + f * (.25 * d + .866 * wh));
        return { W: Math.round(w), D: d, WH: wh, MAXH: Math.round(170 + t * 15), BW: Math.round(w / N * .46), f, ls: clamp(10.4 / (11 * f), 1, 1.75), c, S: Math.round(c + f * .25 * d + 90) };
      }
      const f = 1;
      const w = Math.min(sw - 90, 1300), k = (w - 640) / 660;
      const d = Math.round(300 + k * 110), wh = Math.round(250 + k * 70);
      const c = Math.round(70 + f * (.25 * d + .866 * wh));   // centro do piso: a parede de vidro nunca invade o título
      return { W: Math.round(w), D: d, WH: wh, MAXH: Math.round(185 + k * 60), BW: Math.round(w / N * .46), f, ls: 1, c, S: Math.round(c + f * .25 * d + 90) };
    },
    applyGeo(g) { W = g.W; D = g.D; WH = g.WH; MAXH = g.MAXH; BW = g.BW; },

    /* vista fixa (sem girar). Acompanha a largura do PRÓPRIO cartão (e não só a janela): abrir ou recolher
       o menu lateral muda o cartão sem disparar "resize" da janela, e o gráfico ficava cortado.
       Enquanto a largura muda, encolhe na hora (sem cortar); ao parar, refaz a cena no tamanho certo. */
    bind() {
      const self = this; let t;
      const ro = new ResizeObserver(() => {
        if (!self.scene || !self.stage) return;
        const sw = self.scene.clientWidth, need = (W + 36) * self.geo.f;
        if (sw < need - 1) self.stage.style.setProperty('--fit', (self.geo.f * sw / need).toFixed(3));
        clearTimeout(t);
        t = setTimeout(() => {
          if (!self.scene) return;
          const g = self.calc();
          if (Math.abs(g.W - W) > 24 || Math.abs(g.f - self.geo.f) > .02) self.init(self.scene, self.stats, self.data);
          else self.stage.style.setProperty('--fit', self.geo.f.toFixed(3));
        }, 140);
      });
      ro.observe(self.scene);
      self.off.push(() => { clearTimeout(t); ro.disconnect(); });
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

    /* posição do rótulo de valor (sempre de frente para quem olha) */
    labelT(cx, z) { return `translate3d(${cx}px, ${D * .68}px, ${z}px) rotateZ(${-this.base.rz}deg) rotateX(${-this.base.rx}deg)`; },

    /* barras animadas só com transform + transition CSS: roda na placa de vídeo, sem JavaScript por quadro */
    animate(to, first) {
      const dur = reduce ? 0 : (first ? 1700 : 1000);
      const put = (el, h, delay) => {
        const k = Math.max(Math.abs(h) / MAXH, .001);
        el.style.transitionDuration = dur + 'ms'; el.style.transitionDelay = delay + 'ms';
        el.style.transform = `translateZ(${h < 0 ? -MAXH * k : 0}px) scale3d(1,1,${k.toFixed(4)})`;
      };
      this.bars.forEach((b, i) => {
        const delay = reduce ? 0 : i * 38;
        put(b.real, to[i].hr, delay); put(b.ghost, to[i].ho, delay);
        b.v.style.transitionDuration = dur + 'ms'; b.v.style.transitionDelay = delay + 'ms';
        b.v.style.transform = this.labelT(b.cx, to[i].hr >= 0 ? to[i].hr + 22 : 22);
      });
    },

    drawWall(real, M) {
      let acc = 0; const ys = real.map(v => (acc += v));
      const w = W, h = WH, P = { l: 52, r: 24, t: 28, b: 34 };
      const mn = Math.min(0, ...ys), mx = Math.max(...ys);
      const X = i => P.l + i * (w - P.l - P.r) / (N - 1), Y = v => P.t + (mx - v) / (mx - mn || 1) * (h - P.t - P.b);
      const pts = ys.map((v, i) => [X(i), Y(v)]);
      const path = 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' L');
      const gid = Charts.uid('hw');
      let ticks = '';
      for (let k = 0; k <= 3; k++) {
        const v = mn + (mx - mn) * k / 3, y = Y(v);
        ticks += `<line x1="${P.l - 4}" x2="${w - P.r}" y1="${y}" y2="${y}" stroke="rgba(216,243,220,.42)" stroke-width="1.4" stroke-dasharray="7 7" style="filter:drop-shadow(0 0 4px rgba(149,213,178,.45))"/><text x="${P.l - 12}" y="${y + 4}" class="axis" text-anchor="end" style="fill:rgba(216,243,220,.8);font-weight:600;font-size:calc(11px * var(--ls, 1))">${Fmt.num(v, 0)}</text>`;
      }
      this.wall.innerHTML = `<svg class="ch" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D8F3DC" stop-opacity=".5"/><stop offset="1" stop-color="#2FA58A" stop-opacity="0"/></linearGradient></defs>` +
        `${ticks}` +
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
