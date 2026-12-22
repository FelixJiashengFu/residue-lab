import { C, cAdd, cMul, cAbs, cIsFinite, compileComplexExpr } from './complex-expr.js';

const tex = String.raw;

export const ROUCHE_PRESETS = [
  {
    id: 'quintic',
    mode: 'rouche',
    label: '五次方程数根',
    formula: tex`3z + t(z^5+1)`,
    fExpr: '3*z',
    gExpr: 'z^5+1',
    fTex: '3z',
    gTex: 'z^5+1',
    defaultR: 1.0,
    minR: 0.4,
    maxR: 1.5,
    jumps: [0.6, 1.0, 1.35],
    zeros: [{ re: -0.3347, im: 0, m: 1 }],
    poles: [],
    note: '在 |z| = 1 上，主项 |3z| = 3 严格大于扰动 |z⁵+1| ≤ 2。拖动 t 从 0 到 1，像曲线始终不敢穿过原点，绕数恒为 1！',
  },
  {
    id: 'arg-principle',
    mode: 'argument',
    label: '辐角原理 N−P',
    formula: tex`\frac{(z^2+1)^2}{z(z-2)}`,
    fExpr: '(z^2+1)^2/(z*(z-2))',
    gExpr: '0',
    fTex: tex`\frac{(z^2+1)^2}{z(z-2)}`,
    gTex: '0',
    defaultR: 1.5,
    minR: 0.4,
    maxR: 2.6,
    jumps: [0.6, 1.5, 2.4],
    zeros: [{ re: 0, im: 1, m: 2 }, { re: 0, im: -1, m: 2 }],
    poles: [{ re: 0, im: 0, m: 1 }, { re: 2, im: 0, m: 1 }],
    note: '拖动半径跨越 r = 1（进入两个二重零点 ±i）与 r = 2（进入一阶极点 2），观察像曲线绕原点的圈数依次跳变为 −1、+3、+2。',
  },
  {
    id: 'quartic-annulus',
    mode: 'rouche',
    label: '圆环数根（双圆）',
    formula: tex`z^4 - 6z + 3`,
    fExpr: '-6*z',
    gExpr: 'z^4+3',
    fTex: '-6z',
    gTex: 'z^4+3',
    altAtBigR: { rSplit: 1.45, fExpr: 'z^4', gExpr: '-6*z+3', fTex: 'z^4', gTex: '-6z+3' },
    defaultR: 1.0,
    minR: 0.4,
    maxR: 2.2,
    jumps: [1.0, 2.0],
    zeros: [
      { re: 0.5055, im: 0, m: 1 },
      { re: 1.622, im: 0, m: 1 },
      { re: -1.0637, im: 1.5944, m: 1 },
      { re: -1.0637, im: -1.5944, m: 1 },
    ],
    poles: [],
    note: '在 |z|=1 上主导项是 −6z（|−6z|=6 > |z⁴+3|≤4），圆内 1 根；在 |z|=2 上主导项换成 z⁴（16 > 15），圆内 4 根；故圆环 1<|z|<2 内恰有 3 根！',
  },
  {
    id: 'exp-rouche',
    mode: 'rouche',
    label: '超越方程',
    formula: tex`-3z + t\,e^z`,
    fExpr: '-3*z',
    gExpr: 'exp(z)',
    fTex: '-3z',
    gTex: 'e^z',
    defaultR: 1.0,
    minR: 0.3,
    maxR: 1.8,
    jumps: [0.5, 1.0, 1.6],
    zeros: [{ re: 0.6191, im: 0, m: 1 }],
    poles: [],
    note: '非多项式也能数根！在单位圆上 |−3z| = 3 > e ≈ 2.718 ≥ |e^z|，因此 e^z − 3z 在 |z|<1 内恰有 1 个零点。',
  },
  {
    id: 'cubic-zeros',
    mode: 'argument',
    label: '依次扫过三根',
    formula: tex`z(z-1)(z-2)`,
    fExpr: 'z*(z-1)*(z-2)',
    gExpr: '0',
    fTex: 'z(z-1)(z-2)',
    gTex: '0',
    defaultR: 1.5,
    minR: 0.4,
    maxR: 2.5,
    jumps: [0.6, 1.0, 1.5, 2.0, 2.4],
    zeros: [{ re: 0, im: 0, m: 1 }, { re: 1, im: 0, m: 1 }, { re: 2, im: 0, m: 1 }],
    poles: [],
    note: '每当圆周 r 穿过零点 1 或 2，右图的像曲线就恰好经过原点 w = 0，绕数随之加 1。',
  },
];

