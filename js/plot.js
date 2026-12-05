'use strict';
/* =====================================================================
 * 绘图辅助层：Canvas 封装（坐标映射、坐标轴、曲线、条形、热力图、等高线）
 * 配色遵循规范：理论分布青蓝 / 累积面积琥珀 / 实验频率洋红 / 警示橙红
 * ===================================================================== */
const CV = {
  theory: '#4CC9F0', cum: '#FFB703', freq: '#F72585', warn: '#FF6B35',
  text: '#E8ECF4', dim: '#8A94B8', grid: 'rgba(76,201,240,.12)',
  band: 'rgba(232,236,244,.13)', good: '#7BE58A'
};

/* 创建 HiDPI 画布，返回包装对象 */
function mkCanvas(parent, w, h, caption) {
  const card = document.createElement('div');
  card.className = 'canvas-card';
  const cv = document.createElement('canvas');
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.tabIndex = 0;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  card.appendChild(cv);
  if (caption) {
    const cap = document.createElement('div');
    cap.className = 'cv-cap'; cap.textContent = caption;
    card.appendChild(cap);
  }
  parent.appendChild(card);
  return { cv, ctx, w, h, card };
}

/* 坐标绘图封装 */
class Plot {
  constructor(cnv, xr, yr, opts = {}) {
    this.cnv = cnv;
    this.ctx = cnv.ctx;
    this.w = cnv.w; this.h = cnv.h;
    this.ml = opts.ml ?? 52; this.mr = opts.mr ?? 14;
    this.mt = opts.mt ?? 26; this.mb = opts.mb ?? 38;
    this.xr = xr; this.yr = yr;
    this.ctx.clearRect(0, 0, this.w, this.h);
    /* 细网格背景 */
    const g = this.ctx;
    g.strokeStyle = CV.grid; g.lineWidth = 1;
    for (let i = 1; i < 12; i++) {
      const x = this.ml + (this.w - this.ml - this.mr) * i / 12;
      g.beginPath(); g.moveTo(x, this.mt); g.lineTo(x, this.h - this.mb); g.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = this.mt + (this.h - this.mt - this.mb) * i / 8;
      g.beginPath(); g.moveTo(this.ml, y); g.lineTo(this.w - this.mr, y); g.stroke();
    }
  }
  X(x) { const [a, b] = this.xr; return this.ml + (x - a) / (b - a) * (this.w - this.ml - this.mr); }
  Y(y) { const [a, b] = this.yr; return this.h - this.mb - (y - a) / (b - a) * (this.h - this.mt - this.mb); }
  frame(xlab = '', ylab = '', title = '') {
    const g = this.ctx;
    this._vl = { x: -1e4, row: -1 };   /* 每帧重置 vline 标签错位计数 */
    g.strokeStyle = CV.dim; g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(this.ml, this.mt); g.lineTo(this.ml, this.h - this.mb);
    g.lineTo(this.w - this.mr, this.h - this.mb); g.stroke();
    /* 刻度 */
    g.fillStyle = CV.dim; g.font = '11px "Segoe UI"'; g.textAlign = 'center';
    for (let i = 0; i <= 6; i++) {
      const xv = this.xr[0] + (this.xr[1] - this.xr[0]) * i / 6;
      g.fillText(this._fmt(xv), this.X(xv), this.h - this.mb + 15);
    }
    g.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const yv = this.yr[0] + (this.yr[1] - this.yr[0]) * i / 4;
      g.fillText(this._fmt(yv), this.ml - 6, this.Y(yv) + 4);
    }
    if (xlab) { g.fillStyle = CV.text; g.textAlign = 'right'; g.fillText(xlab, this.w - this.mr, this.h - 6); }
    if (ylab) { g.save(); g.translate(14, this.mt + 4); g.rotate(-Math.PI / 2); g.textAlign = 'right'; g.fillText(ylab, 0, 0); g.restore(); }
    if (title) { g.fillStyle = CV.text; g.textAlign = 'left'; g.font = '12.5px "Segoe UI"'; g.fillText(title, this.ml, this.mt - 8); }
    return this;
  }
  _fmt(v) {
    const a = Math.abs(v);
    if (a >= 1000 || (a > 0 && a < 0.01)) return v.toExponential(1);
    if (Number.isInteger(v)) return String(v);
    return +v.toFixed(2) + '';
  }
  curve(f, color, width = 2.2, x0 = this.xr[0], x1 = this.xr[1], n = 420, dash = null) {
    const g = this.ctx;
    g.strokeStyle = color; g.lineWidth = width;
    if (dash) g.setLineDash(dash); else g.setLineDash([]);
    g.beginPath();
    let started = false;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = f(x);
      if (!isFinite(y) || y === null) { started = false; continue; }
      if (!started) { g.moveTo(this.X(x), this.Y(y)); started = true; }
      else g.lineTo(this.X(x), this.Y(y));
    }
    g.stroke(); g.setLineDash([]);
    return this;
  }
  /* 累积面积着色（琥珀） */
  area(f, a, b, color = CV.cum, alpha = 0.28) {
    const g = this.ctx;
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(this.X(a), this.Y(0));
    const n = 200;
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n;
      g.lineTo(this.X(x), this.Y(f(x)));
    }
    g.lineTo(this.X(b), this.Y(0));
    g.closePath(); g.fill();
    g.restore();
    return this;
  }
  /* 离散分布律：竖杆（理论） */
  stems(pmfFn, x0, x1, color = CV.theory, width = 3) {
    const g = this.ctx;
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round';
    for (let x = x0; x <= x1; x++) {
      const p = pmfFn(x);
      if (p <= 0) continue;
      g.beginPath();
      g.moveTo(this.X(x), this.Y(0)); g.lineTo(this.X(x), this.Y(p));
      g.stroke();
    }
    return this;
  }
  /* 实验频率条形（半透明洋红，宽一点） */
  barsH(map, color = CV.freq, wpx = null) {
    const g = this.ctx;
    g.fillStyle = color; g.globalAlpha = 0.45;
    const keys = [...map.keys()];
    const bw = wpx ?? Math.max(4, (this.w - this.ml - this.mr) / Math.max(30, keys.length) * 0.7);
    for (const k of keys) {
      const p = map.get(k);
      if (p <= 0) continue;
      const x = typeof k === 'number' ? this.X(k) : k;
      g.fillRect(x - bw / 2, this.Y(p), bw, this.Y(0) - this.Y(p));
    }
    g.globalAlpha = 1;
    return this;
  }
  dots(pts, color = CV.freq, r = 2.5, alpha = 1) {
    const g = this.ctx;
    g.save(); g.globalAlpha = alpha; g.fillStyle = color;
    for (const [x, y] of pts) {
      g.beginPath(); g.arc(this.X(x), this.Y(y), r, 0, 2 * Math.PI); g.fill();
    }
    g.restore();
    return this;
  }
  polyline(pts, color, width = 1.6, alpha = 1) {
    const g = this.ctx;
    g.save(); g.globalAlpha = alpha;
    g.strokeStyle = color; g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? g.moveTo(this.X(x), this.Y(y)) : g.lineTo(this.X(x), this.Y(y)));
    g.stroke(); g.restore();
    return this;
  }
  hline(y, color = CV.dim, dash = [5, 4], label = '') {
    const g = this.ctx;
    g.save(); g.strokeStyle = color; g.setLineDash(dash); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(this.ml, this.Y(y)); g.lineTo(this.w - this.mr, this.Y(y)); g.stroke();
    g.setLineDash([]);
    if (label) { g.fillStyle = color; g.font = '11px "Segoe UI"'; g.textAlign = 'left'; g.fillText(label, this.ml + 4, this.Y(y) - 4); }
    g.restore();
    return this;
  }
  vline(x, color = CV.warn, dash = [5, 4], label = '') {
    const g = this.ctx;
    g.save(); g.strokeStyle = color; g.setLineDash(dash); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(this.X(x), this.mt); g.lineTo(this.X(x), this.h - this.mb); g.stroke();
    g.setLineDash([]);
    if (label) {
      /* 标签横向拥挤时自动下移一行，避免互相压字 */
      const px = this.X(x) + 4;
      this._vl = this._vl || { x: -1e4, row: -1 };
      const row = (px - this._vl.x < 90) ? (this._vl.row + 1) % 3 : 0;
      this._vl = { x: px, row };
      g.fillStyle = color; g.font = '11px "Segoe UI"'; g.textAlign = 'left';
      g.fillText(label, px, this.mt + 12 + row * 14);
    }
    g.restore();
    return this;
  }
  text(x, y, s, color = CV.text, size = 12, align = 'left') {
    const g = this.ctx;
    g.fillStyle = color; g.font = size + 'px "Segoe UI"'; g.textAlign = align;
    g.fillText(s, this.X(x), this.Y(y));
    return this;
  }
  raw(fn) { fn(this.ctx, this); return this; }
}

