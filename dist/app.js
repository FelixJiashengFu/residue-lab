const byId = (id) => document.getElementById(id);

// 数学彩蛋：积分像一位挑剔的评委，洛朗级数里只给 −1 次幂亮灯。
const termStories = {
  minus3: { label: '这一项会消失', symbol: '0', text: '∮ a₋₃/(z−z₀)³ dz = 0。负幂再高也一样：转完一圈正负抵消。' },
  minus2: { label: '这一项会消失', symbol: '0', text: '∮ a₋₂/(z−z₀)² dz = 0。它绕了一圈，正负贡献刚好抵消。' },
  minus1: { label: '被圈出来的主角', symbol: 'a₋₁', text: '这一项的绕圈积分是 2πi · a₋₁。因此 Res(f, z₀) = a₋₁。' },
  zero: { label: '常数项也会消失', symbol: '0', text: '∮ a₀ dz = 0。闭合路径回到起点，常数项没有留下净贡献。' },
  plus1: { label: '正幂项也会消失', symbol: '0', text: '∮ a₁(z−z₀) dz = 0。正幂项转一圈同样抵消，只有 −1 次幂留得下来。' }
};

document.querySelectorAll('.series-term').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.series-term').forEach((item) => {
      item.classList.toggle('selected', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    });
    const story = termStories[button.dataset.term];
    byId('term-response').innerHTML = `<div><span class="response-label">${story.label}</span><strong>${story.symbol}</strong></div><p>${story.text}</p>`;
  });
});

