import { C, cAdd, cSub, cDiv, cAbs, integrateCurveGL, formatApproxComplex } from './complex-expr.js';

const tex = String.raw;

// Same meromorphic test function as the two-circle winding lab so students can compare directly:
// f(z) = 1/z + (2 - i)/(z - 1) - i/(z + i)
export const POLY_POLES = [
  { id: '0', label: '0', z: C(0, 0), res: C(1, 0) },
  { id: '1', label: '1', z: C(1, 0), res: C(2, -1) },
  { id: '-i', label: '−i', z: C(0, -1), res: C(0, -1) },
];

export function evalWindingTestFn(z) {
  let out = C(0, 0);
  for (const p of POLY_POLES) {
    out = cAdd(out, cDiv(p.res, cSub(z, p.z)));
  }
  return out;
}

export const POLYGON_PRESETS = [
  {
    id: 'triangle',
    label: '单圈三角形',
    pts: [[-0.6, -0.5], [0.65, -0.5], [0.0, 0.75]],
    note: '逆时针绕原点 1 圈，绕数为 +1。',
  },
  {
    id: 'figure8',
    label: '8 字双环',
    pts: [
      [-0.7, -0.55], [0.4, -0.55], [0.6, 0.55], [1.5, 0.55],
      [1.5, -0.55], [0.6, -0.55], [0.4, 0.55], [-0.7, 0.55],
    ],
    note: '左半环逆时针绕 0（+1），右半环顺时针绕 1（−1）！自交路径也能直接按绕数加权。',
  },
  {
    id: 'double',
    label: '双圈绕原点',
    pts: [[-0.55, -0.5], [0.6, -0.5], [0.6, 0.55], [-0.6, 0.55], [-0.75, -0.7], [0.75, -0.7], [0.75, 0.7], [-0.75, 0.7]],
    note: '连续逆时针绕原点 2 圈，总绕数为 +2，原点留数贡献翻倍！',
  },
  {
    id: 'pentagram',
    label: '五角星 (+2)',
    pts: Array.from({ length: 5 }, (_, k) => {
      const ang = Math.PI / 2 + (k * 4 * Math.PI) / 5;
      return [Number((0.78 * Math.cos(ang)).toFixed(2)), Number((0.78 * Math.sin(ang)).toFixed(2))];
    }),
    note: '五条边共绕原点转了 2 整圈（720°），Ind(C, 0) = +2！',
  },
  {
    id: 'cw-rect',
    label: '顺时针矩形',
    pts: [[-0.6, -0.45], [-0.6, 0.7], [1.45, 0.7], [1.45, -0.45]],
    note: '顺时针围住 0 和 1，绕数均为 −1，积分结果与逆时针相反。',
  },
  {
    id: 'slit',
    label: '避开原点的狭缝',
    pts: [[-1.1, -1.45], [1.55, -1.45], [1.55, 1.15], [-1.1, 1.15], [-1.1, 0.35], [0.42, 0.35], [0.42, -0.42], [-1.1, -0.42]],
    note: '从左侧切进狭缝再原路退回，把原点排除在外，只围住 1 和 −i！',
  },
];

function pointToSegmentDist(p, a, b) {
  const dx = b.re - a.re;
  const dy = b.im - a.im;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return cAbs(cSub(p, a));
  const t = Math.max(0, Math.min(1, ((p.re - a.re) * dx + (p.im - a.im) * dy) / len2));
  return Math.hypot(p.re - (a.re + t * dx), p.im - (a.im + t * dy));
}

/**
 * Exact continuous angle-sum winding number of a closed polygon around `point`.
 * Returns { winding: integer | null, hit: boolean, edgeAngles: number[], cumulative: number[] }.
 */
export function polygonWinding(vertices, point, tol = 1e-4) {
  const n = vertices.length;
  if (n < 3) return { winding: 0, hit: false, edgeAngles: [], cumulative: [0] };
  let total = 0;
  const edgeAngles = [];
  const cumulative = [0];

  for (let i = 0; i < n; i += 1) {
    const a = C(vertices[i][0], vertices[i][1]);
    const b = C(vertices[(i + 1) % n][0], vertices[(i + 1) % n][1]);
    if (pointToSegmentDist(point, a, b) < tol) {
      return { winding: null, hit: true, edgeAngles, cumulative };
    }
    const va = cSub(a, point);
    const vb = cSub(b, point);
    const cross = va.re * vb.im - va.im * vb.re;
    const dot = va.re * vb.re + va.im * vb.im;
    const dTheta = Math.atan2(cross, dot);
    edgeAngles.push(dTheta);
    total += dTheta;
    cumulative.push(total);
  }
  return {
    winding: Math.round(total / (2 * Math.PI)) || 0,
    hit: false,
    edgeAngles,
    cumulative,
  };
}

