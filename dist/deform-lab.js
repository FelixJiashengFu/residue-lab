import { C, cAdd, cSub, cDiv, cAbs, integrateCurveGL, formatApproxComplex } from './complex-expr.js';

const tex = String.raw;

// f(z) = 1/z + (2-i)/(z-1) - i/(z+i)  with poles 0, 1, -i
const POLES = [
  { z: C(0, 0), res: C(1, 0), label: '0', smallR: 0.28 },
  { z: C(1, 0), res: C(2, -1), label: '1', smallR: 0.28 },
  { z: C(0, -1), res: C(0, -1), label: '−i', smallR: 0.28 },
];

function evalF(z) {
  return POLES.reduce((acc, p) => cAdd(acc, cDiv(p.res, cSub(z, p.z))), C(0, 0));
}

// Compute exact deformed loop(s) at homotopy parameter s ∈ [0, 1]:
// s = 0: outer square enclosing all 3 poles
// s = 1: three small CCW circles around 0, 1, -i (exact Cauchy deformation!)
export function sampleDeformShape(s, theta, shape = 'square') {
  const c = Math.cos(theta);
  const sn = Math.sin(theta);
  let ox; let oy;
  if (shape === 'square') {
    const m = Math.max(Math.abs(c), Math.abs(sn));
    ox = 0.2 + (1.65 * c) / m;
    oy = -0.25 + (1.55 * sn) / m;
  } else {
    // Organic rounded blob
    const r = 1.72 + 0.18 * Math.cos(3 * theta) + 0.1 * Math.sin(2 * theta);
    ox = 0.2 + r * c;
    oy = -0.25 + r * sn;
  }
  const ix = 0.2 + 0.9 * c;
  const iy = -0.25 + 0.9 * sn;
  // Wait: outer path morphs to a tight peanut/tri-circle hull for s ∈ [0, 0.72],
  // then splits cleanly into the 3 small circles around each pole!
  const k = Math.min(1, s / 0.75);
  const smooth = k * k * (3 - 2 * k);
  // Distance modulation toward nearest pole for intuitive visual pinching
  if (s < 0.99) {
    const targetR = 1.78 - 0.52 * smooth + 0.25 * smooth * Math.cos(3 * theta + 0.45);
    const px = 0.2 + targetR * c;
    const py = -0.25 + targetR * sn;
    return C(ox * (1 - smooth) + px * smooth, oy * (1 - smooth) + py * smooth);
  }
  return C(ix, iy);
}

export function evaluateDeformationIntegral(s, shape = 'square') {
  const exact = C(2 * Math.PI * 2, 2 * Math.PI * 3); // sum Res = (1+2+0) + (0-1-1)i = 3 - 2i => 2πi(3-2i) = 4π + 6πi
  // Compute exact 2πi * Σ Res
  const sumRes = POLES.reduce((acc, p) => cAdd(acc, p.res), C(0, 0));
  const exactVal = C(-2 * Math.PI * sumRes.im, 2 * Math.PI * sumRes.re);

  if (s >= 0.85) {
    // Integrate sum of 3 small circles around each pole
    let total = C(0, 0);
    for (const p of POLES) {
      const r = p.smallR;
      total = cAdd(total, integrateCurveGL(
        (th) => evalF(C(p.z.re + r * Math.cos(th), p.z.im + r * Math.sin(th))),
        (th) => C(-r * Math.sin(th), r * Math.cos(th)),
        0, 2 * Math.PI, 20,
      ));
    }
    return { val: total, exact: exactVal, err: cAbs(cSub(total, exactVal)), split: true };
  }

  // Integrate outer deformed loop (analytic piecewise/finite-diff tangent via central step)
  const eps = 1e-4;
  const val = integrateCurveGL(
    (th) => evalF(sampleDeformShape(s, th, shape)),
    (th) => {
      const a = sampleDeformShape(s, th - eps, shape);
      const b = sampleDeformShape(s, th + eps, shape);
      return C((b.re - a.re) / (2 * eps), (b.im - a.im) / (2 * eps));
    },
    0, 2 * Math.PI, 40,
  );
  return { val, exact: exactVal, err: cAbs(cSub(val, exactVal)), split: false };
}

