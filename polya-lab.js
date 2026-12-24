import {
  C, cAdd, cSub, cDiv, cAbs, cIsFinite, integrateCurveGL, formatApproxComplex,
} from './complex-expr.js';

const tex = String.raw;

export const POLYA_PRESETS = [
  {
    id: 'source',
    label: '纯源点 1/z',
    tex: tex`f(z)=\frac{1}{z}`,
    defaultCenter: [0, 0],
    defaultR: 0.95,
    poles: [{ z: C(0, 0), res: C(1, 0), order: 1, tag: '源点 (+1)' }],
    evalF: (z) => cDiv(C(1, 0), z),
    note: tex`波利亚场 \(\overline{f(z)}=\frac{z}{|z|^2}\) 沿径向向外喷射：沿圆周切向分量为 \(0\)（环量 \(=0\)），法向通量恰为 \(2\pi\)，故 \(\oint\frac{\mathrm dz}{z}=2\pi i\)！`,
  },
  {
    id: 'vortex',
    label: '纯涡旋 −i/z',
    tex: tex`f(z)=-\frac{i}{z}`,
    defaultCenter: [0, 0],
    defaultR: 0.95,
    poles: [{ z: C(0, 0), res: C(0, -1), order: 1, tag: '逆时针涡 (−i)' }],
    evalF: (z) => cDiv(C(0, -1), z),
    note: tex`波利亚场 \(\overline{f(z)}=\frac{i}{\bar z}=\frac{(-y,x)}{|z|^2}\) 处处沿圆周切线旋转：向外通量为 \(0\)，环量恰为 \(+2\pi\)，故 \(\oint\frac{-i}{z}\,\mathrm dz=2\pi\)。`,
  },
  {
    id: 'spiral',
    label: '螺旋源涡 (1−i)/z',
    tex: tex`f(z)=\frac{1-i}{z}`,
    defaultCenter: [0, 0],
    defaultR: 0.95,
    poles: [{ z: C(0, 0), res: C(1, -1), order: 1, tag: '源+涡 (1−i)' }],
    evalF: (z) => cDiv(C(1, -1), z),
    note: tex`一般复留数 \(a+bi\) 同时贡献通量 \(2\pi a\)（虚部）与环量 \(-2\pi b\)（实部），流线呈对数螺旋向外展开！`,
  },
  {
    id: 'dipole',
    label: '二阶偶极子 1/z²',
    tex: tex`f(z)=\frac{1}{z^2}`,
    defaultCenter: [0, 0],
    defaultR: 0.95,
    poles: [{ z: C(0, 0), res: C(0, 0), order: 2, tag: '二阶偶极 (Res=0)' }],
    evalF: (z) => {
      const z2 = C(z.re * z.re - z.im * z.im, 2 * z.re * z.im);
      return cDiv(C(1, 0), z2);
    },
    note: tex`每一条从原点喷出的流线都会兜回原点！穿出圆周的通量与穿回圆周的通量严格抵消，环量也对称抵消——一眼看懂为何 \(\Res(1/z^2,0)=0\)！`,
  },
  {
    id: 'source-sink',
    label: '源汇双极',
    tex: tex`f(z)=\frac{1}{z-1}-\frac{1}{z+1}`,
    defaultCenter: [1, 0],
    defaultR: 0.75,
    poles: [
      { z: C(1, 0), res: C(1, 0), order: 1, tag: '源点 +1' },
      { z: C(-1, 0), res: C(-1, 0), order: 1, tag: '汇点 −1' },
    ],
    evalF: (z) => cSub(cDiv(C(1, 0), cSub(z, C(1, 0))), cDiv(C(1, 0), cSub(z, C(-1, 0)))),
    note: tex`试着把探测圆只围住 \(+1\)（通量 \(+2\pi\)）、只围住 \(-1\)（通量 \(-2\pi\)），再把圆心归零并调大半径同时围住源和汇：全部流体都在圈内自我闭环，净通量瞬间归零！`,
  },
  {
    id: 'vortex-pair',
    label: '反旋涡旋对',
    tex: tex`f(z)=\frac{-i}{z-1}+\frac{i}{z+1}`,
    defaultCenter: [1, 0],
    defaultR: 0.75,
    poles: [
      { z: C(1, 0), res: C(0, -1), order: 1, tag: '逆时针涡 +1' },
      { z: C(-1, 0), res: C(0, 1), order: 1, tag: '顺时针涡 −1' },
    ],
    evalF: (z) => cAdd(cDiv(C(0, -1), cSub(z, C(1, 0))), cDiv(C(0, 1), cSub(z, C(-1, 0)))),
    note: tex`类似机翼尾涡对！单围右涡时环量 \(+2\pi\)，单围左涡时环量 \(-2\pi\)，同时围住一对等强反旋涡时总环量归零。`,
  },
];

