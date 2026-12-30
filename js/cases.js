'use strict';
/* =====================================================================
 * cases.js —— 案例分析：四个模块各一个子视图，共 14 个时效性应用案例
 *
 *  · CASECALC   纯计算函数（无 DOM 依赖），所有案例数字由内核 K 实算，
 *               可在 Node 中单独测试：node -e "…require kernel + CASECALC…"
 *  · CASES      案例内容：时效性来源 / 对应知识点 / 配套视图 / 情境 /
 *               实时计算面板 / 课堂计算题（答案默认折叠，先猜后算）/
 *               使用方法 / 价值引领 / 诚实性提示
 *  · 视图 id    m1-case … m4-case，挂在各模块组内（知识点目录之后、自测之前）
 *  · 记录       「已掌握」存 localStorage(prob_caseread)，计入过程考核统计
 *
 * 数据来源与口径见站点目录 docs/ 下的《概率论课程应用案例库_2026.md》，
 * 线上 PDF：https://benson0723.github.io/probability-learning-platform/docs/概率论课程应用案例库_2026.pdf
 * ===================================================================== */

/* ======================= 一、实算内核（无 DOM） ======================= */
const CASECALC = (() => {
  const Z975 = 1.959963984540054, Z80 = 0.8416212335729143;

  /* 双侧 / 单侧正态尾部概率 */
  const pTwo = z => 2 * (1 - K.normCdf(Math.abs(z)));
  const pOne = z => 1 - K.normCdf(z);
  /* |z| 很大时双侧 p 会下溢为 0，改用 Mills 比给出 log10(p) */
  function log10PTwo(z) {
    const a = Math.abs(z);
    if (a < 8) return Math.log10(Math.max(pTwo(z), 1e-300));
    const mills = 1 + 1 / (a * a);
    return Math.log10(2) - a * a / (2 * Math.LN10) - 0.5 * Math.log10(2 * Math.PI)
           - Math.log10(a) - Math.log10(mills);
  }

  /* Wilson 置信区间 */
  function wilson(k, n, z = Z975) {
    const p = k / n, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d;
    const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  /* 波动带半宽 k·√(pq/n) */
  const band = (p, n, k = 1.96) => k * Math.sqrt(p * (1 - p) / n);

  /* 区分两个比例所需样本量（双侧 α=0.05，功效 1−β） */
  function nToDistinguish(p0, p1, power = 0.8) {
    const zb = K.normQuantile(power);
    const a = Z975 * Math.sqrt(2 * ((p0 + p1) / 2) * (1 - (p0 + p1) / 2));
    const b = zb * Math.sqrt(p0 * (1 - p0) + p1 * (1 - p1));
    return Math.ceil(Math.pow((a + b) / Math.abs(p0 - p1), 2));
  }

  /* ---- 案例 1：抽卡保底 ---- */
  function gacha({ base = 0.006, soft = 74, inc = 0.06, hard = 90 } = {}) {
    const pAt = k => (k >= hard ? 1 : k <= soft - 1 ? base : Math.min(1, base + inc * (k - soft + 1)));
    let surv = 1, E = 0, E2 = 0;
    const first = [];
    for (let k = 1; k <= hard; k++) {
      const pk = pAt(k), f = surv * pk;
      first.push(f); E += k * f; E2 += k * k * f; surv *= (1 - pk);
    }
    const cum = n => first.slice(0, n).reduce((a, b) => a + b, 0);
    return {
      E, SD: Math.sqrt(Math.max(0, E2 - E * E)),
      p50: cum(50), p60: cum(60), p73: cum(73), pHard: first[hard - 1],
      geoE: 1 / base, pAt
    };
  }

  /* 抽卡纠纷：观测频率 vs 公示概率的检验表 */
  function gachaTrial(p0, pObs, ns = [500, 1000, 2000, 5000]) {
    return ns.map(n => {
      const k = Math.round(n * pObs), ph = k / n;
      const ci = wilson(k, n);
      const z = (ph - p0) / Math.sqrt(p0 * (1 - p0) / n);
      return { n, k, ph, ci, z, p: pTwo(z), contains: ci[0] <= p0 && p0 <= ci[1] };
    });
  }

  /* ---- 案例 2：贝叶斯 ---- */
  const bayes = (prior, sens, fpr) => prior * sens / (prior * sens + (1 - prior) * fpr);
  /* 要让后验 ≥ target，误报率上限 */
  const fprFor = (prior, sens, target) => prior * sens * (1 - target) / (target * (1 - prior));
  /* 两个条件独立模型都判阳性 */
  const bayes2 = (prior, sens, fpr) =>
    prior * sens * sens / (prior * sens * sens + (1 - prior) * fpr * fpr);

  /* ---- 案例 3/4：softmax 采样 ---- */
  const LOGITS = [['blue', 3.0], ['clear', 1.6], ['dark', 1.2], ['grey', 0.4], ['falling', -0.2], ['purple', -0.6]];
  function softmax(T, logits = LOGITS) {
    const ex = logits.map(([, l]) => Math.exp(l / T));
    const s = ex.reduce((a, b) => a + b, 0);
    return logits.map(([k], i) => [k, ex[i] / s]);
  }
  const entropyBits = p => -p.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0);
  /* top-p 截断后重新归一化；p 可为 [词, 概率] 数组或纯概率数组 */
  function topP(p, pCut = 0.9) {
    const pairs = p.map(v => (Array.isArray(v) ? v : ['', v]));
    const sorted = [...pairs].sort((a, b) => b[1] - a[1]);
    let acc = 0; const keep = [];
    for (const [k, v] of sorted) { keep.push([k, v]); acc += v; if (acc >= pCut) break; }
    const s = keep.reduce((a, [, v]) => a + v, 0);
    return { keep, acc, norm: keep.map(([k, v]) => [k, v / s]), cut: p.length - keep.length };
  }
  /* 连续 n 个 token 至少出现一次某词 */
  const atLeastOnce = (p, n) => 1 - Math.pow(1 - p, n);

  /* ---- 案例 5：扩散模型加噪 ---- */
  function diffusion(beta, steps = 2) {
    let v = 1;                                  /* x0 ~ N(0,1) */
    const trace = [];
    for (let t = 1; t <= steps; t++) { v = (1 - beta) * v + beta * 1; trace.push(v); }
    return trace;                               /* 方差恒为 1：正态独立可加性 */
  }

  /* ---- 案例 6：校准 ---- */
  const calibration = (k, n) => ({ ph: k / n, ci: wilson(k, n) });

  /* ---- 案例 7：pLDDT ---- */
  function plddt(counts = [420, 260, 170, 150]) {
    /* counts 依次为：很高(≥0.9) / 高(0.7–0.9) / 低(0.5–0.7) / 很低(<0.5) */
    const tot = counts.reduce((a, b) => a + b, 0);
    const [vHigh, vMid, vLow, vVeryLow] = counts;
    const F = x => {                                    /* 自下而上累积，档内线性 */
      if (x >= 1) return 1;
      if (x >= 0.9) return (vVeryLow + vLow + vMid + vHigh * (x - 0.9) / 0.1) / tot;
      if (x >= 0.7) return (vVeryLow + vLow + vMid * (x - 0.7) / 0.2) / tot;
      if (x >= 0.5) return (vVeryLow + vLow * (x - 0.5) / 0.2) / tot;
      if (x >= 0) return vVeryLow * x / 0.5 / tot;
      return 0;
    };
    let lo = 0, hi = 1;                                 /* 中位数：二分求 F(x)=0.5 */
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (F(m) < 0.5) lo = m; else hi = m; }
    const pHigh = (vHigh + vMid) / tot, pLow = 1 - pHigh;
    const pCorrectGivenHigh = pHigh * 0.95 / (pHigh * 0.95 + pLow * 0.40);
    return { tot, F07: F(0.7), median: (lo + hi) / 2, pHigh, pLow, pCorrectGivenHigh,
             overall: pHigh * 0.95 + pLow * 0.40 };
  }

  /* ---- 案例 8：方差传播 / He 初始化 ---- */
  const heInit = n => ({ var: 2 / n, sd: Math.sqrt(2 / n) });
  const propVar = (n, varW, varA = 1) => n * varW * varA;

  /* ---- 案例 9：X~U(−1,1), Y=X² ---- */
  function parabola() {
    /* E[X]=0, E[X³]=0 ⇒ Cov(X,Y)=E[X³]−E[X]E[Y]=0；Var(X)=1/3, Var(Y)=E[X⁴]−(E[X²])²=1/5−1/9 */
    const vx = 1 / 3, vy = 1 / 5 - 1 / 9;
    return { EX: 0, EX3: 0, cov: 0, rho: 0, varX: vx, varY: vy, sdX: Math.sqrt(vx), sdY: Math.sqrt(vy) };
  }

  /* ---- 案例 10：条件期望（回归线） ---- */
  const regSlope = (rho, sx, sy) => rho * sy / sx;

  /* ---- 案例 11：Waymo 泊松 ---- */
  function waymo({ lamW = 0.41, lamH = 2.78, miles = 271.3, under = 1 / 3 } = {}) {
    const expH = lamH * miles, obsW = lamW * miles, sd = Math.sqrt(expH);
    const z = (obsW - expH) / sd;
    const cLo = obsW - Z975 * Math.sqrt(obsW), cHi = obsW + Z975 * Math.sqrt(obsW);
    const base2 = lamH / (1 - under);
    return {
      zeroW: Math.exp(-lamW), zeroH: Math.exp(-lamH), ratio: lamW / lamH,
      expH, sd, obsW, z, p: pTwo(z),
      countCI: [cLo, cHi], rateCI: [cLo / miles, cHi / miles],
      base2, reduceRaw: 1 - lamW / lamH, reduceAdj: 1 - lamW / base2
    };
  }

  /* ---- 案例 12：BatchNorm / CLT 形状 ---- */
  const batchnorm = (m, eps = 0.25) => 2 * K.normCdf(eps * Math.sqrt(m)) - 1;
  const cltShape = n => ({ skew: 2 / Math.sqrt(n), kurt: 3 + 6 / n });

  /* ---- 案例 13：A/B 测试 ---- */
  function abtest(n1, p1, n2, p2) {
    const pp = (n1 * p1 + n2 * p2) / (n1 + n2);
    const se = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2));
    const z = (p2 - p1) / se;
    /* 80% 功效下检出该差异所需每组样本量 */
    const a = Z975 * Math.sqrt(2 * pp * (1 - pp));
    const b = Z80 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
    const need = Math.ceil(Math.pow((a + b) / Math.abs(p2 - p1), 2));
    return { pp, se, z, p: pOne(z), need };
  }

  /* ---- 二项正态近似（连续性修正） ---- */
  function binomApprox(n = 100, p = 0.3, k = 25) {
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    return {
      exact: K.binomCdf(k, n, p),
      cont: K.normCdf((k + 0.5 - mu) / sd),
      raw: K.normCdf((k - mu) / sd)
    };
  }

  /* ---- 案例 14：蒙特卡洛 ---- */
  function montecarlo(n = 1e4, tol = 1e-4) {
    const p = Math.PI / 4, q = 1 - p;
    const half = band(p, n);                       /* 频率的 95% 波动带半宽 */
    /* π 的估计误差 = 4×频率误差 ⇒ 4·1.96·√(pq/n) ≤ tol */
    const need = Math.ceil(Math.pow(4 * Z975 * Math.sqrt(p * q) / tol, 2));
    const pi = 4 * K.simpson(x => Math.sqrt(Math.max(0, 1 - x * x)), 0, 1);
    return { p, half, piErr: 4 * half, need, pi };
  }

  return {
    Z975, Z80, pTwo, pOne, log10PTwo, wilson, band, nToDistinguish,
    gacha, gachaTrial, bayes, fprFor, bayes2,
    LOGITS, softmax, entropyBits, topP, atLeastOnce,
    diffusion, calibration, plddt, heInit, propVar, parabola, regSlope,
    waymo, batchnorm, cltShape, abtest, binomApprox, montecarlo
  };
})();

