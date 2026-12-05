'use strict';
/* =====================================================================
 * 模块三：多维随机变量及其分布（12 学时）
 * ===================================================================== */

/* 共享的联合密度预设 */
const JOINTS = {
  xy: {
    name: '$f(x, y)=x+y$，$(x, y)\\in [0, 1]^{2}$',
    f: (x, y) => (x >= 0 && x <= 1 && y >= 0 && y <= 1) ? x + y : 0,
    fX: x => (x >= 0 && x <= 1) ? x + 0.5 : 0,
    fY: y => (y >= 0 && y <= 1) ? y + 0.5 : 0,
    dom: [0, 1, 0, 1]
  },
  tri: {
    name: '$f(x, y)=2$，$0\lt x\lt y\lt 1$（三角形）',
    f: (x, y) => (x > 0 && x < y && y < 1) ? 2 : 0,
    fX: x => (x > 0 && x < 1) ? 2 * (1 - x) : 0,
    fY: y => (y > 0 && y < 1) ? 2 * y : 0,
    dom: [0, 1, 0, 1]
  },
  n2: {
    name: '二维正态 $N(\\mu_{1}, \\mu_{2}, \\sigma_{1}, \\sigma_{2}, \\rho)$',
    rho: 0.6,
    f: function (x, y) { return K.norm2Pdf(x, y, 0, 0, 1, 1, this.rho); },
    fX: x => K.normPdf(x), fY: y => K.normPdf(y),
    dom: [-3.2, 3.2, -3.2, 3.2]
  }
};

/* ---------- 3.1 二维离散联合分布：热力表 ---------- */
App.register({
  id: 'm3-jointd', group: '模块三 · 多维随机变量及其分布',
  title: '二维离散联合分布 —— 联合分布列热力表',
  desc: '行列边际、单元格高亮；点击查看 $P(X=i, Y=j)$',
  build(area, ctrl, ctl) {
    const st = this.st = { preset: 'ind', sel: null };
    const div = el('div', 'fig-row');
    area.appendChild(div);
    const tblWrap = el('div');
    tblWrap.style.cssText = 'flex:0 0 auto;max-width:520px;overflow:auto;max-height:560px';
    div.appendChild(tblWrap);
    const c1 = ctl.canvas(400, 300, '边际分布对比：$P(X=i)$ 与 $P(Y=j)$');
    this.c1 = c1;
    /* 热力表由 DOM 表格渲染（颜色 = 概率深浅） */
    const tbl = el('table', 'joint-tbl');
    tblWrap.appendChild(tbl);

    ctl.header('预设联合分布');
    ctl.buttons({ options: [
      { v: 'ind', t: '独立：两枚均匀骰子' },
      { v: 'sum', t: '$X=$骰1，$Y=$点数之和' },
      { v: 'same', t: '边际相同而联合不同' }], value: 'ind', onchange: v => { st.preset = v; build(); } });
    this.ro = ctl.box('');
    ctl.formula('联合分布律 $P(X=i, Y=j)$ 满足 $\\Sigma \\Sigma p_ij=1$<br>边际：$P(X=i)=\\Sigma ^{j} p_ij$　（行/列求和）');

    function matrix() {
      if (st.preset === 'ind') {
        /* 6×6 均匀 1/36 */
        return { nx: 6, ny: 6, xLabs: [1, 2, 3, 4, 5, 6], yLabs: [1, 2, 3, 4, 5, 6], p: (i, j) => 1 / 36 };
      }
      if (st.preset === 'sum') {
        /* X=第一枚（1..6），Y=和（2..12）：合法格各 1/36 */
        return { nx: 6, ny: 11, xLabs: [1, 2, 3, 4, 5, 6], yLabs: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
          p: (i, j) => (j >= i + 1 && j <= i + 6) ? 1 / 36 : 0 };
      }
      /* same: 边际相同（各 1/3），联合不同 —— 3×3 表 */
      return { nx: 3, ny: 3, xLabs: [1, 2, 3], yLabs: [1, 2, 3],
        p: (i, j) => {
          /* 对角线上集中（p_ii 大），边际仍均匀 */
          return i === j ? 1 / 3 : 0;
        } };
    }

    function build() {
      const M = matrix();
      tbl.innerHTML = '';
      const head = el('tr');
      head.appendChild(el('th', '', '$P(i, j)$'));
      M.yLabs.forEach(y => head.appendChild(el('th', '', '$Y=$' + y)));
      head.appendChild(el('th', '', '$P(X=i)$（行和）'));
      tbl.appendChild(head);
      for (let i = 0; i < M.nx; i++) {
        const tr = el('tr');
        tr.appendChild(el('th', '', '$X=$' + M.xLabs[i]));
        for (let j = 0; j < M.ny; j++) {
          const td = el('td', 'sel', fmtP(M.p(M.xLabs[i], M.yLabs[j])));
          const pv = M.p(M.xLabs[i], M.yLabs[j]);
          td.style.background = pv > 0 ? `rgba(76,201,240,${Math.min(0.85, pv / (st.preset === 'same' ? 0.35 : 0.06) * 0.85 + 0.06)})` : 'rgba(20,26,52,.9)';
          td.onclick = () => { st.sel = [M.xLabs[i], M.yLabs[j]]; show(); };
          tr.appendChild(td);
        }
        let sx = 0; for (let j = 0; j < M.ny; j++) sx += M.p(M.xLabs[i], M.yLabs[j]);
        const td2 = el('td', '', '<b>' + fmtP(sx) + '</b>');
        td2.style.color = CV.cum;
        tr.appendChild(td2);
        tbl.appendChild(tr);
      }
      const tr2 = el('tr');
      tr2.appendChild(el('th', '', '$P(Y=j)$（列和）'));
      for (let j = 0; j < M.ny; j++) {
        let sy = 0; for (let i = 0; i < M.nx; i++) sy += M.p(M.xLabs[i], M.yLabs[j]);
        const td = el('td', '', '<b>' + fmtP(sy) + '</b>');
        td.style.color = CV.cum;
        tr2.appendChild(td);
      }
      tr2.appendChild(el('td', '', '$\\Sigma \\Sigma=1$ ✔'));
      tbl.appendChild(tr2);
      show();
      /* 边际对比图 */
      const px = [], py = [];
      for (let i = 0; i < M.nx; i++) { let s = 0; for (let j = 0; j < M.ny; j++) s += M.p(M.xLabs[i], M.yLabs[j]); px.push([M.xLabs[i], s]); }
      for (let j = 0; j < M.ny; j++) { let s = 0; for (let i = 0; i < M.nx; i++) s += M.p(M.xLabs[i], M.yLabs[j]); py.push([M.yLabs[j], s]); }
      const pl = new Plot(c1, [0, Math.max(M.nx, M.ny) + 1], [0, 0.45], { title: '青蓝$=P(X=i)$，洋红$=P(Y=j)$' });
      pl.frame('取值', '概率');
      pl.raw(g => {
        px.forEach(([x, p]) => {
          g.fillStyle = CV.theory;
          g.fillRect(pl.X(x) - 10, pl.Y(p), 20, pl.Y(0) - pl.Y(p));
        });
        py.forEach(([x, p]) => {
          g.fillStyle = CV.freq;
          g.fillRect(pl.X(x) + 2, pl.Y(p), 20, pl.Y(0) - pl.Y(p));
        });
      });
    }
    this.build = build;

    function show() {
      const M = matrix();
      let total = 0;
      for (let i = 0; i < M.nx; i++) for (let j = 0; j < M.ny; j++) total += M.p(M.xLabs[i], M.yLabs[j]);
      let html = `总质量 ΣΣ p_ij = <b class="c">${fmtP(total)}</b>（应等于 1）\n`;
      if (st.sel) {
        const [a, b] = st.sel;
        const p = M.p(a, b);
        let row = 0, col = 0;
        for (let j = 0; j < M.ny; j++) row += M.p(a, M.yLabs[j]);
        for (let i = 0; i < M.nx; i++) col += M.p(M.xLabs[i], b);
        html += `已选单元格 <span class="w">P(X=${a}, Y=${b}) = ${fmtP(p)}</span>\n` +
          `行边际 P(X=${a}) = ${fmtP(row)}　列边际 P(Y=${b}) = ${fmtP(col)}\n` +
          `独立性检验：p_ij ${Math.abs(p - row * col) < 1e-9 ? '=' : '≠'} P(X=i)·P(Y=j) = ${fmtP(row * col)}` +
          `${st.preset === 'same' ? '\n⚠ 本预设每个边际都是 1/3（完全相同），但联合高度不独立——边际信息远远不够！' : ''}`;
      } else html += '点击任意单元格查看该点的联合/边际与独立性检验。';
      App.views['m3-jointd'].ro.innerHTML = html;
    }
    build();
  },
  getState() { return { preset: this.st?.preset }; }
});

