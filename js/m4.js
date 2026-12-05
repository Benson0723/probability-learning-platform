'use strict';
/* =====================================================================
 * 模块四：大数定律与中心极限定理（10 学时）
 * ===================================================================== */

/* ---------- 4.1 依概率收敛：路径 + ε 带 ---------- */
App.register({
  id: 'm4-wlln', group: '模块四 · 大数定律与中心极限定理',
  title: '依概率收敛 —— 样本均值路径与 $\\varepsilon$ 带',
  desc: '落入带内的路径比例随 n 增大趋近 1',
  build(area, ctrl, ctl) {
    const st = this.st = { p: 0.3, eps: 0.05, nPaths: 16, n: 0, paths: [], insideFrac: [] };
    const c1 = ctl.canvas(760, 420, '16 条独立试验路径（洋红）与 $\\varepsilon$ 带（浅白）；琥珀=带内路径比例');
    this.c1 = c1;

    ctl.header('试验设置');
    ctl.slider({ label: 'p（伯努利）', min: 0.05, max: 0.95, step: 0.01, value: 0.3, fmt: fmtP,
      oninput: v => { st.p = v; reset(); } });
    ctl.slider({ label: '$\\varepsilon$（带的半宽）', min: 0.01, max: 0.2, step: 0.01, value: 0.05, fmt: v => '$\\varepsilon=$' + v.toFixed(2),
      oninput: v => { st.eps = v; reset(); } });
    ctl.slider({ label: '每帧推进试验数', min: 1, max: 200, step: 1, value: 10, fmt: v => v + '/帧',
      oninput: v => { st.batch = v; } });
    st.batch = 10;
    this.ro = ctl.box('');
    ctl.formula('依概率收敛：$\\forall \\varepsilon>0$，$\\lim P(|X$̄$_{n}-p| \\ge \\varepsilon)=0$<br>路径图：每条线是一次独立重复试验的样本均值 X̄$_{n}$');

    function reset() {
      st.n = 0; st.paths = []; st.insideFrac = [];
      for (let i = 0; i < st.nPaths; i++) st.paths.push({ s: 0, pts: [[0, 0.5]] });
      App.views['m4-wlln'].rngW = App.rng(202);
      draw();
    }
    this.reset = reset;

    function stepOnce() {
      const rng = App.views['m4-wlln'].rngW || (App.views['m4-wlln'].rngW = App.rng(202));
      const B = st.batch || 10;
      for (let b = 0; b < B; b++) {
        st.n++;
        for (let i = 0; i < st.nPaths; i++) {
          if (rng() < st.p) st.paths[i].s++;
          st.paths[i].pts.push([st.n, st.paths[i].s / st.n]);
        }
        const inside = st.paths.filter(pp => Math.abs(pp.pts[pp.pts.length - 1][1] - st.p) < st.eps).length;
        st.insideFrac.push([st.n, inside / st.nPaths]);
        if (st.n > 4000) break;
      }
      draw();
    }
    this.step1 = stepOnce;
    this.tick = () => stepOnce();

    function draw() {
      const maxN = Math.max(50, st.n);
      const pl = new Plot(c1, [0, maxN], [0, 1], { title: `n = ${st.n}　ε = ${st.eps.toFixed(2)}` });
      pl.frame('试验次数 n', '样本均值 / 频率');
      pl.hline(st.p, CV.theory, [6, 5], '理论值 p = ' + fmtP(st.p));
      /* ε 带 */
      const g = c1.ctx;
      g.fillStyle = CV.band;
      g.fillRect(pl.X(0), pl.Y(st.p + st.eps), pl.X(maxN) - pl.X(0), pl.Y(st.p - st.eps) - pl.Y(st.p + st.eps));
      g.fillStyle = CV.dim; g.font = '11px "Segoe UI"'; g.textAlign = 'left';
      g.fillText(`p ± ε 带`, pl.X(maxN * 0.7), pl.Y(st.p + st.eps) - 6);
      /* 路径 */
      for (const pp of st.paths) {
        const last = pp.pts[pp.pts.length - 1][1];
        const inside = Math.abs(last - st.p) < st.eps;
        pl.polyline(pp.pts.filter((_, i) => i % 2 === 0), inside ? 'rgba(247,37,133,.75)' : 'rgba(255,107,53,.85)', 1.2);
      }
      /* 带内比例曲线 */
      if (st.insideFrac.length > 2) pl.polyline(st.insideFrac, CV.cum, 2.2);
      const frac = st.insideFrac.length ? st.insideFrac[st.insideFrac.length - 1][1] : NaN;
      App.views['m4-wlln'].ro.innerHTML =
        `n = <b>${st.n}</b>　带内路径比例 = <b class="c">${isNaN(frac) ? '—' : fmtP(frac)}</b>（琥珀曲线，随 n 增大 $\\to 1$）\n` +
        `橙红路径 = 当前在带外。随 n 增大，越来越多的路径被「吸」进带内且不再出来。\n` +
        `切比雪夫：P(|X̄ₙ−p| ≥ ε) ≤ pq/(nε²) = <b>${fmtP(Math.min(1, st.p * (1 - st.p) / (Math.max(1, st.n) * st.eps * st.eps)))}</b>（随 $n\\to 0$）\n` +
        `注意：概率收敛 $\\ne$ 逐条路径最终固定——某条路径仍可能偶尔出带（再进来）。`;
    }
    reset();
  },
  steps: [
    { t: '现象：一开始各自乱跑', d: '16 条独立试验（各掷自己的硬币序列），样本均值起点分散，没有任何规律。',
      apply() { this.reset(); } },
    { t: '划出 $\\varepsilon$ 带', d: '浅白带 $=[p-\\varepsilon, p+\\varepsilon]$。「依概率收敛」只要求路径落进带内的概率 $\\to 1$，不要求路径最终贴在 p 上。',
      apply() {} },
    { t: '播放：路径被吸入带内', d: '琥珀曲线（带内比例）振荡上升。橙红路径是暂时掉队的。',
      apply() { App.setPlay(true); } },
    { t: '掉队者会回来', d: '某条路径出带后大概率再入带——概率收敛允许反复，这是它与「几乎必然收敛」的差别。',
      apply() {} },
    { t: '减小 $\\varepsilon$：更苛刻', d: '把 $\\varepsilon$ 调小（如 0.02）：需要更大的 n 才能进带。任何 $\\varepsilon$ 都行，只是 n 要够大——这正是定义。',
      apply() { App.setPlay(false); this.st.eps = 0.02; this.reset(); } },
    { t: '公式与一句话', d: '$P(|X$̄$_{n}-p| \\ge \\varepsilon)\\le pq/(n\\varepsilon^{2})\\to 0$。整体比例趋于稳定，单条路径依然自由。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 4.2 依分布收敛 ---------- */
App.register({
  id: 'm4-convdist', group: '模块四 · 大数定律与中心极限定理',
  title: '依分布收敛 —— 分布函数序列逐点收敛',
  desc: '$t(\\nu)\\to N(0, 1)$；标准化二项 $\\to N(0, 1)$',
  build(area, ctrl, ctl) {
    const st = this.st = { mode: 't', nu: 1, n: 5 };
    const c1 = ctl.canvas(560, 400, '$t(\\nu)$ 的分布函数（青蓝）$vs N(0, 1)$ 的分布函数（琥珀虚线）');
    const c2 = ctl.canvas(400, 400, '标准化二项 $(B(n, 0.3)-np)/\\sqrt{npq}$ 的 $CDF vs N(0, 1)$');
    this.c1 = c1; this.c2 = c2;

    ctl.header('两个收敛演示');
    ctl.buttons({ options: [{ v: 't', t: '$t(\\nu)\\to$ 正态' }, { v: 'binom', t: '标准化二项 $\\to$ 正态' }], value: 't',
      onchange: v => { st.mode = v; draw(); } });
    ctl.slider({ label: '$\\nu$（自由度，播放时增大）', min: 1, max: 100, step: 1, value: 1, fmt: v => '$\\nu=$' + v,
      oninput: v => { st.nu = v; draw(); } });
    ctl.slider({ label: '二项 n（播放时增大）', min: 2, max: 300, step: 1, value: 5, fmt: v => '$n=$' + v,
      oninput: v => { st.n = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('依分布收敛：$F_{n}(x)\\to F(x)$ 在 F 的每个连续点成立<br>$t(\\nu)=Z/\\sqrt{\\chi^{2}(\\nu)/\\nu} \\to N(0, 1)$（$\\nu\\to \\infty$）');

    this.tick = dt => {
      if (st.mode === 't') { st.nu = Math.min(100, st.nu + Math.max(1, dt * 8)); this.sliders?.[0]?.set?.(Math.round(st.nu)); }
      else { st.n = Math.min(300, st.n + Math.max(1, dt * 20)); this.sliders?.[1]?.set?.(Math.round(st.n)); }
      draw();
    };
    this.reset = () => { st.nu = 1; st.n = 5; this.sliders?.[0]?.set?.(1); this.sliders?.[1]?.set?.(5); draw(); };
    this.step1 = () => { if (st.mode === 't') st.nu = Math.min(100, st.nu + 5); else st.n = Math.min(300, st.n + 15); draw(); };

    function draw() {
      const pl = new Plot(c1, [-4, 4], [-0.05, 1.05], { title: `ν = ${Math.round(st.nu)}　最大逐点偏差见读数` });
      pl.frame('x', 'F(x)');
      pl.hline(0, CV.dim, [4, 4]); pl.hline(1, CV.dim, [4, 4]);
      pl.curve(x => K.normCdf(x), CV.cum, 2.2, -4, 4, 300, [7, 5]);
      pl.curve(x => K.tCdf(x, Math.round(st.nu)), CV.theory, 2.4);
      /* 偏差 */
      let mx = 0, mxAt = 0;
      for (let i = 0; i <= 200; i++) {
        const x = -4 + 8 * i / 200;
        const d = Math.abs(K.tCdf(x, Math.round(st.nu)) - K.normCdf(x));
        if (d > mx) { mx = d; mxAt = x; }
      }
      /* 侧图：标准化二项 */
      const n = Math.round(st.n), p = 0.3;
      const mu = n * p, sg = Math.sqrt(n * p * (1 - p));
      const pl2 = new Plot(c2, [-4, 4], [-0.05, 1.05], { title: `n = ${n}　标准化的二项 CDF（青蓝） $vs N(0, 1)$（琥珀虚线）` });
      pl2.frame('x', 'F(x)');
      pl2.hline(0, CV.dim, [4, 4]); pl2.hline(1, CV.dim, [4, 4]);
      pl2.curve(x => K.normCdf(x), CV.cum, 2.2, -4, 4, 300, [7, 5]);
      /* 离散 CDF 阶梯（标准化） */
      const g2 = c2.ctx;
      g2.strokeStyle = CV.theory; g2.lineWidth = 2;
      g2.beginPath();
      let prevY = 0;
      g2.moveTo(pl2.X(-4), pl2.Y(0));
      const k0 = Math.max(0, Math.floor(mu - 4 * sg)), k1 = Math.ceil(mu + 4 * sg);
      let cdf = 0;
      for (let k = k0; k <= k1 + 1; k++) {
        const xs = (k - mu) / sg;
        g2.lineTo(pl2.X(xs), pl2.Y(cdf));
        cdf = K.binomCdf(k, n, p);
        g2.lineTo(pl2.X(xs), pl2.Y(cdf));
      }
      g2.stroke();
      let mx2 = 0;
      for (let k = k0; k <= k1; k++) {
        const xs = (k - mu) / sg;
        mx2 = Math.max(mx2, Math.abs(K.binomCdf(k, n, p) - K.normCdf(xs)));
      }
      App.views['m4-convdist'].ro.innerHTML =
        `t(ν=${Math.round(st.nu)}) vs N(0,1)：最大逐点偏差 sup|Fₙ−F| = <b class="c">${fmt6(mx)}</b>（在 x≈${fmtQ(mxAt)}）\n` +
        `标准化二项 n=${n}：sup|Fₙ−F| = <b class="c">${fmt6(mx2)}</b>\n` +
        `$\\nu\\to \\infty$ 或 $n\\to \\infty$ 时偏差 $\\to 0$：分布函数在每个连续点逐点逼近。\n` +
        `注意尾部：t 分布的厚尾（$\\nu$ 小）正是它偏离正态最明显的地方——小样本推断要用 t 而不是正态。`;
    }
    this.draw = draw;
    draw();
  },
  steps: [
    { t: '现象：厚尾巴', d: '$\\nu=1$ 的 t 分布（柯西）尾巴很厚：CDF 在两端逼近 $0/1$ 极慢，与正态差距大。',
      apply() { this.st.nu = 1; this.draw(); App.setPlay(false); } },
    { t: '$\\nu$ 增大', d: '播放或拖 $\\nu$：青蓝曲线迅速贴上琥珀虚线（$N(0, 1)$）。',
      apply() { App.setPlay(true); } },
    { t: '看偏差数字', d: '读数面板的 $\\sup|F_{n}-F|$ 随 $\\nu$ 变小——「依分布收敛」的数值含义就是它 $\\to 0$。',
      apply() {} },
    { t: '标准化二项', d: '切换演示：$(B(n, 0.3)-np)/\\sqrt{npq}$ 的 CDF 阶梯随 n 增大变得平缓，贴向正态。',
      apply() { App.setPlay(false); this.st.mode = 'binom'; this.st.n = 10; this.draw(); } },
    { t: '阶梯变细', d: '$n=100$ 时阶梯已难分辨——中心极限定理在分布函数层面的表现。',
      apply() { this.st.n = 100; this.draw(); } },
    { t: '一句话解释', d: '依分布收敛看「整个分布函数」逐点逼近，比依概率收敛更弱；它是 CLT 的收敛类型。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 4.3 三个大数定律对照 + 模拟 ---------- */
App.register({
  id: 'm4-lln', group: '模块四 · 大数定律与中心极限定理',
  title: '三个大数定律 —— 条件与结论对照 + 模拟',
  desc: '伯努利 / 切比雪夫 / 马尔科夫；定律保证整体稳定，不保证单次结果',
  build(area, ctrl, ctl) {
    const st = this.st = { dist: 'exp', n: 0, runs: [] };
    const c1 = ctl.canvas(760, 300, '样本均值路径（琥珀，整体稳定）与最近 60 次原始样本（洋红点，单次仍随机）');
    this.c1 = c1;
    const tblWrap = el('div', 'fig-row');
    area.appendChild(tblWrap);
    tblWrap.appendChild(c1.card);
    const tb = el('table', 'report');
    tb.style.cssText = 'flex:1;min-width:420px;align-self:flex-start';
    tblWrap.appendChild(tb);

    ctl.header('模拟分布（验证切比雪夫/马尔科夫对一般分布成立）');
    ctl.buttons({ options: [{ v: 'exp', t: '指数 $Exp(1)$' }, { v: 'unif', t: '均匀 $U(0, 1)$' }, { v: 'gam', t: '伽马 $Ga(0.8, 1)$ 厚尾' }],
      value: 'exp', onchange: v => { st.dist = v; reset(); } });
    this.ro = ctl.box('');

    const rows = [
      ['定律', '条件（依次减弱）', '结论', '本站模拟验证'],
      ['伯努利大数定律', 'n 重伯努利试验，频率 $f_{n}$', '$f_{n} \\to p$（依概率）', '模块一 1.2 频率收敛视图'],
      ['切比雪夫大数定律', '独立同分布 $+E|X|\lt \\infty$、$\\operatorname{Var}(X)\lt \\infty$', 'X̄$_{n} \\to E(X)$（依概率）', '本视图：任意分布的均值路径'],
      ['马尔科夫大数定律', '不要求独立同分布，只需 $(1/n^{2})\\operatorname{Var}(\\Sigma X^{i})\\to 0$', 'X̄$_{n} \\to E(X)$（依概率）', '条件最宽：独立性都可以放松']
    ];
    tb.innerHTML = rows.map((r, i) => `<tr${i === 0 ? '' : ''}>` + r.map((c, j) => `<${i === 0 ? 'th' : 'td'}${j === 0 && i > 0 ? ' style="color:var(--theory);font-weight:600"' : ''}>${c}</${i === 0 ? 'th' : 'td'}>`).join('') + '</tr>').join('');

    function reset() {
      st.n = 0; st.runs = []; st.meanPath = [];
      App.views['m4-lln'].rngL = App.rng(303);
      draw();
    }
    this.reset = reset;

    function sampleOne(rng) {
      if (st.dist === 'exp') return -Math.log(1 - rng());
      if (st.dist === 'unif') return rng();
      /* 伽马 0.8：用两段混合近似（厚尾演示）——直接用内核采样 */
      return K.sample('gamma', { alpha: 0.8, lambda: 1 }, rng);
    }

    this.tick = () => { const B = 20; for (let i = 0; i < B; i++) this.step1(); };
    this.step1 = () => {
      const rng = App.views['m4-lln'].rngL || (App.views['m4-lln'].rngL = App.rng(303));
      st.n++;
      st.runs.push(sampleOne(rng));
      if (st.runs.length > 4000) st.runs.shift();
      draw();
    };

    function draw() {
      const trueMean = { exp: 1, unif: 0.5, gam: 0.8 }[st.dist];
      const mean = st.n ? K.mean(st.runs) : NaN;
      const maxN = Math.max(60, st.n);
      const pl = new Plot(c1, [0, maxN], [0, Math.max(2, trueMean * 2.2)], { title: `n = ${st.n}　样本均值 = ${isNaN(mean) ? '—' : fmtQ(mean)}` });
      pl.frame('n', '取值 / 均值');
      pl.hline(trueMean, CV.theory, [6, 5], '真值 E(X) = ' + fmtQ(trueMean));
      /* 均值路径 */
      if (st.n > 2) {
        const pts = [];
        const rng2 = App.rng(7); /* 占位：用保存的路径 */
        for (let i = 1; i <= st.n; i++) pts.push([i, mean]);   /* 简化：用当前均值 */
        /* 真正的路径需要累计均值——重新计算 */
        let acc = 0;
        const path = [];
        st.runs.forEach((v, i) => { acc += v; path.push([i + 1, acc / (i + 1)]); });
        pl.polyline(path.filter((_, i) => i % 3 === 0), CV.cum, 2);
      }
      /* 原始样本散点（最近 60 个） */
      const tail = st.runs.slice(-60);
      tail.forEach((v, i) => pl.dots([[st.n - tail.length + i + 1, v]], CV.freq, 3, 0.85));
      App.views['m4-lln'].ro.innerHTML =
        `琥珀线 = 累计均值（整体稳定，趋向 $E(X)$）；洋红点 = 最近 60 次的单次结果（依然上蹿下跳）\n` +
        `定律只约束「平均后的整体」，从不承诺某一次试验的结果——偶然性不会消失，只是被平均掉。\n` +
        `${st.n < 200 ? '样本还少：均值路径波动明显，继续播放观察。' : '样本充足：均值路径已贴近真值（种子 ' + App.seed + '，可复现）。'}`;
    }
    this.draw = draw;
    reset();
  },
  steps: [
    { t: '三个定律是一家人', d: '条件逐级放宽：伯努利（只掷硬币）$\\to$ 切比雪夫（独立同分布、方差有限）$\\to$ 马尔科夫（可以不独立！只要方差条件）。',
      apply() { App.setPlay(false); } },
    { t: '共同结论', d: '都是「样本均值（或频率）依概率收敛到期望」——大数定律是「平均值的稳定性」的数学表述。',
      apply() {} },
    { t: '模拟：厚尾分布也可以', d: '切到伽马 $Ga(0.8, 1)$：方差有限，均值照样收敛——切比雪夫定律不挑分布形状。',
      apply() { this.st.dist = 'gam'; this.reset(); App.setPlay(true); } },
    { t: '整体稳定 vs 单次随机', d: '琥珀累计均值线越来越平；洋红单次样本点依然剧烈跳动——两件事同时成立！',
      apply() {} },
    { t: '马尔科夫的关键', d: '不独立也行：只要 $\\Sigma\\operatorname{Var}/n^{2} \\to 0$。例如相关但不强的序列，均值仍收敛。',
      apply() { App.setPlay(false); } },
    { t: '一句话解释', d: '大数定律 = 「多算几次求平均，平均就稳了」的严格化；它保证赌场稳赚、保险不亏、民调可用。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 4.4 特征函数 ---------- */
App.register({
  id: 'm4-cf', group: '模块四 · 大数定律与中心极限定理',
  title: '特征函数 $\\varphi(t)=E[e^{itX}]-$— 实部 / 虚部曲线',
  desc: '用特征函数验证正态、泊松的可加性',
  build(area, ctrl, ctl) {
    const st = this.st = { dist: 'norm', mu1: 1, s1: 1, mu2: 2, s2: 1.5, lam1: 2, lam2: 3 };
    const c1 = ctl.canvas(760, 420, '$\\varphi(t)$ 的实部（青蓝）与虚部（洋红）；独立和的 $\\varphi=\\varphi_{1}\\cdot \\varphi_{2}$（橙红点 = 直接算和的分布）');
    this.c1 = c1;

    ctl.header('分布与参数');
    ctl.buttons({ options: [{ v: 'norm', t: '正态（可加性）' }, { v: 'pois', t: '泊松（可加性）' }], value: 'norm',
      onchange: v => { st.dist = v; rebuild(); } });
    this.sliders = [];
    this.ro = ctl.box('');
    ctl.formula('$\\varphi(t)=E[e^{itX}]=E[\\cos tX]+i\\cdot E[\\sin tX]$<br>可加性：$X_{1}, X_{2}$ 独立 $\\Rightarrow \\varphi_{X_{1}+X_{2}}(t)=\\varphi_{1}(t)\\cdot \\varphi_{2}(t)$<br>正态：$\\varphi(t)=e^{i\\mu t-\\sigma^{2}t^{2}/2} \\to N(\\mu_{1}+\\mu_{2}, \\sigma_{1}^{2}+\\sigma_{2}^{2})$；泊松：$\\varphi(t)=e^{\\lambda(e^{it}-1)} \\to P(\\lambda_{1}+\\lambda_{2})$');

    const view = this;
    function rebuild() {
      view.sliders.forEach(s => s.input.closest('.ctl-row').remove());
      view.sliders = [];
      const add = (label, min, max, step, val, set) => {
        view.sliders.push(ctl.slider({ label, min, max, step, value: val, fmt: fmtQ,
          oninput: v => { set(v); draw(); } }));
      };
      if (st.dist === 'norm') {
        add('$X_{1}$ 的 $\\mu_{1}$', -3, 3, 0.1, st.mu1, v => st.mu1 = v);
        add('$X_{1}$ 的 $\\sigma_{1}$', 0.3, 3, 0.1, st.s1, v => st.s1 = v);
        add('$X_{2}$ 的 $\\mu_{2}$', -3, 3, 0.1, st.mu2, v => st.mu2 = v);
        add('$X_{2}$ 的 $\\sigma_{2}$', 0.3, 3, 0.1, st.s2, v => st.s2 = v);
      } else {
        add('$X_{1}$ 的 $\\lambda_{1}$', 0.5, 10, 0.5, st.lam1, v => st.lam1 = v);
        add('$X_{2}$ 的 $\\lambda_{2}$', 0.5, 10, 0.5, st.lam2, v => st.lam2 = v);
      }
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      const T = 9;
      const pl = new Plot(c1, [-T, T], [-1.15, 1.15], { title: st.dist === 'norm' ? '正态可加性验证' : '泊松可加性验证' });
      pl.frame('t', 'φ(t)');
      pl.hline(0, CV.dim, [4, 4]);
      pl.hline(1, CV.dim, [4, 4], 'φ(0)=1');
      /* X1+X2 的特征函数 = φ1·φ2（青蓝/洋红曲线） */
      const phiSum = t => {
        if (st.dist === 'norm') {
          const a = K.charFn('norm', { mu: st.mu1, sigma: st.s1 }, t);
          const b = K.charFn('norm', { mu: st.mu2, sigma: st.s2 }, t);
          return K.cmul(a, b);
        } else {
          const a = K.charFn('pois', { lambda: st.lam1 }, t);
          const b = K.charFn('pois', { lambda: st.lam2 }, t);
          return K.cmul(a, b);
        }
      };
      pl.curve(t => phiSum(t).re, CV.theory, 2.4);
      pl.curve(t => phiSum(t).im, CV.freq, 2.4);
      /* 直接算和的分布的特征函数（橙红采样点，应完全重合） */
      const sumCdf = x => st.dist === 'norm'
        ? K.normCdfMN(x, st.mu1 + st.mu2, Math.sqrt(st.s1 * st.s1 + st.s2 * st.s2))
        : K.poissonCdf(x, st.lam1 + st.lam2);
      /* 数值特征函数 φ(t)=∫e^{itx}dF(x)——连续:积分;离散:对 k 求和 */
      const phiDirect = t => {
        if (st.dist === 'norm') {
          const s = st.s1 * st.s1 + st.s2 * st.s2, m = st.mu1 + st.mu2;
          const re = K.simpson(x => Math.cos(t * x) * K.normPdfMN(x, m, Math.sqrt(s)), m - 8 * Math.sqrt(s), m + 8 * Math.sqrt(s), 1e-9);
          const im = K.simpson(x => Math.sin(t * x) * K.normPdfMN(x, m, Math.sqrt(s)), m - 8 * Math.sqrt(s), m + 8 * Math.sqrt(s), 1e-9);
          return { re, im };
        }
        const lam = st.lam1 + st.lam2;
        const pmax = Math.ceil(lam + 8 * Math.sqrt(lam));
        let re = 0, im = 0;
        let pk = Math.exp(-lam);
        for (let k = 0; k <= pmax; k++) {
          if (k > 0) pk *= lam / k;
          re += pk * Math.cos(t * k); im += pk * Math.sin(t * k);
        }
        return { re, im };
      };
      for (let i = 0; i <= 44; i++) {
        const t = -T + 2 * T * i / 44;
        const pd = phiDirect(t);
        pl.dots([[t, pd.re]], CV.warn, 3.4, 0.9);
        pl.dots([[t, pd.im]], 'rgba(255,183,3,.7)', 3, 0.7);
      }
      /* 误差 */
      let err = 0;
      for (let i = 0; i <= 88; i++) {
        const t = -T + 2 * T * i / 88;
        const a = phiSum(t), b = phiDirect(t);
        err = Math.max(err, Math.hypot(a.re - b.re, a.im - b.im));
      }
      App.views['m4-cf'].ro.innerHTML =
        `橙红点 = 用「和的分布」直接积分/求和得到的 $\\varphi(t)$\n` +
        `曲线 $=\\varphi_{1}(t)\\cdot \\varphi_{2}(t)$（特征函数乘法）\n` +
        `最大重合误差 = <b class="c">${fmt6(err)}</b> $\\to$ 可加性验证${err < 1e-4 ? '✔' : '…'}\n` +
        (st.dist === 'norm'
          ? `N(μ₁=${fmtQ(st.mu1)},σ₁=${fmtQ(st.s1)}) + N(μ₂=${fmtQ(st.mu2)},σ₂=${fmtQ(st.s2)}$)=N($${fmtQ(st.mu1 + st.mu2)}, ${fmtQ(st.s1 ** 2 + st.s2 ** 2)})`
          : `P(λ₁=${fmtQ(st.lam1)}) + P(λ₂=${fmtQ(st.lam2)}$)=P($${fmtQ(st.lam1 + st.lam2)})　E=Var=${fmtQ(st.lam1 + st.lam2)}`) +
        `\n一句话：独立求和时特征函数直接相乘——它把「卷积」变成了「乘法」，这正是 CLT 证明的钥匙。`;
    }
    this.draw = draw;
    rebuild();
  },
  steps: [
    { t: '现象：一根曲线对（实部+虚部）', d: '$\\varphi(t)$ 是复值函数：青蓝实部、洋红虚部。$\\varphi(0)=1$，$|\\varphi(t)|\\le 1$。',
      apply() { App.setPlay(false); } },
    { t: '正态的可加性', d: '两个独立正态之和仍是正态：均值相加、方差相加。橙红点（直接算）与曲线（$\\varphi_{1}\\varphi_{2}$）重合。',
      apply() {} },
    { t: '调参重验', d: '拖动 $\\sigma_{1}$、$\\mu_{2}$：任何参数下重合误差都 $\\approx 10^{-6}$ 级别——乘法性质对一切独立和成立。',
      apply() { this.st.mu1 = 2; this.st.s2 = 2; this.draw(); this.sliders?.[0]?.set?.(2); this.sliders?.[3]?.set?.(2); } },
    { t: '泊松的可加性', d: '切换：$P(\\lambda_{1})+P(\\lambda_{2})=P(\\lambda_{1}+\\lambda_{2})$。电话呼叫叠加、事故计数叠加都是它。',
      apply() { this.st.dist = 'pois'; this.rebuild(); } },
    { t: '乘法 vs 卷积', d: '密度的和 = 卷积（难算）；特征函数的和 = 乘法（好算）。这就是引入 $\\varphi(t)$ 的动机。',
      apply() { App.setPlay(false); } },
    { t: '一句话解释', d: '特征函数是分布的「指纹」：一一对应，且把卷积变乘法——CLT 的证明正是「标准化和的 $\\varphi$ 趋近 $e^{-t^{2}/2}$」。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.rebuild?.(); },
  getState() { return { dist: this.st?.dist }; }
});

/* ---------- 4.5 中心极限定理 ---------- */
App.register({
  id: 'm4-clt', group: '模块四 · 大数定律与中心极限定理',
  title: '中心极限定理 —— 五类总体的标准化和 $\\to N(0, 1)$',
  desc: '$n=1/2/5/30/100$；偏度$\\to 0$、峰度$\\to 3$ 与 Q-Q 图',
  build(area, ctrl, ctl) {
    const st = this.st = { pop: 'unif', n: 5, Nsim: 4000 };
    const c1 = ctl.canvas(560, 400, '标准化和的直方图（洋红） $vs N(0, 1)$ 密度（青蓝）');
    const c2 = ctl.canvas(400, 400, 'Q-Q 图（横轴=正态分位数，纵轴=样本分位数）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('总体（标准化后求 n 个的和）');
    ctl.buttons({ options: [
      { v: 'unif', t: '均匀' }, { v: 'exp', t: '指数' }, { v: 'binom', t: '二项' },
      { v: 'pois', t: '泊松' }, { v: 'pareto', t: '厚尾帕累托' }], value: 'unif',
      onchange: v => { st.pop = v; draw(); } });
    ctl.buttons({ options: [1, 2, 5, 30, 100].map(v => ({ v, t: '$n=$' + v })), value: 5,
      onchange: v => { st.n = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('独立同分布、方差有限 $\\Rightarrow(\\Sigma X^{i}-n\\mu)/(\\sqrt{}n\\cdot \\sigma)\\to N(0, 1)$（依分布）<br>偏度随 $1/\\sqrt{}n$ 衰减，峰度 $\\to 3$');

    /* 总体参数 */
    function popInfo() {
      switch (st.pop) {
        case 'unif': return { sample: r => r(), mu: 0.5, sd: Math.sqrt(1 / 12), name: '$U(0, 1)$' };
        case 'exp': return { sample: r => -Math.log(1 - r()), mu: 1, sd: 1, name: '$Exp(1)$' };
        case 'binom': return { sample: r => { let c = 0; for (let i = 0; i < 10; i++) if (r() < 0.3) c++; return c; }, mu: 3, sd: Math.sqrt(2.1), name: '$B(10, 0.3)$' };
        case 'pois': return { sample: r => { const L = Math.exp(-2); let k = 0, pk = 1; do { k++; pk *= r(); } while (pk > L); return k - 1; }, mu: 2, sd: Math.sqrt(2), name: '$P(2)$' };
        case 'pareto': return { sample: r => Math.pow(1 - r(), -1 / 3), mu: 1.5, sd: Math.sqrt(0.75), name: 'Pareto$(\\alpha=3)$' };
      }
    }

    function draw() {
      const info = popInfo();
      const rng = App.rng(404 + st.n * 7);
      const sums = [];
      const n = st.n;
      for (let i = 0; i < st.Nsim; i++) {
        let s = 0;
        for (let j = 0; j < n; j++) s += info.sample(rng);
        sums.push((s - n * info.mu) / (Math.sqrt(n) * info.sd));
      }
      sums.sort((a, b) => a - b);
      /* 直方图 */
      const lo = -4.5, hi = 4.5, nb = 56;
      const hg = histogram(sums, nb, lo, hi);
      let ym = 0; for (const v of hg.cnt) ym = Math.max(ym, v);
      const pl = new Plot(c1, [lo, hi], [0, Math.max(0.42, ym * 1.2)],
        { title: `总体 ${info.name}　n = ${n}　${st.Nsim} 次模拟（种子 ${App.seed}）` });
      pl.frame('标准化和', '密度');
      const g1 = c1.ctx;
      hg.cnt.forEach((v, i) => {
        if (v <= 0) return;
        const x0 = lo + i * hg.binw;
        g1.fillStyle = 'rgba(247,37,133,.45)';
        g1.fillRect(pl.X(x0), pl.Y(v), pl.X(x0 + hg.binw) - pl.X(x0) + 0.6, pl.Y(0) - pl.Y(v));
      });
      pl.curve(K.normPdf, CV.theory, 2.4);
      /* 统计量 */
      const sk = K.skewness(sums), ku = K.kurtosis(sums);
      /* QQ 图 */
      const pl2 = new Plot(c2, [-4, 4], [-4, 4], { title: 'Q-Q 图：点越贴对角线越像正态' });
      pl2.frame('正态分位数', '样本分位数');
      pl2.raw(g => {
        g.strokeStyle = CV.dim; g.setLineDash([5, 4]); g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(pl2.X(-4), pl2.Y(-4)); g.lineTo(pl2.X(4), pl2.Y(4)); g.stroke();
        g.setLineDash([]);
      });
      const M = 250;
      const qq = [];
      for (let i = 0; i < M; i++) {
        const p = (i + 0.5) / M;
        qq.push([K.normQuantile(p), sums[Math.floor(p * sums.length)]]);
      }
      pl2.dots(qq, CV.freq, 2.6, 0.8);
      App.views['m4-clt'].ro.innerHTML =
        `样本偏度 = <b class="c">${fmtQ(sk)}</b>（→0）　样本峰度 = <b class="c">${fmtQ(ku)}</b>（$\\to 3$）\n` +
        `${st.pop === 'pareto' && n < 30 ? '厚尾总体（帕累托 α=3）：n 小时右尾明显偏厚，收敛最慢——如实呈现波动。' : ''}` +
        `${n === 1 ? 'n=1：直方图就是总体本身的形状（标准化后）。' : ''}` +
        `${n >= 30 ? 'n≥30：直方图已与青蓝正态曲线几乎重合，Q-Q 点贴对角线。' : 'n 较小：形状仍带总体「胎记」（偏斜/右尾），继续增大 n 观察。'}\n` +
        `一句话：不管总体长什么样（方差有限），「很多个加起来再标准化」必然像正态——正态是无处不在的极限形状。`;
    }
    this.draw = draw;
    this.reset = draw;
    draw();
  },
  steps: [
    { t: '现象：$n=1$ 就是总体', d: '均匀总体标准化后是「方帽子」；指数是右偏；帕累托右尾很长。',
      apply() { this.st.n = 1; this.st.pop = 'unif'; this.draw(); App.setPlay(false); } },
    { t: '换总体看「胎记」', d: '切到指数：$n=1$ 强右偏。偏度$\\approx 2$，峰度$\\approx 9-$—离正态很远。',
      apply() { this.st.pop = 'exp'; this.draw(); } },
    { t: '$n=5$：胎记减淡', d: '和的偏度按 $1/\\sqrt{}n$ 衰减：偏度$\\approx 2/\\sqrt{}5\\approx 0.9$，仍可见但明显减弱。',
      apply() { this.st.n = 5; this.draw(); } },
    { t: '$n=30$：几乎正态', d: '直方图贴上青蓝曲线，Q-Q 点贴对角线，峰度逼近 3。「$n\\ge 30$ 经验法则」的来源。',
      apply() { this.st.n = 30; this.draw(); } },
    { t: '厚尾总体最慢', d: '帕累托 $\\alpha=3$：$n=5$ 时右尾仍厚；$n=100$ 才完全像正态。方差有限是 CLT 的底线。',
      apply() { this.st.pop = 'pareto'; this.st.n = 100; this.draw(); } },
    { t: 'Q-Q 图怎么看', d: '点在对角线上=正态；两端翘起=尾部偏厚；S 形=偏斜。Q-Q 是分布诊断的万能镜。',
      apply() { App.setPlay(false); } },
    { t: '一句话解释', d: 'CLT：噪声叠加的极限形状是正态。它是统计推断（置信区间、检验）能用的根基。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.draw?.(); },
  getState() { return { pop: this.st?.pop, n: this.st?.n }; }
});

/* ---------- 4.6 二项正态近似与连续性修正 ---------- */
App.register({
  id: 'm4-binomclt', group: '模块四 · 大数定律与中心极限定理',
  title: '二项分布的正态近似与连续性修正',
  desc: '精确值 / 修正近似 / 未修正近似三列对比 + 误差',
  build(area, ctrl, ctl) {
    const st = this.st = { n: 100, p: 0.3, k: 25 };
    const c1 = ctl.canvas(760, 400, '$B(n, p)$ 条形（青蓝）+ 正态曲线（琥珀）+ 连续性修正区间（阴影）');
    this.c1 = c1;

    ctl.header('参数');
    ctl.slider({ label: 'n', min: 10, max: 300, step: 5, value: 100, fmt: v => '$n=$' + v,
      oninput: v => { st.n = v; st.k = Math.min(st.k, v); draw(); } });
    ctl.slider({ label: 'p', min: 0.05, max: 0.95, step: 0.01, value: 0.3, fmt: fmtP,
      oninput: v => { st.p = v; draw(); } });
    ctl.slider({ label: '求 $P(X \\le k)$，k', min: 0, max: 300, step: 1, value: 25, fmt: v => '$k=$' + v,
      oninput: v => { st.k = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('未修正：$P(X\\le k)\\approx \\Phi((k-np)/\\sqrt{npq})$<br>连续性修正：$P(X\\le k)\\approx \\Phi((k+0.5-np)/\\sqrt{npq})$<br>（离散格点 k 与连续点 k+0.5 对齐）');

    function draw() {
      const n = st.n, p = st.p, k = Math.min(st.k, n);
      const mu = n * p, sg = Math.sqrt(n * p * (1 - p));
      const exact = K.binomCdf(k, n, p);
      const corr = K.normCdfMN(k + 0.5, mu, sg);
      const uncorr = K.normCdfMN(k, mu, sg);
      /* 画图 */
      const [k0, k1] = [Math.max(0, Math.floor(mu - 4.5 * sg)), Math.ceil(mu + 4.5 * sg)];
      let ym = 0;
      for (let i = k0; i <= k1; i++) ym = Math.max(ym, K.binomPmf(i, n, p));
      ym = Math.max(ym, K.normPdfMN(mu, mu, sg));
      const pl = new Plot(c1, [k0 - 1, k1 + 1], [0, ym * 1.25], { title: `$B($${n}, ${fmtQ(p)})　μ=${fmtQ(mu)}　σ=${fmtQ(sg)}` });
      pl.frame('k', '概率 / 密度');
      const g1 = c1.ctx;
      const w = (c1.w - 70) / (k1 - k0 + 1) * 0.8;
      for (let i = k0; i <= k1; i++) {
        const pv = K.binomPmf(i, n, p);
        if (pv <= 1e-14) continue;
        g1.fillStyle = i <= k ? 'rgba(76,201,240,.85)' : 'rgba(76,201,240,.35)';
        g1.fillRect(pl.X(i) - w / 2, pl.Y(pv), w, pl.Y(0) - pl.Y(pv));
      }
      pl.curve(x => K.normPdfMN(x, mu, sg), CV.cum, 2.4);
      /* 修正阴影 [k0, k+0.5] */
      g1.fillStyle = 'rgba(255,183,3,.16)';
      g1.fillRect(pl.X(k0), pl.Y(ym * 1.1), pl.X(k + 0.5) - pl.X(k0), pl.Y(0) - pl.Y(ym * 1.1));
      pl.vline(k + 0.5, CV.warn, [5, 4], 'k+0.5（修正）');
      pl.vline(k, CV.freq, [5, 4], 'k（未修正）');
      App.views['m4-binomclt'].ro.innerHTML =
        `P(X ≤ ${k})：\n` +
        `　精确（二项求和）　= <b class="c">${fmt6(exact)}</b>\n` +
        `　修正近似 Φ((k+0.5−μ)/σ) = <b class="t">${fmt6(corr)}</b>　误差 ${fmtP(Math.abs(corr - exact))}\n` +
        `　未修正 Φ((k−μ)/σ)　 = <span class="f">${fmt6(uncorr)}</span>　误差 <span class="w">${fmtP(Math.abs(uncorr - exact))}</span>\n` +
        `${Math.abs(corr - exact) < Math.abs(uncorr - exact) ? '修正版更准 ✔（一般都如此，尤其 p 偏离 0.5、n 不太大时）' : '本组参数下未修正碰巧更接近（偶发，随 n 增大修正版总体更稳）'}\n` +
        `适用条件：np ≥ 5 且 n(1−p) ≥ 5（当前 np=${fmtQ(mu)}, nq=${fmtQ(n - mu)}${(mu >= 5 && n - mu >= 5) ? ' ✔ 满足' : ' ✘ 不满足，近似不可靠'}）`;
    }
    this.draw = draw;
    draw();
  },
  steps: [
    { t: '现象：条形被正态曲线包住', d: '$n=100, p=0.3$：np、npq 都远超 5，正态近似条件满足。',
      apply() { App.setPlay(false); } },
    { t: '未修正为什么偏', d: '洋红线在整数 k 处：$\\Phi((k-\\mu)/\\sigma)$ 把「到 k 为止」理解成连续点到 k，漏了半格概率。',
      apply() {} },
    { t: '连续性修正', d: '橙红线挪到 k+0.5：把离散格点 k 对齐到连续区间中点。读数显示误差大幅缩小。',
      apply() {} },
    { t: 'p 偏离 0.5 时', d: '把 p 调到 0.9：分布左偏，修正的优势更明显。',
      apply() { this.st.p = 0.9; this.st.k = Math.round(this.st.n * 0.9); this.draw(); this.sliders?.[1]?.set?.(0.9); } },
    { t: 'n 小时慎用', d: '把 n 调到 10：近似变差——检查 $np\\ge 5$ 是否还满足（读数面板有 ✔/✘ 判定）。',
      apply() { this.st.n = 10; this.st.k = 5; this.draw(); this.sliders?.[0]?.set?.(10); } },
    { t: '一句话解释', d: 'CLT 给出「形状」，连续性修正给出「对齐」：离散问题套连续工具时，先补上那半格。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.st.n = 100; this.st.p = 0.3; this.st.k = 25; this.draw?.(); },
  getState() { return { n: this.st?.n, p: this.st?.p, k: this.st?.k }; }
});