/**
 * Compute both exact residue theorem value and direct GL-8 line integral over all polygon edges.
 */
export function evaluatePolygonIntegral(vertices, fn = evalWindingTestFn) {
  const rows = POLY_POLES.map((pole) => {
    const info = polygonWinding(vertices, pole.z);
    const contribution = info.winding === null ? null : C(info.winding * pole.res.re, info.winding * pole.res.im);
    return { pole, ...info, contribution };
  });
  const hit = rows.some((r) => r.hit);
  if (hit || vertices.length < 3) {
    return { rows, hit, exactSum: null, exactIntegral: null, numerical: null, error: null };
  }
  const exactSum = rows.reduce((acc, r) => cAdd(acc, r.contribution), C(0, 0));
  const exactIntegral = C(-2 * Math.PI * exactSum.im, 2 * Math.PI * exactSum.re);
  let numerical = C(0, 0);
  for (let i = 0; i < vertices.length; i += 1) {
    const a = C(vertices[i][0], vertices[i][1]);
    const b = C(vertices[(i + 1) % vertices.length][0], vertices[(i + 1) % vertices.length][1]);
    const d = cSub(b, a);
    const len = cAbs(d);
    if (len < 1e-12) continue;
    const panels = Math.max(8, Math.ceil(len * 18));
    numerical = cAdd(numerical, integrateCurveGL(
      (t) => fn(C(a.re + t * d.re, a.im + t * d.im)),
      () => d,
      0, 1, panels,
    ));
  }
  const error = cAbs(cSub(exactIntegral, numerical));
  return { rows, hit: false, exactSum, exactIntegral, numerical, error };
}

