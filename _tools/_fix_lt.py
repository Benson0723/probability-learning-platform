#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把数学片段里的裸 < / > 换成 \\lt / \\gt，避免浏览器把 <x 当成 HTML 标签。
（画布文本由 Tex.plain() 还原成 Unicode，不受影响）"""
import io, sys

import os
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js') + os.sep   # 相对脚本自身，搬家后仍可用
plan = {}

def add(fn, *pairs):
    plan.setdefault(fn, []).extend(pairs)

add('exercises.js',
    ('$0<x<1$', '$0\\lt x\\lt 1$', 1),
    ('$0<x<y<1$', '$0\\lt x\\lt y\\lt 1$', 1),
    ('$1<z\\\\le 2$', '$1\\lt z\\\\le 2$', 1))

add('exercises_book.js',
    ('$x+y<${c}$', '$x+y\\lt ${c}$', 1),
    ('$x_{1}<x_{2}$', '$x_{1}\\lt x_{2}$', 1),
    ('$P\\\\{x_{1}<X<x_{2}\\\\}$', '$P\\\\{x_{1}\\lt X\\lt x_{2}\\\\}$', 1),
    ('$P\\\\{X<x_1\\\\}=\\\\alpha$', '$P\\\\{X\\lt x_1\\\\}=\\\\alpha$', 1),
    ('$P\\\\{x_1<X<x_2\\\\}=P\\\\{X<x_2\\\\}-P\\\\{X<x_1\\\\}=(1-\\\\beta)-\\\\alpha$',
     '$P\\\\{x_1\\lt X\\lt x_2\\\\}=P\\\\{X\\lt x_2\\\\}-P\\\\{X\\lt x_1\\\\}=(1-\\\\beta)-\\\\alpha$', 1),
    ('$P\\\\{X<x_1\\\\}=1-P\\\\{X\\\\ge x_1\\\\}=\\\\alpha=${al}$',
     '$P\\\\{X\\lt x_1\\\\}=1-P\\\\{X\\\\ge x_1\\\\}=\\\\alpha=${al}$', 1),
    ('$P\\\\{X<x_2\\\\}=P\\\\{X\\\\le x_2\\\\}=1-\\\\beta=${fmtQ(1 - be)}$',
     '$P\\\\{X\\lt x_2\\\\}=P\\\\{X\\\\le x_2\\\\}=1-\\\\beta=${fmtQ(1 - be)}$', 1),
    ('$P\\\\{x_1<X<x_2\\\\}=${fmtQ(1 - be)}-${al}=${fmtP(ans)}$',
     '$P\\\\{x_1\\lt X\\lt x_2\\\\}=${fmtQ(1 - be)}-${al}=${fmtP(ans)}$', 1),
    ('$P(|X-\\\\mu|<\\\\varepsilon)\\\\ge 1-\\\\dfrac{\\\\sigma^{2}}{\\\\varepsilon^{2}}$',
     '$P(|X-\\\\mu|\\lt \\\\varepsilon)\\\\ge 1-\\\\dfrac{\\\\sigma^{2}}{\\\\varepsilon^{2}}$', 1),
    ('P(Y<${over})', 'P(Y\\lt ${over})', 1),
    ('$Y<${over}$', '$Y\\lt ${over}$', 1),
    ('$U+V<c$', '$U+V\\lt c$', 1),
    ('$1<z\\\\le 2$', '$1\\lt z\\\\le 2$', 1),
    ('$P(|f_n-p|<\\\\varepsilon)\\\\ge 0.95$', '$P(|f_n-p|\\lt \\\\varepsilon)\\\\ge 0.95$', 1),
    ('$P(|f_n-p|<\\\\varepsilon)\\\\ge 1-pq/(n\\\\varepsilon^{2})$',
     '$P(|f_n-p|\\lt \\\\varepsilon)\\\\ge 1-pq/(n\\\\varepsilon^{2})$', 1))

add('m1.js',
    ('^{2}<0.25$', '^{2}\\lt 0.25$', 1),
    ('$y<2x(1-x)$', '$y\\lt 2x(1-x)$', 1))

add('m3.js',
    ('$0<x<y<1$', '$0\\lt x\\lt y\\lt 1$', 2),
    ('只在 x<y：X 几乎总小于 Y——差值图在 x<y 半区亮、x>y 暗到 0。',
     '只在 $x\\lt y$：X 几乎总小于 Y——差值图在 $x\\lt y$ 半区亮、$x\\gt y$ 暗到 0。', 1),
    ('$1<z\\\\le 2$', '$1\\lt z\\\\le 2$', 1),
    ('$\\\\rho<0$', '$\\\\rho\\lt 0$', 1))

add('m4.js',
    ('$+E|X|<\\\\infty$', '$+E|X|\\lt \\\\infty$', 1),
    ('$\\\\operatorname{Var}(X)<\\\\infty$', '$\\\\operatorname{Var}(X)\\lt \\\\infty$', 1))

add('cases.js',
    ("a: '$\\\\operatorname{Var}(\\\\Sigma w^{i}a^{i})$ 中出现交叉项 $2\\\\Sigma_{i$<j} Cov(wᵢaᵢ, wⱼaⱼ) > 0，<b>方差被放大</b>——这解释了\"独立同分布假设\"为什么在真实网络里只是近似（顺势铺垫案例 9）。' }",
     "a: '$\\\\operatorname{Var}(\\\\sum w^{i}a^{i})$ 中出现交叉项 $2\\\\sum_{i\\\\lt j}\\\\operatorname{Cov}(w_{i}a_{i}, w_{j}a_{j}) > 0$，<b>方差被放大</b>——这解释了\"独立同分布假设\"为什么在真实网络里只是近似（顺势铺垫案例 9）。' }", 1))

texts, errs = {}, []
for fn, pairs in plan.items():
    texts[fn] = io.open(BASE + fn, encoding='utf-8').read()
    for old, new, cnt in pairs:
        n = texts[fn].count(old)
        if n != cnt:
            errs.append(f'{fn}: 期望 {cnt} 处、实际 {n} 处 → {old[:70]!r}')
if errs:
    print('校验未通过：'); print('\n'.join(errs)); sys.exit(1)

report = []
for fn, pairs in plan.items():
    s = orig = texts[fn]
    for old, new, cnt in pairs:
        s = s.replace(old, new)
        report.append(f'{fn}: {old[:40]!r} → {new[:40]!r} ×{cnt}')
    if s != orig:
        io.open(BASE + fn, 'w', encoding='utf-8').write(s)
print('\n'.join(report))
print(f'\n共 {len(report)} 组修改')
