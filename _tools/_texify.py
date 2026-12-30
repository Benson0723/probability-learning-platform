#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
texify.py —— 把 JS 源码中字符串字面量里的数学表达改写为 LaTeX（$...$）

安全边界：
  · 只处理 JS 字符串字面量（'…' / "…" / `…`）的文本内容，代码本身原样保留
  · 跳过注释、跳过模板字面量里的 ${…} 插值
  · 标签与属性原样保留，不会误伤 data-go="m1-events"
  · <sub>x</sub> / <sup>x</sup> 视为数学上下标
"""
import re, sys, pathlib

BS = '\ue010'   # 新插入的 LaTeX 反斜杠占位（JS 字符串里必须双写）
GREEK = {
    'α': BS + 'alpha', 'β': BS + 'beta', 'γ': BS + 'gamma', 'δ': BS + 'delta', 'ε': BS + 'varepsilon',
    'ζ': BS + 'zeta', 'η': BS + 'eta', 'θ': BS + 'theta', 'ι': BS + 'iota', 'κ': BS + 'kappa',
    'λ': BS + 'lambda', 'μ': BS + 'mu', 'ν': BS + 'nu', 'ξ': BS + 'xi', 'π': BS + 'pi', 'ρ': BS + 'rho',
    'σ': BS + 'sigma', 'τ': BS + 'tau', 'υ': BS + 'upsilon', 'φ': BS + 'varphi', 'χ': BS + 'chi',
    'ψ': BS + 'psi', 'ω': BS + 'omega', 'Γ': BS + 'Gamma', 'Δ': BS + 'Delta', 'Θ': BS + 'Theta',
    'Λ': BS + 'Lambda', 'Ξ': BS + 'Xi', 'Π': BS + 'Pi', 'Σ': BS + 'Sigma', 'Φ': BS + 'Phi',
    'Ψ': BS + 'Psi', 'Ω': BS + 'Omega',
}
SYM = {
    '≤': BS + 'le ', '≥': BS + 'ge ', '≠': BS + 'ne ', '≈': BS + 'approx ', '≡': BS + 'equiv ',
    '∈': BS + 'in ', '∉': BS + 'notin ', '⊂': BS + 'subset ', '⊃': BS + 'supset ',
    '⊆': BS + 'subseteq ', '⊇': BS + 'supseteq ', '∪': BS + 'cup ', '∩': BS + 'cap ',
    '∅': BS + 'varnothing ', '∞': BS + 'infty ', '∫': BS + 'int ', '∬': BS + 'iint ',
    '∭': BS + 'iiint ', '∮': BS + 'oint ', '∑': BS + 'sum ', '∏': BS + 'prod ',
    '→': BS + 'to ', '⟹': BS + 'Longrightarrow ', '⟺': BS + 'Longleftrightarrow ',
    '⇒': BS + 'Rightarrow ', '⇔': BS + 'Leftrightarrow ', '±': BS + 'pm ', '∓': BS + 'mp ',
    '×': BS + 'times ', '÷': BS + 'div ', '·': BS + 'cdot ', '⋅': BS + 'cdot ',
    '…': BS + 'dots ', '⋯': BS + 'cdots ', '°': r'^{\circ}', 'ℝ': BS + 'mathbb{R}',
    'ℤ': BS + 'mathbb{Z}', 'ℕ': BS + 'mathbb{N}', '∂': BS + 'partial ', '∇': BS + 'nabla ',
    '⊥': BS + 'perp ', '∥': BS + 'parallel ', '∼': BS + 'sim ', '∀': BS + 'forall ',
    '∃': BS + 'exists ', '¬': BS + 'neg ', '∧': BS + 'wedge ', '∨': BS + 'vee ',
    '∝': BS + 'propto ', '≜': BS + 'triangleq ', '∣': BS + 'mid ', '⋆': BS + 'star ',
    '⊕': BS + 'oplus ', '⊗': BS + 'otimes ', '∠': BS + 'angle ', '△': BS + 'triangle ',
    '∵': BS + 'because ', '∴': BS + 'therefore ', '̂': BS + 'hat ',
    '′': "'", '″': "''", '½': BS + 'tfrac12', '¼': BS + 'tfrac14', '¾': BS + 'tfrac34',
    '−': '-', '–': '-', '—': '-', '∗': '*',
}
SUP = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6',
       '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', 'ⁿ': 'n', 'ᵏ': 'k',
       'ᵢ': 'i', 'ⱼ': 'j', 'ᵀ': 'T', 'ᶜ': 'c', 'ᵐ': 'm', 'ʳ': 'r', 'ˢ': 's',
       'ᵗ': 't', 'ᵘ': 'u', 'ᵛ': 'v', 'ʷ': 'w', 'ˣ': 'x', 'ʸ': 'y', 'ᶻ': 'z'}
SUB = {'₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6',
       '₇': '7', '₈': '8', '₉': '9', 'ₖ': 'k', 'ₙ': 'n', 'ᵢ': 'i', 'ⱼ': 'j',
       '₊': '+', '₋': '-', 'ₘ': 'm', 'ₚ': 'p', 'ₜ': 't', 'ₓ': 'x', 'ᵧ': 'y'}
# 这些词在公式里是数学记号，不是英文单词
FUNCS = {'Var', 'Cov', 'max', 'min', 'sup', 'inf', 'exp', 'ln', 'log', 'det',
         'dim', 'arg', 'Pr', 'std', 'sgn', 'lim', 'erf', 'Corr', 'MSE', 'KL',
         'Re', 'Im', 'Phi', 'iid', 'pdf', 'pmf', 'cdf', 'AIC', 'Ga', 'Exp',
         'Po', 'chi', 'p', 'q', 'n', 'k', 'x', 'y', 'z', 'a', 'b', 'c', 'd',
         's', 't', 'u', 'v', 'w', 'm', 'r', 'i', 'j', 'e', 'g', 'h', 'o', 'l',
         'P', 'F', 'f', 'E', 'D', 'N', 'U', 'B', 'M', 'Z', 'X', 'Y', 'W', 'V',
         'T', 'S', 'R', 'Q', 'C', 'A', 'G', 'H', 'I', 'K', 'L', 'O', 'dx', 'dy',
         'dz', 'dt', 'du', 'dv', 'df', 'ds'}

STRONG = set(GREEK) | set(SYM) | set(SUP) | set(SUB) | {'√'}
PLAIN = set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
            '()[]{}+-*/=<>,.:;!?|^_\' \t')
MATHCH = PLAIN | STRONG | set('\x01\x02')
FULLWIDTH_SPACE = '　'


def is_cjk(ch):
    return '\u4e00' <= ch <= '\u9fff' or ch in '，。；：、！？（）「」《》【】'
TAG = re.compile(r'<[^>]+>')
WORD = re.compile(r'[A-Za-z]{2,}')
SQRT = re.compile(r'√\s*\(')


FUNC_CMD = re.compile(r'(?<![A-Za-z\\])(cos|sin|tan|cot|sec|csc|arcsin|arccos|arctan|ln|log|exp|max|min|sup|inf|det|lim|erf)(?![A-Za-z])')
OPNAME = re.compile(r'(?<![A-Za-z\\])(Var|Cov|Corr|std|arg)(?![A-Za-z])')


def esc_tex(s):
    # 数学函数用正体命令：cos → \cos；Var/Cov 用 \operatorname{Var}
    s = FUNC_CMD.sub(lambda m: BS + m.group(1), s)
    s = OPNAME.sub(lambda m: BS + 'operatorname{' + m.group(1) + '}', s)
    out = []
    i = 0
    while i < len(s):
        c = s[i]
        if c == '\x01':                       # 占位：\x01_{x}\x02 或 \x01^{x}\x02
            j = s.find('\x02', i)
            if j < 0:
                out.append(c); i += 1; continue
            raw = s[i + 1:j]
            head, inner = raw[0], raw[2:-1]
            out.append(head + '{' + esc_tex(inner) + '}')
            i = j + 1
            continue
        if c == '√':                          # √(…) → \sqrt{…}
            m = SQRT.match(s, i)
            if m:
                depth, j = 1, m.end()
                while j < len(s) and depth:
                    if s[j] == '(': depth += 1
                    elif s[j] == ')': depth -= 1
                    j += 1
                inner = s[m.end():j - 1]
                out.append(BS + 'sqrt{' + esc_tex(inner) + '}')
                i = j
                continue
            out.append(BS + 'sqrt{}')
            i += 1
            continue
        if c in SUP:
            out.append('^{' + SUP[c] + '}')
        elif c in SUB:
            out.append('_{' + SUB[c] + '}')
        elif c in GREEK:
            out.append(GREEK[c] + (' ' if i + 1 < len(s) and s[i + 1].isalpha() else ''))
        elif c in SYM:
            out.append(SYM[c])
        elif c == '\\':
            out.append(BS + 'backslash ')
        elif c == 'd' and i + 1 < len(s) and s[i + 1] in 'xyztsuv' and \
                (i == 0 or not s[i - 1].isalpha()) and \
                (i + 2 >= len(s) or not s[i + 2].isalpha()):
            out.append(BS + 'mathrm{d}' + s[i + 1])       # 微分符号用正体
            i += 2
            continue
        else:
            out.append(c)
        i += 1
    res = ''.join(out)
    res = re.sub(r'[ \t]{2,}', ' ', res)                       # 压缩多余空格
    res = re.sub(r'\s*([+\-*/=<>])\s*', r'\1', res)            # 运算符两侧去空格
    res = re.sub(r'\s*,\s*', ', ', res)
    res = re.sub(r'\s*([()])\s*', r'\1', res)
    res = re.sub(r'(?<![A-Za-z\\])([A-Za-z])\s+(?=[A-Za-z])', r'\1 ', res)
    res = re.sub(r'(\ue010(?:int|sum|prod|iint|iiint|oint|lim))\s+(?=[_^])', r'\1', res)
    return res.strip()


def is_strong(seg):
    if any(ch in STRONG for ch in seg) or '\x01' in seg:
        return True
    if re.search(r"[A-Za-z]\s*[\(\[]", seg):             # f(x) g(x) P(A) E[X] F'(x) …
        return True
    if re.search(r'\b(Var|Cov|max|min|exp|ln|log|det|erf|Corr)\s*\(', seg):
        return True
    if re.search(r'[a-zA-Z0-9]\s*=', seg):
        return True
    if re.search(r'[0-9]\s*[<>+\-*/]', seg) and len(seg.strip()) > 2:
        return True
    return False


def texify_text(text):
    if '$' in text:
        return text
    # 1) 切成「候选数学字符」与「其他」两类连续段（此阶段不断词，避免把 itX、cos 拆散）
    runs, i = [], 0
    while i < len(text):
        c = text[i]
        if c in '·—–':
            a = i - 1
            while a >= 0 and text[a] in ' \t': a -= 1
            b = i + 1
            while b < len(text) and text[b] in ' \t': b += 1
            if (a >= 0 and is_cjk(text[a])) or (b < len(text) and is_cjk(text[b])):
                runs.append((c, False)); i += 1; continue
        if c not in MATHCH or c == FULLWIDTH_SPACE:
            runs.append((c, False)); i += 1; continue
        if c == '\x01':                       # 上下标占位符整体不可分割
            j = text.find('\x02', i)
            if j < 0:
                runs.append((c, False)); i += 1; continue
            runs.append((text[i:j + 1], True)); i = j + 1; continue
        runs.append((c, True)); i += 1
    # 2) 合并候选段；含强特征则包成公式，但剥离其中的长英文单词（Waymo、AlphaFold…）
    res, cand = [], ''
    def flush():
        nonlocal cand
        if not cand: return
        st = cand.strip()
        if st and is_strong(st) and (len(st) >= 2 or any(ch in STRONG for ch in st)):
            lead = cand[:len(cand) - len(cand.lstrip())]
            trail = cand[len(cand.rstrip()):]
            # 剥离长英文单词：把它们从数学片段里切出来
            pieces, last = [], 0
            for m in re.finditer(r'[A-Za-z]{4,}', st):
                w = m.group(0)
                if w in FUNCS: continue
                pieces.append(('math', st[last:m.start()]))
                pieces.append(('text', w))
                last = m.end()
            pieces.append(('math', st[last:]))
            buf = ''
            def emit(seg, ld, tr):
                s2 = seg.strip()
                if s2 and is_strong(s2):
                    res.append(ld + '$' + esc_tex(s2) + '$' + tr)
                else:
                    res.append(ld + seg + tr)
            for kind, seg in pieces:
                if kind == 'text':
                    emit(buf, lead, ''); lead = ''; buf = ''
                    res.append(seg)
                else:
                    buf += seg
            emit(buf, lead, trail)
        else:
            res.append(cand)
        cand = ''
    for seg, ism in runs:
        if ism: cand += seg
        else: flush(); res.append(seg)
    flush()
    return ''.join(res)


ID_LIKE = re.compile(r'^[A-Za-z]?\d*[a-z0-9]*-[a-z0-9-]+$')


def balance_subsup(html):
    """把 <sub>…</sub> / <sup>…</sup>（支持嵌套）转成占位符 \x01_{…}\x02 / \x01^{…}\x02"""
    out, i = [], 0
    while i < len(html):
        m = re.compile(r'<(sub|sup)>').search(html, i)
        if not m:
            out.append(html[i:]); break
        out.append(html[i:m.start()])
        tag = m.group(1)
        depth, j = 1, m.end()
        while j < len(html) and depth:
            n = re.compile(r'<(/?)' + tag + r'>').search(html, j)
            if not n:
                break
            depth += -1 if n.group(1) else 1
            j = n.end() if depth else n.start()
        inner = balance_subsup(html[m.end():j])
        out.append('\x01' + ('_' if tag == 'sub' else '^') + '{' + inner + '}\x02')
        i = j + len('</' + tag + '>')
    return ''.join(out)


def process_html(html, with_state=False):
    if ID_LIKE.match(html.strip()) or not html.strip():
        return (html, False) if with_state else html
    html = balance_subsup(html)
    out, pos = [], 0
    for m in TAG.finditer(html):
        if m.start() > pos:
            out.append(texify_text(html[pos:m.start()]))
        out.append(m.group(0))
        pos = m.end()
    rest = html[pos:]
    ends_in_tag = False
    if rest:
        # 模板字面量会把标签切开（如 `<div data-sec="` + ${id} + `">`），
        # 末尾未闭合的标签前缀必须原样保留，否则属性名会被当成数学文本
        m2 = re.match(r'<[^>]*$', rest)
        if m2:
            out.append(texify_text(rest[:m2.start()]))
            out.append(m2.group(0))
            rest = rest[m2.end():]
            ends_in_tag = True
        out.append(texify_text(rest))
    res = ''.join(out)
    # 落在公式外的孤立上下标 → 退回 HTML
    res = re.sub(r'\x01(_\{[^{}]*\}|\^\{[^{}]*\})\x02', lambda m: (
        '<sub>' + m.group(1)[2:-1] + '</sub>' if m.group(1)[0] == '_' else '<sup>' + m.group(1)[2:-1] + '</sup>'), res)
    return (res, ends_in_tag) if with_state else res


# ---------- JS 词法：只处理字符串字面量（手工扫描，支持模板嵌套插值） ----------
CANVAS_CALL = re.compile(r'(fillText|\.frame|\.hline|\.vline|\.text|\.vtext|\.label|querySelectorAll|querySelector|\.closest|\.matches)\s*\(')


def scan_string(src, i):
    """从 src[i]（引号字符）开始扫描一个字符串/模板字面量，返回 (结束下标, 类型, 片段列表)。
    模板字面量的片段列表为 [('text', s) | ('expr', s), ...]，expr 部分不转换。"""
    q = src[i]
    j = i + 1
    if q != '`':
        while j < len(src):
            c = src[j]
            if c == '\\': j += 2; continue
            if c == q or c == '\n': break
            j += 1
        return j + 1, 'str', [('text', src[i + 1:j])]
    parts, buf = [], ''
    while j < len(src):
        c = src[j]
        if c == '\\':
            buf += src[j:j + 2]; j += 2; continue
        if c == '`':
            j += 1; break
        if c == '$' and j + 1 < len(src) and src[j + 1] == '{':
            # 平衡匹配大括号，跳过其中的字符串与嵌套模板
            depth, k = 1, j + 2
            while k < len(src) and depth:
                ch = src[k]
                if ch in '"\'`':
                    k, _, _ = scan_string(src, k); continue
                if ch == '{': depth += 1
                elif ch == '}': depth -= 1
                k += 1
            parts.append(('text', buf)); buf = ''
            parts.append(('expr', src[j:k]))
            j = k; continue
        buf += c; j += 1
    parts.append(('text', buf))
    return j, 'tpl', parts


def protect_canvas(src):
    """把画布绘图调用里的字符串字面量换成占位，避免被改成 LaTeX（画布不渲染 KaTeX）"""
    saved, out, pos = [], [], 0
    while True:
        m = CANVAS_CALL.search(src, pos)
        if not m:
            out.append(src[pos:]); break
        out.append(src[pos:m.end()])
        i, depth, seg = m.end(), 1, []
        while i < len(src) and depth:
            c = src[i]
            if c in '"\'`':
                j, _, _ = scan_string(src, i)
                saved.append(src[i:j])
                seg.append(f'\ue000{len(saved) - 1}\ue001')
                i = j; continue
            if c == '(': depth += 1
            elif c == ')': depth -= 1
            seg.append(c); i += 1
        out.append(''.join(seg))
        pos = i
    return ''.join(out), saved


def restore_canvas(src, saved):
    return re.sub(r'\ue000(\d+)\ue001', lambda m: saved[int(m.group(1))], src)


def wrap_tex(res, q):
    """把转换结果写回 JS 源码：引号转义 + LaTeX 反斜杠双写"""
    if q == "'":
        res = re.sub(r"(?<!\\)'", r"\\'", res)
    elif q == '"':
        res = re.sub(r'(?<!\\)"', r'\\"', res)
    return res.replace(BS, '\\\\')


def process_js(src):
    src, saved = protect_canvas(src)
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        # 注释
        if c == '/' and i + 1 < n and src[i + 1] == '/':
            j = src.find('\n', i); j = n if j < 0 else j
            out.append(src[i:j]); i = j; continue
        if c == '/' and i + 1 < n and src[i + 1] == '*':
            j = src.find('*/', i + 2); j = n if j < 0 else j + 2
            out.append(src[i:j]); i = j; continue
        if c in '"\'`':
            j, kind, parts = scan_string(src, i)
            if kind == 'str':
                out.append(c + wrap_tex(process_html(parts[0][1]), c) + c)
            else:
                buf = '`'
                in_tag = False          # 跟踪"当前是否处在未闭合的 HTML 标签内"
                for pk, pv in parts:
                    if pk == 'expr':
                        buf += pv; continue
                    seg = pv
                    if in_tag:
                        k = seg.find('>')
                        if k < 0:
                            buf += seg; continue          # 整个片段都在标签内
                        buf += seg[:k + 1]; in_tag = False; seg = seg[k + 1:]
                        if not seg:
                            continue
                    # 模板插值边界处的数学表达（如 `P = ${cnt}/36 = ${x}`）会跨越插值，
                    # 强行转换会产生碎片公式，故对以运算符收尾/开头的片段保守跳过
                    # 去掉首尾 HTML 标签后再判断，避免把以 `>` 结尾的标签误判为运算符
                    tail = re.sub(r'(<[^>]*>|\s)+$', '', pv).strip()
                    head = re.sub(r'^(<[^>]*>|\s)+', '', pv).strip()
                    OPS = '=<>+-*/≤≥≈~'
                    # head 以 `<` 开头说明是未闭合标签的起始，应交给 process_html（它会保护标签）
                    head_op = head and head[0] in OPS and head[0] != '<'
                    if tail and (tail[-1] in OPS or head_op):
                        buf += pv; continue
                    res_seg, in_tag = process_html(seg, with_state=True)
                    buf += wrap_tex(res_seg, '`')
                out.append(buf + '`')
            i = j; continue
        out.append(c); i += 1
    return restore_canvas(''.join(out), saved)


def main():
    path = pathlib.Path(sys.argv[1])
    src = path.read_text(encoding='utf-8')
    new = process_js(src)
    if '--write' in sys.argv:
        path.write_text(new, encoding='utf-8')
        print(f'{path.name}: {src.count("$")} → {new.count("$")} 个 $，变化 {sum(1 for a, b in zip(src.split(chr(10)), new.split(chr(10))) if a != b)} 行')
    else:
        print(new)


if __name__ == '__main__':
    main()