const slider = byId('radius-slider');
let labFunc = 'A';
let labDir = 1;
let playing = false;
let playRAF = null;
let playStart = 0;
const LAB_FUNCS = {
  A: {
    center: [190, 155],
    decomp: '1/[z(z−1)] = −1/z + 1/(z−1)',
    note: '两个一阶极点 0 与 1：留数 −1 与 +1。拖大半径把 z=1 圈进来，看总和怎样归零。',
    poles: [
      { label: 'z = 0', res: '−1', re: -1, im: 0, pos: [190, 155], txt: '0', txtXY: [173, 186], dot: 'center' },
      { label: 'z = 1', res: '+1', re: 1, im: 0, pos: [290, 155], txt: '1', txtXY: [287, 185], dot: 'b' }
    ],
    cNone: '圆太小，一个奇点都没圈到。',
    cSome: '奇点 1 站在圈外，再抢眼也暂时没有投票权。',
    cAll: '两个留数一正一负，结伴进入后刚好抵消；圈画得更大，结果反而变成 0。'
  },
  B: {
    center: [190, 155],
    decomp: '1/(z²+1) = (−i/2)/(z−i) + (i/2)/(z+i)',
    note: '共轭极点 ±i 关于实轴对称：留数互为相反数。半径小于 1 时圈内一个极点都没有，大于 1 时两个一起进来——两种情况积分都是 0。',
    poles: [
      { label: 'z = i', res: '−i/2', re: 0, im: -0.5, pos: [190, 55], txt: 'i', txtXY: [202, 52], dot: 'a' },
      { label: 'z = −i', res: '+i/2', re: 0, im: 0.5, pos: [190, 255], txt: '−i', txtXY: [202, 272], dot: 'b' }
    ],
    cNone: '圈内空无一物：±i 都在半径之外，积分自然是 0。',
    cSome: '对称性使两个极点同进同出，只进一边的情形不会发生。',
    cAll: '两个共轭极点一起进来，留数相加为 0——对称性让积分悄悄归零。'
  },
  C: {
    center: [290, 155],
    decomp: 'eᶻ/(z−1)²：z = 1 是二阶极点',
    note: '只有一个二阶极点，而且正好在圆心：半径扫到哪里都无所谓，它永远在圈内，结果恒为 2πi·e。切到顺时针看看它变号。',
    poles: [
      { label: 'z = 1（二阶）', res: 'e', re: Math.E, im: 0, pos: [290, 155], txt: '1', txtXY: [287, 185], dot: 'center' }
    ],
    cNone: '（不会出现：极点即在圆心）',
    cSome: '极点坐在圆心，永远有投票权。',
    cAll: '极点坐在圆心，无论半径多大都在圈内，积分恒为 2πi·e。'
  }
};
function labFmtNum(x) {
  if (Math.abs(x - Math.E) < 1e-9) return 'e';
  if (Math.abs(x + Math.E) < 1e-9) return '−e';
  return String(Math.round(x * 10000) / 10000).replace('-', '−');
}
function labSumStr(list) {
  if (!list.length) return '0';
  return list.map((p) => p.res).join(' + ').replace(/\+ −/g, '− ');
}
function setPoleDot(prefix, pos, inside) {
  const halo = byId(prefix + '-halo');
  const dot = byId(prefix);
  if (!halo || !dot) return;
  halo.setAttribute('cx', String(pos[0])); halo.setAttribute('cy', String(pos[1]));
  halo.setAttribute('opacity', inside ? '.35' : '.12');
  dot.setAttribute('cx', String(pos[0])); dot.setAttribute('cy', String(pos[1]));
  dot.setAttribute('opacity', '1');
}
function hidePoleDot(prefix) {
  const halo = byId(prefix + '-halo');
  const dot = byId(prefix);
  if (halo) halo.setAttribute('opacity', '0');
  if (dot) dot.setAttribute('opacity', '0');
}
function stopPlay() {
  if (!playing) return;
  playing = false;
  if (playRAF) cancelAnimationFrame(playRAF);
  byId('play-btn').textContent = '▶ 播放半径扫描';
}
function playStep(t) {
  if (!playing) return;
  const phase = (t - playStart) / 7000;
  const v = Math.round(90 - 50 * Math.cos(phase * 2 * Math.PI));
  slider.value = String(Math.max(40, Math.min(140, v)));
  updateContour();
  playRAF = requestAnimationFrame(playStep);
}
function updateContour() {
  const F = LAB_FUNCS[labFunc];
  const rPx = Number(slider.value);
  const radius = rPx / 100;
  byId('radius-output').textContent = radius.toFixed(2);
  const circle = byId('contour-circle');
  circle.setAttribute('cx', String(F.center[0])); circle.setAttribute('cy', String(F.center[1]));
  circle.setAttribute('r', String(rPx));
  byId('center-halo').setAttribute('cx', String(F.center[0])); byId('center-halo').setAttribute('cy', String(F.center[1]));
  byId('center-dot').setAttribute('cx', String(F.center[0])); byId('center-dot').setAttribute('cy', String(F.center[1]));
  const rl = byId('radius-label');
  rl.textContent = 'r = ' + radius.toFixed(2);
  rl.setAttribute('x', String(Math.min(F.center[0] + rPx * 0.55, 420)));
  rl.setAttribute('y', String(Math.max(F.center[1] - rPx * 0.8, 35)));
  hidePoleDot('pole-a'); hidePoleDot('pole-one');
  const rows = [byId('pole-zero-row'), byId('pole-one-row')];
  let onLine = false;
  let sumRe = 0, sumIm = 0;
  const insideList = [];
  F.poles.forEach((pole, idx) => {
    const dist = Math.hypot(pole.pos[0] - F.center[0], pole.pos[1] - F.center[1]);
    const isOn = Math.abs(rPx - dist) < 0.5;
    const isIn = rPx > dist;
    if (isOn) onLine = true;
    if (isIn && !isOn) { sumRe += pole.re; sumIm += pole.im; insideList.push(pole); }
    if (pole.dot === 'a') setPoleDot('pole-a', pole.pos, isIn);
    if (pole.dot === 'b') setPoleDot('pole-one', pole.pos, isIn);
    const row = rows[idx];
    if (row) {
      row.style.display = '';
      row.classList.toggle('inside', isIn);
      row.children[1].textContent = pole.label;
      row.children[2].textContent = 'Res = ' + pole.res;
      row.children[3].textContent = isOn ? '线上' : isIn ? '圈内' : '圈外';
    }
    const lab = byId(idx === 0 ? 'pole-a-label' : 'pole-b-label');
    if (lab) { lab.textContent = pole.txt; lab.setAttribute('x', String(pole.txtXY[0])); lab.setAttribute('y', String(pole.txtXY[1])); }
  });
  for (let i = F.poles.length; i < 2; i += 1) {
    if (rows[i]) rows[i].style.display = 'none';
    const lab = byId(i === 0 ? 'pole-a-label' : 'pole-b-label');
    if (lab) lab.textContent = '';
  }
  byId('decomp-line').textContent = F.decomp;
  const dirNote = labDir < 0 ? ' 顺时针绕行，整圈积分变号。' : '';
  if (onLine) {
    // 数学彩蛋：边界上的极点就像坐在门槛上的客人，留数定理不替它安排座位。
    byId('case-title').textContent = '围道穿过奇点';
    byId('case-pill').textContent = '边界警报';
    byId('integral-result').textContent = '未定义';
    byId('integral-result').classList.add('undefined');
    byId('result-detail').textContent = 'f 在路径上有奇点，通常的围道积分不存在';
    byId('lab-comment').innerHTML = '<span>✳ 数学旁白</span> 圈线正好压在奇点上，不能直接套留数定理。先把它移进或移出。' + dirNote;
    return;
  }
  byId('integral-result').classList.remove('undefined');
  const coeffRe = -labDir * sumIm;
  const coeffIm = labDir * sumRe;
  let integralText;
  if (Math.abs(coeffRe) < 1e-9 && Math.abs(coeffIm) < 1e-9) {
    integralText = '0';
  } else if (Math.abs(coeffRe) < 1e-9) {
    const a = Math.abs(coeffIm);
    integralText = (coeffIm < 0 ? '−' : '') + (Math.abs(a - 1) < 1e-9 ? '2πi' : '2πi·' + labFmtNum(a));
  } else {
    integralText = labFmtNum(coeffRe) + ' + ' + labFmtNum(coeffIm) + 'i';
  }
  byId('case-title').textContent = insideList.length === 0 ? '圈内没有奇点' : insideList.length === 1 ? ('只围住 ' + insideList[0].label) : '圈内的奇点一起算';
  byId('case-pill').textContent = insideList.length + ' 个奇点';
  byId('integral-result').textContent = integralText;
  byId('result-detail').textContent = (labDir < 0 ? '顺时针取负：' : '') + '2πi × (' + labSumStr(insideList) + ') = ' + integralText;
  const base = insideList.length === 0 ? F.cNone : insideList.length === F.poles.length ? F.cAll : F.cSome;
  byId('lab-comment').innerHTML = '<span>✳ 数学旁白</span> ' + base + dirNote;
}
document.querySelectorAll('#func-btns .ctrl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    labFunc = btn.dataset.func;
    document.querySelectorAll('#func-btns .ctrl-btn').forEach((b) => b.classList.toggle('active', b === btn));
    byId('func-note').textContent = LAB_FUNCS[labFunc].note;
    stopPlay();
    updateContour();
  });
});
document.querySelectorAll('#dir-btns .ctrl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    labDir = Number(btn.dataset.dir);
    document.querySelectorAll('#dir-btns .ctrl-btn').forEach((b) => b.classList.toggle('active', b === btn));
    updateContour();
  });
});
byId('play-btn').addEventListener('click', () => {
  if (playing) { stopPlay(); return; }
  playing = true;
  playStart = performance.now();
  byId('play-btn').textContent = '⏸ 停止扫描';
  playRAF = requestAnimationFrame(playStep);
});
slider.addEventListener('input', () => { stopPlay(); updateContour(); });
updateContour();

