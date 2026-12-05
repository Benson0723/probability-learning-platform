'use strict';
/* =====================================================================
 * knowledge.js —— 课程基本知识（知识点目录） + 章节自测 + 学习统计
 *
 *  · KP.data    四章 20 小节基本知识，目录式呈现，点击展开，含思政案例卡
 *  · QZ         章节自测：每章 6 题，标注章节号与课程目标(1)(2)(3)，
 *               真实计算判定（复用 EX.checkNum），成绩存 localStorage
 *  · TRACK      过程考核数据采集：视图访问 / 模块用时 / 知识点已读 /
 *               自测成绩 / 错题数 —— 全部仅存 localStorage，不上传
 *
 * 课程目标标注口径（对应大纲）：
 *   (1) 理解基本概念与理论（概念辨析、性质判断）
 *   (2) 掌握计算方法并能建模求解（计算、调参）
 *   (3) 数据分析素养与价值引领（思政情境、判断与解释）
 * ===================================================================== */

/* ---------- 过程考核数据采集（localStorage） ---------- */
const TRACK = {
  ls(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } },
  sv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* file:// 某些浏览器禁 localStorage，静默 */ } },

  modOf(id) {
    if (/^m1/.test(id)) return 'm1';
    if (/^m2/.test(id)) return 'm2';
    if (/^m3/.test(id)) return 'm3';
    if (/^m4/.test(id)) return 'm4';
    return 'other';
  },

  visit(id) {
    const v = this.ls('prob_visit', {});
    v[id] = (v[id] || 0) + 1;
    this.sv('prob_visit', v);
  },

  readSec(mod, id) {
    const r = this.ls('prob_kpread', {});
    r[mod] = r[mod] || [];
    if (!r[mod].includes(id)) { r[mod].push(id); this.sv('prob_kpread', r); }
  },

  /* 每 5 秒给当前视图所属模块记 5 秒用时 */
  _tick() {
    if (App.curId) {
      const k = this.modOf(App.curId);
      const t = this.ls('prob_time', {});
      t[k] = (t[k] || 0) + 5;
      this.sv('prob_time', t);
    }
  },
  start() {
    setInterval(() => this._tick(), 5000);
    /* 离开页面前把最后一段用时补记进去 */
    window.addEventListener('pagehide', () => this._tick());
  },

  addQuiz(mod, attempt) {
    const a = this.ls('prob_quiz', {});
    a[mod] = a[mod] || [];
    a[mod].unshift(attempt);
    a[mod] = a[mod].slice(0, 50);
    this.sv('prob_quiz', a);
  },
  getQuiz(mod) { return this.ls('prob_quiz', {})[mod] || []; },

  export() {
    const keys = ['prob_time', 'prob_visit', 'prob_kpread', 'prob_caseread', 'prob_quiz', 'prob_wrongbook'];
    const out = { exportedAt: new Date().toISOString(), platform: '概率论交互式学习平台' };
    keys.forEach(k => { out[k] = this.ls(k, null); });
    out.summary = this.summary();
    return out;
  },

  /* 教师汇总：按课程目标(1)(2)(3)聚合自测正确率 */
  summary() {
    const quiz = this.ls('prob_quiz', {});
    const perMod = {};
    for (const m of ['m1', 'm2', 'm3', 'm4']) {
      const att = quiz[m] || [];
      const obj = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
      let ok = 0, total = 0, best = 0;
      att.forEach(a => {
        ok += a.ok; total += a.total; best = Math.max(best, a.total ? a.ok / a.total : 0);
        (a.results || []).forEach(r => { if (obj[r.obj]) { obj[r.obj][1]++; if (r.ok) obj[r.obj][0]++; } });
      });
      const time = this.ls('prob_time', {})[m] || 0;
      const read = (this.ls('prob_kpread', {})[m] || []).length;
      const caseRead = (this.ls('prob_caseread', {})[m] || []).length;
      perMod[m] = {
        timeSec: time, kpRead: read, caseRead, attempts: att.length,
        bestPct: Math.round(best * 100), totalOk: ok, totalQ: total,
        objAcc: Object.fromEntries(Object.entries(obj).map(([k, [o, t]]) => [k, t ? Math.round(o / t * 100) + '%' : '—']))
      };
    }
    return { modules: perMod, wrongbookCount: (this.ls('prob_wrongbook', [])).length };
  },

  fmtTime(s) {
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return (h ? h + 'h ' : '') + m + 'm ' + ss + 's';
  }
};

/* 挂钩 App.show：每次切换视图自动记录访问 */
const _appShow = App.show.bind(App);
App.show = function (id, p) { TRACK.visit(id); return _appShow(id, p); };
TRACK.start();

/* =====================================================================
 * 知识点数据：四章 20 小节（章节顺序、术语与符号依茆诗松第三版）
 * html 内可用 <button class="kp-link" data-go="视图id"> 跳配套交互
 * ===================================================================== */
