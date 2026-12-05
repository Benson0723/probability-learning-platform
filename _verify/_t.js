global.K = require(__dirname + '/../js/kernel.js');
global.fmtQ = x => K.fmt4(x);
global.fmtP = x => K.fmt6(Math.min(1, Math.max(0, x)));
global.fmtA = x => (x >= 0 && x <= 1) ? global.fmtP(x) : global.fmtQ(x);
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../js/exercises_book.js', 'utf8');
const m = { exports: {} };
new Function('K', 'module', src + '\nmodule.exports = BK;')(K, m);
const BK = m.exports;
let bad = 0, n = 0;
for (const mod of Object.keys(BK)) {
  for (const item of BK[mod]) {
    for (let s = 1; s <= 25; s++) {
      const rng = K.mulberry32(s * 7919);
      const q = item.gen(rng);
      n++;
      if (q.type === 'calc') {
        if (!isFinite(q.ans)) { console.log(`✗ ${mod}/${item.src} seed${s}: ans=${q.ans}`); bad++; continue; }
        if (q.ans < 0 || (q.ans > 1 && /概率|P\(/.test(q.text) && !/期望|方差|标准误|n（|参数/.test(q.text))) {
          console.log(`? ${mod}/${item.src} seed${s}: ans=${q.ans} text=${q.text.slice(0,40)}`);
        }
      } else {
        if (!q.options.includes(q.ans)) { console.log(`✗ ${mod}/${item.src}: 选项不含答案`); bad++; }
      }
      if (!q.hints || q.hints.length !== 3) { console.log(`✗ ${mod}/${item.src}: 提示数 ${q.hints?.length}`); bad++; }
      if (!q.solution) { console.log(`✗ ${mod}/${item.src}: 缺解析`); bad++; }
      if (/undefined|NaN|\[object/.test(q.text + q.solution + q.hints.join(''))) { console.log(`✗ ${mod}/${item.src} seed${s}: 含 undefined/NaN`); bad++; }
    }
  }
}
console.log(`\n共测试 ${n} 次生成，异常 ${bad} 处；题库共 ${Object.values(BK).reduce((a, b) => a + b.length, 0)} 题`);
