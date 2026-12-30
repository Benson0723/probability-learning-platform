# 概率论交互式学习平台

面向本科公共课《概率论与数理统计》的交互式学习网站。章节体系、术语与符号依茆诗松《概率论与数理统计教程》（第三版），48 学时。

**纯静态站点**：原生 HTML / CSS / JavaScript，无后端、无构建步骤、无数据库、无外部 CDN。下载后双击 `index.html` 即可运行，**断网完全可用**（整体约 1.1 MB）。

## 快速开始

**在线访问（GitHub Pages）**：<https://benson0723.github.io/probability-learning-platform/>

也可以克隆到本地离线使用：

```bash
git clone https://github.com/Benson0723/probability-learning-platform.git
cd probability-learning-platform
open index.html        # macOS；Windows 双击 index.html 即可
```

## 功能模块

| 模块 | 内容 |
|---|---|
| **交互演示** | 4 章共 25 个可播放 / 单步 / 调参的 Canvas 演示（样本空间与事件、几何概型、条件概率与贝叶斯、伯努利试验、分布实验室、卷积、边际分布、条件分布、中心极限定理等） |
| **知识点目录** | 按章 / 节组织的知识卡片，含定义、定理、公式与易错点 |
| **章节自测** | 第一 / 二 / 三章题库各 **25 题**、第四章 17 题；每卷按小节轮转抽 10 题，逐题标注**章节号**、**课程目标 (1)(2)(3)** 与教材习题出处；三级提示 + 完整解析，错题自动进错题本，交卷成绩存入本机 |
| **练习挑战** | 参数化随机出题，答案由计算内核实时计算并按真实数值判定（绝对容差 1e-6 或相对误差 1e-4），不做字符串比对 |
| **案例分析** | 14 个结合时效性数据的应用案例（医疗、金融、社科、AI 输出辨析等），每个案例含背景、R 实现方法、交互实验与「使用方法」 |
| **学习统计** | 过程考核视角的学习记录：用时、进度、自测成绩、错题分布，可导出 JSON |
| **验证报告** | 16 个案例的数值核查记录 |

## 目录结构

```
index.html            入口页面
css/style.css         样式
js/kernel.js          概率计算内核（分布函数、卷积、数值积分、格式化）
js/plot.js            Canvas 绘图封装
js/latex.js           LaTeX 渲染层（KaTeX 自动渲染 + 画布文字转 Unicode）
js/main.js            应用框架（视图注册、路由、播放控制、工具函数）
js/m1.js ~ m4.js      四大模块的交互演示视图
js/knowledge.js       知识点目录、章节自测、学习统计
js/exercises.js       练习挑战、错题本
js/exercises_book.js  教材习题题库（67 道，取自茆诗松第二版课后习题）
js/cases.js           案例分析（14 个案例 + 实算内核）
js/help.js            使用说明
js/tests.js           内核自测（38 项）
vendor/katex/         KaTeX 0.16.11（本地化，仅含 woff2 字体，零外部请求）
docs/                 案例库全文《概率论课程应用案例库_2026.md / .pdf》
_verify/              回归验证脚本（见下）
_tools/               一次性迁移与修复脚本（LaTeX 转换、公式修复、静态校验）
_backup/              历史版本备份（仅本地保存，已被 .gitignore 排除）
```

脚本加载顺序：`kernel → plot → main → m1~m4 → exercises → tests → help → knowledge → exercises_book → cases`
（`exercises_book.js` 必须在 `knowledge.js` 之后，它会向章节自测题库与练习挑战追加教材习题。）

## 数学公式

- DOM 文本中的公式一律写作 `$...$` / `$$...$$`，由 `js/latex.js` 调用本地 KaTeX 渲染。
- 画布（Canvas）无法使用 KaTeX，文字走 `Tex.plain()` 转成规范 Unicode（`fₙ`、`μ`、`≤`）。
- 符号规范：微分正体 `\mathrm{d}x`、函数与算子正体（`\cos`、`\operatorname{Var}`）。
- 数学片段内**禁止裸 `<` / `>`**（会被浏览器当成标签），用 `\lt` / `\gt`。

## 回归验证

改动代码后请依次运行（Chrome 无头模式需加 `--no-sandbox`）：

```bash
node js/tests.js                       # 计算内核自测，应为 38/38
node _verify/_t.js                     # 题库批量生成，异常应为 0
node _verify/_newquiz.js               # 新题答案独立校验（暴力枚举 / 数值积分重算）
node _verify/_kcheck.js vendor/katex/katex.min.js js   # 全库公式静态校验
```

浏览器内验证页（需通过本地 HTTP 服务或直接以 `file://` 打开）：

- `_verify/_smoke5.html` —— 全站 42 视图巡检：统计公式节点数、KaTeX 解析失败、未渲染 `$`、脚本错误
- `_verify/_smoke6.html` —— 运行时题目公式校验（模板插值生成的题目文本只有运行时才成形）
- `_verify/_smoke4.html` —— 章节自测全流程（抽题 → 自动作答 → 交卷入库）
- `_verify/_shot2.html#视图id&hints=3&sol=1` —— 指定视图截图页

## 浏览器要求

Windows / macOS 桌面版 Chrome、Edge 最新版，分辨率 1366×768 以上。

## 第三方组件

- [KaTeX](https://katex.org/) 0.16.11，MIT License（`vendor/katex/LICENSE`）

## 许可

课程教学用途。教材习题版权归原作者所有，本仓库仅收录参数化改写后的题目与答案。
