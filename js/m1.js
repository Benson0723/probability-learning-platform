'use strict';
/* =====================================================================
 * 模块一：随机事件与概率（11 学时）
 * ===================================================================== */

/* ---------- 1.1 样本空间与事件运算（两枚骰子 36 个样本点） ---------- */
App.register({
  id: 'm1-events', group: '模块一 · 随机事件与概率',
  title: '样本空间与事件运算 —— 两枚骰子的 36 个样本点',
  desc: '点选事件 A、B，实时高亮 $A\\cup B$、$A\\cap B$、$A-B$、$A^{c}$',
  build(area, ctrl, ctl) {
    const st = this.st = {
      A: new Set([1, 2, 3, 4, 5, 6]),        /* 存 (i-1)*6+(j-1) 索引：和为 7 */
      B: new Set([0, 1, 2, 3, 4, 5]),        /* 第一枚为 1 */
      edit: 'A', op: 'union',
      presets: {
        A: { '点数之和 = 7': s => new Set([1, 2, 3, 4, 5, 6]),
             '两枚点数相同': s => new Set([0, 7, 14, 21, 28, 35]),
             '点数之和 $\\ge 9$': s => new Set([9, 10, 11, 15, 16, 17, 21, 22, 23, 27, 28, 29, 33, 34, 35].filter(i => i < 36)),
             '至少一枚是 6': s => { const t = new Set(); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i === 5 || j === 5) t.add(i * 6 + j); return t; },
             '第一枚为偶数': s => { const t = new Set(); for (let i = 1; i < 6; i += 2) for (let j = 0; j < 6; j++) t.add(i * 6 + j); return t; } },
        B: { '第一枚为 1': s => new Set([0, 1, 2, 3, 4, 5]),
             '第二枚为奇数': s => { const t = new Set(); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j += 2) t.add(i * 6 + j); return t; },
             '点数之和 $\\le 4$': s => new Set([0, 1, 2, 6, 7, 12]),
             '两枚点数不同': s => { const t = new Set(); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== j) t.add(i * 6 + j); return t; } }
      }
    };

    const c1 = ctl.canvas(560, 460, '样本空间 $\\Omega={(i, j): i, j=1..6}$（点击格点编辑事件）');
    const c2 = ctl.canvas(340, 460, '文氏图');
    this.c1 = c1; this.c2 = c2;

    /* 控制面板 */
    ctl.header('编辑事件');
    ctl.buttons({ options: [{ v: 'A', t: '编辑 A' }, { v: 'B', t: '编辑 B' }], value: 'A',
      onchange: v => { st.edit = v; drawGrid(); } });
    ctl.select({ label: '为当前事件套用预设', options: [{ v: '', t: '— 选择预设 —' }], onchange: v => {
      if (v && st.presets[st.edit][v]) { st[st.edit] = st.presets[st.edit][v](); refresh(); } } });
    ctl.header('集合运算（高亮）');
    ctl.buttons({ options: [
      { v: 'union', t: '$A\\cup B$' }, { v: 'inter', t: '$A\\cap B$' }, { v: 'diffAB', t: '$A-B$' },
      { v: 'diffBA', t: '$B-A$' }, { v: 'cA', t: '$A^{c}$' }, { v: 'cB', t: '$B^{c}$' }], value: 'union',
      onchange: v => { st.op = v; drawGrid(); drawVenn(); } });
    this.ro = ctl.box('');

    c1.cv.addEventListener('click', e => {
      const r = c1.cv.getBoundingClientRect();
      const x = (e.clientX - r.left), y = (e.clientY - r.top);
      const i = Math.floor((x - 70) / 72), j = Math.floor((y - 60) / 60);
      if (i < 0 || i > 5 || j < 0 || j > 5) return;
      const idx = i * 6 + j;
      st[st.edit].has(idx) ? st[st.edit].delete(idx) : st[st.edit].add(idx);
      refresh();
    });

    function refresh() { drawGrid(); drawVenn(); showRO(); }
    const self = this;
    function drawGrid() {
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      const op = st.op;
      const inU = i => st.A.has(i) || st.B.has(i);
      const inI = i => st.A.has(i) && st.B.has(i);
      const inOp = i => op === 'union' ? inU(i) : op === 'inter' ? inI(i)
        : op === 'diffAB' ? (st.A.has(i) && !st.B.has(i))
        : op === 'diffBA' ? (st.B.has(i) && !st.A.has(i))
        : op === 'cA' ? !st.A.has(i) : !st.B.has(i);
      g.font = '13px "Segoe UI"'; g.textAlign = 'center';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const idx = i * 6 + j;
        const x = 70 + i * 72 + 36, y = 60 + j * 60 + 30;
        const a = st.A.has(idx), b = st.B.has(idx);
        g.beginPath(); g.arc(x, y, 22, 0, 2 * Math.PI);
        if (inOp(idx)) { g.fillStyle = CV.warn; g.globalAlpha = 0.85; }
        else if (a && b) { g.fillStyle = '#7B5CD6'; g.globalAlpha = 0.45; }
        else if (a) { g.fillStyle = CV.theory; g.globalAlpha = 0.35; }
        else if (b) { g.fillStyle = CV.freq; g.globalAlpha = 0.35; }
        else { g.fillStyle = '#1B2340'; g.globalAlpha = 0.7; }
        g.fill(); g.globalAlpha = 1;
        if (a && b) { g.strokeStyle = CV.cum; g.lineWidth = 2; g.stroke(); }
        g.fillStyle = CV.text;
        g.fillText(`(${i + 1},${j + 1})`, x, y + 4);
      }
      g.fillStyle = CV.dim; g.textAlign = 'left'; g.font = '12px "Segoe UI"';
      g.fillText('正在编辑：事件 ' + st.edit + '（点击格点加入/移出）　·　第一枚 ↑ 列（i），第二枚 → 行（j）', 70, 44);
    }
    function drawVenn() {
      const g = c2.ctx; g.clearRect(0, 0, c2.w, c2.h);
      const cx1 = c2.w / 2 - 55, cx2 = c2.w / 2 + 55, cy = 170, r = 95;
      const opName = { union: '$A\\cup B$', inter: '$A\\cap B$', diffAB: '$A-B$', diffBA: '$B-A$', cA: '$A^{c}$', cB: '$B^{c}$' }[st.op];
      /* 用裁剪实现交并差补着色 */
      const regionA = () => { g.beginPath(); g.arc(cx1, cy, r, 0, 2 * Math.PI); };
      const regionB = () => { g.beginPath(); g.arc(cx2, cy, r, 0, 2 * Math.PI); };
      g.save();
      g.fillStyle = 'rgba(255,107,53,.55)';
      g.beginPath(); g.rect(0, 0, c2.w, c2.h);
      if (st.op === 'union') { regionA(); regionB(); }
      else if (st.op === 'inter') { regionA(); g.clip(); regionB(); g.fill(); g.restore(); g.save(); }
      else if (st.op === 'diffAB') { regionA(); g.clip(); regionB(); g.rect(cx2 + r, cy - r, 10, 10); g.fill('evenodd'); }
      else if (st.op === 'diffBA') { regionB(); g.clip(); regionA(); g.rect(cx1 + r, cy - r, 10, 10); g.fill('evenodd'); }
      else if (st.op === 'cA') { regionA(); g.rect(cx1 + r, cy - r, 10, 10); g.fill('evenodd'); }
      else if (st.op === 'cB') { regionB(); g.rect(cx2 + r, cy - r, 10, 10); g.fill('evenodd'); }
      else g.fill();
      g.restore();
      /* 交集额外高亮 */
      if (st.op === 'union') { regionA(); regionB(); }
      /* 圆圈轮廓 */
      regionA(); g.strokeStyle = CV.theory; g.lineWidth = 2.4; g.stroke();
      regionB(); g.strokeStyle = CV.freq; g.lineWidth = 2.4; g.stroke();
      g.font = '17px "Segoe UI"'; g.fillStyle = CV.theory; g.textAlign = 'center';
      g.fillText('A', cx1 - 40, cy - 105);
      g.fillStyle = CV.freq; g.fillText('B', cx2 + 40, cy - 105);
      g.fillStyle = CV.warn; g.font = '15px "Segoe UI"';
      g.fillText('高亮：' + opName, c2.w / 2, 320);
      g.fillStyle = CV.dim; g.font = '12px "Segoe UI"';
      g.fillText('矩形 = 样本空间 Ω', c2.w / 2, 350);
    }
    function showRO() {
      const nA = st.A.size, nB = st.B.size;
      const nAB = [...st.A].filter(i => st.B.has(i)).length;
      const nU = nA + nB - nAB;
      const names = { union: '$A\\cup B$', inter: '$A\\cap B$', diffAB: '$A-B$', diffBA: '$B-A$', cA: '$A^{c}$', cB: '$B^{c}$' };
      const cnts = { union: nU, inter: nAB, diffAB: nA - nAB, diffBA: nB - nAB, cA: 36 - nA, cB: 36 - nB };
      self.ro.innerHTML =
        `<span class="t">P(A)</span> = ${nA}/36 = <b>${fmtP(nA / 36)}</b>\n` +
        `<span class="f">P(B)</span> = ${nB}/36 = <b>${fmtP(nB / 36)}</b>\n` +
        `<span class="c">P(A∩B)</span> = ${nAB}/36 = <b>${fmtP(nAB / 36)}</b>\n` +
        `<span class="c">$P(A\\cup B)$</span> = (${nA}+${nB}-${nAB})/36 = <b>${fmtP(nU / 36)}</b>\n` +
        `当前高亮 ${names[st.op]}：${cnts[st.op]} 个样本点，P = <b>${fmtP(cnts[st.op] / 36)}</b>`;
    }
    /* 预设下拉填充 */
    const sel = ctrl.select; /* 占位 */
    refresh();
  },
  getState() { return {}; }
});