const examples = [
  {
    number: '01', title: '圈住原点，求留数', tag: '一阶极点', question: 'f(z) = 1/[z(z−1)]，求 Res(f, 0)',
    steps: [
      ['认出极点', '分母有一个 z；在 z = 0 是一阶极点。'],
      ['乘回 (z−0)', 'z · f(z) = 1/(z−1)'],
      ['取极限', 'Res(f, 0) = lim(z→0) 1/(z−1) = −1']
    ],
    comments: ['✳ 数学旁白：先认清极点的“阶”，工具才不会拿错。', '✳ 数学旁白：这个 z 被约掉，真正的常数露面了。', '✳ 数学旁白：负号别丢，它会决定整圈积分的方向感。']
  },
  {
    number: '02', title: '分母求导，一步到位', tag: '简单零点', question: 'f(z) = (z+2)/(z²+1)，求 Res(f, i)',
    steps: [
      ['确认条件', 'h(z) = z²+1，h(i) = 0，h′(i) = 2i ≠ 0'],
      ['套用捷径', 'Res(f, i) = g(i)/h′(i) = (i+2)/(2i)'],
      ['化简结果', '(i+2)/(2i) = 1/2 − i']
    ],
    comments: ['✳ 数学旁白：导数不为零，说明分母是“轻轻穿过”零点。', '✳ 数学旁白：g/h′ 是一阶极点的快捷通道。', '✳ 数学旁白：记住 1/i = −i，复数化简就顺了。']
  },
  {
    number: '03', title: '二阶极点，求一次导', tag: '二阶极点', question: 'f(z) = eᶻ/(z−1)²，求 Res(f, 1)',
    steps: [
      ['确认阶数', '(z−1)² 在分母，z = 1 是二阶极点。'],
      ['先消去极点', '(z−1)² f(z) = eᶻ'],
      ['求 m−1 次导', 'Res(f, 1) = [d(eᶻ)/dz]₍z₌₁₎ = e']
    ],
    comments: ['✳ 数学旁白：二阶极点不用慌，它只要求导一次。', '✳ 数学旁白：外壳一脱，里面是最熟悉的 eᶻ。', '✳ 数学旁白：求导抽出 eᶻ 的一次项系数，答案就是 e。']
  },
  {
    number: '04', title: '可去奇点，留数为零', tag: '可去奇点', question: 'f(z) = sin z / z，求 Res(f, 0)',
    steps: [
      ['先看极限', 'lim(z→0) sin z / z = 1，有限存在'],
      ['展开验证', 'sin z / z = 1 − z²/6 + z⁴/120 −···'],
      ['数 −1 次系数', '没有负幂项，a₋₁ = 0，所以 Res(f, 0) = 0']
    ],
    comments: ['✳ 数学旁白：极限存在说明只是“没补点”，本质可修复。', '✳ 数学旁白：展开全是正幂——它其实是整函数（补上后）。', '✳ 数学旁白：函数值在 0 处没定义，不妨碍留数为 0。']
  },
  {
    number: '05', title: '本质奇点，展开数系数', tag: '本质奇点', question: 'f(z) = e^(1/z)，求 Res(f, 0)',
    steps: [
      ['认出本质奇点', 'z→0 时 e^(1/z) 行为疯狂，是本质奇点'],
      ['换元展开', 'e^w = Σ wⁿ/n!，令 w = 1/z'],
      ['写出洛朗级数', 'e^(1/z) = 1 + 1/z + 1/(2z²) + 1/(6z³)+···'],
      ['数 1/z 的系数', 'Res(f, 0) = 1']
    ],
    comments: ['✳ 数学旁白：这里用洛朗展开来算留数。', '✳ 数学旁白：级数里负幂有无穷多项，它是本质奇点的标志。', '✳ 数学旁白：只认准 1/z 那一项的系数 1。', '✳ 数学旁白：留数只由这一项决定。']
  },
  {
    number: '06', title: '双极点，先消再求导', tag: '二阶极点', question: 'f(z) = 1/[z²(z−1)]，求 Res(f, 0)',
    steps: [
      ['确认阶数', 'z² 在分母，z = 0 是二阶极点（m=2）'],
      ['先消去极点', 'φ(z) = z²f(z) = 1/(z−1)'],
      ['求一次导', 'φ′(z) = −1/(z−1)²'],
      ['代入 z = 0', 'Res(f, 0) = φ′(0)/1! = −1']
    ],
    comments: ['✳ 数学旁白：先数分母里该点的重数，再决定求导次数。', '✳ 数学旁白：z² 被消掉后只剩最简单的 1/(z−1)。', '✳ 数学旁白：求导一次，抽出 φ 的一次项系数。', '✳ 数学旁白：顺便验证：Res(f,1)=1，两项和为 0。']
  }
];
let currentExample = 0;
let revealed = 0;
function renderExample() {
  const ex = examples[currentExample];
  byId('example-number').textContent = ex.number;
  byId('example-title').textContent = ex.title;
  byId('example-tag').textContent = ex.tag;
  byId('example-question').textContent = ex.question;
  byId('example-panel').setAttribute('aria-labelledby', `tab-${currentExample + 1}`);
  byId('example-steps').replaceChildren();
  byId('step-counter').textContent = `已揭晓 ${revealed} / ${ex.steps.length} 步`;
  byId('next-step').disabled = revealed >= ex.steps.length;
  byId('next-step').innerHTML = revealed >= ex.steps.length ? '本题完成 ✓' : '揭晓下一步 <span aria-hidden="true">→</span>';
  byId('example-comment').textContent = revealed ? ex.comments[revealed - 1] : '✳ 数学旁白：先自己试 10 秒，再揭晓第一步。';
  ex.steps.slice(0, revealed).forEach(([label, formula], index) => {
    const step = document.createElement('div');
    step.className = 'step';
    const number = document.createElement('span');
    number.className = 'step-num';
    number.textContent = String(index + 1);
    const content = document.createElement('div');
    const caption = document.createElement('p');
    caption.textContent = label;
    const expression = document.createElement('div');
    expression.className = 'step-formula';
    expression.textContent = formula;
    content.append(caption, expression);
    step.append(number, content);
    byId('example-steps').append(step);
  });
}
document.querySelectorAll('.example-tabs button').forEach((button) => {
  button.addEventListener('click', () => {
    currentExample = Number(button.dataset.example);
    revealed = 0;
    document.querySelectorAll('.example-tabs button').forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    renderExample();
  });
  button.addEventListener('keydown', (event) => {
    const tabs = [...document.querySelectorAll('.example-tabs button')];
    const position = tabs.indexOf(button);
    const moves = { ArrowRight: position + 1, ArrowDown: position + 1, ArrowLeft: position - 1, ArrowUp: position - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    // 数学彩蛋：例题标签也绕圈；走到最后一个，再向右就回到第一个。
    const next = tabs[(moves[event.key] + tabs.length) % tabs.length];
    next.click();
    next.focus();
  });
});
byId('next-step').addEventListener('click', () => {
  if (revealed < examples[currentExample].steps.length) revealed += 1;
  renderExample();
});
renderExample();

window.addEventListener('scroll', () => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  byId('reading-progress').style.width = `${maxScroll > 0 ? window.scrollY / maxScroll * 100 : 0}%`;
}, { passive: true });