const KP = {
  TOTAL: 20,
  OBJ: {
    1: '目标(1) 理解基本概念与理论',
    2: '目标(2) 掌握计算方法并能建模求解',
    3: '目标(3) 数据分析素养与价值引领'
  },
  data: {
    m1: {
      chapter: '一、随机事件与概率（11 学时）',
      secs: [
        { id: '1.1', t: '样本空间与事件运算', link: 'm1-events', html: `
<p><b>样本空间</b>：随机试验 E 的所有基本结果（样本点 $\\omega$）组成的集合 $\\Omega$。两枚骰子的样本空间 $\\Omega={(i, j): i, j=1..6}$，共 36 个等可能样本点。</p>
<p><b>随机事件</b>：样本空间 $\\Omega$ 的子集。事件 $A=$「点数之和为 7」= {(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)}。</p>
<div class="formula">包含 $A\\subset B$　相等 $A=B$　并 $A\\cup B$　交 AB（$A\\cap B$）　差 $A-B=A\\cap B^{c}$　对立 $A^{c}=\\Omega-A$　互斥 $AB=\\varnothing$</div>
<p><b>运算律</b>：交换律、结合律、分配律 $A(B\\cup C)=AB\\cup AC$；德摩根律（对偶律）：</p>
<div class="formula">$(A\\cup B)^{c}=A^{c}\\cap B^{c}$　　$(AB)^{c}=A^{c}\\cup B^{c}$　——「并的对立 = 对立的交」</div>
<p><b>易错点</b>：互斥（$AB=\\varnothing$）与对立（$AB=\\varnothing$ 且 $A\\cup B=\\Omega$）不同；对立必互斥，互斥未必对立。</p>` },
        { id: '1.2', t: '概率的定义与性质', link: 'm1-freq', html: `
<p><b>频率</b>：n 次重复试验中事件 A 发生的次数 $n_{A}$ 与 n 之比 $f_{n}(A)=n_{A}/n$。n 增大时频率稳定于某个常数 —— 概率的统计定义。</p>
<p><b>公理化定义（柯尔莫哥洛夫）</b>：P 是 $\\Omega$ 到 [0,1] 的映射，满足 ① 非负性 $P(A)\\ge 0$；② 规范性 $P(\\Omega)=1$；③ 可列可加性：两两互斥的可列事件列，并的概率等于概率之和。</p>
<div class="formula">$P(A^{c})=1-P(A)$　　$A\\subset B \\Longrightarrow P(B-A)=P(B)-P(A)\\ge 0$（单调性）<br>加法公式：$P(A\\cup B)=P(A)+P(B)-P(AB)$<br>三事件容斥：$P(A\\cup B\\cup C)=P(A)+P(B)+P(C)-P(AB)-P(AC)-P(BC)+P(ABC)$</div>
<p><b>易错点</b>：$P(A)=0$ 推不出 A 是不可能事件（连续型中单点概率为 0 但可能发生）；$P(A)=1$ 推不出 $A=\\Omega$。</p>
<div class="sz-card"><b>课程思政 · 频率与概率（偶然性与必然性）</b><br>个别试验结果纯属偶然，大量重复中频率却稳定于概率——偶然性背后隐藏着必然规律（如质量抽检、人寿表、粒子衰变）。这正是「从偶然中认识必然」的辩证思维：承认偶然、尊重规律、不把一次结果当成定论。</div>` },
        { id: '1.3', t: '古典概型与几何概型', link: 'm1-cg', html: `
<p><b>古典概型</b>：样本空间有限且每个样本点等可能时，$P(A)=|A|/|\\Omega|$。计数工具：加法原理、乘法原理、排列 $A_{n}^{k}=n!/(n-k)!$、组合 $C_{n}^{k}=n!/[k!(n-k)!]$。</p>
<div class="formula">例：两枚骰子 $P($点数之和 $=7)=6/36=1/6 \\approx 0.166667$<br>例：n 人中无人同生日 $\\approx 365\\cdot 364\\cdot \\cdot \\cdot(365-n+1)/365^{n}$</div>
<p><b>几何概型</b>：样本空间为可测区域 $\\Omega\\subset \\mathbb{R}^{d}$，「均匀投点」时 $P(A)=$ 测度(A) / 测度$(\\Omega)$（长度、面积、体积）。例：$(0, 1)^{2}$ 内随机投点，$P(x+y$&$lt;1)=1/2$。</p>
<p><b>易错点</b>：「等可能」必须事先论证而非想当然（贝特朗悖论）；几何概型须先明确测度约定。</p>` },
        { id: '1.4', t: '条件概率、全概率与贝叶斯', link: 'm1-bayes', html: `
<p><b>条件概率</b>：B 发生前提下 A 的概率，相当于把 B 当作新的样本空间重新归一化：</p>
<div class="formula">$P(A|B)=P(AB)/P(B)$　$(P(B)$ &gt; 0)　　乘法公式：$P(AB)=P(B)\\cdot P(A|B)$</div>
<p><b>全概率公式</b>：$B_{1}, \\dots, B_{n}$ 为完备事件组（两两互斥、并为 $\\Omega$）：</p>
<div class="formula">$P(A)=\\Sigma P(B_{i})\\cdot P(A|B_{i})$　——「由因推果」</div>
<p><b>贝叶斯公式</b>：观察结果 A 后反推原因 $B_{i}$ 的概率：</p>
<div class="formula">$P(B_{i}|A)=P(B_{i})P(A|B_{i})/\\Sigma P(B_{j})P(A|B_{j})$　——「由果溯因」，先验 $\\to$ 后验</div>
<p><b>经典数字</b>：患病率 0.1%、灵敏度 99%、特异度 99% 时，$P($患病|阳性$)=11/122 \\approx 0.090164$。<b>基率谬误</b>：先验很低时，阳性结果的后验仍可能很小——不要把灵敏度当成后验。</p>
<div class="sz-card"><b>课程思政 · 狼来了（诚信与贝叶斯更新）</b><br>村民对「孩子说真话」的信任度是一个后验概率：每次「狼没来」，村民把上一次的后验当新先验继续下调，几次之后 $P($真话) 已很低，狼真来了也没人信。<b>诚信如同后验概率：一次失信，需要很多次诚实才能修复。</b>贝叶斯更新就是「信任的数学模型」，警示诚信的重要性。</div>
<p>另见案例「狼来了」多轮信任更新的交互演示（配套视图内置）。</p>` },
        { id: '1.5', t: '独立性、伯努利概型', link: 'm1-indep', html: `
<p><b>独立性</b>：若 $P(AB)=P(A)P(B)$，称 A 与 B 相互独立。判定器同屏对比「互斥」与「独立」：互斥是集合关系（$AB=\\varnothing$），独立是概率结构；两个正概率事件若互斥则必不独立（$AB=\\varnothing \\ne P(A)P(B)$）。</p>
<div class="formula">A,B 独立 $\\Longleftrightarrow A$ 与 $B^{c}$、$A^{c}$ 与 B、$A^{c}$ 与 $B^{c}$ 都独立<br>三事件独立 $\\Longleftrightarrow$ 两两独立 且 $P(ABC)=P(A)P(B)P(C)$</div>
<p><b>注意</b>：两两独立推不出三事件独立（反例见配套视图）。实际中独立性多来自「物理上互不干扰」的判断。</p>
<p><b>伯努利概型</b>：n 重独立重复试验，每次只有「成功（概率 p）/ 失败（$q=1-p$）」两种结果，成功次数 X：</p>
<div class="formula">$P(X=k)=C_{n}^{k} p^{k} q^{n-k}$　（$k=0, 1, \\dots, n$）　　$P(X\\ge 1)=1-q^{n}$</div>` }
      ]
    },
    m2: {
      chapter: '二、随机变量及其分布（15 学时）',
      secs: [
        { id: '2.1', t: '分布函数', link: 'm2-dflab', html: `
<p><b>定义</b>：$F(x)=P(X \\le x)$，$x\\in \\mathbb{R}$。它是刻画随机变量取值规律的统一工具（离散、连续通用）。</p>
<div class="formula">基本性质：① 单调不减　② 右连续 $F(x+0)=F(x)$　③ $F(-\\infty)=0$，$F(+\\infty)=1$<br>区间概率：$P(a$ &$lt; X \\le b)=F(b)-F(a)$</div>
<p><b>离散型</b>：$F(x)$ 为阶梯函数（在取值点跳跃，跳跃高度 $=p_{k}$）；<b>连续型</b>：存在密度 $f(x)\\ge 0$，$\\int f=1$，$F(x)=\\int_{-\\infty}^{x} f(t)\\mathrm{d}t$，在 f 连续点处 $F'(x)=f(x)$。</p>
<p><b>常用例子</b>：$U(0, 1)$：$F(x)=0$（x&lt;0）、x（$0\\le x\\le 1$）、1（x&gt;1）；$Exp(\\lambda)$：$F(x)=1-e^{-\\lambda x}$（$x\\ge 0$）。</p>
<p><b>易错点</b>：连续型随机变量取任何单点的概率为 0，故 $P(a$&lt;X&$lt;b)=P(a\\le X\\le b)$；离散型必须区分 $\\le$ 与 &lt;。</p>` },
        { id: '2.2', t: '期望与方差', link: 'm2-moments', html: `
<p><b>期望</b>（概率加权平均，画布上表现为分布的「重心/平衡点」）：</p>
<div class="formula">离散：$E(X)=\\Sigma p_{k}x_{k}$　　连续：$E(X)=\\int x f(x)\\mathrm{d}x$<br>线性性：$E(aX+b)=aE(X)+b$　$E(X+Y)=E(X)+E(Y)$（独立与否都成立）<br>独立 $\\Longrightarrow E(XY)=E(X)E(Y)$</div>
<p><b>方差</b>（偏离期望程度的度量，交互视图里表现为「转动惯量」）：</p>
<div class="formula">$\\operatorname{Var}(X)=E[(X-EX)^{2}]=E(X^{2})-[E(X)]^{2}$　　$\\operatorname{Var}(aX+b)=a^{2}\\operatorname{Var}(X)$<br>独立 $\\Longrightarrow \\operatorname{Var}(X\\pm Y)=\\operatorname{Var}(X)+\\operatorname{Var}(Y)$</div>
<p><b>常用分布的期望与方差</b>：$B(n, p)$：np、npq；$P(\\lambda)$：$\\lambda$、$\\lambda$；$U(a, b)$：(a+b)/2、$(b-a)^{2}/12$；$Exp(\\lambda)$：$1/\\lambda$、$1/\\lambda^{2}$；$N(\\mu, \\sigma^{2})$：$\\mu$、$\\sigma^{2}$。</p>
<div class="sz-card"><b>课程思政 · 核酸混检（期望与探索精神）</b><br>大规模核酸检测采用「混检」：n 人一份混样，阴性一次通过，阳性再逐人复检。设阳性率 $p=1$%、$n=10$，人均期望检测次数 $=1/n+[1-(1-p)^{n}] \\approx 0.196$ 次，比逐人检测节省约 80% 资源——用期望这一数学工具优化公共卫生决策，体现科学探索精神与责任担当。</div>` },
        { id: '2.3', t: '切比雪夫不等式', link: 'm2-moments', html: `
<p>只要期望 $\\mu$ 与方差 $\\sigma^{2}$ 存在，无论 X 服从什么分布：</p>
<div class="formula">$P(|X-\\mu| \\ge \\varepsilon)\\le \\sigma^{2}/\\varepsilon^{2}$　　等价形式：$P(|X-\\mu| \\ge k\\sigma)\\le 1/k^{2}$　（k &gt; 0）<br>等价地：$P(|X-\\mu|$ &$lt; \\varepsilon)\\ge 1-\\sigma^{2}/\\varepsilon^{2}$</div>
<p><b>含义</b>：随机变量落在远离期望处的概率被方差一致控制——「方差小，取值就集中在期望附近」。它是仅凭前两阶矩做出的无分布推断，也是证明大数定律的关键工具。</p>
<p><b>上界未必紧</b>：$k=3$ 时上界 $1/9 \\approx 0.111111$，而正态分布实际 $P(|X-\\mu|\\ge 3\\sigma)\\approx 0.002700-$—上界只是保守保证。配套视图用正态与厚尾分布同屏对比这一点。</p>` },
        { id: '2.4', t: '离散与连续分布', link: 'm2-distlib', html: `
<p><b>离散型</b>：$0-1$ 分布 $B(1, p)$；二项 $B(n, p)=n$ 重伯努利成功次数；泊松 $P(\\lambda)$（单位时间随机事件数）。近似关系：</p>
<div class="formula">二项 $\\to$ 泊松：n 大、p 小（$\\lambda=np$ 适中）时，$B(n, p)\\approx P(np)$<br>二项 $\\to$ 正态：n 大且 p 不偏不倚时，$B(n, p)\\approx N(np, npq)$（连续性修正见模块四）</div>
<p><b>连续型</b>：均匀 $U(a, b)$；指数 $Exp(\\lambda)$（等待时间，<b>无记忆性</b>：$P(X$&gt;s+t | X&$gt;s)=P(X$&gt;t)）；正态 $N(\\mu, \\sigma^{2})$（标准化 $(X-\\mu)/\\sigma$ ~ $N(0, 1)$，$3\\sigma$ 原则 $0.6827/0.9545/0.9973$）；伽马 $Ga(\\alpha, \\lambda)$（指数分布的推广，n 个独立 $Exp(\\lambda)$ 之和为 $Ga(n, \\lambda)$）。</p>
<p>所有参数在「常见分布库」视图中有滑块实时联动，含两种近似的对照动画。</p>` },
        { id: '2.5', t: '随机变量函数的分布', link: 'm2-transform', html: `
<p>已知 X 的分布，求 $Y=g(X)$ 的分布（先求 $F_{Y}(y)=P(g(X)\\le y)$，再求导，或直接用公式）。</p>
<div class="formula">g 严格单调：$f_{Y}(y)=f_{X}(g^{-1}(y))\\cdot |d g^{-1}(y)/\\mathrm{d}y|$<br>线性：$Y=aX+b$ ~ $N(a\\mu+b, a^{2}\\sigma^{2})$（正态的线性变换仍是正态）</div>
<p><b>非单调（分段求和）</b>：$Y=X^{2}$（X~$N(0, 1)$）在 y&gt;0 处有两个反函数分支 $\\pm \\sqrt{}y$：</p>
<div class="formula">$f_{Y}(y)=[f_{X}(\\sqrt{}y)+f_{X}(-\\sqrt{}y)]/(2\\sqrt{}y)=1/\\sqrt{2\\pi y}\\cdot e^{-y/2}$　(y&gt;0)　—— 即 $\\chi^{2}(1)$</div>
<p>配套视图同时演示映射动画、理论密度曲线与种子抽样直方图的互相验证。</p>` },
        { id: '2.6', t: '其他特征数', link: 'm2-moments2', html: `
<div class="formula">k 阶原点矩 $\\nu_{k}=E(X^{k})$　　k 阶中心矩 $\\mu_{k}=E[(X-EX)^{k}]$（$\\nu_{1}=\\mu$，$\\mu_{2}=\\sigma^{2}$）<br>变异系数 $C_{v}=\\sigma/|\\mu|$（衡量相对波动，跨量纲比较用）<br>分位数 $x_{p}$：$F(x_{p})=p$　中位数 $x_{0.5}$<br>偏度 $\\beta_{1}=\\mu_{3}/\\sigma^{3}$（对称分布为 0；右偏为正）<br>峰度 $\\mu_{4}/\\sigma^{4}$（正态 = 3）或超额峰度 $\\mu_{4}/\\sigma^{4}-3$</div>
<p><b>用法提示</b>：偏度刻画不对称方向（例如收入、保险赔付右偏）；峰度刻画尾部厚度（厚尾分布峰度大——模块四的帕累托总体即用此解释 CLT 收敛慢）。</p>` }
      ]
    },
    m3: {
      chapter: '三、多维随机变量及其分布（12 学时）',
      secs: [
        { id: '3.1', t: '联合分布', link: 'm3-jointd', html: `
<p><b>二维离散</b>：联合分布列 $p_{ij}=P(X=x_{i}, Y=y_{j})$，满足 $p_{ij} \\ge 0$ 且 $\\Sigma \\Sigma p_{ij}=1$（配套热力图逐格验证）。</p>
<p><b>二维连续</b>：联合密度 $f(x, y)\\ge 0$，且二重积分等于 1：</p>
<div class="formula">$\\iint_{\\mathbb{R}^{2}} f(x, y)\\mathrm{d}x \\mathrm{d}y=1$　　$P((X, Y)\\in D)=\\iint_{D} f(x, y)\\mathrm{d}x \\mathrm{d}y$<br>联合分布函数 $F(x, y)=P(X \\le x, Y \\le y)$</div>
<p>配套「联合密度」视图提供三维曲面 + 等高线双呈现，并用自适应 Simpson 数值验证 $\\iint f=1$。</p>` },
        { id: '3.2', t: '边际分布与独立性', link: 'm3-marginal', html: `
<p><b>边际分布</b>：把另一个变量的取值「积分/求和掉」：</p>
<div class="formula">连续：$f_{X}(x)=\\int_{-\\infty}^{\\infty} f(x, y)\\mathrm{d}y$　　离散：$p_{i\\cdot}=\\Sigma_{j} p_{ij}$<br>独立性：$f(x, y)=f_{X}(x)\\cdot f_{Y}(y)$（对所有 (x,y)）$\\Longleftrightarrow X$ 与 Y 独立</div>
<p><b>经典反例</b>：$f(x, y)=x+y$（$[0, 1]^{2}$）的边际为 $f_{X}=x+1/2$、$f_{Y}=y+1/2$，但乘积 $(x+1/2)(y+1/2)\\ne x+y-$— 边际都算得出，联合却不等于边际乘积，<b>不独立</b>。配套视图提供「边际相同而联合不同」的对照。</p>
<div class="sz-card"><b>课程思政 · 联合与边际（团队协作）</b><br>边际分布只看个体，联合分布看协同：「每个人都优秀」（边际好）不代表「整体最优」（联合好）——成员之间的相关结构才是团队表现的关键：正协方差是同频共振，负协方差是互补对冲。评价一个团队，必须看「联合」而不只是「边际」。</div>` },
        { id: '3.3', t: '多维函数分布与卷积', link: 'm3-conv', html: `
<p><b>$Z=X+Y$ 的分布</b>（配套视图演示固定 z 的斜线切片积分）：</p>
<div class="formula">$f_{Z}(z)=\\int f(x, z-x)\\mathrm{d}x$　　X,Y 独立时即为卷积：$f_{Z}=f_{X}*f_{Y}$<br>经典例：X,Y 独立同 $U(0, 1)\\Longrightarrow f_{Z}(z)=z$（$0\\le z\\le 1$），$2-z$（1&$lt;z\\le 2$）——三角分布；$E(Z)=1$，$\\operatorname{Var}(Z)=1/6$</div>
<p><b>离散卷积</b>：$p(Z=z)=\\Sigma_{i} P(X=i)P(Y=z-i)$（配套视图给出生成表）。</p>
<p><b>极值分布</b>（X,Y 独立同分布 F）：$M=\\max{X, Y}$、$N=\\min{X, Y}$：</p>
<div class="formula">$F_{M}(z)=F^{2}(z)\\to f_{M}(z)=2F(z)f(z)$；　$F_{N}(z)=1-[1-F(z)]^{2} \\to f_{N}(z)=2[1-F(z)]f(z)$<br>$U(0, 1)$ 时：$f_{M}=2z$、$f_{N}=2(1-z)$；$E(M)=2/3$、$E(N)=1/3$</div>` },
        { id: '3.4', t: '协方差与相关系数', link: 'm3-numeric3', html: `
<div class="formula">$\\operatorname{Cov}(X, Y)=E[(X-EX)(Y-EY)]=E(XY)-E(X)E(Y)$<br>$\\operatorname{Var}(X\\pm Y)=\\operatorname{Var}(X)+\\operatorname{Var}(Y)\\pm 2\\operatorname{Cov}(X, Y)$<br>相关系数 $\\rho=\\operatorname{Cov}(X, Y)/(\\sigma_{X}\\sigma_{Y})$，恒有 $|\\rho| \\le 1$（配套散点云 + 协方差椭圆同步演示）</div>
<p><b>性质与易错点</b>：$\\rho$ 只度量<b>线性</b>相关程度；$|\\rho|=1 \\Longleftrightarrow$ 存在严格线性关系 $aY+bX=c$。$\\rho=0$（不相关）推不出独立：</p>
<div class="formula">经典反例：X ~ $N(0, 1)$，$Y=X^{2} \\Longrightarrow \\operatorname{Cov}(X, Y)=E(X^{3})-E(X)E(X^{2})=0$，但 Y 完全由 X 决定，不独立</div>
<p>独立 $\\Longrightarrow$ 不相关；反之不然。协方差的符号解释见思政案例「联合与边际」。</p>` },
        { id: '3.5', t: '条件分布与条件期望', link: 'm3-numeric3', html: `
<p>固定 $X=x$，把联合密度沿该切片重新归一化，得到条件密度：</p>
<div class="formula">$f_{Y|X}(y|x)=f(x, y)/f_{X}(x)$　$(f_{X}(x)$ &gt; 0)　　离散：$p(Y=y_{j}|X=x_{i})=p_{ij}/p_{i\\cdot}$<br>条件期望：$E[Y|X=x]=\\int y f_{Y|X}(y|x)\\mathrm{d}y$</div>
<p>让 x 扫过支撑集，$E[Y|X=x]$ 画出来就是<b>回归曲线</b>（配套视图实时绘制）。注意两点：</p>
<p>① <b>条件期望本身是随机变量</b> $E[Y|X]$（X 的函数），不等于常数 $E(Y)$；<br>② 重期望公式 $E[E(Y|X)]=E(Y)-$—「平均的平均等于总平均」，是条件概率思想的延续。</p>` }
      ]
    },
    m4: {
      chapter: '四、大数定律与中心极限定理（10 学时）',
      secs: [
        { id: '4.1', t: '依概率收敛与依分布收敛', link: 'm4-convdist', html: `
<div class="formula">依概率收敛：$X_{n} \\to ^{P} X$　$\\Longleftrightarrow$　对任意 $\\varepsilon$&gt;0，$P(|X_{n}-X| \\ge \\varepsilon)\\to 0$<br>依分布收敛：$X_{n} \\to ^{d} X$　$\\Longleftrightarrow$　$F_{n}(x)\\to F(x)$ 在 F 的每个连续点 x 成立</div>
<p><b>关系</b>：几乎必然收敛（强）$\\Longrightarrow$ 依概率收敛 $\\Longrightarrow$ 依分布收敛。依分布收敛只要求分布函数逐点逼近，不要求随机变量本身接近——这正是 CLT 的收敛类型（$t(\\nu)\\to N(0, 1)$、标准化二项 $\\to N(0, 1)$ 都是依分布收敛）。</p>
<p>配套「依概率收敛」视图：16 条独立试验路径叠加 $\\varepsilon$ 带，观察「落入带内的路径比例随 n 增大趋近 1」；「依分布收敛」视图逐点动画 $F_{n}(x)\\to \\Phi(x)$。</p>` },
        { id: '4.2', t: '特征函数', link: 'm4-cf', html: `
<div class="formula">$\\varphi(t)=E[e^{itX}]$　（实部 + i·虚部；离散：$\\varphi(t)=\\Sigma p_{k}e^{itx_{k}}$；连续：$\\varphi(t)=\\int e^{itx}f(x)\\mathrm{d}x$）<br>性质：$\\varphi(0)=1$；$|\\varphi(t)| \\le 1$；$\\varphi$ 一致连续；特征函数唯一决定分布</div>
<p><b>最重要的两条</b>：① 独立随机变量之和的特征函数 = 各自特征函数之积（把「和的分布」卷积难题变成乘法）；② 矩：$E(X^{k})=i^{-k}\\varphi^{(k)}(0)$。</p>
<div class="formula">$N(\\mu, \\sigma^{2})$：$\\varphi(t)=e^{i\\mu t-\\sigma^{2}t^{2}/2}$　　$P(\\lambda)$：$\\varphi(t)=e^{\\lambda(e^{it}-1)}$<br>可加性验证：X~$N(\\mu_{1}, \\sigma_{1}^{2}), Y$~$N(\\mu_{2}, \\sigma_{2}^{2})$ 独立 $\\Longrightarrow \\varphi_{X+Y}=e^{i(\\mu_{1}+\\mu_{2})t-(\\sigma_{1}^{2}+\\sigma_{2}^{2})t^{2}/2} \\Longrightarrow X+Y$ ~ $N(\\mu_{1}+\\mu_{2}, \\sigma_{1}^{2}+\\sigma_{2}^{2})$</div>
<p>配套视图画出实部/虚部曲线，并用数值验证正态、泊松的可加性。</p>` },
        { id: '4.3', t: '常用大数定律', link: 'm4-lln', html: `
<p>三个大数定律条件逐步减弱，结论一致：样本均值（频率）<b>依概率收敛</b>于期望（概率 p）。</p>
<div class="formula">伯努利：n 重伯努利中频率 $f_{n} \\to ^{P} p$（频率稳定于概率的严格表述）<br>切比雪夫：$X_{1}, \\dots, X_{n}$ 独立、$E(X_{i})=\\mu$、$\\operatorname{Var}(X_{i})$ 一致有界 $\\Longrightarrow X$̄$_{n} \\to ^{P} \\mu$<br>马尔科夫：不要求独立，只要求 $(1/n^{2})\\Sigma\\operatorname{Var}(X_{i})\\to 0 \\Longrightarrow X$̄$_{n} \\to ^{P} \\mu$<br>（辛钦：独立同分布、仅要求期望存在 $\\Longrightarrow X$̄$_{n} \\to ^{P} \\mu$）</div>
<p><b>注意</b>：定律保证的是<b>整体（长期平均）稳定</b>，不保证单次结果——赌徒谬误「连开几次红后黑必来」是误解；频率 $\\pm k\\sqrt{pq/n}$ 波动带随 n 收缩但永不消失。</p>` },
        { id: '4.4', t: '中心极限定理与二项正态近似', link: 'm4-clt', html: `
<p><b>Lindeberg–Lévy</b>：$X_{1}, \\dots, X_{n}$ 独立同分布、$E=\\mu$、$\\operatorname{Var}=\\sigma^{2}$ 有限，则标准化和依分布收敛于标准正态：</p>
<div class="formula">$(\\Sigma X_{i}-n\\mu)/(\\sqrt{}n\\cdot \\sigma)\\to ^{d} N(0, 1)$　　等价：X̄$_{n} \\approx N(\\mu, \\sigma^{2}/n)$</div>
<p>配套视图对<b>均匀、指数、二项、泊松、厚尾（帕累托）</b>五类总体演示 $n=1, 2, 5, 30, 100$ 时标准化直方图逐步贴近 $N(0, 1)$，并同步显示偏度$\\to 0$、峰度$\\to 3$ 与 Q-Q 图——不同起点，同一归宿。</p>
<div class="formula">二项正态近似（de Moivre-Laplace）：X~$B(n, p)$，$P(X\\le k)\\approx \\Phi((k+0.5-np)/\\sqrt{npq})$<br>连续性修正：$k \\to k+0.5$；经验条件 np、$nq \\ge 5$ 时近似可用</div>
<p>修正的效果（验证案例 #15）：$B(100, 0.3)$ 的 $P(X\\le 25)$，精确 0.163130，修正近似 0.163055，未修正 $0.137617-$—不加修正误差放大近 10 倍。</p>
<div class="sz-card"><b>课程思政 · 中心极限定理（由现象到本质）</b><br>误差、身高、测量偏差$\\dots \\dots$大量「杂乱无章」的随机因素叠加后竟然呈现同一个正态形态。CLT 告诉我们：正态分布不是巧合，而是「大量独立微小因素叠加」这一共同结构的必然产物。科学研究正是如此——从纷繁现象中抽象出共同本质，再回到现象中去解释世界。</div>` }
      ]
    }
  }
};

