import { C, cAbs, formatApproxComplex } from './complex-expr.js';

const tex = String.raw;

export const BRANCH_SURFACES = [
  {
    id: 'sqrt',
    label: '平方根 √z（2 叶）',
    tex: tex`w = \sqrt{z}`,
    sheets: 2,
    maxTurns: 2,
    defaultTheta: 2 * Math.PI,
    jumps: [
      ['0', 0],
      ['π', Math.PI],
      ['2π（换叶！）', 2 * Math.PI],
      ['4π（闭合）', 4 * Math.PI],
    ],
    note: tex`绕原点走完第一圈 \(\theta=2\pi\) 时，\(z\) 回到 \(+1\)，但 \(w=\sqrt{z}\) 从 \(+1\) 变成 \(-1\)（滑入第 2 叶）！这就是钥匙孔围道上下两岸符号相反的立体根源。`,
  },
  {
    id: 'cbrt',
    label: '立方根 ∛z（3 叶）',
    tex: tex`w = z^{1/3}`,
    sheets: 3,
    maxTurns: 3,
    defaultTheta: 2 * Math.PI,
    jumps: [
      ['0', 0],
      ['2π（第 2 叶）', 2 * Math.PI],
      ['4π（第 3 叶）', 4 * Math.PI],
      ['6π（闭合）', 6 * Math.PI],
    ],
    note: tex`每绕原点一圈，相位多乘一个三次单位根 \(e^{2\pi i/3}\)。要连绕 3 圈（\(6\pi\)）才能在黎曼曲面上重新闭合！`,
  },
  {
    id: 'log',
    label: '对数 ln z（无穷螺旋）',
    tex: tex`w = \ln z = \ln|z| + i\arg z`,
    sheets: Infinity,
    maxTurns: 2.5,
    defaultTheta: 2 * Math.PI,
    jumps: [
      ['0', 0],
      ['π', Math.PI],
      ['2π（升高 2πi）', 2 * Math.PI],
      ['4π（升高 4πi）', 4 * Math.PI],
    ],
    note: tex`对数曲面是一座永不闭合的螺旋坡道！每逆时针绕原点 1 圈，虚部 \(\arg z\) 就精确抬升 \(+2\pi\)——这正是 \(\oint_{|z|=1}\frac{\mathrm dz}{z}=\Delta(\ln z)=2\pi i\) 的几何灵魂。`,
  },
  {
    id: 'dogbone',
    label: '狗骨头 √(z²−1)',
    tex: tex`w = \sqrt{z^2-1}`,
    sheets: 2,
    maxTurns: 2,
    defaultTheta: 2 * Math.PI,
    jumps: [
      ['0', 0],
      ['π', Math.PI],
      ['2π（对比！）', 2 * Math.PI],
      ['4π', 4 * Math.PI],
    ],
    note: tex`切在有限线段 \([-1,1]\) 上。单绕右分支点 \(+1\) 会跨叶变号；而狗骨头围道同时包住 \(-1\) 和 \(+1\)，两个负号相乘 \((-1)(-1)=+1\)，绕一圈就稳稳留在第 1 叶！`,
  },
];

/**
 * Analytically continue w(θ) along the chosen walk path on a multi-valued Riemann surface.
 * Returns { z, w, sheet, closed, startW, phaseRatio, height }.
 */