/* 热力图（ImageData）：f 在 [x0,x1]×[y0,y1] 网格上，归一化着色（深→青蓝→琥珀） */
function heatmap(ctx, cnv, f, xr, yr, levels = 140) {
  const { ml, mr, mt, mb } = { ml: 52, mr: 14, mt: 26, mb: 38 };
  const W = Math.floor(cnv.w - ml - mr), H = Math.floor(cnv.h - mt - mb);
  let vmax = 0;
  const vals = new Float64Array(W * H);
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    const x = xr[0] + (xr[1] - xr[0]) * i / (W - 1);
    const y = yr[1] - (yr[1] - yr[0]) * j / (H - 1);   /* j=0 是顶部 */
    const v = f(x, y);
    vals[i * H + j] = v;
    if (v > vmax) vmax = v;
  }
  const img = ctx.createImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const t = vmax > 0 ? vals[i] / vmax : 0;
    /* 三段渐变：深靛蓝(0.06)→青蓝(0.55)→琥珀(1) */
    let r, g2, b;
    if (t < 0.5) {
      const s = t / 0.5;
      r = Math.round(15 + s * (76 - 15));
      g2 = Math.round(22 + s * (201 - 22));
      b = Math.round(48 + s * (240 - 48));
    } else {
      const s = (t - 0.5) / 0.5;
      r = Math.round(76 + s * (255 - 76));
      g2 = Math.round(201 + s * (183 - 201));
      b = Math.round(240 + s * (3 - 240));
    }
    img.data[i * 4] = r; img.data[i * 4 + 1] = g2; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
  }
  /* 放到临时画布再平滑缩放绘制到目标区域 */
  const tmp = document.createElement('canvas');
  tmp.width = W; tmp.height = H;
  tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tmp, ml, mt, W, H);
  ctx.restore();
  return vmax;
}

