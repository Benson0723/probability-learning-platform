'use strict';
/* =====================================================================
 * K —— 概率计算内核（纯函数，无 DOM 依赖，可被独立测试 / Node 运行）
 * 记号与茆诗松《概率论与数理统计教程》（第三版）一致：
 *   分布函数 F(x)=P(X≤x)，密度 f(x)，分布律 p_k；伽马分布 Ga(α,λ)。
 * 数值方法：erf 经正则化不完全伽马 P(1/2,x²)（级数+连分式，误差≈1e-15）；
 * 分位数二分迭代至 1e-10；连续概率自适应 Simpson；卷积解析式与数值积分交叉校验。
 * ===================================================================== */
const K = (() => {
  const PI = Math.PI, SQRT2 = Math.SQRT2;

  /* ---------- 可播种 PRNG（mulberry32） ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- 对数伽马（Lanczos 逼近） ---------- */
  const LG = [76.18009172947146, -86.50532032941677, 24.01409824083091,
              -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  function lngamma(x) {
    let y = x, tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) ser += LG[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function gammaFn(x) { return Math.exp(lngamma(x)); }
  function logChoose(n, k) { return lngamma(n + 1) - lngamma(k + 1) - lngamma(n - k + 1); }

  /* ---------- 正则化不完全伽马 P(a,x)：级数(x<a+1)+连分式 ---------- */
  function gser(a, x) {
    if (x <= 0) return 0;
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 1; n < 500; n++) {
      ap++; del *= x / ap; sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-16) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lngamma(a));
  }
  function gcf(a, x) {
    const FPMIN = 1e-300;
    let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) {
      const an = -i * (i - a);
      b += 2; d = an * d + b;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return Math.exp(-x + a * Math.log(x) - lngamma(a)) * h;
  }
  function gammaincP(a, x) {
    if (x < 0 || a <= 0) return NaN;
    if (x === 0) return 0;
    return x < a + 1 ? gser(a, x) : 1 - gcf(a, x);
  }

  /* ---------- 正则化不完全贝塔（连分式） ---------- */
  function betacf(a, b, x) {
    const FPMIN = 1e-300, qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d; let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return h;
  }
  function betainc(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lngamma(a + b) - lngamma(a) - lngamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }

  /* ---------- 误差函数与正态分布 ---------- */
  function erf(x) { return x >= 0 ? gammaincP(0.5, x * x) : -gammaincP(0.5, x * x); }
  function erfc(x) { return 1 - erf(x); }
  function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * PI); }
  function normCdf(x) { return 0.5 * (1 + erf(x / SQRT2)); }
  function normPdfMN(x, mu, sigma) { return normPdf((x - mu) / sigma) / sigma; }
  function normCdfMN(x, mu, sigma) { return normCdf((x - mu) / sigma); }
  /* 正态分位数：先 Acklam 初值，再 Newton 一步（精度远超 1e-10） */
  function normQuantile(p) {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
               1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
               6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
               -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
               3.754408661907416e+00];
    const pl = 0.02425;
    let x;
    if (p < pl) {
      const q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
          ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
    } else if (p > 1 - pl) {
      const q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
           ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
    } else {
      const q = p - 0.5, r = q * q;
      x = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q /
          (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
    }
    /* Newton 精化 */
    const e = normCdf(x) - p;
    x -= e / normPdf(x);
    return x;
  }

  /* ---------- 二项分布 ---------- */
  function binomPmf(k, n, p) {
    if (k < 0 || k > n || k !== Math.floor(k)) return 0;
    return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  function binomCdf(x, n, p) {
    const k = Math.floor(x);
    if (k < 0) return 0;
    if (k >= n) return 1;
    /* 稳定求和：对数域计算 + 最大项平移，避免 (1−p)^n 下溢（n 很大时仍精确） */
    let maxLog = -Infinity;
    const logs = new Float64Array(k + 1);
    const lp = Math.log(p), lq = Math.log(1 - p);
    for (let i = 0; i <= k; i++) {
      const lg = logChoose(n, i) + i * lp + (n - i) * lq;
      logs[i] = lg;
      if (lg > maxLog) maxLog = lg;
    }
    let s = 0;
    for (let i = 0; i <= k; i++) s += Math.exp(logs[i] - maxLog);
    return Math.min(1, s * Math.exp(maxLog));
  }

  /* ---------- 泊松分布 ---------- */
  function poissonPmf(k, lambda) {
    if (k < 0 || k !== Math.floor(k)) return 0;
    return Math.exp(-lambda + k * Math.log(lambda) - lngamma(k + 1));
  }
  function poissonCdf(x, lambda) {
    const k = Math.floor(x);
    if (k < 0) return 0;
    let s = 0, pk = Math.exp(-lambda);
    for (let i = 1; i <= k; i++) { pk *= lambda / i; s += pk; }
    return Math.min(1, s + Math.exp(-lambda));
  }

  /* ---------- 常见连续分布 ---------- */
  function uniPdf(x, a, b) { return (x >= a && x <= b) ? 1 / (b - a) : 0; }
  function uniCdf(x, a, b) { return x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); }
  function expPdf(x, lambda) { return x >= 0 ? lambda * Math.exp(-lambda * x) : 0; }
  function expCdf(x, lambda) { return x <= 0 ? 0 : 1 - Math.exp(-lambda * x); }
  function gammaPdf(x, alpha, lambda) {
    if (x <= 0) return 0;
    return Math.exp(alpha * Math.log(lambda) + (alpha - 1) * Math.log(x) - lambda * x - lngamma(alpha));
  }
  function gammaCdf(x, alpha, lambda) { return x <= 0 ? 0 : gammaincP(alpha, lambda * x); }
  function chi2Pdf(x, nu) { return gammaPdf(x, nu / 2, 0.5); }
  function chi2Cdf(x, nu) { return gammaCdf(x, nu / 2, 0.5); }

  /* ---------- t 分布 ---------- */
  function tPdf(x, nu) {
    return Math.exp(lngamma((nu + 1) / 2) - lngamma(nu / 2)) / Math.sqrt(nu * PI) *
           Math.pow(1 + x * x / nu, -(nu + 1) / 2);
  }
  function tCdf(x, nu) {
    const u = nu / (nu + x * x);
    return x > 0 ? 1 - 0.5 * betainc(nu / 2, 0.5, u) : 0.5 * betainc(nu / 2, 0.5, u);
  }

  /* ---------- 帕累托（厚尾演示用） Ga 不适用，直接给 ---------- */
  function paretoPdf(x, xm, alpha) { return x >= xm ? alpha * Math.pow(xm / x, alpha) / x : 0; }
  function paretoCdf(x, xm, alpha) { return x <= xm ? 0 : 1 - Math.pow(xm / x, alpha); }

  /* ---------- 自适应 Simpson 积分 ---------- */
  function simpson(f, a, b, eps = 1e-10, depth = 0) {
    const m = (a + b) / 2;
    const S1 = (b - a) / 6 * (f(a) + 4 * f(m) + f(b));
    const eps1 = eps / 2;
    function rec(a, b, S, eps, depth) {
      if (depth > 24) return S;
      const m = (a + b) / 2;
      const SL2 = (m - a) / 6 * (f(a) + 4 * f((a + m) / 2) + f(m));
      const SR2 = (b - m) / 6 * (f(m) + 4 * f((m + b) / 2) + f(b));
      const S2 = SL2 + SR2;
      if (Math.abs(S2 - S) < 15 * eps || depth > 24) return S2 + (S2 - S) / 15;
      return rec(a, m, SL2, eps / 2, depth + 1) + rec(m, b, SR2, eps / 2, depth + 1);
    }
    return rec(a, b, S1, eps, depth);
  }

  /* ---------- 通用分位数（单调 cdf，二分至 1e-10） ---------- */
  function quantile(cdf, p, lo, hi) {
    if (p <= 0) return lo;
    if (p >= 1) return hi;
    for (let i = 0; i < 200; i++) {
      const m = (lo + hi) / 2;
      if (cdf(m) < p) lo = m; else hi = m;
      if (hi - lo < 1e-10) break;
    }
    return (lo + hi) / 2;
  }

  /* ---------- 分布登记表（供分布库/采样/练习共用） ---------- */
  const DIST = {
    'bern':  { name: '0-1 分布（伯努利）', discrete: true,
      params: [{ k: 'p', label: 'p', min: 0.01, max: 0.99, step: 0.01, v: 0.5 }],
      E: s => s.p, Var: s => s.p * (1 - s.p),
      pmf: (x, s) => (x === 0 ? 1 - s.p : x === 1 ? s.p : 0),
      cdf: (x, s) => x < 0 ? 0 : x < 1 ? 1 - s.p : 1,
      support: [0, 1],
      formula: '$P(X=1)=p,\\ P(X=0)=1-p$；$E(X)=p,\\ \\operatorname{Var}(X)=p(1-p)$' },
    'binom': { name: '二项分布 $B(n,p)$', discrete: true,
      params: [{ k: 'n', label: 'n', min: 1, max: 200, step: 1, v: 10 },
               { k: 'p', label: 'p', min: 0.01, max: 0.99, step: 0.01, v: 0.5 }],
      E: s => s.n * s.p, Var: s => s.n * s.p * (1 - s.p),
      pmf: (x, s) => binomPmf(x, s.n, s.p), cdf: (x, s) => binomCdf(x, s.n, s.p),
      support: (s) => [0, s.n],
      formula: '$P(X=k)=\\binom{n}{k}p^{k}(1-p)^{n-k}$；$E(X)=np,\\ \\operatorname{Var}(X)=np(1-p)$' },
    'pois':  { name: '泊松分布 $P(\\lambda)$', discrete: true,
      params: [{ k: 'lambda', label: 'λ', min: 0.1, max: 30, step: 0.1, v: 3 }],
      E: s => s.lambda, Var: s => s.lambda,
      pmf: (x, s) => poissonPmf(x, s.lambda), cdf: (x, s) => poissonCdf(x, s.lambda),
      support: (s) => [0, Math.max(20, Math.ceil(s.lambda + 5 * Math.sqrt(s.lambda)))],
      formula: '$P(X=k)=\\lambda^{k}e^{-\\lambda}/k!$；$E(X)=\\operatorname{Var}(X)=\\lambda$' },
    'unif':  { name: '均匀分布 $U(a,b)$', discrete: false,
      params: [{ k: 'a', label: 'a', min: -5, max: 5, step: 0.1, v: 0 },
               { k: 'b', label: 'b', min: -5, max: 6, step: 0.1, v: 1 }],
      E: s => (s.a + s.b) / 2, Var: s => (s.b - s.a) ** 2 / 12,
      pdf: (x, s) => uniPdf(x, s.a, s.b), cdf: (x, s) => uniCdf(x, s.a, s.b),
      range: (s) => [s.a - 0.6 * (s.b - s.a), s.b + 0.6 * (s.b - s.a)],
      formula: '$f(x)=1/(b-a),\\ x\\in[a,b]$；$E(X)=(a+b)/2,\\ \\operatorname{Var}(X)=(b-a)^{2}/12$' },
    'exp':   { name: '指数分布 $\\mathrm{Exp}(\\lambda)$', discrete: false,
      params: [{ k: 'lambda', label: 'λ', min: 0.1, max: 5, step: 0.05, v: 2 }],
      E: s => 1 / s.lambda, Var: s => 1 / s.lambda ** 2,
      pdf: (x, s) => expPdf(x, s.lambda), cdf: (x, s) => expCdf(x, s.lambda),
      range: (s) => [0, Math.max(6 / s.lambda, 3)],
      formula: '$f(x)=\\lambda e^{-\\lambda x},\\ x\\ge 0$；$E(X)=1/\\lambda,\\ \\operatorname{Var}(X)=1/\\lambda^{2}$' },
    'norm':  { name: '正态分布 $N(\\mu,\\sigma^{2})$', discrete: false,
      params: [{ k: 'mu', label: 'μ', min: -5, max: 5, step: 0.1, v: 0 },
               { k: 'sigma', label: 'σ', min: 0.2, max: 4, step: 0.05, v: 1 }],
      E: s => s.mu, Var: s => s.sigma ** 2,
      pdf: (x, s) => normPdfMN(x, s.mu, s.sigma),
      cdf: (x, s) => normCdfMN(x, s.mu, s.sigma),
      range: (s) => [s.mu - 4.2 * s.sigma, s.mu + 4.2 * s.sigma],
      formula: '$f(x)=\\dfrac{1}{\\sqrt{2\\pi}\\,\\sigma}e^{-(x-\\mu)^{2}/(2\\sigma^{2})}$；$E(X)=\\mu,\\ \\operatorname{Var}(X)=\\sigma^{2}$' },
    'gamma': { name: '伽马分布 $\\mathrm{Ga}(\\alpha,\\lambda)$', discrete: false,
      params: [{ k: 'alpha', label: 'α', min: 0.3, max: 10, step: 0.1, v: 2 },
               { k: 'lambda', label: 'λ', min: 0.2, max: 5, step: 0.05, v: 1 }],
      E: s => s.alpha / s.lambda, Var: s => s.alpha / s.lambda ** 2,
      pdf: (x, s) => gammaPdf(x, s.alpha, s.lambda),
      cdf: (x, s) => gammaCdf(x, s.alpha, s.lambda),
      range: (s) => [0, Math.max(s.alpha / s.lambda + 4 * Math.sqrt(s.alpha) / s.lambda, 4)],
      formula: '$f(x)=\\lambda^{\\alpha}x^{\\alpha-1}e^{-\\lambda x}/\\Gamma(\\alpha)$；$E(X)=\\alpha/\\lambda,\\ \\operatorname{Var}(X)=\\alpha/\\lambda^{2}$' }
  };

  /* ---------- 采样器（全部由种子 PRNG 驱动） ---------- */
  function sample(distKey, s, rng) {
    const u1 = rng(), u2 = rng();
    switch (distKey) {
      case 'bern':  return u1 < s.p ? 1 : 0;
      case 'binom': { let c = 0; for (let i = 0; i < s.n; i++) if (rng() < s.p) c++; return c; }
      case 'pois':  { /* Knuth 计数法（λ 适中） */
        let L = Math.exp(-s.lambda), k = 0, pk = 1;
        do { k++; pk *= rng(); } while (pk > L);
        return k - 1; }
      case 'unif':  return s.a + (s.b - s.a) * u1;
      case 'exp':   return -Math.log(1 - u1) / s.lambda;   /* 反函数法 */
      case 'norm':  { /* Box–Muller */
        const r = Math.sqrt(-2 * Math.log(1 - u1));
        return s.mu + s.sigma * r * Math.cos(2 * PI * u2); }
      case 'gamma': { /* Marsaglia–Tsang */
        if (s.alpha < 1) {
          const u = rng();
          return sample('gamma', { alpha: s.alpha + 1, lambda: s.lambda }, rng) *
                 Math.pow(u, 1 / s.alpha);
        }
        const d = s.alpha - 1 / 3, c = 1 / Math.sqrt(9 * d);
        for (let i = 0; i < 500; i++) {
          const gn = sample('norm', { mu: 0, sigma: 1 }, rng);
          const v = (1 + c * gn) ** 3;
          if (v <= 0) continue;
          const u = rng();
          if (u < 1 - 0.0331 * gn * gn * gn * gn) return d * v / s.lambda;
          if (Math.log(u) < 0.5 * gn * gn + d * (1 - v + Math.log(v))) return d * v / s.lambda;
        }
        return d / s.lambda; }
    }
    return 0;
  }

  /* ---------- 二维正态联合密度 ---------- */
  function norm2Pdf(x, y, mx, my, sx, sy, rho) {
    const dx = (x - mx) / sx, dy = (y - my) / sy;
    return Math.exp(-(dx * dx - 2 * rho * dx * dy + dy * dy) / (2 * (1 - rho * rho))) /
           (2 * PI * sx * sy * Math.sqrt(1 - rho * rho));
  }

  /* ---------- 数值卷积 f_Z(z)=∫f_X(t)f_Y(z−t)dt（自适应 Simpson） ---------- */
  function convNumeric(fx, fy, z, lo, hi) {
    const g = t => fx(t) * fy(z - t);
    if (hi <= lo) return 0;
    return simpson(g, lo, hi, 1e-10);
  }

  /* ---------- 样本统计 ---------- */
  function mean(xs) { return xs.reduce((a, b) => a + b, 0) / xs.length; }
  function variance(xs) {
    const m = mean(xs);
    return xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length;
  }
  function sd(xs) { return Math.sqrt(variance(xs)); }
  /* 样本偏度 / 峰度（kurtosis = 3 阶中心矩除以 σ⁴，正态为 3） */
  function skewness(xs) {
    const m = mean(xs), n = xs.length;
    let m2 = 0, m3 = 0;
    for (const x of xs) { const d = x - m; m2 += d * d; m3 += d ** 3; }
    m2 /= n; m3 /= n;
    return m2 > 0 ? m3 / m2 ** 1.5 : 0;
  }
  function kurtosis(xs) {
    const m = mean(xs), n = xs.length;
    let m2 = 0, m4 = 0;
    for (const x of xs) { const d = x - m; m2 += d * d; m4 += d ** 4; }
    m2 /= n; m4 /= n;
    return m2 > 0 ? m4 / m2 ** 2 : 3;
  }
  function corr(xs, ys) {
    const n = Math.min(xs.length, ys.length);
    const mx = mean(xs), my = mean(ys);
    let sxy = 0, sx = 0, sy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx, dy = ys[i] - my;
      sxy += dx * dy; sx += dx * dx; sy += dy * dy;
    }
    return sxy / Math.sqrt(sx * sy);
  }

  /* ---------- 特征函数 φ(t)=E[e^{itX}]（复数运算） ---------- */
  const cplx = (re, im) => ({ re, im });
  const cmul = (a, b) => cplx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cexp = (a) => cplx(Math.exp(a.re) * Math.cos(a.im), Math.exp(a.re) * Math.sin(a.im));
  function charFn(distKey, s, t) {
    switch (distKey) {
      case 'norm': return cexp(cplx(-0.5 * s.sigma * s.sigma * t * t, s.mu * t));
      case 'pois': return cexp(cplx(s.lambda * (Math.cos(t) - 1), s.lambda * Math.sin(t)));
      case 'unif': {
        if (Math.abs(t) < 1e-12) return cplx(1, 0);
        const w = s.b - s.a, c = t * (s.a + s.b) / 2;
        const h = Math.sin(t * w / 2) / (t * w / 2);   /* 高度因子 */
        return cplx(h * Math.cos(c), h * Math.sin(c)); }
      case 'exp': { const d = 1 / (1 + t * t / (s.lambda * s.lambda));
        return cplx(d, t / s.lambda * d); }
      case 'gamma': { /* φ(t)=(1−it/λ)^(−α) */
        const re = 1, im = -t / s.lambda;
        const r = Math.pow(re * re + im * im, -s.alpha / 2), th = -s.alpha * Math.atan2(im, re);
        return cplx(r * Math.cos(th), r * Math.sin(th)); }
    }
    return cplx(0, 0);
  }

  /* ---------- 格式化 ---------- */
  function fmt6(x) { return x.toFixed(6); }
  function fmt4(x) {
    if (!isFinite(x)) return String(x);
    if (x === 0) return '0.000';
    return Number(x.toPrecision(4)).toString().replace(/e\+?/, 'e');
  }

  return {
    PI, mulberry32, lngamma, gammaFn, logChoose, gammaincP, betainc,
    erf, erfc, normPdf, normCdf, normPdfMN, normCdfMN, normQuantile,
    binomPmf, binomCdf, poissonPmf, poissonCdf,
    uniPdf, uniCdf, expPdf, expCdf, gammaPdf, gammaCdf,
    chi2Pdf, chi2Cdf, tPdf, tCdf, paretoPdf, paretoCdf,
    simpson, quantile, DIST, sample, norm2Pdf, convNumeric,
    mean, variance, sd, skewness, kurtosis, corr,
    cplx, cmul, cexp, charFn, fmt6, fmt4
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = K;