export function evaluateBranchWalk(surfaceId, theta, { dogboneLoop = 'both', heightMode = 're' } = {}) {
  if (surfaceId === 'sqrt') {
    const r = 1.0;
    const z = C(r * Math.cos(theta), r * Math.sin(theta));
    const w = C(Math.cos(theta / 2), Math.sin(theta / 2));
    const startW = C(1, 0);
    const turns = theta / (2 * Math.PI);
    const sheet = (Math.floor((theta + 1e-9) / (2 * Math.PI)) % 2) + 1;
    const atReturnZ = Math.abs(turns - Math.round(turns)) < 0.025 && turns > 0.1;
    const closed = atReturnZ && Math.hypot(w.re - startW.re, w.im - startW.im) < 0.06;
    return {
      z,
      w,
      startW,
      sheet,
      sheetText: `第 ${sheet} / 2 叶`,
      closed,
      atReturnZ,
      phaseRatio: C(w.re, w.im),
      height: heightMode === 're' ? w.re : w.im,
    };
  }

  if (surfaceId === 'cbrt') {
    const r = 1.0;
    const z = C(r * Math.cos(theta), r * Math.sin(theta));
    const w = C(Math.cos(theta / 3), Math.sin(theta / 3));
    const startW = C(1, 0);
    const turns = theta / (2 * Math.PI);
    const sheet = (Math.floor((theta + 1e-9) / (2 * Math.PI)) % 3) + 1;
    const atReturnZ = Math.abs(turns - Math.round(turns)) < 0.025 && turns > 0.1;
    const closed = atReturnZ && Math.hypot(w.re - startW.re, w.im - startW.im) < 0.06;
    return {
      z,
      w,
      startW,
      sheet,
      sheetText: `第 ${sheet} / 3 叶`,
      closed,
      atReturnZ,
      phaseRatio: C(w.re, w.im),
      height: heightMode === 're' ? w.re : w.im,
    };
  }

  if (surfaceId === 'log') {
    const r = 1.0;
    const z = C(r * Math.cos(theta), r * Math.sin(theta));
    const w = C(0, theta);
    const startW = C(0, 0);
    const turns = theta / (2 * Math.PI);
    const sheet = Math.floor((theta + 1e-9) / (2 * Math.PI));
    const atReturnZ = Math.abs(turns - Math.round(turns)) < 0.025 && turns > 0.1;
    return {
      z,
      w,
      startW,
      sheet,
      sheetText: `第 ${sheet} 层 (+${(theta / Math.PI).toFixed(2)}πi)`,
      closed: false,
      atReturnZ,
      phaseRatio: C(Math.cos(theta), Math.sin(theta)),
      height: (theta / (2 * Math.PI)) * 0.65 - 0.65,
    };
  }

  // dogbone: w = sqrt(z^2 - 1)
  if (dogboneLoop === 'both') {
    // Confocal ellipse z = cosh(u + iθ), u = 0.45 => w = +sinh(u + iθ) stays smoothly on Sheet 1!
    const u = 0.45;
    const z = C(Math.cosh(u) * Math.cos(theta), Math.sinh(u) * Math.sin(theta));
    const w = C(Math.sinh(u) * Math.cos(theta), Math.cosh(u) * Math.sin(theta));
    const startW = C(Math.sinh(u), 0);
    const turns = theta / (2 * Math.PI);
    const atReturnZ = Math.abs(turns - Math.round(turns)) < 0.025 && turns > 0.1;
    const closed = atReturnZ && Math.hypot(w.re - startW.re, w.im - startW.im) < 0.06;
    return {
      z,
      w,
      startW,
      sheet: 1,
      sheetText: '恒留第 1 叶（双分支点抵消）',
      closed,
      atReturnZ,
      phaseRatio: C(1, 0),
      height: heightMode === 're' ? w.re * 0.85 : w.im * 0.85,
    };
  }

  // Single loop around z = +1: z(θ) = 1 + 0.55 e^{iθ}
  // Exact continuous square root: sqrt(z-1) * sqrt(z+1)
  const rad = 0.55;
  const z = C(1 + rad * Math.cos(theta), rad * Math.sin(theta));
  // sqrt(z - 1) = sqrt(rad) * e^{iθ/2}
  const s1 = C(Math.sqrt(rad) * Math.cos(theta / 2), Math.sqrt(rad) * Math.sin(theta / 2));
  // z + 1 = (2 + rad cos θ) + i (rad sin θ) stays strictly in right half-plane => principal sqrt is smooth!
  const zp1Re = 2 + rad * Math.cos(theta);
  const zp1Im = rad * Math.sin(theta);
  const zp1Mod = Math.hypot(zp1Re, zp1Im);
  const zp1Arg = Math.atan2(zp1Im, zp1Re);
  const s2 = C(Math.sqrt(zp1Mod) * Math.cos(zp1Arg / 2), Math.sqrt(zp1Mod) * Math.sin(zp1Arg / 2));
  const w = C(s1.re * s2.re - s1.im * s2.im, s1.re * s2.im + s1.im * s2.re);
  const startW = C(Math.sqrt(rad * (2 + rad)), 0);
  const turns = theta / (2 * Math.PI);
  const sheet = (Math.floor((theta + 1e-9) / (2 * Math.PI)) % 2) + 1;
  const atReturnZ = Math.abs(turns - Math.round(turns)) < 0.025 && turns > 0.1;
  const closed = atReturnZ && Math.hypot(w.re - startW.re, w.im - startW.im) < 0.08;
  return {
    z,
    w,
    startW,
    sheet,
    sheetText: `第 ${sheet} / 2 叶（单绕 +1 会换叶！）`,
    closed,
    atReturnZ,
    phaseRatio: C(Math.cos(theta / 2), Math.sin(theta / 2)),
    height: heightMode === 're' ? w.re * 0.72 : w.im * 0.72,
  };
}