/* 简化版 marching squares 等高线 */
function contours(ctx, cnv, f, xr, yr, levelList, color = 'rgba(232,236,244,.75)') {
  const { ml, mr, mt, mb } = { ml: 52, mr: 14, mt: 26, mb: 38 };
  const N = 60, W = cnv.w - ml - mr, H = cnv.h - mt - mb;
  const g = new Array((N + 1) * (N + 1));
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const x = xr[0] + (xr[1] - xr[0]) * i / N;
    const y = yr[0] + (yr[1] - yr[0]) * j / N;
    g[i * (N + 1) + j] = f(x, y);
  }
  const px = (i, j) => ml + i / N * W;
  const py = (j) => mt + (1 - j / N) * H;
  const ip = (a, b, lv) => {
    const d = g[b] - g[a];
    return Math.abs(d) < 1e-15 ? 0.5 : (lv - g[a]) / d;
  };
  ctx.strokeStyle = color; ctx.lineWidth = 1.3;
  for (const lv of levelList) {
    ctx.beginPath();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v00 = g[i * (N + 1) + j], v10 = g[(i + 1) * (N + 1) + j];
      const v01 = g[i * (N + 1) + j + 1], v11 = g[(i + 1) * (N + 1) + j + 1];
      const idx = (v00 > lv ? 8 : 0) | (v10 > lv ? 4 : 0) | (v11 > lv ? 2 : 0) | (v01 > lv ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const topX = px(i, j) + (px(i + 1, j) - px(i, j)) * ip(i * (N + 1) + j, (i + 1) * (N + 1) + j, lv);
      const topY = py(j);
      const botX = px(i, j) + (px(i + 1, j) - px(i, j)) * ip(i * (N + 1) + j + 1, (i + 1) * (N + 1) + j + 1, lv);
      const botY = py(j + 1);
      const lefX = px(i, j);
      const lefY = py(j) + (py(j + 1) - py(j)) * ip(i * (N + 1) + j, i * (N + 1) + j + 1, lv);
      const rigX = px(i + 1, j);
      const rigY = py(j) + (py(j + 1) - py(j)) * ip((i + 1) * (N + 1) + j, (i + 1) * (N + 1) + j + 1, lv);
      const seg = (x1, y1, x2, y2) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); };
      switch (idx) {
        case 1: case 14: seg(lefX, lefY, botX, botY); break;
        case 2: case 13: seg(botX, botY, rigX, rigY); break;
        case 3: case 12: seg(lefX, lefY, rigX, rigY); break;
        case 4: case 11: seg(topX, topY, rigX, rigY); break;
        case 6: case 9:  seg(topX, topY, botX, botY); break;
        case 7: case 8:  seg(lefX, lefY, topX, topY); break;
        case 5:  seg(lefX, lefY, topX, topY); seg(botX, botY, rigX, rigY); break;
        case 10: seg(topX, topY, rigX, rigY); seg(lefX, lefY, botX, botY); break;
      }
    }
    ctx.stroke();
  }
}