/* =====================================================================
 * 章节自测：每章 6 题，标注章节号 + 课程目标(1)(2)(3)
 * 出题用 App.rng（种子可见可复现），数值判定复用 EX.checkNum
 * ===================================================================== */
const QZ = {
  chapters: {
    m1: [
      { sec: '1.1', obj: 1, gen(rng) {
        return {
          text: '「事件 A 发生而 B 不发生」对应的事件运算可写成下列哪一项？',
          type: 'choice', ans: '$A\\cap B^{c}$', options: ['$A\\cap B^{c}$', '$A^{c}\\cap B$', '$A\\cup B^{c}$', '$(A\\cup B)^{c}$'],
          hints: ['思路：把文字翻译成集合语言——「B 不发生」即 $B^{c}$，再取交。', '公式：$A-B=A\\cap B^{c}$。', '关键步骤：验证 $(A\\cap B^{c})\\cap B=\\varnothing$ 且 $(A\\cap B^{c})\\cup B \\supseteq A\\cup B$。'],
          solution: '$A-B=A\\cap B^{c}$（差事件=交上补集）。注意 $(A\\cup B)^{c}=A^{c}\\cap B^{c}$ 是德摩根律，含义完全不同。'
        };
      } },
      { sec: '1.2', obj: 3, gen(rng) {
        return {
          text: '大量重复试验中，事件 A 的频率稳定于常数 p。下列说法正确的是？',
          type: 'choice',
          ans: '个别结果的偶然性中蕴含整体的必然规律，p 就是 A 的概率',
          options: ['频率最终会精确等于概率，一次就准', '个别结果的偶然性中蕴含整体的必然规律，p 就是 A 的概率',
                   '单次试验的结果可以由 p 完全预测', 'p 只能靠主观猜测，与频率无关'],
          hints: ['思路：回忆「频率稳定于概率」的确切含义——稳定 $\\ne$ 相等。', '公式：$P(|f_{n}-p|\\ge \\varepsilon)$ 随 n 增大而变小（模块四将严格化）。', '关键步骤：区分「整体趋势必然」与「单次结果偶然」。'],
          solution: '频率稳定于概率：单次结果偶然，大量重复的整体呈现必然规律。这也是质量抽检、人寿表等应用的哲学基础——偶然性与必然性的辩证统一。'
        };
      } },
      { sec: '1.3', obj: 2, gen(rng) {
        const k = 8 + Math.floor(rng() * 5);        /* 8..12 */
        let cnt = 0;
        for (let s = k; s <= 12; s++) cnt += 6 - Math.abs(s - 7);
        const ans = cnt / 36;
        return {
          text: `掷两枚均匀骰子，求 P(点数之和 ≥ ${k})（6 位小数）。`,
          type: 'calc', ans,
          hints: ['思路：36 个等可能样本点，逐个和值 $s=k..12$ 计数再相加。', '公式：和为 s 的点数 $=6-|s-7|$。', `关键步骤：$\\Sigma(6-|s-7|)$（s 从 ${k} 到 12）= ${cnt} 个点`],
          solution: `满足条件的样本点共 ${cnt} 个，P = ${cnt}/36 = ${fmtP(ans)}。逐值计数：${[...Array(13 - k)].map((_, i) => `s=${k + i}:${6 - Math.abs(k + i - 7)}`).join('，')}。`
        };
      } },
      { sec: '1.4', obj: 2, gen(rng) { const q = EX.gens.m1.bayes.call(EX, rng); return q; } },
      { sec: '1.4', obj: 3, gen(rng) {
        const post = 11 / 122;
        return {
          text: `疾病检测：患病率 0.1%、灵敏度 99%、特异度 99%，算得 P(患病|阳性) = ${fmtP(post)}。拿到阳性报告后，下列做法最科学的是？`,
          type: 'choice',
          ans: '后验虽比先验提高但仍不高，应复检并结合其他指标综合判断',
          options: ['先验很低，不必在意阳性结果', '立即按患病开始治疗',
                   '后验虽比先验提高但仍不高，应复检并结合其他指标综合判断', '说明检测设备一定出了故障'],
          hints: ['思路：把 0.09 与先验 0.001 比较——信息量如何？再想想单次检测的假阳性率。', '公式：复检时可用本次后验作为新的先验再更新一次。', '关键步骤：0.09 远大于 0.001（信息有效），但离 1 还很远（不能定论）。'],
          solution: `基率谬误下，单次阳性的后验 ${fmtP(post)} 比 0.001 提高了 90 倍——检测有效但不足以确诊；把 0.09 当新先验做第二次独立检测，后验将大幅上升。科学决策 = 贝叶斯更新 + 综合证据，既不轻视信号，也不以单次证据定论。`
        };
      } },
      { sec: '1.5', obj: 2, gen(rng) {
        const n = 5 + Math.floor(rng() * 6);
        const p = [0.2, 0.3, 0.4, 0.5][Math.floor(rng() * 4)];
        const ans = 1 - Math.pow(1 - p, n);
        return {
          text: `n 重伯努利试验：n = ${n}，每次成功概率 p = ${p}。求至少成功一次的概率 $P(X \\ge 1)$（6 位小数）。`,
          type: 'calc', ans,
          hints: ['思路：「至少一次」的对立事件是「一次都没成功」。', '公式：$P(X\\ge 1)=1-(1-p)^{n}=1-q^{n}$。', `关键步骤：$1-(1-$${p})^${n} = 1 − ${fmtQ(Math.pow(1 - p, n))}`],
          solution: `$P(X\\ge 1)=1-q^{n}=1-$ ${fmtQ(Math.pow(1 - p, n))} = ${fmtP(ans)}。对立事件思想在小概率场合非常高效。`
        };
      } }
    ],
    m2: [
      { sec: '2.1', obj: 2, gen(rng) { const q = EX.gens.m2.fromF.call(EX, rng); return q; } },
      { sec: '2.2', obj: 2, gen(rng) { const q = EX.gens.m2.fromDensity.call(EX, rng); return q; } },
      { sec: '2.3', obj: 1, gen(rng) {
        const k = 2 + Math.floor(rng() * 3);      /* 2..4 */
        const ans = 1 / (k * k);
        return {
          text: `任意分布（期望 μ、方差 σ² 存在）。由切比雪夫不等式，P(|X − μ| ≥ ${k}$\\sigma)$ 的上界是多少（6 位小数）？`,
          type: 'calc', ans,
          hints: ['思路：把 $\\varepsilon$ 取为 $k\\sigma$ 代入切比雪夫不等式。', '公式：$P(|X-\\mu| \\ge \\varepsilon)\\le \\sigma^{2}/\\varepsilon^{2}$；$\\varepsilon=k\\sigma \\Longrightarrow$ 上界 $=1/k^{2}$。', `关键步骤：σ²/(kσ)² = 1/${k}$^{2}$`],
          solution: `上界 = 1/${k}² = ${fmtP(ans)}。注意这是「任意分布」的保守上界：$k=3$ 时正态实际仅 0.002700，远小于 $0.111111-$—上界未必紧。`
        };
      } },
      { sec: '2.4', obj: 1, gen(rng) {
        return {
          text: '下列常见分布中，期望与方差恰好相等的是哪一个？',
          type: 'choice', ans: '泊松分布 $P(\\lambda)$：$E=\\operatorname{Var}=\\lambda$',
          options: ['泊松分布 $P(\\lambda)$：$E=\\operatorname{Var}=\\lambda$', '二项分布 $B(n, p)$：$E=\\operatorname{Var}=np$', '均匀分布 $U(0, 1)$：$E=\\operatorname{Var}=1/2$', '指数分布 $Exp(\\lambda)$：$E=\\operatorname{Var}=1/\\lambda^{2}$'],
          hints: ['思路：逐一回忆各分布的 E 与 Var。', '公式：$B(n, p)$：np、npq；$U(0, 1)$：$1/2$、$1/12$；$Exp(\\lambda)$：$1/\\lambda$、$1/\\lambda^{2}$。', '关键步骤：只有泊松的两个特征数相同（$\\lambda$）。'],
          solution: '泊松分布 $E(X)=\\operatorname{Var}(X)=\\lambda$（这也是它被称为「离散度参数即均值」的分布的原因）；二项 $\\operatorname{Var}=npq$&lt;np；$U(0, 1)\\operatorname{Var}=1/12$；$Exp(\\lambda)E=1/\\lambda$、$\\operatorname{Var}=1/\\lambda^{2}$。'
        };
      } },
      { sec: '2.5', obj: 2, gen(rng) { const q = EX.gens.m2.identify.call(EX, rng); return q; } },
      { sec: '2.2', obj: 3, gen(rng) {
        const n = [5, 10, 20][Math.floor(rng() * 3)];
        const p = 0.01;
        const per = 1 / n + (1 - Math.pow(1 - p, n));
        return {
          text: `【核酸混检】阳性率 p = ${p}，n = ${n} 人混合采样：混样阴性则一次通过，阳性则 n 人各复检一次。求该方案的人均期望检测次数 $1/n+[1-(1-p)^{n}]$（6 位小数）。`,
          type: 'calc', ans: per,
          hints: ['思路：混样必检测 1 次（人均 $1/n$），再乘以「阳性后 n 人各 1 次」的期望 $n\\cdot P($阳)，人均再加 $P($阳)。', '公式：人均次数 $=1/n+[1-(1-p)^{n}]$。', `关键步骤：$1-(1-$${p})^${n} = ${fmtQ(1 - Math.pow(1 - p, n))}，再加 1/${n}`],
          solution: `人均期望次数 = 1/${n} + ${fmtQ(1 - Math.pow(1 - p, n))} = ${fmtP(per)}，远小于逐人检测的 1 次——混检方案用期望比较省下大量资源。这正是「用数学优化公共决策」的探索精神。`
        };
      } }
    ],
    m3: [
      { sec: '3.1', obj: 1, gen(rng) {
        return {
          text: '$f(x, y)$ 是 (X,Y) 的联合密度，下列哪组条件是它必须满足的？',
          type: 'choice', ans: '$f(x, y)\\ge 0$ 且 $\\iint f(x, y)$dxdy = 1',
          options: ['$f(x, y)\\ge 0$ 且 $\\iint f(x, y)$dxdy = 1', '$f(x, y)$ 在 $[0, 1]^{2}$ 上取值为 1', '$f(x, y)=f(x)\\cdot f(y)$ 对一切 x,y 成立', '$f(x, y)$ 处处连续且可导'],
          hints: ['思路：类比一维密度的两条基本性质。', '公式：非负性 + 归一性。', '关键步骤：$f=f_X\\cdot f_Y$ 是独立性（额外条件），不是密度定义要求。'],
          solution: '联合密度只需非负且二重积分等于 1；$f=f_X\\cdot f_Y$ 是独立性的判定条件（如 $f=x+y$ 就不满足）；连续可导更非定义要求。'
        };
      } },
      { sec: '3.2', obj: 2, gen(rng) {
        const x0 = [0.3, 0.5, 0.7][Math.floor(rng() * 3)];
        const ans = x0 + 0.5;
        return {
          text: `f(x,y) = x+y，(x,y)∈[0,1]²。求边际密度在 x = ${x0} 处的值 $f_X($${x0})（6 位小数）。`,
          type: 'calc', ans,
          hints: ['思路：边际 = 把 y 积分掉。', '公式：$f_X(x)=\\int_{0}^{1}(x+y)\\mathrm{d}y=x+1/2$。', `关键步骤：代入 x = ${x0}`],
          solution: `$f_X(x)=\\int_{0}^{1}(x+y)\\mathrm{d}y=x+1/2$，故 $f_X($${x0}) = ${fmtP(ans)}。同理 $f_Y(y)=y+1/2$。注意 $f_X\\cdot f_Y \\ne f$，故不独立。`
        };
      } },
      { sec: '3.2', obj: 3, gen(rng) {
        return {
          text: '「两个变量的边际分布相同，联合分布却可以不同」。这一事实给团队协作的启示是？',
          type: 'choice',
          ans: '只看每个成员的个体水平（边际）不足以判断整体，成员间的协同结构（联合）才是关键',
          options: ['边际分布决定了联合分布，个体好整体就好', '只看每个成员的个体水平（边际）不足以判断整体，成员间的协同结构（联合）才是关键',
                   '说明边际分布的计算通常有错误', '联合分布在实际中不重要的是'],
          hints: ['思路：边际把另一个变量「积分掉」了，丢掉的正是两者如何配合的信息。', '公式：边际相同 $\\Longrightarrow$ 单个变量行为相同；联合不同 $\\Longrightarrow$ 配合方式不同。', '关键步骤：同样的个体，正协方差组合与负协方差组合的整体表现截然不同。'],
          solution: '边际分布丢弃了变量间的相关结构。团队同理：成员个体水平都优秀，配合方式（协同/内耗）不同则整体表现完全不同——评价整体必须看联合分布。'
        };
      } },
      { sec: '3.3', obj: 2, gen(rng) { const q = EX.gens.m3.convPoint.call(EX, rng); return q; } },
      { sec: '3.3', obj: 2, gen(rng) { const q = EX.gens.m3.extremal.call(EX, rng); return q; } },
      { sec: '3.4', obj: 2, gen(rng) { const q = EX.gens.m3.rhoXY.call(EX, rng); return q; } },
      { sec: '3.5', obj: 1, gen(rng) {
        return {
          text: '关于条件期望 $E[Y|X]$（作为 X 的函数），下列说法正确的是？',
          type: 'choice', ans: '它是随机变量——$X$ 的函数，一般不等于常数 $E(Y)$',
          options: ['它是随机变量——$X$ 的函数，一般不等于常数 $E(Y)$', '它是一个与 X 无关的常数', '它恒等于 $E(Y)$', '只有 X 与 Y 独立时它才有意义'],
          hints: ['思路：$E[Y|X=x]$ 是固定 x 后 y 的加权平均；x 在变，平均值也在变。', '公式：$E[E(Y|X)]=E(Y)$（重期望公式）。', '关键步骤：X,Y 独立时 $E[Y|X]=E(Y)$（退化为常数）——这是特例不是前提。'],
          solution: '$E[Y|X]$ 是 X 的函数因而本身是随机变量；把它的「外层期望」再求一次才回到 $E(Y)$。独立时 $E[Y|X]=E(Y)$ 是退化特例。配套视图把它画成回归曲线。'
        };
      } }
    ],
    m4: [
      { sec: '4.1', obj: 1, gen(rng) { const q = EX.gens.m4.convType.call(EX, rng); return q; } },
      { sec: '4.2', obj: 1, gen(rng) {
        return {
          text: 'X 与 Y 独立，它们的特征函数分别为 $\\varphi_X(t)$ 与 $\\varphi_Y(t)$。X+Y 的特征函数是？',
          type: 'choice', ans: '$\\varphi_X(t)\\cdot \\varphi_Y(t)$',
          options: ['$\\varphi_X(t)\\cdot \\varphi_Y(t)$', '$\\varphi_X(t)+\\varphi_Y(t)$', '$\\varphi_X(t)-\\varphi_Y(t)$', '$(\\varphi_X(t)+\\varphi_Y(t))/2$'],
          hints: ['思路：$E[e^{it(X+Y)}]$ 中两项指数可拆开，再用独立性的期望因式分解。', '公式：$\\varphi_{X+Y}(t)=E[e^{itX}e^{itY}]=E[e^{itX}]E[e^{itY}]$。', '关键步骤：独立性把「和的分布（卷积）」变成「特征函数的乘积」。'],
          solution: '$\\varphi_{X+Y}=\\varphi_X\\cdot \\varphi_Y-$—特征函数把卷积化为乘法，这正是它在证明 CLT 中的威力。注意直接相加是没有意义的。'
        };
      } },
      { sec: '4.3', obj: 2, gen(rng) { const q = EX.gens.m4.wllnJudge.call(EX, rng); return q; } },
      { sec: '4.3', obj: 2, gen(rng) { const q = EX.gens.m4.chebyshevN.call(EX, rng); return q; } },
      { sec: '4.4', obj: 2, gen(rng) { const q = EX.gens.m4.cltBinom.call(EX, rng); return q; } },
      { sec: '4.4', obj: 3, gen(rng) {
        return {
          text: '均匀、指数、二项、厚尾等完全不同的总体，其标准化样本和都趋向 $N(0, 1)$。这一「殊途同归」揭示的本质是？',
          type: 'choice',
          ans: '正态分布是大量独立微小随机因素叠加的普遍形态——从现象抽象出共同本质',
          options: ['所有分布本质上都是正态分布', '正态分布是大量独立微小随机因素叠加的普遍形态——从现象抽象出共同本质',
                   '样本量越大，模拟越没有意义', '说明模拟实验的结果不可信'],
          hints: ['思路：CLT 的前提是「独立 + 微小 + 大量」，与总体具体形状无关。', '公式：$(\\Sigma X^{i}-n\\mu)/(\\sqrt{}n\\sigma)\\to$ᵈ $N(0, 1)$。', '关键步骤：共同的不是总体，而是「叠加结构」。'],
          solution: 'CLT 表明：无论总体什么形状，只要各因素独立、影响微小、数量众多，叠加结果必然近似正态——正态性来自叠加结构本身。这正是「由现象到本质」的科学方法论：观察共性 $\\to$ 抽象结构 $\\to$ 回到现象解释世界。'
        };
      } }
    ]
  }
};

