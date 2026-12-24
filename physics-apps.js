import { C, integrateCurveGL } from './complex-expr.js';

const tex = String.raw;

export const PHYSICS_TABS = [
  { id: 'laplace', label: '拉普拉斯逆变换 (Bromwich)' },
  { id: 'propagator', label: '量子因果传播子 (±iε)' },
  { id: 'ztrans', label: '数字信号 Z 逆变换' },
  { id: 'kk', label: 'Kramers–Kronig 色散' },
  { id: 'nyquist', label: '奈奎斯特稳定性 (控制论)' },
];

/**
 * Exact and numerical Kramers–Kronig Hilbert-transform check for a Lorentzian resonance
 * χ(ω) = 1 / ((ω₀ - ω) - iγ), analytic in the upper half-plane.
 */
export function evaluateKramersKronig(omega, omega0 = 0, gamma = 1.0) {
  const chi2 = (w) => gamma / ((w - omega0) ** 2 + gamma * gamma);
  const exactChi1 = (omega0 - omega) / ((omega - omega0) ** 2 + gamma * gamma);
  const exactChi2 = chi2(omega);
  // Change of variable ω' = ω ± γ tan(t), t ∈ (0, π/2): completely smooth at both endpoints!
  const pvVal = integrateCurveGL(
    (t) => {
      const u = gamma * Math.tan(t);
      const sec2 = 1 / (Math.cos(t) * Math.cos(t));
      const diff = chi2(omega + u) - chi2(omega - u);
      const val = t < 1e-6
        ? (-4 * gamma * (omega - omega0)) / (((omega - omega0) ** 2 + gamma * gamma) ** 2) * gamma
        : (diff / Math.tan(t)) * sec2;
      return C(val / Math.PI, 0);
    },
    () => C(1, 0),
    0, Math.PI / 2 - 1e-7, 24,
  ).re;
  return {
    exactChi1,
    exactChi2,
    pvChi1: pvVal,
    err: Math.abs(pvVal - exactChi1),
  };
}

/**
 * Nyquist stability analysis for open-loop L(s) = K / (s + 1)^3 (P = 0 RHP poles).
 * Critical gain is K = 8 where L(±i√3) = −1.
 */
export function evaluateNyquist(K = 4.0) {
  const evalL = (w) => {
    // (1 + iw)^3 = (1 - 3w^2) + i(3w - w^3)
    const dr = 1 - 3 * w * w;
    const di = 3 * w - w * w * w;
    const d2 = dr * dr + di * di;
    return { re: (K * dr) / d2, im: (-K * di) / d2 };
  };
  const samples = 480;
  let unwrapped = 0;
  let prevAng = null;
  let hitCritical = false;
  const curve = [];
  for (let i = 0; i <= samples; i += 1) {
    // Map φ ∈ (-π/2, π/2) to ω = 1.6 tan(φ) for crisp resolution near resonance √3
    const phi = -Math.PI / 2 + 1e-4 + (i / samples) * (Math.PI - 2e-4);
    const w = 1.6 * Math.tan(phi);
    const L = evalL(w);
    const shiftRe = 1 + L.re;
    const shiftIm = L.im;
    if (Math.hypot(shiftRe, shiftIm) < 0.025) hitCritical = true;
    const ang = Math.atan2(shiftIm, shiftRe);
    if (prevAng !== null) {
      let d = ang - prevAng;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      unwrapped += d;
    }
    prevAng = ang;
    if (Math.abs(w) <= 12) curve.push(L);
  }
  // Along imaginary axis ω: -∞ -> +∞, RHP lies to the right (CW orientation around RHP).
  // Clockwise encirclements of -1 equal -Δarg / (2π) = Z - P.
  const cwEncirclements = hitCritical ? null : (Math.round(-unwrapped / (2 * Math.PI)) || 0);
  const alpha = K ** (1 / 3);
  const rhpReal = -1 + alpha / 2;
  const rhpPoles = hitCritical ? null : (K > 8 ? 2 : 0);
  const impulse = (t) => {
    const c = Math.cos((Math.sqrt(3) * alpha * t) / 2);
    const s = Math.sin((Math.sqrt(3) * alpha * t) / 2);
    return (alpha / 3) * (
      Math.exp((-1 - alpha) * t)
      + Math.exp(rhpReal * t) * (-c + Math.sqrt(3) * s)
    );
  };
  return {
    K,
    curve,
    hitCritical,
    cwEncirclements,
    rhpPoles,
    rhpReal,
    crossingRe: -K / 8,
    stable: !hitCritical && K < 8,
    impulse,
  };
}