function hslColor(hueDeg, sat, light, alpha = 0.86) {
  const h = ((hueDeg % 360) + 360) % 360;
  return `hsla(${h.toFixed(0)}, ${sat}%, ${light}%, ${alpha})`;
}

function rotate3D([x, y, z], yaw, pitch) {
  const cy = Math.cos(yaw); const sy = Math.sin(yaw);
  const x1 = x * cy - y * sy;
  const y1 = x * sy + y * cy;
  const cp = Math.cos(pitch); const sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp;
  const z2 = y1 * sp + z * cp;
  return [x1, y2, z2];
}

function buildSurfaceQuads(surfaceId, heightMode) {
  const quads = [];

  if (surfaceId === 'sqrt' || surfaceId === 'cbrt') {
    const k = surfaceId === 'sqrt' ? 2 : 3;
    const nPhi = k * 30;
    const nR = 7;
    const rMin = 0.14;
    const rMax = 1.38;
    const pt = (ir, ip) => {
      const r = rMin + (ir / nR) * (rMax - rMin);
      const phi = (ip / nPhi) * Math.PI * 2 * k;
      const x = r * Math.cos(phi);
      const y = r * Math.sin(phi);
      const mag = r ** (1 / k);
      const ang = phi / k;
      const re = mag * Math.cos(ang);
      const im = mag * Math.sin(ang);
      const zH = (heightMode === 're' ? re : im) * 0.92;
      return { p: [x, y, zH], hue: (ang / (Math.PI * 2)) * 360 };
    };
    for (let ir = 0; ir < nR; ir += 1) {
      for (let ip = 0; ip < nPhi; ip += 1) {
        const a = pt(ir, ip);
        const b = pt(ir + 1, ip);
        const c = pt(ir + 1, ip + 1);
        const d = pt(ir, ip + 1);
        quads.push({ pts: [a.p, b.p, c.p, d.p], hue: a.hue });
      }
    }
    return quads;
  }

  if (surfaceId === 'log') {
    const nPhi = 72;
    const nR = 6;
    const rMin = 0.22;
    const rMax = 1.35;
    const phiMin = 0;
    const phiMax = Math.PI * 5;
    const pt = (ir, ip) => {
      const r = rMin + (ir / nR) * (rMax - rMin);
      const phi = phiMin + (ip / nPhi) * (phiMax - phiMin);
      const x = r * Math.cos(phi);
      const y = r * Math.sin(phi);
      const zH = (phi / (2 * Math.PI)) * 0.65 - 0.65;
      return { p: [x, y, zH], hue: (phi / (Math.PI * 2)) * 360 };
    };
    for (let ir = 0; ir < nR; ir += 1) {
      for (let ip = 0; ip < nPhi; ip += 1) {
        const a = pt(ir, ip);
        const b = pt(ir + 1, ip);
        const c = pt(ir + 1, ip + 1);
        const d = pt(ir, ip + 1);
        quads.push({ pts: [a.p, b.p, c.p, d.p], hue: a.hue });
      }
    }
    return quads;
  }

  // dogbone: z = cosh(u + iv), w = ±sinh(u + iv)
  const nU = 6;
  const nV = 36;
  const uMin = 0.08;
  const uMax = 0.92;
  for (const sign of [1, -1]) {
    const pt = (iu, iv) => {
      const u = uMin + (iu / nU) * (uMax - uMin);
      const v = (iv / nV) * Math.PI * 2;
      const x = Math.cosh(u) * Math.cos(v) * 0.92;
      const y = Math.sinh(u) * Math.sin(v) * 0.92;
      const wRe = sign * Math.sinh(u) * Math.cos(v);
      const wIm = sign * Math.cosh(u) * Math.sin(v);
      const zH = (heightMode === 're' ? wRe : wIm) * 0.85;
      const ang = Math.atan2(wIm, wRe);
      return { p: [x, y, zH], hue: (ang / (Math.PI * 2)) * 360 };
    };
    for (let iu = 0; iu < nU; iu += 1) {
      for (let iv = 0; iv < nV; iv += 1) {
        const a = pt(iu, iv);
        const b = pt(iu + 1, iv);
        const c = pt(iu + 1, iv + 1);
        const d = pt(iu, iv + 1);
        quads.push({ pts: [a.p, b.p, c.p, d.p], hue: a.hue });
      }
    }
  }
  return quads;
}

function mountBranchLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading light-heading">
        <span class="section-index">05 A+ / 3D 黎曼曲面与多值分支漫游</span>
        <h2 id="branch-lab-title">为什么绕分支点一圈，<span class="underline-orange">函数值回不到起点？</span></h2>
        <p>把钥匙孔和狗骨头围道背后的多值函数摊开成三维立体叶面。拖动旋转曲面，再滑动角度 \(\theta\) 让橙点沿曲面漫游，亲眼看见跨叶跳变与闭合条件。</p>
      </div>
      <div class="branch-presets" role="group" aria-label="选择多值函数曲面">
        ${BRANCH_SURFACES.map((s) => `<button type="button" data-branch-surface="${s.id}" aria-pressed="false">${s.label}</button>`).join('')}
      </div>
      <div class="branch-grid">
        <div class="branch-stage">
          <canvas id="branch-canvas" width="460" height="390" aria-label="可拖动旋转的 3D 黎曼曲面与分支漫游轨迹"></canvas>
          <p class="branch-canvas-legend no-math-render">
            <span><i style="background:#7edacb"></i>起点 θ=0</span>
            <span><i style="background:#f68059"></i>当前叶面位置</span>
            <span><i class="branch-dash-swatch"></i>底面支割线</span>
          </p>
          <div class="branch-views">
            <button type="button" data-bview="default">默认斜视</button>
            <button type="button" data-bview="top">俯看割线</button>
            <button type="button" data-bview="side">平视分层</button>
            <button type="button" id="branch-height-toggle">高度：Re(w)</button>
          </div>
        </div>
        <div class="branch-side" aria-live="polite">
          <div id="branch-formula" class="branch-formula"></div>
          <div id="branch-dogbone-toggle" class="branch-loop-toggle" hidden role="group" aria-label="选择狗骨头对比路径">
            <button type="button" data-dloop="both" aria-pressed="true">狗骨头双绕 ±1（闭合！）</button>
            <button type="button" data-dloop="single" aria-pressed="false">仅绕右分支点 +1（跨叶！）</button>
          </div>
          <label class="branch-slider" for="branch-theta">
            <span>漫游角度 \(\theta\)</span>
            <output id="branch-theta-out">2.00π</output>
            <input id="branch-theta" type="range" min="0" max="12.566" step="0.04" value="6.283">
          </label>
          <div class="branch-jumps" id="branch-jumps"></div>
          <div class="branch-play-row">
            <button type="button" id="branch-play" class="button button-primary">▶ 沿分支漫游</button>
            <svg id="branch-w-dial" viewBox="0 0 120 120" width="94" height="94" role="img" aria-label="w 平面当前相位指针"></svg>
          </div>
          <div class="branch-metrics">
            <div><span>当前所在叶面</span><strong id="branch-sheet" class="no-math-render"></strong></div>
            <div><span>复数值 w(θ)</span><strong id="branch-w-val" class="no-math-render"></strong></div>
            <div><span>相对起点状态</span><strong id="branch-status" class="no-math-render"></strong></div>
            <div><span>底面点 z(θ)</span><strong id="branch-z-val" class="no-math-render"></strong></div>
          </div>
          <p id="branch-note" class="branch-note"></p>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector('#branch-canvas');
  const ctx = canvas.getContext('2d');
  const thetaInput = root.querySelector('#branch-theta');
  const playBtn = root.querySelector('#branch-play');
  const heightBtn = root.querySelector('#branch-height-toggle');
  const dogboneToggle = root.querySelector('#branch-dogbone-toggle');
  const dogboneBtns = [...root.querySelectorAll('[data-dloop]')];
  const surfaceBtns = [...root.querySelectorAll('[data-branch-surface]')];

  let surface = BRANCH_SURFACES[0];
  let theta = surface.defaultTheta;
  let heightMode = 're';
  let dogboneLoop = 'both';
  let yaw = -0.72;
  let pitch = 0.56;
  let dragging = false;
  let lastX = 0; let lastY = 0;
  let raf = 0;
  let cachedQuads = buildSurfaceQuads(surface.id, heightMode);

  function stopPlay() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; playBtn.textContent = '▶ 沿分支漫游'; }
  }

  function project(pt) {
    const [rx, ry, rz] = rotate3D(pt, yaw, pitch);
    const persp = 5.4 / (5.4 - ry);
    const scale = 108 * persp;
    return [canvas.width / 2 + rx * scale, canvas.height / 2 - 4 - rz * scale, ry];
  }

  function draw3D() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0e151d';
    ctx.fillRect(0, 0, w, h);

    // Subtle base plane z-grid at Z = -1.35
    const baseZ = -1.35;
    ctx.strokeStyle = 'rgba(130, 165, 184, 0.17)';
    ctx.lineWidth = 1;
    for (let g = -1.2; g <= 1.21; g += 0.6) {
      const a = project([-1.35, g, baseZ]);
      const b = project([1.35, g, baseZ]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      const c = project([g, -1.35, baseZ]);
      const d = project([g, 1.35, baseZ]);
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke();
    }

    // Highlight branch cut on the base plane
    ctx.strokeStyle = 'rgba(165, 140, 255, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    const cutStart = surface.id === 'dogbone' ? project([-0.92, 0, baseZ]) : project([0, 0, baseZ]);
    const cutEnd = surface.id === 'dogbone' ? project([0.92, 0, baseZ]) : project([1.45, 0, baseZ]);
    ctx.beginPath(); ctx.moveTo(cutStart[0], cutStart[1]); ctx.lineTo(cutEnd[0], cutEnd[1]); ctx.stroke();
    ctx.setLineDash([]);

    // Painter's algorithm sort (back to front by average depth ry)
    const projectedQuads = cachedQuads.map((q) => {
      const ps = q.pts.map(project);
      const depth = (ps[0][2] + ps[1][2] + ps[2][2] + ps[3][2]) * 0.25;
      return { ps, depth, hue: q.hue };
    }).sort((a, b) => a.depth - b.depth);

    for (const q of projectedQuads) {
      ctx.beginPath();
      ctx.moveTo(q.ps[0][0], q.ps[0][1]);
      ctx.lineTo(q.ps[1][0], q.ps[1][1]);
      ctx.lineTo(q.ps[2][0], q.ps[2][1]);
      ctx.lineTo(q.ps[3][0], q.ps[3][1]);
      ctx.closePath();
      const light = 46 + Math.max(-10, Math.min(12, q.depth * 8));
      ctx.fillStyle = hslColor(q.hue, 64, light, 0.78);
      ctx.fill();
      ctx.strokeStyle = 'rgba(14, 21, 29, 0.34)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // Draw walk trail on both base plane & 3D surface
    const steps = Math.max(12, Math.round(theta * 24));
    const zScale = surface.id === 'dogbone' ? 0.92 : 1.0;
    const hScale = (surface.id === 'sqrt' || surface.id === 'cbrt') ? 0.92 : 1.0;
    const walkOpts = { dogboneLoop, heightMode };

    // Base shadow path
    ctx.strokeStyle = 'rgba(126, 218, 203, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const th = (i / steps) * theta;
      const st = evaluateBranchWalk(surface.id, th, walkOpts);
      const p2 = project([st.z.re * zScale, st.z.im * zScale, baseZ]);
      if (i === 0) ctx.moveTo(p2[0], p2[1]); else ctx.lineTo(p2[0], p2[1]);
    }
    ctx.stroke();

    // 3D surface glowing path
    ctx.strokeStyle = '#fff9ee';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const th = (i / steps) * theta;
      const st = evaluateBranchWalk(surface.id, th, walkOpts);
      const p3 = project([st.z.re * zScale, st.z.im * zScale, st.height * hScale]);
      if (i === 0) ctx.moveTo(p3[0], p3[1]); else ctx.lineTo(p3[0], p3[1]);
    }
    ctx.stroke();

    // Start marker (mint) and current explorer marker (orange) + vertical lift drop-line
    const st0 = evaluateBranchWalk(surface.id, 0, walkOpts);
    const stNow = evaluateBranchWalk(surface.id, theta, walkOpts);
    const pStart = project([st0.z.re * zScale, st0.z.im * zScale, st0.height * hScale]);
    const pCur = project([stNow.z.re * zScale, stNow.z.im * zScale, stNow.height * hScale]);
    const pCurBase = project([stNow.z.re * zScale, stNow.z.im * zScale, baseZ]);

    ctx.strokeStyle = 'rgba(246, 128, 89, 0.75)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pCurBase[0], pCurBase[1]); ctx.lineTo(pCur[0], pCur[1]); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#7edacb';
    ctx.strokeStyle = '#0e151d';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pStart[0], pStart[1], 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#f68059';
    ctx.beginPath(); ctx.arc(pCur[0], pCur[1], 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  function renderReadout() {
    const st = evaluateBranchWalk(surface.id, theta, { dogboneLoop, heightMode });
    root.querySelector('#branch-formula').textContent = tex`\[${surface.tex}\]`;
    root.querySelector('#branch-theta-out').textContent = `${(theta / Math.PI).toFixed(2)}π`;
    root.querySelector('#branch-sheet').textContent = st.sheetText;
    root.querySelector('#branch-w-val').textContent = formatApproxComplex(st.w, { digits: 3 });
    root.querySelector('#branch-z-val').textContent = formatApproxComplex(st.z, { digits: 3 });
    root.querySelector('#branch-note').textContent = surface.note;

    const statusEl = root.querySelector('#branch-status');
    if (theta < 0.06) {
      statusEl.textContent = '起点（第 1 叶）';
      statusEl.dataset.state = 'neutral';
    } else if (st.closed) {
      statusEl.textContent = '已回到起点叶面 ✓ 闭合';
      statusEl.dataset.state = 'ok';
    } else if (st.atReturnZ) {
      statusEl.textContent = '底面重合但跨叶 ✗ 未闭合';
      statusEl.dataset.state = 'warn';
    } else {
      statusEl.textContent = '沿曲面连续延拓中…';
      statusEl.dataset.state = 'neutral';
    }

    // Side w-plane phase dial
    const dial = root.querySelector('#branch-w-dial');
    const maxM = Math.max(1.2, cAbs(st.w), cAbs(st.startW));
    const sc = 42 / maxM;
    const sx = 60 + st.startW.re * sc;
    const sy = 60 - st.startW.im * sc;
    const wx = 60 + st.w.re * sc;
    const wy = 60 - st.w.im * sc;
    dial.innerHTML = `<rect width="120" height="120" rx="10" fill="#0e151d" stroke="#2c3d4c"/>
      <path d="M10 60H110M60 10V110" stroke="#3c4f5f" stroke-width="1"/>
      <circle cx="60" cy="60" r="42" fill="none" stroke="#2c3e4c" stroke-dasharray="3 3"/>
      <line x1="60" y1="60" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="#7edacb" stroke-width="2" stroke-dasharray="3 2"/>
      <line x1="60" y1="60" x2="${wx.toFixed(1)}" y2="${wy.toFixed(1)}" stroke="#f68059" stroke-width="2.6"/>
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4" fill="#7edacb"/>
      <circle cx="${wx.toFixed(1)}" cy="${wy.toFixed(1)}" r="5" fill="#f68059"/>
      <text x="8" y="17" fill="#d6e4ec" font-size="10.5" font-weight="600" font-family="SFMono-Regular,monospace">w 平面</text>`;
  }

  function render() {
    draw3D();
    renderReadout();
  }

  function selectSurface(id) {
    stopPlay();
    surface = BRANCH_SURFACES.find((s) => s.id === id) ?? BRANCH_SURFACES[0];
    theta = surface.defaultTheta;
    thetaInput.max = (surface.maxTurns * Math.PI * 2).toFixed(3);
    thetaInput.value = theta.toFixed(3);
    dogboneToggle.hidden = surface.id !== 'dogbone';
    heightBtn.hidden = surface.id === 'log';
    cachedQuads = buildSurfaceQuads(surface.id, heightMode);

    surfaceBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.branchSurface === surface.id)));
    const jumpsWrap = root.querySelector('#branch-jumps');
    jumpsWrap.innerHTML = surface.jumps.map(([lbl, val]) => `<button type="button" data-bjump="${val.toFixed(4)}">${lbl}</button>`).join('');
    jumpsWrap.querySelectorAll('[data-bjump]').forEach((btn) => btn.addEventListener('click', () => {
      stopPlay();
      theta = Number(btn.dataset.bjump);
      thetaInput.value = theta.toFixed(3);
      render();
    }));
    render();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    pitch = Math.max(-1.35, Math.min(1.45, pitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    draw3D();
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  thetaInput.addEventListener('input', () => { stopPlay(); theta = thetaInput.valueAsNumber; render(); });
  surfaceBtns.forEach((b) => b.addEventListener('click', () => selectSurface(b.dataset.branchSurface)));
  dogboneBtns.forEach((b) => b.addEventListener('click', () => {
    stopPlay();
    dogboneLoop = b.dataset.dloop;
    dogboneBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
  heightBtn.addEventListener('click', () => {
    heightMode = heightMode === 're' ? 'im' : 're';
    heightBtn.textContent = heightMode === 're' ? '高度：Re(w)' : '高度：Im(w)';
    cachedQuads = buildSurfaceQuads(surface.id, heightMode);
    render();
  });
  root.querySelectorAll('[data-bview]').forEach((btn) => btn.addEventListener('click', () => {
    const v = btn.dataset.bview;
    if (v === 'default') { yaw = -0.72; pitch = 0.56; }
    if (v === 'top') { yaw = 0; pitch = 1.42; }
    if (v === 'side') { yaw = -0.35; pitch = 0.08; }
    draw3D();
  }));
  playBtn.addEventListener('click', () => {
    if (raf) { stopPlay(); return; }
    const maxTh = surface.maxTurns * Math.PI * 2;
    const startTh = theta >= maxTh - 0.1 ? 0 : theta;
    const t0 = performance.now();
    playBtn.textContent = '⏸ 停止漫游';
    const tick = (now) => {
      theta = Math.min(maxTh, startTh + ((now - t0) / 5500) * maxTh);
      thetaInput.value = theta.toFixed(3);
      render();
      if (theta >= maxTh) { raf = 0; playBtn.textContent = '▶ 沿分支漫游'; return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });

  selectSurface('sqrt');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('branch-lab');
  if (el) mountBranchLab(el);
}