/* ======================= 二、案例内容 ======================= */
const CASES = {
  /* ---------------- 模块一 ---------------- */
  m1: [
    {
      id: 'c1', no: 1, title: '抽卡保底与"概率造假"官司：频率到底稳不稳？',
      hot: '$2026-11$ 法院案例', ai: '概率公示监管',
      kp: ['1.2 频率与概率', '1.3 古典概型', '1.4 条件概率'],
      views: ['m1-freq', 'm1-cg'],
      src: [
        ['$2026-11-14$ 腾讯新闻《网络游戏，也有一条法治防线》：上海嘉定区法院判决——某游戏公示"王宠"中奖概率 2.6%，玩家陈某充值 32 万余元、其中 3711.4 元买"宠物彩券"抽奖，自测实际中奖率 1.77%，起诉要求全额退款；法院以"现有证据不足以证实平台虚假设置抽奖概率"驳回全部诉请。', 'https://news.qq.com/rain/a/20261114A068VF00'],
        ['保底机制设计（游资网《游戏内的三种概率保底方法》）：某头部二游五星角色基础概率 0.6%，自第 74 抽起每抽概率 +6%，第 90 抽必出。', 'https://www.gameres.com/917721.html'],
        ['2026 版合规指南：随机抽取必须公示名称、类别、数量与概率，概率调整需提前公告；禁止暗改概率。', 'https://www.pinlekeji.com/wiki/gacha-probability-disclosure-compliance-guide.html']
      ],
      story: '玩家抽了上千次，频率只有 1.77%，而平台公示 2.6%——这算"造假"吗？法院说：<b>证据不足</b>。这不是法院不懂概率，恰恰是概率论给出了判决的数学依据：<b>样本不足时，频率偏低完全可能只是随机波动</b>。本案例把"频率稳定于概率 $\\ne$ 频率等于概率"落到一个真实的法庭争议上。',
      live() {
        const g = CASECALC.gacha();
        const p0 = 0.026, pObs = 0.0177;
        const rows = CASECALC.gachaTrial(p0, pObs).map(r =>
          `<tr><td class="num">${r.n}</td><td class="num">${r.k}</td><td class="num">${r.ph.toFixed(4)}</td>` +
          `<td class="num">[${r.ci[0].toFixed(4)}, ${r.ci[1].toFixed(4)}]</td>` +
          `<td>${r.contains ? '含 0.026' : '<b style="color:var(--warn)">不含</b>'}</td>` +
          `<td class="num">${r.z.toFixed(3)}</td><td class="num">${r.p < 1e-3 ? r.p.toExponential(2) : r.p.toFixed(4)}</td></tr>`).join('');
        const need = CASECALC.nToDistinguish(p0, pObs);
        const bw = [100, 1000, 10000].map(n => `n=${n}：$\\pm$${CASECALC.band(p0, n).toFixed(6)}`).join('　');
        return `<div class="cap">实时计算（内核实算，非手填）</div>
          <table class="report"><tr><th colspan="2">① 保底机制下的抽数分布（基础 0.6%，第 74 抽起 +6%，第 90 抽必出）</th></tr>
          <tr><td>期望抽数 E</td><td class="num"><b>${g.E.toFixed(4)}</b> 抽（无保底几何分布 1/p = ${g.geoE.toFixed(2)} 抽）</td></tr>
          <tr><td>标准差 SD</td><td class="num">${g.SD.toFixed(4)} 抽</td></tr>
          <tr><td>$P(50$ 抽内出$)/P(60$ 抽内出)</td><td class="num">${g.p50.toFixed(6)} / ${g.p60.toFixed(6)}</td></tr>
          <tr><td>$P($撑到第 90 抽才出)</td><td class="num">${g.pHard.toExponential(4)}</td></tr></table>
          <table class="report"><tr><th colspan="7">② 法院案：公示 $p_{0}=0.026$，观测频率 1.77%，能否认定造假？（双侧 $\\alpha=0.05$，Wilson 区间 + z 检验）</th></tr>
          <tr><th>n</th><th>命中 k</th><th>观测频率</th><th>95% 置信区间</th><th>是否含 0.026</th><th>z</th><th>双侧 p</th></tr>${rows}</table>
          <p>区分 2.6% 与 1.77% 约需 <b>${need}</b> 抽（双侧 $\\alpha=0.05$、功效 80%）。波动带半宽 $1.96\\sqrt{pq/n}$：${bw}。</p>`;
      },
      tasks: [
        { q: '某卡池五星基础概率 0.6%，第 74 抽起每抽 +6%，第 90 抽必出。求玩家<b>平均要抽多少次</b>才能出五星？标准差多少？',
          a: '<b>$E=62.2973$ 抽，$SD=24.3123$ 抽</b>。对比：若只有 0.6% 无保底，几何分布期望 $1/p=$ <b>166.67 抽</b>——保底把期望压低了约 63%，这是"确定性兜底"的商业设计。（分布律由全概率公式逐抽累加得到，见上方实时计算）' },
        { q: '承上，求 $P(60$ 抽内出)、$P(50$ 抽内出)、$P($撑到第 90 抽才出)。',
          a: '<b>$0.303080/0.259851/7.2273\\times 10^{-8}$</b>。注意最后一个数字：所谓"90 抽保底"实际上几乎永远触发不到（十亿分之七量级），因为第 74 抽之后概率增长太快。<b>"保底阈值"和"实际分布"是两回事</b>——这正是期望与分布要一起看的理由。' },
        { q: '法院案中公示概率 $p_{0}=2.6$%。若玩家抽了 n 次、观察到频率 1.77%，在什么样本量下才能认定"平台造假"？',
          a: '$n=1000$ 时 95% 区间 [0.0114, 0.0283] <b>仍含 0.026</b>（$p=0.112$）；$n=2000$ 时 [0.0126, 0.0242] <b>不含</b>（$p=0.0169$）。结论：<b>按双侧 $\\alpha=0.05$、功效 80% 的样本量公式，约需 4869 抽</b>（本页实算；案例库文档早期记为约 4722 抽，属近似口径，以实算为准）。样本不足时"我抽到的频率偏低"完全可能只是随机波动——这正是法院驳回的统计学内核。' },
        { q: '用波动带验证：$p=2.6$% 时，$\\pm 1.96\\sqrt{pq/n}$ 的半宽在 $n=100$、1000、10000 分别是多少？',
          a: '<b>$\\pm 0.031190/\\pm 0.009863/\\pm 0.003119$</b>。$n=100$ 时区间下界甚至为负，说明小样本下"频率"几乎没有判别力。' }
      ],
      usage: '先看下方实时面板里的期望抽数与保底触发概率；再打开「频率与概率」视图，把 p 调到 0.026、固定种子，从 $n=100$ 播放到 10000，观察频率带如何收窄；最后独立做第 3 题，自己算出"要多少样本才足以证伪"。',
      value: '诚信经营与概率公示是法定义务；<b>不迷信"手气"、不赌概率</b>，是概率论给每个人的理性装备。',
      honest: '本案例的概率参数取自公开报道的机制描述，属教学用近似；真实卡池还叠加"概率 UP""大小保底"等规则，课上应说明"我们只算公开的那一层"。'
    },
    {
      id: 'c2', no: 2, title: 'AI 反诈识别的贝叶斯逻辑：为什么"识别率 99%"还会误报？',
      hot: '$2026-10$ 高校公开课', ai: '判别模型',
      kp: ['1.4 条件概率', '全概率公式', '贝叶斯公式'],
      views: ['m1-cond', 'm1-bayes'],
      src: [
        ['2026-10-09 阿坝师范学院数学学院公开课：杨佳玲老师把"AI 反诈识别模型"搬进《概率论》课堂，用贝叶斯公式拆解电信诈骗识别、风险概率研判的底层逻辑，并同步做反诈安全与 AI 伦理教育。', 'https://sj.abtu.edu.cn/info/1345/11586.htm'],
        ['同类教学先例：汕头大学《概率论与数理统计》AI 教学实践（中心极限定理 + 真实案例 + 知识图谱分层习题）。', 'https://mp.weixin.qq.com/s?__biz=MzkzNTYwOTQwNQ==&mid=2247495533&idx=1&sn=7b8ffda42959023107b7ecb483be138d']
      ],
      story: '宣传语说"AI 帮你识别诈骗，准确率 99%"。但如果诈骗短信只占全部短信的 0.5%，那么<b>被标记为诈骗的短信里，只有三分之一是真的</b>。这不是模型不行，而是<b>基率（先验）</b>在起作用——贝叶斯公式把这件事算得清清楚楚。',
      live() {
        const prior = 0.005, sens = 0.99, fpr = 0.01;
        const post = CASECALC.bayes(prior, sens, fpr);
        const f90 = CASECALC.fprFor(prior, sens, 0.9);
        const post2 = CASECALC.bayes2(prior, sens, fpr);
        return `<div class="cap">实时计算（内核实算）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>$P($诈骗|标记)（先验 ${prior}、灵敏度 ${sens}、误报 ${fpr}）</td><td class="num"><b>${post.toFixed(6)}</b></td></tr>
          <tr><td>后验达 90% 所需的误报率上限</td><td class="num">${f90.toExponential(4)}（需再降 ${(fpr / f90).toFixed(2)} 倍）</td></tr>
          <tr><td>两个条件独立模型都标记时的后验</td><td class="num">${post2.toFixed(6)}</td></tr></table>
          <p>对照网站内置疾病检测案例（患病率 0.1%、灵敏度/特异度 99%）：后验 = <b>${CASECALC.bayes(0.001, 0.99, 0.01).toFixed(7)}</b>——同构的"基率谬误"。</p>`;
      },
      tasks: [
        { q: '某反诈模型对诈骗短信的召回率（灵敏度）99%，对正常短信的误报率 1%；若诈骗短信占全部短信的 0.5%，求"被标记为诈骗的短信真是诈骗"的概率。',
          a: '$P($诈骗|标记$)=(0.005\\times 0.99)/(0.005\\times 0.99+0.995\\times 0.01)=$ <b>0.332215</b>。<b>标记了也只有三分之一是真的</b>——与网站内置疾病检测案例（后验 0.0901639）同构，是"基率谬误"的第二个版本。' },
        { q: '追问：要让后验达到 90%，误报率要压到多少？',
          a: '需 $0.005\\times 0.99/(0.005\\times 0.99+0.995\\times fpr)\\ge 0.9 \\to$ <b>$fpr \\le 5.5276\\times 10^{-4}$</b>，即误报率要再降约 <b>18.09 倍</b>。<b>这就是为什么反诈系统宁可漏报也不能滥报</b>——把"宁可放过"与"精准打击"的取舍交给学生自己算出来。' },
        { q: '连续两轮判定：若一条短信被两个独立模型都标记，后验是多少？（考察"独立性"假设是否成立）',
          a: '若两模型条件独立，后验 $=0.005\\times 0.99^{2}/(0.005\\times 0.99^{2}+0.995\\times 0.01^{2})=$ <b>0.980100</b>；但真实反诈模型共用特征、<b>不独立</b>，实际增益远小于此——顺势引出模块三的"独立 $\\ne$ 不相关"。' }
      ],
      usage: '把"患病率"换成"诈骗占比"，在「全概率与贝叶斯」视图里拖动三个滑块，先猜后验再验证；重点体会：为什么模型上线前必须先看<b>基率</b>。',
      value: '技术向善、理性防诈；理解 AI 判定的概率本质，才能既不盲信也不否定技术。'
    },
    {
      id: 'c3', no: 3, title: '大模型"下一个词"是怎么抽出来的？',
      hot: '2026 主流解码机制', ai: 'LLM 采样',
      kp: ['1.2 概率的公理化', '2.4 离散型随机变量', '2.2 期望'],
      views: ['m1-freq', 'm2-distlib'],
      src: [
        ['模型每一步输出词表（十万量级 token）上的 logits，经 softmax 变成概率分布，再按概率随机抽样一个 token；同一问题答案不同，根源就在这一步。', 'https://gate.ai/zh/blog/how-llms-generate-text-tokens-probabilities-and-sampling-mechanisms'],
        ['采样温度与 top-p 的工程实践参数。', 'https://ossaihub.com/learn/ai-beginner/b-14-sampling-temperature'],
        ['Temperature (LLM) 技术综述。', 'https://systems-analysis.ru/eng/Temperature_(LLM)']
      ],
      story: '同一个问题问大模型十次，答案常常不同。许多人以为这是"不确定"或"有 bug"——其实这是<b>设计</b>：模型每一步都从一个概率分布里<b>抽一个词</b>。把 6 个候选词的 logits 变成概率分布，就是一次最标准的"离散型随机变量的分布律"。',
      live() {
        const p = CASECALC.softmax(1.0);
        const pp = p.find(([k]) => k === 'purple')[1];
        const rows = p.map(([k, v]) => `<tr><td>${k}</td><td class="num">${v.toFixed(6)}</td></tr>`).join('');
        return `<div class="cap">实时计算（$T=1.0$，logits：blue$3.0/$clear$1.6/$dark$1.2/$grey$0.4/$falling$-0.2/$purple$-0.6$）</div>
          <table class="report"><tr><th>候选词</th><th>概率</th></tr>${rows}
          <tr><td><b>合计（归一性）</b></td><td class="num"><b>${p.reduce((a, [, v]) => a + v, 0).toFixed(6)}</b></td></tr></table>
          <p>连续生成 5 个 token 至少出现一次 purple：$1-(1-$ ${pp.toFixed(6)})⁵ = <b>${CASECALC.atLeastOnce(pp, 5).toFixed(6)}</b>（若用四舍五入的 0.0176 则为 0.084956）。</p>`;
      },
      tasks: [
        { q: '给定 6 个候选词及其 logits：blue 3.0、clear 1.6、dark 1.2、grey 0.4、falling$-0.2$、purple$-0.6$。写出 $T=1$ 时的概率分布并验证归一。',
          a: 'blue$0.6434/$clear$0.1587/$dark$0.1064/$grey$0.0478/$falling$0.0262/$purple 0.0176，<b>和为 1</b>（softmax：$p^{i}=e^{z^{i}/T}/\\Sigma e^{z^{j}/T}$）。' },
        { q: '若模型连续生成 5 个 token，每个 token 独立按上述分布抽取，问"5 个词里至少出现一次 purple"的概率？',
          a: '$1-(1-p)^{5}=$ <b>0.084863</b>（p 取精确值 0.017580；若用四舍五入的 0.0176 则为 0.084956）。<b>小概率事件在长序列里几乎必然发生</b>——这就是"AI 为什么会突然胡说八道"的概率解释，也是"单步 1.76% 的离谱率"与"整段回答的离谱率"之间的巨大落差。' },
        { q: '期望视角：若把"生成一个 token"看作一次随机试验，写出 token 序号的分布律并求期望。',
          a: '把词表编号为 $1\\dots V$，分布律就是上面的 $p^{i}$，期望 $E=\\Sigma i\\cdot p^{i}$。<b>核心观念：模型输出是随机变量</b>，因此才有"温度""top-p"这些控制随机性的旋钮。' }
      ],
      usage: '用自己的大模型把同一个提示词跑 10 次，记录答案差异；再回到分布律解释为什么会这样；有余力可用网站或 R 复现一次抽样实验。',
      value: '理解 AI 的"随机性"不是 bug 而是设计；学会用概率眼光看待生成内容，不神化也不妖魔化。'
    }
  ],

  /* ---------------- 模块二 ---------------- */
  m2: [
    {
      id: 'c4', no: 4, title: '采样温度与 top-p：把概率分布"调尖"或"摊平"',
      hot: '2026 实践参数', ai: 'LLM 解码',
      kp: ['2.1 分布函数与分布律', '2.2 期望与方差', '2.6 其他特征数'],
      views: ['m2-distlib', 'm2-dflab'],
      src: [
        ['核心理论：Holtzman et al., <i>The Curious Case of Neural Text Degeneration</i>（nucleus sampling，arXiv:1904.09751）。', 'https://arxiv.org/abs/1904.09751'],
        ['工业实践参数：字段抽取/代码生成 $T\\approx 0-0.3$，创意写作 $T\\approx 0.8-1.0$。', 'https://ossaihub.com/learn/ai-beginner/b-14-sampling-temperature']
      ],
      story: '用过大模型的人都知道"温度"这个参数。温度调低，输出变得保守、可复现；调高，输出更有创意也更易跑偏。<b>温度不是玄学</b>：它就是分布律的一个形状参数——调低温度让分布"变尖"（方差变小），调高让它"摊平"（熵变大）。',
      live() {
        const Ts = [0.5, 1.0, 1.5];
        const tabs = Ts.map(T => CASECALC.softmax(T));
        const head = `<tr><th>温度 T</th>${tabs[0].map(([k]) => `<th>${k}</th>`).join('')}<th>熵（bits）</th></tr>`;
        const rows = Ts.map((T, i) => `<tr><td class="num">${T.toFixed(1)}</td>${tabs[i].map(([, v]) => `<td class="num">${v.toFixed(4)}</td>`).join('')}<td class="num"><b>${CASECALC.entropyBits(tabs[i].map(([, v]) => v)).toFixed(4)}</b></td></tr>`).join('');
        const tp = CASECALC.topP(tabs[1], 0.9);
        return `<div class="cap">实时计算（同一组 logits，不同温度）</div>
          <table class="report">${head}${rows}</table>
          <p>$top-p=0.9$（$T=1.0$）：按概率降序累加，保留 <b>${tp.keep.map(([k]) => k).join('、')}</b>，累积 ${tp.acc.toFixed(4)} ≥ 0.9，截掉 ${tp.cut} 个；重新归一化后 ` +
          tp.norm.map(([k, v]) => `${k} ${v.toFixed(4)}`).join(' / ') + '。</p>';
      },
      tasks: [
        { q: '温度从 1.0 降到 0.5，最可能词的概率与分布的熵如何变化？',
          a: '最可能词 blue 的概率从 <b>0.6434 升到 0.9124</b>，熵从 <b>1.6245 降到 0.5447 bits</b>$--$<b>"调温度"就是在调分布的集中程度</b>（方差/熵的单调变化）。' },
        { q: '$top-p=0.9$ 时保留哪些词？保留后概率如何变化？',
          a: '按概率降序累加，blue(0.6434) + clear(0.1587) + dark$(0.1064)\\approx$ <b>$0.9084 \\ge 0.9$</b>（四位小数相加为 0.9085），保留 3 个，其余 3 个被截断后<b>重新归一化</b>（blue 0.7082、clear 0.1747、dark 0.1171）。' },
        { q: '追问：$T\\to 0$ 时分布退化成什么？',
          a: '退化为<b>单点分布（$0-1$ 分布）</b>，即"贪心解码"，输出完全确定——这正好用上 2.4 节的 $0-1$ 分布。' },
        { q: '讨论题：$T=0$ 就一定可复现吗？',
          a: '实践中因浮点误差、并行归约顺序、稀有竞态，仍可能有极低概率差异——<b>"确定性"也是概率意义上的</b>。' }
      ],
      usage: '把表中的 6 个词概率看成一个分布律，在「常见分布库」里用滑块改变"温度"，观察形状如何连续形变；然后判断：发票字段抽取与营销文案各该用哪一档温度，并说出理由。',
      value: '技术参数不是玄学，背后是可计算的概率分布；"看数据说话"是工程伦理。'
    },
    {
      id: 'c5', no: 5, title: '扩散模型：从噪声里"捞"出图像',
      hot: '2026 MIT 专著在版', ai: '生成式 AI',
      kp: ['2.4 正态分布', '2.5 随机变量函数的分布', '3.5 条件分布'],
      views: ['m2-transform', 'm2-sampling'],
      src: [
        ['AWS《什么是扩散模型》：前向过程是马尔可夫链，逐步加高斯噪声直至纯噪声；反向过程学习条件分布 $p(x_{t-1}|x_t)$，训练目标是预测噪声的均方误差。', 'https://aws.amazon.com/cn/what-is/diffusion-model/'],
        ['百度智能云技术解析：$x_t=\\sqrt{1-\\beta_t}\\cdot x_{t-1}+\\sqrt{}\\beta_t\\cdot \\varepsilon_t$，$\\varepsilon_t$ ~ $N(0, 1)$，T 通常 $1000-4000$ 步。', 'https://cloud.baidu.com/article/6059526'],
        ['理论专著：Lai, Song, Kim, Mitsufuji, Ermon《The Principles of Diffusion Models》（arXiv v3，MIT Press 2027 出版，CVPR 2026 教程）。', 'https://the-principles-of-diffusion-models.github.io/']
      ],
      story: 'Midjourney、即梦、Stable Diffusion 都能"无中生有"画出一张图。它们的数学内核 surprisingly 简单：<b>先把图像一步步加高斯噪声直到变成纯噪声，再训练网络学会把噪声一步步还原成图像</b>。而"加噪"之所以可行，靠的是正态分布的独立可加性。',
      live() {
        const beta = 0.1;
        const tr = CASECALC.diffusion(beta, 3);
        return `<div class="cap">实时计算（β = ${beta}，$x_{0}$ ~ $N(0, 1)$，每步 $x_t=\\sqrt{1-\\beta}\\cdot x_{t-1}+\\sqrt{}\\beta\\cdot \\varepsilon_t$）</div>
          <table class="report"><tr><th>步数</th><th>$\\operatorname{Var}(x_t)$</th><th>说明</th></tr>
          ${tr.map((v, i) => `<tr><td class="num">t = ${i + 1}</td><td class="num"><b>${v.toFixed(10)}</b></td><td>(1−β)·Var(x_{t−1}) + β·Var(ε) = (1−β)·1 + β·1</td></tr>`).join('')}
          </table>
          <p>方差<b>恒为 1</b>：正态分布独立可加，且系数平方和 $(\\sqrt{1-\\beta})^{2}+(\\sqrt{}\\beta)^{2}=1-$— 这正是扩散模型能把任意数据逐步变成标准正态噪声的数学原因。</p>`;
      },
      tasks: [
        { q: '设 $x_{0}$ ~ $N(0, 1)$，每步 $x_t=\\sqrt{1-\\beta}\\cdot x_{t-1}+\\sqrt{}\\beta\\cdot \\varepsilon_t$，$\\varepsilon_t$ 独立服从 $N(0, 1)$。求 $x_{1}$、$x_{2}$ 的分布。',
          a: '$x_{1}$ ~ $N(0,(1-\\beta)+\\beta)=$ <b>$N(0, 1)$</b>；$x_{2}$ ~ <b>$N(0, 1)$</b>——方差"守恒"，这就是扩散模型能把数据逐步变成标准正态噪声的数学原因（<b>正态分布独立可加性</b>）。' },
        { q: '若步数 T 很大，x_T 的分布是什么？为什么"从纯噪声出发也能生成图像"？',
          a: '$x_T \\approx N(0, 1)$（与原始数据无关），反向过程学习的是<b>条件分布</b> $p(x_{t-1}|x_t)$；生成 = 在条件分布上逐步抽样。这把"随机变量函数的分布"与"条件分布"串成一条线。' },
        { q: '演示题：设 $\\beta=0.1$，用「抽样验证」固定种子抽 10000 个 $x_{1}$ 画直方图，验证与 $N(0, 1)$ 密度的拟合误差。',
          a: '网站会给出 K-S 距离等误差指标；样本量越大，直方图越贴合理论密度——但<b>永远有抽样误差</b>，这正是"实验频率 $\\ne$ 理论概率"的直观体验。' }
      ],
      usage: '先用任意文生图工具生成一张图，再问自己"它是从哪里来的"；回到正态可加性理解加噪与去噪；有余力可写 20 行代码验证加噪后方差守恒。',
      value: '从"加噪声"到"去噪声"的逆向思维，正是科学探索中"由现象到本质"的范式；AI 的创造力建立在严格的概率论之上。'
    },
    {
      id: 'c6', no: 6, title: 'AI 幻觉与"置信度校准"：模型知道自己不知道吗？',
      hot: '$2026-01$ 牛津、CVPR\'26', ai: '大模型可靠性',
      kp: ['1.4 条件概率与贝叶斯', '2.6 特征数', '4.3 大数定律'],
      views: ['m1-bayes', 'm2-moments2'],
      src: [
        ['$2026-01-04$ 牛津大学研究（腾讯新闻转载）：用多次回答的方差量化不确定性（"打十枪是否都中靶心"），并提出校准机制——AI 说"80% 把握"时实际只有 60% 正确，需建立映射把置信度校准到真实准确率。', 'https://news.qq.com/rain/a/20260104A02CFA00'],
        ['钛媒体《推翻主流治幻觉思路》：区分校准（整体自信水平与整体正确率匹配）与判别力（能否逐题区分对错）。文献中主流模型在知识问答上的判别力 AUROC 集中在 $0.70-0.85$；以 AUROC=0.71 模拟：基础错误率 25% $\\to$ 要压到 5%，必须拒答超过 52% 的正确问题；AUROC=0.85 时仍需放弃 28% 的正确回答。', 'https://www.tmtpost.com/8006642.html'],
        ['浙大 + 阿里 + 港城大 + 密歇根（CVPR 2026）：把图像从清晰加噪到不可辨认，准确率断崖下跌而置信度几乎不动（"感知钝化"），提出 CA-TTS 先校准置信度再分配算力，Math-Vision 准确率 23.0% $\\to 42.4$%。', 'https://thepaper.cn/newsDetail_forward_32811160'],
        ['arXiv:2604.00445（EMNLP 2026 Findings）：Truth AnChoring，把原始不确定性分数事后校准为"正确概率"；例如错误答案"氮气"的置信度从 0.890 降到 0.594。', 'https://www.alphaxiv.org/overview/2604.00445']
      ],
      story: '大模型会一本正经地胡说八道（幻觉）。更麻烦的是：<b>它说"我有 80% 把握"时，往往只有 60% 是对的</b>。这在概率论里是一个标准的校准问题——<b>置信度是一个待检验的概率断言</b>，而不是事实。',
      live() {
        const c = CASECALC.calibration(60, 100);
        return `<div class="cap">实时计算（模型对 100 道题都答"80% 把握"，实际答对 60 道）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>实际正确率的频率估计 $\\hat{p}$</td><td class="num"><b>${c.ph.toFixed(4)}</b>（$n=100$）</td></tr>
          <tr><td>Wilson 95% 置信区间</td><td class="num">[${c.ci[0].toFixed(6)}, ${c.ci[1].toFixed(6)}]</td></tr>
          <tr><td>是否包含 0.80</td><td>${c.ci[0] <= 0.8 && 0.8 <= c.ci[1] ? '包含' : '<b style="color:var(--warn)">不包含 → 判定过度自信，需要校准</b>'}</td></tr></table>`;
      },
      tasks: [
        { q: '校准的定义题：模型对 100 道题都答"我有 80% 把握"，实际答对 60 道。求"模型说 80% 时实际正确率"的频率估计及 95% 区间。',
          a: '$\\hat{p}=0.60$；Wilson 95% 区间 = <b>[0.502003, 0.690599]</b>，<b>不含 0.80</b> $\\to$ 判定"过度自信"，需要校准。这就是"频率与概率"的现代版：<b>置信度是一个待检验的概率断言</b>。' },
        { q: '条件概率题：设模型判别力有限，错误率 25%。若采用"低置信度就拒答"的策略，要让剩余回答的错误率降到 5%，代价是什么？',
          a: '（引用论文模拟）AUROC=0.71 时需拒答 <b>52%</b> 的正确问题；AUROC=0.85 时需拒答 <b>28%</b>。<b>降低错误率必然牺牲可用性</b>$--$"准确率—覆盖率"权衡曲线是一条真实存在的边界。' },
        { q: '方差量化不确定性：同一问题采样 10 次，答案一致性如何用方差刻画？',
          a: '答案分布的方差越小，一致性越高。但要注意：<b>方差小 $\\ne$ 正确</b>——模型可能一致地错。这就是为什么"校准"与"判别力"是两个不同维度。' }
      ],
      usage: '先猜"AI 说 80% 把握时，真实正确率是多少"（多数人会高估），再看实时面板的区间估计；然后自己设计一个 20 题的小测试，统计自己或某个模型的校准情况并画图。',
      value: '<b>诚实面对不确定性</b>是学术与工程伦理的底线；"知道自己不知道"比"从不出错"更专业。AI 如此，人亦如此。'
    },
    {
      id: 'c7', no: 7, title: 'AlphaFold 的 pLDDT：一个概率怎么当"可信度"用',
      hot: '2024 诺奖、2026 数据库', ai: 'AI for Science',
      kp: ['2.1 分布函数', '2.6 分位数与中位数', '2.2 期望'],
      views: ['m2-dflab', 'm2-moments2'],
      src: [
        ['2024 年诺贝尔化学奖授予蛋白质结构预测与设计（Hassabis、Jumper、Levitt）；AlphaFold3 引入扩散模型直接生成原子坐标，蛋白质-配体对接准确率 76.4%（提升 1.8 倍）。', 'https://cloud.kepuchina.cn/newSearch/imgText?id=7509438037387812864'],
        ['pLDDT 四档置信度：$\\ge 0.9$ 很高（深蓝）、$0.7-0.9$ 高（青）、$0.5-0.7$ 低（黄）、<0.5 很低（橙）；对许多模式生物，30%$-40$% 的氨基酸落在低/极低置信度。', 'https://www.biorxiv.org/content/10.64898/2025.12.19.695436.full.pdf'],
        ['截至 2026 年，AlphaFold 数据库含 2 亿+ 结构预测，覆盖 190 多国、约 330 万用户；字节跳动 $2026-02$ 开源 Protenix-v1 复现 AlphaFold3 核心能力。', 'https://alphafold.ebi.ac.uk/']
      ],
      story: 'AlphaFold 预测蛋白质结构时，会给<b>每一个氨基酸</b>打一个 $0-100$ 的置信度分数 pLDDT，并按四档染成深蓝/青/黄/橙。为什么不给一个"总准确率"就够了？因为<b>单一数字会掩盖异质性</b>——这正是分布比期望更重要的场景。',
      live() {
        const d = CASECALC.plddt();
        return `<div class="cap">实时计算（某蛋白 1000 个残基：很高 $420/$ 高 $260/$ 低 $170/$ 很低 150）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>$F(0.7)=P($pLDDT &lt; 0.7)</td><td class="num"><b>${d.F07.toFixed(4)}</b>（$=(170+150)/1000$）</td></tr>
          <tr><td>中位数（档内线性插值）</td><td class="num"><b>${d.median.toFixed(4)}</b>（落在"高"档内：0.42 &lt; 0.5 &lt; 0.68）</td></tr>
          <tr><td>高置信度占比 / 低置信度占比</td><td class="num">${d.pHigh.toFixed(2)} / ${d.pLow.toFixed(2)}</td></tr>
          <tr><td>$P($正确|高置信)（高置信 95% 正确、低置信 40% 正确）</td><td class="num"><b>${d.pCorrectGivenHigh.toFixed(6)}</b>（整体正确率 ${d.overall.toFixed(2)}）</td></tr></table>`;
      },
      tasks: [
        { q: '某蛋白 1000 个残基的 pLDDT 分布：很高 420、高 260、低 170、很低 150。求"置信度低于 0.7"的残基占比与对应的分布函数值。',
          a: '$P($pLDDT < 0.7) = (170+150)/1000 = <b>0.32</b>，即 $F(0.7)=0.32$；中位数落在"高"档内（$F(0.7)=0.32$ < 0.5 < F(0.9)=0.58），档内线性插值<b>中位数 $\\approx 0.8385$</b>。' },
        { q: '若实验验证"高置信度残基 95% 正确、低置信度 40% 正确"（高置信度 = 很高+高两档，占 0.68），求某残基被判为高置信度时确实正确的概率。',
          a: '$P($正确|高置信$)=0.68\\times 0.95/(0.68\\times 0.95+0.32\\times 0.40)=$ <b>0.834625</b>（整体正确率 0.774）。<b>置信度是条件概率的载体</b>——与案例 2 的贝叶斯逻辑完全一致。（案例库文档早期记为 $0.817722/0.79$，属笔误，以实算为准。）' },
        { q: '讨论：为什么 AlphaFold 要给出逐残基的置信度而不是一个总准确率？',
          a: '结构生物学需要知道"哪一段可信"；<b>单一数字会掩盖异质性</b>，这正是分布（而非期望）更重要的场景。' }
      ],
      usage: '找一张 AlphaFold 彩色结构图（深蓝/青/黄/橙），先问"颜色代表什么"；再把 pLDDT 四档当作一个离散分布，计算各阶矩与变异系数。',
      value: 'AI 首次登上诺贝尔科学奖领奖台；中国团队（南开 D-I-TASSER、字节 Protenix）在同一赛道做出贡献——<b>科学无国界，但创新有祖国</b>。'
    }
  ],

  /* ---------------- 模块三 ---------------- */
  m3: [
    {
      id: 'c8', no: 8, title: '词向量与特征相关性：协方差在神经网络里逐层传播',
      hot: '2026 教材级结论', ai: '深度学习',
      kp: ['3.1 联合分布', '3.4 协方差与相关系数', '2.4 正态分布'],
      views: ['m3-jointc', 'm3-numeric3'],
      src: [
        ['玻尔科学百科《随机变量及其性质》：神经元预激活 $z_i=\\Sigma w_ij a_j$ 是大量随机项的加权和，宽度 n 很大时近似高斯；要保持信号方差逐层不变，需 $\\operatorname{Var}(w)\\propto 1/n$（ReLU 激活时 $\\sigma^{2}=2/n$）——这正是 Xavier / He 初始化的原理。', 'https://www.bohrium.com/sciencepedia/feynman/deep_learning_undergraduate-random_variables_and_their_properties']
      ],
      story: '深度学习里有个"玄学"问题：权重初始化为什么这么讲究？答案完全是<b>方差传播的算术题</b>：一层的输出是大量随机项的加权和，权重方差设错，信号方差就会逐层爆炸或消失。',
      live() {
        const n = 512, he = CASECALC.heInit(n), bad = CASECALC.propVar(n, 0.5 * 0.5);
        return `<div class="cap">实时计算（n = ${n} 个输入，输入方差 1，ReLU 激活）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>He 初始化 $\\operatorname{Var}(w)=2/n$</td><td class="num"><b>${he.var.toFixed(6)}</b></td></tr>
          <tr><td>对应标准差 $\\sigma_w=\\sqrt{2/n}$</td><td class="num"><b>${he.sd.toFixed(6)}</b></td></tr>
          <tr><td>误设 $\\sigma_w=0.5$ 时的输出方差 $n\\cdot \\operatorname{Var}(w)\\cdot \\operatorname{Var}(a)$</td><td class="num"><b style="color:var(--warn)">${bad.toFixed(0)}</b>（标准差 ${Math.sqrt(bad).toFixed(4)}）</td></tr></table>
          <p>即：把 $\\sigma_w$ 误设大 8 倍，输出方差就放大约 ${(bad / 1).toFixed(0)} 倍——深层网络梯度爆炸。<b>"初始化"不是玄学，而是协方差传播的算术题。</b></p>`;
      },
      tasks: [
        { q: '设某层有 $n=512$ 个输入，权重独立同分布、输入与权重独立，输入方差为 1。要使输出方差仍为 1，求权重方差与标准差（ReLU 激活，He 初始化）。',
          a: '$\\operatorname{Var}(w)=2/n=$ <b>0.003906</b>，$\\sigma_w=\\sqrt{2/512}=$ <b>0.062500</b>。' },
        { q: '若把权重标准差误设为 0.5，输出方差会变成多少？',
          a: '$\\operatorname{Var}(z)=n\\cdot \\operatorname{Var}(w)\\cdot \\operatorname{Var}(a)=512 \\times 0.25 \\times 1=$ <b>128</b> $\\to$ 标准差 11.3137，<b>信号方差爆炸 128 倍</b>，深层网络梯度爆炸。' },
        { q: '相关性追问：若相邻两层权重存在正相关 $\\rho>0$，$\\operatorname{Var}(z)$ 如何变化？',
          a: '$\\operatorname{Var}(\\sum w^{i}a^{i})$ 中出现交叉项 $2\\sum_{i\\lt j}\\operatorname{Cov}(w_{i}a_{i}, w_{j}a_{j}) > 0$，<b>方差被放大</b>——这解释了"独立同分布假设"为什么在真实网络里只是近似（顺势铺垫案例 9）。' }
      ],
      usage: '在「协方差与条件期望」视图里拖动 $\\rho$ 从 $-1$ 到 1，观察椭圆的倾斜与收缩；再回到方差传播公式，理解为什么初始化不当会让深层网络梯度爆炸。',
      value: '深度学习的"炼丹"背后是严格的数学；<b>把经验调参还原为原理计算</b>是工科学生的核心素养。'
    },
    {
      id: 'c9', no: 9, title: '"不相关 $\\ne$ 独立"：AI 里的经典陷阱',
      hot: '长期有效', ai: '特征工程',
      kp: ['3.2 边际分布与独立性', '3.4 相关系数'],
      views: ['m3-indep3d', 'm3-numeric3'],
      src: [
        ['经典反例（网站内置）；教学价值在于它是特征工程与因果推断的高频错误。', null]
      ],
      story: '做特征筛选时，很多人直接"相关系数 < 0.05 就丢掉"。这个做法会丢掉所有<b>非线性依赖</b>。经典反例：X ~ $U(-1, 1)$，$Y=X^{2}--$<b>$\\operatorname{Cov}=0$、$\\rho=0$，但 Y 完全由 X 决定</b>，根本不独立。',
      live() {
        const p = CASECALC.parabola();
        return `<div class="cap">实时计算（X ~ $U(-1, 1)$，$Y=X^{2}$）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>$E[X]$、$E[X^{3}]$</td><td class="num">${p.EX.toFixed(4)}、${p.EX3.toFixed(4)}</td></tr>
          <tr><td>$\\operatorname{Cov}(X, Y)=E[X^{3}]-E[X]E[Y]$</td><td class="num"><b>${p.cov.toFixed(6)}</b></td></tr>
          <tr><td>$\\rho=\\operatorname{Cov}/(\\sigma_X \\sigma_Y)$</td><td class="num"><b>${p.rho.toFixed(6)}</b>（σ_X = ${p.sdX.toFixed(4)}，σ_Y = ${p.sdY.toFixed(4)}）</td></tr>
          <tr><td>是否独立</td><td><b style="color:var(--warn)">不独立</b>：给定 X，Y 的条件分布退化为单点</td></tr></table>
          <p>用「独立性判定」的差值图可见 $f(x, y)$ 与 $f_X(x)f_Y(y)$ 的差<b>不为零</b>——差恒为零才是独立的判据。</p>`;
      },
      tasks: [
        { q: '设 X ~ $U(-1, 1)$，$Y=X^{2}$。求 $\\operatorname{Cov}(X, Y)$ 与 $\\rho$，并判断是否独立。',
          a: '$E[XY]=E[X^{3}]=0$，$E[X]=0 \\to$ <b>$\\operatorname{Cov}=0$，$\\rho=0$</b>；但 Y 完全由 X 决定，<b>不独立</b>。用差值图可见 $f(x, y)$ 与 f_X f_Y 的差<b>不为零</b>。' },
        { q: '追问：若特征筛选只按"相关系数 < 0.05"剔除变量，会丢掉什么？',
          a: '会丢掉所有<b>非线性依赖</b>（如 $X^{2}$、|X|、周期性关系），模型性能受损。<b>"线性不相关"是比"独立"弱得多的条件</b>。' },
        { q: 'AI 情境题：某风控模型用"收入"与"消费金额"两个特征，$\\rho=0.02$ 就认为二者冗余，合理吗？',
          a: '不合理——收入与消费存在明显非线性/分段关系（低收入区几乎线性、高收入区饱和），<b>必须用差值图或互信息等工具检验独立性</b>。' }
      ],
      usage: '先用计算器算出 $\\rho$ 并断言"独立"，再打开独立性差值图验证自己的结论；思考：为什么这是数据分析中最常见的错误之一。',
      value: '<b>结论必须经得起检验</b>，不能被一个数字掩盖结构；这既是科学方法，也是数据伦理。'
    },
    {
      id: 'c10', no: 10, title: '条件期望就是回归：推荐与预测的共同内核',
      hot: '长期有效', ai: '机器学习',
      kp: ['3.5 条件分布与条件期望'],
      views: ['m3-numeric3'],
      src: [
        ['长期有效；与机器学习的连接点：最小二乘回归 = 条件期望的投影。', null]
      ],
      story: '推荐系统预测"这个用户会看多久"、风控预测"这个人会不会违约"——它们在数学上是同一件事：<b>求条件期望 $E[Y|X=x]$</b>。回归不是拟合一条线的技巧，而是条件期望的直观形态。',
      live() {
        const rows = [-1, -0.5, 0, 0.5, 0.9].map(r => {
          const b = CASECALC.regSlope(r, 1, 1);
          return `<tr><td class="num">${r.toFixed(1)}</td><td class="num">${b.toFixed(4)}</td><td class="num">${(0 + b * 1).toFixed(4)}</td></tr>`;
        }).join('');
        return `<div class="cap">实时计算（二维正态，$\\mu_X=\\mu_Y=0$，$\\sigma_X=\\sigma_Y=1$，$E[Y|X=x]=\\rho\\cdot x$）</div>
          <table class="report"><tr><th>$\\rho$</th><th>回归线斜率 $\\rho \\sigma_Y/\\sigma_X$</th><th>$x=1$ 处的条件期望</th></tr>${rows}</table>
          <p>$\\rho=0$ 时斜率为 0、条件期望恒为 $\\mu_Y--$<b>独立时条件期望是常数</b>，这是"独立 $\\Rightarrow$ 不相关"在条件期望层面的体现。可在「协方差与条件期望」视图拖动 $\\rho$ 观察回归线与散点云同步变化。</p>`;
      },
      tasks: [
        { q: '设 (X,Y) 服从二维正态，$E[Y|X=x]=\\mu_Y+\\rho\\cdot(\\sigma_Y/\\sigma_X)(x-\\mu_X)$。拖动 $\\rho$，观察回归线斜率与散点云。',
          a: '回归线<b>恒为直线</b>（正态情形）；$\\rho=0$ 时斜率为 0（条件期望恒为 $\\mu_Y$）——<b>独立时条件期望是常数</b>。' },
        { q: '情境题：某短视频平台想预测"用户观看时长 Y"，已知用户年龄 X。条件期望 $E[Y|X=x]$ 与"最可能观看时长"（条件众数）是否相同？',
          a: '一般不同。<b>条件期望是最小均方误差预测</b>（对应最小二乘），条件众数是最可能值——分布不对称时二者差异明显。这解释了"回归预测的是平均而非典型"。' },
        { q: '重要概念题：为什么说"条件期望 $E[Y|X]$ 本身是随机变量"？',
          a: '因为它是 X 的函数，X 随机则 $E[Y|X]$ 随机；其期望 $E[E[Y|X]]=E[Y]$（<b>全期望公式</b>），方差 $\\operatorname{Var}(Y)=E[\\operatorname{Var}(Y|X)]+\\operatorname{Var}(E[Y|X])$（<b>全方差公式</b>，方差分解）。这两条是推荐系统"用户分群"与"不确定性分解"的数学基础。' }
      ],
      usage: '把「协方差与条件期望」的回归曲线与"用户画像"类比；然后用全方差公式分解"观看时长"的方差来源（年龄可解释部分 vs 剩余随机部分）。',
      value: '数据驱动决策的边界——<b>回归只给出条件平均，不给出个体命运</b>，避免"算法决定论"。'
    }
  ],

  /* ---------------- 模块四 ---------------- */
  m4: [
    {
      id: 'c11', no: 11, title: '自动驾驶事故率：2.71 亿英里的统计证据（重点案例）',
      hot: '$2026-09$Waymo 报告', ai: '自动驾驶',
      kp: ['4.3 大数定律', '2.4 泊松分布', '4.4 中心极限定理', '假设检验与置信区间'],
      views: ['m4-lln', 'm2-distlib', 'm4-clt'],
      src: [
        ['Waymo$2026-09-23$ 安全报告：截至 2026 年 6 月累计 2.713 亿英里全无人里程；与同区域同期人类驾驶员相比，重伤及以上事故减少 95%，致伤事故减少 82%，累计避免 841 起致伤事故；涉及行人 $-93$%、骑行者 $-86$%、摩托车 $-82$%；每周行驶超 400 万英里。', 'https://aiproducthub.cn/newsflash/waymo-discloses-271-million-miles-serious-crashes-down-95-percent'],
        ['Waymo 官方 $2026-06-24$ 博文（覆盖至 $2026-03$ 的 2.2 亿英里）：94% 更少重伤/致命事故、82% 更少安全气囊触发、82% 更少致伤事故；亚特兰大 540 万英里零重伤事故。', 'https://waymo.com/blog/shorts/safetydata-june26'],
        ['第三方独立评估（IIHS，$2026-07$）：警方立案标准下，Waymo 事故涉入率比人类低 68%、致伤事故率低 81%。', 'https://www.sgpjbg.com.cn/searchtag/27236551.html'],
        ['每百万英里致伤事故率（IPMM）：Waymo 0.41 vs 人类 2.78；重伤 0.01 vs 0.21；安全气囊 0.29 vs 1.61。', 'https://axis-intelligence.com/wp-content/dashboard/waymo-statistics-dashboard.html'],
        ['中国首部 $L3/L4$ 强制性国家标准 $GB 44721-2026$ 落地，从"测试了多少英里"转向"安全是如何被论证的"。', null]
      ],
      story: '"自动驾驶比人安全多少？"$--$Waymo 说 82%，IIHS 独立评估说 68%。<b>两个数字都对，只是口径不同</b>。本案例用泊松分布、大数定律与假设检验，把"更安全"这三个字算成可复核的统计结论。',
      live() {
        const w = CASECALC.waymo();
        return `<div class="cap">实时计算（每百万英里致伤事故率：Waymo$0.41/$ 人类 2.78；里程 271.3 百万英里）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>$P(100$ 万英里零事故)：Waymo / 人类</td><td class="num"><b>${w.zeroW.toFixed(6)}</b> / <b>${w.zeroH.toFixed(6)}</b>（相差 ${(w.zeroW / w.zeroH).toFixed(2)} 倍）</td></tr>
          <tr><td>人类期望致伤事故数（泊松）</td><td class="num">${w.expH.toFixed(1)} $\\pm$ ${w.sd.toFixed(2)} 起</td></tr>
          <tr><td>Waymo 实际事故数</td><td class="num">${w.obsW.toFixed(1)} 起</td></tr>
          <tr><td>z 统计量 / 双侧 p</td><td class="num"><b>${w.z.toFixed(2)}</b> / ≈ 10<sup>${CASECALC.log10PTwo(w.z).toFixed(1)}</sup></td></tr>
          <tr><td>Waymo 事故数 95% 区间</td><td class="num">[${w.countCI[0].toFixed(1)}, ${w.countCI[1].toFixed(1)}] 起</td></tr>
          <tr><td>对应每百万英里事故率 95% 区间</td><td class="num">[${w.rateCI[0].toFixed(3)}, ${w.rateCI[1].toFixed(3)}]</td></tr>
          <tr><td>事故率降幅（按 IPMM$0.41/2.78$ 直接计算）</td><td class="num">${(w.reduceRaw * 100).toFixed(2)}%</td></tr>
          <tr><td>人类基准按漏报 $1/3$ 校正后（基准 ${w.base2.toFixed(3)}）</td><td class="num"><b style="color:var(--warn)">${(w.reduceAdj * 100).toFixed(2)}%</b></td></tr>
          <tr><td>外部口径（不参与计算，仅并列）</td><td>Waymo 自报致伤事故 $-82$%、重伤 $-95$%；IIHS 独立评估涉入率 $-68$%、致伤 $-81$%</td></tr></table>`;
      },
      tasks: [
        { q: '泊松视角：把"每百万英里发生一起致伤事故"视为泊松过程，Waymo $\\lambda = 0.41$，人类 $\\lambda = 2.78$。求各自"跑 100 万英里零事故"的概率。',
          a: 'Waymo <b>0.663650</b>，人类 <b>0.062039</b>。<b>相差约 10.7 倍</b>——这不是"感觉更安全"，是可计算的概率差距。' },
        { q: '大样本检验：人类跑 2.713 亿英里，期望致伤事故 754.2 起（泊松标准差 27.46）；Waymo 实际约 111.2 起。这个差距是随机波动吗？',
          a: '$z=(111.2-754.2)/27.46=$ <b>$-23.41$</b>，双侧 p < 10⁻¹⁰⁰，<b>极显著</b>。这就是"大数定律让小概率差异变得可信"的现实版：里程足够大，差异才具备统计效力。' },
        { q: '置信区间：Waymo 事故数的 95% 区间与对应事故率区间是多少？',
          a: '事故数 $\\approx$ <b>[90.6, 131.9] 起</b>，对应每百万英里事故率 <b>[0.334, 0.486]</b>，完全落在人类 2.78 之下。' },
        { q: '口径讨论题（本案例的教学高潮）：Waymo 自报降幅 82%，IIHS 独立评估 68%——为什么不一样？',
          a: '警方数据库对人类事故存在漏报（估计漏报约 <b>$1/3$ 致伤事故</b>、高达 60% 的仅财产损失事故）。若把人类基准按漏报 $1/3$ 校正，基准升为 $2.78/(2/3)=$ <b>4.170</b>，降幅变为 <b>90.17%</b>；而按 IPMM$0.41/2.78$ 直接计算为 85.25%，Waymo 自报口径为 82%、IIHS 独立评估为 68%。<b>结论：口径与基准的选择会改变结论的大小。"更安全"必须说清"和谁比、按什么口径比"。</b>' },
        { q: '思辨题：均值意义上的"更安全"能否替代个体场景中的"足够安全"？',
          a: '不能——剩余风险论证（SOTIF / ISO 21448、UL 4600、$GB 44721-2026$）关注的是<b>长尾场景</b>。这引出"厚尾分布"与"期望的局限"，与「中心极限定理」视图的厚尾总体选项呼应。' }
      ],
      usage: '先猜"自动驾驶比人安全多少"，再逐题实算；最后回到三个口径（自报 82%、IIHS 68%、漏报校正 90.17%）——用数据支撑你的判断，而不是凭感觉。',
      value: '<b>用数据说话、用口径讲理</b>；技术进步的评价需要统计学素养；自动驾驶关乎生命，统计结论必须可复核（Waymo 公开方法学与数据集）。',
      honest: 'Waymo 与 IIHS 口径不同、人类基准存在漏报，课上必须并列呈现两组数字并说明差异来源，<b>不得只引用单一数字下结论</b>。'
    },
    {
      id: 'c12', no: 12, title: '中心极限定理在深度学习里"隐形工作"',
      hot: '2026 教学共识', ai: '权重初始化 / BatchNorm',
      kp: ['4.4 中心极限定理', '4.3 大数定律', '2.2 期望与方差'],
      views: ['m4-clt'],
      src: [
        ['玻尔科学百科（同案例 8）：方差传播与初始化的概率依据。', 'https://www.bohrium.com/sciencepedia/feynman/deep_learning_undergraduate-random_variables_and_their_properties'],
        ['中国大学 MOOC 论坛《中心极限定理在人工智能中有哪些核心应用》（$2025-12$）：CLT 为模型评估提供置信区间与假设检验基础、支撑 Xavier 初始化的方差控制、保证高斯先验假设的稳健性。', 'https://www.icourse163.org/forum/1001974001/topic-1341428325.htm']
      ],
      story: 'BatchNorm 为什么"用小批量统计量替代全局统计量"是合法的？为什么 batch 太小时效果会变差？为什么"$n=30$ 就够用"？答案都在中心极限定理里——<b>它每天在深度学习里隐形地工作</b>。',
      live() {
        const ms = [16, 64, 256];
        const rows = ms.map(m => `<tr><td class="num">m = ${m}</td><td class="num">${CASECALC.batchnorm(m).toFixed(6)}</td></tr>`).join('');
        const ns = [1, 2, 5, 30, 100];
        const shape = ns.map(n => { const s = CASECALC.cltShape(n); return `<tr><td class="num">n = ${n}</td><td class="num">${s.skew.toFixed(4)}</td><td class="num">${s.kurt.toFixed(4)}</td></tr>`; }).join('');
        return `<div class="cap">实时计算</div>
          <table class="report"><tr><th colspan="2">① BatchNorm：$P(|X$̄ $-\\mu| \\le 0.25\\sigma)=2\\Phi(0.25\\sqrt{}m)-1$</th></tr>${rows}</table>
          <table class="report"><tr><th colspan="3">② CLT 形状预言（总体 $Exp(\\lambda=1)$：偏度 2、峰度 9）</th></tr>
          <tr><th>样本量</th><th>样本均值的偏度 $2/\\sqrt{}n$</th><th>峰度 $3+6/n$</th></tr>${shape}</table>`;
      },
      tasks: [
        { q: 'BatchNorm 的概率依据：小批量均值 X̄ 是 m 个独立激活的平均，$\\sigma$ 已知。求 $P(|X$̄ $-\\mu| \\le 0.25\\sigma)$。',
          a: '$2\\Phi(0.25\\sqrt{}m)-1$。$m=16 \\to$ <b>0.682689</b>；$m=64 \\to$ <b>0.954500</b>；$m=256 \\to$ <b>0.999937</b>。<b>批量越大，批量均值越稳</b>——这正是 BatchNorm 的合法性来源，也是"为什么 batch 太小时 BN 效果差"的答案。' },
        { q: 'CLT 的形状预言：总体为 $Exp(\\lambda=1)$（偏度 2、峰度 9），样本均值随 n 的偏度与峰度如何变化？',
          a: '$n=1$：$2.0000/9.0000$；$n=2$：$1.4142/6.0000$；$n=5$：$0.8944/4.2000$；$n=30$：$0.3651/3.2000$；$n=100$：<b>$0.2000/3.0600$</b>。偏度以 $2/\\sqrt{}n$、峰度以 $3+6/n$ 的速度向 0 与 3 收敛——<b>"$n=30$ 就够用"的量化依据</b>。' },
        { q: '初始化（承案例 8）：He 初始化 $\\sigma=\\sqrt{2/n}$ 的目标是什么？',
          a: '目标是让<b>方差逐层不变</b>，本质是"控制 CLT 极限中的尺度因子"。' }
      ],
      usage: '在「中心极限定理」视图里把总体从"均匀"切到"指数"再到"厚尾（帕累托）"，记录偏度与峰度读数，归纳"为什么厚尾时 n 要更大"。',
      value: '<b>"由现象到本质"</b>$--CLT$ 揭示"大量微小独立因素叠加必趋于正态"，这是从经验到规律的思维跃迁。'
    },
    {
      id: 'c13', no: 13, title: 'A/B 测试：大厂每天在用的假设检验',
      hot: '2026 实践', ai: '模型评测',
      kp: ['$4.3/4.4$ 中心极限定理', '2.4 二项分布', '假设检验'],
      views: ['m4-clt', 'm4-binomclt'],
      src: [
        ['CLT 在 AI 中的应用综述（同案例 12）；A/B 测试是模型上线、推荐策略迭代的标准流程。', 'https://www.icourse163.org/forum/1001974001/topic-1341428325.htm']
      ],
      story: '推荐策略改了一版，点击率从 10.0% 变成 10.6%——上线吗？<b>不靠感觉，靠检验</b>：样本量够不够、差异是不是随机波动、连续性修正要不要加，都是概率论要回答的问题。',
      live() {
        const a1 = CASECALC.abtest(20000, 0.100, 20000, 0.106);
        const a2 = CASECALC.abtest(2000, 0.100, 2000, 0.106);
        const b = CASECALC.binomApprox(100, 0.3, 25);
        return `<div class="cap">实时计算</div>
          <table class="report"><tr><th>方案</th><th>SE</th><th>z</th><th>单侧 p</th><th>结论（$\\alpha=0.05$）</th></tr>
          <tr><td>$n=20000/$ 组</td><td class="num">${a1.se.toFixed(6)}</td><td class="num">${a1.z.toFixed(4)}</td><td class="num">${a1.p.toFixed(6)}</td><td>${a1.p < 0.05 ? '<b style="color:#7BE58A">显著</b>' : '不显著'}</td></tr>
          <tr><td>$n=2000/$ 组</td><td class="num">${a2.se.toFixed(6)}</td><td class="num">${a2.z.toFixed(4)}</td><td class="num">${a2.p.toFixed(6)}</td><td>${a2.p < 0.05 ? '显著' : '<b style="color:var(--warn)">不显著</b>'}</td></tr>
          <tr><td colspan="5">80% 功效下稳定检出 6% 相对提升，每组约需 <b>${a1.need}</b> 个样本</td></tr></table>
          <table class="report"><tr><th colspan="3">连续性修正：X ~ $B(100, 0.3)$，求 $P(X \\le 25)$</th></tr>
          <tr><th>精确值</th><th>连续性修正近似</th><th>未修正</th></tr>
          <tr><td class="num">${b.exact.toFixed(6)}</td><td class="num">${b.cont.toFixed(6)}</td><td class="num">${b.raw.toFixed(6)}</td></tr>
          <tr><td colspan="3">修正把误差从 ${(Math.abs(b.raw - b.exact) * 100).toFixed(2)} 个百分点降到 ${(Math.abs(b.cont - b.exact) * 100).toFixed(4)} 个百分点</td></tr></table>`;
      },
      tasks: [
        { q: '某推荐策略 A（对照）点击率 10.0%（$n=20000$），策略 B 点击率 10.6%（$n=20000$）。问 B 是否显著优于 A？',
          a: '合并比例 $\\hat{p}=0.1030$，$SE=\\sqrt{\\hat{p}(1-\\hat{p})(1/n_{1}+1/n_{2})}=$ <b>0.003040</b>；$z=$ <b>1.9740</b>，单侧 $p=$ <b>0.024194</b> < 0.05 → <b>显著</b>（但相对提升仅 6%，实际收益需结合成本判断）。' },
        { q: '追问：若样本量只有 2000，结论会变吗？',
          a: '$SE=$ <b>0.009612</b>，$z=$ <b>0.6242</b>，单侧 $p=$ <b>0.266242</b> $\\to$ <b>不显著</b>。<b>样本量决定检验功效</b>——与案例 1 的"约 4869 抽"同一道理。（补充：$\\alpha=0.05$、功效 80% 下稳定检出 6% 相对提升，每组约需 <b>40286</b> 个样本。）' },
        { q: '连续性修正：某次实验观测到 $X \\le 25$（X ~ $B(100, 0.3)$），用正态近似求概率并比较是否修正。',
          a: '精确 <b>0.163130</b>，连续性修正近似 <b>0.163055</b>，未修正 <b>0.137617</b>。<b>修正把误差从 2.55 个百分点降到 0.0075 个百分点</b>——一个"0.5"的细节决定了近似是否可用。' }
      ],
      usage: '用「二项正态近似」视图对比连续性修正前后的差别；然后自己设计一个检验方案（含样本量估算）来评价某项产品改动。',
      value: '<b>不靠感觉做决策</b>；统计显著 $\\ne$ 业务显著；诚实报告置信区间与功效，是数据从业者的职业底线。'
    },
    {
      id: 'c14', no: 14, title: '蒙特卡洛：从 AlphaGo 到 AI 编程',
      hot: '长期有效', ai: '强化学习 / 代码生成',
      kp: ['4.3 大数定律', '1.3 几何概型', '随机模拟'],
      views: ['m1-cg', 'm4-wlln'],
      src: [
        ['AlphaGo 的蒙特卡洛树搜索（MCTS）是概率模拟的经典应用；2025 年南开大学 D-I-TASSER 整合深度学习与蒙特卡洛模拟，把多结构域预测精度提升 2.8%；AlphaFold3 亦使用扩散式采样。', null]
      ],
      story: 'AlphaGo 下围棋时并不"算到底"，而是<b>大量随机模拟对局到终局，用胜率估计局面好坏</b>——这就是蒙特卡洛。它通用性极强，但收敛速度只有 $n^{-1/2}$，这是它最大的局限。',
      live() {
        const m = CASECALC.montecarlo(1e4, 1e-4);
        return `<div class="cap">实时计算（单位正方形投点估 $\\pi$，$p=\\pi/4$）</div>
          <table class="report"><tr><th>量</th><th>数值</th></tr>
          <tr><td>$n=10^{4}$ 时频率的 95% 波动带半宽</td><td class="num">$\\pm$${m.half.toFixed(6)}（对 $\\pi$ 的误差约 $\\pm$${m.piErr.toFixed(4)}）</td></tr>
          <tr><td>要使 $\\pi$ 的估计误差 &$lt; 10^{-4}$ 所需点数</td><td class="num"><b>${m.need.toExponential(3)}</b>（约 ${(m.need / 1e8).toFixed(2)} 亿）</td></tr>
          <tr><td>自适应 Simpson 求 $4\\int_{0}^{1}\\sqrt{1-x^{2}}\\mathrm{d}x$</td><td class="num"><b>${m.pi.toFixed(12)}</b>（仅几十次函数求值）</td></tr></table>
          <p><b>蒙特卡洛的收敛速度只有 $n^{-1/2}$</b>——要精度提高 10 倍，样本量要增加 100 倍。</p>`;
      },
      tasks: [
        { q: '用投点法求圆面积：单位正方形内投 n 点，命中四分之一圆的比例 $f_n \\to \\pi/4$。求 $n=10^{4}$ 时频率的 95% 波动带半宽。',
          a: '$p=\\pi/4 \\approx 0.785398$，$q \\approx 0.214602$，$\\pm 1.96\\sqrt{pq/n}=$ <b>$\\pm 0.008047$</b>（对 $\\pi$ 的误差约为其 4 倍，即 $\\pm 0.032$）。<b>要使 $\\pi$ 的估计误差小于 $10^{-4}$，至少需要 $n \\approx 1.04\\times 10^{9}$ 个点</b>。' },
        { q: '对比：用确定性数值积分（自适应 Simpson）算同一面积，精度如何？为什么 AlphaGo 仍要用蒙特卡洛？',
          a: '自适应 Simpson 仅需几十次函数求值即可达 $10^{-12}$ 精度（$4\\int_{0}^{1}\\sqrt{1-x^{2}}\\mathrm{d}x=$ <b>3.141592653589</b>）。AlphaGo 仍用蒙特卡洛，是因为围棋状态空间<b>无法解析求值</b>，只能抽样评估——<b>随机模拟的通用性 vs 收敛速度慢</b>的取舍。' },
        { q: '依概率收敛演示：在「依概率收敛」视图中观察 16 条独立路径 $+\\varepsilon$ 带。',
          a: '观察"落入带内的路径比例随 n 增大趋近 1"——这就是依概率收敛的直观含义：<b>不是每条路径都收敛，而是偏离的路径比例越来越小</b>。' }
      ],
      usage: '先手算或用小样本估一次 $\\pi$（体验噪声），再看网站 $n=10^{5}$ 的收敛；思考：什么情况下蒙特卡洛不可替代。',
      value: '<b>"由现象到本质"的另一条路径——用大量随机试验逼近确定规律</b>，这既是科学方法，也是 AI 探索未知的勇气（探索精神）。'
    }
  ]
};

