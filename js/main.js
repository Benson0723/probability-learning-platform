'use strict';
/* =====================================================================
 * App —— 主控框架：导航注册 / 视图切换 / 全局播放控制 / 种子 / 状态链接 /
 *        分步讲解（stepper）/ 键盘操作
 * ===================================================================== */
const App = {
  speed: 1,
  playing: false,
  seed: 2026,
  views: {},          /* id -> def {title, group, build(area, ctrl, ctl), steps?, tick?, step1?, reset?, hide?} */
  groups: [],         /* [{name, ids:[...]}] */
  current: null,
  curId: null,
  _lastT: 0,

  register(def) {
    this.views[def.id] = def;
    let g = this.groups.find(x => x.name === def.group);
    if (!g) { g = { name: def.group, ids: [] }; this.groups.push(g); }
    g.ids.push(def.id);
  },

  init() {
    /* 全局控制 */
    const $ = s => document.querySelector(s);
    this.$ = $;
    $('#btn-play').onclick = () => this.setPlay(true);
    $('#btn-pause').onclick = () => this.setPlay(false);
    $('#btn-step').onclick = () => { this.setPlay(false); this.views[this.curId]?.step1?.(); };
    $('#btn-reset').onclick = () => this.views[this.curId]?.reset?.();
    $('#btn-full').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen();
      else document.exitFullscreen();
    };
    $('#speed').onchange = e => { this.speed = +e.target.value; };
    $('#seed').onchange = e => { this.setSeed(parseInt(e.target.value, 10) || 2026); };
    $('#btn-reseed').onclick = () => this.setSeed((Math.random() * 1e6) | 0);
    $('#btn-state').onclick = () => {
      const url = this.stateURL();
      navigator.clipboard?.writeText(url).catch(() => {});
      this.note('已复制状态链接：' + url);
    };

    /* 分步讲解 */
    $('#stp-prev').onclick = () => this.stpMove(-1);
    $('#stp-next').onclick = () => this.stpMove(1);
    $('#stp-replay').onclick = () => this.stpGo(0);
    $('#stp-close').onclick = () => this.stpStop();
    $('#stp-jump').onchange = e => this.stpGo(+e.target.value);

    /* 键盘 */
    document.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' && document.activeElement.type !== 'range' || tag === 'TEXTAREA';
      if (e.code === 'Space' && !typing) { e.preventDefault(); this.setPlay(!this.playing); }
      else if (e.code === 'ArrowRight' && !typing && !$('#stepper').hidden) this.stpMove(1);
      else if (e.code === 'ArrowLeft' && !typing && !$('#stepper').hidden) this.stpMove(-1);
      else if (e.key === 'r' || e.key === 'R') { if (!typing) this.views[this.curId]?.reset?.(); }
      else if (e.key === 'f' || e.key === 'F') { if (!typing) $('#btn-full').click(); }
    });

    /* 动画主循环 */
    requestAnimationFrame(t => this.loop(t));

    /* 从 URL 恢复 */
    const m = location.hash.match(/state=(\w+)/);
    if (m) {
      try {
        const st = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
        if (st.seed) { this.seed = st.seed; $('#seed').value = st.seed; }
        if (st.v && this.views[st.v]) { this.buildNav(); this.show(st.v, st.p); return; }
      } catch (e) { /* 忽略损坏的状态 */ }
    }
    this.buildNav();
    this.show(this.groups[0].ids[0]);
  },

  setSeed(s) {
    this.seed = s >>> 0;
    this.$('#seed').value = this.seed;
    /* 换种子 = 重置当前视图（重新播种采样） */
    this.views[this.curId]?.reset?.();
  },

  rng(salt = 0) { return K.mulberry32((this.seed ^ (salt * 0x9E3779B9)) >>> 0); },

  stateURL() {
    const p = this.views[this.curId]?.getState?.() || {};
    const st = { v: this.curId, seed: this.seed, p };
    return location.origin === 'null' || !location.origin
      ? location.pathname + '#state=' + btoa(unescape(encodeURIComponent(JSON.stringify(st))))
      : location.href.split('#')[0] + '#state=' + btoa(unescape(encodeURIComponent(JSON.stringify(st))));
  },

  buildNav() {
    const nav = this.$('#nav');
    nav.innerHTML = '';
    this.groups.forEach((g, gi) => {
      const b = document.createElement('button');
      b.textContent = g.name;
      b.onclick = () => this.show(g.ids[0]);
      b.dataset.group = gi;
      nav.appendChild(b);
      /* 侧栏标题由 show() 决定 */
    });
  },

  navActive() {
    const gi = this.groups.findIndex(g => g.ids.includes(this.curId));
    [...this.$('#nav').children].forEach((b, i) => {
      b.classList.toggle('active', i === gi);
      b.classList.toggle('warn-tab', ['练习挑战', '错题本', '验证报告'].includes(this.groups[i].name));
    });
    return gi;
  },

  show(id, restoreParams) {
    const def = this.views[id];
    if (!def) return;
    if (this.current?.hide) try { this.current.hide(); } catch (e) {}
    this.setPlay(false);
    this.curId = id;
    this.current = def;
    this.navActive();

    /* 侧栏：同组视图列表 */
    const gi = this.groups.findIndex(g => g.ids.includes(id));
    const sb = this.$('#sidebar');
    sb.innerHTML = '';
    this.groups[gi].ids.forEach(vid => {
      const v = this.views[vid];
      const b = document.createElement('button');
      b.className = 'view-btn' + (vid === id ? ' active' : '');
      b.innerHTML = v.title + (v.desc ? `<small>${v.desc}</small>` : '');
      b.onclick = () => this.show(vid);
      sb.appendChild(b);
    });

    this.$('#view-title').textContent = def.title;
    const area = this.$('#canvas-area');
    const ctrl = this.$('#ctrl');
    area.innerHTML = ''; ctrl.innerHTML = '';
    this.$('#footer-note').textContent = '';

    const ctl = {
      app: this,
      note: s => { this.$('#footer-note').innerHTML = s; },
      slider: (opts) => this.mkSlider(ctrl, opts),
      select: (opts) => this.mkSelect(ctrl, opts),
      text: (opts) => this.mkText(ctrl, opts),
      buttons: (opts) => this.mkButtons(ctrl, opts),
      header: (t) => { const h = document.createElement('h3'); h.textContent = t; ctrl.appendChild(h); },
      box: (html, cls = 'readout') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; ctrl.appendChild(d); return d; },
      formula: (html) => { const d = document.createElement('div'); d.className = 'formula'; d.innerHTML = html; ctrl.appendChild(d); return d; },
      hint: (html) => { const d = document.createElement('div'); d.className = 'hintbox'; d.innerHTML = html; ctrl.appendChild(d); return d; },
      canvas: (w, h, cap) => mkCanvas(area, w, h, cap),
      stepper: (steps) => this.stpStart(steps)
    };
    try {
      def.build(area, ctrl, ctl, restoreParams);
    } catch (e) {
      area.innerHTML = `<div style="color:var(--warn)">视图构建出错：${e.message}</div>`;
      console.error(e);
    }
    if (def.steps?.length) this.stpStart(def.steps);
    else this.stpStop();
  },

  /* ---------- 控件工厂 ---------- */
  mkSlider(parent, { label, min, max, step, value, oninput, fmt, live = true }) {
    const row = document.createElement('div');
    row.className = 'ctl-row';
    const lab = document.createElement('label');
    const b = document.createElement('b');
    const show = v => { b.textContent = fmt ? fmt(v) : (+v).toFixed(step < 1 ? 2 : 0); };
    lab.appendChild(document.createTextNode(label)); lab.appendChild(b);
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = value;
    show(value);
    inp.oninput = () => { show(inp.value); oninput(+inp.value, inp); };
    row.appendChild(lab); row.appendChild(inp);
    parent.appendChild(row);
    return { input: inp, set(v) { inp.value = v; show(v); oninput(+v, inp); }, get: () => +inp.value };
  },
  mkSelect(parent, { label, options, value, onchange }) {
    const row = document.createElement('div');
    row.className = 'ctl-row';
    if (label) { const l = document.createElement('label'); l.textContent = label; row.appendChild(l); }
    const sel = document.createElement('select');
    for (const o of options) {
      const op = document.createElement('option');
      op.value = o.v; op.textContent = Tex.plain(o.t);   /* option 内不渲染公式，转成 Unicode 纯文本 */
      sel.appendChild(op);
    }
    sel.value = value;
    sel.onchange = () => onchange(sel.value, sel);
    row.appendChild(sel);
    parent.appendChild(row);
    return sel;
  },
  mkText(parent, { label, value, onchange }) {
    const row = document.createElement('div');
    row.className = 'ctl-row';
    if (label) { const l = document.createElement('label'); l.textContent = label; row.appendChild(l); }
    const inp = document.createElement('input');
    inp.type = 'text'; inp.value = value; inp.spellcheck = false;
    inp.style.cssText = 'flex:1;min-width:0;background:#0C1228;border:1px solid var(--line);border-radius:4px;color:var(--text);padding:4px 8px;font:12px Menlo,Consolas,monospace';
    inp.onchange = () => onchange(inp.value.trim(), inp);
    row.appendChild(inp);
    parent.appendChild(row);
    return { input: inp, set(v) { inp.value = v; } };
  },
  mkButtons(parent, { options, value, onchange, id }) {
    const row = document.createElement('div');
    row.className = 'btn-row';
    if (id) row.id = id;
    let cur = value;
    const btns = [];
    for (const o of options) {
      const b = document.createElement('button');
      b.textContent = o.t; b.title = o.tip || '';
      if (o.v === cur) b.classList.add('active');
      b.onclick = () => {
        cur = o.v;
        btns.forEach((x, i) => x.classList.toggle('active', options[i].v === cur));
        onchange(cur);
      };
      btns.push(b); row.appendChild(b);
    }
    parent.appendChild(row);
    return row;
  },

  /* ---------- 播放 / 单帧 ---------- */
  setPlay(p) {
    this.playing = p;
    this.$('#btn-play').style.opacity = p ? 1 : 0.6;
    this.$('#btn-pause').style.opacity = p ? 0.6 : 1;
  },
  loop(t) {
    const dt = Math.min(0.1, (t - this._lastT) / 1000);
    this._lastT = t;
    if (this.playing) this.views[this.curId]?.tick?.(dt * this.speed);
    requestAnimationFrame(tt => this.loop(tt));
  },

  /* ---------- 分步讲解 ---------- */
  stpStart(steps) {
    if (!steps?.length) { this.stpStop(); return; }
    this._steps = steps;
    this._stepIdx = -1;
    const sp = this.$('#stepper');
    sp.hidden = false;
    const jmp = this.$('#stp-jump');
    jmp.innerHTML = steps.map((s, i) =>
      `<option value="${i}">${i + 1}. ${Tex.plain(String(s.t))}</option>`).join('');   /* option 不渲染公式 */
  },
  stpGo(i) {
    if (!this._steps) return;
    this._stepIdx = Math.max(0, Math.min(this._steps.length - 1, i));
    const s = this._steps[this._stepIdx];
    this.$('#stp-title').innerHTML = s.t;
    this.$('#stp-progress').textContent = `第 ${this._stepIdx + 1} / ${this._steps.length} 步`;
    this.$('#stp-text').innerHTML = s.d;
    this.$('#stp-jump').value = this._stepIdx;
    try { s.apply?.call(this.views[this.curId] || {}); } catch (e) { console.error(e); }
  },
  stpMove(d) {
    if (!this._steps) return;
    const ni = this._stepIdx + d;
    if (ni >= 0 && ni < this._steps.length) this.stpGo(ni);
  },
  stpStop() {
    this.$('#stepper').hidden = true;
    this._steps = null; this._stepIdx = -1;
  },

  /* ---------- 底部提示 ---------- */
  note(s) { this.$('#footer-note').innerHTML = s; }
};

/* 通用帮助函数 */
function el(tag, cls, html) {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  if (html !== undefined) d.innerHTML = html;
  return d;
}
function fmtP(x) { return K.fmt6(Math.min(1, Math.max(0, x))); }   /* 概率 6 位小数 */
function fmtQ(x) { return K.fmt4(x); }                             /* 其他量 4 位有效 */
/* 答案显示：概率（0~1）用 6 位小数，其余（期望、方差、参数等）用 4 位有效数字 */
function fmtA(x) { return (x >= 0 && x <= 1) ? fmtP(x) : fmtQ(x); }
