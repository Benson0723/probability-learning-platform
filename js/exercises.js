'use strict';
/* =====================================================================
 * 练习挑战（参数化模板 + 真实计算判定 + 三级提示）与错题本（localStorage）
 * 判定规则：绝对容差 1e-6，或相对误差 1e-4（择一满足即算对）；不用字符串比对
 * ===================================================================== */
const EX = {
  gens: {},

  /* 数值判定：|ans-got|≤1e-6 或 |ans-got|/max(|ans|,ε)≤1e-4 */
  checkNum(ans, got, tolAbs = 1e-6, tolRel = 1e-4) {
    const a = parseFloat(got);
    if (!isFinite(a)) return false;
    return Math.abs(a - ans) <= tolAbs ||
           Math.abs(a - ans) / Math.max(Math.abs(ans), 1e-12) <= tolRel;
  },

  makeQ(mid, rng) {
    const keys = Object.keys(this.gens[mid]);
    const g = this.gens[mid][keys[Math.floor(rng() * keys.length)]];
    return g.call(this, rng);
  }
};

/* ============ 模块一题库 ============ */
EX.gens.m1 = {
  bayes(rng) {
    const a = 0.001 + Math.floor(rng() * 15) / 100;      /* 先验 */
    const b = 0.85 + Math.floor(rng() * 15) / 100;       /* 灵敏度 */
    const c = 0.85 + Math.floor(rng() * 15) / 100;       /* 特异度 */
    const ans = b * a / (b * a + (1 - c) * (1 - a));
    return {
      text: `某病患病率为 ${a}。检测灵敏度 P(阳性|患病) = ${b}，特异度 P(阴性|健康) = ${c}。求 $P($患病|阳性)（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：阳性来自两条路径——患病者真阳性、健康者假阳性。先算 $P($阳性)。',
        '公式：$P($患病|阳性$)=P($阳性|患病$)P($患病$)/[P($阳性|患病$)P($患病$)+P($阳性|健康$)P($健康)]',
        `关键步骤：分母 = ${fmtQ(b * a)} + ${fmtQ((1 - c) * (1 - a))} = ${fmtQ(b * a + (1 - c) * (1 - a))}`
      ],
      solution: `P(阳性) = ${fmtQ(b * a)} + ${fmtQ((1 - c) * (1 - a))} = ${fmtQ(b * a + (1 - c) * (1 - a))}；后验 = ${fmtQ(b * a)}/${fmtQ(b * a + (1 - c) * (1 - a))} = ${fmtP(ans)}。注意基率谬误：先验很小，后验远小于灵敏度。`
    };
  },
  indepmutex(rng) {
    const pa = Math.round((0.2 + rng() * 0.6) * 100) / 100;
    const pb = Math.round((0.2 + rng() * 0.6) * 100) / 100;
    const mode = rng() < 0.5 ? 'ind' : 'no';
    const pab = mode === 'ind' ? Math.round(pa * pb * 100) / 100 : Math.round(pa * pb * 100) / 100 * 0.5;
    return {
      text: `已知 P(A) = ${pa}，P(B) = ${pb}，P(AB) = ${pab}。判断：A 与 B 是否独立？`,
      type: 'choice', ans: mode === 'ind' ? '独立' : '不独立',
      options: ['独立', '不独立'],
      hints: [
        '思路：独立性的判定标准只有一条——比较 $P(AB)$ 与 $P(A)P(B)$。',
        '公式：独立 $\\Longleftrightarrow P(AB)=P(A)\\cdot P(B)$',
        `关键步骤：P(A)P(B) = ${fmtQ(pa * pb)}，与 P(AB) = ${fmtQ(pab)} 比较`
      ],
      solution: `P(A)P(B) = ${fmtQ(pa * pb)} ${mode === 'ind' ? '=' : '≠'} P(AB) = ${fmtQ(pab)}，故${mode === 'ind' ? '独立' : '不独立'}。（注意：互斥要求 $P(AB)=0$，与独立是两个概念。）`
    };
  },
  dice(rng) {
    const k = 2 + Math.floor(rng() * 11);
    const ans = (6 - Math.abs(k - 7)) / 36;
    return {
      text: `掷两枚均匀骰子，求 P(点数之和 = ${k})（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：36 个等可能样本点，数出和为 ' + k + ' 的个数。',
        '公式：$P=$ 满足条件的样本点数 / 36',
        `关键步骤：满足 i+j=${k}（$i, j\\in 1..6$）的有 ${6 - Math.abs(k - 7)} 个点`
      ],
      solution: `和为 ${k} 的组合共 ${6 - Math.abs(k - 7)} 种，P = ${6 - Math.abs(k - 7)}/36 = ${fmtP(ans)}。`
    };
  },
  cond(rng) {
    const pb = 0.2 + Math.round(rng() * 6) / 10;
    const pab = Math.round(rng() * pb * 100) / 100 * 0.8;
    const ans = pab / pb;
    return {
      text: `已知 P(B) = ${fmtQ(pb)}，P(AB) = ${fmtQ(pab)}。求条件概率 $P(A|B)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：条件概率 = 「B 发生的前提下 A 也发生」的比例，分母换成 $P(B)$。',
        '公式：$P(A|B)=P(AB)/P(B)$',
        `关键步骤：${fmtQ(pab)} / ${fmtQ(pb)}`
      ],
      solution: `P(A|B) = P(AB)/P(B) = ${fmtQ(pab)}/${fmtQ(pb)} = ${fmtP(ans)}。`
    };
  }
};

/* ============ 模块二题库 ============ */
EX.gens.m2 = {
  fromF(rng) {
    const m = 2 + Math.floor(rng() * 3);
    const x0 = 0.3 + Math.round(rng() * 6) / 10;
    const ans = m * Math.pow(x0, m - 1);
    return {
      text: `设 X 的分布函数为 $F(x)=x^{${m}}$（$0 \\le x \\le 1$，其余为 0 或 1）。求密度 $f(${x0})$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：连续型分布函数与密度满足 $F\'(x)=f(x)$（可导点处）。',
        `公式：$f(x)=(x^{${m}})' = ${m}x^{${m - 1}}$`,
        `关键步骤：代入 $x=${x0}$：$${m}\\times ${x0}^{${m - 1}}$`
      ],
      solution: `f(x) = ${m}x^${m - 1}（$0\lt x\lt 1$），$f($${x0}) = ${fmtP(ans)}。`
    };
  },
  fromDensity(rng) {
    const m = 1 + Math.floor(rng() * 4);
    const ans = (m + 1) / (m + 2);
    return {
      text: `设密度 $f(x)=($${m + 1})x^${m}，$0 \\le x \\le 1$。求 $E(X)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：期望 = 密度加权平均，直接积分。',
        '公式：$E(X)=\\int_{0}^{1} x\\cdot f(x)\\mathrm{d}x$',
        `关键步骤：$\\int_{0}^{1}($${m + 1})x^${m + 1}$\\mathrm{d}x=($${m + 1})/(${m + 2})`
      ],
      solution: `$E(X)=\\int_{0}^{1}($${m + 1})x^${m + 1}$\\mathrm{d}x=($${m + 1})/(${m + 2}) = ${fmtP(ans)}。`
    };
  },
  identify(rng) {
    const idx = Math.floor(rng() * 3);
    const qs = [
      { q: 'X ~ $N(0, 1)$，$Y=X^{2}$。Y 服从什么分布？', ans: '$\\chi^{2}(1)$', opts: ['$\\chi^{2}(1)$', '$N(0, 1)$', '$Exp(1)$', '$U(0, 1)$'],
        sol: '$Y=X^{2}$ 服从自由度为 1 的卡方分布：$f_Y(y)=1/\\sqrt{2\\pi y}\\cdot e^(-y/2)$（y>0），即 $\\chi^{2}(1)$。非单调变换需对 $\\pm \\sqrt{}y$ 两个分支求和。' },
      { q: 'X ~ $N(\\mu, \\sigma^{2})$，$Y=2X+1$。Y 服从什么分布？', ans: '$N(2\\mu+1, 4\\sigma^{2})$', opts: ['$N(2\\mu+1, 4\\sigma^{2})$', '$N(2\\mu+1, \\sigma^{2})$', '$N(\\mu, 2\\sigma^{2})$', '$N(2\\mu+1, 2\\sigma^{2})$'],
        sol: '线性变换：Y ~ $N(a\\mu+b, a^{2}\\sigma^{2})$，$a=2, b=1 \\to N(2\\mu+1, 4\\sigma^{2})$。' },
      { q: 'X ~ $Exp(1)$，$Y=e^X$（即 $Y=e^X$，$X=\\ln Y$）。Y 的支撑集是？', ans: '$(1, +\\infty)$', opts: ['(0, 1)', '$(1, +\\infty)$', '$(0, +\\infty)$', '$[-1, 1]$'],
        sol: '$X>0 \\Longrightarrow Y=e^X>1$。$f_Y(y)=e^{-\\ln y}/y=1/y^{2}$（y>1）——帕累托形密度。' }
    ];
    const q = qs[idx];
    return { text: q.q, type: 'choice', ans: q.ans, options: q.opts,
      hints: [
        '思路：先明确 g 的单调性；非单调要对每个反函数分支求和。',
        '公式：单调 $f_Y(y)=f_X(g^{-1}(y))\\cdot |dg^{-1}/\\mathrm{d}y|$；线性 $Y=aX+b \\to N(a\\mu+b, a^{2}\\sigma^{2})$',
        '关键步骤：写出反函数与支撑集的变换范围。'
      ],
      solution: q.sol };
  },
  poissonP(rng) {
    const lam = 1 + Math.floor(rng() * 8);
    const k = Math.floor(rng() * (lam + 2));
    const ans = K.poissonPmf(k, lam);
    return {
      text: `X ~ P(λ = ${lam})。求 P(X = ${k})（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：直接用分布律公式。',
        `公式：$P(X=k)=\\lambda ^{k}e^(-\\lambda)/k!$`,
        `关键步骤：${lam}^${k}$\\cdot e^(-$${lam})/${k}! = ${fmtQ(Math.pow(lam, k) * Math.exp(-lam) / K.gammaFn(k + 1))}`
      ],
      solution: `P(X=${k}) = ${lam}^${k}$e^(-$${lam})/${k}! = ${fmtP(ans)}。E(X)=Var(X)=${lam}。`
    };
  }
};

