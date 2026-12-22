import {
  C, cAbs, cArg, cIsFinite, compileComplexExpr, inspectSingularity, formatApproxComplex,
} from './complex-expr.js';

const tex = String.raw;

export const PHASE_PRESETS = [
  {
    id: 'simple-pole',
    label: '一阶极点',
    formula: tex`\frac{1}{z}`,
    expr: '1/z',
    center: [0, 0],
    radius: 0.65,
    span: 2.0,
    branch: 'principal',
    note: '色环顺时针转 1 圈，表示 1 阶极点；谱图中只有 a₋₁ = 1 非零。',
  },
  {
    id: 'double-pole',
    label: '二阶极点',
    formula: tex`\frac{1}{z^2}`,
    expr: '1/z^2',
    center: [0, 0],
    radius: 0.65,
    span: 2.0,
    branch: 'principal',
    note: '色环顺时针转 2 圈，是 2 阶极点；但 a₋₁ = 0，所以留数仍为 0！',
  },
  {
    id: 'mixed',
    label: '零点与极点',
    formula: tex`\frac{z-1}{z(z+i)}`,
    expr: '(z-1)/(z*(z+i))',
    center: [0, 0],
    radius: 0.6,
    span: 2.4,
    branch: 'principal',
    note: 'z = 1 处色环逆时针转（零点），z = 0 与 z = −i 处顺时针转（极点）。拖动圆心对比三点留数。',
  },
  {
    id: 'removable',
    label: '可去奇点',
    formula: tex`\frac{\sin z}{z}`,
    expr: 'sin(z)/z',
    center: [0, 0],
    radius: 0.9,
    span: 5.0,
    branch: 'principal',
    note: '原点处相位平滑过渡，没有任何色环绕转，所有负幂系数都为 0。',
  },
  {
    id: 'essential',
    label: '本质奇点',
    formula: tex`e^{1/z}`,
    expr: 'exp(1/z)',
    center: [0, 0],
    radius: 0.6,
    span: 1.8,
    branch: 'principal',
    note: '原点附近出现无穷多条彩带聚集（Picard 定理的直观影子）。负幂系数无穷多个，a₋₁ = 1。',
  },
  {
    id: 'annulus',
    label: '三圆环切换',
    formula: tex`\frac{1}{(z-1)(z-2)}`,
    expr: '1/((z-1)*(z-2))',
    center: [0, 0],
    radius: 1.5,
    span: 3.0,
    branch: 'principal',
    note: '固定圆心在 0，把半径从 0.6 拖到 1.5 再到 2.4，洛朗谱图会实时跳变成三个不同展开！',
  },
  {
    id: 'keyhole',
    label: '分支割线',
    formula: tex`\frac{z^{a-1}}{1+z}`,
    expr: 'z^(a-1)/(1+z)',
    center: [-1, 0],
    radius: 0.45,
    span: 2.4,
    branch: 'positive',
    hasParam: true,
    paramLabel: '指数参数 a',
    paramMin: 0.1,
    paramMax: 0.9,
    paramStep: 0.05,
    paramDefault: 0.5,
    note: tex`割线放在正实轴 \([0, +\infty)\)，上下两岸颜色突然跳变；拖动圆心到 \(-1\) 处可读取留数 \(e^{i\pi(a-1)}\)。`,
  },
  {
    id: 'cot-fence',
    label: '余切极点栅栏',
    formula: tex`\frac{\pi\cot(\pi z)}{z^2+a^2}`,
    expr: 'pi*cot(pi*z)/(z^2+a^2)',
    center: [0, 1],
    radius: 0.45,
    span: 3.5,
    branch: 'principal',
    hasParam: true,
    paramLabel: '极点位置 a',
    paramMin: 0.4,
    paramMax: 2.2,
    paramStep: 0.1,
    paramDefault: 1.0,
    note: '每个整数处都有留数为 1/(n²+a²) 的一阶极点，上下虚轴 ±ia 处还各有一个极点。',
  },
  {
    id: 'cubic-roots',
    label: '三次单位根',
    formula: tex`\frac{z^2+1}{z^3-1}`,
    expr: '(z^2+1)/(z^3-1)',
    center: [1, 0],
    radius: 0.45,
    span: 2.2,
    branch: 'principal',
    note: '分母三个简单极点等距分布在单位圆上，分子 ±i 两个零点位于虚轴。',
  },
  {
    id: 'tan-periodic',
    label: '正切无穷极点',
    formula: tex`\tan z`,
    expr: 'tan(z)',
    center: [1.57, 0],
    radius: 0.45,
    span: 4.5,
    branch: 'principal',
    note: '极点 π/2 + kπ 沿实轴一直延伸到无穷远，因此无穷远不是孤立奇点，不存在外部收敛圆环。',
  },
  {
    id: 'cos-cancel',
    label: '消零三阶极点',
    formula: tex`\frac{1-\cos z}{z^4\sin z}`,
    expr: '(1-cos(z))/(z^4*sin(z))',
    center: [0, 0],
    radius: 0.55,
    span: 2.6,
    branch: 'principal',
    note: '分子与分母在原点同时为零，约去后从表观 5 阶降为 3 阶极点，留数恰好是 1/24 ≈ 0.0417。',
  },
];

