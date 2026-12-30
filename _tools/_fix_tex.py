#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""修复 _texify.py 转换遗留的公式破损 / 伪公式 / URL 污染。
先全量校验命中次数，全部通过才落盘（fail-fast，不产生半成品）。"""
import re, sys, io

import os
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js') + os.sep   # 相对脚本自身，搬家后仍可用
plan = {}           # 文件 -> [(old, new, 期望次数), ...]，同一文件的多组替换合并


def add(fn, *pairs):
    plan.setdefault(fn, []).extend(pairs)


# ---------- 1. 破折号 / 连字符被包成数学 ----------
add('knowledge.js', ('—$-X$', '——$X$', 2),
    ('$-$—', '——', None), ('—$-$', '——', None),
    ("t ? Math.round(o / t * 100) + '%' : '$-$'",
     "t ? Math.round(o / t * 100) + '%' : '—'", 1),
    ("const last = att.length ? att[0].ok + '/' + att[0].total : '$-$'",
     "const last = att.length ? att[0].ok + '/' + att[0].total : '—'", 1),
    ('de Moivre$-$Laplace', 'de Moivre-Laplace', 1),
    ('Lindeberg$-L$évy', 'Lindeberg–Lévy', 1))
add('cases.js', ('—$-AI$', '——AI', 1), ('$-$—', '——', None), ('—$-$', '——', None))
add('exercises.js', ('—$-CLT$', '——CLT', 1))
add('m4.js', ('—$-CLT$', '——CLT', 1))
add('m2.js', ('—$-k$', '——$k$', 1), ('$-$—', '——', None), ('—$-$', '——', None))
add('m1.js', ('$-$—', '——', None), ('—$-$', '——', None),
    ("st.n ? fmtP(st.hits / st.n) : '$-$'", "st.n ? fmtP(st.hits / st.n) : '—'", 1),
    ('${nB}$-$${nAB}', '${nB}-${nAB}', 1))
add('m3.js', ('$-$—', '——', None), ('—$-$', '——', None),
    ('沿 $-$对角线', '沿 −对角线', 1))

# ---------- 2. 上标被拆碎 ----------
add('m1.js', ('(1-p)^{n}^{-}^{k}', '(1-p)^{n-k}', 1))
add('m2.js', ('g^{-}^{1}', 'g^{-1}', 3))
add('exercises.js', ('g^{-}^{1}', 'g^{-1}', 2))
add('cases.js', ('10^{-}^{1}^{2}', '10^{-12}', 1),
    ('10^{-}^{8}', '10^{-8}', 1),
    ('10^{-}^{4}', '10^{-4}', 3))

# ---------- 3. 下标后跟裸命令 ----------
add('exercises.js', ('_\\\\max', '_{\\\\max}', 2), ('_\\\\min', '_{\\\\min}', 2))
add('m3.js', ('_\\\\max', '_{\\\\max}', 2), ('_\\\\min', '_{\\\\min}', 2))
add('tests.js', ('_\\\\max', '_{\\\\max}', 1))

# ---------- 4. 修饰命令缺参数（p\hat → \hat{p}） ----------
add('cases.js', ('$p\\\\hat$', '$\\\\hat{p}$', 1),
    ('$p\\\\hat=0.60$', '$\\\\hat{p}=0.60$', 1),
    ('$p\\\\hat=0.1030$', '$\\\\hat{p}=0.1030$', 1),
    ('\\\\sqrt{p\\\\hat(1-p\\\\hat)(1/n_{1}+1/n_{2})}',
     '\\\\sqrt{\\\\hat{p}(1-\\\\hat{p})(1/n_{1}+1/n_{2})}', 1),
    ('$\\\\lambda_$Waymo = 0.41，$\\\\lambda_$人类 = 2.78',
     'Waymo $\\\\lambda = 0.41$，人类 $\\\\lambda = 2.78$', 1))
add('m2.js', ('$F\\\\hat(x)$（洋红阶梯）$vs F(x)$（琥珀）',
              '$\\\\hat{F}(x)$（洋红阶梯）vs $F(x)$（琥珀）', 1),
    ('$D_{n}=\\\\sup|F\\\\hat(x)-F(x)|$', '$D_{n}=\\\\sup|\\\\hat{F}(x)-F(x)|$', 1))

# ---------- 5. 其它语义修正 ----------
add('m3.js', ('\\\\exp{-\\\\dots }', '\\\\exp(-\\\\dots)', 1))
add('m1.js', ('$\\\\dots$（圆面积比）', '…（圆面积比）', 1))

# ---------- 6. 模板插值把公式截断 / 容差写法规范 ----------
add('exercises.js',
    ('`设 X 的分布函数为 $F(x)=x^$${m}（$0 \\\\le x \\\\le 1$，其余为 0 或 1）。求密度 $f($${x0})（6 位小数）。`',
     '`设 X 的分布函数为 $F(x)=x^{${m}}$（$0 \\\\le x \\\\le 1$，其余为 0 或 1）。求密度 $f(${x0})$（6 位小数）。`', 1),
    ('`公式：$f(x)=(x^$${m})′ = ${m}x^${m - 1}`',
     '`公式：$f(x)=(x^{${m}})\' = ${m}x^{${m - 1}}$`', 1),
    ('`关键步骤：代入 x = ${x0}：${m} $\\\\times$ ${x0}^${m - 1}`',
     '`关键步骤：代入 $x=${x0}$：$${m}\\\\times ${x0}^{${m - 1}}$`', 1),
    ('答案按真实计算判定（绝对容差 $1e-6/$ 相对误差 1e-4），不做字符串比对。',
     '答案按真实计算判定（绝对容差 $10^{-6}$、相对误差 $10^{-4}$），不做字符串比对。', 1))
add('m3.js',
    ('`当前切片：$\\\\int_{0}^$${st.t.toFixed(2)} $f($${st.xs.toFixed(2)}, y)dy = <b class="c">${fmtQ(sliceInt)}</b>（积分完成后 = f_X(xs) = ${fmtQ(J.fX(xs))}）\\n`',
     '`当前切片：$\\\\int_{0}^{${st.t.toFixed(2)}} f(${st.xs.toFixed(2)}, y)\\\\,\\\\mathrm{d}y = $ <b class="c">${fmtQ(sliceInt)}</b>（积分完成后 = $f_X(x_s)$ = ${fmtQ(J.fX(xs))}）\\n`', 1))
add('knowledge.js',
    ('数值题按真实计算判定（绝对容差 $1e-6/$ 相对 1e-4）。',
     '数值题按真实计算判定（绝对容差 $10^{-6}$、相对误差 $10^{-4}$）。', 1))
add('tests.js', ('绝对误差 $\\\\le 1e-6$，或相对误差 $\\\\le 1e-4$',
                 '绝对误差 $\\\\le 10^{-6}$，或相对误差 $\\\\le 10^{-4}$', 1))
add('m4.js', ('$\\\\approx 1e-6$ 级别', '$\\\\approx 10^{-6}$ 级别', 1))
add('help.js', ('编码为网址片段（#state$=\\\\dots$）', '编码为网址片段（<code>#state=…</code>）', 1))

# ---------- 校验 ----------
texts = {}
errs = []
for fn, pairs in plan.items():
    if fn not in texts:
        texts[fn] = io.open(BASE + fn, encoding='utf-8').read()
    s = texts[fn]
    for old, new, cnt in pairs:
        n = s.count(old)
        if cnt is None:
            continue
        if n != cnt:
            errs.append(f'{fn}: 期望 {cnt} 处、实际 {n} 处 → {old[:70]!r}')
if errs:
    print('校验未通过：')
    print('\n'.join(errs))
    sys.exit(1)

# ---------- 落盘 ----------
report = []
for fn, pairs in plan.items():
    s = texts[fn]
    orig = s
    for old, new, cnt in pairs:
        n = s.count(old)
        if n:
            s = s.replace(old, new)
            report.append(f'{fn}: {old[:44]!r} → {new[:44]!r} ×{n}')
    if s != orig:
        io.open(BASE + fn, 'w', encoding='utf-8').write(s)

# ---------- 特殊处理：knowledge.js 控制字符、cases.js URL ----------
p = BASE + 'knowledge.js'
s = io.open(p, encoding='utf-8').read()
n = s.count('\x01') + s.count('\x02')
if n != 4:
    print(f'!! knowledge.js 控制字符期望 4，实际 {n}'); sys.exit(1)
io.open(p, 'w', encoding='utf-8').write(s.replace('\x01', '').replace('\x02', ''))
report.append(f'knowledge.js: 清除残留控制字符 U+0001/U+0002 ×{n}')

p = BASE + 'cases.js'
s = io.open(p, encoding='utf-8').read()
cnt = 0
def clean(m):
    global cnt
    if '$' in m.group():
        cnt += 1
        return m.group().replace('$', '')
    return m.group()
s = re.sub(r"https?://[^'\"\s,)]*", clean, s)
if s.count('$2026-10-09$') != 1:
    print('!! cases.js 日期伪公式未找到'); sys.exit(1)
s = s.replace('$2026-10-09$', '2026-10-09')
io.open(p, 'w', encoding='utf-8').write(s)
report.append(f'cases.js: 清理 URL 内 $ ×{cnt} 条；日期 $2026-10-09$ → 2026-10-09')

print('\n'.join(report))
print(f'\n共 {len(report)} 组修改')