/* =====================================================================
 * 知识点目录视图（每模块一个，作为模块内的一项）
 * ===================================================================== */
KP.groups = { m1: '模块一 · 随机事件与概率', m2: '模块二 · 随机变量及其分布',
              m3: '模块三 · 多维随机变量及其分布', m4: '模块四 · 大数定律与中心极限定理' };
const KP_CHNO = { m1: '一', m2: '二', m3: '三', m4: '四' };
for (const [mod, ch] of Object.entries(KP.data)) {
  ch.group = KP.groups[mod];
  App.register({
    id: mod + '-kp', group: ch.group,
    title: `知识点目录 —— 第${KP_CHNO[mod]}章基本知识`,
    desc: '目录式呈现 · 点击小节查看 · 含思政案例',
    build(area, ctrl, ctl, restore) {
      const modId = mod;
      /* 顶部进度（控制面板） */
      const readArr = () => TRACK.ls('prob_kpread', {})[modId] || [];
      const prog = ctl.box('');
      ctl.hint('先预习本页知识，再到左侧各交互视图动手实验；自测请见「章节自测」。已读记录与用时仅存于本机 localStorage。');

      const wrap = el('div', 'kp-wrap');
      const toc = el('div', 'kp-toc');
      toc.setAttribute('role', 'listbox');
      toc.setAttribute('aria-label', '知识点目录');
      const content = el('div', 'kp-content');
      wrap.appendChild(toc); wrap.appendChild(content);
      area.appendChild(wrap);

      function renderProg() {
        const r = readArr().length, tot = ch.secs.length;
        prog.innerHTML = `本章已读：<b style="color:var(--theory)">${r} / ${tot}</b>　全站：${TRACK.ls('prob_kpread', {})[modId] ? readArr().length : 0}/${KP.TOTAL} 小节中本章 ${r}/${tot}`;
      }

      let cur = null;
      const openSec = (s, btn) => {
        cur = s.id;
        this._cur = cur;
        [...toc.children].forEach(b => b.classList.toggle('active', b.dataset.sec === s.id));
        TRACK.readSec(modId, s.id);
        renderProg();
        content.innerHTML = `<h4>${s.id}　${s.t}</h4>${s.html}` +
          (s.link ? `<button class="kp-link" data-go="${s.link}">▶ 配套交互视图：${App.views[s.link]?.title || s.link}</button>` : '');
        content.querySelector('[data-go]').onclick = () => App.show(s.link);
        content.scrollTop = 0;
        /* 目录项加已读标记 */
        if (btn) { const tick = btn.querySelector('.kp-read'); if (tick) tick.textContent = '✓'; }
      }

      ch.secs.forEach(s => {
        const b = el('button', 'kp-item',
          `<span class="kp-no">${s.id}</span>${s.t}<span class="kp-read">${readArr().includes(s.id) ? '✓' : ''}</span>`);
        b.dataset.sec = s.id;
        b.onclick = () => openSec(s, b);
        toc.appendChild(b);
      });

      renderProg();
      /* 恢复：上次看到的小节优先 */
      const restoreId = restore?.sec || readArr().slice(-1)[0] || ch.secs[0].id;
      const first = ch.secs.find(s => s.id === restoreId) || ch.secs[0];
      openSec(first, toc.querySelector(`[data-sec="${first.id}"]`));

      this._open = openSec;
      this._cur = cur;
    },
    getState() { return { sec: this._cur }; }
  });
}

