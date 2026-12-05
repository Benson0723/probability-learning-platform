"use strict";
/* =====================================================================
 * exercises_book.js —— 教材习题题库（茆诗松《概率论与数理统计教程》第二版
 *                      第 1–4 章课后习题，按章节与课程目标标注）
 *
 *  · BK[模块]  每章 10 题，每题 { sec, obj, src, gen(rng) }
 *      sec  对应教材小节（如 1.2、2.3）
 *      obj  课程目标 (1) 概念与理论 / (2) 计算与建模 / (3) 素养与价值引领
 *      src  教材出处（如「习题 1.2 第 7 题」）
 *  · 全部答案为内核 K 实时计算，不写死数值
 *  · 判定沿用 EX.checkNum（绝对容差 1e-6 或相对误差 1e-4）
 * ===================================================================== */

const BK = (() => {
  const C = (n, k) => Math.exp(K.logChoose(n, k));           /* 组合数 */
  const A = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r *= (n - i); return r; };   /* 排列数 */
  const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

  const bank = { m1: [], m2: [], m3: [], m4: [] };

  /* ================= 模块一：随机事件与概率 ================= */

  /* 习题 1.2 第 2 题：抛 n 枚硬币至少出现一个正面 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 2 题', gen(rng) {
    const n = ri(rng, 3, 6);
    const ans = 1 - Math.pow(0.5, n);
    return {
      text: `抛 ${n} 枚均匀硬币，求「至少出现一个正面」的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：正面朝上记为 1。「至少一个正面」的对立事件是「全部反面」。',
        '公式：$P(A)=1-P(A^{c})$，$P(\\text{全反面})=(1/2)^{n}$。',
        `关键步骤：$P=1-(1/2)^{${n}}=1-${fmtQ(Math.pow(0.5, n))}$`
      ],
      solution: `对立事件「全部反面」的概率为 $(1/2)^{${n}}=${fmtQ(Math.pow(0.5, n))}$，故所求 $=1-${fmtQ(Math.pow(0.5, n))}=${fmtP(ans)}$。样本点总数 $2^{${n}}=${Math.pow(2, n)}$，有利样本点 ${Math.pow(2, n) - 1} 个。`
    };
  } });

  /* 习题 1.2 第 7 题：超几何——全是合格品 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 7 题', gen(rng) {
    const N = ri(rng, 8, 12), d = ri(rng, 2, 3), n = 2;
    const ans = C(N - d, n) / C(N, n);
    return {
      text: `设 ${N} 件产品中有 ${d} 件不合格品，从中不放回地任取 ${n} 件，求取出的 ${n} 件全是合格品的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：不放回抽取是超几何模型，样本点为所有 $\\binom{N}{n}$ 种取法。',
        '公式：$P=\\dfrac{\\binom{N-d}{n}}{\\binom{N}{n}}$。',
        `关键步骤：$\\binom{${N - d}}{${n}}/\\binom{${N}}{${n}}=${fmtQ(C(N - d, n))}/${fmtQ(C(N, n))}$`
      ],
      solution: `合格品 ${N - d} 件。$P=\\binom{${N - d}}{${n}}/\\binom{${N}}{${n}}=${fmtQ(C(N - d, n))}/${fmtQ(C(N, n))}=${fmtP(ans)}$。也可写成 $\\frac{${N - d}}{${N}}\\cdot\\frac{${N - d - 1}}{${N - 1}}$。`
    };
  } });

  /* 习题 1.2 第 8 题：两球同色 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 8 题', gen(rng) {
    const w = ri(rng, 5, 8), b = ri(rng, 2, 4), n = 2;
    const tot = C(w + b, n);
    const ans = (C(w, n) + C(b, n)) / tot;
    return {
      text: `口袋中有 ${w} 个白球、${b} 个黑球，从中任取 ${n} 个，求取到的 ${n} 个球颜色相同的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：「同色」=「全白」+「全黑」，两个事件互斥。',
        '公式：$P=\\dfrac{\\binom{w}{2}+\\binom{b}{2}}{\\binom{w+b}{2}}$。',
        `关键步骤：$\\binom{${w}}{2}+\\binom{${b}}{2}=${fmtQ(C(w, n) + C(b, n))}$，总数 $\\binom{${w + b}}{2}=${fmtQ(tot)}$`
      ],
      solution: `全白 ${fmtQ(C(w, n))} 种、全黑 ${fmtQ(C(b, n))} 种，总取法 ${fmtQ(tot)} 种，故 $P=${fmtQ(C(w, n) + C(b, n))}/${fmtQ(tot)}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.2 第 13 题：指定 k 本书放在一起 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 13 题', gen(rng) {
    const n = ri(rng, 7, 10), k = ri(rng, 2, 4);
    const ans = (A(n - k + 1, n - k + 1) * A(k, k)) / A(n, n);
    return {
      text: `把 ${n} 本书任意放在书架上，求其中指定的 ${k} 本书恰好放在一起的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：把指定的 k 本书捆成「一本」，与其余 n−k 本共 n−k+1 个元素全排列；k 本内部还有 k! 种次序。',
        '公式：$P=\\dfrac{(n-k+1)!\\,k!}{n!}$。',
        `关键步骤：$P=\\dfrac{${n - k + 1}!\\cdot ${k}!}{${n}!}$`
      ],
      solution: `捆绑后共 ${n - k + 1} 个元素全排列，指定书内部有 ${k}! 种排列，故有利排列 ${n - k + 1}!·${k}!，总排列 ${n}!。$P=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.2 第 14 题：圆桌相邻 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 14 题', gen(rng) {
    const n = ri(rng, 5, 9);
    const ans = 2 / (n - 1);
    return {
      text: `${n} 个人随机地围一圆桌而坐，求甲、乙两人相邻而坐的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：圆排列总数为 $(n-1)!$；固定甲后，乙有 n−1 个位置，其中 2 个与甲相邻。',
        '公式：$P=\\dfrac{2}{n-1}$。',
        `关键步骤：$P=2/(${n}-1)=2/${n - 1}$`
      ],
      solution: `圆排列总数 $(n-1)!$。固定甲，乙在其余 ${n - 1} 个位置中等可能，其中左右 2 个位置与甲相邻，故 $P=2/${n - 1}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.2 第 21 题：球入盒 */
  bank.m1.push({ sec: '1.2', obj: 2, src: '习题 1.2 第 21 题', gen(rng) {
    const n = ri(rng, 8, 14), m = ri(rng, 2, 4), k = ri(rng, 2, 3);
    const ans = C(n, k) * Math.pow(1 / m, k) * Math.pow(1 - 1 / m, n - k);
    return {
      text: `将 ${n} 只球随意放入 ${m} 个盒子中（每球等可能入任一盒），求第一个盒子中恰有 ${k} 只球的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：每只球落入第一个盒子的概率为 1/m，恰好 k 只落入即为二项分布。',
        '公式：$P=\\binom{n}{k}\\left(\\frac1m\\right)^{k}\\left(1-\\frac1m\\right)^{n-k}$。',
        `关键步骤：先选出哪 ${k} 只球入第一盒（$\\binom{${n}}{${k}}$ 种），再乘概率`
      ],
      solution: `每只球独立地以概率 $1/${m}$ 落入第一盒，故 $X\\sim b(${n},1/${m})$，$P(X=${k})=\\binom{${n}}{${k}}(1/${m})^{${k}}(${m - 1}/${m})^{${n - k}}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.2 第 23 题：几何概型——两数之和小于 c */
  bank.m1.push({ sec: '1.3', obj: 2, src: '习题 1.2 第 23 题', gen(rng) {
    const c = pick(rng, [0.6, 0.8, 1.0, 1.2, 1.4]);
    const ans = c <= 1 ? c * c / 2 : 1 - (2 - c) * (2 - c) / 2;
    return {
      text: `在区间 (0,1) 中随机地取两个数，求事件「两数之和小于 ${c}」的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：样本空间是单位正方形，事件为直线 $x+y=c$ 下方的面积。',
        '公式：$c\\le 1$ 时为三角形面积 $c^{2}/2$；$c>1$ 时为 $1-(2-c)^{2}/2$。',
        `关键步骤：c = ${c}，${c <= 1 ? `面积 = ${c}²/2` : `面积 = 1 − (2−${c})²/2`}`
      ],
      solution: `样本空间面积 1。$x+y\lt ${c}$ 在单位正方形内的面积为 ${c <= 1 ? `三角形 $c^{2}/2=${fmtQ(c * c / 2)}$` : `正方形减去右上角三角形 $1-(2-c)^{2}/2=${fmtQ(1 - (2 - c) * (2 - c) / 2)}$`}，故 $P=${fmtP(ans)}$。这是典型的几何概型：概率 = 面积比。`
    };
  } });

  /* 习题 1.3 第 6 题：至少一名女工 */
  bank.m1.push({ sec: '1.3', obj: 2, src: '习题 1.3 第 6 题', gen(rng) {
    const m = ri(rng, 6, 12), f = ri(rng, 3, 6), k = 3;
    const ans = 1 - C(m, k) / C(m + f, k);
    return {
      text: `某班组有男工 ${m} 人、女工 ${f} 人，现随机选出 ${k} 个代表，求选出的代表中至少有 1 个女工的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：「至少 1 名女工」的对立事件是「全是男工」。',
        '公式：$P=1-\\dfrac{\\binom{m}{3}}{\\binom{m+f}{3}}$。',
        `关键步骤：$P=1-\\binom{${m}}{3}/\\binom{${m + f}}{3}$`
      ],
      solution: `总选法 $\\binom{${m + f}}{3}$，全男选法 $\\binom{${m}}{3}$，故 $P=1-${fmtQ(C(m, k))}/${fmtQ(C(m + f, k))}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.3 第 13 题：生日问题（同月份） */
  bank.m1.push({ sec: '1.3', obj: 2, src: '习题 1.3 第 13 题', gen(rng) {
    const n = ri(rng, 4, 8);
    let p = 1;
    for (let i = 0; i < n; i++) p *= (12 - i) / 12;
    const ans = 1 - p;
    return {
      text: `一间宿舍住有 ${n} 位同学，假设每人生日在 12 个月中均匀分布，求他们之中至少有 2 个人生日在同一个月份的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：对立事件「n 个人生日月份各不相同」是标准的「分房问题」。',
        '公式：$P=1-\\dfrac{12\\cdot 11\\cdots(12-n+1)}{12^{n}}$。',
        `关键步骤：$P=1-${fmtQ(p)}$`
      ],
      solution: `「月份各不相同」的概率为 $\\prod_{i=0}^{${n - 1}}(12-i)/12=${fmtQ(p)}$，故所求 $P=1-${fmtQ(p)}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.3 第 17 题：由 P(A)、P(A−B) 求 P(AB) */
  bank.m1.push({ sec: '1.3', obj: 2, src: '习题 1.3 第 17 题', gen(rng) {
    const pa = Math.round((0.5 + rng() * 0.4) * 100) / 100;
    const pab = Math.round((0.1 + rng() * 0.3) * 100) / 100;
    const diff = pa - pab;
    return {
      text: `已知 $P(A)=${pa}$，$P(A-B)=${fmtQ(diff)}$，求 $P(AB)$（6 位小数）。`,
      type: 'calc', ans: pab,
      hints: [
        '思路：$A-B$ 是「A 发生而 B 不发生」，$A=(A-B)\\cup AB$ 且两者互斥。',
        '公式：$P(A)=P(A-B)+P(AB)$。',
        `关键步骤：$P(AB)=P(A)-P(A-B)=${pa}-${fmtQ(diff)}$`
      ],
      solution: `由 $A=(A-B)\\cup AB$（互斥），$P(AB)=P(A)-P(A-B)=${pa}-${fmtQ(diff)}=${fmtP(pab)}$。`
    };
  } });

  /* ================= 模块二：随机变量及其分布 ================= */

  /* 习题 2.1 第 5 题：二项分布 */
  bank.m2.push({ sec: '2.1', obj: 2, src: '习题 2.1 第 5 题', gen(rng) {
    const n = ri(rng, 3, 6), k = ri(rng, 1, n - 1);
    const ans = K.binomPmf(k, n, 1 / 6);
    return {
      text: `掷一颗均匀骰子 ${n} 次，求点数 6 恰好出现 ${k} 次的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：每次出现 6 点的概率为 1/6，各次独立，次数服从二项分布。',
        '公式：$P(X=k)=\\binom{n}{k}p^{k}(1-p)^{n-k}$，$p=1/6$。',
        `关键步骤：$\\binom{${n}}{${k}}(1/6)^{${k}}(5/6)^{${n - k}}$`
      ],
      solution: `$X\\sim b(${n},1/6)$，$P(X=${k})=\\binom{${n}}{${k}}(1/6)^{${k}}(5/6)^{${n - k}}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.1 第 7 题：超几何（验收抽样） */
  bank.m2.push({ sec: '2.1', obj: 2, src: '习题 2.1 第 7 题', gen(rng) {
    const N = 100, D = ri(rng, 5, 15), n = 5, k = ri(rng, 0, 1);
    const ans = C(D, k) * C(N - D, n - k) / C(N, n);
    return {
      text: `一批产品共 ${N} 件，其中 ${D} 件不合格。从中任取 ${n} 件检验，求其中恰有 ${k} 件不合格品的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：不放回抽样，合格品数服从超几何分布。',
        '公式：$P(X=k)=\\dfrac{\\binom{D}{k}\\binom{N-D}{n-k}}{\\binom{N}{n}}$。',
        `关键步骤：$\\binom{${D}}{${k}}\\binom{${N - D}}{${n - k}}/\\binom{${N}}{${n}}$`
      ],
      solution: `$P(X=${k})=\\binom{${D}}{${k}}\\binom{${N - D}}{${n - k}}/\\binom{${N}}{${n}}=${fmtP(ans)}$。注意这是超几何而非二项（不放回）。`
    };
  } });

  /* 习题 2.1 第 10 题：分布函数区间概率 */
  bank.m2.push({ sec: '2.1', obj: 1, src: '习题 2.1 第 10 题', gen(rng) {
    const be = Math.round((0.03 + rng() * 0.05) * 100) / 100;      /* β：较小 */
    const al = Math.round((be + 0.02 + rng() * 0.08) * 100) / 100;  /* α > β，保证概率非负 */
    const ans = al - be;
    return {
      text: `设 $P\\{X\\ge x_{1}\\}=1-\\alpha$，$P\\{X\\le x_{2}\\}=1-\\beta$，其中 $x_{1}\lt x_{2}$。若 $\\alpha=${al}$，$\\beta=${be}$，求 $P\\{x_{1}\lt X\lt x_{2}\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：把两个已知条件都换成「小于」的形式：$P\\{X\lt x_1\\}=\\alpha$，$P\\{X\\le x_2\\}=1-\\beta$。',
        '公式：$P\\{x_1\lt X\lt x_2\\}=P\\{X\lt x_2\\}-P\\{X\lt x_1\\}=(1-\\beta)-\\alpha$。',
        `关键步骤：$(1-${be})-${al}$`
      ],
      solution: `$P\\{X\lt x_1\\}=1-P\\{X\\ge x_1\\}=\\alpha=${al}$；$P\\{X\lt x_2\\}=P\\{X\\le x_2\\}=1-\\beta=${fmtQ(1 - be)}$（连续型）。故 $P\\{x_1\lt X\lt x_2\\}=${fmtQ(1 - be)}-${al}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.3 第 3 题：方差的线性变换 */
  bank.m2.push({ sec: '2.3', obj: 2, src: '习题 2.3 第 3 题', gen(rng) {
    const ex = ri(rng, -3, 3), a = ri(rng, 2, 4), b = ri(rng, 1, 5);
    const ex2 = ex * ex + ri(rng, 2, 9);          /* 保证 E(X²) > [E(X)]²，方差为正 */
    const varx = ex2 - ex * ex;
    const ans = a * a * varx;
    return {
      text: `已知 $E(X)=${ex}$，$E(X^{2})=${ex2}$，求 $\\mathrm{Var}(${b}-${a}X)$（保留 4 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：先由 $E(X)$、$E(X^{2})$ 求 $\\mathrm{Var}(X)$，再用方差的线性变换性质。',
        '公式：$\\mathrm{Var}(X)=E(X^{2})-[E(X)]^{2}$；$\\mathrm{Var}(b-aX)=a^{2}\\mathrm{Var}(X)$。',
        `关键步骤：$\\mathrm{Var}(X)=${ex2}-${ex * ex}=${fmtQ(varx)}$，再乘 ${a}²=${a * a}`
      ],
      solution: `$\\mathrm{Var}(X)=${ex2}-(${ex})^{2}=${fmtQ(varx)}$。常数项不影响方差、系数平方放大：$\\mathrm{Var}(${b}-${a}X)=${a}^{2}\\times ${fmtQ(varx)}=${fmtQ(ans)}$。`
    };
  } });

  /* 习题 2.3 第 4 题：0-1 分布由 E=3Var 求参数 */
  bank.m2.push({ sec: '2.3', obj: 2, src: '习题 2.3 第 4 题', gen(rng) {
    const r = pick(rng, [2, 3, 4, 5]);
    /* E(X)=p, Var(X)=p(1-p)，p = r·p(1-p) → p = 1 - 1/r */
    const p = 1 - 1 / r;
    return {
      text: `设 $P\\{X=0\\}=1-P\\{X=1\\}$（即 X 服从 0-1 分布）。若 $E(X)=${r}\\,\\mathrm{Var}(X)$，求 $P\\{X=0\\}$（6 位小数）。`,
      type: 'calc', ans: 1 - p,
      hints: [
        '思路：设 $P\\{X=1\\}=p$，则 $E(X)=p$，$\\mathrm{Var}(X)=p(1-p)$。',
        `公式：$p=${r}p(1-p)\\Rightarrow p=1-\\frac{1}{${r}}$（p≠0）。`,
        `关键步骤：$p=1-1/${r}=${fmtQ(p)}$，故 $P\\{X=0\\}=1-p$`
      ],
      solution: `设 $P\\{X=1\\}=p$，则 $p=${r}p(1-p)$，解得 $p=1-1/${r}=${fmtQ(p)}$，故 $P\\{X=0\\}=1-p=${fmtP(1 - p)}$。`
    };
  } });

  /* 习题 2.3 第 14 题：切比雪夫不等式应用 */
  bank.m2.push({ sec: '2.3', obj: 2, src: '习题 2.3 第 14 题', gen(rng) {
    const mu = ri(rng, 5, 9), sd = pick(rng, [0.5, 0.7, 1.2]), k = pick(rng, [2, 3]);
    const eps = k * sd;
    const ans = 1 - sd * sd / (eps * eps);
    return {
      text: `已知某指标 X 的均值 $\\mu=${mu}$、标准差 $\\sigma=${sd}$。利用切比雪夫不等式估计 $P(|X-${mu}|<${fmtQ(eps)})$ 的下界（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：切比雪夫不等式给出 $P(|X-\\mu|\\ge \\varepsilon)\\le \\sigma^{2}/\\varepsilon^{2}$，取对立事件。',
        '公式：$P(|X-\\mu|\lt \\varepsilon)\\ge 1-\\dfrac{\\sigma^{2}}{\\varepsilon^{2}}$。',
        `关键步骤：$1-${sd}^{2}/${fmtQ(eps)}^{2}=1-${fmtQ(sd * sd)}/${fmtQ(eps * eps)}$`
      ],
      solution: `取 $\\varepsilon=${fmtQ(eps)}=${k}\\sigma$，则 $P(|X-${mu}|<${fmtQ(eps)})\\ge 1-\\sigma^{2}/\\varepsilon^{2}=1-1/${k * k}=${fmtP(ans)}$。注意这是<b>下界</b>，实际概率通常远大于它。`
    };
  } });

  /* 习题 2.4 第 2 题：二项分布（至少 k 件） */
  bank.m2.push({ sec: '2.4', obj: 2, src: '习题 2.4 第 2 题', gen(rng) {
    const n = ri(rng, 5, 8), p = pick(rng, [0.7, 0.8, 0.9]), k = ri(rng, 2, 3);
    const ans = 1 - K.binomCdf(k - 1, n, p);
    return {
      text: `一条自动化生产线上产品的一级品率为 ${p}，现随机检查 ${n} 件，求至少有 ${k} 件一级品的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：$X\\sim b(n,p)$，「至少 k 件」= 1 − P(X ≤ k−1)。',
        '公式：$P(X\\ge k)=1-\\sum_{i=0}^{k-1}\\binom{n}{i}p^{i}(1-p)^{n-i}$。',
        `关键步骤：$1-P(X\\le ${k - 1})=1-${fmtQ(K.binomCdf(k - 1, n, p))}$`
      ],
      solution: `$X\\sim b(${n},${p})$，$P(X\\ge ${k})=1-P(X\\le ${k - 1})=1-${fmtQ(K.binomCdf(k - 1, n, p))}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.4 第 4 题：订座问题 */
  bank.m2.push({ sec: '2.4', obj: 2, src: '习题 2.4 第 4 题', gen(rng) {
    const seat = pick(rng, [50, 60, 80]), over = ri(rng, 2, 4), p = pick(rng, [0.1, 0.15, 0.2]);
    const n = seat + over;
    /* 来客数 X~b(n, 1-p)，座位不够 ⇔ X > seat ⇔ 不来人数 < over */
    const ans = K.binomCdf(over - 1, n, p);
    return {
      text: `经验表明：预定餐厅座位而不来就餐的顾客比例为 ${p}。餐厅有 ${seat} 个座位，但预定了 ${n} 位顾客。求座位不够用的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：设不来的顾客数为 Y，则 $Y\\sim b(n,p)$；座位不够 ⇔ 来客数超过座位数 ⇔ 不来人数少于超订数。',
        `公式：$P(\\text{不够})=P(Y\lt ${over})=\\sum_{i=0}^{${over - 1}}\\binom{${n}}{i}${p}^{i}(1-${p})^{${n}-i}$。`,
        `关键步骤：$P(Y\\le ${over - 1})=${fmtQ(ans)}$`
      ],
      solution: `不来人数 $Y\\sim b(${n},${p})$。座位不够 ⇔ 实际到店 ${n}-Y>${seat} ⇔ $Y\lt ${over}$。故 $P=P(Y\\le ${over - 1})=${fmtP(ans)}$。这是超订策略的定量依据。`
    };
  } });

  /* 习题 2.4 第 5 题：由 E、Var 反求二项参数 */
  bank.m2.push({ sec: '2.4', obj: 2, src: '习题 2.4 第 5 题', gen(rng) {
    const n = ri(rng, 4, 12), p = pick(rng, [0.2, 0.3, 0.4, 0.5, 0.6]);
    const ex = n * p, vx = n * p * (1 - p);
    return {
      text: `设 $X\\sim b(n,p)$，已知 $E(X)=${fmtQ(ex)}$，$\\mathrm{Var}(X)=${fmtQ(vx)}$，求 $n$（整数）。`,
      type: 'calc', ans: n,
      hints: [
        '思路：二项分布 $E=np$、$\\mathrm{Var}=np(1-p)$，两式相除得 $1-p$。',
        '公式：$p=1-\\dfrac{\\mathrm{Var}}{E}$，$n=\\dfrac{E}{p}$。',
        `关键步骤：$p=1-${fmtQ(vx)}/${fmtQ(ex)}=${fmtQ(p)}$，$n=${fmtQ(ex)}/${fmtQ(p)}$`
      ],
      solution: `$\\mathrm{Var}/E=1-p=${fmtQ(vx / ex)}$，故 $p=${fmtQ(p)}$；$n=E/p=${fmtQ(ex)}/${fmtQ(p)}=${n}$。`
    };
  } });

  /* 习题 2.6 第 1 题：泊松分布 */
  bank.m2.push({ sec: '2.6', obj: 2, src: '习题 2.6 第 1 题', gen(rng) {
    const lam = pick(rng, [2, 2.5, 3, 4, 5]), k = ri(rng, 0, 3);
    const ans = K.poissonPmf(k, lam);
    return {
      text: `设 $X\\sim P(\\lambda=${lam})$，求 $P(X=${k})$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：泊松分布律 $p_k=\\lambda^{k}e^{-\\lambda}/k!$。',
        '公式：$P(X=k)=\\dfrac{\\lambda^{k}}{k!}e^{-\\lambda}$。',
        `关键步骤：$${lam}^{${k}}e^{-${lam}}/${k}!$`
      ],
      solution: `$P(X=${k})=${lam}^{${k}}e^{-${lam}}/${k}!=${fmtP(ans)}$。泊松分布满足 $E(X)=\\mathrm{Var}(X)=\\lambda=${lam}$。`
    };
  } });

  /* ================= 模块三：多维随机变量 ================= */

  /* 习题 3.1 第 8 题：正方形均匀 → 圆内概率 */
  bank.m3.push({ sec: '3.1', obj: 2, src: '习题 3.1 第 8 题', gen(rng) {
    const a = pick(rng, [1, 2, 3]);           /* 正方形半边长 */
    const r = pick(rng, [0.5, 1, 1.5]);
    const rr = Math.min(r, a);
    const ans = Math.PI * rr * rr / (4 * a * a);
    return {
      text: `设 $(X,Y)$ 在边长为 ${2 * a}、中心在原点的正方形区域内服从均匀分布，求 $P\\{X^{2}+Y^{2}\\le ${fmtQ(rr * rr)}\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：均匀分布的概率 = 面积比。事件区域是半径 r 的圆（在正方形内）。',
        '公式：$P=\\dfrac{\\pi r^{2}}{(2a)^{2}}$。',
        `关键步骤：$\\pi\\cdot ${fmtQ(rr)}²/${(2 * a) * (2 * a)}$`
      ],
      solution: `正方形面积 ${(2 * a) * (2 * a)}，圆面积 $\\pi r^{2}=\\pi\\cdot ${fmtQ(rr * rr)}$，故 $P=${fmtP(ans)}$。当 $r\\le a$ 时圆完全在正方形内。`
    };
  } });

  /* 习题 3.2 第 15 题：线段上两点距离 */
  bank.m3.push({ sec: '3.2', obj: 2, src: '习题 3.2 第 15 题', gen(rng) {
    const c = pick(rng, [0.2, 0.25, 1 / 3, 0.4, 0.6, 0.75]);
    /* U,V ~ U(0,1/2) 独立，距离 D=U+V：c≤1/2 时 P=2c²；c>1/2 时 P=1−2(1−c)² */
    const ans = c <= 0.5 ? 2 * c * c : 1 - 2 * (1 - c) * (1 - c);
    return {
      text: `在长为 1 的线段的中点两边随机地各取一点，求两点间的距离小于 ${fmtQ(c)} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：设两点到中点的距离为 U、V，各自均匀分布于 (0,1/2) 且独立；距离 $D=U+V$。',
        '公式：样本空间是边长 1/2 的正方形（面积 1/4）。$c\\le 1/2$ 时 $P=2c^{2}$；$c>1/2$ 时 $P=1-2(1-c)^{2}$。',
        `关键步骤：c = ${fmtQ(c)}，${c <= 0.5 ? `$P=2\\times ${fmtQ(c)}^{2}$` : `$P=1-2(1-${fmtQ(c)})^{2}$`}`
      ],
      solution: `样本空间面积 1/4。$U+V\lt c$ 的区域面积：${c <= 0.5 ? `三角形 $c^{2}/2=${fmtQ(c * c / 2)}$，故 $P=${fmtQ(c * c / 2)}/(1/4)=${fmtP(ans)}$` : `正方形减去右上角三角形 $(1-c)^{2}/2=${fmtQ((1 - c) * (1 - c) / 2)}$，故 $P=1-${fmtQ((1 - c) * (1 - c) / 2)}/(1/4)=${fmtP(ans)}$`}。`
    };
  } });

  /* 习题 3.3 第 11 题：三个 U(0,1) 的最大者 */
  bank.m3.push({ sec: '3.3', obj: 2, src: '习题 3.3 第 11 题', gen(rng) {
    const n = 3;
    /* P(max > 其余之和) = n·∫₀¹ f(x)·P(其余之和<x) dx，其中 P(两U之和<x)=x²/2 (x≤1) */
    const ans = n * K.simpson(x => (x * x / 2) * 1, 0, 1) / 1;
    return {
      text: `设 $X_1,X_2,X_3$ 相互独立且都服从 $U(0,1)$，求三者中最大者大于其他两者之和的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：按谁是最大者分 3 种互斥情形；固定最大者为 x，其余两个之和 < x 的概率为 $x^{2}/2$（x≤1）。',
        '公式：$P=3\\int_{0}^{1}\\frac{x^{2}}{2}\\,\\mathrm{d}x=\\frac{1}{2}$。',
        '关键步骤：$3\\times \\frac{1}{2}\\times \\frac{1}{3}=\\frac{1}{2}$'
      ],
      solution: `固定最大者取值为 x（密度 1），其余两者之和 < x 的概率为 $x^{2}/2$（x≤1）。三种谁最大的情形等概率，故 $P=3\\int_0^1 \\frac{x^2}{2}dx=3\\cdot\\frac{1}{6}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.3 第 13 题：元件系统寿命（串联/并联） */
  bank.m3.push({ sec: '3.3', obj: 2, src: '习题 3.3 第 13 题', gen(rng) {
    const lam = pick(rng, [0.1, 0.2, 0.5]), t = pick(rng, [1, 2, 3]), mode = pick(rng, ['series', 'parallel']);
    const p1 = Math.exp(-lam * t);                 /* 单个元件寿命 > t */
    const ans = mode === 'series' ? Math.pow(p1, 3) : 1 - Math.pow(1 - p1, 3);
    return {
      text: `某设备装有 3 个同类元件，元件工作相互独立，寿命都服从参数 $\\lambda=${lam}$ 的指数分布。若 3 个元件${mode === 'series' ? '串联（任一损坏则系统失效）' : '并联（全部损坏才失效）'}，求系统寿命超过 ${t} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：单个元件寿命超过 t 的概率为 $e^{-\\lambda t}$；串联取最小值，并联取最大值。',
        `公式：${mode === 'series' ? '串联 $P=e^{-3\\lambda t}$' : '并联 $P=1-(1-e^{-\\lambda t})^{3}$'}。`,
        `关键步骤：$e^{-${lam}\\times ${t}}=${fmtQ(p1)}$`
      ],
      solution: `单件 $P(T>${t})=e^{-${lam}\\times${t}}=${fmtQ(p1)}$。${mode === 'series' ? `串联寿命为最小值：$P=e^{-3\\lambda t}=${fmtP(ans)}$` : `并联寿命为最大值：$P=1-(1-${fmtQ(p1)})^{3}=${fmtP(ans)}$`}。`
    };
  } });

  /* 习题 3.4 第 2 题：n 颗骰子点数和的期望与方差 */
  bank.m3.push({ sec: '3.4', obj: 2, src: '习题 3.4 第 2 题', gen(rng) {
    const n = ri(rng, 2, 6);
    const ex = 3.5 * n, vx = (35 / 12) * n;
    const askVar = rng() < 0.5;
    return {
      text: `求掷 ${n} 颗均匀骰子出现点数之和的${askVar ? '方差' : '数学期望'}（保留 4 位小数）。`,
      type: 'calc', ans: askVar ? vx : ex,
      hints: [
        '思路：单颗骰子 $E=3.5$、$\\mathrm{Var}=35/12$；独立时和的期望、方差都可加。',
        '公式：$E(\\Sigma X_i)=nE(X_1)$，$\\mathrm{Var}(\\Sigma X_i)=n\\mathrm{Var}(X_1)$（独立）。',
        `关键步骤：${askVar ? `$${n}\\times 35/12$` : `$${n}\\times 3.5$`}`
      ],
      solution: `单颗 $E=3.5$、$\\mathrm{Var}=35/12\\approx 2.9167$。由独立可加性，${askVar ? `$\\mathrm{Var}=${n}\\times 35/12=${fmtQ(vx)}$` : `$E=${n}\\times 3.5=${fmtQ(ex)}$`}。`
    };
  } });

  /* 习题 3.4 第 4 题：n 个点中最远两点距离的期望 */
  bank.m3.push({ sec: '3.4', obj: 2, src: '习题 3.4 第 4 题', gen(rng) {
    const n = ri(rng, 2, 6);
    const ans = (n - 1) / (n + 1);
    return {
      text: `在区间 (0,1) 上随机地取 ${n} 个点（独立均匀），求相距最远的两点之间的距离的数学期望（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：极差 $R=X_{(n)}-X_{(1)}$，$E(R)=E(X_{(n)})-E(X_{(1)})$。',
        '公式：$E(X_{(k)})=\\dfrac{k}{n+1}$，故 $E(R)=\\dfrac{n-1}{n+1}$。',
        `关键步骤：$(${n}-1)/(${n}+1)$`
      ],
      solution: `次序统计量 $E(X_{(n)})=n/(n+1)$，$E(X_{(1)})=1/(n+1)$，故 $E(R)=(n-1)/(n+1)=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.4 第 1 题：掷骰子两次的最小点数 */
  bank.m3.push({ sec: '3.4', obj: 2, src: '习题 3.4 第 1 题', gen(rng) {
    const n = 2;
    let e = 0;
    for (let k = 1; k <= 6; k++) e += k * (Math.pow((7 - k) / 6, n) - Math.pow((6 - k) / 6, n));
    return {
      text: `掷一颗均匀骰子 ${n} 次，其最小点数记为 X，求 $E(X)$（保留 4 位小数）。`,
      type: 'calc', ans: e,
      hints: [
        '思路：$P(X\\ge k)=((7-k)/6)^{n}$，再用 $E(X)=\\sum_{k=1}^{6}P(X\\ge k)$。',
        '公式：$E(X)=\\sum_{k\\ge 1}P(X\\ge k)$（非负整数变量）。',
        '关键步骤：逐项累加 $P(X\\ge 1)+\\cdots+P(X\\ge 6)$'
      ],
      solution: `$P(X\\ge k)=((7-k)/6)^{${n}}$，$E(X)=\\sum_{k=1}^{6}P(X\\ge k)=${fmtQ(e)}$。（这是「最小值」的期望，比单次期望 3.5 小，符合直觉。）`
    };
  } });

  /* 习题 3.5 第 1 题：条件期望（回归） */
  bank.m3.push({ sec: '3.5', obj: 2, src: '习题 3.5 第 1 题', gen(rng) {
    const a = pick(rng, [0.5, 1, 2]);
    /* X~U(0,1), Y|X=x ~ U(0, x) ⇒ E[Y|X=x] = x/2 */
    const x0 = pick(rng, [0.2, 0.4, 0.6, 0.8]);
    const ans = x0 / 2;
    return {
      text: `设 $X\\sim U(0,1)$，给定 $X=x$ 时 $Y$ 服从 $U(0,x)$。求条件期望 $E[Y\\mid X=${x0}]$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：条件分布是 $U(0,x)$，其期望就是区间中点。',
        '公式：$E[Y\\mid X=x]=\\dfrac{0+x}{2}=\\dfrac{x}{2}$。',
        `关键步骤：$${x0}/2$`
      ],
      solution: `给定 $X=x$，$Y\\sim U(0,x)$，故 $E[Y|X=x]=x/2$。代入 $x=${x0}$ 得 <b>${fmtP(ans)}</b>。注意 $E[Y|X]$ 是 X 的函数（随机变量），而 $E(Y)=E[E(Y|X)]=1/4$。`
    };
  } });

  /* 习题 3.4 第 7 题：三角形区域均匀 */
  bank.m3.push({ sec: '3.4', obj: 2, src: '习题 3.4 第 7 题', gen(rng) {
    /* 顶点 (0,1),(1,0),(1,1)，面积 1/2，密度 2 */
    /* E(X)=∬x·2 dA over D; D: 0≤x≤1, 1-x≤y≤1 */
    const ex = 2 * K.simpson(x => x * (1 - (1 - x)), 0, 1);
    const ey = 2 * K.simpson(x => (1 * 1 - (1 - x) * (1 - x)) / 2, 0, 1);
    const exy = 2 * K.simpson(x => x * (1 - (1 - x) * (1 - x)) / 2, 0, 1);
    const vx = 2 * K.simpson(x => x * x * x, 0, 1) - ex * ex;
    const cov = exy - ex * ey;
    const ans = cov;
    return {
      text: `设 $(X,Y)$ 服从以 $(0,1),(1,0),(1,1)$ 为顶点的三角形区域上的均匀分布，求 $\\mathrm{Cov}(X,Y)$（保留 4 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：三角形面积 1/2，故密度 $f=2$；区域可写为 $0\\le x\\le 1,\\ 1-x\\le y\\le 1$。',
        '公式：$\\mathrm{Cov}(X,Y)=E(XY)-E(X)E(Y)$。',
        `关键步骤：$E(X)=${fmtQ(ex)}$，$E(Y)=${fmtQ(ey)}$，$E(XY)=${fmtQ(exy)}$`
      ],
      solution: `密度 $f=2$。$E(X)=${fmtQ(ex)}$，$E(Y)=${fmtQ(ey)}$，$E(XY)=${fmtQ(exy)}$，故 $\\mathrm{Cov}=${fmtQ(exy)}-${fmtQ(ex)}×${fmtQ(ey)}=${fmtQ(ans)}$。协方差为负——X 越大 Y 的取值区间越靠下。`
    };
  } });

  /* 习题 3.3 第 9 题：独立和的卷积（U+U） */
  bank.m3.push({ sec: '3.3', obj: 2, src: '习题 3.3 第 9 题', gen(rng) {
    const z = pick(rng, [0.3, 0.5, 0.8, 1.2, 1.5, 1.8]);
    const ans = z <= 1 ? z : 2 - z;
    return {
      text: `设 X、Y 相互独立且都服从 $U(0,1)$，$Z=X+Y$。求 $f_{Z}(${z})$（保留 4 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：两个 U(0,1) 之和是三角分布：$f_Z(z)=z$（0≤z≤1），$2-z$（1<z≤2）。',
        '公式：$f_{Z}(z)=\\int f_X(x)f_Y(z-x)dx$。',
        `关键步骤：z = ${z} ${z <= 1 ? '≤ 1，用 f=z' : '> 1，用 f=2−z'}`
      ],
      solution: `卷积得三角密度：$f_Z(z)=z$（$0\\le z\\le 1$），$f_Z(z)=2-z$（$1\lt z\\le 2$）。代入 $z=${z}$ 得 <b>${fmtQ(ans)}</b>。$E(Z)=1$，$\\mathrm{Var}(Z)=1/6$。`
    };
  } });

  /* ================= 模块四：大数定律与中心极限定理 ================= */

  /* 习题 4.4 第 1 题：CLT 近似二项 */
  bank.m4.push({ sec: '4.4', obj: 2, src: '习题 4.4 第 1 题', gen(rng) {
    const n = 100, p = pick(rng, [0.2, 0.3, 0.5]), k = ri(rng, 20, 35);
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    const ans = K.normCdf((k + 0.5 - mu) / sd);
    return {
      text: `某保险公司统计表明索赔户中被盗索赔户占 ${p}。现抽查 ${n} 个索赔户，用中心极限定理（带连续性修正）求被盗索赔户不超过 ${k} 户的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：$X\\sim b(n,p)$，n 大时用正态近似，$X\\le k$ 修正为 $X\\le k+0.5$。',
        '公式：$P(X\\le k)\\approx \\Phi\\!\\left(\\dfrac{k+0.5-np}{\\sqrt{np(1-p)}}\\right)$。',
        `关键步骤：$np=${fmtQ(mu)}$，$\\sqrt{npq}=${fmtQ(sd)}$，z = ${fmtQ((k + 0.5 - mu) / sd)}`
      ],
      solution: `$np=${fmtQ(mu)}$，$\\sqrt{npq}=${fmtQ(sd)}$。带连续性修正：$P(X\\le ${k})\\approx \\Phi((${k}+0.5-${fmtQ(mu)})/${fmtQ(sd)})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 4.4 第 5 题：掷骰子和超过某值 */
  bank.m4.push({ sec: '4.4', obj: 2, src: '习题 4.4 第 5 题', gen(rng) {
    const n = pick(rng, [60, 80, 100]), s = pick(rng, [280, 300, 320]);
    const mu = 3.5 * n, var1 = 35 / 12, sd = Math.sqrt(n * var1);
    const ans = 1 - K.normCdf((s + 0.5 - mu) / sd);
    return {
      text: `连续地掷一枚均匀骰子 ${n} 次，用中心极限定理求点数之和超过 ${s} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：单次 $E=3.5$、$\\mathrm{Var}=35/12$；和 $S_n$ 近似正态。',
        '公式：$P(S_n>s)\\approx 1-\\Phi\\!\\left(\\dfrac{s+0.5-n\\mu}{\\sqrt{n}\\sigma}\\right)$。',
        `关键步骤：$n\\mu=${fmtQ(mu)}$，$\\sqrt{n}\\sigma=${fmtQ(sd)}$`
      ],
      solution: `$E(S)=${fmtQ(mu)}$，$\\mathrm{Var}(S)=${fmtQ(n * var1)}$，$\\sigma_S=${fmtQ(sd)}$。$P(S>${s})\\approx 1-\\Phi((${s}+0.5-${fmtQ(mu)})/${fmtQ(sd)})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 4.4 第 7 题：U(0,5) 的算术平均 */
  bank.m4.push({ sec: '4.4', obj: 2, src: '习题 4.4 第 7 题', gen(rng) {
    const n = pick(rng, [36, 48, 60]), a = pick(rng, [3, 5, 8]);
    const mu = a / 2, sd1 = a / Math.sqrt(12), sd = sd1 / Math.sqrt(n);
    const x = pick(rng, [2.4, 2.6, 2.8]);
    const ans = K.normCdf((x - mu) / sd);
    return {
      text: `设 $X_1,\\dots,X_{${n}}$ 独立同分布，共同分布为 $U(0,${a})$。用中心极限定理求其算术平均不超过 ${x} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：$U(0,a)$ 的 $E=a/2$、$\\mathrm{Var}=a^{2}/12$；样本均值的标准差为 $\\sigma/\\sqrt{n}$。',
        '公式：$P(\\bar X\\le x)\\approx \\Phi\\!\\left(\\dfrac{x-\\mu}{\\sigma/\\sqrt{n}}\\right)$。',
        `关键步骤：$\\mu=${fmtQ(mu)}$，$\\sigma/\\sqrt{n}=${fmtQ(sd)}$`
      ],
      solution: `$\\mu=${fmtQ(mu)}$，$\\sigma=${fmtQ(sd1)}$，$\\sigma_{\\bar X}=${fmtQ(sd)}$。$P(\\bar X\\le ${x})\\approx \\Phi((${x}-${fmtQ(mu)})/${fmtQ(sd)})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 4.4 第 8 题：泊松和 */
  bank.m4.push({ sec: '4.4', obj: 2, src: '习题 4.4 第 8 题', gen(rng) {
    const lam = pick(rng, [2, 3]), n = pick(rng, [180, 365]), k = Math.round(n * lam + 1.2 * Math.sqrt(n * lam));
    const mu = n * lam, sd = Math.sqrt(n * lam);
    const ans = 1 - K.normCdf((k + 0.5 - mu) / sd);
    return {
      text: `某汽车销售点每天出售的汽车数服从参数 $\\lambda=${lam}$ 的泊松分布。若连续经营 ${n} 天，用中心极限定理求总销量超过 ${k} 辆的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：泊松分布 $E=\\mathrm{Var}=\\lambda$，独立和仍近似正态。',
        '公式：$P(S_n>k)\\approx 1-\\Phi\\!\\left(\\dfrac{k+0.5-n\\lambda}{\\sqrt{n\\lambda}}\\right)$。',
        `关键步骤：$n\\lambda=${fmtQ(mu)}$，$\\sqrt{n\\lambda}=${fmtQ(sd)}$`
      ],
      solution: `$E(S)=${fmtQ(mu)}$，$\\mathrm{Var}(S)=${fmtQ(mu)}$。$P(S>${k})\\approx 1-\\Phi((${k}+0.5-${fmtQ(mu)})/${fmtQ(sd)})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 4.3 第 4 题：伯努利频率（切比雪夫估计 n） */
  bank.m4.push({ sec: '4.3', obj: 2, src: '习题 4.3 第 4 题', gen(rng) {
    const p = pick(rng, [0.2, 0.3, 0.5]), eps = pick(rng, [0.01, 0.02, 0.05]);
    const ans = Math.ceil(p * (1 - p) / (0.05 * eps * eps));   /* 要求概率 ≥ 0.95 */
    return {
      text: `在伯努利试验中事件 A 出现的概率为 ${p}。用切比雪夫不等式估计：至少要做多少次试验，才能使频率与概率的偏差小于 ${eps} 的概率不小于 0.95？（求最小整数 n）`,
      type: 'calc', ans,
      hints: [
        '思路：频率 $f_n$ 的 $E=p$、$\\mathrm{Var}=pq/n$，要求 $P(|f_n-p|\lt \\varepsilon)\\ge 0.95$。',
        '公式：$1-\\dfrac{pq}{n\\varepsilon^{2}}\\ge 0.95\\Rightarrow n\\ge \\dfrac{pq}{0.05\\varepsilon^{2}}$。',
        `关键步骤：$pq/(0.05\\varepsilon^{2})=${fmtQ(p * (1 - p) / (0.05 * eps * eps))}$`
      ],
      solution: `由切比雪夫不等式 $P(|f_n-p|\lt \\varepsilon)\\ge 1-pq/(n\\varepsilon^{2})$。令 $1-pq/(n\\varepsilon^{2})\\ge 0.95$ 得 $n\\ge pq/(0.05\\varepsilon^{2})=${fmtQ(p * (1 - p) / (0.05 * eps * eps))}$，故最小整数 $n=${ans}$。这是保守估计——CLT 给出的样本量通常小得多。`
    };
  } });

  /* 习题 4.3 第 9 题：泊松序列是否满足大数定律 */
  bank.m4.push({ sec: '4.3', obj: 1, src: '习题 4.3 第 9 题', gen(rng) {
    const c = pick(rng, [1, 2]);
    return {
      text: `设 $\\{X_n\\}$ 独立，$X_n$ 服从参数为 ${c}n 的泊松分布。问 $\\{X_n\\}$ 是否服从（弱）大数定律？`,
      type: 'choice',
      ans: c === 1 ? '不服从' : '不服从',
      options: ['服从', '不服从'],
      hints: [
        '思路：弱大数定律要求 $\\frac{1}{n}\\sum_{k=1}^{n}(X_k-E X_k)\\xrightarrow{P}0$，需比较方差与 $n^2$。',
        '公式：$\\mathrm{Var}(X_k)=k$，$\\frac{1}{n^{2}}\\sum_{k=1}^{n}k=\\frac{n+1}{2n}\\to\\frac12\\ne 0$。',
        '关键步骤：方差之和与 n² 同阶，不满足马尔科夫/切比雪夫大数定律的条件'
      ],
      solution: `$\\mathrm{Var}(X_k)=k$（泊松分布），故 $\\frac{1}{n^{2}}\\sum_{k=1}^{n}\\mathrm{Var}(X_k)=\\frac{n(n+1)/2}{n^{2}}\\to \\frac12\\ne 0$，不满足方差可和条件，**不服从**大数定律。直觉：$X_n$ 本身的波动与 n 同阶，无法被平均掉。`
    };
  } });

  /* 习题 4.2 第 13 题：独立正态之和 */
  bank.m4.push({ sec: '4.2', obj: 2, src: '习题 4.2 第 13 题', gen(rng) {
    const n = ri(rng, 3, 9), mu = pick(rng, [0, 1, 2]), sd = pick(rng, [1, 2]);
    const ans = n * mu;
    return {
      text: `设 $X_1,\\dots,X_{${n}}$ 独立同分布且都服从 $N(${mu},${sd * sd})$，求 $E\\left(\\sum_{i=1}^{${n}}X_i\\right)$（保留 4 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：期望的线性性（不要求独立）；正态之和仍为正态。',
        '公式：$E\\left(\\sum X_i\\right)=n\\mu$；$\\mathrm{Var}\\left(\\sum X_i\\right)=n\\sigma^{2}$。',
        `关键步骤：$${n}\\times ${mu}$`
      ],
      solution: `由期望线性性 $E(\\sum X_i)=${n}\\times ${mu}=${fmtQ(ans)}$。（独立时 $\\sum X_i\\sim N(${fmtQ(n * mu)},${fmtQ(n * sd * sd)})$，可用特征函数 $\\varphi(t)=\\prod e^{i\\mu t-\\sigma^{2}t^{2}/2}$ 验证。）`
    };
  } });

  /* 习题 4.2 第 6 题：二项可加性（特征函数） */
  bank.m4.push({ sec: '4.2', obj: 1, src: '习题 4.2 第 6 题', gen(rng) {
    const n = ri(rng, 3, 8), m = ri(rng, 2, 6), p = pick(rng, [0.2, 0.3, 0.5]);
    const ans = n + m;
    return {
      text: `设 $X\\sim b(${n},${p})$，$Y\\sim b(${m},${p})$，且 X 与 Y 独立。则 $X+Y$ 服从什么分布？请填写其参数 n（整数）。`,
      type: 'calc', ans,
      hints: [
        '思路：用特征函数 $\\varphi_{X+Y}=\\varphi_X\\cdot\\varphi_Y$。',
        '公式：二项分布 $\\varphi(t)=(1-p+pe^{it})^{n}$，乘积为 $(1-p+pe^{it})^{n+m}$。',
        `关键步骤：$n+m=${n}+${m}$`
      ],
      solution: `$\\varphi_{X+Y}(t)=(1-p+pe^{it})^{${n}}\\cdot(1-p+pe^{it})^{${m}}=(1-p+pe^{it})^{${n + m}}$，正是 $b(${n + m},${p})$ 的特征函数，故 $X+Y\\sim b(${n + m},${p})$。`
    };
  } });

  /* 习题 4.1 第 1 题：依概率收敛的性质 */
  bank.m4.push({ sec: '4.1', obj: 1, src: '习题 4.1 第 1 题', gen(rng) {
    return {
      text: '若 $X_n\\xrightarrow{P}X$ 且 $Y_n\\xrightarrow{P}Y$，则 $X_n+Y_n\\xrightarrow{P}X+Y$。这一结论说明？',
      type: 'choice',
      ans: '依概率收敛对加法封闭，可用于推导更复杂的收敛结论',
      options: ['依概率收敛对加法封闭，可用于推导更复杂的收敛结论',
               '依概率收敛与依分布收敛完全等价',
               '两个收敛序列的乘积一定不收敛',
               '依概率收敛不能用于极限运算'],
      hints: [
        '思路：$|X_n+Y_n-(X+Y)|\\le |X_n-X|+|Y_n-Y|$，再用联合界。',
        '公式：$P(|X_n+Y_n-X-Y|\\ge\\varepsilon)\\le P(|X_n-X|\\ge\\varepsilon/2)+P(|Y_n-Y|\\ge\\varepsilon/2)\\to 0$。',
        '关键步骤：把一个事件拆成两个小概率事件之和'
      ],
      solution: '依概率收敛对加法、减法、数乘封闭（乘积需额外条件），这使我们可以像处理普通极限一样处理依概率收敛。它是「依分布收敛」的基础，也是数理统计中相合性的常用工具。'
    };
  } });

  /* 习题 4.4 第 2 题：终端使用（CLT） */
  bank.m4.push({ sec: '4.4', obj: 2, src: '习题 4.4 第 2 题', gen(rng) {
    const n = pick(rng, [80, 100, 120]), p = pick(rng, [0.7, 0.8]), k = Math.round(n * p);
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
    const ans = 1 - K.normCdf((k + 0.5 - mu) / sd);
    return {
      text: `某计算机主机有 ${n} 个终端，每个终端有 ${p * 100}% 的时间被使用，各终端相互独立。用中心极限定理求同时被使用的终端数超过 ${k} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：$X\\sim b(n,p)$，用正态近似并做连续性修正。',
        '公式：$P(X>k)\\approx 1-\\Phi\\!\\left(\\dfrac{k+0.5-np}{\\sqrt{npq}}\\right)$。',
        `关键步骤：$np=${fmtQ(mu)}$，$\\sqrt{npq}=${fmtQ(sd)}$`
      ],
      solution: `$X\\sim b(${n},${p})$，$np=${fmtQ(mu)}$，$\\sqrt{npq}=${fmtQ(sd)}$。$P(X>${k})\\approx 1-\\Phi((${k}+0.5-${fmtQ(mu)})/${fmtQ(sd)})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 4.3 第 17 题：随机投点法计算定积分 */
  bank.m4.push({ sec: '4.3', obj: 2, src: '习题 4.3 第 17 题', gen(rng) {
    const n = pick(rng, [10000, 50000, 100000]);
    /* ∫₀¹ x² dx = 1/3；投点法标准误 = sqrt(pq/n) */
    const p = 1 / 3, q = 1 - p;
    const se = Math.sqrt(p * q / n);
    return {
      text: `用随机投点法计算 $\\int_{0}^{1}x^{2}\\,\\mathrm{d}x$：在单位正方形内均匀投 ${n} 个点，统计落在曲线 $y=x^{2}$ 下方的比例。该估计的标准误是多少（6 位小数）？`,
      type: 'calc', ans: se,
      hints: [
        '思路：投点法把积分化为频率，命中概率 $p=\\int_0^1 x^2dx=1/3$。',
        '公式：$\\mathrm{SE}=\\sqrt{\\dfrac{p(1-p)}{n}}$。',
        `关键步骤：$\\sqrt{(1/3)(2/3)/${n}}$`
      ],
      solution: `真实值 $\\int_0^1 x^2dx=1/3$。命中频率的标准误 $\\mathrm{SE}=\\sqrt{pq/n}=\\sqrt{(1/3)(2/3)/${n}}=${fmtP(se)}$。蒙特卡洛收敛速度只有 $n^{-1/2}$——这是它最大的局限。`
    };
  } });


  /* ---------- 第一章补充题（习题 1.1 / 1.3 / 1.4 / 1.5） ---------- */

  /* 习题 1.1 第 5 题：区间事件的并 */
  bank.m1.push({ sec: '1.1', obj: 1, src: '习题 1.1 第 5 题', gen(rng) {
    return {
      text: '设随机变量 $X$ 的样本空间为 $\\Omega=\\{0\\le X\\le 2\\}$，记事件 $A=\\{0.5\\lt X\\le 1\\}$、$B=\\{0.25\\le X\\lt 1.5\\}$。则 $A\\cup B$ 等于下列哪一项？',
      type: 'choice',
      ans: '$\\{0.25\\le X\\lt 1.5\\}=B$',
      options: [
        '$\\{0.25\\le X\\lt 1.5\\}=B$',
        '$\\{0.5\\lt X\\le 1\\}=A$',
        '$\\{0.25\\le X\\le 1\\}$',
        '$\\{0.5\\lt X\\lt 1.5\\}$'
      ],
      hints: [
        '思路：先比较两个区间的包含关系——A 的区间是否完全落在 B 内？',
        '公式：若 $A\\subset B$，则 $A\\cup B=B$；并集取「至少属于其一」的范围。',
        '关键步骤：$A=(0.5,1]\\subset[0.25,1.5)=B$，故并集就是 $B$。'
      ],
      solution: '因 $A\\subset B$，故 $A\\cup B=B=\\{0.25\\le X\\lt 1.5\\}$。同理 $A\\cap B=A=\\{0.5\\lt X\\le 1\\}$，$A-B=\\varnothing$。'
    };
  } });

  /* 习题 1.1 第 6 题：样本点与不可能事件 */
  bank.m1.push({ sec: '1.1', obj: 1, src: '习题 1.1 第 6 题', gen(rng) {
    const n = ri(rng, 3, 4);
    const ansS = `空事件 $\\varnothing$（$X$ 至多取 ${n}）`;
    const allBad = Array(n).fill(1).join(', ');
    return {
      text: `检查 ${n} 件产品，只区分合格品（记为 0）与不合格品（记为 1），设 $X$ 为这 ${n} 件产品中的不合格品数。则事件 $\\{X=${n + 1}\\}$ 是下列哪一项？`,
      type: 'choice',
      ans: ansS,
      options: [
        ansS,
        `含 1 个样本点 $\\{(${allBad})\\}$`,
        `含 ${n} 个样本点`,
        `含 ${n + 1} 个样本点`
      ],
      hints: [
        `思路：每件产品只有 0 或 1 两种结果，${n} 件产品的样本点共 $2^{${n}}$ 个，$X$ 只能取 $0\\sim ${n}$。`,
        `公式：$X$ 的取值范围是 $\\{0,1,\\dots,${n}\\}$，超出该范围的事件不含任何样本点。`,
        `关键步骤：$\\{X=${n + 1}\\}$ 不可能发生，故为 $\\varnothing$。`
      ],
      solution: `$X$ 是 ${n} 件产品中不合格品的个数，全部可能取值为 $0,1,\\dots,${n}$。因此 $\\{X=${n + 1}\\}$ 不含任何样本点，是不可能事件 $\\varnothing$（概率为 0）。`
    };
  } });

  /* 习题 1.3 第 3 题：按比例求二级品概率 */
  bank.m1.push({ sec: '1.3', obj: 2, src: '习题 1.3 第 3 题', gen(rng) {
    const a = ri(rng, 2, 4), b = ri(rng, 2, 3);
    const ans = 1 / (a + 1 + 1 / b);
    return {
      text: `一批产品分一、二、三级，其中一级品数量是二级品的 ${a} 倍，三级品数量是二级品的 $1/${b}$。从这批产品中随机抽取一件，求取到二级品的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：设二级品数量为 1 份，则一级品为 a 份、三级品为 1/b 份，三者之和为总数。',
        '公式：$P(\\text{二级})=\\dfrac{1}{a+1+1/b}$。',
        `关键步骤：$1/(${a}+1+1/${b})$`
      ],
      solution: `设二级品占 $p$，则一级品占 $${a}p$、三级品占 $p/${b}$。由 $${a}p+p+p/${b}=1$ 得 $p=1/(${a}+1+1/${b})=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.3 第 11 题：奇数次抛硬币正面多于反面 */
  bank.m1.push({ sec: '1.3', obj: 1, src: '习题 1.3 第 11 题', gen(rng) {
    const n = ri(rng, 3, 8);
    return {
      text: `掷 ${2 * n + 1} 次均匀硬币，求出现的正面数多于反面数的概率（6 位小数）。`,
      type: 'calc', ans: 0.5,
      hints: [
        '思路：正面数与反面数之和为奇数，二者不可能相等——必有一方严格多于另一方。',
        '公式：$P(\\text{正面多})+P(\\text{反面多})=1$，由对称性两者相等。',
        '关键步骤：$P(\\text{正面多})=1/2$（与 $n$ 的取值无关）。'
      ],
      solution: `掷奇数次时正面数与反面数不会相等，且「正面多」与「反面多」由硬币对称性等可能，故概率各为 $1/2=${fmtP(0.5)}$。这一结论对任意奇数次都成立。`
    };
  } });

  /* 习题 1.4 第 4 题：条件概率（寿命问题） */
  bank.m1.push({ sec: '1.4', obj: 2, src: '习题 1.4 第 4 题', gen(rng) {
    const pa = pick(rng, [0.7, 0.8, 0.9]);
    const pb = pick(rng, [0.4, 0.5, 0.6].filter(x => x < pa));
    const ans = pb / pa;
    return {
      text: `某种动物由出生活到 10 岁的概率为 ${pa}，活到 15 岁的概率为 ${pb}。求现年为 10 岁的这种动物还能活到 15 岁的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：记 A=「活到 10 岁」、B=「活到 15 岁」，显然 $B\\subset A$，所求为条件概率 $P(B\\mid A)$。',
        '公式：$P(B\\mid A)=\\dfrac{P(AB)}{P(A)}=\\dfrac{P(B)}{P(A)}$（因 $B\\subset A$）。',
        `关键步骤：$${pb}/${pa}=${fmtQ(ans)}$`
      ],
      solution: `因活到 15 岁必然先活到 10 岁，故 $B\\subset A$，$P(B\\mid A)=P(B)/P(A)=${pb}/${pa}=${fmtP(ans)}$。注意条件概率可能大于「无条件」的 ${pb}。`
    };
  } });

  /* 习题 1.4 第 8 题：由条件概率求并集概率 */
  bank.m1.push({ sec: '1.4', obj: 2, src: '习题 1.4 第 8 题', gen(rng) {
    let pa, pba, pab, pAB, pb, guard = 0;
    do {
      pa = pick(rng, [0.4, 0.5, 0.6]);
      pba = pick(rng, [0.25, 0.5]);
      pab = pick(rng, [0.2, 0.25, 0.5]);
      pAB = pa * pba;
      pb = pAB / pab;
    } while ((pb > 0.999 || pa + pb - pAB > 0.999) && ++guard < 400);
    const ans = pa + pb - pAB;
    return {
      text: `已知 $P(A)=${fmtQ(pa)}$，$P(B\\mid A)=${fmtQ(pba)}$，$P(A\\mid B)=${fmtQ(pab)}$，求 $P(A\\cup B)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：先用乘法公式求 $P(AB)$，再由 $P(A\\mid B)$ 反解 $P(B)$，最后用加法公式。',
        '公式：$P(AB)=P(A)P(B\\mid A)$；$P(B)=P(AB)/P(A\\mid B)$；$P(A\\cup B)=P(A)+P(B)-P(AB)$。',
        `关键步骤：$P(AB)=${fmtQ(pAB)}$，$P(B)=${fmtQ(pb)}$，$P(A\\cup B)=${fmtQ(ans)}$`
      ],
      solution: `$P(AB)=P(A)P(B\\mid A)=${fmtQ(pa)}\\times ${fmtQ(pba)}=${fmtQ(pAB)}$；由 $P(A\\mid B)=P(AB)/P(B)$ 得 $P(B)=${fmtQ(pAB)}/${fmtQ(pab)}=${fmtQ(pb)}$。故 $P(A\\cup B)=${fmtQ(pa)}+${fmtQ(pb)}-${fmtQ(pAB)}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.5 第 1 题：相互独立事件的并 */
  bank.m1.push({ sec: '1.5', obj: 2, src: '习题 1.5 第 1 题', gen(rng) {
    const p1 = pick(rng, [0.2, 0.25, 0.5]);
    const p2 = pick(rng, [0.3, 0.4, 0.5]);
    const p3 = pick(rng, [0.25, 0.5, 0.75]);
    const ans = 1 - (1 - p1) * (1 - p2) * (1 - p3);
    return {
      text: `三人独立地破译一个密码，他们各自能单独译出的概率分别为 ${fmtQ(p1)}、${fmtQ(p2)}、${fmtQ(p3)}。求此密码被译出的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：「被译出」的对立事件是「三人都没译出」，而三人独立。',
        '公式：$P(A\\cup B\\cup C)=1-P(A^{c})P(B^{c})P(C^{c})$。',
        `关键步骤：$1-${fmtQ(1 - p1)}\\times ${fmtQ(1 - p2)}\\times ${fmtQ(1 - p3)}$`
      ],
      solution: `三人独立，故 $P(\\text{都未译出})=${fmtQ(1 - p1)}\\times ${fmtQ(1 - p2)}\\times ${fmtQ(1 - p3)}=${fmtQ((1 - p1) * (1 - p2) * (1 - p3))}$，所求 $=1-${fmtQ((1 - p1) * (1 - p2) * (1 - p3))}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.5 第 14 题：由「至少命中一次」反解单次命中率 */
  bank.m1.push({ sec: '1.5', obj: 2, src: '习题 1.5 第 14 题', gen(rng) {
    const n = ri(rng, 3, 5), d = pick(rng, [2, 3, 4]);
    const ans = 1 - 1 / d;
    return {
      text: `一射手对同一目标独立地进行 ${n} 次射击，若至少命中一次的概率为 $1-\\left(\\frac{1}{${d}}\\right)^{${n}}$，求该射手单次射击的命中率 $p$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：「至少命中一次」的对立事件是「${n} 次全部脱靶」，脱靶概率为 $(1-p)^{${n}}$。`,
        '公式：$1-(1-p)^{n}=q \\Longrightarrow p=1-(1-q)^{1/n}$。',
        `关键步骤：$1-q=\\left(\\frac{1}{${d}}\\right)^{${n}}$，开 ${n} 次方得 $1-p=\\frac{1}{${d}}$，故 $p=1-\\frac{1}{${d}}$`
      ],
      solution: `由 $1-(1-p)^{${n}}=1-\\left(\\frac{1}{${d}}\\right)^{${n}}$ 得 $(1-p)^{${n}}=\\left(\\frac{1}{${d}}\\right)^{${n}}$，故 $1-p=\\frac{1}{${d}}$，$p=1-\\frac{1}{${d}}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 1.5 第 15 题：至少命中一次所需的最小次数 */
  bank.m1.push({ sec: '1.5', obj: 2, src: '习题 1.5 第 15 题', gen(rng) {
    const p = pick(rng, [0.1, 0.2, 0.25, 0.3]), q = pick(rng, [0.9, 0.95, 0.99]);
    const ans = Math.ceil(Math.log(1 - q) / Math.log(1 - p) - 1e-9);
    return {
      text: `每次射击的命中率为 ${p}。至少射击多少次，才能使「至少击中一次」的概率不小于 ${q}？（填整数）`,
      type: 'calc', ans,
      hints: [
        '思路：设射击 n 次，「至少击中一次」的概率为 $1-(1-p)^{n}$，令其不小于 q。',
        '公式：$1-(1-p)^{n}\\ge q \\Longrightarrow n\\ge \\dfrac{\\ln(1-q)}{\\ln(1-p)}$，取不小于该值的最小整数。',
        `关键步骤：$\\ln(${fmtQ(1 - q)})/\\ln(${fmtQ(1 - p)})=${fmtQ(Math.log(1 - q) / Math.log(1 - p))}$，向上取整`
      ],
      solution: `$1-(1-${p})^{n}\\ge ${q}$，即 $(1-${p})^{n}\\le ${fmtQ(1 - q)}$。取对数得 $n\\ge \\ln(${fmtQ(1 - q)})/\\ln(${fmtQ(1 - p)})=${fmtQ(Math.log(1 - q) / Math.log(1 - p))}$，故最少射击 ${ans} 次。`
    };
  } });

  /* ---------- 第二章补充题（习题 2.1 / 2.2 / 2.3 / 2.4 / 2.5 / 2.7） ---------- */

  /* 习题 2.1 第 11 题：次序统计量（中间数） */
  bank.m2.push({ sec: '2.1', obj: 2, src: '习题 2.1 第 11 题', gen(rng) {
    const n = ri(rng, 5, 7);
    const k = ri(rng, 2, n - 1);
    const ans = C(k - 1, 1) * C(n - k, 1) / C(n, 3);
    return {
      text: `从 $1,2,\\dots,${n}$ 这 ${n} 个数字中任取三个，按大小排列记为 $x_{1}\\lt x_{2}\\lt x_{3}$，令 $X=x_{2}$。求 $P\\{X=${k}\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：$X=${k}$ 意味着三个数中恰有一个小于 ${k}、一个大于 ${k}，另一个就是 ${k} 本身。`,
        '公式：$P\\{X=k\\}=\\dfrac{\\binom{k-1}{1}\\binom{n-k}{1}}{\\binom{n}{3}}$。',
        `关键步骤：$\\binom{${k - 1}}{1}\\binom{${n - k}}{1}/\\binom{${n}}{3}=${k - 1}\\times ${n - k}/${fmtQ(C(n, 3))}$`
      ],
      solution: `取法总数 $\\binom{${n}}{3}=${fmtQ(C(n, 3))}$ 种。要使中间数为 ${k}，须从 $1\\sim ${k - 1}$ 中取一个、$${k + 1}\\sim ${n}$ 中取一个，再取 ${k} 本身，共 $\\binom{${k - 1}}{1}\\binom{${n - k}}{1}=${(k - 1) * (n - k)}$ 种，故 $P=${(k - 1) * (n - k)}/${fmtQ(C(n, 3))}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.2 第 2 题：由分布列求数学期望 */
  bank.m2.push({ sec: '2.2', obj: 2, src: '习题 2.2 第 2 题', gen(rng) {
    const w = [];
    let s = 0;
    for (let i = 0; i < 6; i++) { const v = ri(rng, 1, 9); w.push(v); s += v; }
    let num = 0;
    for (let i = 0; i < 6; i++) num += i * w[i];
    const ans = num / s;
    const col = w.map((v, i) => `$P(X=${i})=${v}/${s}$`).join('，');
    return {
      text: `某服装店根据历年资料得知：一位顾客购买服装的件数 $X$ 的分布列为 ${col}。求顾客平均购买件数 $E(X)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：离散型随机变量的期望按「取值 × 概率」逐项相加。',
        '公式：$E(X)=\\sum_{i} i\\cdot P(X=i)$。',
        `关键步骤：$(0\\times ${w[0]}+1\\times ${w[1]}+2\\times ${w[2]}+3\\times ${w[3]}+4\\times ${w[4]}+5\\times ${w[5]})/${s}=${num}/${s}$`
      ],
      solution: `$E(X)=(0\\times ${w[0]}+1\\times ${w[1]}+2\\times ${w[2]}+3\\times ${w[3]}+4\\times ${w[4]}+5\\times ${w[5]})/${s}=${num}/${s}=${fmtA(ans)}$ 件。注意各概率之和为 ${s}/${s}=1。`
    };
  } });

  /* 习题 2.2 第 6 题：取到合格品前已取出的不合格品数期望 */
  bank.m2.push({ sec: '2.2', obj: 2, src: '习题 2.2 第 6 题', gen(rng) {
    const N = ri(rng, 8, 12), d = ri(rng, 2, 3);
    const ans = d / (N - d + 1);
    return {
      text: `有 ${N} 只同种电器元件，其中 ${d} 只不合格品。装配时从中任取一只，如是不合格品就扔掉重新任取，直到取到合格品为止。求在取到合格品之前已取出的不合格品只数的数学期望（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：设 $X$ 为已取出的不合格品只数，$X$ 取值 $0,1,\\dots,d$；先写出分布列再求期望。',
        '公式：$P(X=j)=\\dfrac{d!}{(d-j)!}\\cdot\\dfrac{N-d}{(N)_{j+1}}$；化简后 $E(X)=\\dfrac{d}{N-d+1}$。',
        `关键步骤：$E(X)=${d}/(${N}-${d}+1)=${d}/${N - d + 1}$`
      ],
      solution: `$X$ 的分布列为 $P(X=0)=${N - d}/${N}$，$P(X=1)=${d}/${N}\\times ${N - d}/${N - 1}$，……，$P(X=${d})=$ 逐次取到全部 ${d} 只不合格品。求和可得 $E(X)=${d}/(${N - d + 1})=${fmtA(ans)}$。直观上：把 ${d} 只不合格品与 ${N - d} 只合格品随机排列，合格品把序列分成 ${N - d + 1} 段，不合格品平均每段 $${d}/(${N - d + 1})$ 只。`
    };
  } });

  /* 习题 2.3 第 1 题：E(X)=Var(X)=λ 求 λ */
  bank.m2.push({ sec: '2.3', obj: 2, src: '习题 2.3 第 1 题', gen(rng) {
    const lam = ri(rng, 1, 5);
    const c = lam * lam - 2 * lam + 2;         /* E[(X-1)(X-2)] = λ²-2λ+2 */
    const ans = lam;
    return {
      text: `设随机变量 $X$ 满足 $E(X)=\\operatorname{Var}(X)=\\lambda$，已知 $E[(X-1)(X-2)]=${c}$，试求 $\\lambda$（填整数）。`,
      type: 'calc', ans,
      hints: [
        '思路：把 $E[(X-1)(X-2)]$ 展开成 $E(X^{2})-3E(X)+2$，再用 $\\operatorname{Var}(X)=E(X^{2})-[E(X)]^{2}$ 消去 $E(X^{2})$。',
        '公式：$E(X^{2})=\\lambda+\\lambda^{2}$，故 $E[(X-1)(X-2)]=\\lambda^{2}-2\\lambda+2$。',
        `关键步骤：解方程 $\\lambda^{2}-2\\lambda+2=${c}$，即 $(\\lambda-1)^{2}=${c - 1}$`
      ],
      solution: `$E(X^{2})=\\operatorname{Var}(X)+[E(X)]^{2}=\\lambda+\\lambda^{2}$，故 $E[(X-1)(X-2)]=E(X^{2})-3E(X)+2=\\lambda^{2}-2\\lambda+2=${c}$，即 $(\\lambda-1)^{2}=${c - 1}$。因 $\\lambda\\ge 0$ 取 $\\lambda=${ans}$。`
    };
  } });

  /* 习题 2.4 第 8 题：泊松分布相邻两项概率相等 */
  bank.m2.push({ sec: '2.4', obj: 2, src: '习题 2.4 第 8 题', gen(rng) {
    const k = ri(rng, 1, 3), m = ri(rng, 2, 5);
    const lam = k + 1;
    const ans = K.poissonPmf(m, lam);
    return {
      text: `设 $X$ 服从泊松分布，且已知 $P\\{X=${k}\\}=P\\{X=${k + 1}\\}$，求 $P\\{X=${m}\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：泊松分布相邻两项之比 $P(X=${k + 1})/P(X=${k})=\\lambda/(${k + 1})$，令其等于 1 即可定出 $\\lambda$。`,
        '公式：$P(X=k)=\\dfrac{\\lambda^{k}e^{-\\lambda}}{k!}$；由 $\\lambda/(k+1)=1$ 得 $\\lambda=k+1$。',
        `关键步骤：$\\lambda=${lam}$，$P(X=${m})=${lam}^{${m}}e^{-${lam}}/${m}!$`
      ],
      solution: `由 $P(X=${k})=P(X=${k + 1})$ 得 $\\lambda^{${k}}e^{-\\lambda}/${k}!=\\lambda^{${k + 1}}e^{-\\lambda}/${k + 1}!$，即 $\\lambda=${k + 1}$。故 $P(X=${m})=${lam}^{${m}}e^{-${lam}}/${m}!=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.5 第 1 题：均匀分布与二项分布结合 */
  bank.m2.push({ sec: '2.5', obj: 2, src: '习题 2.5 第 1 题', gen(rng) {
    const a = 2, b = ri(rng, 5, 8), n = ri(rng, 3, 4);
    const r = ri(rng, 2, n), c = ri(rng, a + 1, b - 1);
    const p = (b - c) / (b - a);
    let ans = 0;
    for (let i = r; i <= n; i++) ans += C(n, i) * Math.pow(p, i) * Math.pow(1 - p, n - i);
    return {
      text: `设随机变量 $X$ 服从区间 $(2,${b})$ 上的均匀分布。对 $X$ 进行 ${n} 次独立观察，求至少有 ${r} 次的观察值大于 ${c} 的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：先算单次观察值大于 ${c} 的概率 $p$，则「大于 ${c} 的次数」$Y\\sim b(${n},p)$。`,
        '公式：$p=\\dfrac{b-c}{b-a}$；$P(Y\\ge r)=\\sum_{i=r}^{n}\\binom{n}{i}p^{i}(1-p)^{n-i}$。',
        `关键步骤：$p=(${b}-${c})/${b - a}$，再对 $i=${r}\\dots ${n}$ 求和`
      ],
      solution: `单次观察值大于 ${c} 的概率 $p=(${b}-${c})/(${b}-2)$，故 $Y\\sim b(${n},p)$。$P(Y\\ge ${r})=\\sum_{i=${r}}^{${n}}\\binom{${n}}{i}p^{i}(1-p)^{${n}-i}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.5 第 3 题：均匀分布与二次方程有实根 */
  bank.m2.push({ sec: '2.5', obj: 2, src: '习题 2.5 第 3 题', gen(rng) {
    const a = 1, b = pick(rng, [6, 8, 10]), c = pick(rng, [1, 2, 2.25, 4]);
    const thr = 2 * Math.sqrt(c);
    const ans = (b - thr) / (b - a);
    return {
      text: `设 $K$ 服从区间 $(1,${b})$ 上的均匀分布，求方程 $x^{2}+Kx+${c}=0$ 有实根的概率（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：一元二次方程有实根当且仅当判别式 $\\Delta=K^{2}-4c\\ge 0$。',
        '公式：$K^{2}\\ge 4c$ 且 $K\\gt 0$，故 $K\\ge 2\\sqrt{c}$；$P=\\dfrac{b-2\\sqrt{c}}{b-a}$。',
        `关键步骤：$2\\sqrt{${c}}$，$P=(${b}-2\\sqrt{${c}})/${b - 1}$`
      ],
      solution: `判别式 $\\Delta=K^{2}-4\\times ${c}\\ge 0$，因 $K\\in(1,${b})$ 恒正，故要求 $K\\ge 2\\sqrt{${c}}$。所求概率为 $( ${b}-2\\sqrt{${c}} )/${b - 1}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 2.7 第 2 题：均匀分布的变异系数 */
  bank.m2.push({ sec: '2.7', obj: 1, src: '习题 2.7 第 2 题', gen(rng) {
    const a = ri(rng, 2, 9);
    return {
      text: `设 $X\\sim U(0,${a})$，求此分布的变异系数 $C_{v}=\\dfrac{\\sqrt{\\operatorname{Var}(X)}}{E(X)}$（6 位小数）。`,
      type: 'calc', ans: 1 / Math.sqrt(3),
      hints: [
        '思路：先写出均匀分布的期望与方差，再代入变异系数定义。',
        '公式：$E(X)=a/2$，$\\operatorname{Var}(X)=a^{2}/12$，故 $C_{v}=\\dfrac{a/\\sqrt{12}}{a/2}$。',
        '关键步骤：$C_{v}=2/\\sqrt{12}=1/\\sqrt{3}$（与 $a$ 无关）'
      ],
      solution: `$E(X)=${a}/2$，$\\operatorname{Var}(X)=${a}^{2}/12$，故 $C_{v}=\\sqrt{${a}^{2}/12}/(${a}/2)=1/\\sqrt{3}=${fmtP(1 / Math.sqrt(3))}$。变异系数是无量纲的相对离散度指标，均匀分布的 $C_v$ 与区间端点无关。`
    };
  } });

  /* ---------- 第三章补充题（习题 3.1 / 3.2 / 3.3 / 3.4 / 3.5） ---------- */

  /* 习题 3.1 第 2 题：二维超几何 P{X=Y} */
  bank.m3.push({ sec: '3.1', obj: 2, src: '习题 3.1 第 2 题', gen(rng) {
    const b1 = ri(rng, 3, 4), b2 = ri(rng, 2, 3), b3 = ri(rng, 2, 3), n = ri(rng, 4, 5);
    const tot = C(b1 + b2 + b3, n);
    let fav = 0;
    for (let k = 0; k <= Math.min(b1, b2); k++) {
      const rest = n - 2 * k;
      if (rest < 0 || rest > b3) continue;
      fav += C(b1, k) * C(b2, k) * C(b3, rest);
    }
    const ans = fav / tot;
    return {
      text: `盒子里装有 ${b1} 个黑球、${b2} 个红球、${b3} 个白球，从中任取 ${n} 个。以 $X$ 表示取到黑球的个数、$Y$ 表示取到红球的个数，求 $P\\{X=Y\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：$X=Y=k$ 表示恰好取到 k 个黑球、k 个红球，其余位置由白球补足（需 $0\le ${n}-2k\le ${b3}$），对 k 求和。`,
        '公式：$P\\{X=Y\\}=\\sum_{k}\\dfrac{\\binom{b_{1}}{k}\\binom{b_{2}}{k}\\binom{b_{3}}{n-2k}}{\\binom{b_{1}+b_{2}+b_{3}}{n}}$。',
        `关键步骤：取法总数 $\\binom{${b1 + b2 + b3}}{${n}}=${fmtQ(tot)}$，有利取法 ${Math.round(fav)} 种`
      ],
      solution: `总取法 $\\binom{${b1 + b2 + b3}}{${n}}=${fmtQ(tot)}$ 种。满足 $X=Y=k$ 的取法为 $\\binom{${b1}}{k}\\binom{${b2}}{k}\\binom{${b3}}{${n}-2k}$，对所有可行的 $k$ 求和得 ${Math.round(fav)} 种，故 $P\\{X=Y\\}=${Math.round(fav)}/${fmtQ(tot)}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.2 第 4 题：曲边区域上的均匀分布 */
  bank.m3.push({ sec: '3.2', obj: 2, src: '习题 3.2 第 4 题', gen(rng) {
    const x0 = ri(rng, 2, 6);
    const ans = Math.log(x0) / 2;
    return {
      text: `设平面区域 $D$ 由曲线 $y=1/x$ 及直线 $y=0$、$x=1$、$x=e^{2}$ 围成，二维随机变量 $(X,Y)$ 在 $D$ 上服从均匀分布。求 $P\\{X\\le ${x0}\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：先求区域面积（对 $1/x$ 积分），再用「面积比」算概率。',
        '公式：$S_D=\\int_{1}^{e^{2}}\\frac{1}{x}\\,\\mathrm{d}x=2$；$P\\{X\\le x_{0}\\}=\\dfrac{\\int_{1}^{x_{0}}\\frac{1}{x}\\,\\mathrm{d}x}{S_D}=\\dfrac{\\ln x_{0}}{2}$。',
        `关键步骤：$\\ln ${x0}/2$`
      ],
      solution: `区域面积 $S_D=\\int_{1}^{e^{2}}\\frac{1}{x}\\,\\mathrm{d}x=\\ln e^{2}-\\ln 1=2$，故联合密度为 $p(x,y)=1/2$（$(x,y)\\in D$）。$P\\{X\\le ${x0}\\}=\\int_{1}^{${x0}}\\int_{0}^{1/x}\\frac12\\,\\mathrm{d}y\\,\\mathrm{d}x=\\frac{\\ln ${x0}}{2}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.2 第 9 题：独立二项变量的大小比较 */
  bank.m3.push({ sec: '3.2', obj: 2, src: '习题 3.2 第 9 题', gen(rng) {
    const n = ri(rng, 2, 3), p1 = pick(rng, [0.2, 0.3, 0.4]), p2 = pick(rng, [0.5, 0.6]);
    let ans = 0;
    for (let i = 0; i <= n; i++)
      for (let j = i; j <= n; j++)
        ans += K.binomPmf(i, n, p1) * K.binomPmf(j, n, p2);
    return {
      text: `甲、乙两人独立地各进行 ${n} 次射击，甲的命中率为 ${p1}，乙的命中率为 ${p2}。以 $X$、$Y$ 分别表示甲、乙的命中次数，求 $P\\{X\\le Y\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        `思路：$X\\sim b(${n},${p1})$、$Y\\sim b(${n},${p2})$ 且相互独立，联合分布为乘积。`,
        '公式：$P\\{X\\le Y\\}=\\sum_{i=0}^{n}\\sum_{j=i}^{n}P(X=i)P(Y=j)$。',
        `关键步骤：也可写成 $1-P(X\\gt Y)$，只需对 $j\\lt i$ 的项求和`
      ],
      solution: `因两人独立，$P(X=i,Y=j)=P(X=i)P(Y=j)$。于是 $P\\{X\\le Y\\}=\\sum_{i=0}^{${n}}\\sum_{j=i}^{${n}}\\binom{${n}}{i}${p1}^{i}(1-${p1})^{${n}-i}\\binom{${n}}{j}${p2}^{j}(1-${p2})^{${n}-j}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.2 第 11 题：均匀与指数独立时的概率 */
  bank.m3.push({ sec: '3.2', obj: 2, src: '习题 3.2 第 11 题', gen(rng) {
    const a = pick(rng, [1, 2]), lam = pick(rng, [0.5, 1, 2]);
    const ans = 1 - (1 - Math.exp(-lam * a)) / (lam * a);
    return {
      text: `设 $X$ 与 $Y$ 相互独立，$X\\sim U(0,${a})$，$Y\\sim \\mathrm{Exp}(${fmtQ(lam)})$。求 $P\\{Y\\le X\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：对 $Y$ 的取值 $y\\in(0,a)$ 积分，条件概率为 $P(X\\ge y)=(a-y)/a$。',
        '公式：$P\\{Y\\le X\\}=\\int_{0}^{a}\\lambda e^{-\\lambda y}\\frac{a-y}{a}\\,\\mathrm{d}y=1-\\dfrac{1-e^{-\\lambda a}}{\\lambda a}$。',
        `关键步骤：$\\lambda a=${lam}\\times ${a}$，代入 $1-\\dfrac{1-e^{-\\lambda a}}{\\lambda a}$`
      ],
      solution: `$P\\{Y\\le X\\}=\\int_{0}^{${a}}\\int_{0}^{x}${lam}e^{-${lam}y}\\,\\frac{1}{${a}}\\,\\mathrm{d}y\\,\\mathrm{d}x=1-\\frac{1-e^{-${lam}\\times ${a}}}{${lam}\\times ${a}}=${fmtP(ans)}$。`
    };
  } });

  /* 习题 3.3 第 2 题：两个独立指数变量的大小 */
  bank.m3.push({ sec: '3.3', obj: 2, src: '习题 3.3 第 2 题', gen(rng) {
    const lam = pick(rng, [1, 2, 3]), mu = pick(rng, [1, 2, 4]);
    const ans = lam / (lam + mu);
    return {
      text: `设 $X$ 与 $Y$ 相互独立，$X\\sim \\mathrm{Exp}(${lam})$，$Y\\sim \\mathrm{Exp}(${mu})$。定义 $Z=1$（当 $X\\le Y$）、$Z=0$（当 $X\\gt Y$），求 $P\\{Z=1\\}$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：对固定的 $x\\ge 0$，$P(Y\\ge x)=e^{-\\mu x}$，再按 $X$ 的密度积分。',
        '公式：$P\\{X\\le Y\\}=\\int_{0}^{\\infty}\\lambda e^{-\\lambda x}e^{-\\mu x}\\,\\mathrm{d}x=\\dfrac{\\lambda}{\\lambda+\\mu}$。',
        `关键步骤：$\\lambda/(\\lambda+\\mu)=${lam}/(${lam}+${mu})=${lam}/${lam + mu}$`
      ],
      solution: `$P\\{Z=1\\}=P\\{X\\le Y\\}=\\int_{0}^{\\infty}${lam}e^{-${lam}x}\\cdot e^{-${mu}x}\\,\\mathrm{d}x=${lam}\\int_{0}^{\\infty}e^{-${lam + mu}x}\\,\\mathrm{d}x=${lam}/${lam + mu}=${fmtP(ans)}$。直觉：速率大的指数变量「先发生」的概率更大。`
    };
  } });

  /* 习题 3.4 第 20 题：骰子 1 点出现次数的方差 */
  bank.m3.push({ sec: '3.4', obj: 2, src: '习题 3.4 第 20 题', gen(rng) {
    const n = ri(rng, 6, 30);
    const ans = 5 * n / 36;
    return {
      text: `把一颗骰子独立地掷 ${n} 次，以 $X$ 表示其中 1 点出现的次数，求 $\\operatorname{Var}(X)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：每次掷出 1 点是伯努利试验（$p=1/6$），$X$ 服从二项分布。',
        '公式：$X\\sim b(n,1/6)$，$\\operatorname{Var}(X)=np(1-p)=n\\cdot\\dfrac16\\cdot\\dfrac56$。',
        `关键步骤：$${n}\\times 5/36=${5 * n}/36$`
      ],
      solution: `$X\\sim b(${n},1/6)$，故 $\\operatorname{Var}(X)=${n}\\times(1/6)\\times(5/6)=${5 * n}/36=${fmtA(ans)}$，$E(X)=${n}/6=${fmtA(n / 6)}$。同法可得 6 点出现次数的方差相同，而两者的协方差为 $-${n}/36$（互斥结果导致负相关）。`
    };
  } });

  /* 习题 3.5 第 11 题：独立泊松之和的条件期望 */
  bank.m3.push({ sec: '3.5', obj: 2, src: '习题 3.5 第 11 题', gen(rng) {
    const l1 = pick(rng, [1, 2, 3]), l2 = pick(rng, [1, 2, 4]), n = ri(rng, 3, 8);
    const ans = n * l1 / (l1 + l2);
    return {
      text: `设 $X$ 与 $Y$ 相互独立，分别服从参数为 ${l1} 和 ${l2} 的泊松分布。求 $E(X\\mid X+Y=${n})$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：先求条件分布——在 $X+Y=n$ 下 $X$ 服从二项分布。',
        '公式：$P(X=k\\mid X+Y=n)=\\binom{n}{k}\\left(\\frac{\\lambda_{1}}{\\lambda_{1}+\\lambda_{2}}\\right)^{k}\\left(\\frac{\\lambda_{2}}{\\lambda_{1}+\\lambda_{2}}\\right)^{n-k}$，即 $b\\!\\left(n,\\frac{\\lambda_{1}}{\\lambda_{1}+\\lambda_{2}}\\right)$。',
        `关键步骤：$E(X\\mid X+Y=${n})=${n}\\times ${l1}/(${l1}+${l2})=${n * l1}/${l1 + l2}$`
      ],
      solution: `由独立性，$P(X=k,Y=n-k)=e^{-(${l1}+${l2})}${l1}^{k}${l2}^{n-k}/(k!(n-k)!)$，而 $P(X+Y=n)=e^{-(${l1}+${l2})}(${l1}+${l2})^{n}/n!$。相除得 $X\\mid X+Y=${n}\\sim b(${n},${l1}/(${l1}+${l2}))$，故 $E(X\\mid X+Y=${n})=${n}\\times ${l1}/(${l1}+${l2})=${fmtA(ans)}$。泊松分布的可加性在此起了关键作用。`
    };
  } });
  /* 习题 2.6 第 13 题：正态变量的指数变换 */
  bank.m2.push({ sec: '2.6', obj: 2, src: '习题 2.6 第 13 题', gen(rng) {
    const mu = pick(rng, [0, 1, 2]), sg = pick(rng, [0.5, 1]);
    const ans = Math.exp(mu + sg * sg / 2);
    return {
      text: `设 $X\\sim N(${mu},${fmtQ(sg * sg)})$，令 $Y=e^{X}$。求 $E(Y)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：$E(Y)=E(e^{X})$ 是正态分布的矩母函数在 $t=1$ 处的值。',
        '公式：$E(e^{tX})=e^{\\mu t+\\sigma^{2}t^{2}/2}$；取 $t=1$ 得 $E(e^{X})=e^{\\mu+\\sigma^{2}/2}$。',
        `关键步骤：$e^{${mu}+${fmtQ(sg * sg)}/2}=e^{${fmtQ(mu + sg * sg / 2)}}$`
      ],
      solution: `$E(Y)=\\int_{-\\infty}^{\\infty}e^{x}\\frac{1}{\\sqrt{2\\pi}\\sigma}e^{-(x-\\mu)^{2}/(2\\sigma^{2})}\\,\\mathrm{d}x$。配方后得 $E(Y)=e^{\\mu+\\sigma^{2}/2}=e^{${mu}+${fmtQ(sg * sg)}/2}=${fmtA(ans)}$。同理 $\\operatorname{Var}(Y)=e^{2\\mu+\\sigma^{2}}(e^{\\sigma^{2}}-1)$——这正是对数正态分布。`
    };
  } });

  /* 习题 3.5 第 9 题：条件分布下的期望（重期望公式） */
  bank.m3.push({ sec: '3.5', obj: 2, src: '习题 3.5 第 9 题', gen(rng) {
    const a = pick(rng, [1, 2, 3]), b = a + 1;
    const ans = Math.log(b / a) / (b - a);
    return {
      text: `设随机变量 $X$ 服从 $(${a},${b})$ 上的均匀分布；在 $X=x$ 的条件下，$Y$ 服从参数为 $x$ 的指数分布。求 $E(Y)$（6 位小数）。`,
      type: 'calc', ans,
      hints: [
        '思路：用重期望公式 $E(Y)=E[E(Y\\mid X)]$，而条件期望由条件分布直接读出。',
        '公式：$E(Y\\mid X=x)=1/x$（指数分布的均值），故 $E(Y)=E(1/X)=\\dfrac{1}{b-a}\\int_{a}^{b}\\dfrac{1}{x}\\,\\mathrm{d}x$。',
        `关键步骤：$\\dfrac{\\ln ${b}-\\ln ${a}}{${b - a}}=\\dfrac{\\ln(${b}/${a})}{${b - a}}$`
      ],
      solution: `由重期望公式 $E(Y)=E[E(Y\\mid X)]=E(1/X)=\\frac{1}{${b - a}}\\int_{${a}}^{${b}}\\frac{1}{x}\\,\\mathrm{d}x=\\frac{\\ln(${b}/${a})}{${b - a}}=${fmtP(ans)}$。注意 $E(Y)\\ne 1/E(X)=1/${fmtQ((a + b) / 2)}$——期望的函数一般不等于函数的期望。`
    };
  } });

  return bank;
})();

/* ---------- 接入：练习挑战题库与章节自测 ---------- */
(() => {
  /* 练习挑战：把教材习题并入 EX.gens，使 makeQ 能抽到 */
  if (typeof EX !== 'undefined') {
    for (const m of Object.keys(BK)) {
      BK[m].forEach((item, i) => {
        EX.gens[m]['bk' + item.sec.replace('.', '_') + '_' + i] = function (rng) {
          const q = item.gen(rng);
          q.src = item.src; q.sec = item.sec; q.obj = item.obj;
          return q;
        };
      });
    }
  }
  /* 章节自测：每章追加教材习题（按章节均匀抽取），题量由 QZ 视图决定 */
  if (typeof QZ !== 'undefined' && QZ.chapters) {
    for (const m of Object.keys(BK)) {
      if (!QZ.chapters[m]) QZ.chapters[m] = [];
      BK[m].forEach(item => QZ.chapters[m].push({ sec: item.sec, obj: item.obj, gen: item.gen, src: item.src }));
    }
  }
})();
