const tex = String.raw;

export const RIEMANN_FUNCS = [
  {
    id: 'classic',
    label: '1/[z(z−1)]',
    tex: tex`\frac{1}{z(z-1)}`,
    poles: [[0, 0, '-1', '0'], [1, 0, '+1', '1']],
    infRes: '0',
    isolated: true,
    note: tex`半径 \(R>1\) 时北极帽子内无其他奇点，且两个有限留数抵消，故 \(\Res(f,\infty)=0\)。`,
  },
  {
    id: 'nonzero-inf',
    label: '(z+2)/(z²+1)',
    tex: tex`\frac{z+2}{z^2+1}`,
    poles: [[0, 1, '½−i', 'i'], [0, -1, '½+i', '−i']],
    infRes: '−1',
    isolated: true,
    note: tex`两有限留数之和为 \(1\)。从北极看大圆是顺时针小圆，因此 \(\Res(f,\infty)=-1\)！`,
  },
  {
    id: 'three-poles',
    label: '1/[z(z−1)(z+2)]',
    tex: tex`\frac{1}{z(z-1)(z+2)}`,
    poles: [[0, 0, '−½', '0'], [1, 0, '⅓', '1'], [-2, 0, '⅙', '−2']],
    infRes: '0',
    isolated: true,
    note: tex`把纬度圈滑到 \(R>2\)，全部三个有限极点都落进南半球侧，北极附近展开为 \(O(z^{-3})\)。`,
  },
  {
    id: 'exp-over-z',
    label: 'eᶻ/z',
    tex: tex`\frac{e^z}{z}`,
    poles: [[0, 0, '1', '0']],
    infRes: '−1',
    isolated: true,
    note: tex`北极 \(\infty\) 是孤立本质奇点，仍有定义明确的留数 \(\Res(f,\infty)=-\Res(f,0)=-1\)。`,
  },
  {
    id: 'tan-noniso',
    label: 'tan z（不可定义）',
    tex: tex`\tan z`,
    poles: [
      [-4.71, 0, '−1', '−3π/2'], [-1.57, 0, '−1', '−π/2'],
      [1.57, 0, '−1', 'π/2'], [4.71, 0, '−1', '3π/2'],
      [7.85, 0, '−1', '5π/2'], [-7.85, 0, '−1', '−5π/2'],
    ],
    infRes: '不存在',
    isolated: false,
    note: tex`实轴极点 \(\pi/2+k\pi\) 在球面上沿经线一路拥向北极 \(\infty\)，不存在避开奇点的北极小圆！`,
  },
];

// Inverse stereographic projection: complex z = x + iy -> unit sphere (X, Y, Z)
// South pole (0,0,-1) <-> z=0; Equator Z=0 <-> |z|=1; North pole (0,0,1) <-> z=∞
export function stereoToSphere(x, y) {
  const r2 = x * x + y * y;
  const d = r2 + 1;
  return [(2 * x) / d, (2 * y) / d, (r2 - 1) / d];
}

function rotatePoint([x, y, z], yaw, pitch) {
  const cy = Math.cos(yaw); const sy = Math.sin(yaw);
  const x1 = x * cy - y * sy;
  const y1 = x * sy + y * cy;
  const cp = Math.cos(pitch); const sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp;
  const z2 = y1 * sp + z * cp;
  return [x1, y2, z2];
}