/* ============ 模块三题库 ============ */
EX.gens.m3 = {
  rhoXY(rng) {
    const which = rng() < 0.5 ? 'xy' : 'tri';
    if (which === 'xy') return {
      text: '$f(x, y)=x+y$，$(x, y)\\in [0, 1]^{2}$。求相关系数 $\\rho$（6 位小数）。',
      type: 'calc', ans: -1 / 11,
      hints: [
        '思路：先求边际 $f_X(x)=x+1/2$，再算 E X、E Y、E XY、Var、Cov。',
        '公式：$\\rho=\\operatorname{Cov}(X, Y)/\\sqrt{\\operatorname{\\operatorname{Var}} X\\cdot \\operatorname{\\operatorname{Var}} Y}$，$\\operatorname{Cov}=E[XY]-EX\\cdot EY$',
        '关键步骤：$E X=E Y=7/12$；$E[XY]=1/3$；$\\operatorname{Var} X=11/144$；$\\operatorname{Cov}=-1/144$'
      ],
      solution: '$\\operatorname{Cov}=1/3-(7/12)^{2}=-1/144$；$\\operatorname{Var}=11/144$；$\\rho=(-1/144)/(11/144)=-1/11 \\approx$ ' + fmtP(-1 / 11) + '。不独立但负相关很弱。'
    };
    return {
      text: '$f(x, y)=2$，$0\lt x\lt y\lt 1$。求相关系数 $\\rho$（6 位小数）。',
      type: 'calc', ans: 0.5,
      hints: [
        '思路：边际 $f_X(x)=2(1-x)$，$f_Y(y)=2y$。',
        '公式：$\\rho=\\operatorname{Cov}/\\sqrt{}$VarX$\\cdot$VarY)',
        '关键步骤：$E X=1/3, E Y=2/3, E[XY]=1/4$；VarX=VarY$=1/18$；$\\operatorname{Cov}=1/36$'
      ],
      solution: '$\\operatorname{Cov}=1/4-2/9=1/36$；$\\rho=(1/36)/(1/18)=1/2=0.500000$。相关 $\\ne$ 独立（本例强不独立）。'
    };
  },
  convPoint(rng) {
    const z = 0.15 + Math.round(rng() * 17) / 10;
    const ans = z <= 1 ? z : 2 - z;
    return {
      text: `X, Y 独立同 $U(0, 1)$，$Z=X+Y$。求密度 $f_Z($${z})（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：卷积 $f_Z(z)=\\int f_X(t)f_Y(z-t)\\mathrm{d}t$，被积函数只在 $t\\in [\\max(0, z-1), \\min(1, z)]$ 为 1。',
        '公式：$f_Z(z)=z$（$0\\le z\\le 1$）；$f_Z(z)=2-z$（$1\lt z\\le 2$）——三角分布',
        `关键步骤：z=${z} ${z <= 1 ? '位于第一段' : '位于第二段'}`
      ],
      solution: `$f_Z($${z}) = ${fmtQ(ans)}（三角分布：先升到 1 再对称下降）。$E(Z)=1, \\operatorname{Var}(Z)=1/6$。`
    };
  },
  varSum(rng) {
    const v1 = 1 + Math.floor(rng() * 5);
    const v2 = 1 + Math.floor(rng() * 5);
    const cov = -(v1 + v2) / 2 + Math.round(rng() * 4) / 10;
    const ans = v1 + v2 + 2 * cov;
    return {
      text: `已知 Var(X) = ${v1}，Var(Y) = ${v2}，Cov(X,Y) = ${fmtQ(cov)}。求 $\\operatorname{Var}(X+Y)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：和的方差 = 各方差之和 + 2 倍协方差（ covariance 项不一定为正！）。',
        '公式：$\\operatorname{Var}(X+Y)=\\operatorname{Var} X+\\operatorname{Var} Y+2\\operatorname{Cov}(X, Y)$',
        `关键步骤：${v1} + ${v2} + 2×(${fmtQ(cov)})`
      ],
      solution: `Var(X+Y) = ${v1}+${v2}+2(${fmtQ(cov)}) = ${fmtP(ans)}。负协方差使和的方差变小——对冲的数学原理。`
    };
  },
  extremal(rng) {
    const which = rng() < 0.5;
    const ans = which ? 2 / 3 : 1 / 3;
    return {
      text: `X, Y 独立同 $U(0, 1)$。求 $E($${which ? 'max{X,Y}' : 'min{X,Y}'})（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：先求分布函数再求导，或直接对密度积分。',
        `公式：$F_{\\max}(z)=z^{2} \\to f_{\\max}=2z$；$F_{\\min}(z)=1-(1-z)^{2} \\to f_{\\min}=2(1-z)$`,
        `关键步骤：$E=\\int_{0}^{1} z\\cdot$${which ? '2z' : '2(1−z)'}dz`
      ],
      solution: `$E($${which ? 'max' : 'min'}) = ${fmtP(ans)}（两者之和恒为 1）。`
    };
  }
};

/* ============ 模块四题库 ============ */
EX.gens.m4 = {
  cltBinom(rng) {
    const n = [40, 80, 100, 150, 200][Math.floor(rng() * 5)];
    const p = 0.3;
    const k = Math.floor(n * p) - 2 - Math.floor(rng() * 3);
    const exact = K.binomCdf(k, n, p);
    const mu = n * p, sg = Math.sqrt(n * p * (1 - p));
    const corrected = K.normCdfMN(k + 0.5, mu, sg);
    return {
      text: `X ~ $B($${n}, ${p})。用正态近似（含连续性修正）估计 P(X ≤ ${k})。请给出修正近似值 $\\Phi((k+0.5-np)/\\sqrt{npq})$，保留 6 位小数。`,
      type: 'calc', ans: corrected, tolRel: 1e-3,
      hints: [
        '思路：先算 $\\mu=np$ 与 $\\sigma=\\sqrt{npq}$，再把 k 修正为 k+0.5。',
        `公式：$P(X\\le k)\\approx \\Phi((k+0.5-\\mu)/\\sigma)$`,
        `关键步骤：μ=${fmtQ(mu)}，σ=${fmtQ(sg)}，$z=($${k}+0.5−${fmtQ(mu)})/${fmtQ(sg)} = ${fmtQ((k + 0.5 - mu) / sg)}；$\\Phi(z)$ 查表或用本站 4.6 视图核对`
      ],
      solution: `修正近似 = ${fmtP(corrected)}；精确二项值 = ${fmtP(exact)}（误差 ${fmtP(Math.abs(corrected - exact))}）。若不加修正（用 k 而不是 k+0.5），得到 ${fmtP(K.normCdfMN(k, mu, sg))}，误差放大近 10 倍。`
    };
  },
  convType(rng) {
    const idx = Math.floor(rng() * 3);
    const qs = [
      { q: '掷硬币 n 次，频率 $f_{n}$ 满足 $P(|f_{n}-0.5|\\ge \\varepsilon)\\to 0$（对任意固定 $\\varepsilon>0$）。这是哪种收敛？', ans: '依概率收敛',
        opts: ['依概率收敛', '依分布收敛', '都不是'], sol: '对任意 $\\varepsilon>0$ 概率趋于 0 是依概率收敛的定义（伯努利大数定律）。' },
      { q: '$t(\\nu)$ 的分布函数 $F\\nu(x)$ 在每个连续点 x 上趋近 $\\Phi(x)$（$\\nu\\to \\infty$）。这是哪种收敛？', ans: '依分布收敛',
        opts: ['依概率收敛', '依分布收敛', '几乎必然收敛'], sol: '分布函数逐点（在连续点）逼近是依分布收敛的定义——CLT 就是这种收敛。' },
      { q: '某序列 $X_{n}$ 满足：对每个样本点 $\\omega$，$X_{n}(\\omega)$ 最终固定不再变化（除零概率集）。这是哪种收敛？', ans: '几乎必然收敛',
        opts: ['依概率收敛', '依分布收敛', '几乎必然收敛'], sol: '逐样本点固定（概率 1）是几乎必然收敛，强于依概率收敛（强大数定律）。' }
    ];
    const q = qs[idx];
    return { text: q.q, type: 'choice', ans: q.ans, options: q.opts,
      hints: ['思路：抓关键词——「概率趋于 0」/「分布函数逐点」/「逐样本点固定」。', '公式：三种收敛强弱：几乎必然 $\\Longrightarrow$ 依概率 $\\Longrightarrow$ 依分布。', '关键步骤：题目说的是「概率」、「$F_{n}(x)$」还是「每个 $\\omega$」？'],
      solution: q.sol };
  },
  chebyshevN(rng) {
    const p = 0.2 + Math.round(rng() * 6) / 10;
    const eps = [0.01, 0.02, 0.05][Math.floor(rng() * 3)];
    const alpha = [0.1, 0.05, 0.2][Math.floor(rng() * 3)];
    const ans = Math.ceil(p * (1 - p) / (alpha * eps * eps));
    return {
      text: `频率估计：伯努利试验，p = ${fmtQ(p)}。用切比雪夫不等式：要使 P(|fₙ − p| ≥ ${eps}) ≤ ${alpha}，n 至少要取多少（整数）？`,
      type: 'calc', ans, tolAbs: 1e-6,
      hints: [
        '思路：$\\operatorname{Var}(f_{n})=pq/n$；把切比雪夫不等式反向解出 n。',
        `公式：$P(|f_{n}-p| \\ge \\varepsilon) \\le pq/(n\\varepsilon^{2}) \\le ${alpha} \\Longrightarrow n \\ge pq/(${alpha}\\cdot \\varepsilon^{2})$`,
        `关键步骤：$pq=${fmtQ(p * (1 - p))}$；$n \\ge ${fmtQ(p * (1 - p))}/(${alpha}\\times ${eps}^{2}) = ${fmtQ(p * (1 - p) / (alpha * eps * eps))}$，向上取整`
      ],
      solution: `n ≥ pq/(αε²) = ${fmtQ(p * (1 - p))}/${fmtQ(alpha * eps * eps)} = ${fmtQ(p * (1 - p) / (alpha * eps * eps))}，故 n = ${ans}。（实际需要的样本更少：正态近似给出更紧的估计，切比雪夫是保守上界。）`
    };
  },
  wllnJudge(rng) {
    const eps = [0.02, 0.05][Math.floor(rng() * 2)];
    const n = [100, 1000, 10000][Math.floor(rng() * 3)];
    const p = 0.3;
    const bound = Math.min(1, p * (1 - p) / (n * eps * eps));
    return {
      text: `伯努利大数定律：p = ${p}，n = ${n}，ε = ${eps}。切比雪夫不等式给出的上界 $P(|f_{n}-p| \\ge \\varepsilon)\\le$ ？（6 位小数；若超过 1 则答 1）`,
      type: 'calc', ans: bound,
      hints: [
        '思路：$\\operatorname{Var}(f_{n})=pq/n$，直接套切比雪夫。',
        '公式：上界 $=pq/(n\\varepsilon^{2})$',
        `关键步骤：${fmtQ(p * 0.7)}/(${n}$\\times$${eps}$^{2})$`
      ],
      solution: `上界 = pq/(nε²) = ${fmtP(bound)}。上界随 n 按 $1/n$ 衰减——大数定律的定量保证（真实概率通常远小于上界）。`
    };
  }
};

/* ---------- 练习挑战视图 ---------- */
App.register({
  id: 'practice', group: '练习挑战', title: '练习挑战 —— 参数化出题 · 真实计算判定',
  desc: '计算 / 判断 / 调参三类；三级提示；错题自动入本',
  build(area, ctrl, ctl, restore) {
    const st = this.st = { module: 'm1', q: null, hintsShown: 0, solved: false, stats: { ok: 0, total: 0 } };
    const card = el('div', 'ex-card');
    area.appendChild(card);
    card.style.maxHeight = '100%';
    card.style.overflowY = 'auto';

    ctl.header('选择模块出题');
    ctl.buttons({ options: [{ v: 'm1', t: '模块一' }, { v: 'm2', t: '模块二' }, { v: 'm3', t: '模块三' }, { v: 'm4', t: '模块四' }],
      value: 'm1', onchange: v => { st.module = v; next(); } });
    this.roStats = ctl.box('');
    ctl.hint('答案按真实计算判定（绝对容差 $10^{-6}$、相对误差 $10^{-4}$），不做字符串比对。提示逐级展开：思路 $\\to$ 公式 $\\to$ 关键步骤。');

    function updateStats() {
      const s = st.stats;
      App.views['practice'].roStats.innerHTML =
        `本次会话：已答 <b>${s.total}</b>，答对 <b style="color:#7BE58A">${s.ok}</b>，正确率 ${s.total ? Math.round(s.ok / s.total * 100) : 0}%<br>错题已自动记入「错题本」`;
    }

    function next() {
      /* 连续快速点击时 Date.now() 可能落在同一毫秒，必须混入自增序号，否则会连出同一题 */
      st.seq = (st.seq || 0) + 1;
      const rng = App.rng((App.seed * 31 + (Date.now() % 997) + st.seq * 7919) >>> 0);
      let q = EX.makeQ(st.module, rng);
      if (st.lastText && q.text === st.lastText) q = EX.makeQ(st.module, rng);   /* 不连出同一题 */
      st.lastText = q.text;
      st.q = q;
      st.hintsShown = 0; st.solved = false;
      render();
    }
    this.nextQ = next;

    function render() {
      const q = st.q;
      card.innerHTML = '';
      if (q.src) {                     /* 教材习题：标注出处（茆诗松《概率论与数理统计》第二版） */
        card.appendChild(el('div', 'quiz-meta', `<span class="tag cum">教材习题 · ${q.src}</span>`));
      }
      card.appendChild(el('div', 'ex-q', `<b class="qno">【${st.module.toUpperCase()}】</b>${q.text}`));
      /* 作答区 */
      const inp = el('div', 'ex-input');
      if (q.type === 'calc') {
        const field = el('input');
        field.placeholder = '输入数值（可带小数）';
        field.id = 'ex-field';
        inp.appendChild(field);
        const btn = el('button', '', '提交判定');
        btn.onclick = () => submit(field.value);
        inp.appendChild(btn);
        field.onkeydown = e => { if (e.key === 'Enter') submit(field.value); };
      } else {
        q.options.forEach(o => {
          const b = el('button', 'choice-btn', o);
          b.onclick = () => submit(o);
          inp.appendChild(b);
        });
      }
      card.appendChild(inp);
      const verdict = el('div');
      verdict.id = 'ex-verdict';
      card.appendChild(verdict);
      const hintZone = el('div');
      hintZone.id = 'ex-hints';
      card.appendChild(hintZone);
      /* 按钮 */
      const btns = el('div', 'btn-row');
      const bHint = el('button', '', '💡 提示（' + st.hintsShown + '/3）');
      bHint.onclick = () => { if (st.hintsShown < 3) { st.hintsShown++; renderHints(); bHint.textContent = '💡 提示（' + st.hintsShown + '/3）'; } };
      const bSol = el('button', '', '📖 完整解析');
      bSol.onclick = () => { renderSol(); };
      const bNext = el('button', '', '下一题 $\\to$');
      bNext.onclick = () => next();
      btns.appendChild(bHint); btns.appendChild(bSol); btns.appendChild(bNext);
      card.appendChild(btns);
      renderHints();
      function renderHints() {
        const hz = card.querySelector('#ex-hints');
        hz.innerHTML = '';
        for (let i = 0; i < st.hintsShown; i++) {
          hz.appendChild(el('div', 'hint-level', `<b style="color:var(--cum)">提示 ${i + 1}：</b>${st.q.hints[i]}`));
        }
      }
      function renderSol() {
        const old = card.querySelector('.solution'); if (old) old.remove();
        card.insertBefore(el('div', 'solution', `<b style="color:var(--theory)">解析：</b>${st.q.solution}`), card.querySelector('.btn-row'));
      }
      updateStats();
    }

    function submit(val) {
      const q = st.q;
      const vd = card.querySelector('#ex-verdict');
      let ok;
      if (q.type === 'calc') ok = EX.checkNum(q.ans, val, 1e-6, q.tolRel ?? 1e-4);
      else ok = val === q.ans;
      st.stats.total++;
      if (ok) {
        st.stats.ok++; st.solved = true;
        vd.className = 'verdict ok';
        vd.innerHTML = q.type === 'calc' ? `✔ 正确！参考答案 = ${fmtA(q.ans)}` : '✔ 正确！';
      } else {
        vd.className = 'verdict no';
        vd.innerHTML = `✘ 不对。请用提示或解析后再试；本题已记入错题本。`;
        EX.addWrong({ module: st.module, text: q.text, ans: q.type === 'calc' ? fmtA(q.ans) : q.ans, solution: q.solution, time: new Date().toLocaleString('zh-CN') });
      }
      updateStats();
    }
    next();
  },
  reset() { this.nextQ?.(); }
});

/* ---------- 错题本 ---------- */
EX.addWrong = function (item) {
  try {
    const arr = JSON.parse(localStorage.getItem('prob_wrongbook') || '[]');
    arr.unshift(item);
    localStorage.setItem('prob_wrongbook', JSON.stringify(arr.slice(0, 100)));
  } catch (e) {}
};
EX.getWrong = function () {
  try { return JSON.parse(localStorage.getItem('prob_wrongbook') || '[]'); } catch (e) { return []; }
};

App.register({
  id: 'wrongbook', group: '错题本', title: '错题本 —— 自动收录做错的题',
  desc: 'localStorage 持久化；可查看答案与解析、清空',
  build(area, ctrl, ctl) {
    const card = el('div', 'ex-card');
    card.style.maxHeight = '100%';
    card.style.overflowY = 'auto';
    area.appendChild(card);
    ctl.buttons({ options: [{ v: 'clear', t: '🗑 清空错题本' }], value: '', onchange: () => {
      localStorage.removeItem('prob_wrongbook');
      App.show('wrongbook');
    } });

    function render() {
      const arr = EX.getWrong();
      card.innerHTML = '';
      if (!arr.length) {
        card.appendChild(el('div', 'wb-item', '错题本为空——去「练习挑战」做几道题吧。做错的题会自动出现在这里。'));
        return;
      }
      card.appendChild(el('div', 'wb-item', `<b>共 ${arr.length} 道错题</b>（最新在前）`));
      arr.forEach((it, i) => {
        const d = el('div', 'wb-item',
          `<b>【${it.module.toUpperCase()}】</b>${it.text}<br>` +
          `<small>答错时间：${it.time}</small><br>` +
          `<span style="color:var(--warn)">参考答案：${it.ans}</span><br>` +
          `<small>${it.solution || ''}</small>`);
        const b = el('button', '', '移除');
        b.style.marginTop = '6px';
        b.onclick = () => { const a = EX.getWrong(); a.splice(i, 1); localStorage.setItem('prob_wrongbook', JSON.stringify(a)); render(); };
        d.appendChild(b);
        card.appendChild(d);
      });
    }
    render();
  }
});