function mountPhysicsApps(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading">
        <span class="section-index">05 C / 物理与工程里的留数定理</span>
        <h2 id="physics-apps-title">为什么工程师和物理学家<span class="underline-orange">天天在算留数？</span></h2>
        <p>拉普拉斯逆变换、量子场论传播子、数字滤波器稳定性、光学色散关系与自动控制奈奎斯特判据——本质上都是「选好围道、挪动极点、读出留数与绕数」。</p>
      </div>
      <div class="phys-tabs" role="group" aria-label="选择物理或工程应用">
        ${PHYSICS_TABS.map((t) => `<button type="button" data-phys-tab="${t.id}" aria-pressed="false">${t.label}</button>`).join('')}
      </div>
      <div id="phys-panel" class="phys-panel"></div>
    </div>`;

  const panel = root.querySelector('#phys-panel');
  const tabBtns = [...root.querySelectorAll('[data-phys-tab]')];

  function renderLaplace() {
    panel.innerHTML = `
      <div class="phys-grid">
        <div>
          <h3>阻尼谐振子：Bromwich 围道向左闭合</h3>
          <p>${tex`\(F(s)=\dfrac{\omega_d}{(s+\sigma)^2+\omega_d^2}\)`} 的一对共轭极点位于 ${tex`\(s_\pm=-\sigma\pm i\omega_d\)`}。当 ${tex`\(t>0\)`} 时，${tex`\(e^{st}\)`} 在左半平面衰减，闭合后由两个留数相加直接给出冲激响应 ${tex`\(f(t)=e^{-\sigma t}\sin(\omega_d t)\)`}！</p>
          <div class="phys-controls">
            <label><span>阻尼衰减 ${tex`\(\sigma\)`}</span><output id="lap-s-out">0.6</output><input id="lap-s" type="range" min="0" max="2.0" step="0.1" value="0.6"></label>
            <label><span>角频率 ${tex`\(\omega_d\)`}</span><output id="lap-w-out">3.0</output><input id="lap-w" type="range" min="1.0" max="6.0" step="0.2" value="3.0"></label>
          </div>
          <p class="phys-note" id="lap-note"></p>
        </div>
        <div class="phys-plots">
          <svg id="lap-s-svg" viewBox="0 0 260 210" role="img" aria-label="s 平面上的共轭极点与 Bromwich 竖线"></svg>
          <svg id="lap-t-svg" viewBox="0 0 260 210" role="img" aria-label="留数重构的时域衰减正弦响应"></svg>
        </div>
      </div>`;
    const sIn = panel.querySelector('#lap-s');
    const wIn = panel.querySelector('#lap-w');
    const draw = () => {
      const sigma = sIn.valueAsNumber;
      const w = wIn.valueAsNumber;
      panel.querySelector('#lap-s-out').textContent = sigma.toFixed(1);
      panel.querySelector('#lap-w-out').textContent = w.toFixed(1);
      panel.querySelector('#lap-note').textContent = sigma === 0
        ? 'σ = 0：极点落在虚轴上，系统无阻尼持续等幅振荡。'
        : `σ = ${sigma.toFixed(1)} > 0：极点位于左半平面，留数给出衰减包络 exp(−${sigma.toFixed(1)}t)。`;
      const ox = 185; const oy = 105; const sx = 68; const sy = 14;
      panel.querySelector('#lap-s-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <path d="M12 ${oy}H248M${ox} 12V198" stroke="#4f606e"/>
        <line x1="${ox + 22}" y1="18" x2="${ox + 22}" y2="192" stroke="#7edacb" stroke-width="2.4"/>
        <path d="M${ox + 22} 18 A84 87 0 0 0 ${ox + 22} 192" fill="rgba(126,218,203,0.08)" stroke="#7edacb" stroke-width="1.5" stroke-dasharray="4 3"/>
        <circle cx="${ox - sigma * sx}" cy="${oy - w * sy}" r="5.5" fill="#f68059"/>
        <circle cx="${ox - sigma * sx}" cy="${oy + w * sy}" r="5.5" fill="#f68059"/>
        <text x="14" y="22" fill="#c7d6df" font-size="11" font-family="SFMono-Regular,monospace">s 平面 (左半闭合)</text>`;
      const pts = Array.from({ length: 120 }, (_, i) => {
        const t = (i / 119) * 6.0;
        const y = Math.exp(-sigma * t) * Math.sin(w * t);
        return `${i ? 'L' : 'M'}${(18 + (t / 6) * 226).toFixed(1)},${(105 - y * 76).toFixed(1)}`;
      }).join('');
      panel.querySelector('#lap-t-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <line x1="18" y1="105" x2="244" y2="105" stroke="#4f606e"/>
        <path d="${pts}" fill="none" stroke="#f68059" stroke-width="2.4"/>
        <text x="14" y="22" fill="#c7d6df" font-size="11" font-family="SFMono-Regular,monospace">f(t) = exp(−σt)·sin(ωt)</text>`;
    };
    sIn.addEventListener('input', draw);
    wIn.addEventListener('input', draw);
    draw();
  }

  function renderPropagator() {
    panel.innerHTML = `
      <div class="phys-grid">
        <div>
          <h3>±iε 处方：把实轴极点挪上挪下，决定过去与未来</h3>
          <p>${tex`\[G(t)=\int_{-\infty}^{\infty}\frac{e^{-i\omega t}}{\omega^2-\omega_0^2\pm i\varepsilon}\,\frac{\mathrm d\omega}{2\pi}\]`} 当 ${tex`\(t>0\)`} 时必须往<strong>下半平面</strong>闭合；当 ${tex`\(t<0\)`} 时往<strong>上半平面</strong>闭合。切换处方，看看哪个极点被圈住！</p>
          <div class="phys-pills" role="group" aria-label="选择传播子处方">
            <button type="button" data-prop="ret" aria-pressed="true">推迟 (Retarded)</button>
            <button type="button" data-prop="adv" aria-pressed="false">超前 (Advanced)</button>
            <button type="button" data-prop="fey" aria-pressed="false">费曼 (Feynman)</button>
          </div>
          <p class="phys-note" id="prop-note"></p>
        </div>
        <svg id="prop-svg" viewBox="0 0 380 220" role="img" aria-label="不同 iε 处方下的极点位置"></svg>
      </div>`;
    const btns = [...panel.querySelectorAll('[data-prop]')];
    const draw = (kind) => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.prop === kind)));
      const [yL, yR, msg] = kind === 'ret'
        ? [132, 132, '推迟格林函数：两个极点都在下半平面！t < 0 往上半平面闭合无极点（G = 0，满足因果律）；t > 0 往下闭合得到完整响应。']
        : kind === 'adv'
          ? [88, 88, '超前格林函数：两个极点都在上半平面！只响应 t < 0 的未来影响（时间反演）。']
          : [88, 132, tex`费曼传播子：\(-\omega_0\) 在上半平面，\(+\omega_0\) 在下半平面。\(t>0\) 仅传播正频 \(e^{-i\omega_0 t}\)，\(t<0\) 仅传播负频 \(e^{+i\omega_0 t}\)！`];
      panel.querySelector('#prop-note').textContent = msg;
      panel.querySelector('#prop-svg').innerHTML = `<rect width="380" height="220" fill="#101820" rx="10"/>
        <path d="M22 110H358M190 16V204" stroke="#536574" stroke-width="1.2"/>
        <line x1="22" y1="110" x2="358" y2="110" stroke="#7edacb" stroke-width="2.5"/>
        <circle cx="115" cy="${yL}" r="7" fill="#f68059"/>
        <text x="96" y="${yL > 110 ? yL + 22 : yL - 12}" fill="#ffbe9e" font-size="12" font-family="SFMono-Regular,monospace">−ω₀</text>
        <circle cx="265" cy="${yR}" r="7" fill="#f68059"/>
        <text x="249" y="${yR > 110 ? yR + 22 : yR - 12}" fill="#ffbe9e" font-size="12" font-family="SFMono-Regular,monospace">+ω₀</text>
        <text x="24" y="34" fill="#92ecdc" font-size="12">t &lt; 0 往上半平面闭合</text>
        <text x="24" y="196" fill="#ffbe9e" font-size="12">t &gt; 0 往下半平面闭合</text>`;
    };
    btns.forEach((b) => b.addEventListener('click', () => draw(b.dataset.prop)));
    draw('ret');
  }

  function renderZTrans() {
    panel.innerHTML = `
      <div class="phys-grid">
        <div>
          <h3>Z 逆变换：单位圆决定数字滤波器是否发散</h3>
          <p>${tex`\(X(z)=\dfrac{z}{z-p}\)`}，反变换 ${tex`\(x[n]=\dfrac{1}{2\pi i}\oint_C X(z)z^{n-1}\,\mathrm dz=\Res(X(z)z^{n-1},p)=p^n\)`}。拖动极点 ${tex`\(p\)`} 跨过单位圆，直观看到稳定性判据 <strong>|p| &lt; 1</strong>！</p>
          <div class="phys-controls">
            <label><span>实极点位置 ${tex`\(p\)`}</span><output id="z-p-out">0.70</output><input id="z-p" type="range" min="-1.25" max="1.25" step="0.05" value="0.70"></label>
          </div>
          <p class="phys-note" id="z-note"></p>
        </div>
        <div class="phys-plots">
          <svg id="z-pole-svg" viewBox="0 0 260 210" role="img" aria-label="z 平面单位圆与极点 p"></svg>
          <svg id="z-seq-svg" viewBox="0 0 260 210" role="img" aria-label="序列 x[n] = p^n 随 n 的变化"></svg>
        </div>
      </div>`;
    const pIn = panel.querySelector('#z-p');
    const draw = () => {
      const pVal = pIn.valueAsNumber;
      panel.querySelector('#z-p-out').textContent = pVal.toFixed(2);
      const stable = Math.abs(pVal) < 1;
      const border = Math.abs(Math.abs(pVal) - 1) < 1e-6;
      panel.querySelector('#z-note').textContent = border
        ? '|p| = 1：临界稳定，等幅振荡（或常值）。'
        : stable
          ? `|p| = ${Math.abs(pVal).toFixed(2)} < 1：极点在单位圆内，留数幂 pⁿ 指数衰减，系统稳定！`
          : `|p| = ${Math.abs(pVal).toFixed(2)} > 1：极点跑出单位圆，系统发散失稳！`;
      const cx = 130; const cy = 105; const sc = 65;
      panel.querySelector('#z-pole-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <path d="M12 ${cy}H248M${cx} 12V198" stroke="#4f606e"/>
        <circle cx="${cx}" cy="${cy}" r="${sc}" fill="rgba(126,218,203,0.1)" stroke="#7edacb" stroke-width="2.2"/>
        <circle cx="${cx + pVal * sc}" cy="${cy}" r="6" fill="${stable ? '#7edacb' : '#f68059'}"/>
        <text x="14" y="22" fill="#c7d6df" font-size="11" font-family="SFMono-Regular,monospace">z 平面 · 单位圆</text>`;
      const maxH = Math.max(1.2, Math.abs(pVal) ** 10);
      const stems = Array.from({ length: 12 }, (_, n) => {
        const y = pVal ** n;
        const px = 22 + n * 19.5;
        const py = 112 - (y / maxH) * 78;
        return `<line x1="${px}" y1="112" x2="${px}" y2="${py.toFixed(1)}" stroke="${stable ? '#7edacb' : '#f68059'}" stroke-width="2.5"/>
          <circle cx="${px}" cy="${py.toFixed(1)}" r="3.5" fill="${stable ? '#7edacb' : '#f68059'}"/>`;
      }).join('');
      panel.querySelector('#z-seq-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <line x1="14" y1="112" x2="246" y2="112" stroke="#4f606e"/>
        ${stems}
        <text x="14" y="22" fill="#c7d6df" font-size="11" font-family="SFMono-Regular,monospace">x[n] = pⁿ</text>`;
    };
    pIn.addEventListener('input', draw);
    draw();
  }

  function renderKK() {
    panel.innerHTML = `
      <div class="phys-grid">
        <div>
          <h3>Kramers–Kronig 色散关系：实部与虚部互锁</h3>
          <p>若复响应函数 ${tex`\(\chi(\omega)=\chi_1(\omega)+i\chi_2(\omega)\)`} 在上半平面解析且无穷远衰减，沿上半圆加凹口小弧绕过实轴 ${tex`\(\omega\)`}，柯西主值与半留数立即给出：</p>
          <div class="phys-eq">${tex`\[\chi_1(\omega)=\frac{1}{\pi}\operatorname{PV}\int_{-\infty}^{\infty}\frac{\chi_2(\omega')}{\omega'-\omega}\,\mathrm d\omega'\]`}</div>
          <div class="phys-controls">
            <label><span>探测频率 ${tex`\(\omega\)`}</span><output id="kk-w-out">-1.0</output><input id="kk-w" type="range" min="-4.0" max="4.0" step="0.2" value="-1.0"></label>
            <label><span>阻尼展宽 ${tex`\(\gamma\)`}</span><output id="kk-g-out">1.0</output><input id="kk-g" type="range" min="0.4" max="2.2" step="0.1" value="1.0"></label>
          </div>
          <p class="phys-note no-math-render" id="kk-readout"></p>
        </div>
        <svg id="kk-svg" viewBox="0 0 380 230" role="img" aria-label="洛伦兹共振吸收峰及其对应的色散实部曲线"></svg>
      </div>`;
    const wIn = panel.querySelector('#kk-w');
    const gIn = panel.querySelector('#kk-g');
    const draw = () => {
      const w = wIn.valueAsNumber;
      const g = gIn.valueAsNumber;
      panel.querySelector('#kk-w-out').textContent = w.toFixed(1);
      panel.querySelector('#kk-g-out').textContent = g.toFixed(1);
      const res = evaluateKramersKronig(w, 0, g);
      panel.querySelector('#kk-readout').textContent = `在 ω = ${w.toFixed(1)}：解析色散 χ₁ = ${res.exactChi1.toFixed(5)}，直接对吸收谱 χ₂ 做柯西主值积分算得 ${res.pvChi1.toFixed(5)}（误差 ${res.err < 1e-10 ? '< 1e−10' : res.err.toExponential(2)} ✓）`;
      const xMap = (x) => 22 + ((x + 5) / 10) * 336;
      const scaleY = 74 * g;
      const baseY = 148;
      const imPath = Array.from({ length: 140 }, (_, i) => {
        const x = -5 + (i / 139) * 10;
        const im = g / (x * x + g * g);
        return `${i ? 'L' : 'M'}${xMap(x).toFixed(1)},${(baseY - im * scaleY).toFixed(1)}`;
      }).join('');
      const rePath = Array.from({ length: 140 }, (_, i) => {
        const x = -5 + (i / 139) * 10;
        const re = -x / (x * x + g * g);
        return `${i ? 'L' : 'M'}${xMap(x).toFixed(1)},${(baseY - re * scaleY).toFixed(1)}`;
      }).join('');
      const px = xMap(w);
      panel.querySelector('#kk-svg').innerHTML = `<rect width="380" height="230" fill="#101820" rx="10"/>
        <path d="M22 ${baseY}H358M190 16V214" stroke="#4f606e"/>
        <line x1="${px.toFixed(1)}" y1="22" x2="${px.toFixed(1)}" y2="210" stroke="#a58cff" stroke-dasharray="4 3" stroke-width="1.4"/>
        <path d="${imPath}" fill="none" stroke="#f68059" stroke-width="2.6"/>
        <path d="${rePath}" fill="none" stroke="#7edacb" stroke-width="2.6"/>
        <circle cx="${px.toFixed(1)}" cy="${(baseY - res.exactChi1 * scaleY).toFixed(1)}" r="5" fill="#7edacb" stroke="#101820" stroke-width="1.6"/>
        <circle cx="${px.toFixed(1)}" cy="${(baseY - res.exactChi2 * scaleY).toFixed(1)}" r="5" fill="#f68059" stroke="#101820" stroke-width="1.6"/>
        <text x="24" y="26" fill="#ffbe9e" font-size="11" font-family="SFMono-Regular,monospace">橙线：吸收 χ₂ = γ/(ω²+γ²)</text>
        <text x="24" y="42" fill="#92ecdc" font-size="11" font-family="SFMono-Regular,monospace">青线：色散 χ₁ = −ω/(ω²+γ²)</text>`;
    };
    wIn.addEventListener('input', draw);
    gIn.addEventListener('input', draw);
    draw();
  }

  function renderNyquist() {
    panel.innerHTML = `
      <div class="phys-grid">
        <div>
          <h3>奈奎斯特稳定性判据：用辐角原理判断闭环是否发散</h3>
          <p>对三阶开环系统 ${tex`\(L(s)=\dfrac{K}{(s+1)^3}\)`}（右半平面开环极点 ${tex`\(P=0\)`}），闭环特征方程为 ${tex`\(1+L(s)=0\)`}。由辐角原理，奈奎斯特曲线 ${tex`\(L(i\omega)\)`} 顺时针绕临界点 <strong>−1</strong> 的圈数 ${tex`\(N\)`} 等于不稳定闭环极点数 ${tex`\(Z\)`}！</p>
          <div class="phys-controls">
            <label><span>反馈增益 ${tex`\(K\)`}（临界阈值 ${tex`\(K=8\)`}）</span><output id="nyq-k-out">4.0</output><input id="nyq-k" type="range" min="1.0" max="14.0" step="0.5" value="4.0"></label>
          </div>
          <p class="phys-note no-math-render" id="nyq-note"></p>
        </div>
        <div class="phys-plots">
          <svg id="nyq-l-svg" viewBox="0 0 260 210" role="img" aria-label="奈奎斯特曲线 L(iω) 与临界点 -1"></svg>
          <svg id="nyq-t-svg" viewBox="0 0 260 210" role="img" aria-label="闭环系统时域冲激响应"></svg>
        </div>
      </div>`;
    const kIn = panel.querySelector('#nyq-k');
    const draw = () => {
      const K = kIn.valueAsNumber;
      panel.querySelector('#nyq-k-out').textContent = K.toFixed(1);
      const res = evaluateNyquist(K);
      panel.querySelector('#nyq-note').textContent = res.hitCritical
        ? `K = ${K.toFixed(1)}：奈奎斯特曲线恰好压过临界点 −1（实轴截距 −K/8 = ${res.crossingRe.toFixed(2)}），闭环极点落在虚轴 ±i√3，系统临界振荡！`
        : res.stable
          ? `K = ${K.toFixed(1)} < 8：实轴截距 −K/8 = ${res.crossingRe.toFixed(2)} > −1，绕 −1 圈数 N = 0 ⇒ 右半平面极点 Z = 0，闭环稳定！`
          : `K = ${K.toFixed(1)} > 8：实轴截距 −K/8 = ${res.crossingRe.toFixed(2)} < −1，曲线顺时针绕 −1 两圈（N = ${res.cwEncirclements} ⇒ Z = 2 个右半平面极点），系统失稳发散！`;

      // Draw Nyquist curve L(iω) around critical point (-1, 0) using true SVG clipping (never fake border clamping!)
      const ox = 132; const oy = 116; const sc = 56;
      const toX = (re) => ox + re * sc;
      const toY = (im) => oy - im * sc;
      const pathD = res.curve.map((pt, i) => `${i ? 'L' : 'M'}${toX(pt.re).toFixed(1)},${toY(pt.im).toFixed(1)}`).join('');
      const critX = ox - sc;
      panel.querySelector('#nyq-l-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <defs><clipPath id="nyq-clip"><rect x="6" y="30" width="248" height="174" rx="4"/></clipPath></defs>
        <g clip-path="url(#nyq-clip)">
          <path d="M10 ${oy}H250M${ox} 30V200" stroke="#4f606e"/>
          <circle cx="${ox}" cy="${oy}" r="${sc}" fill="none" stroke="#2c3c4a" stroke-dasharray="3 3"/>
          <path d="${pathD}" fill="none" stroke="${res.stable ? '#7edacb' : '#f68059'}" stroke-width="2.4"/>
          <path d="M${critX - 5} ${oy - 5}L${critX + 5} ${oy + 5}M${critX - 5} ${oy + 5}L${critX + 5} ${oy - 5}" stroke="#ffbf52" stroke-width="2.5"/>
          <text x="${critX - 10}" y="${oy - 11}" fill="#ffe09e" font-size="11" font-family="SFMono-Regular,monospace">−1</text>
        </g>
        <rect x="0" y="0" width="260" height="28" rx="8" fill="#101820"/>
        <text x="12" y="20" fill="#d7e4ec" font-size="11" font-family="SFMono-Regular,monospace">奈奎斯特图 · N = ${res.cwEncirclements ?? '临界'}</text>`;

      // Closed-loop impulse response h(t)
      const ts = Array.from({ length: 120 }, (_, i) => (i / 119) * 9.0);
      const ys = ts.map((t) => res.impulse(t));
      const maxY = Math.max(1.2, ...ys.map(Math.abs));
      const tPath = ts.map((t, i) => `${i ? 'L' : 'M'}${(16 + (t / 9) * 228).toFixed(1)},${(112 - (ys[i] / maxY) * 76).toFixed(1)}`).join('');
      panel.querySelector('#nyq-t-svg').innerHTML = `<rect width="260" height="210" fill="#101820" rx="8"/>
        <line x1="16" y1="112" x2="244" y2="112" stroke="#4f606e"/>
        <path d="${tPath}" fill="none" stroke="${res.stable ? '#7edacb' : '#f68059'}" stroke-width="2.3"/>
        <text x="12" y="22" fill="#c7d6df" font-size="10.5" font-family="SFMono-Regular,monospace">闭环冲激响应 h(t) · ${res.stable ? '稳定衰减' : res.hitCritical ? '等幅振荡' : '指数发散'}</text>`;
    };
    kIn.addEventListener('input', draw);
    draw();
  }

  function selectTab(id) {
    tabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.physTab === id)));
    if (id === 'laplace') renderLaplace();
    else if (id === 'propagator') renderPropagator();
    else if (id === 'ztrans') renderZTrans();
    else if (id === 'kk') renderKK();
    else renderNyquist();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.physTab)));
  selectTab('laplace');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('physics-apps');
  if (el) mountPhysicsApps(el);
}