function mountRiemannLab(root) {
  root.innerHTML = tex`
    <div class="riemann-shell">
      <div class="riemann-head">
        <div>
          <span class="tiny-label">RIEMANN SPHERE · 3D 球极投影与无穷远留数</span>
          <h3>拖动球面旋转，看大圆怎样爬向北极 \(\infty\) 并反转方向</h3>
        </div>
        <div class="riemann-presets" role="group" aria-label="选择函数">
          ${RIEMANN_FUNCS.map((f) => `<button type="button" data-riemann-func="${f.id}" aria-pressed="false">${f.label}</button>`).join('')}
        </div>
      </div>
      <div class="riemann-grid">
        <div class="riemann-canvas-wrap">
          <canvas id="riemann-canvas" width="420" height="380" aria-label="可拖动旋转的 3D 黎曼球面，展示极点与纬度积分圆的球极投影"></canvas>
          <div class="riemann-views">
            <button type="button" data-rview="default">默认视角</button>
            <button type="button" data-rview="north">俯看北极 ∞</button>
            <button type="button" data-rview="south">仰看南极 0</button>
            <button type="button" data-rview="side">正对赤道</button>
          </div>
        </div>
        <div class="riemann-info" aria-live="polite">
          <div id="riemann-formula" class="riemann-formula"></div>
          <label class="riemann-slider" for="riemann-r">
            <span>平面圆半径 \(R\)（球面纬度圈）</span>
            <output id="riemann-r-out">1.50</output>
            <input id="riemann-r" type="range" min="0.3" max="5.5" step="0.05" value="1.5">
          </label>
          <div class="riemann-metrics">
            <div><span>南半球侧（圆内极点）</span><strong id="riemann-inside" class="no-math-render"></strong></div>
            <div><span>无穷远留数 \(\Res(f,\infty)\)</span><strong id="riemann-inf" class="no-math-render"></strong></div>
          </div>
          <p id="riemann-cap-note" class="riemann-note"></p>
          <p id="riemann-func-note" class="riemann-note"></p>
          <p class="riemann-hint">提示：在复平面逆时针看大圆，围住的是有限区域；站在北极 \(\infty\) 往下俯视同一条纬度圈，它绕北极是<strong>顺时针</strong>——这就是 \(\Res(f,\infty)\) 多出负号的几何原因！</p>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector('#riemann-canvas');
  const ctx = canvas.getContext('2d');
  const rInput = root.querySelector('#riemann-r');
  const funcBtns = [...root.querySelectorAll('[data-riemann-func]')];

  let active = RIEMANN_FUNCS[1];
  let R = 1.5;
  let yaw = -0.6;
  let pitch = 0.42;
  let dragging = false;
  let lastX = 0; let lastY = 0;

  function project(pt) {
    const [rx, ry, rz] = rotatePoint(pt, yaw, pitch);
    const scale = 142;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 4;
    return [cx + rx * scale, cy - rz * scale, ry]; // ry < 0 is front-facing toward viewer
  }

  function drawCircleOnSphere(radius, color, lineWidth, dashed = false, showArrow = false) {
    const steps = 96;
    ctx.save();
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([4, 4]);
    let prev = null;
    for (let i = 0; i <= steps; i += 1) {
      const th = (i / steps) * Math.PI * 2;
      const p3 = stereoToSphere(radius * Math.cos(th), radius * Math.sin(th));
      const p2 = project(p3);
      if (prev) {
        const front = (prev[2] + p2[2]) < 0;
        ctx.strokeStyle = color;
        ctx.globalAlpha = front ? 0.96 : 0.28;
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      prev = p2;
    }
    if (showArrow) {
      const a0 = 0.35;
      const a1 = 0.50;
      const q0 = project(stereoToSphere(radius * Math.cos(a0), radius * Math.sin(a0)));
      const q1 = project(stereoToSphere(radius * Math.cos(a1), radius * Math.sin(a1)));
      const dx = q1[0] - q0[0]; const dy = q1[1] - q0[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len; const uy = dy / len;
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.98;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(q1[0] + ux * 5, q1[1] + uy * 5);
      ctx.lineTo(q1[0] - ux * 6 - uy * 5, q1[1] - uy * 6 + ux * 5);
      ctx.lineTo(q1[0] - ux * 6 + uy * 5, q1[1] - uy * 6 - ux * 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMeridian(phi) {
    const steps = 64;
    ctx.save();
    ctx.lineWidth = 1;
    let prev = null;
    for (let i = 0; i <= steps; i += 1) {
      const lat = -Math.PI / 2 + (i / steps) * Math.PI;
      const pt = [Math.cos(lat) * Math.cos(phi), Math.cos(lat) * Math.sin(phi), Math.sin(lat)];
      const p2 = project(pt);
      if (prev) {
        const front = (prev[2] + p2[2]) < 0;
        ctx.strokeStyle = front ? 'rgba(130,165,182,0.30)' : 'rgba(130,165,182,0.10)';
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      prev = p2;
    }
    ctx.restore();
  }

  function drawSphere() {
    const w = canvas.width; const h = canvas.height;
    const cx = w / 2; const cy = h / 2 + 4; const rad = 142;
    ctx.clearRect(0, 0, w, h);

    // Subtle dark sphere shading
    const grad = ctx.createRadialGradient(cx - 45, cy - 55, 16, cx, cy, rad);
    grad.addColorStop(0, '#2a3e50');
    grad.addColorStop(0.65, '#17232f');
    grad.addColorStop(1, '#0d141c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,185,200,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Meridians & subtle parallels
    for (let k = 0; k < 6; k += 1) drawMeridian((k * Math.PI) / 6);
    drawCircleOnSphere(0.5, 'rgba(140,170,185,0.28)', 1, true);
    drawCircleOnSphere(1.0, 'rgba(126,218,203,0.48)', 1.4, true); // equator |z|=1
    drawCircleOnSphere(2.0, 'rgba(140,170,185,0.28)', 1, true);

    // Active contour latitude circle |z|=R
    drawCircleOnSphere(R, '#f68059', 2.8, false, true);

    // North pole ∞ & South pole 0 markers
    const markers = [
      { pt: [0, 0, 1], color: '#a58cff', label: '∞ (北极)', r: 6.5 },
      { pt: [0, 0, -1], color: '#9fb4c0', label: '0 (南极)', r: 4.5 },
      ...active.poles.map(([x, y, res, lbl]) => ({
        pt: stereoToSphere(x, y),
        color: Math.hypot(x, y) < R ? '#ff9c78' : '#7edacb',
        label: `${lbl}`,
        r: 5.5,
      })),
    ];

    // Sort back-to-front by ry descending
    const projected = markers.map((m) => ({ ...m, p: project(m.pt) })).sort((a, b) => b.p[2] - a.p[2]);
    ctx.font = 'bold 11.5px SFMono-Regular, Consolas, monospace';
    for (const m of projected) {
      const [px, py, depth] = m.p;
      ctx.save();
      ctx.globalAlpha = depth < 0 ? 1 : 0.42;
      ctx.fillStyle = m.color;
      ctx.strokeStyle = '#0f161d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(15,22,29,0.88)';
      ctx.strokeText(m.label, px + 8, py - 6);
      ctx.fillStyle = m.color;
      ctx.fillText(m.label, px + 8, py - 6);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(195,212,222,0.82)';
    ctx.font = '11px SFMono-Regular, Consolas, monospace';
    ctx.fillText('赤道虚线 = |z|=1   橙色实线 = |z|=R', 14, h - 12);
  }

  function renderReadout() {
    root.querySelector('#riemann-formula').textContent = tex`\[f(z)=${active.tex}\]`;
    root.querySelector('#riemann-r-out').textContent = R.toFixed(2);
    const inCount = active.poles.filter(([x, y]) => Math.hypot(x, y) < R).length;
    root.querySelector('#riemann-inside').textContent = active.isolated
      ? `${inCount} / ${active.poles.length} 个`
      : `当前圈内 ${inCount} 个（无穷多个）`;
    root.querySelector('#riemann-inf').textContent = active.infRes;
    root.querySelector('#riemann-cap-note').textContent = active.isolated && inCount === active.poles.length
      ? tex`此时纬度圈已包住全部有限极点：北极帽内不再含其他奇点，整圈积分 \(=-2\pi i\Res(f,\infty)\)。`
      : tex`增大 \(R\) 让纬度圈越过更多极点，观察橙色圆环向北极 \(\infty\) 收缩。`;
    root.querySelector('#riemann-func-note').textContent = active.note;
  }

  function render() {
    drawSphere();
    renderReadout();
  }

  function selectFunc(id) {
    active = RIEMANN_FUNCS.find((f) => f.id === id) ?? RIEMANN_FUNCS[0];
    funcBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.riemannFunc === active.id)));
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
    pitch = Math.max(-1.45, Math.min(1.45, pitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    drawSphere();
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  rInput.addEventListener('input', () => { R = rInput.valueAsNumber; render(); });
  funcBtns.forEach((b) => b.addEventListener('click', () => selectFunc(b.dataset.riemannFunc)));
  root.querySelectorAll('[data-rview]').forEach((btn) => btn.addEventListener('click', () => {
    const v = btn.dataset.rview;
    if (v === 'default') { yaw = -0.6; pitch = 0.42; }
    if (v === 'north') { yaw = 0; pitch = 1.38; }
    if (v === 'south') { yaw = 0; pitch = -1.38; }
    if (v === 'side') { yaw = 0; pitch = 0.05; }
    drawSphere();
  }));

  selectFunc('nonzero-inf');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('riemann-lab');
  if (el) mountRiemannLab(el);
}
