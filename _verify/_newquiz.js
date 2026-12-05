/* 新增 26 道教材习题的独立答案校验
 * 做法：从题面正则提取参数 → 用与生成器不同的算法（暴力枚举 / 数值积分 / 分布列求和）重算 → 与 q.ans 比对
 * 容差沿用站点判题规则：绝对 1e-6 或相对 1e-4 */
global.K = require(__dirname + '/../js/kernel.js');
global.fmtQ = x => K.fmt4(x);
global.fmtP = x => K.fmt6(Math.min(1, Math.max(0, x)));
global.fmtA = x => (x >= 0 && x <= 1) ? global.fmtP(x) : global.fmtQ(x);
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../js/exercises_book.js', 'utf8');
const m = { exports: {} };
new Function('K', 'module', src + '\nmodule.exports = BK;')(K, m);
const BK = m.exports;

const C = (n, k) => (k < 0 || k > n) ? 0 : Math.exp(K.logChoose(n, k));
const close = (a, b) => Math.abs(a - b) <= 1e-6 || Math.abs(a - b) / Math.max(Math.abs(b), 1e-12) <= 1e-4;

/* 数值积分（复合辛普森） */
function simp(f, a, b, n = 4000) {
  if (n % 2) n++;
  const h = (b - a) / n; let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return s * h / 3;
}
/* 数值二重积分 */
function simp2(f, xa, xb, ya, yb, n = 400) {
  return simp(x => simp(y => f(x, y), ya(x), yb(x), n), xa, xb, n);
}

