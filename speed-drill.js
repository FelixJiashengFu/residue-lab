const tex = String.raw;

const BLITZ_STORAGE_KEY = 'residue-lab:blitz-best';

export const BLITZ_POOL = [
  { q: tex`\(f(z)=\frac{\sin z}{z}\) 在 \(z=0\) 处属于？`, opts: ['可去奇点', '一阶极点', '二阶极点', '本质奇点'], a: 0, why: '极限为 1，没有负幂项，属于可去奇点。' },
  { q: tex`\(f(z)=e^{1/z}\) 在 \(z=0\) 处属于？`, opts: ['可去奇点', '一阶极点', '二阶极点', '本质奇点'], a: 3, why: '含无穷多个负幂项，是本质奇点，留数为 1。' },
  { q: tex`\(f(z)=\frac{z^2-1}{(z-1)^3}\) 在 \(z=1\) 处的真实阶数为？`, opts: ['可去奇点', '一阶极点', '二阶极点', '三阶极点'], a: 2, why: '分子约去一个 (z−1)，剩下二阶极点。' },
  { q: tex`\(f(z)=\frac{1-\cos z}{z^3}\) 在 \(z=0\) 处的真实阶数为？`, opts: ['可去奇点', '一阶极点', '二阶极点', '三阶极点'], a: 1, why: '1−cos z 从 z²/2 起步，除以 z³ 后最低幂是 z⁻¹。' },
  { q: tex`\(f(z)=\frac{1}{z^4}\) 在 \(z=0\) 处的留数是？`, opts: ['0', '1', '−1', '1/24'], a: 0, why: '纯负幂没有 z⁻¹ 项，所以留数为 0！' },
  { q: tex`沿 \(|z|=1\) 顺时针积分 \(\oint\frac{3}{z}\,\mathrm dz\) 等于？`, opts: [tex`\(6\pi i\)`, tex`\(-6\pi i\)`, tex`\(3\pi i\)`, '0'], a: 1, why: '顺时针乘 −1，−2πi × 3 = −6πi。' },
  { q: tex`极点 \(z=1+i\) 相对于圆 \(|z|=1\) 的位置是？`, opts: ['圆内', '圆周上', '圆外', '不确定'], a: 2, why: '|1+i| = √2 ≈ 1.414 > 1，在圆外。' },
  { q: tex`极点 \(z=\frac35+\frac45i\) 相对于圆 \(|z|=1\) 的位置是？`, opts: ['圆内', '圆周上', '圆外', '可去奇点'], a: 1, why: '距离平方 (3/5)² + (4/5)² = 25/25 = 1，恰在圆周上！' },
  { q: tex`若 \(\sum_{k}\Res(f,z_k)=2\)，且有限处仅这些奇点，则 \(\Res(f,\infty)\) 为？`, opts: ['2', '−2', '0', '1/2'], a: 1, why: '全留数和为零，故无穷远留数是有限之和的相反数。' },
  { q: tex`\(f(z)=\frac{1}{z^2+1}\) 在 \(z=i\) 处的留数是？`, opts: [tex`\(\frac{i}{2}\)`, tex`\(-\frac{i}{2}\)`, '1/2', '−1/2'], a: 1, why: 'g/h′ = 1/(2i) = −i/2。' },
  { q: tex`\(f(z)=\frac{\sin z}{z^2}\) 在 \(z=0\) 处的留数是？`, opts: ['0', '1', '−1', '1/6'], a: 1, why: '展开为 1/z − z/6 + …，z⁻¹ 系数为 1。' },
  { q: tex`逆时针绕 \(0\) 走两圈，\(\oint_C\frac{\mathrm dz}{z}=\)？`, opts: [tex`\(2\pi i\)`, tex`\(4\pi i\)`, tex`\(-4\pi i\)`, '0'], a: 1, why: '绕数为 +2，2πi × 2 = 4πi。' },
  { q: tex`\(f(z)=\frac{e^z}{z^2}\) 在 \(z=0\) 处的留数是？`, opts: ['0', '1', 'e', '1/2'], a: 1, why: '(1 + z + z²/2 + …)/z² 中 z⁻¹ 系数为 1。' },
  { q: tex`\(f(z)=\frac{z-2}{z(z-2)^2}\) 在 \(z=2\) 处的真实阶数是？`, opts: ['可去奇点', '一阶极点', '二阶极点', '三阶极点'], a: 1, why: '分子约去一个 (z−2)，仅剩一阶极点。' },
  { q: tex`\(\operatorname{Res}\!\left(\frac{1}{z(z-1)},\infty\right)\) 等于？`, opts: ['0', '1', '−1', '2'], a: 0, why: '展开从 z⁻² 起步，没有 z⁻¹ 项，故为 0。' },
  { q: tex`\(f(z)=\frac{\cos z}{z}\) 在 \(z=0\) 处的留数是？`, opts: ['0', '1', '−1', '−1/2'], a: 1, why: 'cos 0 = 1，直接是一阶极点留数 1。' },
  { q: tex`在波利亚矢量场 \(\mathbf V=\overline{f(z)}\) 中，\(\oint f(z)\,\mathrm dz\) 的虚部对应什么物理量？`, opts: ['沿圈环量', '穿过边界的向外净通量', '矢量场散度的平方', '速度模长最大值'], a: 1, why: 'Re ∮f dz 是切向环量，Im ∮f dz 是法向向外通量。' },
  { q: tex`为什么二阶极点 \(1/z^2\) 对应的波利亚流场总通量和总环量都为 \(0\)？`, opts: ['函数在原点解析', '它是偶极子，喷出的流线全部兜回原点', '它在圆周上恒为零', '它的积分路径必须顺时针'], a: 1, why: '偶极流场进出严格对称抵消，所以 Res(1/z², 0) = 0。' },
  { q: tex`沿单位圆绕原点逆时针走满 \(1\) 圈（\(2\pi\)），\(w=\sqrt{z}\) 会发生什么？`, opts: ['回到起点同一叶', '滑入第 2 叶，函数值变号', '模长翻倍', '进入无穷远'], a: 1, why: '√z 是 2 叶黎曼曲面，走 2π 相位乘 −1，走满 4π 才闭合。' },
  { q: tex`对数曲面 \(w=\ln z\) 沿单位圆逆时针每多绕原点 \(1\) 圈，\(w\) 的值增加多少？`, opts: ['0', tex`\(i\pi\)`, tex`\(2\pi i\)`, '1'], a: 2, why: '每绕一圈辐角增加 2π，即 Δ(ln z) = 2πi，直接对应 ∮dz/z = 2πi。' },
  { q: tex`狗骨头围道同时包住 \(w=\sqrt{z^2-1}\) 的两个分支点 \(\pm 1\)，绕一圈后函数值会？`, opts: ['乘 −1 换叶', '乘 (−1)(−1)=+1 留在同一叶', '发散到无穷', '变成纯虚数'], a: 1, why: '绕两个平方根分支点各变号一次，负负得正，因此在外部区域单值！' },
  { q: tex`函数 \(\pi\csc(\pi z)\) 在整数极点 \(z=n\) 处的留数是？`, opts: ['1', tex`\((-1)^n\)`, '−1', tex`\(\pi\)`], a: 1, why: 'cos(nπ) = (−1)ⁿ，因此 π csc(πz) 天然用来抽取交错级数！' },
  { q: tex`用楔形围道计算 \(\int_0^\infty \frac{\mathrm dx}{1+x^5}\)，扇区张角应选多少才恰包住 1 个极点？`, opts: [tex`\(\pi/5\)`, tex`\(2\pi/5\)`, tex`\(\pi/2\)`, tex`\(\pi\)`], a: 1, why: 'z⁵ 在旋转 2π/5 后保持不变，且扇区内部恰含唯一极点 e^{iπ/5}。' },
  { q: tex`已知开环传递函数在右半平面无极点（\(P=0\)），奈奎斯特曲线顺时针绕 \(-1\) 两圈，闭环系统会？`, opts: ['稳定衰减', '存在 2 个右半平面不稳定极点而发散', '临界等幅振荡', '零点全在原点'], a: 1, why: '由辐角原理 Z = N + P = 2 + 0 = 2，右半平面极点导致指数发散。' },
];

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function readBest() {
  try { return Number(localStorage.getItem(BLITZ_STORAGE_KEY)) || 0; } catch { return 0; }
}
function saveBest(score) {
  try { localStorage.setItem(BLITZ_STORAGE_KEY, String(score)); } catch { /* ignore */ }
}