/* ===== v2 扩充模块 ===== */
const CC = (re, im) => ({ re, im: im || 0 });
const cadd = (a, b) => CC(a.re + b.re, a.im + b.im);
const csub = (a, b) => CC(a.re - b.re, a.im - b.im);
const cmul = (a, b) => CC(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return CC((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
function gcd2(a, b) { let x = Math.abs(a); let y = Math.abs(b); while (y) { const t = x % y; x = y; y = t; } return x || 1; }
function fmtN(x) {
  if (Math.abs(x) < 1e-12) return '0';
  for (const d of [2, 3, 4, 5, 6, 8]) {
    const n = Math.round(x * d);
    if (Math.abs(x - n / d) < 1e-9) {
      const g = gcd2(n, d); const nn = n / g; const dd = d / g;
      if (dd === 1) return String(nn).replace('-', '−');
      return String(nn).replace('-', '−') + '/' + dd;
    }
  }
  return String(Math.round(x * 10000) / 10000).replace('-', '−');
}
function fmtC(c) {
  const hasRe = Math.abs(c.re) >= 1e-12;
  const hasIm = Math.abs(c.im) >= 1e-12;
  if (!hasRe && !hasIm) return '0';
  const imPart = (Math.abs(Math.abs(c.im) - 1) < 1e-12 ? '' : fmtN(Math.abs(c.im))) + 'i';
  if (!hasIm) return fmtN(c.re);
  if (!hasRe) return (c.im < 0 ? '−' : '') + imPart;
  return fmtN(c.re) + (c.im > 0 ? ' + ' : ' − ') + imPart;
}
const fmtPoint = fmtC;

/* --- 留数计算器 --- */
const CALC = {
  p1: {
    poles: [CC(0, 1), CC(0, -1)],
    build(z) {
      const g = CC(z.re + 2, z.im);
      const hp = CC(2 * z.re, 2 * z.im);
      const res = cdiv(g, hp);
      const L = fmtPoint(z);
      return {
        steps: [
          'g(z) = z+2，h(z) = z²+1；h(' + L + ') = 0，h′(' + L + ') = ' + fmtC(hp) + ' ≠ 0 —— 简单零点',
          'Res = g(' + L + ')/h′(' + L + ') = (' + fmtC(g) + ')/(' + fmtC(hp) + ')',
          '化简得 ' + fmtC(res) + '（记住 1/i = −i）'
        ],
        final: 'Res(f, ' + L + ') = <span class="accent">' + fmtC(res) + '</span>'
      };
    }
  },
  p2: {
    poles: [CC(0, 0), CC(1, 0), CC(-2, 0)],
    build(z) {
      const one = CC(1, 0);
      const two = CC(2, 0);
      const hp = cadd(cadd(cmul(csub(z, one), cadd(z, two)), cmul(z, cadd(z, two))), cmul(z, csub(z, one)));
      const res = cdiv(one, hp);
      const L = fmtPoint(z);
      return {
        steps: [
          'f = 1/h，h(z) = z(z−1)(z+2)，h(' + L + ') = 0',
          'h′(' + L + ') = ' + fmtC(hp),
          'Res = 1/h′(' + L + ') = ' + fmtC(res)
        ],
        final: 'Res(f, ' + L + ') = <span class="accent">' + fmtC(res) + '</span>'
      };
    }
  },
  p3: {
    poles: [CC(1, 0)],
    build() {
      return {
        steps: [
          '确认阶数：(z−1)² 在分母，z = 1 是二阶极点（m=2）',
          '先消极点：φ(z) = (z−1)²f(z) = eᶻ',
          '求 m−1 = 1 次导：φ′(z) = eᶻ',
          'Res = φ′(1)/1! = e'
        ],
        final: 'Res(f, 1) = <span class="accent">e ≈ 2.7183</span>'
      };
    }
  },
  p4: {
    poles: [CC(0, 0)],
    build() {
      return {
        steps: [
          'z=0 处函数无定义，但 lim(z→0) sin z / z = 1，极限有限',
          '展开：sin z / z = 1 − z²/6 + z⁴/120 −···，找不到负幂项',
          '补上 z=0 的值 1 后是整函数，a₋₁ = 0'
        ],
        final: 'Res(f, 0) = <span class="accent">0</span>（可去奇点）'
      };
    }
  },
  p5: {
    poles: [CC(0, 0)],
    build() {
      return {
        steps: [
          'z=0 是本质奇点：极点公式失效，只能展开数系数',
          'e^(1/z) = Σ 1/(n!·zⁿ) = 1 + 1/z + 1/(2z²) + 1/(6z³) + ···',
          '数 1/z 的系数：1'
        ],
        final: 'Res(f, 0) = <span class="accent">1</span>（本质奇点）'
      };
    }
  }
};
function renderCalcPole(preset, z) {
  document.querySelectorAll('#calc-poles .pole-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.point === fmtPoint(z));
  });
  const built = preset.build(z);
  const ol = byId('calc-steps');
  ol.replaceChildren();
  built.steps.forEach((s, i) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    n.className = 'cs-n'; n.textContent = String(i + 1);
    const t = document.createElement('span');
    t.className = 'cs-f'; t.textContent = s;
    li.append(n, t);
    ol.append(li);
  });
  const fin = byId('calc-final');
  fin.innerHTML = built.final;
  fin.style.display = 'block';
}
function renderCalc() {
  const preset = CALC[byId('calc-func').value];
  const wrap = byId('calc-poles');
  wrap.replaceChildren();
  preset.poles.forEach((z) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pole-chip';
    b.dataset.point = fmtPoint(z);
    b.textContent = 'z = ' + fmtPoint(z);
    b.addEventListener('click', () => renderCalcPole(preset, z));
    wrap.append(b);
  });
  if (preset.poles.length) renderCalcPole(preset, preset.poles[0]);
}
byId('calc-func').addEventListener('change', renderCalc);
renderCalc();