/* ======================= 三、视图注册 ======================= */
(function registerCaseViews() {
  const CHNO = { m1: '一', m2: '二', m3: '三', m4: '四' };
  const MODNAME = {
    m1: '随机事件与概率', m2: '随机变量及其分布',
    m3: '多维随机变量及其分布', m4: '大数定律与中心极限定理'
  };

  const readMap = () => TRACK.ls('prob_caseread', {});
  const markRead = (mod, id) => {
    const r = readMap(); r[mod] = r[mod] || [];
    if (!r[mod].includes(id)) { r[mod].push(id); TRACK.sv('prob_caseread', r); return true; }
    return false;
  };
  const unmarkRead = (mod, id) => {
    const r = readMap(); r[mod] = (r[mod] || []).filter(x => x !== id); TRACK.sv('prob_caseread', r);
  };

  for (const mod of Object.keys(CASES)) {
    const list = CASES[mod];
    const groupName = KP.groups[mod];
    App.register({
      id: mod + '-case', group: groupName,
      title: `案例分析 —— 第${CHNO[mod]}章应用案例`,
      desc: `${list.length} 个时效性案例 · 含实时计算与课堂题`,
      build(area, ctrl, ctl, restore) {
        const prog = ctl.box('');
        ctl.header('怎么用');
        ctl.hint('每个案例包含：<b>时效性来源</b>（$2024-2026$，带链接）$\\to$ <b>对应知识点</b> $\\to$ <b>情境</b> $\\to$ ' +
          '<b>实时计算面板</b>（数字由内核实算，不是手填）$\\to$ <b>课堂计算题</b>（答案默认折叠，先猜后算）$\\to$ ' +
          '<b>使用方法 / 价值引领 / 诚实性提示</b>。点「配套视图」可跳到对应交互实验。');
        ctl.formula('课程目标：(1) 理解概念与理论　(2) 掌握计算与建模　(3) 数据分析素养与价值引领');
        ctl.header('答案显示');
        const showAll = { on: false };
        ctl.buttons({
          options: [{ v: 'toggle', t: '展开 / 收起全部答案' }, { v: 'reset', t: '清除本章已掌握标记' }],
          value: '', onchange: v => {
            if (v === 'toggle') { showAll.on = !showAll.on; this._setAll(showAll.on); }
            else if (v === 'reset') {
              if (confirm(`清除第${CHNO[mod]}章全部案例的"已掌握"标记？`)) {
                const r = readMap(); r[mod] = []; TRACK.sv('prob_caseread', r);
                this._renderToc(); renderProg(); App.note('已清除本章案例标记。');
              }
            }
          }
        });
        ctl.header('数据说明');
        ctl.hint('案例中的统计数字与来源日期见《概率论课程应用案例库_2026》：' +
          '<a href="https://benson0723.github.io/probability-learning-platform/docs/%E6%A6%82%E7%8E%87%E8%AE%BA%E8%AF%BE%E7%A8%8B%E5%BA%94%E7%94%A8%E6%A1%88%E4%BE%8B%E5%BA%93_2026.pdf" target="_blank" rel="noopener noreferrer">在线阅读 PDF</a>' +
          '（本地副本在 <code>docs/</code> 目录）。' +
          '教学用近似（如抽卡概率参数）已在对应案例的「诚实性提示」中标注，阅读时请一并留意。');

        const wrap = el('div', 'kp-wrap');
        const toc = el('div', 'kp-toc');
        toc.setAttribute('role', 'listbox');
        toc.setAttribute('aria-label', '案例目录');
        const content = el('div', 'kp-content');
        wrap.appendChild(toc); wrap.appendChild(content);
        area.appendChild(wrap);

        const renderProg = () => {
          const done = (readMap()[mod] || []).length;
          prog.innerHTML = `本章案例已掌握：<b style="color:var(--theory)">${done} / ${list.length}</b>　` +
            `全站：${['m1', 'm2', 'm3', 'm4'].reduce((a, m) => a + (readMap()[m] || []).length, 0)} / 14`;
        };

        const openCase = (c, btn) => {
          this._cur = c.id;
          [...toc.children].forEach(b => b.classList.toggle('active', b.dataset.cid === c.id));
          const views = (c.views || []).map(v =>
            `<button class="kp-link" data-go="${v}">▶ 配套交互视图：${App.views[v]?.title || v}</button>`).join('');
          const srcs = (c.src || []).map(([t, u]) =>
            `<li>${t}${u ? ` <a href="${u}" target="_blank" rel="noopener">来源链接 ↗</a>` : ''}</li>`).join('');
          const tasks = (c.tasks || []).map((t, i) => `
            <div class="case-task">
              <div class="q"><b>题 ${i + 1}　</b>${t.q}</div>
              <button class="case-btn" data-ans>显示答案（先自己算一遍）</button>
              <div class="case-ans">${t.a}</div>
            </div>`).join('');
          content.innerHTML = `
            <h4>案例 ${c.no}｜${c.title}</h4>
            <div class="case-meta">
              <span class="tag warn">时效性：${c.hot}</span>
              <span class="tag theory">AI 关联：${c.ai}</span>
              ${(c.kp || []).map(k => `<span class="tag cum">${k}</span>`).join('')}
            </div>
            <p>${c.story}</p>
            <div class="case-src"><b>时效性来源</b><ul>${srcs}</ul></div>
            <div class="case-live">${c.live()}</div>
            <h5>课堂计算题（答案由程序实算）</h5>
            ${tasks}
            <h5>使用方法</h5><p>${c.usage}</p>
            <div class="sz-card"><b>价值引领　</b>${c.value}</div>
            ${c.honest ? `<div class="case-honest"><b>诚实性提示　</b>${c.honest}</div>` : ''}
            <div class="case-actions">
              ${views}
              <button class="case-btn" data-master>标记为已掌握</button>
            </div>`;
          content.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => App.show(b.dataset.go); });
          content.querySelectorAll('.case-task').forEach(box => {
            const btn = box.querySelector('[data-ans]'), ans = box.querySelector('.case-ans');
            btn.onclick = () => {
              const on = ans.classList.toggle('show');
              btn.textContent = on ? '收起答案' : '显示答案（先自己算一遍）';
            };
          });
          const mb = content.querySelector('[data-master]');
          const syncMaster = () => {
            const done = (readMap()[mod] || []).includes(c.id);
            mb.textContent = done ? '✓ 已掌握（点击取消）' : '标记为已掌握';
            mb.classList.toggle('done', done);
          };
          mb.onclick = () => {
            if ((readMap()[mod] || []).includes(c.id)) unmarkRead(mod, c.id); else markRead(mod, c.id);
            syncMaster(); this._renderToc(); renderProg();
          };
          syncMaster();
          if (showAll.on) this._setAll(true);
          content.scrollTop = 0;
        };

        this._renderToc = () => {
          toc.innerHTML = '<div class="cap">案例目录</div>';
          list.forEach(c => {
            const done = (readMap()[mod] || []).includes(c.id);
            const b = el('button', 'kp-item',
              `<span class="kp-no">${c.no}</span><span class="kp-txt">${c.title}<small>${c.hot}</small></span>` +
              `<span class="kp-read">${done ? '✓' : ''}</span>`);
            b.dataset.cid = c.id;
            b.onclick = () => openCase(c, b);
            toc.appendChild(b);
          });
        };
        this._setAll = on => {
          content.querySelectorAll('.case-task').forEach(box => {
            const btn = box.querySelector('[data-ans]'), ans = box.querySelector('.case-ans');
            ans.classList.toggle('show', on);
            if (btn) btn.textContent = on ? '收起答案' : '显示答案（先自己算一遍）';
          });
        };

        this._renderToc();
        renderProg();
        const want = restore?.c || this._cur || (readMap()[mod] || []).slice(-1)[0] || list[0].id;
        const first = list.find(c => c.id === want) || list[0];
        openCase(first, toc.querySelector(`[data-cid="${first.id}"]`));
      },
      getState() { return { c: this._cur }; }
    });

    /* 侧栏顺序：交互视图 → 知识点目录 → 案例分析 → 章节自测 */
    const g = App.groups.find(x => x.name === groupName);
    if (g) {
      const cid = mod + '-case';
      g.ids = g.ids.filter(x => x !== cid);
      const qi = g.ids.indexOf(mod + '-quiz');
      g.ids.splice(qi < 0 ? g.ids.length : qi, 0, cid);
    }
  }
})();
