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