/* --- 选钥匙决策器 --- */
byId('dec-btn').addEventListener('click', () => {
  const t = byId('dec-type').value;
  const o = byId('dec-order').value;
  const g = byId('dec-goal').value;
  let html;
  if (g === 'inf') html = '目标是无穷远：<strong>用方法 05</strong>。先确认 f 在某个大圆外解析，再取 ∞ 处展开的 1/z 系数的负值。若有限处只有有限个孤立奇点，也可把它们的留数求和再取负。';
  else if (t === 'essential') html = '本质奇点：<strong>用方法 04</strong>，在该点展开成洛朗级数，数 (z−z₀)⁻¹ 的系数。极点公式在这里一律失效。';
  else if (o === 'removable') html = '对于孤立奇点，若 lim (z−z₀)f(z) = 0，则奇点可去且 <strong>Res = 0</strong>。若极限有限但非零，则为一阶极点，极限就是留数。其他情况可从洛朗展开判断奇点类型。';
  else if (o === 'multi') html = '高阶极点：<strong>用方法 03</strong>。先算 φ = (z−z₀)ᵐf(z)，再求 m−1 次导、在 z₀ 取值，除以 (m−1)!。';
  else if (t === 'rational') html = '简单零点捷径：<strong>用方法 02</strong>，Res = g(z₀)/h′(z₀)（先确认 h′(z₀) ≠ 0）。赶时间就选它。';
  else html = '一阶极点：<strong>用方法 01</strong>，乘回 (z−z₀) 再取极限 lim (z−z₀)f(z)。';
  if (g === 'int') html += '<br>确认路径上没有奇点，将路径内部的留数求和。对于简单闭合围道，逆时针乘 2πi，顺时针乘 −2πi；复合路径需先乘各点的绕数。';
  const out = byId('dec-out');
  out.innerHTML = html;
  out.classList.add('show');
});