function mountBlitzDrill(root) {
  root.innerHTML = `
    <div class="blitz-shell">
      <div class="blitz-head">
        <div>
          <span class="tiny-label">RAPID BLITZ · 闪电判阶与直觉连击</span>
          <h3>8 题快问快答，练出「一眼看出留数」的手感</h3>
        </div>
        <div class="blitz-stats no-math-render">
          <span>连击 <strong id="blitz-streak">0</strong></span>
          <span>得分 <strong id="blitz-score">0 / 8</strong></span>
          <span>最高 <strong id="blitz-best">${readBest()}</strong></span>
        </div>
      </div>
      <div id="blitz-stage">
        <p id="blitz-q" class="blitz-q" aria-live="polite"></p>
        <div id="blitz-opts" class="blitz-opts"></div>
        <p id="blitz-exp" class="blitz-exp" role="status"></p>
        <div class="blitz-actions">
          <button type="button" id="blitz-next" class="button button-dark" hidden>下一题 →</button>
          <button type="button" id="blitz-start" class="button button-primary">换一组重开 ↻</button>
          <span class="blitz-hint">提示：作答时可按数字键 1–4</span>
        </div>
      </div>
    </div>`;

  let deck = [];
  let idx = 0;
  let score = 0;
  let streak = 0;
  let answered = false;
  let best = readBest();

  const qEl = root.querySelector('#blitz-q');
  const optsEl = root.querySelector('#blitz-opts');
  const expEl = root.querySelector('#blitz-exp');
  const nextBtn = root.querySelector('#blitz-next');
  const startBtn = root.querySelector('#blitz-start');

  function updateHud() {
    root.querySelector('#blitz-streak').textContent = String(streak);
    root.querySelector('#blitz-score').textContent = `${score} / ${deck.length}`;
    root.querySelector('#blitz-best').textContent = String(best);
  }

  function showCard() {
    answered = false;
    nextBtn.hidden = true;
    expEl.textContent = '';
    expEl.dataset.state = '';
    if (idx >= deck.length) {
      qEl.textContent = `本组结束！得分 ${score} / ${deck.length}${score === deck.length ? '，满分通关！' : '，再来一组刷新最高分。'}`;
      optsEl.replaceChildren();
      return;
    }
    const card = deck[idx];
    qEl.textContent = `（${idx + 1}/${deck.length}）` + card.q;
    optsEl.replaceChildren(...card.opts.map((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'blitz-opt';
      const badge = document.createElement('span');
      badge.className = 'blitz-key';
      badge.textContent = String(i + 1);
      const body = document.createElement('span');
      body.textContent = opt;
      btn.append(badge, body);
      btn.addEventListener('click', () => choose(i, btn));
      return btn;
    }));
  }

  function choose(choice, button) {
    if (answered || idx >= deck.length) return;
    answered = true;
    const card = deck[idx];
    const ok = choice === card.a;
    if (ok) {
      score += 1;
      streak += 1;
      if (score > best) { best = score; saveBest(best); }
      button.dataset.state = 'right';
      expEl.textContent = '✓ ' + card.why;
      expEl.dataset.state = 'right';
    } else {
      streak = 0;
      button.dataset.state = 'wrong';
      optsEl.children[card.a].dataset.state = 'right';
      expEl.textContent = '✗ ' + card.why;
      expEl.dataset.state = 'wrong';
    }
    [...optsEl.children].forEach((b) => { b.disabled = true; });
    updateHud();
    nextBtn.hidden = false;
    nextBtn.textContent = idx + 1 >= deck.length ? '查看成绩 →' : '下一题 →';
  }

  function start() {
    deck = shuffle(BLITZ_POOL).slice(0, 8);
    idx = 0;
    score = 0;
    streak = 0;
    updateHud();
    showCard();
  }

  nextBtn.addEventListener('click', () => { idx += 1; showCard(); });
  startBtn.addEventListener('click', start);

  root.addEventListener('keydown', (event) => {
    if (!['1', '2', '3', '4'].includes(event.key) || answered) return;
    if (event.target.closest('input,textarea,select')) return;
    const btn = optsEl.children[Number(event.key) - 1];
    if (btn && !btn.disabled) btn.click();
  });

  start();
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('blitz-drill');
  if (el) mountBlitzDrill(el);
}
