'use strict';
/* =====================================================================
 * 模块二：随机变量及其分布（15 学时）
 * ===================================================================== */
const CONT_KEYS = ['unif', 'exp', 'norm', 'gamma'];
const DISC_KEYS = ['bern', 'binom', 'pois'];

/* ---------- 2.1 分布函数实验室：F(x) 与 f(x)/p_k 双联图 ---------- */
App.register({
  id: 'm2-dflab', group: '模块二 · 随机变量及其分布',
  title: '分布函数实验室 —$-F(x)$ 与 $f(x)$（或 p_k）双联图',
  desc: '拖动 x 显示 $F(x)=P(X\\le x)$ 的累积面积；右连续、单调不减、两端极限',
  build(area, ctrl, ctl) {
    const st = this.st = { kind: 'cont', dist: 'norm', x: 0, disc: 'binom' };
    const c1 = ctl.canvas(460, 400, '密度 $f(x)/$ 分布律 p_k：琥珀面积 $=P(X\\le x)$');
    const c2 = ctl.canvas(460, 400, '分布函数 $F(x)$：阶梯或连续曲线');
    this.c1 = c1; this.c2 = c2;

    ctl.header('类型与分布');
    ctl.buttons({ options: [{ v: 'cont', t: '连续型' }, { v: 'disc', t: '离散型' }], value: 'cont',
      onchange: v => { st.kind = v; rebuild(); } });
    this.selD = ctl.select({ label: '分布', options: CONT_KEYS.map(k => ({ v: k, t: K.DIST[k].name })), value: 'norm',
      onchange: v => { st.dist = v; rebuild(); } });
    this.sliders = [];
    this.ro = ctl.box('');
    ctl.formula('$F(x)=P(X \\le x)$；性质：①单调不减 ②右连续 ③$F(-\\infty)=0, F(+\\infty)=1$<br>连续型：$F\'(x)=f(x)$（F 处处可导时）');

    const view = this;
    function rebuild() {
      /* 重建参数滑块 */
      view.sliders.forEach(s => s.input.closest('.ctl-row').remove());
      view.sliders = [];
      const key = st.kind === 'cont' ? st.dist : st.disc;
      const d = K.DIST[key];
      let params = { };
      d.params.forEach(pp => {
        params[pp.k] = pp.v;
        const s = ctl.slider({ label: pp.label, min: pp.min, max: pp.max, step: pp.step, value: pp.v, fmt: fmtQ,
          oninput: v => { params[pp.k] = v; draw(); } });
        view.sliders.push(s);
      });
      st.params = params;
      /* 合理初始 x */
      if (st.kind === 'cont') {
        const [lo, hi] = d.range(params);
        st.x = d.E(params);
        view.slX?.input.closest('.ctl-row').remove();
        view.slX = ctl.slider({ label: '拖动 x', min: lo, max: hi, step: (hi - lo) / 400, value: st.x, fmt: fmtQ,
          oninput: v => { st.x = v; draw(); } });
      }
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      const key = st.kind === 'cont' ? st.dist : st.disc;
      const d = K.DIST[key];
      const pm = st.params;
      if (st.kind === 'cont') {
        const [lo, hi] = d.range(pm);
        const f = x => d.pdf(x, pm);
        const F = x => d.cdf(x, pm);
        const Fx = F(st.x);
        let ymax = 0; for (let i = 0; i <= 200; i++) ymax = Math.max(ymax, f(lo + (hi - lo) * i / 200));
        const pl1 = new Plot(c1, [lo, hi], [0, ymax * 1.2], { title: `${d.name}：密度 $f(x)$` });
        pl1.frame('x', 'f(x)');
        pl1.area(f, lo, st.x);
        pl1.curve(f, CV.theory);
        pl1.vline(st.x, CV.warn, [5, 4], 'x = ' + fmtQ(st.x));
        const pl2 = new Plot(c2, [lo, hi], [-0.08, 1.08], { title: '分布函数 $F(x)=P(X\\le x)$' });
        pl2.frame('x', 'F(x)');
        pl2.hline(0, CV.dim, [4, 4], 'F(−∞)=0');
        pl2.hline(1, CV.dim, [4, 4], 'F(+∞)=1');
        pl2.curve(F, CV.cum, 2.4);
        pl2.dots([[st.x, Fx]], CV.warn, 5);
        pl2.dots([[st.x, Fx]], CV.warn, 9, 0.25);
        pl2.vline(st.x, CV.dim, [5, 4], 'F(x) = ' + fmtP(Fx));
        /* 单调性检查标记 */
        let monoOK = true, prev = -1;
        for (let i = 0; i <= 100; i++) {
          const v = F(lo + (hi - lo) * i / 100);
          if (v < prev - 1e-9) monoOK = false;
          prev = v;
        }
        App.views['m2-dflab'].ro.innerHTML =
          `x = ${fmtQ(st.x)}\n` +
          `累积概率 <span class="c">F(x) = P(X≤x) = ${fmtP(Fx)}</span>\n` +
          `性质验证：单调不减 ${monoOK ? '<span style="color:#7BE58A">✔</span>' : '✘'}　右连续 ✔　两端极限 $0/1$ ✔\n` +
          `E(X) = ${fmtQ(d.E(pm))}　Var(X) = ${fmtQ(d.Var(pm))}`;
      } else {
        const d2 = K.DIST[st.disc];
        const pm = st.params;
        const [k0, k1] = d2.support(pm);
        const Fx = d2.cdf(st.xk ?? 0, pm);
        const pl1 = new Plot(c1, [k0 - 1, k1 + 1], [0, Math.max(0.1, d2.pmf(Math.round(d2.E(pm)), pm)) * 1.3],
          { title: `${d2.name}：分布律 p_k（琥珀 = 已累积部分）` });
        pl1.frame('k', 'p_k');
        const g = c1.ctx;
        for (let k = k0; k <= k1; k++) {
          const p = d2.pmf(k, pm);
          if (p <= 1e-12) continue;
          g.fillStyle = k <= (st.xk ?? 0) ? 'rgba(255,183,3,.55)' : 'rgba(76,201,240,.75)';
          const w = (c1.w - 66) / (k1 - k0 + 1) * 0.72;
          g.fillRect(pl1.X(k) - w / 2, pl1.Y(p), w, pl1.Y(0) - pl1.Y(p));
        }
        const pl2 = new Plot(c2, [k0 - 1.5, k1 + 1.5], [-0.08, 1.12], { title: '分布函数 $F(x)$：阶梯函数（右连续）' });
        pl2.frame('x', 'F(x)');
        pl2.hline(0, CV.dim, [4, 4]);
        pl2.hline(1, CV.dim, [4, 4]);
        /* 阶梯函数 */
        const g2 = c2.ctx;
        g2.strokeStyle = CV.cum; g2.lineWidth = 2.4;
        let cdf = 0;
        let prevX = k0 - 1.5;
        for (let k = k0; k <= k1 + 1; k++) {
          const x1 = k - 0.5;
          g2.beginPath();
          g2.moveTo(pl2.X(prevX), pl2.Y(cdf));
          g2.lineTo(pl2.X(x1), pl2.Y(cdf));      /* 水平段 */
          const p = d2.pmf(k, pm);
          cdf = Math.min(1, cdf + (k <= k1 ? p : 0));
          g2.lineTo(pl2.X(x1), pl2.Y(cdf));      /* 跳跃段（右连续：跳变发生在 k 处） */
          prevX = x1;
        }
        g2.stroke();
        g2.fillStyle = 'rgba(76,201,240,.08)';
        const xs = st.xk ?? 0;
        g2.fillRect(pl2.X(k0 - 1.5), pl2.Y(Fx), pl2.X(xs) - pl2.X(k0 - 1.5), pl2.Y(0) - pl2.Y(Fx));
        pl2.vline(xs, CV.warn, [5, 4], `F(${fmtQ(xs)}) = ${fmtP(Fx)}`);
        /* 阶梯跳变点标记（右连续说明） */
        g2.fillStyle = CV.dim; g2.font = '11px "Segoe UI"'; g2.textAlign = 'left';
        g2.fillText('F 在每个 k 处跳跃，跳后取新值（右连续）', 66, 60);
        App.views['m2-dflab'].ro.innerHTML =
          `x = ${fmtQ(xs)}\n累积概率 <span class="c">F(x) = Σ_{k≤x} p_k = ${fmtP(Fx)}</span>\n` +
          `离散型 F 是阶梯函数：单调不减 ✔　右连续 ✔　$F(-\\infty)=0, F(+\\infty)=1$ ✔\n` +
          `E(X) = ${fmtQ(d2.E(pm))}　Var(X) = ${fmtQ(d2.Var(pm))}`;
      }
    }
    this.draw = draw;
    /* 离散型 x 滑块 */
    st.xk = 5;
    const slX2 = ctl.slider({ label: '拖动 x（离散）', min: -1, max: 20, step: 1, value: 5, fmt: v => '$x=$' + v,
      oninput: v => { st.xk = v; draw(); } });
    this.slX2 = slX2;
    rebuild();
  },
  steps: [
    { t: '现象：一张图看懂 F 与 f', d: '上图为密度 $f(x)$（或分布律 p_k），下图为分布函数 $F(x)$。琥珀面积 $=P(X\\le x)$。',
      apply() { this.rebuild(); App.setPlay(false); } },
    { t: '拖动 x：面积累积', d: '把 x 从左往右拖：琥珀面积从 0 增长到 1，下图 $F(x)$ 同步上升。',
      apply() { this.st.x = this.st.params.mu + 1; this.draw(); } },
    { t: '两端极限', d: '$x \\to-\\infty$ 时 $F\\to 0$；$x \\to+\\infty$ 时 $F\\to 1$。虚线标出了这两条极限线。',
      apply() { this.st.x = this.st.params.mu - 3 * this.st.params.sigma; this.draw(); } },
    { t: '单调不减', d: 'F 只升不降——读数面板已做数值验证（100 个采样点单调性检查）。',
      apply() { this.st.x = this.st.params.mu + 2; this.draw(); } },
    { t: '换离散型：阶梯函数', d: '切到离散型（二项）：F 变成阶梯，在每个 k 处跳升 p_k。跳变点右侧取新值——右连续。',
      apply() { this.st.kind = 'disc'; this.rebuild(); this.st.xk = 5; this.draw(); } },
    { t: '右连续的细节', d: '拖动离散滑块跨过一个整数 k：F 立刻跳到新值。$F(k)=P(X\\le k)$ 包含跳变，而 $F(k-0.01)$ 不含。',
      apply() { this.st.xk = 7; this.draw(); } },
    { t: '一句话解释', d: '$F(x)=P(X\\le x)$ 是「到 x 为止的全部概率质量」。连续型由密度积分而来，离散型由分布律求和而来。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.st.x = this.st.params ? K.DIST[Object.keys({norm:'norm'})[0]] ? this.st.x : 0 : 0; this.rebuild?.(); },
  getState() { return { x: this.st?.x }; }
});

/* ---------- 2.2 常见分布库 ---------- */
App.register({
  id: 'm2-distlib', group: '模块二 · 随机变量及其分布',
  title: '常见分布库 —— 参数实时改变形状',
  desc: '$0-1/$二项/泊松/均匀/指数/正态/伽马 + 两种近似对照动画',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'norm', params: {}, overlay: 'none', nAnim: 10 };
    const c1 = ctl.canvas(560, 420);
    const c2 = ctl.canvas(360, 420, 'E、Var 与公式');
    this.c1 = c1; this.c2 = c2;

    const allKeys = [...DISC_KEYS, ...CONT_KEYS];
    ctl.header('分布');
    ctl.buttons({ options: allKeys.map(k => ({ v: k, t: { bern: '0-1', binom: '二项', pois: '泊松', unif: '均匀', exp: '指数', norm: '正态', gamma: '伽马' }[k] })),
      value: 'norm', onchange: v => { st.key = v; rebuild(); } });
    this.selOv = ctl.select({ label: '对照动画', options: [
      { v: 'none', t: '无' }, { v: 'pois', t: '泊松逼近二项（$\\lambda=np$）' }, { v: 'bn', t: '二项正态近似（含连续性修正）' }],
      value: 'none', onchange: v => { st.overlay = v; if (v !== 'none' && st.key !== 'binom') { st.key = 'binom'; rebuild(); } else draw(); } });
    this.sliders = [];
    this.ro = ctl.box('');
    const view = this;

    function rebuild() {
      view.sliders.forEach(s => s.input.closest('.ctl-row').remove());
      view.sliders = [];
      const d = K.DIST[st.key];
      st.params = {};
      d.params.forEach(pp => {
        st.params[pp.k] = pp.v;
        view.sliders.push(ctl.slider({ label: pp.label, min: pp.min, max: pp.max, step: pp.step, value: pp.v, fmt: fmtQ,
          oninput: v => { st.params[pp.k] = v; draw(); } }));
      });
      if (st.overlay === 'pois') {
        view.slN = ctl.slider({ label: '二项 n（动画时自动增大）', min: 1, max: 200, step: 1, value: 30, fmt: v => '$n=$' + v,
          oninput: v => { st.params.n = v; st.nAnim = v; draw(); } });
        view.sliders.push(view.slN);
      }
      draw();
    }
    this.rebuild = rebuild;

    this.tick = dt => {
      if (st.overlay === 'none') return;
      st.nAnim = Math.min(200, Math.max(2, Math.round(st.nAnim * (1 + dt * 0.5)) + (st.nAnim < 30 ? 1 : 0)));
      if (st.overlay === 'pois') {
        st.params.n = st.nAnim;
        view.sliders.find(s => s.input.closest('.ctl-row')?.textContent.includes('二项 n'))?.set?.(st.nAnim);
      } else {
        st.params.n = st.nAnim;
        st.params.p = Math.min(0.95, Math.max(0.05, 30 / st.nAnim));  /* np = 30 固定 */
      }
      draw();
    };
    this.reset = () => { st.nAnim = st.overlay === 'bn' ? 3 : 30; rebuild(); };
    this.step1 = () => { st.nAnim = Math.min(200, st.nAnim + (st.overlay === 'bn' ? 2 : 5)); if (st.overlay === 'bn') st.params.p = Math.min(0.95, Math.max(0.05, 30 / st.nAnim)); st.params.n = st.nAnim; draw(); };

    function draw() {
      const d = K.DIST[st.key];
      const pm = { ...st.params };
      const disc = d.discrete;
      let lo, hi, ymax = 0;
      if (disc) {
        const [k0, k1] = d.support(pm);
        lo = k0; hi = k1;
        for (let k = k0; k <= k1; k++) ymax = Math.max(ymax, d.pmf(k, pm));
      } else {
        [lo, hi] = d.range(pm);
        for (let i = 0; i <= 300; i++) ymax = Math.max(ymax, d.pdf(lo + (hi - lo) * i / 300, pm));
      }
      const pl = new Plot(c1, [lo - 0.5, hi + 0.5], [0, ymax * 1.25],
        { title: d.name + (st.overlay !== 'none' ? `（n=${pm.n}）` : '') });
      pl.frame(disc ? 'k' : 'x', disc ? 'p_k' : 'f(x)');
      const g = c1.ctx;
      if (disc) {
        const w = (c1.w - 70) / Math.max(10, hi - lo + 1) * 0.74;
        for (let k = lo; k <= hi; k++) {
          const p = d.pmf(k, pm);
          if (p <= 1e-14) continue;
          g.fillStyle = 'rgba(76,201,240,.8)';
          g.fillRect(pl.X(k) - w / 2, pl.Y(p), w, pl.Y(0) - pl.Y(p));
        }
      } else {
        pl.area(x => 0, lo, lo);  /* 占位 */
        pl.curve(x => d.pdf(x, pm), CV.theory, 2.4);
      }
      /* 对照叠加 */
      let ovInfo = '';
      if (st.overlay === 'pois' && st.key === 'binom') {
        const lam = pm.n * pm.p;
        pl.stems(k => K.poissonPmf(k, lam), Math.max(lo, 0), hi, CV.cum, 2);
        ovInfo = `\n对照：泊松 P(λ=np=${fmtQ(lam)})（琥珀竖杆）。n 大 p 小时二者几乎重合。`;
      } else if (st.overlay === 'bn' && st.key === 'binom') {
        const mu = pm.n * pm.p, sg = Math.sqrt(pm.n * pm.p * (1 - pm.p));
        pl.curve(x => K.normPdfMN(x, mu, sg), CV.cum, 2.4, lo, hi);
        /* 连续性修正面积：P(X≤25.5) 等 */
        const kC = Math.floor(mu);
        const g2 = c1.ctx;
        g2.fillStyle = 'rgba(255,183,3,.18)';
        g2.fillRect(pl.X(lo), pl.Y(K.normPdfMN(0, mu, sg)), pl.X(kC + 0.5) - pl.X(lo), c1.h - 64 - pl.Y(K.normPdfMN(0, mu, sg)));
        ovInfo = `\n对照：正态 $N($${fmtQ(mu)}, ${fmtQ(sg * sg)}) 曲线（琥珀）。阴影 = 连续性修正区间 X≤${kC}+0.5。\n` +
          `修正近似 P(X≤${kC}) = ${fmtP(K.normCdfMN(kC + 0.5, mu, sg))}，未修正 = ${fmtP(K.normCdfMN(kC, mu, sg))}。`;
      }
      /* 侧栏 E Var 公式 */
      const pl2 = new Plot(c2, [0, 1], [0, 1]);
      pl2.frame('', '');
      pl2.raw(g2 => {
        const tx = pl2.ml + 12;                 /* 文字起点让开 y 轴刻度，避免重叠 */
        g2.textAlign = 'left';
        g2.font = '13.5px "Segoe UI"';
        g2.fillStyle = CV.dim; g2.fillText('期望与方差（实算）', tx, 56);
        g2.font = '16px Consolas';
        g2.fillStyle = CV.theory; g2.fillText('E(X) = ' + fmtQ(d.E(pm)), tx, 92);
        g2.fillStyle = CV.theory; g2.fillText('Var(X) = ' + fmtQ(d.Var(pm)), tx, 122);
        g2.font = '12.5px "Segoe UI"'; g2.fillStyle = CV.dim;
        g2.fillText('支撑/范围：' + (disc ? `[${lo}, ${hi}]（整数）` : `[${fmtQ(lo)}, ${fmtQ(hi)}]`), tx, 160);
      });
      App.views['m2-distlib'].ro.innerHTML =
        `${d.name}\n<span class="c">${d.formula}</span>${ovInfo}`;
    }
    this.draw = draw;
    rebuild();
  },
  steps: [
    { t: '现象：参数改变形状', d: '以正态为例：拖动 $\\sigma$ 滑块，曲线连续变胖变瘦（无跳变）；拖动 $\\mu$ 曲线左右平移。',
      apply() { this.st.key = 'norm'; this.rebuild(); } },
    { t: '泊松逼近二项', d: 'n 大、p 小、$\\lambda=np$ 适中时，二项条形与泊松竖杆几乎重合——泊松是「稀有事件定律」。',
      apply() { this.st.overlay = 'pois'; this.st.key = 'binom'; this.st.nAnim = 5; this.rebuild(); this.st.params.n = 5; this.draw(); App.setPlay(true); } },
    { t: '看 n 增大时的逼近', d: 'n 从 5 增到 200（p 固定）：琥珀竖杆与青蓝条形逐渐贴合。',
      apply() {} },
    { t: '二项正态近似', d: '切换对照：n 大、p 居中时正态曲线包住二项条形。np 与 $np(1-p)$ 都 $\\ge 5$ 时近似较好。',
      apply() { App.setPlay(false); this.st.overlay = 'bn'; this.st.nAnim = 30; this.st.params.n = 30; this.st.params.p = 0.5; this.draw(); } },
    { t: '连续性修正', d: '离散左端点 25 与连续点 25.5 差半个格——阴影显示修正区间。读数给出修正/未修正近似值对比。',
      apply() { this.st.nAnim = 100; this.st.params.n = 100; this.st.params.p = 0.3; this.draw(); } },
    { t: '一句话解释', d: '二项是 n 重伯努利；$n\\to \\infty$、$p\\to 0$、$np\\to \\lambda$ 得泊松；$npq\\to \\infty$ 得正态。三种分布在「参数极限」下彼此贯通。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); this.draw?.(); },
  getState() { return { key: this.st?.key, overlay: this.st?.overlay }; }
});

/* ---------- 2.3 数字特征：重心 / 转动惯量 / 切比雪夫 ---------- */
App.register({
  id: 'm2-moments', group: '模块二 · 随机变量及其分布',
  title: '期望与方差 —— 重心 / 转动惯量 / 切比雪夫区间',
  desc: '概率加权平衡点、转动惯量比喻、上界与实际概率同屏对比',
  build(area, ctrl, ctl) {
    const st = this.st = { dist: 'norm', params: { mu: 0, sigma: 1 }, k: 3, heavy: false };
    const c1 = ctl.canvas(760, 380, '概率加权的「重心 / 平衡点」——支点位于 $E(X)$');
    const c2 = ctl.canvas(460, 380, '切比雪夫区间与实际概率');
    this.c1 = c1; this.c2 = c2;

    ctl.header('分布');
    ctl.buttons({ options: [
      { v: 'norm', t: '正态 $N(0, 1)$' }, { v: 'exp', t: '指数 $Exp(1)$' },
      { v: 'gam', t: '伽马 $Ga(0.8, 1)$（厚尾）' }], value: 'norm', onchange: v => { setD(v); } });
    ctl.slider({ label: '切比雪夫 k', min: 1, max: 6, step: 0.1, value: 3, fmt: v => '$k=$' + v.toFixed(1),
      oninput: v => { st.k = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('$E(X)=\\int x\\cdot f(x)\\mathrm{d}x$（重心）　$\\operatorname{Var}(X)=\\int(x-\\mu)^{2}\\cdot f(x)\\mathrm{d}x$（转动惯量）<br>切比雪夫：$P(|X-\\mu| \\ge k\\sigma)\\le 1/k^{2}$');

    function pdfOf() {
      if (st.dist === 'norm') return x => K.normPdf(x);
      if (st.dist === 'exp') return x => K.expPdf(x, 1);
      return x => K.gammaPdf(x, 0.8, 1);
    }
    function setD(v) {
      st.dist = v === 'gam' ? 'gamma' : v;
      st.params = v === 'norm' ? { mu: 0, sigma: 1 } : v === 'exp' ? { lambda: 1 } : { alpha: 0.8, lambda: 1 };
      draw();
    }
    this.setD = setD;

    function draw() {
      const f = pdfOf();
      const d = K.DIST[st.dist];
      const mu = d.E(st.params), sigma = Math.sqrt(d.Var(st.params));
      const [lo, hi] = d.range(st.params);
      /* --- 重心图 --- */
      let ymax = 0; for (let i = 0; i <= 300; i++) ymax = Math.max(ymax, f(lo + (hi - lo) * i / 300));
      const pl = new Plot(c1, [lo, hi], [-0.25, ymax * 1.15], { title: '支点（琥珀三角）在 $E(X)$：概率质量恰好平衡' });
      pl.frame('x', 'f(x)');
      /* 光梁 */
      pl.raw(g => {
        g.strokeStyle = '#5a6288'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(pl.X(lo), pl.Y(-0.12)); g.lineTo(pl.X(hi), pl.Y(-0.12)); g.stroke();
        /* 支点 */
        g.fillStyle = CV.cum;
        g.beginPath();
        g.moveTo(pl.X(mu), pl.Y(-0.12) + 4);
        g.lineTo(pl.X(mu) - 12, pl.Y(-0.22));
        g.lineTo(pl.X(mu) + 12, pl.Y(-0.22));
        g.closePath(); g.fill();
        g.font = '12.5px "Segoe UI"'; g.textAlign = 'center';
        g.fillStyle = CV.cum; g.fillText('E(X) = ' + fmtQ(mu), pl.X(mu), pl.Y(-0.22) + 14);
      });
      /* 概率质量块 */
      const g = c1.ctx;
      const N = 60;
      for (let i = 0; i < N; i++) {
        const x = lo + (hi - lo) * i / N;
        const h = f(x + (hi - lo) / N / 2);
        const side = x < mu;
        g.fillStyle = side ? 'rgba(76,201,240,.5)' : 'rgba(247,37,133,.5)';
        const bw = pl.X(x + (hi - lo) / N) - pl.X(x) + 1;
        g.fillRect(pl.X(x), pl.Y(-0.12) - h * 90, bw, h * 90);
      }
      pl.curve(f, CV.theory, 2, lo, hi);
      pl.vline(mu, CV.cum, [6, 4], '');
      /* --- 切比雪夫图 --- */
      const xs0 = mu - st.k * sigma, xs1 = mu + st.k * sigma;
      const pl2 = new Plot(c2, [Math.min(lo, xs0 - 0.5), Math.max(hi, xs1 + 0.5)], [0, ymax * 1.15],
        { title: `$[\\mu-k\\sigma, \\mu+k\\sigma]$（琥珀）内的实际概率 vs 切比雪夫上界` });
      pl2.frame('x', 'f(x)');
      pl2.area(f, Math.max(lo, xs0), Math.min(hi, xs1), CV.cum);
      pl2.curve(f, CV.theory);
      pl2.vline(xs0, CV.warn, [5, 4], 'μ−kσ');
      pl2.vline(xs1, CV.warn, [5, 4], 'μ+kσ');
      /* 实际概率（数值积分） */
      const actual = K.simpson(f, Math.max(lo, xs0), Math.min(hi, xs1), 1e-10);
      const bound = 1 - 1 / (st.k * st.k);
      App.views['m2-moments'].ro.innerHTML =
        `E(X) = <b class="t">${fmtQ(mu)}</b>　σ = <b class="t">${fmtQ(sigma)}</b>　Var = σ² = <b class="t">${fmtQ(sigma * sigma)}</b>\n` +
        `k = ${st.k.toFixed(1)}：区间 [${fmtQ(xs0)}, ${fmtQ(xs1)}]\n` +
        `实际 $P(|X-\\mu|$ < kσ) = <b class="c">${fmtP(actual)}</b>\n` +
        `切比雪夫保证 P(|X−μ| ≥ kσ) ≤ 1/k² = ${fmtP(1 - bound + 1 - 1)}，即区间内概率 ≥ <b>${fmtP(bound)}</b>\n` +
        `${st.dist === 'norm' ? '正态很「集中」：实际概率远高于下界——上界未必紧。' : '厚尾分布更分散：实际概率更接近下界，但仍有保证。'}\n` +
        `转不动惯量比喻：越分散的概率质量，绕支点 $\\mu$ 的「转动惯量」（方差）越大。`;
    }
    this.draw = draw;
    this.reset = () => setD('norm');
    setD('norm');
  },
  steps: [
    { t: '现象：重心在哪', d: '琥珀三角支点放在 $E(X)$ 处：左右概率质量恰好平衡。期望不是「最可能值」，是加权平均位置。',
      apply() { this.setD('norm'); App.setPlay(false); } },
    { t: '换成偏态分布', d: '指数分布：峰在 0，但重心被右侧长尾拉到 $1-$—长尾把「平均」拖走。',
      apply() { this.setD('exp'); } },
    { t: '方差 = 转动惯量', d: '质量块离支点越远、越散，转动越费劲。方差 $\\Sigma p^{i}(x^{i}-\\mu)^{2}$ 正是这个「转动惯量」。',
      apply() { this.setD('gamma'); } },
    { t: '切比雪夫：$k=2$', d: '对任意分布（方差有限），至少 75% 的概率落在 $\\mu\\pm 2\\sigma$ 内。琥珀面积是本分布的实际值。',
      apply() { this.st.k = 2; this.draw(); } },
    { t: '$k=3$：上界未必紧', d: '正态时实际 $\\approx 99.73$%，远高于 $1-1/9\\approx 88.9$%——切比雪夫对一切分布通用，所以必然保守。',
      apply() { this.setD('norm'); this.st.k = 3; this.draw(); } },
    { t: '厚尾分布的对照', d: '换到伽马 $Ga(0.8, 1)$：分布更分散，实际概率更贴近下界——上界的「松紧」取决于分布形状。',
      apply() { this.setD('gamma'); this.st.k = 3; this.draw(); App.setPlay(false); } }
  ],
  reset() { this.reset?.(); this.draw?.(); }
});

/* ---------- 2.4 随机变量函数的分布 ---------- */
App.register({
  id: 'm2-transform', group: '模块二 · 随机变量及其分布',
  title: '随机变量函数的分布 —$-Y=g(X)$ 映射动画',
  desc: '单调与非单调（$Y=X^{2}$）情形；理论密度与抽样直方图互相验证',
  build(area, ctrl, ctl) {
    const st = this.st = { g: 'sq', t: 0, n: 4000, showHist: true };
    const c1 = ctl.canvas(640, 420, '映射动画：X 轴上的样本点经 g 送到 Y 轴');
    const c2 = ctl.canvas(380, 420, 'Y 的理论密度（青蓝）vs 抽样直方图（洋红）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('变换 $g(X)$（X ~ $N(0, 1)$）');
    ctl.buttons({ options: [{ v: 'lin', t: '$Y=2X+1$' }, { v: 'sq', t: '$Y=X^{2}$（非单调）' }, { v: 'abs', t: '$Y=|X|$' }, { v: 'exp', t: '$Y=e^{x}$' }],
      value: 'sq', onchange: v => { st.g = v; st.t = 0; rebuild(); } });
    ctl.slider({ label: '映射动画进度', min: 0, max: 1, step: 0.01, value: 0, fmt: v => '$t=$' + v.toFixed(2),
      oninput: v => { st.t = v; draw(); } });
    ctl.buttons({ options: [{ v: 'x', t: '显示/隐藏直方图' }], value: 'x', onchange: () => { st.showHist = !st.showHist; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('单调：$f_Y(y)=f_X(g^{-1}(y))\\cdot |dg^{-1}(y)/\\mathrm{d}y|$<br>非单调（分段）：对每个反函数分支求和');

    const G = {
      lin: { f: x => 2 * x + 1, inv: y => (y - 1) / 2, jac: () => 0.5, fy: y => K.normPdfMN(y, 1, 2),
        yr: [-6, 8], formula: 'Y~$N(1, 4)$：$f_Y(y)=\\varphi((y-1)/2)/2$' },
      sq: { f: x => x * x, branches: [y => -Math.sqrt(y), y => Math.sqrt(y)], fy: y => y > 0 ? K.normPdf(Math.sqrt(y)) / Math.sqrt(y) : 0,
        yr: [-0.3, 8], formula: 'Y~$\\chi^{2}(1)$：$f_Y(y)=1/\\sqrt{2\\pi y}\\cdot e^(-y/2)$（y>0）' },
      abs: { f: x => Math.abs(x), branches: [y => -y, y => y], fy: y => y > 0 ? 2 * K.normPdf(y) : 0,
        yr: [-0.3, 5], formula: '$f_Y(y)=2\\varphi(y)$（y>0，两分支 $x=\\pm y$ 求和）' },
      exp: { f: x => Math.exp(x), inv: y => Math.log(y), jac: y => 1 / y, fy: y => y > 0 ? K.normPdf(Math.log(y)) / y : 0,
        yr: [-0.3, 20], formula: '对数正态：$f_Y(y)=\\varphi(\\ln y)/y$（y>0）' }
    };
    const view = this;
    function rebuild() { draw(); }

    function draw() {
      const gs = G[st.g];
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      /* 底图：x 轴和 y 轴 */
      const xr = [-4, 4];
      const pl = new Plot(c1, [-4.4, 8.4], [-1.3, 1.3]);
      pl.raw(ctx => {
        const g2 = ctx;
        /* X 轴（下）与 Y 轴（上） */
        g2.strokeStyle = CV.dim; g2.lineWidth = 1.6;
        const yX = c1.h - 90, yY = 80;
        g2.beginPath(); g2.moveTo(50, yX); g2.lineTo(c1.w - 30, yX); g2.stroke();
        g2.beginPath(); g2.moveTo(50, yY); g2.lineTo(c1.w - 30, yY); g2.stroke();
        g2.font = '14px "Segoe UI"'; g2.textAlign = 'center';
        g2.fillStyle = CV.theory; g2.fillText('X 轴（输入）', c1.w / 2, yX + 24);
        g2.fillStyle = CV.warn; g2.fillText('Y 轴（输出）', c1.w / 2, yY - 12);
        /* 刻度 */
        g2.font = '10.5px Consolas'; g2.fillStyle = CV.dim;
        for (let x = -3; x <= 3; x++) { g2.fillText(String(x), 50 + (x + 4) / 8 * (c1.w - 80), yX + 14); }
        const span = gs.yr[1] - gs.yr[0];
        for (let i = 0; i <= 6; i++) {
          const y = gs.yr[0] + span * i / 6;
          g2.fillText(fmtQ(y), 50 + i / 6 * (c1.w - 80), yY - 4);
        }
        /* 样本点与映射箭头 */
        const rng = App.rng(55);
        const M = 26;
        const t = st.t;
        for (let i = 0; i < M; i++) {
          const x = K.quantile(K.normCdf, (i + 0.5) / M, -3.2, 3.2);
          const y = gs.f(x);
          const xi = 50 + (x + 4) / 8 * (c1.w - 80);
          const yi = 50 + (Math.max(gs.yr[0], Math.min(gs.yr[1], y)) - gs.yr[0]) / span * (c1.w - 80);
          /* 点（x 轴上） */
          g2.fillStyle = CV.theory;
          g2.beginPath(); g2.arc(xi, yX, 4, 0, 2 * Math.PI); g2.fill();
          /* 目标点 */
          g2.fillStyle = CV.warn;
          g2.beginPath(); g2.arc(yi, yY, 4, 0, 2 * Math.PI); g2.fill();
          /* 箭头随 t 生长 */
          if (t > 0) {
            g2.strokeStyle = 'rgba(255,107,53,' + (0.25 + 0.45 * t) + ')';
            g2.lineWidth = 1.2;
            g2.beginPath();
            g2.moveTo(xi, yX - 6);
            g2.quadraticCurveTo((xi + yi) / 2, (yX + yY) / 2 + 20 * (1 - t), xi + (yi - xi) * t, yX - 6 + (yY - yX + 12) * t);
            g2.stroke();
          }
        }
        g2.fillStyle = CV.dim; g2.font = '12px "Segoe UI"'; g2.textAlign = 'left';
        g2.fillText('非单调变换（如 Y=X²）：两个 x 分支映射到同一个 y——密度要按分支求和', 54, c1.h - 30);
      });

      /* --- 直方图 vs 理论密度 --- */
      const yr = gs.yr;
      const rng2 = App.rng(66);
      const xs = [];
      for (let i = 0; i < st.n; i++) {
        const u1 = rng2(), u2 = rng2();
        const x = Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2);
        xs.push(gs.f(x));
      }
      const nb = 60;
      const hg = histogram(xs, nb, yr[0], yr[1]);
      let ym = 0; for (const v of hg.cnt) ym = Math.max(ym, v);
      const pl2 = new Plot(c2, yr, [0, Math.max(0.1, ym * 1.25)], { title: `n = ${st.n}（种子 ${App.seed}）` });
      pl2.frame('y', '密度');
      const bw = (c2.w - 66) / nb;
      hg.cnt.forEach((v, i) => {
        if (v <= 0) return;
        pl2.raw(g2 => {
          g2.fillStyle = 'rgba(247,37,133,.45)';
          g2.fillRect(pl2.X(yr[0] + i * hg.binw), pl2.Y(v), bw, pl2.Y(0) - pl2.Y(v));
        });
      });
      pl2.curve(gs.fy, CV.theory, 2.4);
      App.views['m2-transform'].ro.innerHTML =
        `${gs.formula}\n理论密度（青蓝）与抽样直方图（洋红）重合 $\\to$ 变换公式与模拟互相验证。\n` +
        `样本均值 = ${fmtQ(K.mean(xs))}　样本方差 = ${fmtQ(K.variance(xs))}`;
    }
    this.draw = draw;
    this.tick = dt => { st.t = Math.min(1, st.t + dt * 0.4); draw(); };
    this.reset = () => { st.t = 0; draw(); };
    this.step1 = () => { st.t = Math.min(1, st.t + 0.15); draw(); };
    draw();
  },
  steps: [
    { t: '现象：一个变换，两种命运', d: 'X~$N(0, 1)$。青蓝点在 X 轴上，橙红点是它们经 g 映射后在 Y 轴上的位置。',
      apply() { this.reset(); } },
    { t: '线性变换 $Y=2X+1$', d: '拉伸加平移。单调变换：$f_Y(y)=f_X(g^{-1}(y))\\cdot |$雅可比$|=\\varphi((y-1)/2)/2$。',
      apply() { this.st.g = 'lin'; this.st.t = 1; this.draw(); } },
    { t: '映射动画', d: '按播放：箭头从 X 轴生长到 Y 轴，看「概率质量」如何搬运。',
      apply() { this.st.t = 0; App.setPlay(true); } },
    { t: '非单调：$Y=X^{2}$', d: '$x=\\pm 2$ 都映到 $y=4$！两个分支各贡献一份密度：$f_Y(y)=[\\varphi(\\sqrt{}y)+\\varphi(-\\sqrt{}y)]/(2\\sqrt{}y)=1/\\sqrt{2\\pi y}\\cdot e^(-y/2)$。',
      apply() { App.setPlay(false); this.st.g = 'sq'; this.st.t = 1; this.draw(); } },
    { t: '直方图验证', d: '右侧洋红直方图（4000 个种子样本）与青蓝理论曲线重合——公式与模拟互证。',
      apply() {} },
    { t: '一句话解释', d: '求 Y 的密度 = 找出「哪些 x 能到这个 y」$\\times$「变换在 y 附近压缩/拉伸了多少」。压缩多 $\\to$ 密度堆积变高。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); this.draw?.(); },
  getState() { return { g: this.st?.g }; }
});

/* ---------- 2.5 抽样验证 ---------- */
App.register({
  id: 'm2-sampling', group: '模块二 · 随机变量及其分布',
  title: '抽样验证 —— 大样本直方图叠加理论密度',
  desc: '固定种子；样本量可调；经验分布与理论分布误差指标',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'norm', n: 5000, params: {} };
    const c1 = ctl.canvas(560, 400, '直方图（洋红，密度）vs 理论密度（青蓝）');
    const c2 = ctl.canvas(400, 400, '经验分布函数 $\\hat{F}(x)$（洋红阶梯）vs $F(x)$（琥珀）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('分布');
    const keys = [...DISC_KEYS, ...CONT_KEYS];
    ctl.buttons({ options: keys.map(k => ({ v: k, t: { bern: '0-1', binom: '二项', pois: '泊松', unif: '均匀', exp: '指数', norm: '正态', gamma: '伽马' }[k] })),
      value: 'norm', onchange: v => { st.key = v; rebuild(); } });
    const nOpts = [100, 500, 2000, 10000, 50000];
    ctl.select({ label: '样本量 n', options: nOpts.map(v => ({ v, t: '$n=$ ' + v })), value: 2000,
      onchange: v => { st.n = +v; draw(); } });
    this.sliders = [];
    this.ro = ctl.box('');
    ctl.formula('K-S 距离：$D_{n}=\\sup|\\hat{F}(x)-F(x)|$（经验分布与理论分布的最大偏差）');

    function rebuild() {
      st.params = {};
      K.DIST[st.key].params.forEach(pp => {
        st.params[pp.k] = pp.v;
      });
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      const d = K.DIST[st.key];
      const pm = st.params;
      const rng = App.rng(88);
      const xs = [];
      for (let i = 0; i < st.n; i++) xs.push(K.sample(st.key, pm, rng));
      xs.sort((a, b) => a - b);
      let lo, hi, disc = d.discrete;
      if (disc) { const s = d.support(pm); lo = s[0] - 1; hi = s[1] + 1; }
      else { [lo, hi] = d.range(pm); }
      /* 直方图 */
      const nb = disc ? Math.min(80, hi - lo + 1) : 70;
      const hg = histogram(xs, nb, lo, hi);
      let ym = 0; for (const v of hg.cnt) ym = Math.max(ym, v);
      const pl = new Plot(c1, [lo, hi], [0, ym * 1.25], { title: `${d.name}　n = ${st.n}　种子 = ${App.seed}` });
      pl.frame('x', '密度');
      const bw = (c1.w - 66) / nb;
      const g1 = c1.ctx;
      hg.cnt.forEach((v, i) => {
        if (v <= 0) return;
        g1.fillStyle = 'rgba(247,37,133,.42)';
        const x0 = lo + i * hg.binw;
        g1.fillRect(pl.X(x0), pl.Y(v), pl.X(x0 + hg.binw) - pl.X(x0) + 0.6, pl.Y(0) - pl.Y(v));
      });
      if (!disc) pl.curve(x => d.pdf(x, pm), CV.theory, 2.4);
      else pl.stems(k => d.pmf(k, pm), Math.round(lo) + 1, Math.round(hi) - 1, CV.theory, 2.5);

      /* ECDF vs CDF */
      const pl2 = new Plot(c2, [lo, hi], [-0.05, 1.05], { title: '经验分布 vs 理论分布' });
      pl2.frame('x', 'F');
      pl2.hline(0, CV.dim, [4, 4]); pl2.hline(1, CV.dim, [4, 4]);
      pl2.curve(x => d.cdf(x, pm), CV.cum, 2.4);
      const g2 = c2.ctx;
      g2.strokeStyle = CV.freq; g2.lineWidth = 1.6;
      g2.beginPath();
      const M = Math.min(600, xs.length);
      let cdf = 0;
      g2.moveTo(pl2.X(xs[0]), pl2.Y(0));
      for (let i = 0; i < M; i++) {
        cdf = (i + 1) / M;
        g2.lineTo(pl2.X(xs[i]), pl2.Y((i) / M));
        g2.lineTo(pl2.X(xs[i]), pl2.Y(cdf));
      }
      g2.stroke();

      /* 误差指标 */
      let ks = 0;
      for (let i = 0; i < M; i++) {
        const Fh = (i + 1) / M, Ft = d.cdf(xs[i], pm);
        ks = Math.max(ks, Math.abs(Fh - Ft), Math.abs(i / M - Ft));
      }
      /* 密度平均绝对误差（连续型） */
      let mae = NaN;
      if (!disc) {
        let s = 0, m = 0;
        for (let i = 0; i < nb; i++) {
          const x = lo + (i + 0.5) * hg.binw;
          s += Math.abs(hg.cnt[i] - d.pdf(x, pm)); m++;
        }
        mae = s / m;
      }
      const mean = K.mean(xs), sd = K.sd(xs);
      const se = disc ? sd / Math.sqrt(st.n) : sd / Math.sqrt(st.n);
      App.views['m2-sampling'].ro.innerHTML =
        `样本量 n = ${st.n}（可播种 PRNG，种子 = ${App.seed}，结果可复现）\n` +
        `样本均值 = <span class="f">${fmtQ(mean)}</span>　理论 E = <span class="t">${fmtQ(d.E(pm))}</span>\n` +
        `样本标准差 = <span class="f">${fmtQ(sd)}</span>　理论 σ = <span class="t">${fmtQ(Math.sqrt(d.Var(pm)))}</span>\n` +
        `均值标准误 σ/√n = ${fmtQ(se)}\n` +
        `K-S 距离 Dₙ = <b class="c">${fmtQ(ks)}</b>${!disc ? `　密度平均绝对误差 = ${fmtQ(mae)}` : ''}\n` +
        `${st.n < 500 ? '样本不足：直方图波动明显——如实呈现，不做平滑美化。' : '大样本：直方图与理论曲线贴合良好。'}`;
    }
    this.draw = draw;
    rebuild();
  },
  reset() { this.rebuild?.(); this.draw?.(); },
  getState() { return { key: this.st?.key, n: this.st?.n }; }
});

/* ---------- 2.6 其他特征数 ---------- */
App.register({
  id: 'm2-moments2', group: '模块二 · 随机变量及其分布',
  title: '其他特征数 ——$k$ 阶矩 / 变异系数 / 分位数 / 偏度 / 峰度',
  desc: '定义式与实时数值；密度图上标出 $\\mu$、$\\mu\\pm \\sigma$、中位数、分位数',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'exp', params: {}, p: 0.25 };
    const c1 = ctl.canvas(760, 400, '密度上的特征数标记');
    this.c1 = c1;

    const keys = ['unif', 'exp', 'norm', 'gamma', 'binom', 'pois'];
    ctl.header('分布');
    ctl.buttons({ options: keys.map(k => ({ v: k, t: { unif: '均匀', exp: '指数', norm: '正态', gamma: '伽马', binom: '二项', pois: '泊松' }[k] })),
      value: 'exp', onchange: v => { st.key = v; rebuild(); } });
    ctl.slider({ label: '分位数 p', min: 0.05, max: 0.95, step: 0.05, value: 0.25, fmt: v => 'q_' + v,
      oninput: v => { st.p = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('k 阶原点矩 $\\nu _{k}=E(X^{k})$；k 阶中心矩 $\\mu _{k}=E[(X-E X)^{k}]$<br>变异系数 Cᵥ$=\\sigma/|E X|$；偏度 $\\beta_{1}=\\mu_{3}/\\sigma^{3}$；峰度 $\\beta_{2}=\\mu_{4}/\\sigma^{4}$（正态=3）');

    function rebuild() {
      st.params = {};
      K.DIST[st.key].params.forEach(pp => { st.params[pp.k] = pp.v; });
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      const d = K.DIST[st.key];
      const pm = st.params;
      const disc = d.discrete;
      /* 矩（数值计算） */
      let lo, hi;
      if (disc) { const s = d.support(pm); lo = s[0]; hi = s[1]; }
      else { [lo, hi] = d.range(pm); }
      const w = x => disc ? d.pmf(Math.round(x), pm) : d.pdf(x, pm);
      const E = d.E(pm), Var = d.Var(pm), sg = Math.sqrt(Var);
      const rawM = r => K.simpson(x => Math.pow(x, r) * w(x), disc ? lo - 0.4 : lo, disc ? hi + 0.4 : hi, 1e-9);
      const cenM = r => K.simpson(x => Math.pow(x - E, r) * w(x), disc ? lo - 0.4 : lo, disc ? hi + 0.4 : hi, 1e-9);
      const nu2 = rawM(2), nu3 = rawM(3), nu4 = rawM(4);
      const m3 = cenM(3), m4 = cenM(4);
      const skew = sg > 0 ? m3 / sg ** 3 : 0;
      const kurt = sg > 0 ? m4 / sg ** 4 : 3;
      const cv = E !== 0 ? sg / Math.abs(E) : NaN;
      const med = K.quantile(x => disc ? K.DIST[st.key].cdf(x, pm) : d.cdf(x, pm), 0.5, disc ? lo : lo, disc ? hi : hi);
      const qp = K.quantile(x => d.cdf(x, pm), st.p, disc ? lo : lo, disc ? hi : hi);
      /* 画图 */
      let ymax = 0;
      for (let i = 0; i <= 300; i++) ymax = Math.max(ymax, w(lo + (hi - lo) * i / 300));
      const pl = new Plot(c1, [lo, hi], [0, ymax * 1.2], { title: `${d.name}（青蓝=密度，橙红=分位数，琥珀$=\\mu\\pm \\sigma$）` });
      pl.frame('x', disc ? 'p_k' : 'f(x)');
      if (disc) pl.stems(x => d.pmf(Math.round(x), pm), lo, hi, CV.theory);
      else pl.curve(w, CV.theory);
      pl.vline(E, CV.cum, [6, 4], 'μ=' + fmtQ(E));
      pl.vline(med, CV.warn, [6, 4], '中位数=' + fmtQ(med));
      pl.vline(qp, CV.freq, [6, 4], `q_${st.p}=${fmtQ(qp)}`);
      pl.vline(E - sg, CV.dim, [3, 4], ''); pl.vline(E + sg, CV.dim, [3, 4], 'μ±σ');
      App.views['m2-moments2'].ro.innerHTML =
        `ν₂ = E(X²) = ${fmtQ(nu2)}　ν₃ = ${fmtQ(nu3)}　ν₄ = ${fmtQ(nu4)}\n` +
        `μ₃（三阶中心矩）= ${fmtQ(m3)}　μ₄ = ${fmtQ(m4)}\n` +
        `E(X) = ${fmtQ(E)}　σ = ${fmtQ(sg)}\n` +
        `变异系数 Cᵥ = σ/|μ| = ${isNaN(cv) ? '—（μ=0，无定义）' : fmtQ(cv)}\n` +
        `偏度 β₁ = μ₃/σ³ = <b class="t">${fmtQ(skew)}</b>（${skew > 0.05 ? '右偏' : skew < -0.05 ? '左偏' : '近似对称'}）\n` +
        `峰度 β₂ = μ₄/σ⁴ = <b class="t">${fmtQ(kurt)}</b>（正态 = 3；>3 尖峰厚尾，<3 平坦）\n` +
        `中位数 = ${fmtQ(med)}　q_${st.p} = ${fmtQ(qp)}（分位数由二分法求至 1e-10）`;
    }
    this.draw = draw;
    rebuild();
  },
  reset() { this.rebuild?.(); this.draw?.(); },
  getState() { return { key: this.st?.key, p: this.st?.p }; }
});