/* --- 半圆围道 ML 界 --- */
function updateSemi() {
  const R = Number(byId('semi-slider').value) / 10;
  byId('semi-r-out').textContent = R.toFixed(1);
  const bound = Math.PI * R / (R * R - 1);
  byId('semi-bound').textContent = bound.toFixed(3);
  byId('semi-note').textContent = '继续增大 R，上界趋于 0，因此弧段积分也趋于 0。';
}
byId('semi-slider').addEventListener('input', updateSemi);
updateSemi();

/* --- 无穷远总和演示 --- */
const INF_DATA = {
  A: { poles: [['z = 0', CC(-1, 0)], ['z = 1', CC(1, 0)]], inf: CC(0, 0) },
  B: { poles: [['z = i', CC(0.5, -1)], ['z = −i', CC(0.5, 1)]], inf: CC(-1, 0) },
  C: { poles: [['z = i', CC(0, -0.5)], ['z = −i', CC(0, 0.5)]], inf: CC(0, 0) },
  D: { poles: [['z = 0', CC(-0.5, 0)], ['z = 1', CC(1 / 3, 0)], ['z = −2', CC(1 / 6, 0)]], inf: CC(0, 0) },
  E: { poles: [['z = 0', CC(1, 0)]], inf: CC(-1, 0) }
};
function renderInf() {
  const d = INF_DATA[byId('inf-select').value];
  const maxMag = Math.max(0.5, ...d.poles.map((p) => Math.hypot(p[1].re, p[1].im)), Math.hypot(d.inf.re, d.inf.im));
  let sum = CC(0, 0);
  let html = '';
  d.poles.forEach(([label, res]) => {
    sum = cadd(sum, res);
    const w = Math.round(Math.hypot(res.re, res.im) / maxMag * 100);
    html += '<div class="bar-row"><span>' + label + '</span><div class="bar-track"><div class="bar-fill bar-pos" style="width:' + w + '%"></div></div><span class="bar-val">' + fmtC(res) + '</span></div>';
  });
  const wInf = Math.round(Math.hypot(d.inf.re, d.inf.im) / maxMag * 100);
  html += '<div class="bar-row"><span>z = ∞</span><div class="bar-track"><div class="bar-fill bar-inf" style="width:' + wInf + '%"></div></div><span class="bar-val">' + fmtC(d.inf) + '</span></div>';
  byId('inf-bars').innerHTML = html;
  const total = cadd(sum, d.inf);
  byId('inf-sum').innerHTML = '有限和 (' + fmtC(sum) + ') + Res(f,∞) (' + fmtC(d.inf) + ') = <span class="accent">' + fmtC(total) + ' ✓</span>';
}
byId('inf-select').addEventListener('change', renderInf);
renderInf();

