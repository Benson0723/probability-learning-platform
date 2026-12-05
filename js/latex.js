"use strict";
/* =====================================================================
 * latex.js —— 统一 LaTeX 渲染层（离线 KaTeX，无任何外部请求）
 *
 *  · 行内公式  $F(x)=P(X\le x)$
 *  · 块级公式  $$f_Y(y)=f_X\!\left(g^{-1}(y)\right)\left|\frac{\mathrm{d}g^{-1}(y)}{\mathrm{d}y}\right|$$
 *
 * 渲染时机：MutationObserver 监听 DOM 变化自动渲染，各视图无需手动调用；
 * 已渲染节点（.katex 内）自动跳过，不会重复渲染或死循环。
 *
 * 说明：Canvas 内的文字（坐标轴标签、图例）无法使用 KaTeX——SVG 位图不允许
 * 加载外部字体，KaTeX 的 HTML 输出依赖自身字体度量，脱离字体后会错位。
 * 因此画布内统一使用规范 Unicode 数学符号（μ σ λ ≤ ≥ ≈ ∞ ∫ 等），
 * 所有可排版的公式一律走 DOM 层用 LaTeX 渲染。
 * ===================================================================== */

const Tex = (() => {
  const DELIMS = [
    { left: '$$', right: '$$', display: true },
    { left: '\\[', right: '\\]', display: true },
    { left: '\\(', right: '\\)', display: false },
    { left: '$', right: '$', display: false }
  ];
  /* 这些标签里的 $ 不是公式 */
  const SKIP_TAGS = ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE'];
  const SKIP_LOWER = SKIP_TAGS.map(t => t.toLowerCase());

  const ok = () => typeof window.katex === 'object' && typeof window.renderMathInElement === 'function';

  /* 渲染一个元素：只处理含公式定界符的节点，避免无谓遍历 */
  function render(node) {
    if (!ok() || !node || node.nodeType !== 1) return 0;
    if (node.closest && node.closest('.katex, .no-tex')) return 0;
    if (SKIP_TAGS.includes(node.tagName)) return 0;
    const txt = node.textContent || '';
    if (txt.indexOf('$') < 0 && txt.indexOf('\\(') < 0 && txt.indexOf('\\[') < 0) return 0;
    try {
      window.renderMathInElement(node, {
        delimiters: DELIMS,
        throwOnError: false,
        strict: false,
        trust: false,
        ignoredTags: SKIP_LOWER,
        ignoredClasses: ['katex', 'no-tex']
      });
      return 1;
    } catch (e) {
      console.error('[Tex] 渲染失败：', e.message);
      return 0;
    }
  }

  /* 字符串 → 已渲染 HTML（供需要直接拼 HTML 的场合使用） */
  function html(src, display = false) {
    if (!ok()) return src;
    return window.katex.renderToString(src, { throwOnError: false, displayMode: display, strict: false });
  }

  /* ===================================================================
   * 画布文字：LaTeX 源码 → Unicode 纯文本
   * 画布无法使用 KaTeX（SVG 位图不允许加载外部字体），因此凡是落到
   * fillText 的字符串都先在这里转成规范 Unicode 数学符号，
   * 这样同一份字符串既能进 DOM（KaTeX 渲染）也能进画布（纯文本）。
   * =================================================================== */
  const GREEK = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
    theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
    rho: 'ρ', varrho: 'ϱ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ',
    psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
    Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω'
  };
  const SYM = {
    le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼',
    lt: '<', gt: '>', ll: '≪', gg: '≫', to: '→', rightarrow: '→', Rightarrow: '⇒', Leftrightarrow: '⇔',
    Longrightarrow: '⟹', implies: '⟹', pm: '±', mp: '∓', times: '×', cdot: '·', div: '÷',
    in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇', cup: '∪', cap: '∩',
    setminus: '∖', varnothing: '∅', emptyset: '∅', forall: '∀', exists: '∃', partial: '∂', nabla: '∇',
    infty: '∞', int: '∫', iint: '∬', sum: 'Σ', prod: 'Π', dots: '…', cdots: '…', ldots: '…',
    oplus: '⊕', otimes: '⊗', perp: '⊥', angle: '∠', circ: '∘', bullet: '•',
    left: '', right: '', quad: '  ', qquad: '    ', ',': '', ';': '', '!': '', ':': ' ', ' ': ' '
  };
  const WRAP = {
    text: null, textrm: null, textbf: null, mathrm: null, mathbf: null, mathit: null, mathsf: null,
    operatorname: null, overline: '\u0304', bar: '\u0304', hat: '\u0302', widehat: '\u0302',
    tilde: '\u0303', widetilde: '\u0303', vec: '\u20D7', dot: '\u0307', ddot: '\u0308', underline: '\u0332'
  };
  const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ',
    t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ',
    n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾' };

  function braceArg(s, i) {                     /* s[i] === '{' → [内容, 下一个下标] */
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}') { depth--; if (depth === 0) return [s.slice(i + 1, j), j + 1]; }
    }
    return [s.slice(i + 1), s.length];
  }
  function script(a, table, mark) {
    let out = '';
    for (const ch of a) { if (!table[ch]) return mark + a; out += table[ch]; }
    return out;
  }
  function convert(s) {
    let out = '', i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '\\') {
        const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
        if (!m) { out += ch; i++; continue; }
        const name = m[1];
        i += m[0].length;
        if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
          let a = '', b = '';
          if (s[i] === '{') { const r = braceArg(s, i); a = convert(r[0]); i = r[1]; }
          if (s[i] === '{') { const r = braceArg(s, i); b = convert(r[0]); i = r[1]; }
          out += b ? `${a}/${b}` : a;
          continue;
        }
        if (name === 'sqrt') {
          let root = '';
          if (s[i] === '[') { const j = s.indexOf(']', i); if (j > 0) { root = s.slice(i + 1, j); i = j + 1; } }
          let a = '';
          if (s[i] === '{') { const r = braceArg(s, i); a = convert(r[0]); i = r[1]; }
          else if (s[i]) { a = s[i]; i++; }
          out += (root === '3' ? '∛' : '√') + (a.length > 1 ? `(${a})` : a);
          continue;
        }
        if (name in WRAP) {
          let a = '';
          if (s[i] === '{') { const r = braceArg(s, i); a = convert(r[0]); i = r[1]; }
          else if (/[a-zA-Z0-9]/.test(s[i] || '')) { a = s[i]; i++; }
          out += a + (WRAP[name] || '');
          continue;
        }
        if (name in GREEK) { out += GREEK[name]; continue; }
        if (name in SYM) { out += SYM[name]; continue; }
        out += name;                                   /* 未知命令（\max \log \Pr …）保留名字 */
        continue;
      }
      if (ch === '_' || ch === '^') {
        i++;
        let a = '';
        if (s[i] === '{') { const r = braceArg(s, i); a = convert(r[0]); i = r[1]; }
        else if (s[i]) { a = s[i]; i++; }
        out += ch === '_' ? script(a, SUB, '_') : script(a, SUP, '^');
        continue;
      }
      if (ch === '{' || ch === '}') { i++; continue; }
      out += ch; i++;
    }
    return out;
  }
  function plain(src) {
    if (typeof src !== 'string') return src;
    if (src.indexOf('$') < 0 && src.indexOf('\\') < 0) return src;
    const s = convert(src.replace(/\$/g, ''));
    return s.replace(/[ \t]{2,}/g, ' ').trim();
  }
  /* 给 fillText 打补丁：画布上的所有文字统一走 plain() */
  function patchCanvas() {
    const P = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
    if (!P || P.__texPlain) return;
    const orig = P.fillText;
    P.fillText = function (text, x, y, maxW) {
      const t = typeof text === 'string' ? plain(text) : text;
      return maxW === undefined ? orig.call(this, t, x, y) : orig.call(this, t, x, y, maxW);
    };
    P.__texPlain = true;
  }
  patchCanvas();

  /* 自动渲染：监听 DOM 变化，合并同一事件循环内的多次变更。
     用 setTimeout 而非 requestAnimationFrame——rAF 在后台标签页 / 无头环境下可能不触发，
     会让公式一直停留在源码状态；setTimeout 在任何环境下都能保证执行。 */
  let scheduled = false;
  const queue = new Set();
  function flush() {
    scheduled = false;
    const nodes = [...queue];
    queue.clear();
    nodes.forEach(render);
  }
  function schedule(node) {
    if (node.nodeType === 1) queue.add(node);
    if (!scheduled) { scheduled = true; setTimeout(flush, 0); }
  }

  function init() {
    if (!ok()) { console.error('[Tex] KaTeX 未加载，公式将以源码形式显示。'); return; }
    const mo = new MutationObserver(muts => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType === 3) {                       // textContent 赋值产生的文本节点
            if (n.parentElement) schedule(n.parentElement);
            continue;
          }
          if (n.nodeType !== 1) continue;
          if (n.closest && n.closest('.katex')) continue;   /* KaTeX 渲染产物，跳过 */
          schedule(n);
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    render(document.body);
  }

  return { render, html, plain, init, ok, DELIMS };
})();

/* KaTeX 就绪后初始化（脚本在 body 末尾加载，DOM 已可用） */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Tex.init());
else Tex.init();