function mountPolygonLab(root) {
  root.innerHTML = tex`
    <div class="poly-wind-shell">
      <div class="poly-wind-head">
        <div>
          <span class="tiny-label">CUSTOM POLYGON &amp; WINDING ODOMETER · 自由多边形围道与绕数角度仪</span>
          <h3>点画任意闭路，看连续辐角 \(\Delta\theta/2\pi\) 怎样停在整数上</h3>
        </div>
        <div class="poly-wind-presets" role="group" aria-label="多边形围道预设">
          ${POLYGON_PRESETS.map((p) => `<button type="button" data-poly-preset="${p.id}" aria-pressed="false">${p.label}</button>`).join('')}
        </div>
      </div>
      <p id="poly-wind-note" class="poly-wind-note"></p>
      <div class="poly-wind-grid">
        <div class="poly-wind-left">
          <svg id="poly-wind-svg" viewBox="0 0 460 320" role="img" aria-label="可点击添加或拖动顶点的多边形围道画布"></svg>
          <div class="poly-wind-actions">
            <button type="button" id="poly-play">▶ 演示走一圈</button>
            <button type="button" id="poly-undo">撤销顶点</button>
            <button type="button" id="poly-reverse">反转方向</button>
            <button type="button" id="poly-clear">清空自画</button>
            <label>追踪极点
              <select id="poly-target">
                <option value="0">z = 0</option>
                <option value="1">z = 1</option>
                <option value="-i">z = −i</option>
              </select>
            </label>
          </div>
          <label class="poly-walk-label" for="poly-progress">沿路径进度 <output id="poly-progress-out">100%</output>
            <input id="poly-progress" type="range" min="0" max="100" step="1" value="100">
          </label>
        </div>
        <div class="poly-wind-right">
          <figure class="odometer-fig">
            <figcaption>连续辐角累积 \(\Delta\theta(s) / (2\pi)\)（相对于 <span id="poly-target-name">z = 0</span>）</figcaption>
            <svg id="poly-odometer" viewBox="0 0 360 150" role="img" aria-label="辐角净转角随路径进度变化曲线"></svg>
          </figure>
          <table class="winding-table">
            <thead><tr><th>极点</th><th>绕数 Ind</th><th>留数</th><th>贡献</th></tr></thead>
            <tbody id="poly-rows"></tbody>
          </table>
          <div class="poly-wind-summary" aria-live="polite">
            <div><span>留数定理精确值</span><strong id="poly-exact" class="no-math-render"></strong></div>
            <div><span>逐边高斯求积</span><strong id="poly-num" class="no-math-render"></strong></div>
            <div><span>核对误差</span><strong id="poly-err" class="no-math-render"></strong></div>
          </div>
        </div>
      </div>
    </div>`;

  const svg = root.querySelector('#poly-wind-svg');
  const odom = root.querySelector('#poly-odometer');
  const targetSel = root.querySelector('#poly-target');
  const progInput = root.querySelector('#poly-progress');
  const playBtn = root.querySelector('#poly-play');
  const presetBtns = [...root.querySelectorAll('[data-poly-preset]')];

  let vertices = POLYGON_PRESETS[0].pts.map((p) => [...p]);
  let progress = 1.0;
  let dragIdx = -1;
  let raf = 0;

  const cx = 210; const cy = 155; const scale = 88;
  const toPx = ([x, y]) => [cx + x * scale, cy - y * scale];
  const fromPx = (px, py) => [
    Math.max(-2.1, Math.min(2.4, Math.round(((px - cx) / scale) * 20) / 20)),
    Math.max(-1.6, Math.min(1.6, Math.round(((cy - py) / scale) * 20) / 20)),
  ];

  function stopPlay() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; playBtn.textContent = '▶ 演示走一圈'; }
  }

  function pointAlong(frac) {
    if (vertices.length < 2) return null;
    const closed = vertices.length >= 3;
    const count = closed ? vertices.length : vertices.length - 1;
    const scaled = Math.max(0, Math.min(1, frac)) * count;
    const seg = Math.min(count - 1, Math.floor(scaled));
    const u = scaled - seg;
    const a = vertices[seg];
    const b = vertices[(seg + 1) % vertices.length];
    return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), seg, u];
  }

  function render() {
    const res = evaluatePolygonIntegral(vertices);
    const targetPole = POLY_POLES.find((p) => p.id === targetSel.value) ?? POLY_POLES[0];
    root.querySelector('#poly-target-name').textContent = `z = ${targetPole.label}`;
    root.querySelector('#poly-progress-out').textContent = `${Math.round(progress * 100)}%`;

    // Main SVG
    const lines = [];
    if (vertices.length >= 2) {
      const d = vertices.map((p, i) => {
        const [x, y] = toPx(p);
        return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join('') + (vertices.length >= 3 ? 'Z' : '');
      lines.push(`<path d="${d}" fill="rgba(126,218,203,0.08)" stroke="#7edacb" stroke-width="2.4" stroke-linejoin="round"/>`);
      // Direction ticks on midpoints
      const segs = vertices.length >= 3 ? vertices.length : vertices.length - 1;
      for (let i = 0; i < segs; i += 1) {
        const [ax, ay] = toPx(vertices[i]);
        const [bx, by] = toPx(vertices[(i + 1) % vertices.length]);
        const mx = (ax + bx) / 2; const my = (ay + by) / 2;
        const ang = Math.atan2(by - ay, bx - ax) * (180 / Math.PI);
        lines.push(`<path d="M-4 -4 4 0 -4 4" transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(1)})" fill="none" stroke="#7edacb" stroke-width="2"/>`);
      }
    }

    const walker = pointAlong(progress);
    let rayEl = '';
    let walkerEl = '';
    if (walker) {
      const [wx, wy] = toPx([walker[0], walker[1]]);
      const [px, py] = toPx([targetPole.z.re, targetPole.z.im]);
      rayEl = `<line x1="${px}" y1="${py}" x2="${wx}" y2="${wy}" stroke="#ffbf52" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      walkerEl = `<circle cx="${wx}" cy="${wy}" r="6.5" fill="#ffbf52" stroke="#121923" stroke-width="2"/>`;
    }

    const vertexEls = vertices.map((pt, i) => {
      const [x, y] = toPx(pt);
      return `<circle data-vertex="${i}" cx="${x}" cy="${y}" r="6.5" fill="#f68059" stroke="#121923" stroke-width="1.8" style="cursor:grab"/>`;
    }).join('');

    const poleEls = res.rows.map(({ pole, winding, hit }) => {
      const [x, y] = toPx([pole.z.re, pole.z.im]);
      const active = pole.id === targetPole.id;
      const color = hit ? '#ff5f6d' : winding ? '#7edacb' : '#8da0ac';
      return `<g>
        ${active ? `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="#ffbf52" stroke-width="1.8" stroke-dasharray="3 2"/>` : ''}
        <circle cx="${x}" cy="${y}" r="4.8" fill="${color}" stroke="#121923" stroke-width="1.5"/>
        <text x="${x + 9}" y="${y + 15}" fill="#e6eef2" font-size="12" font-family="Georgia,serif">${pole.label}</text>
      </g>`;
    }).join('');

    svg.innerHTML = `
      <rect width="460" height="320" fill="#101820" rx="10"/>
      <path d="M16 ${cy}H444M${cx} 14V306" stroke="#4d5f6c" stroke-width="1"/>
      ${lines.join('')}
      ${rayEl}
      ${vertexEls}
      ${poleEls}
      ${walkerEl}
      <text x="422" y="${cy - 8}" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Re</text>
      <text x="${cx + 8}" y="26" fill="#9fb0bc" font-size="12" font-family="Georgia,serif">Im</text>`;

    // Odometer SVG
    const targetRow = res.rows.find((r) => r.pole.id === targetPole.id);
    const vals = [];
    if (vertices.length >= 3 && !targetRow.hit) {
      const steps = 120;
      const n = vertices.length;
      let acc = 0;
      let prev = Math.atan2(vertices[0][1] - targetPole.z.im, vertices[0][0] - targetPole.z.re);
      vals.push(0);
      for (let s = 1; s <= steps; s += 1) {
        const w = pointAlong(s / steps);
        const ang = Math.atan2(w[1] - targetPole.z.im, w[0] - targetPole.z.re);
        let d = ang - prev;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        acc += d;
        prev = ang;
        vals.push(acc / (2 * Math.PI));
      }
      const maxAbs = Math.max(1.2, ...vals.map((v) => Math.abs(v) + 0.25));
      const yMap = (v) => 75 - (v / maxAbs) * 58;
      const xMap = (i) => 28 + (i / steps) * 318;
      const gridLines = [];
      for (let k = -Math.floor(maxAbs); k <= Math.floor(maxAbs); k += 1) {
        const gy = yMap(k);
        gridLines.push(`<line x1="28" y1="${gy}" x2="346" y2="${gy}" stroke="${k === 0 ? '#5b6f7d' : '#283642'}" stroke-dasharray="${k === 0 ? '' : '3 3'}"/>
          <text x="6" y="${gy + 4}" fill="#9fb0bc" font-size="10" font-family="SFMono-Regular,monospace">${k >= 0 ? `+${k}` : k}</text>`);
      }
      const stopIdx = Math.round(progress * steps);
      const fullPath = vals.map((v, i) => `${i ? 'L' : 'M'}${xMap(i).toFixed(1)},${yMap(v).toFixed(1)}`).join('');
      const progPath = vals.slice(0, stopIdx + 1).map((v, i) => `${i ? 'L' : 'M'}${xMap(i).toFixed(1)},${yMap(v).toFixed(1)}`).join('');
      odom.innerHTML = `<rect width="360" height="150" fill="#101820" rx="8"/>
        ${gridLines.join('')}
        <path d="${fullPath}" fill="none" stroke="#48606d" stroke-width="1.6" stroke-dasharray="3 3"/>
        <path d="${progPath}" fill="none" stroke="#ffbf52" stroke-width="2.6"/>
        <circle cx="${xMap(stopIdx)}" cy="${yMap(vals[stopIdx])}" r="4.5" fill="#f68059"/>
        <text x="225" y="18" fill="#ffdf9e" font-size="11" font-family="SFMono-Regular,monospace">当前 ${(vals[stopIdx]).toFixed(2)} 圈</text>`;
    } else {
      odom.innerHTML = `<rect width="360" height="150" fill="#101820" rx="8"/>
        <text x="180" y="79" text-anchor="middle" fill="#a8b8c2" font-size="13">${targetRow.hit ? '路径穿过目标极点，辐角未定义' : '至少添加 3 个顶点以闭合围道'}</text>`;
    }

    // Table & summary
    const signedWinding = (w) => (w > 0 ? `+${w}` : w < 0 ? `−${-w}` : '0');
    root.querySelector('#poly-rows').innerHTML = res.rows.map(({ pole, winding, hit, contribution }) => `
      <tr>
        <th scope="row">${pole.label}</th>
        <td>${hit ? '穿过极点' : signedWinding(winding)}</td>
        <td>${formatApproxComplex(pole.res, { digits: 0 })}</td>
        <td>${contribution ? formatApproxComplex(contribution, { digits: 0 }) : '—'}</td>
      </tr>`).join('');

    if (res.hit) {
      root.querySelector('#poly-exact').textContent = '未定义（边穿过极点）';
      root.querySelector('#poly-num').textContent = '—';
      root.querySelector('#poly-err').textContent = '—';
    } else if (vertices.length < 3) {
      root.querySelector('#poly-exact').textContent = '需 ≥ 3 个顶点';
      root.querySelector('#poly-num').textContent = '—';
      root.querySelector('#poly-err').textContent = '—';
    } else {
      root.querySelector('#poly-exact').textContent = formatApproxComplex(res.exactIntegral, { digits: 5 });
      root.querySelector('#poly-num').textContent = formatApproxComplex(res.numerical, { digits: 5 });
      root.querySelector('#poly-err').textContent = res.error < 1e-10 ? '< 1e−10' : res.error.toExponential(2);
    }
  }

  function svgCoords(event) {
    const pt = new DOMPoint(event.clientX, event.clientY);
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  svg.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    stopPlay();
    const vAttr = event.target.getAttribute?.('data-vertex');
    if (vAttr !== null && vAttr !== undefined) {
      dragIdx = Number(vAttr);
      svg.setPointerCapture(event.pointerId);
      return;
    }
    const { x, y } = svgCoords(event);
    vertices.push(fromPx(x, y));
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    root.querySelector('#poly-wind-note').textContent = `自定义多边形（${vertices.length} 个顶点）。点击空白处继续加点，拖动橙色顶点调整路径。`;
    render();
  });
  svg.addEventListener('pointermove', (event) => {
    if (dragIdx < 0) return;
    const { x, y } = svgCoords(event);
    vertices[dragIdx] = fromPx(x, y);
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    render();
  });
  svg.addEventListener('pointerup', () => { dragIdx = -1; });
  svg.addEventListener('pointercancel', () => { dragIdx = -1; });

  function applyPreset(preset) {
    stopPlay();
    vertices = preset.pts.map((p) => [...p]);
    progress = 1;
    progInput.value = '100';
    root.querySelector('#poly-wind-note').textContent = preset.note;
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.polyPreset === preset.id)));
    render();
  }

  presetBtns.forEach((b) => b.addEventListener('click', () => {
    const found = POLYGON_PRESETS.find((p) => p.id === b.dataset.polyPreset);
    if (found) applyPreset(found);
  }));
  root.querySelector('#poly-undo').addEventListener('click', () => {
    stopPlay();
    if (vertices.length) vertices.pop();
    render();
  });
  root.querySelector('#poly-reverse').addEventListener('click', () => {
    stopPlay();
    vertices.reverse();
    render();
  });
  root.querySelector('#poly-clear').addEventListener('click', () => {
    stopPlay();
    vertices = [];
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    root.querySelector('#poly-wind-note').textContent = '已清空：点击画布依次放置顶点，至少 3 点自动闭合。';
    render();
  });
  targetSel.addEventListener('change', render);
  progInput.addEventListener('input', () => {
    stopPlay();
    progress = progInput.valueAsNumber / 100;
    render();
  });
  playBtn.addEventListener('click', () => {
    if (raf) { stopPlay(); return; }
    if (vertices.length < 3) return;
    const start = performance.now();
    const startP = progress >= 1 ? 0 : progress;
    playBtn.textContent = '⏸ 停止';
    const tick = (now) => {
      progress = Math.min(1, startP + (now - start) / 4000);
      progInput.value = String(Math.round(progress * 100));
      render();
      if (progress >= 1) { raf = 0; playBtn.textContent = '▶ 演示走一圈'; return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });

  applyPreset(POLYGON_PRESETS[0]);
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('polygon-lab');
  if (el) mountPolygonLab(el);
}