/* --- 选择题测验 --- */
const QUIZ = [
  { q: '求 <span class="math-inline">Res(1/(z−i), i)</span>', opts: ['1', 'i', '−i', '0'], a: 0, e: '一阶极点：lim(z→i) (z−i)·1/(z−i) = 1。' },
  { q: '<span class="math-inline">sin z / z</span> 在 z=0 处的留数是？', opts: ['0（可去奇点）', '1', '不存在', '∞'], a: 0, e: '展开 sinz/z = 1 − z²/6 +···，没有负幂，a₋₁=0。可去奇点的留数恒为 0。' },
  { q: '求 <span class="math-inline">Res((z+1)/(z²+4), 2i)</span>', opts: ['1/2 − i/4', '1/2 + i/4', '−i/4', '2'], a: 0, e: '套 g/h′：g(2i)=1+2i，h′(2i)=4i，(1+2i)/(4i) = 1/2 − i/4。' },
  { q: '顺时针 <span class="math-inline">∮<sub>|z|=1</sub> dz/z</span> = ?', opts: ['2πi', '−2πi', '0', '1'], a: 1, e: '逆时针是 2πi，方向反了整体取负。' },
  { q: '<span class="math-inline">e^(1/z)</span> 在 z=0 处的留数是？', opts: ['0', '1', 'e', '不存在'], a: 1, e: '本质奇点要展开：e^(1/z)=1+1/z+1/(2z²)+···，1/z 的系数是 1。' },
  { q: '极点正好落在围道上时，应该怎么办？', opts: ['照样套留数定理', '积分未定义，先把围道移开', '该极点留数记为 0', '积分等于 π'], a: 1, e: 'f 在路径上有奇点，围道积分通常不存在。先移动围道把极点圈进或排出。' },
  { q: '<span class="math-inline">Res(1/(z²+1), ∞)</span> = ?', opts: ['−i/2', 'i/2', '0', '−1'], a: 2, e: '有限留数 −i/2 与 i/2 之和为 0，所以 Res(∞)=−0=0；∞ 处展开也没有 1/z 项。' },
  { q: 'm 阶极点公式 Res = φ⁽ᵐ⁻¹⁾(z₀)/(m−1)! 中，分母是？', opts: ['(m−1)!', 'm!', 'm−1', '恒为 1'], a: 0, e: '除以 (m−1)! 得到 φ 的 (z−z₀)^(m−1) 项系数。再除以 (z−z₀)^m 后，它就是 −1 次项的系数。' }
];
let quizIdx = 0;
let quizScore = 0;
function renderQuiz() {
  const scoreEl = byId('quiz-score');
  const qEl = byId('quiz-q');
  const optsEl = byId('quiz-opts');
  const expEl = byId('quiz-exp');
  const nextBtn = byId('quiz-next');
  const restartBtn = byId('quiz-restart');
  scoreEl.textContent = '得分 ' + quizScore + ' / ' + QUIZ.length;
  optsEl.replaceChildren();
  expEl.classList.remove('show');
  expEl.textContent = '';
  nextBtn.style.display = 'none';
  if (quizIdx >= QUIZ.length) {
    const msg = quizScore >= 7 ? '留数已经拿捏了，可以去刷随机题。' : quizScore >= 5 ? '基本功在，错题对应的公式值得回看速查表。' : '回概念区与工具箱再走一遍，然后重测。';
    qEl.innerHTML = '测验完成！得分 <span class="math-inline">' + quizScore + ' / ' + QUIZ.length + '</span>';
    expEl.textContent = '✳ ' + msg;
    expEl.classList.add('show');
    restartBtn.style.display = '';
    byId('quiz-progress').textContent = QUIZ.length + ' / ' + QUIZ.length + ' · 已完成';
    return;
  }
  restartBtn.style.display = 'none';
  const item = QUIZ[quizIdx];
  qEl.innerHTML = 'Q' + (quizIdx + 1) + ' · ' + item.q;
  byId('quiz-progress').textContent = (quizIdx + 1) + ' / ' + QUIZ.length;
  item.opts.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quiz-opt';
    b.textContent = opt;
    b.addEventListener('click', () => {
      const all = optsEl.querySelectorAll('.quiz-opt');
      all.forEach((x) => { x.disabled = true; });
      all[item.a].classList.add('right');
      if (i === item.a) quizScore += 1;
      else b.classList.add('wrong');
      scoreEl.textContent = '得分 ' + quizScore + ' / ' + QUIZ.length;
      expEl.textContent = (i === item.a ? '✓ 答对。' : '✗ 再想想。') + ' ' + item.e;
      expEl.classList.add('show');
      nextBtn.style.display = '';
      nextBtn.textContent = quizIdx === QUIZ.length - 1 ? '看结果 →' : '下一题 →';
    });
    optsEl.append(b);
  });
}
byId('quiz-next').addEventListener('click', () => { quizIdx += 1; renderQuiz(); });
byId('quiz-restart').addEventListener('click', () => { quizIdx = 0; quizScore = 0; renderQuiz(); });
renderQuiz();

