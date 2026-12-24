const tex = String.raw;

export const SERIES_MODES = [
  {
    id: 'cot-quad',
    label: '余切双边级数',
    kernelTex: tex`F(z)=\frac{\pi\cot(\pi z)}{z^2+a^2}`,
    sumTex: tex`\sum_{n\in\mathbb{Z}}\frac{1}{n^2+a^2}=\frac{\pi\coth(\pi a)}{a}`,
    hasA: true,
    exact: (a) => (Math.PI / Math.tanh(Math.PI * a)) / a,
    term: (n, a) => 1 / (n * n + a * a),
    nonIntRes: (a) => -(Math.PI / Math.tanh(Math.PI * a)) / a,
    nonIntDesc: (a) => tex`\(\pm ia\) 处两个留数之和 \(=-\dfrac{\pi\coth(\pi a)}{a}\approx${(-(Math.PI / Math.tanh(Math.PI * a)) / a).toFixed(5)}\)`,
    bound: (N, a) => {
      const R = N + 0.5;
      const cothR = 1 / Math.tanh(Math.PI * R);
      return (8 * R * Math.PI * cothR) / (2 * Math.PI * Math.max(0.1, R * R - a * a));
    },
    polesAux: (a) => [[0, a, 'ia'], [0, -a, '−ia']],
    note: tex`\(\pi\cot(\pi z)\) 在每个整数 \(n\) 处留数都是 \(1\)；正方形边界 \(R=N+\frac12\) 恰好避开所有整数极点。`,
  },
  {
    id: 'basel-z2',
    label: '巴塞尔问题 (1/n²)',
    kernelTex: tex`F(z)=\frac{\pi\cot(\pi z)}{z^2}`,
    sumTex: tex`\sum_{n=1}^{\infty}\frac{1}{n^2}=\frac{\pi^2}{6}`,
    hasA: false,
    exact: () => (Math.PI * Math.PI) / 6,
    term: (n) => (n === 0 ? 0 : 1 / (2 * n * n)), // bilateral sum / 2
    nonIntRes: () => -(Math.PI * Math.PI) / 3,
    nonIntDesc: () => tex`原点 \(z=0\) 是三阶极点，\(\Res(F,0)=-\dfrac{\pi^2}{3}\approx${(-(Math.PI * Math.PI) / 3).toFixed(5)}\)`,
    bound: (N) => {
      const R = N + 0.5;
      return (8 * R * (1 / Math.tanh(Math.PI * R))) / (2 * R * R);
    },
    polesAux: () => [[0, 0, '0 (×3)']],
    note: tex`\(z=0\) 处的洛朗展开为 \(\frac{1}{z^3}-\frac{\pi^2}{3z}+\cdots\)，留数直接给出了欧拉的 \(\pi^2/6\)！`,
  },
  {
    id: 'csc-alt',
    label: '交错余割级数',
    kernelTex: tex`F(z)=\frac{\pi\csc(\pi z)}{z^2+a^2}`,
    sumTex: tex`\sum_{n\in\mathbb{Z}}\frac{(-1)^n}{n^2+a^2}=\frac{\pi}{a\sinh(\pi a)}`,
    hasA: true,
    exact: (a) => Math.PI / (a * Math.sinh(Math.PI * a)),
    term: (n, a) => (n % 2 === 0 ? 1 : -1) / (n * n + a * a),
    nonIntRes: (a) => -Math.PI / (a * Math.sinh(Math.PI * a)),
    nonIntDesc: (a) => tex`\(\pm ia\) 处两个留数之和 \(=-\dfrac{\pi}{a\sinh(\pi a)}\approx${(-Math.PI / (a * Math.sinh(Math.PI * a))).toFixed(5)}\)`,
    bound: (N, a) => {
      const R = N + 0.5;
      return (8 * R) / (2 * Math.max(0.1, R * R - a * a));
    },
    polesAux: (a) => [[0, a, 'ia'], [0, -a, '−ia']],
    note: tex`\(\pi\csc(\pi z)\) 在整数 \(n\) 处的留数是 \((-1)^n\)，天然抽出交错级数！`,
  },
  {
    id: 'basel-z4',
    label: '四次方级数 (1/n⁴)',
    kernelTex: tex`F(z)=\frac{\pi\cot(\pi z)}{z^4}`,
    sumTex: tex`\sum_{n=1}^{\infty}\frac{1}{n^4}=\frac{\pi^4}{90}`,
    hasA: false,
    exact: () => (Math.PI ** 4) / 90,
    term: (n) => (n === 0 ? 0 : 1 / (2 * n ** 4)),
    nonIntRes: () => -(Math.PI ** 4) / 45,
    nonIntDesc: () => tex`原点 \(z=0\) 是五阶极点，\(\Res(F,0)=-\dfrac{\pi^4}{45}\approx${(-(Math.PI ** 4) / 45).toFixed(5)}\)`,
    bound: (N) => {
      const R = N + 0.5;
      return (8 * R * (1 / Math.tanh(Math.PI * R))) / (2 * R ** 4);
    },
    polesAux: () => [[0, 0, '0 (×5)']],
    note: tex`五阶极点的留数直接来自 \(\pi\cot(\pi z)\) 的 \(z^3\) 项系数 \(-\pi^4/45\)，对称除以 2 得 \(\pi^4/90\)。`,
  },
  {
    id: 'alt-basel',
    label: '交错巴塞尔 (η(2))',
    kernelTex: tex`F(z)=\frac{\pi\csc(\pi z)}{z^2}`,
    sumTex: tex`\sum_{n=1}^{\infty}\frac{(-1)^{n-1}}{n^2}=\frac{\pi^2}{12}`,
    hasA: false,
    exact: () => (Math.PI * Math.PI) / 12,
    term: (n) => (n === 0 ? 0 : (Math.abs(n) % 2 === 1 ? 1 : -1) / (2 * n * n)),
    nonIntRes: () => (Math.PI * Math.PI) / 6,
    nonIntDesc: () => tex`原点 \(z=0\) 是三阶极点，\(\Res(F,0)=+\dfrac{\pi^2}{6}\approx${((Math.PI * Math.PI) / 6).toFixed(5)}\)`,
    bound: (N) => {
      const R = N + 0.5;
      return (8 * R) / (2 * R * R);
    },
    polesAux: () => [[0, 0, '0 (×3)']],
    note: tex`\(\pi\csc(\pi z)=\frac{1}{z}+\frac{\pi^2}{6}z+\cdots\) 在原点给出留数 \(+\pi^2/6\)，立即算出交错巴塞尔级数 \(\pi^2/12\)！`,
  },
  {
    id: 'odd-sq',
    label: '奇数平方和 (tan 抽样)',
    kernelTex: tex`F(z)=\frac{\pi\tan(\pi z)}{z^2}`,
    sumTex: tex`\sum_{n=1}^{\infty}\frac{1}{(2n-1)^2}=\frac{\pi^2}{8}`,
    hasA: false,
    halfIntegerPoles: true,
    halfWidth: (N) => N,
    exact: () => (Math.PI * Math.PI) / 8,
    term: (n) => (n === 0 ? 0 : 1 / (2 * (2 * Math.abs(n) - 1) ** 2)),
    nonIntRes: () => Math.PI * Math.PI,
    nonIntDesc: () => tex`原点 \(z=0\) 是一阶极点，\(\Res(F,0)=\pi^2\approx${(Math.PI * Math.PI).toFixed(5)}\)，除以 \(8\) 得 \(\pi^2/8\)`,
    bound: (N) => {
      const R = N;
      return (8 * R * (1 / Math.tanh(Math.PI * R))) / (2 * R * R);
    },
    polesAux: () => [[0, 0, '0 (×1)']],
    note: tex`\(\pi\tan(\pi z)\) 在每个半整数 \(k+\frac12\) 处的留数是 \(-1\)！改用整数半宽正方形 \(R=N\) 避开半整数极点，一口气算出 \(\sum 1/(2n-1)^2=\pi^2/8\)。`,
  },
];