/* 等距（伪 3D）曲面网线图 */
function surface3d(ctx, cnv, f, xr, yr, zmax, color = CV.theory, nGrid = 26) {
  const ox = 70, oy = cnv.h - 60;         /* 原点像素 */
  const axLen = cnv.w - 190, ayLen = cnv.h - 150, azLen = cnv.h - 170;
  const proj = (x, y, z) => {
    const u = (x - xr[0]) / (xr[1] - xr[0]);
    const v = (y - yr[0]) / (yr[1] - yr[0]);
    const px = ox + u * axLen - v * 0.42 * ayLen;
    const py = oy - v * 0.62 * ayLen * 0.9 - z / zmax * azLen;
    return [px, py];
  };
  ctx.save();
  ctx.strokeStyle = CV.dim; ctx.lineWidth = 1;
  /* 地面网格 */
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    let p = proj(xr[0] + (xr[1] - xr[0]) * i / 4, yr[0], 0);
    ctx.moveTo(p[0], p[1]);
    p = proj(xr[0] + (xr[1] - xr[0]) * i / 4, yr[1], 0);
    ctx.lineTo(p[0], p[1]); ctx.stroke();
    ctx.beginPath();
    p = proj(xr[0], yr[0] + (yr[1] - yr[0]) * i / 4, 0);
    ctx.moveTo(p[0], p[1]);
    p = proj(xr[1], yr[0] + (yr[1] - yr[0]) * i / 4, 0);
    ctx.lineTo(p[0], p[1]); ctx.stroke();
  }
  /* 沿两个方向的网线（画家算法：远排先画） */
  const rows = [];
  for (let j = 0; j <= nGrid; j++) {
    const y = yr[0] + (yr[1] - yr[0]) * j / nGrid;
    const pts = [];
    for (let i = 0; i <= nGrid; i++) {
      const x = xr[0] + (xr[1] - xr[0]) * i / nGrid;
      pts.push([x, y, f(x, y)]);
    }
    rows.push({ j, pts });
  }
  ctx.globalAlpha = 0.9;
  for (const r of rows) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath();
    r.pts.forEach((p, i) => {
      const q = proj(p[0], p[1], p[2]);
      i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
  }
  for (let i = 0; i <= nGrid; i += 2) {
    ctx.strokeStyle = 'rgba(255,183,3,.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    rows.forEach((r, j) => {
      const p = r.pts[i];
      const q = proj(p[0], p[1], p[2]);
      j === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
  }
  ctx.restore();
  return { proj, ox, oy, axLen, ayLen, azLen };
}

/* 协方差椭圆（特征分解 2×2） */
function covEllipse(ctx, cnv, X, Y, mx, my, s11, s12, s22, k = 2.2, color = CV.warn) {
  const tr = s11 + s22, det = s11 * s22 - s12 * s12;
  const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
  const l1 = tr / 2 + disc, l2 = Math.max(1e-12, tr / 2 - disc);
  let th = Math.atan2(l1 - s11, s12 || 1e-12);
  if (!isFinite(th)) th = 0;
  const a = Math.sqrt(l1) * k, b = Math.sqrt(l2) * k;
  const px = X(mx), py = Y(my);
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.ellipse(px, py, Math.abs(X(mx + a) - px), Math.abs(Y(my) - Y(my + b)), th, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/* 直方图（样本 → 密度） */
function histogram(xs, nb, lo, hi) {
  const binw = (hi - lo) / nb;
  const cnt = new Float64Array(nb);
  for (const x of xs) {
    let i = Math.floor((x - lo) / binw);
    if (i < 0) i = 0; if (i >= nb) i = nb - 1;
    cnt[i]++;
  }
  const n = xs.length;
  return { binw, cnt: [...cnt].map(c => c / (n * binw)) };
}