/* --- 随机出题生成器 --- */
const GEN_POINTS = [CC(0, 0), CC(1, 0), CC(-1, 0), CC(2, 0), CC(-2, 0), CC(0, 1), CC(0, -1), CC(0, 2), CC(0, -2), CC(1, 1), CC(-1, -1)];
let genCtx = null;
function genFactor(a) {
  if (a.im === 0) return a.re === 0 ? 'z' : 'z' + (a.re > 0 ? '−' : '+') + fmtN(Math.abs(a.re));
  if (a.re === 0) return a.im > 0 ? 'z−' + (a.im === 1 ? 'i' : fmtN(a.im) + 'i') : 'z+' + (a.im === -1 ? 'i' : fmtN(-a.im) + 'i');
  return 'z−(' + fmtC(a) + ')';
}
function genGStr(b) {
  if (b === 0) return 'z';
  return b > 0 ? 'z+' + b : 'z−' + (-b);
}
function newGen() {
  const first = Math.floor(Math.random() * GEN_POINTS.length);
  const offset = 1 + Math.floor(Math.random() * (GEN_POINTS.length - 1));
  const a = GEN_POINTS[first];
  const c = GEN_POINTS[(first + offset) % GEN_POINTS.length];
  const b = Math.floor(Math.random() * 6) - 2;
  const gA = cadd(a, CC(b, 0));
  const diff = csub(a, c);
  const res = cdiv(gA, diff);
  genCtx = { a, c, b, gA, diff, res };
  byId('gen-q').textContent = 'f(z) = (' + genGStr(b) + ')/[(' + genFactor(a) + ')·(' + genFactor(c) + ')]，求 Res(f, ' + fmtPoint(a) + ')';
  byId('gen-re').value = '';
  byId('gen-im').value = '';
  byId('gen-msg').textContent = '';
  byId('gen-msg').className = 'check-msg';
  byId('gen-solution').classList.remove('show');
  byId('gen-check').disabled = false;
}
function checkGen() {
  if (!genCtx) return;
  const parse = (id) => {
    const v = byId(id).value.trim().replace('−', '-').replace(',', '.').replace('+', '');
    if (v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const re = parse('gen-re');
  const im = parse('gen-im');
  const msg = byId('gen-msg');
  if (re === null || im === null) {
    msg.textContent = '请把实部和虚部都填上数字（纯实数虚部填 0）。';
    msg.className = 'check-msg bad';
    return;
  }
  const ok = Math.abs(re - genCtx.res.re) < 0.02 && Math.abs(im - genCtx.res.im) < 0.02;
  msg.textContent = ok ? '✓ 正确！' : '✗ 还不对，看下方步骤再试（可重新填写后再次检查）。';
  msg.className = 'check-msg ' + (ok ? 'ok' : 'bad');
  const L = fmtPoint(genCtx.a);
  const steps = [
    '分母在 z=' + L + ' 处为简单零点：在 h=(z−a)(z−c) 中，h′(' + L + ') = (' + L + ') − (' + fmtPoint(genCtx.c) + ') = ' + fmtC(genCtx.diff),
    '分子 g(' + L + ') = (' + L + ') + (' + genCtx.b + ') = ' + fmtC(genCtx.gA)
      + (genCtx.gA.re === 0 && genCtx.gA.im === 0 ? '，此点为可去奇点。' : '，此点为一阶极点。'),
    'Res = g(' + L + ')/h′(' + L + ') = (' + fmtC(genCtx.gA) + ')/(' + fmtC(genCtx.diff) + ') = ' + fmtC(genCtx.res)
  ];
  const ol = byId('gen-steps');
  ol.replaceChildren();
  steps.forEach((s, i) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    n.className = 'cs-n'; n.textContent = String(i + 1);
    const t = document.createElement('span');
    t.className = 'cs-f'; t.textContent = s;
    li.append(n, t);
    ol.append(li);
  });
  byId('gen-final').innerHTML = 'Res(f, ' + L + ') = <span class="accent">' + fmtC(genCtx.res) + '</span>';
  byId('gen-solution').classList.add('show');
}
byId('gen-check').addEventListener('click', checkGen);
byId('gen-new').addEventListener('click', newGen);
[byId('gen-re'), byId('gen-im')].forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkGen(); }));
newGen();

/* --- 数值自检钩子（供 render_check selftest 调用） --- */
window.__selftest = function () {
  const p1res = cdiv(CC(2, 1), CC(0, 2));
  const infOK = Object.values(INF_DATA).every((d) => {
    let s = d.inf;
    d.poles.forEach((p) => { s = cadd(s, p[1]); });
    return Math.abs(s.re) < 1e-9 && Math.abs(s.im) < 1e-9;
  });
  const ml = (R) => Math.PI * R / (R * R - 1);
  const mlOK = ml(10) < ml(5) && ml(5) < ml(2);
  const ga = CC(0, 1);
  const gres = cdiv(cadd(ga, CC(1, 0)), csub(ga, CC(2, 0)));
  const genOK = Math.abs(gres.re + 0.2) < 1e-9 && Math.abs(gres.im + 0.6) < 1e-9;
  return {
    p1res: fmtC(p1res), infSumsZero: infOK, mlDecreasing: mlOK, genSampleOK: genOK,
    ok: infOK && mlOK && genOK && Math.abs(p1res.re - 0.5) < 1e-9 && Math.abs(p1res.im + 1) < 1e-9
  };
};