export function evaluateSeriesSum(modeId, N, a = 1.0) {
  const mode = SERIES_MODES.find((m) => m.id === modeId) ?? SERIES_MODES[0];
  const exact = mode.exact(a);
  const partialHistory = [];
  let running = mode.term(0, a);
  for (let k = 1; k <= N; k += 1) {
    running += mode.term(k, a) + mode.term(-k, a);
    partialHistory.push({ k, val: running, err: Math.abs(running - exact) });
  }
  const currentSum = N === 0 ? mode.term(0, a) : partialHistory[partialHistory.length - 1].val;
  const tailErr = Math.abs(currentSum - exact);
  const bound = mode.bound(N, a);
  return { mode, exact, currentSum, tailErr, bound, partialHistory };
}

function mountSeriesSumLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading light-heading">
        <span class="section-index">06 B / 离散留数求和实验室</span>
        <h2 id="series-sum-title">用正方形围道，<span class="underline-orange">一口气算完无穷级数</span></h2>
        <p>乘上 \(\pi\cot(\pi z)\)、\(\pi\csc(\pi z)\) 或 \(\pi\tan(\pi z)\)，整数或半整数网格全部变成一阶极点。当正方形边界趋向无穷大时，整圈积分趋零，无穷级数恰好等于其余奇点留数之和的相反数。</p>
      </div>
      <div class="ss-tabs" role="group" aria-label="选择级数求和内核">
        ${SERIES_MODES.map((m) => `<button type="button" data-ss-mode="${m.id}" aria-pressed="false">${m.label}</button>`).join('')}
      </div>
      <div class="ss-banner">
        <div id="ss-kernel"></div>
        <div id="ss-formula"></div>
      </div>
      <div class="ss-grid">
        <figure class="ss-card">
          <figcaption id="ss-contour-cap">正方形围道 \(\Gamma_N\)（半宽 \(R = N + \tfrac12\)）</figcaption>
          <svg id="ss-contour-svg" viewBox="0 0 360 280" role="img" aria-label="正方形围道包住整数极点与辅助极点"></svg>
        </figure>
        <figure class="ss-card">
          <figcaption>部分和 \(S_N\) 向精确值收敛</figcaption>
          <svg id="ss-chart-svg" viewBox="0 0 360 280" role="img" aria-label="部分和随 N 逼近解析精确值的折线图"></svg>
        </figure>
      </div>
      <div class="ss-controls">
        <label for="ss-n"><span>正方形阶数 \(N\)（包住 \(-N\dots N\)）</span><output id="ss-n-out">4</output>
          <input id="ss-n" type="range" min="1" max="12" step="1" value="4">
        </label>
        <label id="ss-a-wrap" for="ss-a"><span>参数 \(a\)</span><output id="ss-a-out">1.0</output>
          <input id="ss-a" type="range" min="0.4" max="2.5" step="0.1" value="1.0">
        </label>
      </div>
      <p id="ss-note" class="ss-note"></p>
      <div class="ss-readout" aria-live="polite">
        <div><span>当前部分和 \(S_N\)</span><strong id="ss-sum" class="no-math-render"></strong></div>
        <div><span>精确闭合值</span><strong id="ss-exact" class="no-math-render"></strong></div>
        <div><span>截断误差 \(|S_N-S_\infty|\)</span><strong id="ss-err" class="no-math-render"></strong></div>
        <div><span>边界上界 \(\lvert\oint_{\Gamma_N}\rvert/(2\pi)\)</span><strong id="ss-bound" class="no-math-render"></strong></div>
      </div>
      <p id="ss-aux" class="ss-aux"></p>
    </div>`;

  const modeBtns = [...root.querySelectorAll('[data-ss-mode]')];
  const nInput = root.querySelector('#ss-n');
  const aInput = root.querySelector('#ss-a');
  const aWrap = root.querySelector('#ss-a-wrap');
  let modeId = 'cot-quad';
  let N = 4;
  let a = 1.0;

  function render() {
    const res = evaluateSeriesSum(modeId, N, a);
    const { mode } = res;
    root.querySelector('#ss-kernel').textContent = tex`\(${mode.kernelTex}\)`;
    root.querySelector('#ss-formula').textContent = tex`\(${mode.sumTex}\)`;
    root.querySelector('#ss-contour-cap').textContent = mode.halfIntegerPoles
      ? tex`正方形围道 \(\Gamma_N\)（整数半宽 \(R = N\)）`
      : tex`正方形围道 \(\Gamma_N\)（半宽 \(R = N + \tfrac12\)）`;
    root.querySelector('#ss-n-out').textContent = String(N);
    root.querySelector('#ss-a-out').textContent = a.toFixed(1);
    root.querySelector('#ss-note').textContent = mode.note;
    root.querySelector('#ss-aux').textContent = mode.nonIntDesc(a);
    root.querySelector('#ss-sum').textContent = res.currentSum.toFixed(6);
    root.querySelector('#ss-exact').textContent = res.exact.toFixed(6);
    root.querySelector('#ss-err').textContent = res.tailErr < 1e-8 ? res.tailErr.toExponential(2) : res.tailErr.toFixed(6);
    root.querySelector('#ss-bound').textContent = res.bound.toExponential(2);

    // Draw square contour Γ_N
    const R = mode.halfWidth ? mode.halfWidth(N) : N + 0.5;
    const span = Math.max(R + 0.8, mode.hasA ? a + 1.0 : 2.5);
    const cx = 180; const cy = 140;
    const sc = 112 / span;
    const sq = R * sc;
    const intPoles = [];
    if (mode.halfIntegerPoles) {
      for (let k = -N + 1; k <= N; k += 1) {
        const px = cx + (k - 0.5) * sc;
        intPoles.push(`<circle cx="${px.toFixed(1)}" cy="${cy}" r="${N > 7 ? 3 : 4.2}" fill="#f68059"/>`);
      }
    } else {
      for (let k = -N; k <= N; k += 1) {
        if (k === 0 && !mode.hasA) continue;
        const px = cx + k * sc;
        intPoles.push(`<circle cx="${px.toFixed(1)}" cy="${cy}" r="${N > 7 ? 3 : 4.2}" fill="#f68059"/>`);
      }
    }
    const auxPoles = mode.polesAux(a).map(([re, im, lbl]) => {
      const px = cx + re * sc;
      const py = cy - im * sc;
      const isOrigin = re === 0 && im === 0;
      const tx = isOrigin ? px : px + 9;
      const ty = isOrigin ? py + 23 : py + 4;
      const anchor = isOrigin ? 'middle' : 'start';
      const pill = isOrigin ? `<rect x="${px - 26}" y="${py + 10}" width="52" height="17" rx="4" fill="#101820" fill-opacity="0.92"/>` : '';
      return `${pill}<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="#7edacb" stroke="#121923" stroke-width="1.5"/>
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" fill="#bceee4" font-size="11" font-family="SFMono-Regular,monospace">${lbl}</text>`;
    }).join('');
    root.querySelector('#ss-contour-svg').innerHTML = `
      <rect width="360" height="280" fill="#101820" rx="10"/>
      <path d="M18 ${cy}H342M${cx} 14V266" stroke="#4d5f6c" stroke-width="1"/>
      <rect x="${(cx - sq).toFixed(1)}" y="${(cy - sq).toFixed(1)}" width="${(2 * sq).toFixed(1)}" height="${(2 * sq).toFixed(1)}" fill="rgba(246,128,89,0.08)" stroke="#f68059" stroke-width="2.2"/>
      ${intPoles.join('')}
      ${auxPoles}
      <text x="${cx + sq + 5}" y="${cy - sq + 12}" fill="#ffbe9e" font-size="11" font-family="SFMono-Regular,monospace">R=${R.toFixed(1)}</text>`;

    // Draw convergence chart
    const hist = res.partialHistory;
    const minVal = Math.min(...hist.map((h) => h.val), res.exact);
    const maxVal = Math.max(...hist.map((h) => h.val), res.exact);
    const pad = Math.max(0.02, (maxVal - minVal) * 0.16);
    const yLo = minVal - pad;
    const yHi = maxVal + pad;
    const xMap = (k) => (N === 1 ? 185 : 44 + ((k - 1) / (N - 1)) * 296);
    const yMap = (v) => 240 - ((v - yLo) / (yHi - yLo)) * 200;
    const exactY = yMap(res.exact);
    const pathD = hist.map((h, i) => `${i ? 'L' : 'M'}${xMap(h.k).toFixed(1)},${yMap(h.val).toFixed(1)}`).join('');
    const dots = hist.map((h) => `<circle cx="${xMap(h.k).toFixed(1)}" cy="${yMap(h.val).toFixed(1)}" r="3.6" fill="#f68059"/>`).join('');
    root.querySelector('#ss-chart-svg').innerHTML = `
      <rect width="360" height="280" fill="#101820" rx="10"/>
      <line x1="44" y1="${exactY.toFixed(1)}" x2="342" y2="${exactY.toFixed(1)}" stroke="#7edacb" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="48" y="${Math.max(18, exactY - 7).toFixed(1)}" fill="#92ecdc" font-size="11" font-family="SFMono-Regular,monospace">精确值 ${res.exact.toFixed(4)}</text>
      <path d="${pathD}" fill="none" stroke="#f68059" stroke-width="2.4"/>
      ${dots}
      <text x="44" y="264" fill="#9fb0bc" font-size="10.5" font-family="SFMono-Regular,monospace">N=1</text>
      <text x="322" y="264" fill="#9fb0bc" font-size="10.5" font-family="SFMono-Regular,monospace">N=${N}</text>`;
  }

  function selectMode(id) {
    modeId = id;
    const mode = SERIES_MODES.find((m) => m.id === id);
    aWrap.hidden = !mode.hasA;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ssMode === id)));
    render();
  }

  modeBtns.forEach((b) => b.addEventListener('click', () => selectMode(b.dataset.ssMode)));
  nInput.addEventListener('input', () => { N = nInput.valueAsNumber; render(); });
  aInput.addEventListener('input', () => { a = aInput.valueAsNumber; render(); });
  selectMode('cot-quad');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('series-sum-lab');
  if (el) mountSeriesSumLab(el);
}