/* =====================================================================
 * 章节自测视图（每模块一个）
 * ===================================================================== */
/* 从题库按种子抽 n 题：先保证每个小节至少覆盖一次，再随机补足 */
function pickQuiz(pool, rng, n) {
  const bySec = {};
  pool.forEach(q => { (bySec[q.sec] = bySec[q.sec] || []).push(q); });
  const secs = Object.keys(bySec).sort();
  const picked = [];
  /* 第一轮：每小节各抽 1 题（题库顺序用种子打乱） */
  const shuffled = secs.map(s => {
    const arr = bySec[s].slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  });
  let round = 0;
  while (picked.length < n && round < 20) {
    for (const arr of shuffled) {
      if (picked.length >= n) break;
      if (arr[round]) picked.push(arr[round]);
    }
    round++;
  }
  return picked;
}

for (const [mod, pool] of Object.entries(QZ.chapters)) {
  const chName = { m1: '一', m2: '二', m3: '三', m4: '四' }[mod];
  /* 每卷题量必须惰性求值：教材习题（exercises_book.js）在本文件之后加载，
     会在运行时继续向 QZ.chapters 追加题目，注册时取到的 pool.length 偏小。 */
  const quizN = () => Math.min(10, pool.length);
  App.register({
    id: mod + '-quiz', group: KP.data[mod].group,
    title: `章节自测 —— 第${chName}章（过程考核）`,
    get desc() { return `题库 ${pool.length} 题 · 每卷抽 ${quizN()} 题 · 标注章节与课程目标`; },
    build(area, ctrl, ctl) {
      /* 进度跨视图切换保留（this 是持久化的视图定义对象）；换种子、题库扩容或未初始化时生成新卷 */
      if (!this.st || this.st.mod !== mod || this.st.seed !== App.seed || this.st.poolSize !== pool.length) {
        const rng = App.rng((App.seed * 97 + 41) >>> 0);
        const picked = pickQuiz(pool, rng, quizN());
        this.st = { mod, idx: 0, seed: App.seed, poolSize: pool.length,
                    results: new Array(picked.length).fill(null), inputs: {}, hintsShown: {},
                    qs: picked.map(g => Object.assign(g.gen(rng), { sec: g.sec, obj: g.obj, src: g.src })) };
      }
      const st = this.st;
      const questions = st.qs;
      const card = el('div', 'ex-card');
      card.style.maxHeight = '100%'; card.style.overflowY = 'auto';
      area.appendChild(card);
      ctl.header('自测说明');
      ctl.hint('每题标注 <b>章节号</b> 与 <b>课程目标</b>（见下方口径）。数值题按真实计算判定（绝对容差 $10^{-6}$、相对误差 $10^{-4}$）。全部作答后点击「交卷统计」，成绩与目标维度正确率存入本机 localStorage——可在「学习统计」查看与导出，不上传。');
      ctl.formula('课程目标：(1) 理解基本概念与理论　(2) 掌握计算方法并能建模求解　(3) 数据分析素养与价值引领');
      const roSum = ctl.box('');

      function summarize() {
        const done = st.results.filter(r => r !== null).length;
        const ok = st.results.filter(r => r === true).length;
        roSum.innerHTML = `已答 <b>${done}</b> / ${st.qs.length}　暂对 <b style="color:#7BE58A">${ok}</b> 题<br>本卷种子：<b>${st.seed}</b>（顶栏可改种子换卷）<br>题库共 <b>${st.poolSize}</b> 题，本卷按小节覆盖抽取 ${st.qs.length} 题`;
      }

      function render() {
        const i = st.idx, q = questions[i];
        card.innerHTML = '';
        const head = el('div', 'quiz-meta',
          `<span class="tag theory">第 ${i + 1} / ${questions.length} 题</span>` +
          `<span class="tag cum">章节 ${q.sec}</span>` +
          `<span class="tag ${q.obj === 3 ? 'warn' : q.obj === 2 ? 'freq' : 'theory'}">${KP.OBJ[q.obj]}</span>` +
          (q.src ? `<span class="tag freq">教材习题 · ${q.src}</span>` : ''));
        card.appendChild(head);
        card.appendChild(el('div', 'ex-q', q.text));

        const inp = el('div', 'ex-input');
        if (q.type === 'calc') {
          const field = el('input');
          field.placeholder = '输入数值（可带小数）';
          if (st.inputs[i]) field.value = st.inputs[i];
          field.id = 'qz-field';
          inp.appendChild(field);
          const btn = el('button', '', '提交判定');
          btn.onclick = () => submit(field.value);
          inp.appendChild(btn);
          field.onkeydown = e => { if (e.key === 'Enter') submit(field.value); };
        } else {
          q.options.forEach(o => {
            const b = el('button', 'choice-btn', o);
            b.dataset.raw = o;                 /* 原始（含 LaTeX）文本，供判题与无障碍读取 */
            b.setAttribute('aria-label', String(o).replace(/\$|\\[a-zA-Z]+/g, ''));
            b.onclick = () => submit(o);
            inp.appendChild(b);
          });
        }
        card.appendChild(inp);

        const verdict = el('div'); verdict.id = 'qz-verdict'; card.appendChild(verdict);
        const hintZone = el('div'); hintZone.id = 'qz-hints'; card.appendChild(hintZone);

        const btns = el('div', 'btn-row');
        let shown = st.hintsShown?.[i] || 0;
        const bHint = el('button', '', '💡 提示（' + shown + '/3）');
        bHint.onclick = () => { if (shown < 3 && q.hints) { shown++; st.hintsShown = st.hintsShown || {}; st.hintsShown[i] = shown; renderHints(); bHint.textContent = '💡 提示（' + shown + '/3）'; } };
        const bSol = el('button', '', '📖 完整解析');
        bSol.onclick = () => {
          const old = card.querySelector('.solution'); if (old) old.remove();
          card.insertBefore(el('div', 'solution', `<b style="color:var(--theory)">解析：</b>${q.solution}`), card.querySelector('.btn-row'));
        };
        const bPrev = el('button', '', '← 上一题'); bPrev.disabled = i === 0;
        bPrev.onclick = () => { st.idx--; render(); };
        const bNext = el('button', '', '下一题 $\\to$'); bNext.id = 'qz-next'; bNext.disabled = i === st.qs.length - 1;
        bNext.onclick = () => { st.idx++; render(); };
        const bFin = el('button', '', '✅ 交卷统计'); bFin.id = 'qz-finish';
        bFin.onclick = finish;
        btns.append(bHint, bSol, bPrev, bNext, bFin);
        card.appendChild(btns);

        function renderHints() {
          const hz = card.querySelector('#qz-hints');
          hz.innerHTML = '';
          for (let h = 0; h < shown; h++) hz.appendChild(el('div', 'hint-level', `<b style="color:var(--cum)">提示 ${h + 1}：</b>${q.hints[h]}`));
        }
        if (shown && q.hints) renderHints();
        if (st.results[i] !== null) {
          const vd = card.querySelector('#qz-verdict');
          vd.className = 'verdict ' + (st.results[i] ? 'ok' : 'no');
          vd.innerHTML = st.results[i] ? '✔ 已判定：正确' : `✘ 已判定：不正确。参考答案 = ${q.type === 'calc' ? fmtA(q.ans) : q.ans}`;
        }
        summarize();
      }

      function submit(val) {
        const i = st.idx, q = questions[i];
        if (st.results[i] !== null) return;
        st.inputs = st.inputs || {};
        if (q.type === 'calc') st.inputs[i] = val;
        let ok;
        if (q.type === 'calc') ok = EX.checkNum(q.ans, val, 1e-6, q.tolRel ?? 1e-4);
        else ok = val === q.ans;
        st.results[i] = ok;
        const vd = card.querySelector('#qz-verdict');
        vd.className = 'verdict ' + (ok ? 'ok' : 'no');
        vd.innerHTML = ok ? '✔ 正确！' : `✘ 不正确。参考答案 = ${q.type === 'calc' ? fmtA(q.ans) : q.ans}`;
        if (!ok) EX.addWrong({ module: mod, text: `【章节自测 ${q.sec}】` + q.text, ans: q.type === 'calc' ? fmtA(q.ans) : q.ans, solution: q.solution, time: new Date().toLocaleString('zh-CN') });
        summarize();
      }

      function finish() {
        const done = st.results.filter(r => r !== null).length;
        if (done < st.qs.length) { App.note(`还有 ${st.qs.length - done} 题未作答，交卷前请完成全部题目。`); return; }
        const ok = st.results.filter(Boolean).length;
        const attempt = {
          date: new Date().toLocaleString('zh-CN'), seed: st.seed,
          ok, total: st.qs.length,
          results: st.qs.map((q, i) => ({ sec: q.sec, obj: q.obj, ok: st.results[i] }))
        };
        TRACK.addQuiz(mod, attempt);
        const msg = `本卷完成：${ok} / ${questions.length}（${Math.round(ok / questions.length * 100)}%）。成绩已记录到本机「学习统计」。` +
          (ok === questions.length ? ' 全对，太棒了！' : ' 错题已自动进入错题本，可到「错题本」复盘。');
        /* 重置本卷（换种子可出平行卷），回到第 1 题 */
        st.idx = 0;
        st.results = new Array(questions.length).fill(null);
        st.inputs = {}; st.hintsShown = {};
        st.seed = App.seed;
        summarize();
        App.note('<b style="color:var(--cum)">✅ ' + msg + '</b>');
        render();
      }

      render();
    },
    reset() {
      if (this.st) {
        this.st.idx = 0;
        this.st.results = new Array(this.st.qs.length).fill(null);
        this.st.inputs = {}; this.st.hintsShown = {};
        this.st.seed = App.seed;
      }
      App.show(this.st?.mod + '-quiz');
    }
  });
}