/* ---------- 1.2 频率与概率（±k√(pq/n) 波动带） ---------- */
App.register({
  id: 'm1-freq', group: '模块一 · 随机事件与概率',
  title: '频率与概率 —— 频率随 n 增大稳定于 p',
  desc: '重复试验动画 + 波动带；「稳定于」$\\ne$「等于」',
  build(area, ctrl, ctl) {
    const st = this.st = { kind: 'coin', p: 0.5, k: 1, n: 0, succ: 0, path: [], maxN: 5000 };
    const c1 = ctl.canvas(760, 430, '频率折线与 $\\pm k\\cdot \\sqrt{pq/n}$ 波动带');
    const c2 = ctl.canvas(300, 430, '最近一次试验的记录');
    this.c1 = c1; this.c2 = c2;

    ctl.header('试验设置');
    ctl.buttons({ options: [{ v: 'coin', t: '抛硬币' }, { v: 'dice6', t: '掷骰子（出 6）' }, { v: 'custom', t: '自定义 p' }], value: 'coin',
      onchange: v => { st.kind = v; st.p = v === 'coin' ? 0.5 : v === 'dice6' ? 1 / 6 : 0.3; reset(); if (v === 'custom') pSl.input.focus(); } });
    const pSl = ctl.slider({ label: '自定义 p', min: 0.05, max: 0.95, step: 0.01, value: 0.3, fmt: fmtQ,
      oninput: v => { if (st.kind === 'custom') { st.p = v; reset(); } else pSl.set(st.kind === 'coin' ? 0.5 : 1 / 6); } });
    ctl.slider({ label: '波动带系数 k', min: 1, max: 3, step: 1, value: 1, fmt: v => v + '$\\sigma$带',
      oninput: v => { st.k = v; draw(); } });
    ctl.slider({ label: '每帧试验批大小', min: 1, max: 100, step: 1, value: 5, fmt: v => v + ' 次/帧',
      oninput: v => { st.batch = v; } });
    st.batch = 5;
    this.ro = ctl.box('');
    ctl.formula('频率 $f_{n}(A)=n_{A}/n$ ；波动带 $\\pm k\\cdot \\sqrt{pq/n}$，$q=1-p$');

    function reset() {
      st.n = 0; st.succ = 0; st.path = [[0, 0.5]];
      App.views['m1-freq'].rngF = App.rng(11);
      draw();
    }
    this.reset = reset;

    function stepOnce() {
      const rng = App.views['m1-freq'].rngF || (App.views['m1-freq'].rngF = App.rng(11));
      st.batch = st.batch || 5;
      for (let i = 0; i < st.batch && st.n < st.maxN; i++) {
        st.n++;
        if (rng() < st.p) st.succ++;
      }
      st.path.push([st.n, st.succ / st.n]);
      draw();
    }
    this.step1 = stepOnce;

    this.tick = dt => {
      const sp = Math.max(1, Math.round(st.batch * dt * 60 / 5));
      stepOnce();
    };

    function draw() {
      const rng = App.views['m1-freq'].rngF;
      const p = st.p, q = 1 - p;
      const pl = new Plot(c1, [0, st.maxN], [0, 1], { title: '频率 $f_{n}$ 的收敛过程（洋红=实验值，青蓝=理论值 p）' });
      pl.frame('试验次数 n', '频率');
      pl.hline(p, CV.theory, [6, 5], '理论值 p = ' + fmtP(p));
      /* 波动带 ±k√(pq/n) */
      const band = n => st.k * Math.sqrt(p * q / n);
      const g = c1.ctx;
      g.save();
      g.fillStyle = CV.band;
      g.beginPath();
      g.moveTo(pl.X(1), pl.Y(Math.min(1, p + band(1))));
      for (let n = 2; n <= st.maxN; n += 2) g.lineTo(pl.X(n), pl.Y(Math.min(1, p + band(n))));
      for (let n = st.maxN; n >= 2; n -= 2) g.lineTo(pl.X(n), pl.Y(Math.max(0, p - band(n))));
      g.closePath(); g.fill();
      g.restore();
      g.fillStyle = CV.dim; g.font = '11px "Segoe UI"'; g.textAlign = 'left';
      g.fillText(`±${st.k}·√(pq/n) 波动带`, pl.X(st.maxN * 0.62), pl.Y(p + band(st.maxN * 0.62)) - 8);
      /* 频率折线（实验值） */
      if (st.path.length > 1) pl.polyline(st.path, CV.freq, 1.8);
      /* 侧图：最后若干次的结果序列 */
      const pl2 = new Plot(c2, [0, 1], [0, 1], { title: '运行统计' });
      pl2.frame('', '');
      const freq = st.n ? st.succ / st.n : 0;
      pl2.raw(g2 => {
        g2.textAlign = 'left';
        const rows = [
          ['样本量 n', st.n],
          ['成功次数', st.succ],
          ['实验频率 $f_{n}$', fmtP(freq)],
          ['理论值 p', fmtP(p)],
          [`$|f_{n}-p|$`, fmtP(Math.abs(freq - p))],
          [`$k\\sqrt{pq/n}$`, fmtP(band(Math.max(1, st.n)))],
        ];
        g2.font = '13px "Segoe UI"';
        rows.forEach((r, i) => {
          g2.fillStyle = CV.dim; g2.fillText(r[0], 60, 80 + i * 34);
          g2.fillStyle = CV.text; g2.font = '13px Consolas';
          g2.fillText(String(r[1]), 210, 80 + i * 34);
          g2.font = '13px "Segoe UI"';
        });
        g2.fillStyle = CV.dim;
        g2.fillText('随机种子：' + App.seed, 60, 300);
        g2.fillStyle = CV.freq;
        g2.fillText('实验频率只能「估计」概率', 60, 340);
        g2.fillText('n→∞ 时 fₙ 依概率收敛于 p', 60, 362);
      });
      /* 更新读数 */
      App.views['m1-freq'].ro.innerHTML =
        `n = <b>${st.n}</b>　实验频率 = <b><span class="f">${st.n ? fmtP(freq) : '—'}</span></b>　` +
        `理论值 p = <b><span class="t">${fmtP(p)}</span></b>\n` +
        `波动带 [${fmtP(Math.max(0, p - band(Math.max(1, st.n))))}, ${fmtP(Math.min(1, p + band(Math.max(1, st.n))))}]　` +
        `频率<span class="w">稳定于</span>$p \\ne$ 必然等于 p（偶然中蕴含必然，个别结果仍有偶然性）`;
    }
    this.draw = draw;
    reset();
  },
  steps: [
    { t: '现象：少量试验时频率剧烈波动', d: '先只做少量几次试验，观察洋红折线的起伏——频率并不「听话」。',
      apply() { this.reset(); this.st.batch = 1; App.setPlay(true); } },
    { t: '继续增大 n（数百次）', d: '试验次数加大后波动幅度开始变小，频率围绕理论值 p 上下震荡。',
      apply() { this.st.batch = 8; } },
    { t: 'n 达到数千次', d: '折线越来越贴近青蓝水平线（理论值 p）。这是「频率稳定于概率」的经验事实。',
      apply() { this.st.batch = 30; } },
    { t: '加上 $1\\sigma$ 波动带', d: '浅白区域是 $\\pm \\sqrt{pq/n}$（$k=1$）。约 68% 的时刻频率落在此带内——带的宽度随 n 按 $1/\\sqrt{}n$ 收缩。',
      apply() { this.st.k = 1; App.views['m1-freq']?.draw?.(); } },
    { t: '$2\\sigma$ 与 $3\\sigma$ 带', d: '把 k 调到 3：几乎全部时刻落在带内。切比雪夫不等式给出一般保证，但不保证每一时刻都相等。',
      apply() { this.st.k = 3; } },
    { t: '公式与一句话解释', d: '$f_{n}(A)=n$ₐ/n 依概率收敛于 $P(A)$。「稳定于」是整体趋势，不是逐点相等——这正是偶然与必然的辩证关系。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); this.st && (this.st.k = 1); this.draw?.(); },
  getState() { return { n: this.st?.n, p: this.st?.p, k: this.st?.k }; }
});

/* ---------- 1.3 古典概型与几何概型 ---------- */
App.register({
  id: 'm1-cg', group: '模块一 · 随机事件与概率',
  title: '古典概型与几何概型 —— 计数 / 投点',
  desc: '可枚举样本点计数过程；单位正方形随机投点，面积比给概率',
  build(area, ctrl, ctl) {
    const st = this.st = { mode: 'classic', prob: 'sum7', region: 'circle', n: 0, hits: 0, pts: [], ftext: 'x + y < 1' };
    const c1 = ctl.canvas(560, 420);
    const c2 = ctl.canvas(340, 420);
    this.c1 = c1; this.c2 = c2;

    ctl.header('概型');
    ctl.buttons({ options: [{ v: 'classic', t: '古典概型（计数）' }, { v: 'geo', t: '几何概型（投点）' }], value: 'classic',
      onchange: v => { st.mode = v; refresh(); } });

    /* 古典概型问题 */
    const probs = {
      sum7: { name: '两枚骰子点数之和 = 7', test: (i, j) => i + j === 7 },
      even: { name: '点数之和为偶数', test: (i, j) => (i + j) % 2 === 0 },
      six: { name: '至少一枚出 6', test: (i, j) => i === 6 || j === 6 },
      diff1: { name: '两枚点数之差的绝对值 = 1', test: (i, j) => Math.abs(i - j) === 1 }
    };
    const regions = {
      circle: { name: '圆 $(x-0.5)^{2}+(y-0.5)^{2}\lt 0.25$（内切圆）', in: (x, y) => (x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5) < 0.25, area: () => Math.PI * 0.25 },
      half: { name: 'y < x（对角线下方）', in: (x, y) => y < x, area: () => 0.5 },
      tri: { name: '抛物线弓形 $y\lt 2x(1-x)$', in: (x, y) => y < 2 * x * (1 - x), area: () => K.simpson(x => 2 * x * (1 - x), 0, 1) },
      custom: { name: '自定义不等式', in: null, area: null }
    };
    this.probs = probs; this.regions = regions;
    this.selC = ctl.select({ label: '古典概型问题', options: Object.keys(probs).map(k => ({ v: k, t: probs[k].name })), value: 'sum7',
      onchange: v => { st.prob = v; st.counted = 0; refresh(); } });
    this.selR = ctl.select({ label: '几何概型区域', options: Object.keys(regions).map(k => ({ v: k, t: regions[k].name })), value: 'circle',
      onchange: v => { st.region = v; st.pts = []; st.n = 0; st.hits = 0; refresh(); } });
    this.txtF = ctl.text({ label: '自定义不等式 f(x,y)', value: st.ftext,
      onchange: v => { st.ftext = v; st.pts = []; st.n = 0; st.hits = 0; refresh(); } });
    ctl.buttons({ options: [{ v: 'step', t: '单步投点' }, { v: 'x10', t: '+100 点' }], value: '', onchange: v => {
      if (v === 'step') this.step1(); else { for (let i = 0; i < 100; i++) this.step1(); } } });
    ctl.formula('古典概型：$P(A)=m/n$（等可能计数）\n几何概型：$P(A)=$ 区域测度之比（面积比）');
    this.ro = ctl.box('');

    function regionFn(x, y) {
      if (st.region === 'custom') {
        try { return Function('x', 'y', 'return (' + st.ftext + ')')(x, y); }
        catch (e) { return false; }
      }
      return regions[st.region].in(x, y);
    }
    this.regionFn = regionFn;

    function refresh() {
      st.counted = 0;
      if (st.mode === 'geo' && st.region === 'custom') {
        st.pts = []; st.n = 0; st.hits = 0;
      }
      /* 理论概率（面积）只在此处重算一次，避免每帧重算 */
      st.areaTxt = computeAreaTxt();
      draw();
    }
    function computeAreaTxt() {
      if (st.region !== 'custom') return fmtP(regions[st.region].area());
      /* 自定义区域：500×500 网格数值积分估计面积（标注为估计值） */
      try {
        const M = 500;
        let hit = 0;
        for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
          if (regionFn((i + 0.5) / M, (j + 0.5) / M)) hit++;
        }
        return fmtP(hit / (M * M)) + '<span style="color:var(--dim)">（数值积分估计）</span>';
      } catch (e) { return '表达式无效'; }
    }
    this.reset = () => { st.counted = 0; st.pts = []; st.n = 0; st.hits = 0; draw(); };

    this.step1 = () => {
      if (st.mode === 'classic') { st.counted = Math.min(36, (st.counted || 0) + 1); }
      else {
        const rng = (this.rngG ||= App.rng(21));
        const x = rng(), y = rng();
        st.n++; st.pts.push([x, y, regionFn(x, y)]);
        if (regionFn(x, y)) st.hits++;
      }
      draw();
    };
    this.tick = dt => {
      const steps = Math.max(1, Math.round(dt * 90));
      for (let i = 0; i < steps; i++) this.step1();
    };

    function draw() {
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      const pl = new Plot(c1, [-0.15, 1.15], [-0.15, 1.15], {
        title: st.mode === 'classic' ? `古典概型：${probs[st.prob].name}（逐点计数 ${st.counted || 0}/36）` : '几何概型：单位正方形随机投点（洋红=落入区域）'
      });
      pl.frame('x', 'y');
      if (st.mode === 'classic') {
        const P = probs[st.prob];
        const cnt = st.counted || 0;
        let m = 0;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
          const idx = i * 6 + j;
          const hit = P.test(i + 1, j + 1);
          if (hit && idx < cnt) m++;
          pl.dots([[i / 5, j / 5]], idx < cnt ? (hit ? CV.warn : '#39406b') : '#232b52', idx < cnt ? 9 : 7, idx < cnt ? 0.95 : 0.6);
          pl.raw(g2 => {
            g2.fillStyle = idx < cnt ? CV.text : '#545c85';
            g2.font = '11px "Segoe UI"'; g2.textAlign = 'center';
            g2.fillText(`${i + 1},${j + 1}`, pl.X(i / 5), pl.Y(j / 5) - 13);
          });
        }
        App.views['m1-cg'].ro.innerHTML =
          `已枚举 n = ${cnt} 个样本点，事件包含 m = ${m} 个\n` +
          `P = m/n = ${m}/${cnt || '—'} ${cnt === 36 ? '= <b class="t">' + fmtP(m / 36) + '</b>' : '（继续枚举中…）'}`;
      } else {
        /* 画区域 */
        const g2 = c1.ctx;
        g2.save();
        g2.globalAlpha = 0.25; g2.fillStyle = CV.theory;
        const N = 120;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
          const x = i / (N - 1), y = j / (N - 1);
          if (regionFn(x, y)) {
            g2.fillRect(pl.X(x) - 3, pl.Y(y) - 3, 6.4, 6.4);
          }
        }
        g2.restore();
        pl.dots(st.pts.map(p => [p[0], p[1]]), CV.freq, 2.4, 0.75);
        const freq = st.n ? st.hits / st.n : NaN;
        const areaTxt = st.areaTxt || computeAreaTxt();
        App.views['m1-cg'].ro.innerHTML =
          `投点数 n = <b>${st.n}</b>　命中 = <b>${st.hits}</b>\n` +
          `实验频率 = <span class="f">${st.n ? fmtP(freq) : '—'}</span>　` +
          `理论概率（面积比） = <span class="t">${areaTxt}</span>`;
      }
      /* 侧栏：当前设置 */
      const pl2 = new Plot(c2, [0, 1], [0, 1], { title: st.mode === 'classic' ? '样本空间 $\\Omega$（36 个等可能点）' : '投点统计' });
      pl2.frame('', '');
      pl2.raw(g2 => {
        g2.textAlign = 'left'; g2.font = '13px "Segoe UI"';
        if (st.mode === 'classic') {
          g2.fillStyle = CV.dim;
          g2.fillText('每个 (i,j) 出现概率相同', 55, 70);
          g2.fillText('P(每点) = 1/36 ≈ ' + fmtP(1 / 36), 55, 96);
          g2.fillStyle = CV.text;
          g2.fillText('橙红 = 当前问题的样本点', 55, 140);
          g2.fillText('灰暗 = 其余样本点', 55, 166);
        } else {
          const rows = [['投点数 n', st.n], ['命中数', st.hits], ['实验频率', st.n ? fmtP(st.hits / st.n) : '—']];
          rows.forEach((r, i) => {
            g2.fillStyle = CV.dim; g2.fillText(r[0], 55, 80 + i * 32);
            g2.fillStyle = CV.text; g2.fillText(String(r[1]), 190, 80 + i * 32);
          });
          g2.fillStyle = CV.dim;
          g2.fillText('种子：' + App.seed, 55, 220);
        }
      });
    }
    this.draw = draw;
    refresh();
  },
  steps: null,
  getState() { return { n: this.st?.n, hits: this.st?.hits }; }
});