/* 每题一个校验器：返回 {ok, got, note} */
const V = {
  /* ---------- 模块一 ---------- */
  '习题 1.1 第 5 题': q => ({ ok: q.options.includes(q.ans), note: 'choice 答案在选项中' }),
  '习题 1.1 第 6 题': q => {
    const n = +q.text.match(/检查 (\d+) 件产品/)[1];
    const bad = q.text.match(/事件 \$\\{X=(\d+)\\}\$/)[1];
    /* X 最大只能取 n，故 {X=n+1} 必为空事件 */
    return { ok: +bad === n + 1 && q.options.includes(q.ans), note: `X 最大 ${n}，{X=${bad}} 为空事件` };
  },
  '习题 1.3 第 3 题': q => {
    const a = +q.text.match(/二级品的 (\d+) 倍/)[1], b = +q.text.match(/三级品数量是二级品的 \$1\/(\d+)\$/)[1];
    /* 暴力：把总数设为 a*b*1 + b*1 + 1 份，统计二级品占比 */
    const total = a * b + b + 1;
    return { ok: close(q.ans, b / total), got: b / total };
  },
  '习题 1.3 第 11 题': q => {
    const N = +q.text.match(/掷 (\d+) 次均匀硬币/)[1];
    /* 暴力枚举全部 2^N 个结果 */
    let cnt = 0;
    for (let s = 0; s < (1 << N); s++) {
      let head = 0; for (let i = 0; i < N; i++) if (s >> i & 1) head++;
      if (head > N - head) cnt++;
    }
    return { ok: close(q.ans, cnt / (1 << N)), got: cnt / (1 << N), note: `枚举 2^${N} 个结果` };
  },
  '习题 1.4 第 4 题': q => {
    const pa = +q.text.match(/活到 10 岁的概率为 ([\d.]+)/)[1];
    const pb = +q.text.match(/活到 15 岁的概率为 ([\d.]+)/)[1];
    return { ok: close(q.ans, pb / pa), got: pb / pa, note: 'P(B|A)=P(B)/P(A)（B⊂A）' };
  },
  '习题 1.4 第 8 题': q => {
    const pa = +q.text.match(/P\(A\)=([\d.]+)/)[1];
    const pba = +q.text.match(/P\(B\\mid A\)=([\d.]+)/)[1];
    const pab = +q.text.match(/P\(A\\mid B\)=([\d.]+)/)[1];
    const pAB = pa * pba, pb = pAB / pab, ans = pa + pb - pAB;
    /* 一致性：联合概率必须合法 */
    const legal = pb <= 1 + 1e-9 && pAB <= Math.min(pa, pb) + 1e-9 && ans <= 1 + 1e-9;
    return { ok: close(q.ans, ans) && legal, got: ans, note: legal ? '概率公理相容' : `不合法 pb=${pb}` };
  },
  '习题 1.5 第 1 题': q => {
    const p = q.text.match(/分别为 ([\d.]+)、([\d.]+)、([\d.]+)/).slice(1).map(Number);
    /* 暴力：枚举三人的译出状态 */
    let cnt = 0;
    for (let s = 0; s < 8; s++) {
      let pr = 1;
      for (let i = 0; i < 3; i++) pr *= (s >> i & 1) ? p[i] : (1 - p[i]);
      if (s) cnt += pr;
    }
    return { ok: close(q.ans, cnt), got: cnt, note: '枚举 8 种状态' };
  },
  '习题 1.5 第 14 题': q => {
    const g = q.text.match(/\\frac\{1\}\{(\d+)\}\\right\)\^\{(\d+)\}/);
    const d = +g[1], n = +g[2];
    const qv = 1 - Math.pow(1 / d, n);
    /* 暴力枚举 n 次射击全部 2^n 种结果，命中率 p=1-1/d */
    const pp = 1 - 1 / d;
    let cnt = 0;
    for (let s = 0; s < (1 << n); s++) {
      let pr = 1;
      for (let i = 0; i < n; i++) pr *= (s >> i & 1) ? pp : (1 - pp);
      if (s) cnt += pr;
    }
    return { ok: close(q.ans, pp) && close(cnt, qv), got: pp,
             note: `p=${pp.toFixed(6)}，枚举得 P(至少一次)=${cnt.toFixed(6)}，题给 ${qv.toFixed(6)}` };
  },
  '习题 1.5 第 15 题': q => {
    const p = +q.text.match(/命中率为 ([\d.]+)/)[1];
    const t = +q.text.match(/不小于 ([\d.]+)/)[1];
    /* 暴力搜索最小 n */
    let n = 1; while (1 - Math.pow(1 - p, n) < t - 1e-12) n++;
    return { ok: q.ans === n, got: n, note: `n=${n} 时 ${1 - Math.pow(1 - p, n).toFixed(6)}≥${t}，n-1 时 ${(1 - Math.pow(1 - p, n - 1)).toFixed(6)}` };
  },

  /* ---------- 模块二 ---------- */
  '习题 2.1 第 11 题': q => {
    const n = +q.text.match(/\\dots,(\d+)\$ 这/)[1];
    const k = +q.text.match(/P\\\{X=(\d+)\\\}\$/)[1];
    /* 暴力枚举所有三元组 */
    let tot = 0, hit = 0;
    for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) for (let c = b + 1; c <= n; c++) { tot++; if (b === k) hit++; }
    return { ok: close(q.ans, hit / tot), got: hit / tot, note: `枚举 ${tot} 个三元组，命中 ${hit}` };
  },
  '习题 2.2 第 2 题': q => {
    const ps = [...q.text.matchAll(/P\(X=(\d)\)=(\d+)\/(\d+)/g)].map(x => ({ i: +x[1], w: +x[2], s: +x[3] }));
    const s = ps[0].s;
    const sumP = ps.reduce((a, p) => a + p.w, 0);
    const E = ps.reduce((a, p) => a + p.i * p.w, 0) / s;
    return { ok: close(q.ans, E) && sumP === s, got: E, note: `概率和 ${sumP}/${s}` };
  },
  '习题 2.2 第 6 题': q => {
    const N = +q.text.match(/有 (\d+) 只同种电器元件/)[1];
    const d = +q.text.match(/其中 (\d+) 只不合格品/)[1];
    /* 暴力：分布列逐项求期望 */
    let E = 0, sumP = 0;
    for (let j = 0; j <= d; j++) {
      let pr = 1;
      for (let i = 0; i < j; i++) pr *= (d - i) / (N - i);
      pr *= (N - d) / (N - j);
      sumP += pr; E += j * pr;
    }
    return { ok: close(q.ans, E) && close(sumP, 1), got: E, note: `分布列求和 ${sumP.toFixed(6)}，E=${E}` };
  },
  '习题 2.3 第 1 题': q => {
    const c = +q.text.match(/E\[\(X-1\)\(X-2\)\]=(\d+)/)[1];
    const lam = q.ans;
    /* 校验：λ²-2λ+2 = c */
    return { ok: close(lam * lam - 2 * lam + 2, c), got: lam, note: `λ²-2λ+2=${lam * lam - 2 * lam + 2}（题给 ${c}）` };
  },
  '习题 2.4 第 8 题': q => {
    const k = +q.text.match(/P\\\{X=(\d)\\\}=P\\\{X=(\d)\\\}/)[1];
    const mm = +q.text.match(/求 \$P\\\{X=(\d)\\\}\$/)[1];
    const lam = k + 1;
    const pk = K.poissonPmf(k, lam), pk1 = K.poissonPmf(k + 1, lam);
    return { ok: close(pk, pk1) && close(q.ans, K.poissonPmf(mm, lam)), got: K.poissonPmf(mm, lam),
             note: `λ=${lam}，P(${k})=${pk.toFixed(6)}=P(${k + 1})` };
  },
  '习题 2.5 第 1 题': q => {
    const b = +q.text.match(/区间 \$\(2,(\d+)\)\$/)[1];
    const n = +q.text.match(/进行 (\d+) 次独立观察/)[1];
    const r = +q.text.match(/至少有 (\d+) 次/)[1];
    const c = +q.text.match(/观察值大于 (\d+) 的概率/)[1];
    /* 数值积分求 P(X>c)，再二项求和 */
    const p = simp(x => 1 / (b - 2), c, b);
    let ans = 0;
    for (let i = r; i <= n; i++) ans += C(n, i) * Math.pow(p, i) * Math.pow(1 - p, n - i);
    return { ok: close(q.ans, ans), got: ans, note: `P(X>${c})=${p.toFixed(6)}，b(${n},p) 求和` };
  },
  '习题 2.5 第 3 题': q => {
    const b = +q.text.match(/区间 \$\(1,(\d+)\)\$/)[1];
    const c = +q.text.match(/Kx\+([\d.]+)=0/)[1];
    const thr = 2 * Math.sqrt(c);
    /* 数值积分求 P(K ≥ 2√c) */
    const ans = simp(x => 1 / (b - 1), thr, b);
    return { ok: close(q.ans, ans) && thr < b, got: ans, note: `2√${c}=${thr.toFixed(4)}` };
  },
  '习题 2.7 第 2 题': q => {
    const a = +q.text.match(/U\(0,(\d+)\)/)[1];
    const E = simp(x => x / a, 0, a);
    const E2 = simp(x => x * x / a, 0, a);
    const Cv = Math.sqrt(E2 - E * E) / E;
    return { ok: close(q.ans, Cv), got: Cv, note: `E=${E.toFixed(4)}，Var=${(E2 - E * E).toFixed(4)}，Cv=${Cv.toFixed(6)}` };
  },

  /* ---------- 模块三 ---------- */
  '习题 3.1 第 2 题': q => {
    const g = q.text.match(/(\d+) 个黑球、(\d+) 个红球、(\d+) 个白球，从中任取 (\d+) 个/);
    const b1 = +g[1], b2 = +g[2], b3 = +g[3], n = +g[4];
    /* 暴力枚举所有取法 */
    const tot = C(b1 + b2 + b3, n);
    let fav = 0;
    for (let i = 0; i <= Math.min(b1, n); i++)
      for (let j = 0; j <= Math.min(b2, n - i); j++) {
        const w = n - i - j;
        if (w < 0 || w > b3) continue;
        const ways = C(b1, i) * C(b2, j) * C(b3, w);
        if (i === j) fav += ways;
      }
    return { ok: close(q.ans, fav / tot), got: fav / tot, note: `总取法 ${tot}，X=Y 的取法 ${fav}` };
  },
  '习题 3.2 第 4 题': q => {
    const x0 = +q.text.match(/P\\\{X\\le (\d+)\\\}\$/)[1];
    /* 数值二重积分：区域 D 上均匀分布，面积 2 */
    const area = simp(x => 1 / x, 1, Math.E * Math.E);
    const part = simp2((x, y) => 1 / area, 1, x0, x => 0, x => 1 / x);
    return { ok: close(q.ans, part) && close(area, 2), got: part, note: `面积=${area.toFixed(6)}，P=${part.toFixed(6)}` };
  },
  '习题 3.2 第 9 题': q => {
    const n = +q.text.match(/各进行 (\d+) 次射击/)[1];
    const p1 = +q.text.match(/甲的命中率为 ([\d.]+)/)[1];
    const p2 = +q.text.match(/乙的命中率为 ([\d.]+)/)[1];
    /* 暴力枚举 4^n 种结果 */
    let tot = 0, hit = 0;
    const T = Math.pow(2, 2 * n);
    for (let s = 0; s < T; s++) {
      let pr = 1, x = 0, y = 0;
      for (let i = 0; i < n; i++) { const b = s >> i & 1; x += b; pr *= b ? p1 : 1 - p1; }
      for (let i = 0; i < n; i++) { const b = s >> (n + i) & 1; y += b; pr *= b ? p2 : 1 - p2; }
      tot += pr; if (x <= y) hit += pr;
    }
    return { ok: close(q.ans, hit) && close(tot, 1), got: hit, note: `枚举 ${T} 种结果，概率和 ${tot.toFixed(6)}` };
  },
  '习题 3.2 第 11 题': q => {
    const a = +q.text.match(/U\(0,(\d+)\)/)[1];
    const lam = +q.text.match(/\\mathrm\{Exp\}\(([\d.]+)\)/)[1];
    /* 数值二重积分 P(Y≤X) */
    const v = simp2((x, y) => (1 / a) * lam * Math.exp(-lam * y), 0, a, x => 0, x => x);
    return { ok: close(q.ans, v), got: v, note: `二重积分=${v.toFixed(6)}` };
  },
  '习题 3.3 第 2 题': q => {
    const lam = +q.text.match(/X\\sim \\mathrm\{Exp\}\((\d+)\)/)[1];
    const mu = +q.text.match(/Y\\sim \\mathrm\{Exp\}\((\d+)\)/)[1];
    /* P(X≤Y) = ∫₀^∞ λe^{-λx}·P(Y≥x)dx = ∫₀^∞ λe^{-(λ+μ)x}dx */
    const v = simp(x => lam * Math.exp(-(lam + mu) * x), 0, 60, 20000);
    return { ok: close(q.ans, v), got: v, note: `一维积分=${v.toFixed(8)}，λ/(λ+μ)=${(lam / (lam + mu)).toFixed(8)}` };
  },
  '习题 3.4 第 20 题': q => {
    const n = +q.text.match(/独立地掷 (\d+) 次/)[1];
    /* 暴力：二项分布 b(n,1/6) 的方差 */
    let E = 0, E2 = 0;
    for (let k = 0; k <= n; k++) { const p = C(n, k) * Math.pow(1 / 6, k) * Math.pow(5 / 6, n - k); E += k * p; E2 += k * k * p; }
    const V = E2 - E * E;
    return { ok: close(q.ans, V), got: V, note: `b(${n},1/6) Var=${V.toFixed(6)}` };
  },
  '习题 2.6 第 13 题': q => {
    const mu = +q.text.match(/N\((\d+),([\d.]+)\)/)[1];
    const v2 = +q.text.match(/N\(\d+,([\d.]+)\)/)[1];
    const sg = Math.sqrt(v2);
    /* E(e^X) = e^μ · ∫ e^{σz} φ(z) dz */
    const v = Math.exp(mu) * simp(z => Math.exp(sg * z) * K.normPdf(z), -20, 20, 20000);
    return { ok: close(q.ans, v), got: v, note: `σ=${sg}，数值积分 E(e^X)=${v.toFixed(6)}，e^{μ+σ²/2}=${Math.exp(mu + v2 / 2).toFixed(6)}` };
  },
  '习题 3.5 第 9 题': q => {
    const g = q.text.match(/\$\((\d+),(\d+)\)\$ 上的均匀分布/);
    const a = +g[1], b = +g[2];
    /* E(Y) = E[1/X] = 1/(b-a) ∫_a^b dx/x */
    const v = simp(x => 1 / x, a, b, 20000) / (b - a);
    return { ok: close(q.ans, v), got: v, note: `∫dx/x=${(Math.log(b / a)).toFixed(6)}，E(Y)=${v.toFixed(6)}` };
  },
  '习题 3.5 第 11 题': q => {
    const l1 = +q.text.match(/参数为 (\d+) 和/)[1];
    const l2 = +q.text.match(/参数为 \d+ 和 (\d+) 的泊松/)[1];
    const n = +q.text.match(/X\+Y=(\d+)\)/)[1];
    /* 暴力：求条件分布 P(X=k|X+Y=n) 再求期望 */
    let den = 0, num = 0;
    for (let k = 0; k <= n; k++) {
      const p = K.poissonPmf(k, l1) * K.poissonPmf(n - k, l2);
      den += p; num += k * p;
    }
    const E = num / den;
    return { ok: close(q.ans, E), got: E, note: `条件期望=${E.toFixed(6)}，nλ₁/(λ₁+λ₂)=${(n * l1 / (l1 + l2)).toFixed(6)}` };
  }
};

/* 只校验本轮新增的 26 题 */
const NEW = new Set(Object.keys(V));
let ok = 0, fail = 0;
for (const mod of Object.keys(BK)) {
  for (const item of BK[mod]) {
    if (!NEW.has(item.src)) continue;
    for (let s = 1; s <= 12; s++) {
      const q = item.gen(K.mulberry32(s * 7919));
      let r;
      try { r = V[item.src](q); }
      catch (e) { r = { ok: false, note: '校验器异常：' + e.message }; }
      if (r.ok) ok++;
      else {
        fail++;
        console.log(`✗ ${mod} ${item.src} seed${s}：ans=${q.ans}` + (r.got !== undefined ? ` 独立重算=${r.got}` : '') + (r.note ? `  ${r.note}` : ''));
        console.log(`    题面：${q.text.slice(0, 90)}`);
      }
    }
  }
}
console.log(`\n新增 ${NEW.size} 题 × 12 种子 = ${ok + fail} 次独立校验：通过 ${ok}，失败 ${fail}`);