function activePair(preset, r) {
  if (preset.altAtBigR && r >= preset.altAtBigR.rSplit) {
    return preset.altAtBigR;
  }
  return preset;
}

/**
 * Sample the image curve w(θ) = f(r e^{iθ}) + t * g(r e^{iθ}) for θ ∈ [0, 2π],
 * compute Rouché bounds (min |f|, max |g|), and compute winding number around w = 0
 * by continuous angle unwrapping.
 */
export function evaluateHomotopy(preset, r, t = 1, samples = 360) {
  const pair = activePair(preset, r);
  const fFn = compileComplexExpr(pair.fExpr);
  const gFn = compileComplexExpr(pair.gExpr);

  let minF = Infinity;
  let maxG = 0;
  let minW = Infinity;
  let maxW = 0;
  let hitOrigin = false;
  let hitInfinity = false;
  let unwrapped = 0;
  const fPoints = [];
  const wPoints = [];
  let prevArg = null;

  for (let i = 0; i <= samples; i += 1) {
    const theta = (2 * Math.PI * i) / samples;
    const z = C(r * Math.cos(theta), r * Math.sin(theta));
    const fVal = fFn(z);
    const gVal = gFn(z);
    const wVal = cAdd(fVal, cMul(C(t, 0), gVal));

    if (!cIsFinite(wVal) || !cIsFinite(fVal) || !cIsFinite(gVal)) {
      hitInfinity = true;
      fPoints.push(null);
      wPoints.push(null);
      continue;
    }

    const absF = cAbs(fVal);
    const absG = cAbs(gVal);
    const absW = cAbs(wVal);
    if (i < samples) {
      if (absF < minF) minF = absF;
      if (absG > maxG) maxG = absG;
      if (absW < minW) minW = absW;
    }
    if (absW > maxW) maxW = absW;
    if (absW < 1e-5 * Math.max(1, maxW)) hitOrigin = true;

    const ang = Math.atan2(wVal.im, wVal.re);
    if (prevArg !== null) {
      let delta = ang - prevArg;
      while (delta > Math.PI) delta -= 2 * Math.PI;
      while (delta < -Math.PI) delta += 2 * Math.PI;
      unwrapped += delta;
    }
    prevArg = ang;

    fPoints.push(fVal);
    wPoints.push(wVal);
  }

  const winding = hitOrigin || hitInfinity ? null : (Math.round(unwrapped / (2 * Math.PI)) || 0);
  const roucheHolds = preset.mode === 'rouche' && Number.isFinite(minF) && maxG < minF - 1e-9;

  return {
    pair,
    fPoints,
    wPoints,
    minF,
    maxG,
    minW,
    maxW,
    hitOrigin,
    hitInfinity,
    winding,
    unwrappedTurns: unwrapped / (2 * Math.PI),
    roucheHolds,
  };
}