/* =====================================================================
 * 学习统计（过程考核汇总）
 * ===================================================================== */
App.register({
  id: 'progress', group: '过程考核', title: '学习统计 —— 用时 / 进度 / 自测成绩',
  desc: '数据仅存 localStorage · 可导出给教师',
  build(area, ctrl, ctl) {
    const card = el('div', 'help-body');
    card.style.maxWidth = '860px';
    area.appendChild(card);
    ctl.header('数据与隐私');
    ctl.hint('所有记录仅保存在<b>本机浏览器 localStorage</b>：模块用时、视图访问、知识点已读、案例已掌握、章节自测成绩、错题本。不上传、无账户。教师回收：点「导出 JSON」把数据文件发回即可，导出文件含汇总表。');
    ctl.buttons({
      options: [{ v: 'exp', t: '⬇ 导出 JSON（发给教师）' }, { v: 'copy', t: '📋 复制汇总' }, { v: 'clear', t: '🗑 清除全部学习记录' }],
      value: '', onchange: v => {
        if (v === 'exp') {
          const data = TRACK.export();
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = '概率论学习记录_' + new Date().toISOString().slice(0, 10) + '.json';
          a.click(); URL.revokeObjectURL(a.href);
          App.note('已导出 JSON 文件（含明细与汇总），请发送给教师。');
        } else if (v === 'copy') {
          const s = TRACK.summary();
          let txt = '《概率论》过程考核汇总 ' + new Date().toLocaleString('zh-CN') + '\n';
          for (const [m, o] of Object.entries(s.modules)) {
            txt += `${m.toUpperCase()}：用时${TRACK.fmtTime(o.timeSec)}，知识点已读${o.kpRead}，案例已掌握${o.caseRead}，自测${o.attempts}次(最好${o.bestPct}%)，目标(1)${o.objAcc[1]} (2)${o.objAcc[2]} (3)${o.objAcc[3]}\n`;
          }
          navigator.clipboard?.writeText(txt).then(() => App.note('汇总已复制，可直接粘贴给教师。'), () => App.note('剪贴板不可用（file:// 限制），请改用导出 JSON。'));
        } else if (v === 'clear') {
          if (confirm('确定清除全部学习记录（用时/进度/自测成绩/错题本）？此操作不可恢复。')) {
            ['prob_time', 'prob_visit', 'prob_kpread', 'prob_caseread', 'prob_quiz', 'prob_wrongbook'].forEach(k => localStorage.removeItem(k));
            this._refresh();
            App.note('学习记录已清除。');
          }
        }
      }
    });

    this._refresh = () => {
      const time = TRACK.ls('prob_time', {});
      const visit = TRACK.ls('prob_visit', {});
      const kpread = TRACK.ls('prob_kpread', {});
      const caseread = TRACK.ls('prob_caseread', {});
      const CS = (typeof CASES !== 'undefined') ? CASES : {};
      const names = { m1: '一 · 随机事件与概率', m2: '二 · 随机变量及其分布', m3: '三 · 多维随机变量', m4: '四 · 大数定律与CLT' };
      const totalViews = Object.keys(App.views).length;
      const caseTotal = ['m1', 'm2', 'm3', 'm4'].reduce((a, m) => a + ((CS[m]) || []).length, 0);

      let html = `<h2>一、模块用时（自动统计，仅当前打开的视图计时）</h2><table class="report"><tr><th>模块</th><th>用时</th></tr>`;
      let tt = 0;
      for (const m of ['m1', 'm2', 'm3', 'm4']) {
        const t = time[m] || 0; tt += t;
        html += `<tr><td>第${names[m]}</td><td class="num">${TRACK.fmtTime(t)}</td></tr>`;
      }
      const to = time.other || 0; tt += to;
      html += `<tr><td>练习 / 验证 / 说明等</td><td class="num">${TRACK.fmtTime(to)}</td></tr>`;
      html += `<tr><td><b>合计</b></td><td class="num"><b>${TRACK.fmtTime(tt)}</b></td></tr></table>`;

      html += `<h2>二、交互视图浏览进度</h2><p>已访问 <b>${Object.keys(visit).length} / ${totalViews}</b> 个视图，累计打开 ${Object.values(visit).reduce((a, b) => a + b, 0)} 次。知识点已读 <b>${Object.values(kpread).reduce((a, b) => a + b.length, 0)} / ${KP.TOTAL}</b> 小节；案例已掌握 <b>${Object.values(caseread).reduce((a, b) => a + b.length, 0)} / ${caseTotal}</b> 个：</p><table class="report"><tr><th>章</th><th>知识点已读</th><th>案例已掌握</th></tr>`;
      for (const m of ['m1', 'm2', 'm3', 'm4']) {
        const cl = (caseread[m] || []).length, ct = (CS[m] || []).length;
        html += `<tr><td>第${names[m]}</td><td>${(kpread[m] || []).sort().join('、') || '—'}　（${(kpread[m] || []).length}/5）</td><td class="num">${cl} / ${ct}</td></tr>`;
      }
      html += `</table>`;

      html += `<h2>三、章节自测成绩（过程考核支撑）</h2>`;
      let any = false;
      html += `<table class="report"><tr><th>章</th><th>次数</th><th>最好成绩</th><th>最近成绩</th><th>目标(1)</th><th>目标(2)</th><th>目标(3)</th></tr>`;
      for (const m of ['m1', 'm2', 'm3', 'm4']) {
        const att = TRACK.getQuiz(m);
        const s = TRACK.summary().modules[m];
        const best = att.length ? Math.max(...att.map(a => a.ok / a.total)) : null;
        const last = att.length ? att[0].ok + '/' + att[0].total : '—';
        html += `<tr><td>第${names[m]}</td><td class="num">${att.length || '—'}</td><td class="num">${best === null ? '—' : Math.round(best * 100) + '%'}</td><td class="num">${last}</td><td class="num">${s.objAcc[1]}</td><td class="num">${s.objAcc[2]}</td><td class="num">${s.objAcc[3]}</td></tr>`;
        if (att.length) any = true;
      }
      html += `</table>`;
      if (!any) html += `<p style="color:var(--dim)">尚未有自测记录——去各模块的「章节自测」完成一卷吧（错题自动进错题本）。</p>`;

      html += `<h2>四、错题本</h2><p>当前错题 <b>${TRACK.summary().wrongbookCount}</b> 道（<button style="padding:2px 10px" onclick="App.show('wrongbook')">打开错题本</button>）。</p>`;
      html += `<h2>五、目标口径（与大纲 40% 过程考核对应）</h2><p>(1) 理解基本概念与理论；(2) 掌握计算方法并能建模求解；(3) 数据分析素养与价值引领（思政情境题）。教师可按上表「目标维度正确率」定位薄弱目标。</p>`;
      card.innerHTML = html;
    };
    this._refresh();
  }
});