/* ---------- 1.4 条件概率：样本空间收缩 ---------- */
App.register({
  id: 'm1-cond', group: '模块一 · 随机事件与概率',
  title: '条件概率 —— 以 B 为新样本空间重新归一化',
  desc: '$P(A|B)=P(AB)/P(B)$，动画演示收缩过程',
  build(area, ctrl, ctl) {
    const st = this.st = { t: 0, n: 900 };
    const c1 = ctl.canvas(640, 430, '样本空间 $\\Omega$（单位正方形）$\\to$ 收缩到 B');
    this.c1 = c1;
    /* 事件区域：A 圆、B 圆（部分重叠） */
    const Ax = 0.35, Ay = 0.55, Ar = 0.3, Bx = 0.62, By = 0.45, Br = 0.28;
    this.inA = (x, y) => (x - Ax) ** 2 + (y - Ay) ** 2 < Ar * Ar;
    this.inB = (x, y) => (x - Bx) ** 2 + (y - By) ** 2 < Br * Br;
    this.inAB = (x, y) => this.inA(x, y) && this.inB(x, y);

    ctl.slider({ label: '收缩进度 t（$0=$全空间，$1=B$）', min: 0, max: 1, step: 0.01, value: 0, fmt: v => '$t=$' + v.toFixed(2),
      oninput: v => { st.t = v; draw(); } });
    ctl.hint('播放或拖动滑块：样本点从整个 $\\Omega$ 逐渐「收缩」进事件 B；收缩后只有 $P(AB)$ 部分仍是事件 A，用 B 的样本点数重新归一化。');
    this.ro = ctl.box('');
    ctl.formula('$P(A|B)=P(AB)/P(B)$　（当 $P(B)>0$）');

    /* 生成种子散点 */
    function makePts() {
      const rng = App.rng(31);
      const pts = [];
      while (pts.length < st.n) {
        const x = rng(), y = rng();
        pts.push([x, y, self.inA(x, y), self.inB(x, y)]);
      }
      return pts;
    }
    const self = this;
    this.pts = makePts();

    function counts() {
      let nB = 0, nAB = 0;
      for (const p of self.pts) { if (p[3]) nB++; if (p[2] && p[3]) nAB++; }
      return { nB, nAB };
    }
    function draw() {
      const t = st.t;
      const pl = new Plot(c1, [-0.1, 1.1], [-0.1, 1.1], {
        title: t < 0.98 ? `样本空间收缩动画 t = ${t.toFixed(2)}（洋红=AB，青蓝=A\\B）` : '已收缩：B 就是新的样本空间（等比例放大）'
      });
      pl.frame('x', 'y');
      /* 正方形边界 */
      pl.raw(g => {
        g.strokeStyle = CV.dim; g.lineWidth = 1.5;
        g.strokeRect(pl.X(0), pl.Y(1), pl.X(1) - pl.X(0), pl.Y(0) - pl.Y(1));
        /* A、B 圆轮廓 */
        g.strokeStyle = CV.theory; g.lineWidth = 2;
        g.beginPath(); g.arc(pl.X(Ax), pl.Y(Ay), (pl.X(Ax + Ar) - pl.X(Ax)), 0, 2 * Math.PI); g.stroke();
        g.strokeStyle = CV.freq;
        g.beginPath(); g.arc(pl.X(Bx), pl.Y(By), (pl.X(Bx + Br) - pl.X(Bx)), 0, 2 * Math.PI); g.stroke();
        g.fillStyle = CV.theory; g.font = '13px "Segoe UI"'; g.textAlign = 'center';
        g.fillText('A', pl.X(Ax - Ar + 0.05), pl.Y(Ay));
        g.fillStyle = CV.freq; g.fillText('B', pl.X(Bx + Br - 0.06), pl.Y(By));
      });
      /* 点：收缩时把非 B 点淡出、B 内点向 B 内均匀位置插值 */
      const cc = counts();
      const pB = cc.nB / st.n, pAB = cc.nAB / st.n;
      const rng2 = App.rng(77);
      const dotsA = [], dotsAB = [], dotsOut = [];
      for (const p of self.pts) {
        let x = p[0], y = p[1];
        if (t > 0) {
          /* B 外的点淡出；B 内的点向 B 内随机位置（保持与 A 的相对关系）插值 */
          if (!p[3]) { dotsOut.push([x, y, 1 - t]); continue; }
          const u = rng2(), v = rng2();
          const ang = 2 * Math.PI * u, r = Br * Math.sqrt(v);
          const bx = Bx + r * Math.cos(ang), by = By + r * Math.sin(ang);
          const inAB2 = self.inAB(bx, by);
          x = x + (bx - x) * t; y = y + (by - y) * t;
          (p[2] && inAB2 ? dotsAB : dotsA).push([x, y]);
        } else {
          (p[2] ? (p[3] ? dotsAB : dotsA) : dotsOut).push([x, y]);
        }
      }
      pl.dots(dotsOut.map(d => [d[0], d[1]]), '#39406b', 2.4, Math.max(0.06, 0.5 * (d2(1))));
      pl.dots(dotsA, CV.theory, 2.6, 0.8);
      pl.dots(dotsAB, CV.freq, 2.8, 0.95);
      function d2(x) { return x; }
      App.views['m1-cond'].ro.innerHTML =
        `<span class="t">P(A)</span> = ${fmtP(0.3 / 1.5)}…（圆面积比）　` +
        `<span class="f">P(B)</span> ≈ ${fmtP(pB)}　<span class="c">P(AB)</span> ≈ ${fmtP(pAB)}\n` +
        `<span class="w">P(A|B)</span> = P(AB)/P(B) ≈ ${fmtP(pAB / pB)}　` +
        `${t > 0.98 ? '（收缩后：洋红点占 B 内总点数的比例，正是条件概率）' : '（继续播放观察收缩）'}`;
    }
    this.draw = draw;
    this.tick = dt => {
      st.t = Math.min(1, st.t + dt * 0.25);
      App.$('#ctrl input[type=range]')?.value;
      draw();
    };
    this.reset = () => { st.t = 0; draw(); };
    this.step1 = () => { st.t = Math.min(1, st.t + 0.1); draw(); };
    draw();
  },
  steps: [
    { t: '初始：整个样本空间 $\\Omega$', d: '单位正方形内 900 个均匀散点。青蓝圆 = 事件 A，洋红圆 = 事件 B，两者部分重叠。',
      apply() { this.reset(); } },
    { t: '观察事件 A', d: '青蓝点 = A 内的样本点；洋红点 $=A\\cap B$（既在 A 又在 B）。$P(A)$ 由面积近似。',
      apply() { App.setPlay(false); } },
    { t: '开始收缩', d: 'B 外的点逐渐淡出，B 内的点被「拉」向 B 内的均匀位置——这就是「以 B 为新样本空间」。',
      apply() { this.st.t = 0.3; this.draw(); } },
    { t: '收缩过半', d: '仍在 B 内的青蓝点（$A\\cap B$）越来越清楚：条件事件 A|B 只保留这部分。',
      apply() { this.st.t = 0.6; this.draw(); } },
    { t: '完全收缩到 B', d: '现在 B 就是新的样本空间。$P(A|B)=A\\cap B$ 点数 $\\div B$ 点数 $=P(AB)/P(B)-$—重新归一化！',
      apply() { this.st.t = 1; this.draw(); } },
    { t: '对比原概率与新概率', d: '注意读数面板：$P(A|B)$ 通常 $\\ne P(A)$。信息（B 发生）改变了我们对 A 的信念。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 1.5 全概率与贝叶斯 ---------- */
App.register({
  id: 'm1-bayes', group: '模块一 · 随机事件与概率',
  title: '全概率公式与贝叶斯公式 —— 概率树与先验/似然/后验',
  desc: '「狼来了」与疾病检测两个案例，中间量可展开',
  build(area, ctrl, ctl) {
    const st = this.st = { case: 'disease', H1: 0.001, lk: 0.99, fp: 0.01, rounds: 3, expand: true };
    const c1 = ctl.canvas(640, 430, '概率树');
    const c2 = ctl.canvas(320, 430, '后验概率（对比先验）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('案例');
    ctl.buttons({ options: [{ v: 'disease', t: '疾病检测' }, { v: 'wolf', t: '狼来了' }], value: 'disease',
      onchange: v => { st.case = v; applyCase(); } });
    const h1s = ctl.slider({ label: '先验 $P(H_{1})$', min: 0.001, max: 0.9, step: 0.001, value: 0.001, fmt: fmtP,
      oninput: v => { st.H1 = v; draw(); } });
    const lks = ctl.slider({ label: '似然 $P(E|H_{1})$', min: 0.01, max: 0.999, step: 0.001, value: 0.99, fmt: fmtP,
      oninput: v => { st.lk = v; draw(); } });
    const fps = ctl.slider({ label: '$P(E|H_{2})$（假阳性率）', min: 0.001, max: 0.5, step: 0.001, value: 0.01, fmt: fmtP,
      oninput: v => { st.fp = v; draw(); } });
    const rds = ctl.slider({ label: '狼来了：喊狼次数', min: 1, max: 5, step: 1, value: 3, fmt: v => v + ' 次',
      oninput: v => { st.rounds = v; draw(); } });
    ctl.buttons({ options: [{ v: 'x', t: '展开/收起中间量' }], value: '', onchange: () => { st.expand = !st.expand; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('全概率：$P(E)=P(E|H_{1})P(H_{1})+P(E|H_{2})P(H_{2})$<br>贝叶斯：$P(H_{1}|E)=P(E|H_{1})P(H_{1})/P(E)$');

    function applyCase() {
      if (st.case === 'disease') { st.H1 = 0.001; st.lk = 0.99; st.fp = 0.01; }
      else { st.H1 = 0.8; st.lk = 0.5; st.fp = 0.9; }   /* 可信村民喊狼概率 0.5，不可信 0.9 */
      h1s.set(st.H1); lks.set(st.lk); fps.set(st.fp);
      draw();
    }

    function wolfChain() {
      /* 每喊一次狼而狼没来 → 信任度按贝叶斯下降 */
      const rows = [];
      let prior = st.H1;
      for (let r = 1; r <= st.rounds; r++) {
        const ev = st.lk * prior + st.fp * (1 - prior);
        const post = st.lk * prior / ev;
        rows.push({ r, prior, ev, post });
        prior = post;
      }
      return rows;
    }

    function draw() {
      const H1 = st.H1, H2 = 1 - H1;
      const lk = st.lk, fp = st.fp;
      const pE = lk * H1 + fp * H2;
      const post = lk * H1 / pE;

      /* --- 概率树 --- */
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      g.font = '13px "Segoe UI"'; g.textAlign = 'center';
      const root = { x: 80, y: 215 };
      const n1 = { x: 260, y: 90 }, n2 = { x: 260, y: 340 };
      const e1 = { x: 470, y: 45 }, e2 = { x: 470, y: 150 }, e3 = { x: 470, y: 285 }, e4 = { x: 470, y: 395 };
      const branch = (a, b, label, color) => {
        g.strokeStyle = color; g.lineWidth = 2;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        g.fillStyle = color;
        g.fillText(label, (a.x + b.x) / 2 + 8, (a.y + b.y) / 2 - 7);
      };
      g.fillStyle = CV.text; g.font = '14px "Segoe UI"';
      g.fillText('开始', root.x, root.y + 4);
      branch(root, n1, `H₁ p=${fmtP(H1)}`, CV.theory);
      branch(root, n2, `H₂ p=${fmtP(1 - H1)}`, CV.freq);
      g.font = '12.5px "Segoe UI"';
      branch(n1, e1, `E  p=${fmtP(lk)}`, CV.cum);
      branch(n1, e2, `Ē  p=${fmtP(1 - lk)}`, '#6b7394');
      branch(n2, e3, `E  p=${fmtP(fp)}`, CV.cum);
      branch(n2, e4, `Ē  p=${fmtP(1 - fp)}`, '#6b7394');
      g.font = '12px "Segoe UI"'; g.textAlign = 'left';
      const tag = (p, txt, color) => { g.fillStyle = color; g.fillText(txt, p.x + 16, p.y + 4); };
      tag(e1, `H₁∩E = ${fmtP(lk * H1)}`, CV.warn);
      tag(e2, `H₁∩Ē = ${fmtP((1 - lk) * H1)}`, '#5a6288');
      tag(e3, `H₂∩E = ${fmtP(fp * H2)}`, CV.warn);
      tag(e4, `H₂∩Ē = ${fmtP((1 - fp) * H2)}`, '#5a6288');
      g.fillStyle = CV.dim; g.textAlign = 'center';
      g.fillText(st.case === 'disease' ? 'H₁=患病，H₂=健康，E=检测阳性' : 'H₁=可信村民，H₂=不可信村民，E=喊「狼来了」',
        c1.w / 2, 20);

      /* --- 侧栏条形对比 --- */
      const pl2 = new Plot(c2, [0, 1], [0, 1.15], { title: '先验 vs 后验' });
      pl2.frame('', '');
      let posts, labels;
      if (st.case === 'wolf') {
        const chain = wolfChain();
        posts = [H1, ...chain.map(c => c.post)];
        labels = ['先验', ...chain.map(c => `喊${c.r}次后`)];
      } else { posts = [H1, post]; labels = ['先验 $P(H_{1})$', '后验 $P(H_{1}|E)$']; }
      const g2 = c2.ctx;
      const bw = 52, x0 = 60, y0 = 330;
      posts.forEach((p, i) => {
        const x = x0 + i * 62;
        g2.fillStyle = i === 0 ? CV.theory : CV.warn;
        g2.fillRect(x, y0 - p * 240, bw, p * 240);
        g2.fillStyle = CV.text; g2.font = '11.5px "Segoe UI"'; g2.textAlign = 'center';
        g2.fillText(fmtP(p), x + bw / 2, y0 - p * 240 - 6);
        g2.fillStyle = CV.dim;
        g2.fillText(labels[i], x + bw / 2, y0 + 18);
      });

      /* --- 读数（可展开中间量） --- */
      let html = '';
      if (st.case === 'disease') {
        html = `<span class="t">先验 P(患病)</span> = ${fmtP(H1)}\n` +
          `<span class="c">P(阳性) = P(E|H₁)P(H₁)+P(E|H₂)P(H₂)</span> = ${fmtP(lk)}$\\times$${fmtP(H1)} + ${fmtP(fp)}$\\times$${fmtP(1 - H1)} = <b>${fmtP(pE)}</b>\n` +
          `<span class="w">后验 P(患病|阳性) = ${fmtP(lk)}$\\times$${fmtP(H1)} / ${fmtP(pE)} = <b>${fmtP(post)}</b></span>\n` +
          `$\\to$ 即使灵敏度、特异度都高达 99%，阳性者真正患病的概率仅约 <b>${fmtQ(post * 100)}%</b>（患病率罕见所致）`;
      } else {
        const chain = wolfChain();
        html = '每次「喊狼而狼没来」后，村民的信任度（后验）逐次下降：\n';
        for (const c of chain) {
          html += `第 ${c.r} 次：先验 ${fmtP(c.prior)} $\\to$ 后验 <b>${fmtP(c.post)}</b>\n`;
        }
        html += `$\\to$ 说谎的代价是信任的指数式流失——诚信的贝叶斯解释。`;
      }
      if (st.expand && st.case === 'disease') {
        html += `\n\n【中间量核对】\nP(E|H₁)P(H₁) = ${fmtP(lk * H1)}\nP(E|H₂)P(H₂) = ${fmtP(fp * (1 - H1))}\nP(E) = ${fmtP(pE)}（两支之和）`;
      }
      App.views['m1-bayes'].ro.innerHTML = html;
    }
    this.draw = draw;
    this.reset = applyCase;
    applyCase();
  },
  steps: [
    { t: '现象：一个反直觉的检测结果', d: '患病率 0.1%，灵敏度 99%、特异度 99%。检测阳性的人，有多大比例真的患病？先猜一个数。',
      apply() { this.st.case = 'disease'; this.reset(); } },
    { t: '公式：全概率公式', d: '阳性可以来自两条路径：患病者检出（$P(E|H_{1})P(H_{1})$）或健康者误报（$P(E|H_{2})P(H_{2})$）。$P(E)$ 是两支之和。',
      apply() { App.setPlay(false); } },
    { t: '公式：贝叶斯公式', d: '$P(H_{1}|E)=P(E|H_{1})P(H_{1})/P(E)$：用「原因产生证据」的概率，反推「证据来自原因」的概率。',
      apply() {} },
    { t: '在树上核对每个分支', d: '展开中间量：两支分别为 0.00099 与 $0.00999-$—健康人的误报绝对数量反而更多。',
      apply() { this.st.expand = true; this.draw(); } },
    { t: '后验：约 9%', d: '$P($患病|阳性$)\\approx 0.0902$。直觉的「99%」错在忽略了极低的先验。这就是基率谬误。',
      apply() {} },
    { t: '调参：把患病率调高', d: '把先验 $P(H_{1})$ 拉到 0.3：后验随基率上升。先验永远影响后验。',
      apply() { this.st.H1 = 0.3; this.draw(); this.st.H1 = 0.3; } },
    { t: '案例二：狼来了', d: '每次「喊狼而狼没来」，村民按贝叶斯更新信任度：可信村民喊狼概率 0.5，不可信村民喊狼概率 0.9。',
      apply() { this.st.case = 'wolf'; this.st.H1 = 0.8; this.st.lk = 0.5; this.st.fp = 0.9; this.draw(); } },
    { t: '信任度的指数流失', d: '喊 3 次后信任度降到很低。说谎看似获利，实则快速烧掉贝叶斯后验——诚信的数学解释。',
      apply() { this.st.rounds = 5; this.draw(); App.setPlay(false); } }
  ],
  reset() { this.reset?.(); },
  getState() { return { H1: this.st?.H1, lk: this.st?.lk, fp: this.st?.fp }; }
});

/* ---------- 1.6 独立性判定器 ---------- */
App.register({
  id: 'm1-indep', group: '模块一 · 随机事件与概率',
  title: '独立性与互斥 —$-P(AB)=P(A)P(B)$ 判定器',
  desc: '同屏对比「互斥」与「独立」，给出反例',
  build(area, ctrl, ctl) {
    const st = this.st = { PA: 0.5, PB: 0.4, PAB: 0.2 };
    const c1 = ctl.canvas(420, 380, '文氏图（$P(AB)$ 可调）');
    const c2 = ctl.canvas(460, 380, '判定结果与反例');
    this.c1 = c1; this.c2 = c2;

    ctl.slider({ label: '$P(A)$', min: 0.05, max: 0.95, step: 0.01, value: 0.5, fmt: fmtP, oninput: v => { st.PA = v; draw(); } });
    ctl.slider({ label: '$P(B)$', min: 0.05, max: 0.95, step: 0.01, value: 0.4, fmt: fmtP, oninput: v => { st.PB = v; draw(); } });
    ctl.slider({ label: '$P(AB)$', min: 0, max: 0.5, step: 0.01, value: 0.2, fmt: fmtP, oninput: v => { st.PAB = v; draw(); } });
    ctl.buttons({ options: [{ v: 'indep', t: '设为独立' }, { v: 'mutex', t: '设为互斥' }], value: '', onchange: v => {
      if (v === 'indep') { st.PAB = Math.round(st.PA * st.PB * 100) / 100; }
      else st.PAB = 0;
      draw();
    } });
    this.ro = ctl.box('');

    function draw() {
      /* 文氏图 */
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      const cx1 = 130, cx2 = 250, cy = 180, r = 100;
      const overlap = Math.max(0, Math.min(1, st.PAB / (st.PA + st.PB - st.PAB || 1)));   /* 用面积比例近似调整圆距 */
      const d = Math.max(2, r * 2 - overlap * (2 * r - 20) - 8);
      const A = () => { g.beginPath(); g.arc(cx1, cy, r, 0, 2 * Math.PI); };
      const B = () => { g.beginPath(); g.arc(cx2, cy, Math.min(r, Math.sqrt(st.PB / st.PA) * r), 0, 2 * Math.PI); };
      g.fillStyle = 'rgba(76,201,240,.30)'; A(); g.fill();
      g.fillStyle = 'rgba(247,37,133,.30)'; B(); g.fill();
      A(); g.strokeStyle = CV.theory; g.lineWidth = 2.2; g.stroke();
      B(); g.strokeStyle = CV.freq; g.stroke();
      g.font = '14px "Segoe UI"';
      g.fillStyle = CV.theory; g.textAlign = 'center'; g.fillText('A', 80, 70);
      g.fillStyle = CV.freq; g.fillText('B', 320, 70);
      if (st.PAB > 0) { g.fillStyle = CV.warn; g.fillText('AB', (cx1 + cx2) / 2, cy); }

      /* 判定 */
      const prod = st.PA * st.PB;
      const eps = 1e-9;
      const indep = Math.abs(st.PAB - prod) < 0.005;
      const mutex = Math.abs(st.PAB) < eps;
      const pU = Math.min(1, st.PA + st.PB - st.PAB);
      let verdict, color;
      if (indep) { verdict = '独立：$P(AB)=P(A)\\cdot P(B)$ 成立'; color = CV.good; }
      else { verdict = '不独立：$P(AB)\\ne P(A)\\cdot P(B)$'; color = CV.warn; }
      let mutexTxt;
      if (mutex) mutexTxt = '互斥（$AB=\\varnothing$，$P(AB)=0$）。注意：两个概率均非零的互斥事件必然不独立！';
      else if (indep && st.PAB > 0) mutexTxt = '此情形不互斥（AB 非空）';
      else mutexTxt = '此情形不互斥';

      const g2 = c2.ctx; g2.clearRect(0, 0, c2.w, c2.h);
      g2.textAlign = 'left'; g2.font = '14px "Segoe UI"';
      g2.fillStyle = color; g2.fillText('● ' + verdict, 24, 50);
      g2.fillStyle = CV.text; g2.font = '13px "Segoe UI"';
      g2.fillText(`P(A)P(B) = ${fmtP(st.PA)}×${fmtP(st.PB)} = ${fmtP(prod)}`, 24, 84);
      g2.fillText(`P(AB) = ${fmtP(st.PAB)}　P(A∪B) = ${fmtP(pU)}`, 24, 110);
      g2.fillStyle = CV.dim; g2.fillText('● ' + mutexTxt, 24, 150);
      g2.font = '12.5px "Segoe UI"';
      g2.fillStyle = CV.cum;
      g2.fillText('反例 1（互斥 ⟹ 不独立，概率均非零时）：', 24, 200);
      g2.fillStyle = CV.text;
      g2.fillText('掷一枚骰子，A={出 1}, B={出 6}：P(AB)=0 ≠ P(A)P(B)=1/36。', 24, 224);
      g2.fillText('互斥意味着「A 发生则 B 必不发生」——强相关！', 24, 246);
      g2.fillStyle = CV.cum;
      g2.fillText('反例 2（独立 ⟹ 一般不互斥）：', 24, 290);
      g2.fillStyle = CV.text;
      g2.fillText('掷两枚硬币，A={第一枚正面}, B={第二枚正面}：', 24, 314);
      g2.fillText('P(AB)=1/4=P(A)P(B) 独立，但 AB={(正,正)} 非空。', 24, 336);

      App.views['m1-indep'].ro.innerHTML =
        `判定（容差 0.005）：|P(AB) − P(A)P(B)| = ${fmtP(Math.abs(st.PAB - prod))}\n` +
        `结论：${indep ? '独立' : '不独立'}；${mutex ? '互斥' : '不互斥'}\n` +
        `一句话：互斥讲「不相交」，独立讲「不相互影响」——两码事。`;
    }
    this.draw = draw;
    draw();
  },
  getState() { return { PA: this.st?.PA, PB: this.st?.PB, PAB: this.st?.PAB }; }
});

/* ---------- 1.7 伯努利概型 ---------- */
App.register({
  id: 'm1-bern', group: '模块一 · 随机事件与概率',
  title: 'n 重伯努利概型 —— 树状展开与二项概率条形图',
  desc: '树状展开（$n\\le 5$）+ 理论条形图与实验频率对照',
  build(area, ctrl, ctl) {
    const st = this.st = { n: 3, p: 0.5, trials: 0, counts: {} };
    const c1 = ctl.canvas(460, 430, '伯努利试验树状展开（每次试验 正/反 两支）');
    const c2 = ctl.canvas(420, 430, '二项分布 $B(n, p)$：青蓝杆=理论概率，洋红条=实验频率');
    this.c1 = c1; this.c2 = c2;

    ctl.slider({ label: '试验次数 n', min: 1, max: 20, step: 1, value: 3, fmt: v => '$n=$' + v,
      oninput: v => { st.n = v; st.trials = 0; st.counts = {}; draw(); } });
    ctl.slider({ label: '成功概率 p', min: 0.05, max: 0.95, step: 0.01, value: 0.5, fmt: fmtP,
      oninput: v => { st.p = v; draw(); } });
    ctl.buttons({ options: [{ v: 's', t: '单步：做 1 次试验' }, { v: 'x50', t: '+50 次' }], value: '', onchange: v => {
      if (v === 's') this.step1(); else for (let i = 0; i < 50; i++) this.step1(); } });
    this.ro = ctl.box('');
    ctl.formula('$P(X=k)=C(n, k)\\cdot p^{k}\\cdot(1-p)^{n-k}$　（n 重伯努利试验）');

    this.step1 = () => {
      const rng = (this.rngB ||= App.rng(41));
      let k = 0;
      for (let i = 0; i < st.n; i++) if (rng() < st.p) k++;
      st.trials++;
      st.counts[k] = (st.counts[k] || 0) + 1;
      draw();
    };
    this.tick = dt => { const s = Math.max(1, Math.round(dt * 60)); for (let i = 0; i < s; i++) this.step1(); };

    function draw() {
      /* --- 树状展开（n ≤ 5 画完整树，否则画路径示意） --- */
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      const n = Math.min(st.n, 5);
      const levels = n;
      const drawTree = () => {
        const g = c1.ctx;
        const lw = (c1.w - 90) / Math.max(1, levels);
        const colW = Math.min(24, (c1.h - 80) / Math.pow(2, levels) * 2);
        const node = (lv, idx) => [55 + lv * lw, 215 + (idx - (Math.pow(2, lv) - 1) / 2) * Math.min(26, 340 / Math.pow(2, lv))];
        g.font = '11px "Segoe UI"'; g.textAlign = 'center';
        /* 递归画边 */
        const edge = (lv, idx, succ, depthAcc) => {
          const [x1, y1] = node(lv, idx);
          const ni = idx * 2 + (succ ? 0 : 1);
          const [x2, y2] = node(lv + 1, ni);
          g.strokeStyle = succ ? 'rgba(76,201,240,.8)' : 'rgba(247,37,133,.7)';
          g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
          g.fillStyle = succ ? CV.theory : CV.freq;
          g.fillText(succ ? '成' : '败', (x1 + x2) / 2, (y1 + y2) / 2 - 4);
          if (lv + 1 < levels) { edge(lv + 1, ni, true); edge(lv + 1, ni, false); }
        };
        if (levels > 0) { edge(0, 0, true); edge(0, 0, false); }
        g.fillStyle = CV.text;
        g.beginPath(); g.arc(node(0, 0)[0], node(0, 0)[1], 5, 0, 2 * Math.PI); g.fill();
        g.fillStyle = CV.dim; g.font = '12px "Segoe UI"'; g.textAlign = 'left';
        g.fillText(`完整树共有 2^${levels} 条路径；一般 n 次试验有 2ⁿ 条路径，但「成功 k 次」的路径都一样长 → 用 C(n,k) 归并`, 20, 415);
      };
      if (st.n <= 5) drawTree();
      else {
        g.fillStyle = CV.dim; g.font = '14px "Segoe UI"'; g.textAlign = 'center';
        g.fillText(`n = ${st.n} > 5：树太大，只画示意`, 230, 120);
        g.fillText('每一层分出 成/败 两支', 230, 160);
        for (let i = 0; i < 4; i++) {
          g.strokeStyle = i % 2 ? 'rgba(247,37,133,.7)' : 'rgba(76,201,240,.8)';
          g.beginPath(); g.moveTo(110 + i * 80, 220); g.lineTo(190 + i * 80, 300); g.stroke();
        }
        g.fillStyle = CV.text;
        g.fillText('「成功 k 次」的 C(n,k) 条路径概率相同', 230, 350);
        g.fillText('P(X=k) = C(n,k)pᵏ(1−p)ⁿ⁻ᵏ', 230, 378);
      }

      /* --- 条形图 --- */
      const pl = new Plot(c2, [-0.8, st.n + 0.8], [0, Math.max(0.1, K.binomPmf(Math.round(st.n * st.p), st.n, st.p) * 1.35)],
        { title: `$B($${st.n}, ${fmtQ(st.p)})　试验次数 = ${st.trials}` });
      pl.frame('成功次数 k', '概率 / 频率');
      pl.stems(k => K.binomPmf(k, st.n, st.p), 0, st.n, CV.theory);
      const mp = new Map();
      for (let k = 0; k <= st.n; k++) if (st.counts[k]) mp.set(k, st.counts[k] / st.trials);
      if (st.trials) pl.barsH(mp);
      pl.raw(g2 => {
        g2.fillStyle = CV.theory; g2.font = '12px "Segoe UI"'; g2.textAlign = 'left';
        g2.fillText('— 理论 P(X=k)', 300, 40);
        g2.fillStyle = CV.freq; g2.fillText('▮ 实验频率', 300, 62);
      });
      const E = st.n * st.p, V = st.n * st.p * (1 - st.p);
      App.views['m1-bern'].ro.innerHTML =
        `E(X) = np = <b class="t">${fmtQ(E)}</b>　Var(X) = np(1−p) = <b class="t">${fmtQ(V)}</b>\n` +
        `实验均值 = <span class="f">${st.trials ? fmtQ(Object.keys(st.counts).reduce((a, k) => a + k * st.counts[k], 0) / st.trials) : '—'}</span>　` +
        `种子 = ${App.seed}`;
    }
    this.draw = draw;
    draw();
  },
  reset() { this.st.trials = 0; this.st.counts = {}; (this.rngB = App.rng(41)); this.draw?.(); },
  getState() { return { n: this.st?.n, p: this.st?.p }; }
});