/**
 * Evaluate the contour integral ∮_C f(z) dz numerically via Gauss–Legendre quadrature,
 * decompose into Pólya circulation (Re) and outward flux (Im), and compare with 2πi Σ Res.
 */
export function evaluatePolyaCircle(presetId, center = C(0, 0), radius = 0.95) {
  const preset = POLYA_PRESETS.find((p) => p.id === presetId) ?? POLYA_PRESETS[0];
  let hitBoundary = false;
  let sumRes = C(0, 0);
  const insidePoles = [];
  for (const p of preset.poles) {
    const dist = cAbs(cSub(p.z, center));
    if (Math.abs(dist - radius) < 0.035) {
      hitBoundary = true;
    } else if (dist < radius) {
      sumRes = cAdd(sumRes, p.res);
      insidePoles.push(p);
    }
  }
  const exactIntegral = C(-2 * Math.PI * sumRes.im, 2 * Math.PI * sumRes.re);
  if (hitBoundary) {
    return {
      preset,
      hitBoundary: true,
      insidePoles,
      sumRes,
      integral: null,
      exactIntegral: null,
      circulation: null,
      flux: null,
      error: null,
    };
  }
  const integral = integrateCurveGL(
    (th) => preset.evalF(C(center.re + radius * Math.cos(th), center.im + radius * Math.sin(th))),
    (th) => C(-radius * Math.sin(th), radius * Math.cos(th)),
    0, 2 * Math.PI, 40,
  );
  return {
    preset,
    hitBoundary: false,
    insidePoles,
    sumRes,
    integral,
    exactIntegral,
    circulation: integral.re,
    flux: integral.im,
    error: cAbs(cSub(integral, exactIntegral)),
  };
}

function fmtPi(val) {
  if (val === null || !Number.isFinite(val)) return '未定义';
  if (Math.abs(val) < 1e-6) return '0';
  const k = val / Math.PI;
  if (Math.abs(k - Math.round(k)) < 1e-3 && Math.abs(k) >= 0.5) {
    const m = Math.round(k);
    const s = m === 1 ? 'π' : m === -1 ? '−π' : `${m < 0 ? '−' : ''}${Math.abs(m)}π`;
    return `${s} (${val.toFixed(3)})`;
  }
  return val.toFixed(4).replace('-', '−');
}

function mountPolyaLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading">
        <span class="section-index">02 B / 波利亚矢量场：通量、环量与留数</span>
        <h2 id="polya-lab-title">把留数看成<span class="underline-orange">流体源点与涡旋</span></h2>
        <p>把复函数共轭为二维流速场 \(\mathbf V(z)=\overline{f(z)}\)，则围道积分精确拆成两项物理量：\[\oint_C f(z)\,\mathrm dz=\underbrace{\oint_C (\mathbf V\cdot\mathbf T)\,\mathrm ds}_{\text{沿圈环量（实部）}}+i\underbrace{\oint_C (\mathbf V\cdot\mathbf N)\,\mathrm ds}_{\text{向外通量（虚部）}}\]拖动探测圆，直接看见为何一阶极点产生净通量/环量，而二阶偶极子 \(1/z^2\) 净贡献为零。</p>
      </div>
      <div class="polya-presets" role="group" aria-label="选择波利亚矢量场预设">
        ${POLYA_PRESETS.map((p) => `<button type="button" data-polya-preset="${p.id}" aria-pressed="false">${p.label}</button>`).join('')}
      </div>
      <div class="polya-grid">
        <div class="polya-stage">
          <canvas id="polya-canvas" width="460" height="390" aria-label="波利亚矢量场与可拖动探测圆画布，点击或拖动可移动探测圆心"></canvas>
          <div class="polya-stage-bar">
            <button type="button" id="polya-anim">▶ 流动粒子</button>
            <button type="button" id="polya-decom" aria-pressed="true">显示边界切向/法向分量</button>
            <button type="button" id="polya-center-zero">圆心归零</button>
            <button type="button" id="polya-enclose-all">放大包住全部奇点</button>
          </div>
        </div>
        <div class="polya-panel" aria-live="polite">
          <div id="polya-formula" class="polya-formula"></div>
          <label class="polya-slider" for="polya-r">
            <span>探测圆半径 \(r\)（可直接拖动左图圆心）</span>
            <output id="polya-r-out">0.95</output>
            <input id="polya-r" type="range" min="0.30" max="2.10" step="0.05" value="0.95">
          </label>
          <div class="polya-metrics">
            <div class="polya-card-circ"><span>环量 \(\operatorname{Re}\oint=\oint(\mathbf V\cdot\mathbf T)\,\mathrm ds\)</span><strong id="polya-circ" class="no-math-render"></strong></div>
            <div class="polya-card-flux"><span>向外通量 \(\operatorname{Im}\oint=\oint(\mathbf V\cdot\mathbf N)\,\mathrm ds\)</span><strong id="polya-flux" class="no-math-render"></strong></div>
            <div><span>围道积分 \(\oint_C f\,\mathrm dz\)</span><strong id="polya-int" class="no-math-render"></strong></div>
            <div><span>留数定理核对误差</span><strong id="polya-err" class="no-math-render"></strong></div>
          </div>
          <div class="polya-inside" id="polya-inside"></div>
          <p id="polya-note" class="polya-note"></p>
          <div class="polya-legend">
            <span><i style="background:#7edacb"></i>向外法向通量 \(\mathbf V\cdot\mathbf N\)</span>
            <span><i style="background:#f68059"></i>沿圈切向环量 \(\mathbf V\cdot\mathbf T\)</span>
          </div>
        </div>
      </div>
    </div>`;

  const canvas = root.querySelector('#polya-canvas');
  const ctx = canvas.getContext('2d');
  const rInput = root.querySelector('#polya-r');
  const animBtn = root.querySelector('#polya-anim');
  const decomBtn = root.querySelector('#polya-decom');
  const presetBtns = [...root.querySelectorAll('[data-polya-preset]')];

  let preset = POLYA_PRESETS[0];
  let center = C(0, 0);
  let radius = 0.95;
  let showDecomp = true;
  let animating = false;
  let rafId = 0;
  let dragging = false;

  const spanX = 2.6;
  const spanY = 2.2;
  const toPx = (z) => [
    ((z.re + spanX) / (2 * spanX)) * canvas.width,
    ((spanY - z.im) / (2 * spanY)) * canvas.height,
  ];
  const fromPx = (x, y) => C(
    (x / canvas.width) * 2 * spanX - spanX,
    spanY - (y / canvas.height) * 2 * spanY,
  );

  // Deterministic tracer particles for smooth streamline advection
  const particles = Array.from({ length: 68 }, (_, i) => {
    const row = Math.floor(i / 10);
    const col = i % 10;
    return {
      x: -2.2 + col * 0.48 + ((row % 2) * 0.2),
      y: -1.75 + row * 0.56,
      age: (i * 17) % 90,
    };
  });

  function resetParticle(p, seed) {
    const a = (seed * 2.399963) % (Math.PI * 2);
    const r = 0.25 + ((seed * 0.618033) % 1) * 1.95;
    p.x = Math.cos(a) * r;
    p.y = Math.sin(a) * r * 0.85;
    p.age = 0;
  }

  function polyaVec(z) {
    const f = preset.evalF(z);
    if (!cIsFinite(f)) return null;
    // Pólya vector V = conj(f(z)) = (Re f, -Im f)
    return { vx: f.re, vy: -f.im };
  }

  function drawScene() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0f161e';
    ctx.fillRect(0, 0, w, h);

    // Subtle axes
    const [ox, oy] = toPx(C(0, 0));
    ctx.strokeStyle = 'rgba(130, 155, 170, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, oy); ctx.lineTo(w, oy);
    ctx.moveTo(ox, 0); ctx.lineTo(ox, h);
    ctx.stroke();

    // Streamline ribbons (short RK2 strokes so even static view reveals flow geometry)
    ctx.lineWidth = 1.15;
    for (let gx = -2.3; gx <= 2.31; gx += 0.46) {
      for (let gy = -1.9; gy <= 1.91; gy += 0.46) {
        let sx = gx;
        let sy = gy;
        let nearPole = false;
        for (const p of preset.poles) {
          if (Math.hypot(sx - p.z.re, sy - p.z.im) < 0.2) { nearPole = true; break; }
        }
        if (nearPole) continue;
        ctx.beginPath();
        const [p0x, p0y] = toPx(C(sx, sy));
        ctx.moveTo(p0x, p0y);
        let stepsDrawn = 0;
        for (let s = 0; s < 6; s += 1) {
          const v = polyaVec(C(sx, sy));
          if (!v) break;
          const m = Math.hypot(v.vx, v.vy);
          if (m < 1e-4) break;
          const step = 0.055;
          sx += (v.vx / m) * step;
          sy += (v.vy / m) * step;
          if (preset.poles.some((p) => Math.hypot(sx - p.z.re, sy - p.z.im) < 0.14)) break;
          const [px, py] = toPx(C(sx, sy));
          ctx.lineTo(px, py);
          stepsDrawn += 1;
        }
        if (stepsDrawn > 0) {
          ctx.strokeStyle = 'rgba(126, 218, 203, 0.22)';
          ctx.stroke();
        }
      }
    }

    // Crisp vector grid arrows
    const cols = 13;
    const rows = 11;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const z = C(
          -2.25 + (c / (cols - 1)) * 4.5,
          -1.85 + (r / (rows - 1)) * 3.7,
        );
        if (preset.poles.some((p) => cAbs(cSub(z, p.z)) < 0.22)) continue;
        const v = polyaVec(z);
        if (!v) continue;
        const mag = Math.hypot(v.vx, v.vy);
        if (mag < 1e-5) continue;
        const ux = v.vx / mag;
        const uy = v.vy / mag;
        const lenPx = Math.min(18, Math.max(7, 8 + 4.5 * Math.tanh(Math.log2(mag + 0.5))));
        const [px, py] = toPx(z);
        const ex = px + ux * lenPx;
        const ey = py - uy * lenPx;
        const alpha = Math.min(0.82, 0.34 + 0.35 * Math.tanh(mag * 0.5));
        ctx.strokeStyle = `rgba(176, 215, 224, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px - ux * lenPx * 0.3, py + uy * lenPx * 0.3);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        // Tiny arrowhead
        ctx.fillStyle = `rgba(195, 229, 236, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - ux * 4.5 - uy * 2.5, ey + uy * 4.5 - ux * 2.5);
        ctx.lineTo(ex - ux * 4.5 + uy * 2.5, ey + uy * 4.5 + ux * 2.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Animated particles (when running)
    if (animating) {
      ctx.fillStyle = 'rgba(255, 198, 165, 0.88)';
      for (let i = 0; i < particles.length; i += 1) {
        const pt = particles[i];
        const [px, py] = toPx(C(pt.x, pt.y));
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Probe contour C
    const [cx, cy] = toPx(center);
    const rxPx = (radius / (2 * spanX)) * w;
    const ryPx = (radius / (2 * spanY)) * h;
    ctx.save();
    ctx.fillStyle = 'rgba(126, 218, 203, 0.07)';
    ctx.strokeStyle = '#fff5e6';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rxPx, ryPx, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tangent (circulation) and Normal (flux) component bars along C
    if (showDecomp) {
      const N = 24;
      for (let k = 0; k < N; k += 1) {
        const th = (k / N) * Math.PI * 2;
        const cosT = Math.cos(th);
        const sinT = Math.sin(th);
        const z = C(center.re + radius * cosT, center.im + radius * sinT);
        if (preset.poles.some((p) => cAbs(cSub(z, p.z)) < 0.08)) continue;
        const v = polyaVec(z);
        if (!v) continue;
        // Outward unit normal N = (cos θ, sin θ); CCW unit tangent T = (-sin θ, cos θ)
        const vDotN = v.vx * cosT + v.vy * sinT;
        const vDotT = -v.vx * sinT + v.vy * cosT;
        const [bx, by] = toPx(z);
        const nLen = Math.tanh(vDotN * 0.45) * 24;
        const tLen = Math.tanh(vDotT * 0.45) * 24;
        if (Math.abs(nLen) > 1.5) {
          ctx.strokeStyle = '#7edacb';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + cosT * nLen, by - sinT * nLen);
          ctx.stroke();
        }
        if (Math.abs(tLen) > 1.5) {
          ctx.strokeStyle = '#f68059';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - sinT * tLen, by - cosT * tLen);
          ctx.stroke();
        }
      }
    }

    // Center drag handle
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = '#121923';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Poles
    ctx.font = 'bold 11.5px SFMono-Regular, Consolas, monospace';
    for (const p of preset.poles) {
      const [px, py] = toPx(p.z);
      const inside = cAbs(cSub(p.z, center)) < radius;
      ctx.fillStyle = inside ? '#f68059' : '#7a8f9e';
      ctx.strokeStyle = '#0f161e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const tw = ctx.measureText(p.tag).width;
      const tx = px + 9;
      const ty = py - 8;
      ctx.fillStyle = 'rgba(15, 22, 30, 0.86)';
      ctx.fillRect(tx - 4, ty - 11, tw + 8, 15);
      ctx.fillStyle = inside ? '#ffd2be' : '#b7c6d0';
      ctx.fillText(p.tag, tx, ty);
    }
  }

  function renderReadout() {
    const res = evaluatePolyaCircle(preset.id, center, radius);
    root.querySelector('#polya-formula').textContent = tex`\[${preset.tex}\]`;
    root.querySelector('#polya-r-out').textContent = radius.toFixed(2);
    root.querySelector('#polya-note').textContent = preset.note;

    if (res.hitBoundary) {
      root.querySelector('#polya-circ').textContent = '奇点在圆周上';
      root.querySelector('#polya-flux').textContent = '未定义';
      root.querySelector('#polya-int').textContent = '未定义';
      root.querySelector('#polya-err').textContent = '—';
      root.querySelector('#polya-inside').textContent = '探测圆正好压在奇点上，请微调圆心或半径。';
      return;
    }

    root.querySelector('#polya-circ').textContent = fmtPi(res.circulation);
    root.querySelector('#polya-flux').textContent = fmtPi(res.flux);
    root.querySelector('#polya-int').textContent = formatApproxComplex(res.integral, { digits: 4 });
    root.querySelector('#polya-err').textContent = res.error < 1e-10 ? '< 1e−10' : res.error.toExponential(2);
    root.querySelector('#polya-inside').textContent = res.insidePoles.length
      ? `圆心 ${formatApproxComplex(center, { digits: 2 })} · 圈内奇点：${res.insidePoles.map((p) => p.tag).join('、')} · ΣRes = ${formatApproxComplex(res.sumRes, { digits: 3 })}`
      : `圆心 ${formatApproxComplex(center, { digits: 2 })} · 当前圈内无奇点（柯西定理：环量 = 0，通量 = 0）`;
  }

  function render() {
    drawScene();
    renderReadout();
  }

  function stopAnim() {
    animating = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    animBtn.textContent = '▶ 流动粒子';
    drawScene();
  }

  function stepAnim() {
    if (!animating) return;
    for (let i = 0; i < particles.length; i += 1) {
      const pt = particles[i];
      const v = polyaVec(C(pt.x, pt.y));
      if (!v) { resetParticle(pt, i + pt.age + 1); continue; }
      const m = Math.hypot(v.vx, v.vy);
      if (m < 1e-4) { resetParticle(pt, i + pt.age + 1); continue; }
      const speed = Math.min(0.05, Math.max(0.014, 0.022 * Math.tanh(m * 0.7)));
      pt.x += (v.vx / m) * speed;
      pt.y += (v.vy / m) * speed;
      pt.age += 1;
      const out = Math.abs(pt.x) > spanX || Math.abs(pt.y) > spanY;
      const trapped = preset.poles.some((p) => Math.hypot(pt.x - p.z.re, pt.y - p.z.im) < 0.14);
      if (out || trapped || pt.age > 110) resetParticle(pt, i * 13 + pt.age);
    }
    drawScene();
    rafId = requestAnimationFrame(stepAnim);
  }

  function selectPreset(id) {
    preset = POLYA_PRESETS.find((p) => p.id === id) ?? POLYA_PRESETS[0];
    center = C(preset.defaultCenter[0], preset.defaultCenter[1]);
    radius = preset.defaultR;
    rInput.value = String(radius);
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.polyaPreset === preset.id)));
    render();
  }

  function moveCenterFromPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const z = fromPx(x, y);
    const snap = (v) => (Math.abs(v) < 0.08 ? 0 : Math.abs(v - Math.round(v)) < 0.08 ? Math.round(v) : Math.round(v * 20) / 20);
    center = C(
      Math.max(-2.1, Math.min(2.1, snap(z.re))),
      Math.max(-1.7, Math.min(1.7, snap(z.im))),
    );
    render();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    moveCenterFromPointer(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) moveCenterFromPointer(e);
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  rInput.addEventListener('input', () => { radius = rInput.valueAsNumber; render(); });
  presetBtns.forEach((b) => b.addEventListener('click', () => selectPreset(b.dataset.polyaPreset)));
  decomBtn.addEventListener('click', () => {
    showDecomp = !showDecomp;
    decomBtn.setAttribute('aria-pressed', String(showDecomp));
    drawScene();
  });
  root.querySelector('#polya-center-zero').addEventListener('click', () => {
    center = C(0, 0);
    render();
  });
  root.querySelector('#polya-enclose-all').addEventListener('click', () => {
    center = C(0, 0);
    radius = 1.65;
    rInput.value = '1.65';
    render();
  });
  animBtn.addEventListener('click', () => {
    if (animating) { stopAnim(); return; }
    animating = true;
    animBtn.textContent = '⏸ 暂停粒子';
    rafId = requestAnimationFrame(stepAnim);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && animating) stopAnim(); });

  selectPreset('source');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('polya-lab');
  if (el) mountPolyaLab(el);
}