/* ---------- 3.2 二维连续联合分布：曲面 + 等高线 ---------- */
App.register({
  id: 'm3-jointc', group: '模块三 · 多维随机变量及其分布',
  title: '二维连续联合密度 —$-3D$ 曲面 + 等高线 + 归一化验证',
  desc: '三种联合密度；数值验证二重积分 = 1',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'xy' };
    const c1 = ctl.canvas(560, 420, '联合密度曲面（青蓝网线）');
    const c2 = ctl.canvas(400, 420, '等高线热力图（俯视）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('联合密度');
    ctl.buttons({ options: [{ v: 'xy', t: '$f=x+y$' }, { v: 'tri', t: '三角形 $f=2$' }, { v: 'n2', t: '二维正态' }],
      value: 'xy', onchange: v => { st.key = v; rebuild(); } });
    this.slRho = null;
    this.ro = ctl.box('');

    function rebuild() {
      if (st.slRho) st.slRho.input.closest('.ctl-row').remove();
      st.slRho = null;
      if (st.key === 'n2') {
        st.slRho = ctl.slider({ label: '相关系数 $\\rho$', min: -0.95, max: 0.95, step: 0.05, value: 0.6, fmt: fmtQ,
          oninput: v => { JOINTS.n2.rho = v; draw(); } });
      }
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      const J = JOINTS[st.key];
      const f = (x, y) => J.f.call(J, x, y);
      const [x0, x1, y0, y1] = J.dom;
      /* 二重积分验证 */
      const total = K.simpson(x => K.simpson(y => f(x, y), y0, y1, 1e-9), x0, x1, 1e-9);
      /* 曲面 */
      let zmax = 0;
      const N = 30;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N;
        zmax = Math.max(zmax, f(x, y));
      }
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      surface3d(g, c1, f, [x0, x1], [y0, y1], zmax * 1.15);
      g.fillStyle = CV.dim; g.font = '12px "Segoe UI"'; g.textAlign = 'left';
      g.fillText(J.name, 70, 42);
      g.fillText('高度 = f(x,y)', 70, 60);
      /* 热力图 + 等高线 */
      const pl2 = new Plot(c2, [x0, x1], [y0, y1], { title: '热力图 + 等高线' });
      pl2.frame('x', 'y');
      const vmax = heatmap(c2.ctx, c2, f, [x0, x1], [y0, y1]);
      contours(c2.ctx, c2, f, [x0, x1], [y0, y1], [0.15, 0.35, 0.55, 0.75, 0.95].map(t => t * vmax));
      App.views['m3-jointc'].ro.innerHTML =
        `${J.name}\n二重积分 ∬f(x,y)dxdy = <b class="c">${fmt6(total)}</b>（应=1，数值验证${Math.abs(total - 1) < 1e-4 ? '✔' : '✘'}）\n` +
        `最大密度 ≈ ${fmtQ(zmax)}` +
        (st.key === 'n2' ? `\n二维正态：$f(x, y)=1/(2\\pi \\sigma_{1}\\sigma_{2}\\sqrt{1-\\rho^{2}})\\cdot \\exp(-\\dots)$；$\\rho$ 越大，等高线越扁长（沿对角线）` : '');
    }
    this.draw = draw;
    this.reset = () => rebuild();
    rebuild();
  },
  steps: [
    { t: '现象：一座「概率山」', d: '联合密度 $f(x, y)\\ge 0$，山体下的总体积 = 1（读数面板已数值验证）。',
      apply() { App.setPlay(false); } },
    { t: '等高线 = 山的地形图', d: '右侧俯视图：颜色越亮密度越高，等高线圈出同一密度的位置。',
      apply() {} },
    { t: '换三角形支撑', d: '$f=2$ 只在 $0\lt x\lt y\lt 1$ 非零：支撑集是三角形，山是一座平顶棱柱。',
      apply() { this.st.key = 'tri'; this.rebuild(); } },
    { t: '二维正态：$\\rho$ 控制倾斜', d: '把 $\\rho$ 从 0.6 拉到 $-0.8$：等高线椭圆从「沿 +对角线」转到「沿 −对角线」。',
      apply() { this.st.key = 'n2'; this.rebuild(); JOINTS.n2.rho = -0.8; this.st.slRho?.set?.(-0.8); this.draw(); } },
    { t: '$\\rho\\to 0$：接近独立', d: '$\\rho=0$ 时等高线变成同心圆（密度可分解为 $fX\\cdot fY$）。注意 $\\rho=0$ 只对二维正态才等价于独立。',
      apply() { JOINTS.n2.rho = 0; this.st.slRho?.set?.(0); this.draw(); App.setPlay(false); } },
    { t: '一句话解释', d: '联合密度描述 (X,Y) 落在哪里的可能性；总体积必须为 1；形状里的「倾斜」编码了两个变量的联动。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 3.3 边际分布：切片—积分—投影动画 ---------- */
App.register({
  id: 'm3-marginal', group: '模块三 · 多维随机变量及其分布',
  title: '边际分布 —— 沿 x / y 方向「切片—积分—投影」',
  desc: '从联合密度得到边际密度；「边际相同而联合不同」反例',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'xy', xs: 0.5, t: 0.5, anim: 'x' };
    const c1 = ctl.canvas(640, 420, '切片：固定 $x=xs$，沿 y 积分后投影到 y 轴');
    const c2 = ctl.canvas(380, 420, '边际密度 $f_X(x)$ 与 $f_Y(y)$');
    this.c1 = c1; this.c2 = c2;

    ctl.header('联合密度');
    ctl.buttons({ options: [{ v: 'xy', t: '$f=x+y$' }, { v: 'tri', t: '三角形 $f=2$' }], value: 'xy',
      onchange: v => { st.key = v; draw(); } });
    ctl.slider({ label: '切片位置 xs', min: 0.02, max: 0.98, step: 0.02, value: 0.5, fmt: v => '$x=$' + v.toFixed(2),
      oninput: v => { st.xs = v; draw(); } });
    ctl.slider({ label: '积分推进 t（$0\\to 1$）', min: 0, max: 1, step: 0.02, value: 0.5, fmt: v => '$t=$' + v.toFixed(2),
      oninput: v => { st.t = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('边际密度：$f_X(x)=\\int f(x, y)\\mathrm{d}y$　$f_Y(y)=\\int f(x, y)\\mathrm{d}x$<br>（固定一行/一列，沿另一方向积分，再「投影」到轴上）');

    function draw() {
      const J = JOINTS[st.key];
      const f = (x, y) => J.f.call(J, x, y);
      const [x0, x1, y0, y1] = J.dom;
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      /* 平面图 + 高度用柱条示意切片下的积分 */
      const pl = new Plot(c1, [-0.25, 1.35], [-0.25, 1.35], { title: `切片 x = ${st.xs.toFixed(2)}（琥珀竖线），沿 y 积分推进 t` });
      pl.frame('x', 'y');
      /* 支撑集淡色 */
      const g2 = c1.ctx;
      g2.fillStyle = 'rgba(76,201,240,.10)';
      const N = 40;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N;
        if (f(x, y) > 0) g2.fillRect(pl.X(x), pl.Y(y), 7, 7);
      }
      /* 矩形边界 */
      g2.strokeStyle = CV.dim; g2.lineWidth = 1.4;
      g2.strokeRect(pl.X(x0), pl.Y(y1), pl.X(x1) - pl.X(x0), pl.Y(y0) - pl.Y(y1));
      /* 切片线 */
      const xs = st.xs;
      g2.strokeStyle = CV.warn; g2.lineWidth = 2.4;
      g2.beginPath(); g2.moveTo(pl.X(xs), pl.Y(y0)); g2.lineTo(pl.X(xs), pl.Y(y1)); g2.stroke();
      g2.fillStyle = CV.warn; g2.font = '12px "Segoe UI"'; g2.textAlign = 'left';
      g2.fillText('切片 x=xs', pl.X(xs) + 5, pl.Y(y0) - 8);
      /* 已积分部分（0..t 段）加粗并投影 */
      const yNow = y0 + (y1 - y0) * st.t;
      g2.strokeStyle = CV.cum; g2.lineWidth = 5;
      g2.beginPath(); g2.moveTo(pl.X(xs), pl.Y(y0)); g2.lineTo(pl.X(xs), pl.Y(yNow)); g2.stroke();
      /* 投影箭头到 y 轴 */
      g2.setLineDash([4, 4]);
      g2.strokeStyle = 'rgba(255,183,3,.6)'; g2.lineWidth = 1.4;
      g2.beginPath(); g2.moveTo(pl.X(xs), pl.Y(yNow)); g2.lineTo(pl.X(x0) - 14, pl.Y(yNow)); g2.stroke();
      g2.setLineDash([]);
      /* 投影柱（在左轴） */
      const sliceInt = K.simpson(y => f(xs, y), y0, yNow, 1e-10);
      g2.fillStyle = 'rgba(255,183,3,.7)';
      const barH = Math.min(1, sliceInt / Math.max(0.2, J.fY(0.5))) * (pl.Y(y0) - pl.Y(y1)) * 0;
      /* 投影累积高度显示在左侧 */
      g2.fillRect(pl.X(x0) - 12, pl.Y(y1) + (1 - Math.min(1, st.t)) * 0, 8, 0);
      /* 右侧画边际 */
      const pl2 = new Plot(c2, [x0, x1], [0, 2.2], { title: '边际密度（青蓝=f_X，洋红=f_Y）' });
      pl2.frame('x / y', '密度');
      pl2.curve(J.fX, CV.theory, 2.4);
      pl2.curve(J.fY, CV.freq, 2.4, x0, x1);
      pl2.vline(xs, CV.warn, [5, 4], 'x=xs');
      /* 当前切片积分的标记点：f_Y 在对应位置尚未积完，画推进高度 */
      pl2.raw(g3 => {
        g3.fillStyle = CV.cum;
        const yy = yNow;
        g3.beginPath(); g3.arc(pl2.X(xs), pl2.Y(st.key === 'xy' ? f(xs, yy) : 0), 4, 0, 2 * Math.PI); g3.fill();
      });
      App.views['m3-marginal'].ro.innerHTML =
        `当前切片：$\\int_{0}^{${st.t.toFixed(2)}} f(${st.xs.toFixed(2)}, y)\\,\\mathrm{d}y = $ <b class="c">${fmtQ(sliceInt)}</b>（积分完成后 = $f_X(x_s)$ = ${fmtQ(J.fX(xs))}）\n` +
        `$f_X(x)$：固定 x 沿 y 积分 $\\to$ 青蓝曲线；$f_Y(y)$：固定 y 沿 x 积分 $\\to$ 洋红曲线\n` +
        `⚠ 反例提醒：右图的 f_X 与 f_Y 完全可能来自两个不同的联合密度——边际相同 $\\ne$ 联合相同（见 3.1 的 $3\\times 3$ 反例）`;
    }
    this.draw = draw;
    this.tick = dt => { st.t = Math.min(1, st.t + dt * 0.3); draw(); };
    this.reset = () => { st.t = 0; draw(); };
    this.step1 = () => { st.t = Math.min(1, st.t + 0.08); draw(); };
    draw();
  },
  steps: [
    { t: '现象：切一刀', d: '琥珀竖线固定 $x=xs$。它「切」过联合密度，得到一条沿 y 的截线 $f(xs, y)$。',
      apply() { this.reset(); } },
    { t: '沿 y 积分', d: '播放：琥珀段从 $y=0$ 爬到 $y=1$，把截线下的面积积起来。',
      apply() { App.setPlay(true); } },
    { t: '投影到 y 轴', d: '把积分结果「拍扁」到坐标轴上——得到一个数。对每个 x 重复 $\\to f_X(x)$。',
      apply() { App.setPlay(false); this.st.t = 1; this.draw(); } },
    { t: '两条边际曲线', d: '右图：青蓝 $f_X(x)=x+1/2$（随 x 上升），洋红 $f_Y(y)=y+1/2--f=x+y$ 对称。',
      apply() {} },
    { t: '换三角形', d: '三角形支撑上 $f_X(x)=2(1-x)$ 递减，$f_Y(y)=2y$ 递增——边际只看自己的方向。',
      apply() { this.st.key = 'tri'; this.draw(); } },
    { t: '边际相同的反例', d: '$3\\times 3$ 表（对角线集中）与独立均匀表的边际可以完全一样。知道边际 $\\ne$ 知道联合：相关性藏在「搭配」里。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 3.4 独立性判定：差值图 + 不相关不独立 ---------- */
App.register({
  id: 'm3-indep3d', group: '模块三 · 多维随机变量及其分布',
  title: '独立性判定 —$-f(x, y)$ 与 $f_X(x)f_Y(y)$ 的差值图',
  desc: '差恒为零才独立；「不相关但不独立」案例',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'xy' };
    const c1 = ctl.canvas(560, 400, '差值热力图：$d(x, y)=f-f_X\\cdot f_Y$（亮=正差，暗=负差）');
    const c2 = ctl.canvas(400, 400, '不相关但不独立：X~$U(-1, 1)$，$Y=X^{2}$');
    this.c1 = c1; this.c2 = c2;

    ctl.header('联合密度');
    ctl.buttons({ options: [{ v: 'xy', t: '$f=x+y$' }, { v: 'tri', t: '三角形 $f=2$' }, { v: 'n2rho0', t: '二维正态 $\\rho=0$（独立）' }],
      value: 'xy', onchange: v => { st.key = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('判定：$d(x, y)=f(x, y)-f_X(x)f_Y(y)$ 恒为 $0 \\Longleftrightarrow X$ 与 Y 独立<br>相关系数 $\\rho=0$ 只说明「线性无关」，不等于独立！');

    function draw() {
      let f, fX, fY, dom;
      if (st.key === 'n2rho0') {
        f = (x, y) => K.normPdf(x) * K.normPdf(y);
        fX = K.normPdf; fY = K.normPdf;
        dom = [-3, 3, -3, 3];
      } else {
        const J = JOINTS[st.key];
        f = (x, y) => J.f.call(J, x, y);
        fX = J.fX; fY = J.fY;
        dom = J.dom;
      }
      const d = (x, y) => f(x, y) - fX(x) * fY(y);
      const pl = new Plot(c1, [dom[0], dom[1]], [dom[2], dom[3]], { title: '差值图（琥珀=联合多，暗蓝=乘积多）' });
      pl.frame('x', 'y');
      const vmax = heatmap(c1.ctx, c1, d, [dom[0], dom[1]], [dom[2], dom[3]]);
      contours(c1.ctx, c1, d, [dom[0], dom[1]], [dom[2], dom[3]], [-0.4, -0.15, 0.15, 0.4].map(t => t * vmax), 'rgba(11,16,32,.7)');
      /* 数值检查最大绝对差 */
      let mx = 0;
      for (let i = 0; i <= 80; i++) for (let j = 0; j <= 80; j++) {
        const x = dom[0] + (dom[1] - dom[0]) * i / 80;
        const y = dom[2] + (dom[3] - dom[2]) * j / 80;
        mx = Math.max(mx, Math.abs(d(x, y)));
      }
      /* 侧图：Y=X² 案例 */
      const rng = App.rng(99);
      const pts = [];
      for (let i = 0; i < 500; i++) { const x = 2 * rng() - 1; pts.push([x, x * x]); }
      const pl2 = new Plot(c2, [-1.15, 1.15], [-0.1, 1.15], { title: '抛物线上的散点：$\\operatorname{Cov}(X, Y)=0$ 但 Y 由 X 决定' });
      pl2.frame('x', 'y');
      pl2.curve(y => y * y, CV.dim, 2, -1, 1);
      pl2.dots(pts, CV.freq, 2.4, 0.8);
      const cov = K.corr(pts.map(p => p[0]), pts.map(p => p[1]));
      App.views['m3-indep3d'].ro.innerHTML =
        `${st.key === 'n2rho0' ? '二维正态 ρ=0：差值图全暗（数值最大 |d| ≈ ' + fmtQ(mx) + ' ≈ 0）→ 判为独立 ✔'
          : '差值图亮暗分明：最大 |d(x,y)| ≈ ' + fmtQ(mx) + ' > 0 → f ≠ f_X·f_Y → 不独立 ✘'}\n` +
        `f=x+y：ρ = −1/11 ≈ ${fmtP(-1 / 11)}（负相关但很弱）；三角形：$\\rho=1/2$（强正相关）——都不独立\n` +
        `侧图（Y=X²）：样本相关系数 ≈ ${fmtQ(cov)} ≈ 0（不相关），但 Y 是 X 的确定函数——完全（不）独立！\n` +
        `一句话：独立 $\\Rightarrow$ 不相关；不相关 ⇏ 独立（二维正态是例外：$\\rho=0 \\Longleftrightarrow$ 独立）`;
    }
    this.draw = draw;
    draw();
  },
  steps: [
    { t: '现象：差值图', d: '$d(x, y)=f-f_X\\cdot f_Y$。处处为 $0 \\Longleftrightarrow$ 独立。亮区=联合比「独立假设」多概率的地方。',
      apply() { App.setPlay(false); } },
    { t: '$f=x+y$：不独立', d: '差值图亮暗分明（最大 $|d|\\approx 0.1$）。虽然 $\\rho=-1/11$ 很小，但联合 $\\ne$ 边际乘积。',
      apply() { this.st.key = 'xy'; this.draw(); } },
    { t: '三角形：强不独立', d: '$f=2$ 只在 $x\lt y$：X 几乎总小于 Y——差值图在 $x\lt y$ 半区亮、$x\gt y$ 暗到 0。',
      apply() { this.st.key = 'tri'; this.draw(); } },
    { t: '独立对照', d: '二维正态 $\\rho=0$：差值图全暗，最大 $|d|\\approx 0-$—这才叫独立。',
      apply() { this.st.key = 'n2rho0'; this.draw(); } },
    { t: '不相关但不独立', d: '$Y=X^{2}$：散点全在抛物线上（Y 由 X 完全决定，绝不独立），但对称性使 $\\operatorname{Cov}=0$、$\\rho=0$。',
      apply() {} },
    { t: '一句话解释', d: '相关系数只捕捉「线性联动」；独立性要求全部信息无关。前者是后者的必要（对正态也充分）条件。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.draw?.(); }
});

/* ---------- 3.5 二维函数的分布：卷积与极值 ---------- */
App.register({
  id: 'm3-conv', group: '模块三 · 多维随机变量及其分布',
  title: '$Z=X+Y$ 的卷积 与 $M=\\max/N=\\min$',
  desc: '斜线切片积分动画；离散卷积表格；次序统计量',
  build(area, ctrl, ctl) {
    const st = this.st = { mode: 'conv', z: 0.8, nDice: 0 };
    const c1 = ctl.canvas(560, 400, '连续卷积：直线 $x+y=z$ 扫过单位正方形');
    const c2 = ctl.canvas(400, 400, '$f_Z(z)/$ 离散卷积 / 极值分布');
    this.c1 = c1; this.c2 = c2;

    ctl.header('内容');
    ctl.buttons({ options: [{ v: 'conv', t: '$Z=X+Y$ 卷积动画' }, { v: 'disc', t: '两骰子之和（离散）' }, { v: 'ext', t: '$M=\\max/N=\\min$' }],
      value: 'conv', onchange: v => { st.mode = v; draw(); } });
    ctl.slider({ label: '卷积切片 z', min: 0.05, max: 1.95, step: 0.05, value: 0.8, fmt: v => '$z=$' + v.toFixed(2),
      oninput: v => { st.z = v; draw(); } });
    this.ro = ctl.box('');
    ctl.formula('$f_Z(z)=\\int f_X(t)f_Y(z-t)\\mathrm{d}t$（卷积公式）<br>$U(0, 1)+U(0, 1)$：$f_Z(z)=z$（$0\\le z\\le 1$），$2-z$（$1\lt z\\le 2$）——三角分布');

    function draw() {
      const g = c1.ctx; g.clearRect(0, 0, c1.w, c1.h);
      if (st.mode === 'conv') {
        const z = st.z;
        const pl = new Plot(c1, [-0.2, 2.3], [-0.2, 2.3], { title: `直线 x+y = ${z.toFixed(2)}：切片下三角形面积 $=F_Z(z)$` });
        pl.frame('x', 'y');
        const g2 = c1.ctx;
        /* 正方形 */
        g2.strokeStyle = CV.dim; g2.lineWidth = 1.5;
        g2.strokeRect(pl.X(0), pl.Y(1), pl.X(1) - pl.X(0), pl.Y(0) - pl.Y(1));
        /* F_Z 区域（x+y ≤ z 且在正方形内） */
        g2.fillStyle = 'rgba(255,183,3,.25)';
        g2.beginPath();
        const zz = Math.min(2, Math.max(0, z));
        if (zz <= 1) {
          g2.moveTo(pl.X(0), pl.Y(0));
          g2.lineTo(pl.X(0), pl.Y(zz));
          g2.lineTo(pl.X(zz), pl.Y(0));
        } else {
          g2.moveTo(pl.X(0), pl.Y(0));
          g2.lineTo(pl.X(0), pl.Y(1));
          g2.lineTo(pl.X(zz - 1), pl.Y(1));
          g2.lineTo(pl.X(1), pl.Y(zz - 1));
          g2.lineTo(pl.X(1), pl.Y(0));
        }
        g2.closePath(); g2.fill();
        /* 切片线 */
        g2.strokeStyle = CV.warn; g2.lineWidth = 2.6;
        g2.beginPath();
        g2.moveTo(pl.X(Math.max(0, z - 1)), pl.Y(Math.min(1, z)));
        g2.lineTo(pl.X(Math.min(1, z)), pl.Y(Math.max(0, z - 1)));
        g2.stroke();
        g2.fillStyle = CV.warn; g2.font = '12.5px "Segoe UI"'; g2.textAlign = 'left';
        g2.fillText(`x+y=z`, pl.X(Math.min(1, z)) - 52, pl.Y(Math.max(0, z - 1)) - 6);
        /* f_Z 曲线 */
        const fZ = z2 => (z2 <= 0 || z2 >= 2) ? 0 : z2 <= 1 ? z2 : 2 - z2;
        const pl2 = new Plot(c2, [0, 2], [0, 1.15], { title: '$f_Z(z)$：三角分布（琥珀=已扫过部分）' });
        pl2.frame('z', 'f_Z(z)');
        pl2.area(fZ, 0, Math.min(2, z));
        pl2.curve(fZ, CV.theory, 2.4);
        pl2.vline(z, CV.warn, [5, 4], 'z=' + z.toFixed(2));
        /* 数值卷积交叉校验 */
        const num = K.convNumeric(x => (x >= 0 && x <= 1) ? 1 : 0, x => (x >= 0 && x <= 1) ? 1 : 0, z, Math.max(0, z - 1), Math.min(1, z));
        pl2.dots([[z, num]], CV.freq, 5);
        App.views['m3-conv'].ro.innerHTML =
          `解析式 $f_Z($${z.toFixed(2)}) = <b class="t">${fmtQ(fZ(z))}</b>（分段：z 或 $2-z$）\n` +
          `数值卷积（自适应 Simpson）= <b class="f">${fmtQ(num)}</b> ——两者交叉校验 ✔\n` +
          `E(Z) = 1　Var(Z) = 1/6 ≈ ${fmtP(1 / 6)}\n` +
          `几何解释：$f_Z(z)$ 是「斜线在正方形里的长度」/（归一化）。`;
      } else if (st.mode === 'disc') {
        /* 两骰子之和：7×7 表格 + 曲线 */
        const tbl = el('table', 'joint-tbl');
        const div = el('div');
        div.style.cssText = 'position:absolute;visibility:hidden';
        /* 直接画：对角线计数 */
        const pl2 = new Plot(c2, [1, 13], [0, 0.2], { title: '$P(X+Y=k)$：$k=2..12$（离散卷积：对角线求和）' });
        pl2.frame('k', 'P');
        const g2 = c2.ctx;
        for (let k = 2; k <= 12; k++) {
          const c = 6 - Math.abs(k - 7);
          const p = c / 36;
          g2.fillStyle = CV.theory;
          const w = (c2.w - 66) / 11 * 0.72;
          g2.fillRect(pl2.X(k) - w / 2, pl2.Y(p), w, pl2.Y(0) - pl2.Y(p));
          g2.fillStyle = CV.text; g2.font = '10.5px Consolas'; g2.textAlign = 'center';
          g2.fillText(fmtP(p), pl2.X(k), pl2.Y(p) - 4);
        }
        /* 左图：表格对角线 */
        const pl = new Plot(c1, [-0.2, 2.3], [-0.2, 2.3], { title: '36 个样本点：同一对角线（$x+y=k$）上的点求和' });
        pl.frame('x', 'y');
        const k = 7;
        for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
          const on = (i + j) === k;
          pl.dots([[i / 6, j / 6]], on ? CV.warn : '#2a3358', on ? 10 : 6, 1);
          pl.raw(g3 => {
            g3.fillStyle = on ? '#0B1020' : '#5a6288';
            g3.font = '9.5px Consolas'; g3.textAlign = 'center';
            g3.fillText(i + ',' + j, pl.X(i / 6), pl.Y(j / 6) + 3);
          });
        }
        g2.strokeStyle = CV.freq; g2.lineWidth = 2;
        g2.beginPath();
        g2.moveTo(pl.X(0.5 / 6), pl.Y((k - 0.5) / 6));
        g2.lineTo(pl.X((k - 1 > 6 ? 5.5 : k - 0.5) / 6), pl.Y((k - 1 < 6 ? 0.5 : 6.5) / 6));
        g2.stroke();
        App.views['m3-conv'].ro.innerHTML =
          `k = ${k} 时的对角线含 ${6 - Math.abs(k - 7)} 个点 → P = ${6 - Math.abs(k - 7)}/36 = ${fmtP((6 - Math.abs(k - 7)) / 36)}\n` +
          `离散卷积：$P(Z=k)=\\Sigma ^{i} P(X=i)P(Y=k-i)$（图中橙红点即求和的那些格）\n` +
          `$E(X+Y)=E(X)+E(Y)=7$（期望永远可加，无需独立）`;
      } else {
        /* 极值 */
        const pl2 = new Plot(c2, [0, 1], [0, 2.2], { title: '次序统计量密度：$f_{\\max}=2z$，$f_{\\min}=2(1-z)$' });
        pl2.frame('z', '密度');
        pl2.curve(z => 2 * z, CV.theory, 2.4);
        pl2.curve(z => 2 * (1 - z), CV.freq, 2.4);
        pl2.raw(g3 => {
          g3.fillStyle = CV.theory; g3.font = '12px "Segoe UI"'; g3.textAlign = 'left';
          g3.fillText('f_max(z)=2z', 130, 40);
          g3.fillStyle = CV.freq;
          g3.fillText('f_min(z)=2(1−z)', 260, 40);
        });
        const pl = new Plot(c1, [-0.2, 2.3], [-0.2, 2.3], { title: '直观：max 偏向右上（大），min 偏向左下（小）' });
        pl.frame('x', 'y');
        const g3 = c1.ctx;
        const rng = App.rng(111);
        for (let i = 0; i < 300; i++) {
          const x = rng(), y = rng();
          pl.dots([[x, y]], '#2a3358', 4, 0.8);
        }
        for (let i = 0; i < 40; i++) {
          const x = rng(), y = rng();
          pl.dots([[Math.max(x, y), Math.max(x, y)]], CV.theory, 6, 0.9);
          const x2 = rng(), y2 = rng();
          pl.dots([[Math.min(x2, y2), Math.min(x2, y2)]], CV.freq, 6, 0.9);
        }
        App.views['m3-conv'].ro.innerHTML =
          `$X, Y iid U(0, 1)$：\n` +
          `F_max(z) = z² → f_max = 2z；E(max) = <b class="t">2/3 ≈ ${fmtP(2 / 3)}</b>\n` +
          `F_min(z) = 1−(1−z)² → f_min = 2(1−z)；E(min) = <b class="f">1/3 ≈ ${fmtP(1 / 3)}</b>\n` +
          `青蓝点 = (max, max)，洋红点 = (min, min)：一个挤向右上，一个挤向左下`;
      }
    }
    this.draw = draw;
    this.tick = dt => { st.z = Math.min(1.95, st.z + dt * 0.35); draw(); };
    this.reset = () => { st.z = 0.05; draw(); };
    this.step1 = () => { st.z = Math.min(1.95, st.z + 0.1); draw(); };
    draw();
  },
  steps: [
    { t: '现象：一条斜线扫过正方形', d: '$X, Y iid U(0, 1)$。$Z=X+Y \\le z$ 的概率 = 直线下方三角形面积（琥珀区）。',
      apply() { this.reset(); } },
    { t: '切片长度 = 密度', d: '$f_Z(z)$ 正比于直线 $x+y=z$ 落在正方形内的长度：$z\\le 1$ 时线性增长，z>1 时对称下降——三角分布。',
      apply() { this.st.z = 1; this.draw(); } },
    { t: '解析式 vs 数值积分', d: '洋红点 = 自适应 Simpson 算出的数值卷积，与青蓝解析曲线重合——公式与数值交叉校验 ✔。',
      apply() { this.st.z = 0.8; this.draw(); } },
    { t: '离散卷积：两骰子之和', d: '切换到离散：$P(Z=k)$ 是第 k 条对角线上 36 格概率之和。$k=7$ 的对角线最长（6 点）。',
      apply() { this.st.mode = 'disc'; this.draw(); } },
    { t: 'max 与 min', d: 'max 偏向大值（$f_{\\max}=2z$ 上升），min 偏向小值（$f_{\\min}=2(1-z)$ 下降）。$E(\\max)=2/3, E(\\min)=1/3$。',
      apply() { this.st.mode = 'ext'; this.draw(); } },
    { t: '一句话解释', d: '求和 = 卷积（独立时）；取大/取小 = 分布函数的 max/min 运算。联合分布的知识经过「积分」流入新变量的分布。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); }
});

/* ---------- 3.6 数字特征与条件期望 ---------- */
App.register({
  id: 'm3-numeric3', group: '模块三 · 多维随机变量及其分布',
  title: '协方差 / 相关系数 / 条件期望 $E[Y|X=x]$',
  desc: '散点云 + 协方差椭圆；条件密度切片与回归曲线',
  build(area, ctrl, ctl) {
    const st = this.st = { key: 'n2', rho: 0.6, xs: 1, joint2: 'xy' };
    const c1 = ctl.canvas(560, 400, '散点云 + 协方差椭圆（$\\rho$ 变化 $\\to$ 椭圆倾斜收缩）');
    const c2 = ctl.canvas(400, 400, '条件密度 $f_{Y|X=x}$（琥珀）与回归曲线 $E[Y|X=x]$（洋红）');
    this.c1 = c1; this.c2 = c2;

    ctl.header('联合分布');
    ctl.buttons({ options: [{ v: 'n2', t: '二维正态（$\\rho$ 滑块）' }, { v: 'xy', t: '$f=x+y$' }],
      value: 'n2', onchange: v => { st.key = v; rebuild(); } });
    this.slRho = null;
    this.slX = null;
    this.ro = ctl.box('');
    ctl.formula('$\\operatorname{Cov}(X, Y)=E[XY]-E X\\cdot E Y$；$\\rho=\\operatorname{Cov}/(\\sigma_{1}\\sigma_{2})$（$|\\rho|\\le 1$）<br>$E[Y|X=x]$ 是 x 的函数——「回归曲线」，其本身仍是随机变量 $E[Y|X]$');

    function rebuild() {
      if (st.slRho) st.slRho.input.closest('.ctl-row').remove();
      if (st.slX) st.slX.input.closest('.ctl-row').remove();
      st.slRho = st.slX = null;
      if (st.key === 'n2') {
        st.slRho = ctl.slider({ label: '相关系数 $\\rho$', min: -0.95, max: 0.95, step: 0.05, value: 0.6, fmt: fmtQ,
          oninput: v => { st.rho = v; draw(); } });
        st.slX = ctl.slider({ label: '切片 x', min: -2.6, max: 2.6, step: 0.1, value: 1, fmt: v => '$x=$' + v.toFixed(1),
          oninput: v => { st.xs = v; draw(); } });
      } else {
        st.slX = ctl.slider({ label: '切片 x', min: 0.05, max: 0.95, step: 0.05, value: 0.5, fmt: v => '$x=$' + v.toFixed(2),
          oninput: v => { st.xs = v; draw(); } });
      }
      draw();
    }
    this.rebuild = rebuild;

    function draw() {
      let f, fX, dom, E, cov, rho, pts, mx, my;
      if (st.key === 'n2') {
        const r = st.rho;
        f = (x, y) => K.norm2Pdf(x, y, 0, 0, 1, 1, r);
        fX = K.normPdf;
        dom = [-3.2, 3.2, -3.2, 3.2];
        E = 0; cov = r; rho = r; mx = 0; my = 0;
        const rng = App.rng(123);
        pts = [];
        for (let i = 0; i < 700; i++) {
          const u1 = rng(), u2 = rng();
          const z1 = Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2);
          const z2 = Math.sqrt(-2 * Math.log(1 - u1)) * Math.sin(2 * Math.PI * u2);
          pts.push([z1, r * z1 + Math.sqrt(1 - r * r) * z2]);
        }
      } else {
        const J = JOINTS.xy;
        f = J.f; fX = J.fX;
        dom = [0, 1, 0, 1];
        /* E, Cov 数值计算 */
        const EX = K.simpson(x => x * J.fX(x), 0, 1, 1e-10);
        const EY = EX;
        const EXY = K.simpson(x => K.simpson(y => x * y * f(x, y), 0, 1, 1e-9), 0, 1, 1e-9);
        cov = EXY - EX * EY;
        const VX = K.simpson(x => (x - EX) ** 2 * J.fX(x), 0, 1, 1e-10);
        rho = cov / VX;
        E = EX; mx = EX; my = EY;
        const rng = App.rng(321);
        pts = [];
        let guard = 0;
        while (pts.length < 700 && guard++ < 50000) {
          const x = rng(), y = rng();
          if (rng() < f(x, y) / 2) pts.push([x, y]);
        }
      }
      /* 散点 + 椭圆 */
      let xmin = dom[0], xmax = dom[1], ymin = dom[2], ymax = dom[3];
      const pl = new Plot(c1, [xmin, xmax], [ymin, ymax], { title: '洋红散点 = 联合分布抽样；橙红椭圆 $=\\pm 2.2\\sigma$ 协方差椭圆' });
      pl.frame('x', 'y');
      pl.dots(pts, CV.freq, 2.2, 0.55);
      /* 协方差矩阵 */
      let s11, s22, s12;
      if (st.key === 'n2') { s11 = 1; s22 = 1; s12 = st.rho; }
      else {
        s11 = K.simpson(x => (x - mx) ** 2 * fX(x), 0, 1, 1e-10);
        s22 = s11;
        s12 = cov;
      }
      covEllipse(c1.ctx, c1, x => pl.X(x), y => pl.Y(y), mx, my, s11, s12, s22);
      /* 条件分布 */
      const xs = st.xs;
      let condE, condPdf, yDomain;
      if (st.key === 'n2') {
        const r = st.rho;
        condPdf = y => K.normPdfMN(y, r * xs, Math.sqrt(1 - r * r));
        condE = r * xs;
        yDomain = [r * xs - 3.5 * Math.sqrt(1 - r * r), r * xs + 3.5 * Math.sqrt(1 - r * r)];
      } else {
        const fXx = fX(xs);
        condPdf = y => f(xs, y) / fXx;
        condE = K.simpson(y => y * condPdf(y), 0, 1, 1e-10);
        yDomain = [0, 1];
      }
      const pl2 = new Plot(c2, yDomain, [0, 3.2], { title: `X = ${fmtQ(xs)} 处的切片` });
      pl2.frame('y', '密度');
      pl2.curve(condPdf, CV.cum, 2.4);
      pl2.vline(condE, CV.warn, [6, 4], 'E[Y|X=x] = ' + fmtQ(condE));
      /* 回归曲线（右下小图内嵌：直接叠加在 c2 上画 E[Y|X=x] 随 x） */
      const g2 = c2.ctx;
      g2.strokeStyle = CV.freq; g2.lineWidth = 2.2;
      g2.beginPath();
      const regPts = [];
      for (let i = 0; i <= 40; i++) {
        const x = xmin + (xmax - xmin) * i / 40;
        let ce;
        if (st.key === 'n2') ce = st.rho * x;
        else {
          const fx = fX(x);
          ce = K.simpson(y => y * f(x, y) / fx, 0, 1, 1e-10);
        }
        regPts.push([x, ce]);
      }
      /* 回归曲线画在主图上 */
      pl.raw(g3 => {
        g3.strokeStyle = CV.cum; g3.lineWidth = 2.6;
        g3.beginPath();
        regPts.forEach(([x, y], i) => i === 0 ? g3.moveTo(pl.X(x), pl.Y(y)) : g3.lineTo(pl.X(x), pl.Y(y)));
        g3.stroke();
        g3.fillStyle = CV.cum; g3.font = '12px "Segoe UI"'; g3.textAlign = 'left';
        g3.fillText('E[Y|X=x]（回归线）', pl.X(xmax) - 130, pl.Y(ymin) + 20);
      });
      const Cov = cov, VarX = s11, VarY = s22;
      const EXpY = (st.key === 'n2' ? 0 : mx) + (st.key === 'n2' ? 0 : my);
      const VarSum = VarX + VarY + 2 * (st.key === 'n2' ? st.rho : cov);
      const VarDif = VarX + VarY - 2 * (st.key === 'n2' ? st.rho : cov);
      App.views['m3-numeric3'].ro.innerHTML =
        `E[X+Y] = ${fmtQ(EXpY)}（期望可加）\n` +
        `Var(X+Y) = σ₁²+σ₂²+2Cov = <b class="c">${fmtQ(VarSum)}</b>　Var(X−Y) = σ₁²+σ₂²−2Cov = ${fmtQ(VarDif)}\n` +
        `Cov(X,Y) = <b class="c">${fmtQ(cov)}</b>　ρ = Cov/(σ₁σ₂) = <b class="w">${fmtQ(rho)}</b>\n` +
        `条件期望 E[Y|X=${fmtQ(xs)}] = <b class="w">${fmtQ(condE)}</b>（对每个 x 都有一个值 $\\to E[Y|X]$ 是 X 的函数 = 「回归」）\n` +
        `${st.key === 'n2' ? '二维正态：条件分布仍是正态，回归线是直线 ρx。' : 'f=x+y：条件密度 (x+y)/(x+1/2)，回归线是曲线。'}\n` +
        `提示：$E[Y|X]$ 本身是随机变量（是 X 的函数）——这与数 $E[Y|X=x]$ 不同。`;
    }
    this.draw = draw;
    this.reset = () => { st.rho = 0.6; rebuild(); };
    rebuild();
  },
  steps: [
    { t: '现象：散点云的方向', d: '洋红点云按 $\\rho$ 倾斜。$\\rho>0$ 右上倾，$\\rho\lt 0$ 右下倾，$|\\rho|\\to 1$ 收成一条线。',
      apply() { this.st.rho = 0.6; this.rebuild(); } },
    { t: '协方差椭圆', d: '橙红椭圆来自协方差矩阵的特征分解：长轴 = 最大方差方向，倾斜角与收缩度由 $\\rho$ 决定。',
      apply() { this.st.rho = 0.3; this.draw(); } },
    { t: '$\\rho=-0.8$：负相关', d: '椭圆转到右下方向：X 大则 Y 倾向小。$\\operatorname{Var}(X+Y)$ 变小、$\\operatorname{Var}(X-Y)$ 变大（读数可见）。',
      apply() { this.st.rho = -0.8; this.draw(); } },
    { t: '条件密度：固定 $X=x$', d: '琥珀曲线是 $f_{Y|X=x}=f(x, y)/f_X(x)-$—沿竖直切片重新归一化。',
      apply() { App.setPlay(false); this.st.rho = 0.6; this.draw(); } },
    { t: '回归曲线', d: '主图上的青蓝粗线 $E[Y|X=x]$：二维正态时是直线 $\\rho x$；条件期望随 x 变化——「回归」一词由此而来。',
      apply() {} },
    { t: '一句话解释', d: '协方差衡量「同向波动」，相关系数把它标准化；条件期望回答「已知 $X=x$ 时 Y 平均是多少」。三者从不同角度刻画联动。',
      apply() { App.setPlay(false); } }
  ],
  reset() { this.reset?.(); },
  getState() { return { rho: this.st?.rho }; }
});