// Smooth HSV-like phase color (Wegert-inspired editorial palette, softer saturation).
function hslToRgb(hDeg, s, l) {
  const h = ((hDeg % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0; let g = 0; let b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = l - c / 2;
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function frac(x) {
  return x - Math.floor(x);
}

function colorForValue(val, mode = 'enhanced') {
  if (!cIsFinite(val)) return [245, 240, 232];
  const mag = cAbs(val);
  if (mag === 0) return [18, 25, 35];
  const arg = cArg(val, 'principal');
  const hue = (arg / (Math.PI * 2)) * 360;
  if (mode === 'pure') {
    return hslToRgb(hue, 0.78, 0.54);
  }
  if (mode === 'grid') {
    // Conformal Cartesian grid in w-space: shows 90° angle preservation & pole distortion.
    const u = Math.sinh(Math.asinh(val.re * 0.6)) * 2.0; // smooth compression for extreme values
    const v = Math.sinh(Math.asinh(val.im * 0.6)) * 2.0;
    const gx = Math.abs(frac(u) - 0.5);
    const gy = Math.abs(frac(v) - 0.5);
    const checker = (Math.floor(u) + Math.floor(v)) & 1;
    const onLine = gx > 0.44 || gy > 0.44;
    const extremity = Math.tanh(Math.log2(mag) * 0.2);
    const baseL = onLine ? 0.24 : (checker ? 0.57 : 0.47);
    return hslToRgb(hue, onLine ? 0.45 : 0.68, Math.min(0.88, Math.max(0.14, baseL + extremity * 0.16)));
  }
  const log2Mag = Math.log2(mag);
  const magSaw = frac(log2Mag);
  const phaseSteps = frac((arg + Math.PI) / (Math.PI / 4));
  // Subtle modulus contours + phase sector ticks make order counting effortless.
  let light = 0.45 + 0.14 * magSaw;
  let sat = 0.72;
  if (magSaw < 0.045) light -= 0.09;
  if (phaseSteps < 0.03) light -= 0.05;
  // Gently darken very small moduli (zeros) and brighten very large moduli (poles).
  const extremity = Math.tanh(log2Mag * 0.22);
  light = Math.min(0.88, Math.max(0.14, light + extremity * 0.20));
  if (extremity > 0.75) sat = Math.max(0.28, sat - (extremity - 0.75) * 1.4);
  return hslToRgb(hue, sat, light);
}

function drawColorWheel(canvas) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const half = size / 2;
  const outer = half - 3;
  const inner = outer * 0.52;
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const dx = px - half;
      const dy = half - py;
      const r = Math.hypot(dx, dy);
      if (r < inner || r > outer) continue;
      const hue = (Math.atan2(dy, dx) / (Math.PI * 2)) * 360;
      const [red, grn, blu] = hslToRgb(hue, 0.76, 0.54);
      const idx = (py * size + px) * 4;
      img.data[idx] = red;
      img.data[idx + 1] = grn;
      img.data[idx + 2] = blu;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function formatSci(x) {
  if (!Number.isFinite(x)) return '—';
  if (x < 1e-12) return '< 1e−12';
  if (x >= 1e-3 && x < 100) return x.toPrecision(3);
  return x.toExponential(1).replace('e', '×10^');
}

function mountPhaseLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading light-heading">
        <span class="section-index">01 B / 相位着色与洛朗显微镜</span>
        <h2 id="phase-lab-title">用颜色看见<span class="underline-orange">极点、割线与本质奇点</span></h2>
        <p>色相代表辐角 \(\arg f(z)\)，明暗等高线代表模长 \(|f(z)|\)。拖动探测圆中心 \(z_0\)、调整半径 \(r\)，直接通过柯西积分公式提取洛朗系数 \(a_n\)。</p>
      </div>
      <div class="phase-toolbar">
        <div class="phase-presets" role="group" aria-label="相位着色函数预设">
          ${PHASE_PRESETS.map((p) => `<button type="button" data-phase-preset="${p.id}" aria-pressed="false"><span>${p.label}</span><span class="phase-preset-tex">\\(${p.formula}\\)</span></button>`).join('')}
        </div>
        <form class="phase-expr-form" aria-label="输入自定义复变函数">
          <label for="phase-expr-input">自定义函数 \(f(z)\)</label>
          <div class="phase-expr-row">
            <input id="phase-expr-input" type="text" maxlength="180" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="如 exp(1/z)/z 或 (1-cos(z))/(z^4*sin(z))">
            <select id="phase-branch" aria-label="多值函数分支">
              <option value="principal">主值 (−π, π]</option>
              <option value="positive">正实轴割线 [0, 2π)</option>
            </select>
            <button type="submit" class="button button-primary">绘制</button>
          </div>
          <p class="phase-expr-hint">支持 <code>z</code>、<code>i</code>、<code>pi</code>、<code>e</code>、<code>exp/sin/cos/tan/cot/sinh/cosh/log/sqrt</code> 及可选实参数 <code>a</code>。</p>
          <p id="phase-expr-msg" class="phase-expr-msg" role="status"></p>
        </form>
      </div>
      <div class="phase-workspace">
        <div class="phase-canvas-card">
          <div class="phase-canvas-head">
            <span id="phase-note"></span>
            <span id="phase-hover" class="no-math-render">移动指针查看 z 与 f(z)</span>
          </div>
          <div class="phase-canvas-wrap">
            <canvas id="phase-canvas" width="440" height="440" aria-label="复平面相位着色图。点击或拖动可移动探测圆中心。"></canvas>
            <canvas id="phase-overlay" width="440" height="440" aria-hidden="true"></canvas>
          </div>
          <div class="phase-controls">
            <div class="phase-slider-item">
              <label for="phase-radius">探测半径 \(r\) <output id="phase-radius-out" for="phase-radius"></output></label>
              <input id="phase-radius" type="range" min="0.1" max="3.5" step="0.05" value="0.65">
            </div>
            <div class="phase-slider-item">
              <label for="phase-span">视野范围 <output id="phase-span-out" for="phase-span"></output></label>
              <input id="phase-span" type="range" min="1.0" max="6.0" step="0.2" value="2.0">
            </div>
            <div class="phase-slider-item" id="phase-param-wrap" hidden>
              <label for="phase-param"><span id="phase-param-label">参数 a</span> <output id="phase-param-out" for="phase-param"></output></label>
              <input id="phase-param" type="range" min="0.1" max="0.9" step="0.05" value="0.5">
            </div>
            <div class="phase-quick-btns">
              <button type="button" id="phase-center-zero">圆心归零</button>
              <button type="button" data-phase-r="0.5">r = 0.5</button>
              <button type="button" data-phase-r="1.5">r = 1.5</button>
              <button type="button" data-phase-r="2.4">r = 2.4</button>
              <select id="phase-render-mode" aria-label="相位图渲染模式">
                <option value="enhanced">相位 + 等高线</option>
                <option value="pure">纯相位色相</option>
                <option value="grid">共形棋盘网格</option>
              </select>
            </div>
          </div>
          <div class="phase-legend">
            <canvas id="phase-wheel" width="60" height="60" aria-hidden="true"></canvas>
            <div>
              <strong>相位色环读法（逆时针绕点一周）</strong>
              <p>颜色与色环<b>同向</b>（逆时针）转 \(m\) 圈 = \(m\) 阶零点（偏暗）；<b>反向</b>（顺时针）转 \(m\) 圈 = \(m\) 阶极点（偏亮）；出现接缝跳变 = 支割线；彩带无限密集旋转 = 本质奇点。</p>
            </div>
          </div>
        </div>
        <div class="phase-readout-card" aria-live="polite">
          <div class="phase-readout-top">
            <span class="tiny-label">CAUCHY–LAURENT EXTRACTOR</span>
            <span id="phase-kind-badge" class="phase-badge"></span>
          </div>
          <div class="phase-summary-grid">
            <div><span>探测圆心</span><strong id="phase-center-val" class="no-math-render">0</strong></div>
            <div><span>提取留数 a₋₁</span><strong id="phase-res-val" class="phase-res-accent no-math-render">1</strong></div>
            <div><span>围道积分 ∮f dz</span><strong id="phase-int-val" class="no-math-render">2πi</strong></div>
            <div><span>半径稳定性 Δ(r, 0.9r)</span><strong id="phase-err-val" class="no-math-render"></strong></div>
          </div>
          <p class="phase-formula-note">用周期梯形求积提取系数，并与半径 \(0.9r\) 交叉核对圆环是否无奇点：\[a_n=\frac{1}{2\pi}\int_0^{2\pi}f(z_0+re^{i\theta})r^{-n}e^{-in\theta}\,\mathrm d\theta\]</p>
          <div id="phase-spectrum" class="phase-spectrum" role="region" aria-label="洛朗展开系数谱图"></div>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector('#phase-canvas');
  const overlay = root.querySelector('#phase-overlay');
  const ctx = canvas.getContext('2d');
  const octx = overlay.getContext('2d');
  const wheel = root.querySelector('#phase-wheel');
  drawColorWheel(wheel);

  const exprInput = root.querySelector('#phase-expr-input');
  const branchSelect = root.querySelector('#phase-branch');
  const renderModeSelect = root.querySelector('#phase-render-mode');
  const exprMsg = root.querySelector('#phase-expr-msg');
  const radiusInput = root.querySelector('#phase-radius');
  const spanInput = root.querySelector('#phase-span');
  const paramWrap = root.querySelector('#phase-param-wrap');
  const paramInput = root.querySelector('#phase-param');
  const paramLabel = root.querySelector('#phase-param-label');
  const presetButtons = [...root.querySelectorAll('[data-phase-preset]')];

  let activePreset = PHASE_PRESETS[0];
  let compiledFn = compileComplexExpr(activePreset.expr);
  let center = C(0, 0);
  let radius = activePreset.radius;
  let span = activePreset.span;
  let paramA = 0.5;
  let dragging = false;

  const toCanvas = (z) => [
    ((z.re + span) / (2 * span)) * overlay.width,
    ((span - z.im) / (2 * span)) * overlay.height,
  ];
  const fromCanvas = (x, y) => C(
    (x / overlay.width) * 2 * span - span,
    span - (y / overlay.height) * 2 * span,
  );

  function renderPortrait() {
    const w = canvas.width;
    const h = canvas.height;
    // Render at crisp half-resolution while dragging param, full resolution otherwise.
    const step = 1;
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const branch = branchSelect.value;
    const params = { a: paramA, t: 1 };
    const invW = (2 * span) / w;
    const invH = (2 * span) / h;

    for (let py = 0; py < h; py += step) {
      const im = span - (py + 0.5) * invH;
      for (let px = 0; px < w; px += step) {
        const re = -span + (px + 0.5) * invW;
        const val = compiledFn(C(re, im), params, branch);
        const [r, g, b] = colorForValue(val, renderModeSelect.value);
        const idx = (py * w + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function renderOverlay() {
    const w = overlay.width;
    const h = overlay.height;
    octx.clearRect(0, 0, w, h);

    // Subtle real/imag axes & unit circle hint
    const [ox, oy] = toCanvas(C(0, 0));
    octx.strokeStyle = 'rgba(255,255,255,0.42)';
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, oy); octx.lineTo(w, oy);
    octx.moveTo(ox, 0); octx.lineTo(ox, h);
    octx.stroke();

    // Tick labels with subtle dark halo so they stay crisp over bright phase regions
    octx.font = 'bold 11px SFMono-Regular, Consolas, monospace';
    octx.lineWidth = 3.5;
    octx.strokeStyle = 'rgba(18, 25, 35, 0.88)';
    octx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    const tickStep = span <= 2.2 ? 1 : span <= 4.5 ? 1 : 2;
    for (let k = -Math.floor(span); k <= Math.floor(span); k += tickStep) {
      if (k === 0) continue;
      const [tx] = toCanvas(C(k, 0));
      const [, ty] = toCanvas(C(0, k));
      octx.strokeText(String(k), tx + 4, oy + 14);
      octx.fillText(String(k), tx + 4, oy + 14);
      octx.strokeText(`${k}i`, ox + 5, ty - 4);
      octx.fillText(`${k}i`, ox + 5, ty - 4);
    }

    // Probe circle
    const [cx, cy] = toCanvas(center);
    const rPx = (radius / (2 * span)) * w;
    octx.save();
    octx.strokeStyle = '#121923';
    octx.lineWidth = 4.5;
    octx.beginPath();
    octx.arc(cx, cy, rPx, 0, Math.PI * 2);
    octx.stroke();
    octx.strokeStyle = '#fff9ee';
    octx.lineWidth = 2;
    octx.beginPath();
    octx.arc(cx, cy, rPx, 0, Math.PI * 2);
    octx.stroke();

    // CCW orientation arrow
    const ang = Math.PI / 4;
    const ax = cx + rPx * Math.cos(ang);
    const ay = cy - rPx * Math.sin(ang);
    octx.translate(ax, ay);
    octx.rotate(-ang - Math.PI / 2);
    octx.fillStyle = '#fff9ee';
    octx.strokeStyle = '#121923';
    octx.lineWidth = 1.5;
    octx.beginPath();
    octx.moveTo(6, 0);
    octx.lineTo(-5, -4.5);
    octx.lineTo(-5, 4.5);
    octx.closePath();
    octx.fill();
    octx.stroke();
    octx.restore();

    // Probe center dot
    octx.fillStyle = '#f68059';
    octx.strokeStyle = '#121923';
    octx.lineWidth = 2;
    octx.beginPath();
    octx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    octx.fill();
    octx.stroke();
  }

  function renderSpectrum() {
    const result = inspectSingularity(compiledFn, center, radius, {
      minPower: -6,
      maxPower: 4,
      params: { a: paramA, t: 1 },
      branch: branchSelect.value,
    });
    const integralVal = C(-2 * Math.PI * result.residue.im, 2 * Math.PI * result.residue.re);

    root.querySelector('#phase-center-val').textContent = formatApproxComplex(center, { digits: 2 });
    root.querySelector('#phase-res-val').textContent = result.kind === 'singular-on-circle'
      ? '未定义'
      : formatApproxComplex(result.residue, { digits: 4 });
    root.querySelector('#phase-int-val').textContent = result.kind === 'singular-on-circle'
      ? '未定义'
      : formatApproxComplex(integralVal, { digits: 4 });
    root.querySelector('#phase-err-val').textContent = formatSci(result.maxCoeffDiff);

    const badge = root.querySelector('#phase-kind-badge');
    badge.textContent = result.label;
    badge.dataset.kind = result.kind;

    const maxCoeff = Math.max(1e-6, ...result.coeffs.map((c) => c.mag));
    const rows = result.coeffs.map(({ n, value, mag }) => {
      const displayMag = mag < 1e-8 * Math.max(1, maxCoeff) ? 0 : mag;
      const pct = Math.min(100, Math.round((displayMag / maxCoeff) * 100));
      const isRes = n === -1;
      const subText = n < 0 ? `−${-n}` : String(n);
      const valText = displayMag === 0 ? '0' : formatApproxComplex(value, { digits: 4, eps: 1e-6 });
      return `<div class="phase-bar-row${isRes ? ' is-residue' : ''}">
        <span class="phase-pow no-math-render">a<sub>${subText}</sub>${isRes ? ' · 留数' : ''}</span>
        <div class="phase-bar-track"><div class="phase-bar-fill" style="width:${pct}%"></div></div>
        <span class="phase-bar-val no-math-render">${valText}</span>
      </div>`;
    }).join('');
    root.querySelector('#phase-spectrum').innerHTML = rows;
  }

  function syncOutputs() {
    root.querySelector('#phase-radius-out').textContent = radius.toFixed(2);
    root.querySelector('#phase-span-out').textContent = `±${span.toFixed(1)}`;
    root.querySelector('#phase-param-out').textContent = paramA.toFixed(2);
    radiusInput.value = String(radius);
    spanInput.value = String(span);
    paramInput.value = String(paramA);
  }

  function loadPreset(preset) {
    activePreset = preset;
    exprInput.value = preset.expr;
    branchSelect.value = preset.branch;
    center = C(preset.center[0], preset.center[1]);
    radius = preset.radius;
    span = preset.span;
    if (preset.hasParam) {
      paramWrap.hidden = false;
      paramLabel.textContent = preset.paramLabel;
      paramInput.min = String(preset.paramMin);
      paramInput.max = String(preset.paramMax);
      paramInput.step = String(preset.paramStep);
      paramA = preset.paramDefault;
    } else {
      paramWrap.hidden = true;
      paramA = 0.5;
    }
    compiledFn = compileComplexExpr(preset.expr);
    exprMsg.textContent = '';
    root.querySelector('#phase-note').textContent = preset.note;
    presetButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.phasePreset === preset.id)));
    syncOutputs();
    renderPortrait();
    renderOverlay();
    renderSpectrum();
  }

  function updateCenterFromPointer(event) {
    const rect = overlay.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * overlay.width;
    const y = ((event.clientY - rect.top) / rect.height) * overlay.height;
    const z = fromCanvas(x, y);
    const snap = (v) => (Math.abs(v) < 0.06 ? 0 : Math.abs(v - Math.round(v)) < 0.06 ? Math.round(v) : Math.round(v * 20) / 20);
    center = C(
      Math.max(-span * 0.9, Math.min(span * 0.9, snap(z.re))),
      Math.max(-span * 0.9, Math.min(span * 0.9, snap(z.im))),
    );
    renderOverlay();
    renderSpectrum();
  }

  overlay.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    dragging = true;
    overlay.setPointerCapture(event.pointerId);
    updateCenterFromPointer(event);
  });
  overlay.addEventListener('pointermove', (event) => {
    const rect = overlay.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * overlay.width;
    const y = ((event.clientY - rect.top) / rect.height) * overlay.height;
    const z = fromCanvas(x, y);
    const val = compiledFn(z, { a: paramA, t: 1 }, branchSelect.value);
    const argPi = cIsFinite(val) ? (cArg(val, branchSelect.value) / Math.PI).toFixed(2) : '—';
    const magStr = cIsFinite(val) ? formatSci(cAbs(val)) : '∞';
    root.querySelector('#phase-hover').textContent = `z=${formatApproxComplex(z, { digits: 2 })}  |f|=${magStr}  arg=${argPi}π`;
    if (dragging) updateCenterFromPointer(event);
  });
  overlay.addEventListener('pointerup', () => { dragging = false; });
  overlay.addEventListener('pointercancel', () => { dragging = false; });

  presetButtons.forEach((btn) => btn.addEventListener('click', () => {
    const found = PHASE_PRESETS.find((p) => p.id === btn.dataset.phasePreset);
    if (found) loadPreset(found);
  }));

  root.querySelector('.phase-expr-form').addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const fn = compileComplexExpr(exprInput.value);
      // Probe compile sanity
      fn(C(0.3, 0.2), { a: paramA, t: 1 }, branchSelect.value);
      compiledFn = fn;
      exprMsg.textContent = '已绘制自定义函数，可拖动探测圆读取各点洛朗展开。';
      exprMsg.dataset.state = 'ok';
      presetButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      paramWrap.hidden = !/\ba\b/i.test(exprInput.value);
      root.querySelector('#phase-note').textContent = `自定义函数：f(z) = ${exprInput.value.trim()}`;
      renderPortrait();
      renderOverlay();
      renderSpectrum();
    } catch (error) {
      exprMsg.textContent = error.message;
      exprMsg.dataset.state = 'error';
    }
  });

  branchSelect.addEventListener('change', () => {
    renderPortrait();
    renderOverlay();
    renderSpectrum();
  });
  renderModeSelect.addEventListener('change', () => {
    renderPortrait();
  });
  radiusInput.addEventListener('input', () => {
    radius = radiusInput.valueAsNumber;
    syncOutputs();
    renderOverlay();
    renderSpectrum();
  });
  spanInput.addEventListener('input', () => {
    span = spanInput.valueAsNumber;
    syncOutputs();
    renderPortrait();
    renderOverlay();
  });
  paramInput.addEventListener('input', () => {
    paramA = paramInput.valueAsNumber;
    syncOutputs();
    renderPortrait();
    renderOverlay();
    renderSpectrum();
  });
  root.querySelector('#phase-center-zero').addEventListener('click', () => {
    center = C(0, 0);
    renderOverlay();
    renderSpectrum();
  });
  root.querySelectorAll('[data-phase-r]').forEach((btn) => btn.addEventListener('click', () => {
    radius = Number(btn.dataset.phaseR);
    syncOutputs();
    renderOverlay();
    renderSpectrum();
  }));

  loadPreset(PHASE_PRESETS[0]);
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('phase-lab');
  if (el) mountPhaseLab(el);
}