function buildPolyline(points, cx, cy, scale) {
  let d = '';
  let penDown = false;
  for (const pt of points) {
    if (!pt) { penDown = false; continue; }
    const x = cx + pt.re * scale;
    const y = cy - pt.im * scale;
    d += `${penDown ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    penDown = true;
  }
  return d;
}

function mountRoucheLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading">
        <span class="section-index">05 B / 辐角原理与鲁歇同伦</span>
        <h2 id="rouche-lab-title">不解方程，<span class="underline-orange">看着像曲线数零点</span></h2>
        <p>左图是 \(z\) 平面上的圆周 \(C:|z|=r\)；右图是它的像曲线 \(w=f(z)+t\,g(z)\)。像曲线绕原点转几圈，就是圈内零点重数减极点重数 \(N-P\)。</p>
      </div>
      <div class="rouche-presets" role="group" aria-label="选择同伦或辐角原理示例">
        ${ROUCHE_PRESETS.map((p) => `<button type="button" data-rouche-preset="${p.id}" aria-pressed="false"><span>${p.label}</span><small>\\(${p.formula}\\)</small></button>`).join('')}
      </div>
      <p id="rouche-note" class="rouche-note"></p>
      <div class="rouche-grid">
        <figure class="rouche-panel">
          <figcaption>定义域 \(z\) 平面 · 圆周 \(C: |z|=r\)</figcaption>
          <svg id="rouche-z-svg" viewBox="0 0 320 320" role="img" aria-label="z 平面上的圆形围道、零点与极点"></svg>
        </figure>
        <figure class="rouche-panel">
          <figcaption>像平面 \(w\) · <span id="rouche-w-caption"></span></figcaption>
          <svg id="rouche-w-svg" viewBox="0 0 320 320" role="img" aria-label="像曲线绕原点的轨迹与绕数"></svg>
        </figure>
      </div>
      <div class="rouche-controls">
        <div class="rouche-slider">
          <label for="rouche-r">围道半径 \(r\) <output id="rouche-r-out" for="rouche-r"></output></label>
          <input id="rouche-r" type="range" min="0.4" max="2.5" step="0.02" value="1.0">
          <div class="rouche-jumps" id="rouche-jumps"></div>
        </div>
        <div class="rouche-slider" id="rouche-t-wrap">
          <label for="rouche-t">同伦参数 \(t\in[0,1]\) <output id="rouche-t-out" for="rouche-t"></output></label>
          <input id="rouche-t" type="range" min="0" max="1" step="0.01" value="1">
          <button type="button" id="rouche-play-t">▶ 播放同伦变形</button>
        </div>
        <div class="rouche-slider">
          <label for="rouche-theta">沿圈角度 \(\theta\) <output id="rouche-theta-out" for="rouche-theta"></output></label>
          <input id="rouche-theta" type="range" min="0" max="360" step="2" value="40">
          <button type="button" id="rouche-play-theta">▶ 沿圈扫描</button>
        </div>
      </div>
      <div class="rouche-readout" aria-live="polite">
        <div class="rouche-metric"><span>像曲线绕原点圈数 \(\operatorname{Ind}(w(C),0)\)</span><strong id="rouche-winding" class="no-math-render"></strong></div>
        <div class="rouche-metric"><span>圆内零点 / 极点（含重数）</span><strong id="rouche-np" class="no-math-render"></strong></div>
        <div class="rouche-metric" id="rouche-ineq-box"><span>Rouché 边界条件</span><strong id="rouche-ineq" class="no-math-render"></strong></div>
      </div>
    </div>`;

  const rInput = root.querySelector('#rouche-r');
  const tInput = root.querySelector('#rouche-t');
  const thetaInput = root.querySelector('#rouche-theta');
  const tWrap = root.querySelector('#rouche-t-wrap');
  const playTBtn = root.querySelector('#rouche-play-t');
  const playThetaBtn = root.querySelector('#rouche-play-theta');
  const zSvg = root.querySelector('#rouche-z-svg');
  const wSvg = root.querySelector('#rouche-w-svg');
  const presetBtns = [...root.querySelectorAll('[data-rouche-preset]')];

  let preset = ROUCHE_PRESETS[0];
  let r = preset.defaultR;
  let t = 1;
  let thetaDeg = 40;
  let rafT = 0;
  let rafTheta = 0;

  function stopAnimations() {
    if (rafT) { cancelAnimationFrame(rafT); rafT = 0; playTBtn.textContent = '▶ 播放同伦变形'; }
    if (rafTheta) { cancelAnimationFrame(rafTheta); rafTheta = 0; playThetaBtn.textContent = '▶ 沿圈扫描'; }
  }

  function render() {
    const evalRes = evaluateHomotopy(preset, r, preset.mode === 'rouche' ? t : 0, 360);
    root.querySelector('#rouche-r-out').textContent = r.toFixed(2);
    root.querySelector('#rouche-t-out').textContent = t.toFixed(2);
    root.querySelector('#rouche-theta-out').textContent = `${thetaDeg}°`;
    const activeLabel = preset.mode === 'rouche'
      ? tex`\(f = ${evalRes.pair.fTex},\; g = ${evalRes.pair.gTex}\)`
      : tex`\(f(z) = ${preset.fTex}\)`;
    root.querySelector('#rouche-w-caption').textContent = activeLabel;

    // Draw z-plane
    const zSpan = Math.max(2.6, r + 0.5);
    const zScale = 128 / zSpan;
    const zCx = 160; const zCy = 160;
    const rad = (thetaDeg * Math.PI) / 180;
    const zPt = C(r * Math.cos(rad), r * Math.sin(rad));
    const zPtX = zCx + zPt.re * zScale;
    const zPtY = zCy - zPt.im * zScale;

    let nIn = 0; let pIn = 0;
    const markerEls = [];
    for (const z0 of preset.zeros) {
      const dist = Math.hypot(z0.re, z0.im);
      if (dist < r - 0.015) nIn += z0.m;
      const mx = zCx + z0.re * zScale;
      const my = zCy - z0.im * zScale;
      markerEls.push(`<circle cx="${mx}" cy="${my}" r="6" fill="none" stroke="${dist < r ? '#7edacb' : '#6f828d'}" stroke-width="2.2"/>
        <text x="${mx + 9}" y="${my - 6}" fill="#bceee4" font-size="11">${z0.m > 1 ? `×${z0.m} 零` : '零'}</text>`);
    }
    for (const p0 of preset.poles) {
      const dist = Math.hypot(p0.re, p0.im);
      if (dist < r - 0.015) pIn += p0.m;
      const mx = zCx + p0.re * zScale;
      const my = zCy - p0.im * zScale;
      markerEls.push(`<path d="M${mx - 5} ${my - 5}L${mx + 5} ${my + 5}M${mx - 5} ${my + 5}L${mx + 5} ${my - 5}" stroke="${dist < r ? '#f68059' : '#8b6f65'}" stroke-width="2.5"/>
        <text x="${mx + 9}" y="${my + 13}" fill="#ffc0a8" font-size="11">极点</text>`);
    }

    zSvg.innerHTML = `
      <rect width="320" height="320" fill="#121923" rx="10"/>
      <path d="M18 160H302M160 18V302" stroke="#4d5c68" stroke-width="1"/>
      <circle cx="${zCx}" cy="${zCy}" r="${(r * zScale).toFixed(1)}" fill="rgba(126,218,203,0.08)" stroke="#7edacb" stroke-width="2.4"/>
      <line x1="${zCx}" y1="${zCy}" x2="${zPtX.toFixed(1)}" y2="${zPtY.toFixed(1)}" stroke="#7edacb" stroke-dasharray="3 3" opacity="0.7"/>
      ${markerEls.join('')}
      <circle cx="${zPtX.toFixed(1)}" cy="${zPtY.toFixed(1)}" r="6" fill="#ffad8e" stroke="#121923" stroke-width="1.8"/>
      <text x="284" y="152" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Re</text>
      <text x="167" y="29" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Im</text>
      <text x="14" y="24" fill="#d9e3e8" font-size="12" font-family="SFMono-Regular,monospace">r = ${r.toFixed(2)}</text>`;

    // Draw w-plane (clamp extreme pole-proximity values gently so SVG remains crisp)
    const clippedMax = Math.min(25, Math.max(0.5, evalRes.maxW));
    const wScale = 122 / clippedMax;
    const wCx = 160; const wCy = 160;
    const safePts = (pts) => pts.map((p) => {
      if (!p) return null;
      const m = cAbs(p);
      if (m <= clippedMax * 1.15) return p;
      const k = (clippedMax * 1.15) / m;
      return C(p.re * k, p.im * k);
    });
    const ghostPath = preset.mode === 'rouche' ? buildPolyline(safePts(evalRes.fPoints), wCx, wCy, wScale) : '';
    const curvePath = buildPolyline(safePts(evalRes.wPoints), wCx, wCy, wScale);
    const sampleIdx = Math.min(evalRes.wPoints.length - 1, Math.round((thetaDeg / 360) * 360));
    const wPtRaw = evalRes.wPoints[sampleIdx];
    const wPt = wPtRaw ? (cAbs(wPtRaw) > clippedMax * 1.15
      ? C((wPtRaw.re * clippedMax * 1.15) / cAbs(wPtRaw), (wPtRaw.im * clippedMax * 1.15) / cAbs(wPtRaw))
      : wPtRaw) : C(0, 0);
    const wPtX = wCx + wPt.re * wScale;
    const wPtY = wCy - wPt.im * wScale;

    wSvg.innerHTML = `
      <rect width="320" height="320" fill="#121923" rx="10"/>
      <path d="M18 160H302M160 18V302" stroke="#4d5c68" stroke-width="1"/>
      ${ghostPath ? `<path d="${ghostPath}" fill="none" stroke="#7edacb" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.55"/>` : ''}
      <path d="${curvePath}" fill="none" stroke="${evalRes.hitOrigin ? '#ff5f6d' : '#f68059'}" stroke-width="2.6"/>
      <line x1="${wCx}" y1="${wCy}" x2="${wPtX.toFixed(1)}" y2="${wPtY.toFixed(1)}" stroke="#ffcfb8" stroke-width="1.5" stroke-dasharray="3 3"/>
      <circle cx="${wCx}" cy="${wCy}" r="5.5" fill="#fff9ee" stroke="#121923" stroke-width="1.8"/>
      <rect x="${wCx + 9}" y="${wCy + 6}" width="16" height="16" rx="3" fill="#121923" fill-opacity="0.88"/>
      <text x="${wCx + 17}" y="${wCy + 18}" text-anchor="middle" fill="#fff9ee" font-size="11" font-family="SFMono-Regular,monospace">0</text>
      <circle cx="${wPtX.toFixed(1)}" cy="${wPtY.toFixed(1)}" r="6" fill="#ffad8e" stroke="#121923" stroke-width="1.8"/>
      <text x="278" y="152" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Re w</text>
      <text x="167" y="29" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Im w</text>`;

    // Readouts
    const windEl = root.querySelector('#rouche-winding');
    const signedW = (w) => (w > 0 ? `+${w}` : w < 0 ? `−${-w}` : '0');
    windEl.textContent = evalRes.winding === null
      ? '曲线穿过原点（未定义）'
      : `${signedW(evalRes.winding)} 圈`;
    windEl.dataset.state = evalRes.winding === null ? 'warn' : 'ok';

    root.querySelector('#rouche-np').textContent = preset.mode === 'argument'
      ? `N = ${nIn}，P = ${pIn}，N−P = ${nIn - pIn}`
      : `预设零点 ${nIn} 个（计重数）`;

    const ineqBox = root.querySelector('#rouche-ineq-box');
    const ineqEl = root.querySelector('#rouche-ineq');
    if (preset.mode === 'rouche') {
      ineqBox.hidden = false;
      ineqEl.textContent = `max|g|=${evalRes.maxG.toFixed(2)} ${evalRes.roucheHolds ? '<' : '≥'} min|f|=${evalRes.minF.toFixed(2)}${evalRes.roucheHolds ? '  ✓ 满足' : '  ✗ 未保证'}`;
      ineqEl.dataset.state = evalRes.roucheHolds ? 'ok' : 'warn';
    } else {
      ineqBox.hidden = true;
    }
  }

  function loadPreset(next) {
    stopAnimations();
    preset = next;
    r = next.defaultR;
    t = 1;
    rInput.min = String(next.minR);
    rInput.max = String(next.maxR);
    rInput.value = String(r);
    tInput.value = String(t);
    tWrap.hidden = next.mode !== 'rouche';
    root.querySelector('#rouche-note').textContent = next.note;
    const jumpsWrap = root.querySelector('#rouche-jumps');
    jumpsWrap.innerHTML = next.jumps.map((v) => `<button type="button" data-jump-r="${v}">r = ${v}</button>`).join('');
    jumpsWrap.querySelectorAll('[data-jump-r]').forEach((btn) => btn.addEventListener('click', () => {
      stopAnimations();
      r = Number(btn.dataset.jumpR);
      rInput.value = String(r);
      render();
    }));
    presetBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.rouchePreset === next.id)));
    render();
  }

  presetBtns.forEach((btn) => btn.addEventListener('click', () => {
    const found = ROUCHE_PRESETS.find((p) => p.id === btn.dataset.rouchePreset);
    if (found) loadPreset(found);
  }));
  rInput.addEventListener('input', () => { stopAnimations(); r = rInput.valueAsNumber; render(); });
  tInput.addEventListener('input', () => { stopAnimations(); t = tInput.valueAsNumber; render(); });
  thetaInput.addEventListener('input', () => { stopAnimations(); thetaDeg = thetaInput.valueAsNumber; render(); });

  playTBtn.addEventListener('click', () => {
    if (rafT) { stopAnimations(); return; }
    stopAnimations();
    const start = performance.now();
    playTBtn.textContent = '⏸ 停止';
    const tick = (now) => {
      const p = ((now - start) / 3600) % 1;
      t = p < 0.85 ? p / 0.85 : 1;
      tInput.value = t.toFixed(2);
      render();
      if (p >= 0.85) { rafT = 0; playTBtn.textContent = '▶ 播放同伦变形'; return; }
      rafT = requestAnimationFrame(tick);
    };
    rafT = requestAnimationFrame(tick);
  });

  playThetaBtn.addEventListener('click', () => {
    if (rafTheta) { stopAnimations(); return; }
    stopAnimations();
    const start = performance.now();
    const startDeg = thetaDeg === 360 ? 0 : thetaDeg;
    playThetaBtn.textContent = '⏸ 停止';
    const tick = (now) => {
      const nextDeg = Math.min(360, startDeg + Math.round((now - start) * 0.08));
      if (nextDeg !== thetaDeg) {
        thetaDeg = nextDeg;
        thetaInput.value = String(thetaDeg);
        render();
      }
      if (thetaDeg >= 360) { rafTheta = 0; playThetaBtn.textContent = '▶ 沿圈扫描'; return; }
      rafTheta = requestAnimationFrame(tick);
    };
    rafTheta = requestAnimationFrame(tick);
  });

  loadPreset(ROUCHE_PRESETS[0]);
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('rouche-lab');
  if (el) mountRoucheLab(el);
}