function mountDeformLab(root) {
  root.innerHTML = tex`
    <div class="deform-shell">
      <div class="deform-head">
        <div>
          <span class="tiny-label">CAUCHY DEFORMATION · 围道变形同伦与割缝抵消</span>
          <h3>把外围大围道收缩成三个小圆，积分值纹丝不动</h3>
        </div>
        <div class="deform-shapes" role="group" aria-label="外围初始形状">
          <button type="button" data-dshape="square" aria-pressed="true">矩形围道</button>
          <button type="button" data-dshape="blob" aria-pressed="false">异形闭路</button>
        </div>
      </div>
      <div class="deform-grid">
        <svg id="deform-svg" viewBox="0 0 420 290" role="img" aria-label="外围围道收缩为围绕各极点的三个小圆"></svg>
        <div class="deform-side">
          <label for="deform-s">
            <span>变形进度 \(s\in[0,1]\)</span>
            <output id="deform-s-out">0.00</output>
            <input id="deform-s" type="range" min="0" max="1" step="0.01" value="0">
          </label>
          <div class="deform-btns">
            <button type="button" id="deform-play" class="button button-primary">▶ 播放收缩动画</button>
            <button type="button" id="deform-reset">复位 s = 0</button>
          </div>
          <div class="deform-metrics" aria-live="polite">
            <div><span>当前路径数值积分</span><strong id="deform-val" class="no-math-render"></strong></div>
            <div><span>理论恒定值 \(2\pi i\sum\Res\)</span><strong id="deform-exact" class="no-math-render"></strong></div>
            <div><span>守恒误差</span><strong id="deform-err" class="no-math-render"></strong></div>
          </div>
          <p id="deform-note" class="deform-note"></p>
        </div>
      </div>
    </div>`;

  const svg = root.querySelector('#deform-svg');
  const sInput = root.querySelector('#deform-s');
  const playBtn = root.querySelector('#deform-play');
  const shapeBtns = [...root.querySelectorAll('[data-dshape]')];
  let s = 0;
  let shape = 'square';
  let raf = 0;

  const cx = 195; const cy = 132; const sc = 64;
  const toPx = (z) => [cx + z.re * sc, cy - z.im * sc];

  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; playBtn.textContent = '▶ 播放收缩动画'; }
  }

  function render() {
    root.querySelector('#deform-s-out').textContent = s.toFixed(2);
    const res = evaluateDeformationIntegral(s, shape);

    const poleEls = POLES.map((p) => {
      const [px, py] = toPx(p.z);
      return `<circle cx="${px}" cy="${py}" r="5.5" fill="#f68059" stroke="#101820" stroke-width="1.5"/>
        <text x="${px + 9}" y="${py + 15}" fill="#ffe1d4" font-size="12" font-family="Georgia,serif">${p.label}</text>`;
    }).join('');

    let pathEls = '';
    if (res.split) {
      // Three small CCW circles + dashed canceling bridges
      const bridges = `
        <line x1="${toPx(POLES[0].z)[0] + 18}" y1="${toPx(POLES[0].z)[1]}" x2="${toPx(POLES[1].z)[0] - 18}" y2="${toPx(POLES[1].z)[1]}" stroke="#a58cff" stroke-width="2" stroke-dasharray="4 3"/>
        <line x1="${toPx(POLES[0].z)[0]}" y1="${toPx(POLES[0].z)[1] + 18}" x2="${toPx(POLES[2].z)[0]}" y2="${toPx(POLES[2].z)[1] - 18}" stroke="#a58cff" stroke-width="2" stroke-dasharray="4 3"/>`;
      const circles = POLES.map((p) => {
        const [px, py] = toPx(p.z);
        return `<circle cx="${px}" cy="${py}" r="${(p.smallR * sc).toFixed(1)}" fill="rgba(126,218,203,0.18)" stroke="#7edacb" stroke-width="2.6"/>`;
      }).join('');
      pathEls = bridges + circles;
    } else {
      const steps = 120;
      const d = Array.from({ length: steps + 1 }, (_, i) => {
        const [x, y] = toPx(sampleDeformShape(s, (i / steps) * Math.PI * 2, shape));
        return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join('') + 'Z';
      pathEls = `<path d="${d}" fill="rgba(126,218,203,0.10)" stroke="#7edacb" stroke-width="2.8" stroke-linejoin="round"/>`;
    }

    svg.innerHTML = `<rect width="420" height="290" fill="#101820" rx="10"/>
      <path d="M16 ${cy}H404M${cx} 12V278" stroke="#4d5f6c" stroke-width="1"/>
      ${pathEls}
      ${poleEls}
      <text x="14" y="24" fill="#c7d6df" font-size="11.5" font-family="SFMono-Regular,monospace">${res.split ? '已分裂：3 个逆时针小圆（紫色虚线双向抵消）' : `同伦变形中 · s = ${s.toFixed(2)}`}</text>`;

    root.querySelector('#deform-val').textContent = formatApproxComplex(res.val, { digits: 5 });
    root.querySelector('#deform-exact').textContent = formatApproxComplex(res.exact, { digits: 5 });
    root.querySelector('#deform-err').textContent = res.err < 1e-10 ? '< 1e−10' : res.err.toExponential(2);
    root.querySelector('#deform-note').textContent = res.split
      ? '两条紫色连接割缝各自往返一次，贡献精确抵消；大围道积分于是严格分解为三个局部小圆留数之和。'
      : '只要变形过程没有跨越任何奇点，柯西定理保证整圈积分的值丝毫不变。';
  }

  sInput.addEventListener('input', () => { stop(); s = sInput.valueAsNumber; render(); });
  shapeBtns.forEach((b) => b.addEventListener('click', () => {
    stop();
    shape = b.dataset.dshape;
    shapeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  }));
  root.querySelector('#deform-reset').addEventListener('click', () => {
    stop(); s = 0; sInput.value = '0'; render();
  });
  playBtn.addEventListener('click', () => {
    if (raf) { stop(); return; }
    const startS = s >= 0.99 ? 0 : s;
    const startT = performance.now();
    playBtn.textContent = '⏸ 停止';
    const tick = (now) => {
      s = Math.min(1, startS + (now - startT) / 3000);
      sInput.value = s.toFixed(2);
      render();
      if (s >= 1) { raf = 0; playBtn.textContent = '▶ 播放收缩动画'; return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });

  render();
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('deform-lab');
  if (el) mountDeformLab(el);
}
