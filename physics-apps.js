const tex = String.raw;

export const PHYSICS_TABS = [
  { id: 'laplace', label: '拉普拉斯逆变换 (Bromwich)' },
  { id: 'propagator', label: '量子因果传播子 (±iε)' },
  { id: 'ztrans', label: '数字信号 Z 逆变换' },
  { id: 'kk', label: 'Kramers–Kronig 色散' },
];

function mountPhysicsApps(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading">
        <span class="section-index">05 C / 物理与工程里的留数定理</span>
        <h2 id="physics-apps-title">为什么工程师和物理学家<span class="underline-orange">天天在算留数？</span></h2>
        <p>拉普拉斯逆变换、量子场论传播子、数字滤波器稳定性和光学色散关系——本质上都是「选好围道、挪动极点、读出留数」。</p>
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
        <path d="M${ox + 22} 16V194 A86 89 0 0 1 ${ox + 22} 16" fill="none" stroke="none"/>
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
          <p class="phys-note">这意味着材料的<strong>折射率色散</strong> ${tex`\(\chi_1\)`} 和<strong>吸收谱</strong> ${tex`\(\chi_2\)`} 不是独立的！只要测出全频段吸收，就能靠留数定理算出任意频率下的折射率。</p>
        </div>
        <svg viewBox="0 0 380 210" role="img" aria-label="洛伦兹共振吸收峰及其对应的色散实部曲线">
          <rect width="380" height="210" fill="#101820" rx="10"/>
          <path d="M22 140H358M190 16V194" stroke="#4f606e"/>
          <path d="${Array.from({ length: 120 }, (_, i) => {
            const x = -5 + (i / 119) * 10;
            const im = 1 / (1 + x * x);
            return `${i ? 'L' : 'M'}${(22 + (i / 119) * 336).toFixed(1)},${(140 - im * 98).toFixed(1)}`;
          }).join('')}" fill="none" stroke="#f68059" stroke-width="2.6"/>
          <path d="${Array.from({ length: 120 }, (_, i) => {
            const x = -5 + (i / 119) * 10;
            const re = -x / (1 + x * x);
            return `${i ? 'L' : 'M'}${(22 + (i / 119) * 336).toFixed(1)},${(140 - re * 98).toFixed(1)}`;
          }).join('')}" fill="none" stroke="#7edacb" stroke-width="2.6"/>
          <text x="24" y="28" fill="#ffbe9e" font-size="11.5" font-family="SFMono-Regular,monospace">橙线：吸收 χ₂ = γ/[(ω−ω₀)²+γ²]</text>
          <text x="24" y="46" fill="#92ecdc" font-size="11.5" font-family="SFMono-Regular,monospace">青线：色散 χ₁ = −(ω−ω₀)/[(ω−ω₀)²+γ²]</text>
        </svg>
      </div>`;
  }

  function selectTab(id) {
    tabBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.physTab === id)));
    if (id === 'laplace') renderLaplace();
    else if (id === 'propagator') renderPropagator();
    else if (id === 'ztrans') renderZTrans();
    else renderKK();
  }

  tabBtns.forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.physTab)));
  selectTab('laplace');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('physics-apps');
  if (el) mountPhysicsApps(el);
}
