/* 全库 LaTeX 片段静态校验：用 vendor 内的 KaTeX 逐段解析，报告所有解析错误。
   注意跳过跨模板插值（${...}）的伪片段。 */
const fs = require('fs');
const path = require('path');
/* 入参用相对路径时按「当前工作目录」解析，便于从仓库根直接调用 */
const katex = require(path.resolve(process.argv[2]));

const dir = path.resolve(process.argv[3]);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('_'));
let total = 0;
const errs = [];
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /\$(\$?)([^$\n]{1,400}?)\1\$/g;
  let m;
  while ((m = re.exec(src))) {
    const after = src[m.index + m[0].length] || '';
    const before = src[m.index - 1] || '';
    /* 闭合 $ 其实是 ${ 的开头，或起始 $ 是 }$ 的结尾 → 跨插值伪片段 */
    if (after === '{' || before === '}') continue;
    let seg = m[2];
    seg = seg.replace(/\\\\/g, '\\').replace(/\\(['"])/g, '$1');
    if (seg.includes('${')) continue;
    if (/[一-龥]/.test(seg)) continue;
    /* 花括号必须自平衡，否则说明片段被截断 */
    let depth = 0, bad = false;
    for (const ch of seg) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) { bad = true; break; } } }
    if (bad || depth !== 0) continue;
    total++;
    try {
      katex.renderToString(seg, { throwOnError: true, strict: false, trust: false });
    } catch (e) {
      const line = src.slice(0, m.index).split('\n').length;
      errs.push(`${f}:${line}  $${seg}$  →  ${String(e.message).split('\n')[0].slice(0, 80)}`);
    }
  }
}
console.log(`片段总数 ${total}，错误 ${errs.length}`);
errs.forEach(e => console.log(e));
