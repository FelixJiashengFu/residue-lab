const byId = (id) => document.getElementById(id);

const inlineTex = (expression) => String.raw`\(${expression}\)`;

const termStories = {
  minus3: { label: '这一项会消失', symbol: '0', text: String.raw`\(\oint \frac{a_{-3}}{(z-z_0)^3}\,\mathrm{d}z=0\)。负幂再高也一样，转完一圈正负抵消。` },
  minus2: { label: '这一项会消失', symbol: '0', text: String.raw`\(\oint \frac{a_{-2}}{(z-z_0)^2}\,\mathrm{d}z=0\)。它绕了一圈，正负贡献刚好抵消。` },
  minus1: { label: '被圈出来的主角', symbol: 'a_{-1}', text: String.raw`这一项的绕圈积分是 \(2\pi i\,a_{-1}\)。因此 \(\operatorname{Res}(f,z_0)=a_{-1}\)。` },
  zero: { label: '常数项也会消失', symbol: '0', text: String.raw`\(\oint a_0\,\mathrm{d}z=0\)。闭合路径回到起点，常数项没有留下净贡献。` },
  plus1: { label: '正幂项也会消失', symbol: '0', text: String.raw`\(\oint a_1(z-z_0)\,\mathrm{d}z=0\)。正幂项转一圈同样抵消，只有 \(-1\) 次幂留得下来。` }
};

document.querySelectorAll('.series-term').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.series-term').forEach((item) => {
      item.classList.toggle('selected', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    });
    const story = termStories[button.dataset.term];
    byId('term-response').innerHTML = `<div><span class="response-label">${story.label}</span><strong>${inlineTex(story.symbol)}</strong></div><p>${story.text}</p>`;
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
    decomp: String.raw`\(\frac{1}{z(z-1)}=-\frac1z+\frac{1}{z-1}\)`,
    note: String.raw`两个一阶极点 \(0\) 与 \(1\) 的留数分别为 \(-1\) 与 \(+1\)。拖大半径，把 \(z=1\) 圈进来，看总和怎样归零。`,
    poles: [
      { label: 'z = 0', res: '-1', re: -1, im: 0, pos: [190, 155], txt: '0', txtXY: [173, 186], dot: 'center' },
      { label: 'z = 1', res: '+1', re: 1, im: 0, pos: [290, 155], txt: '1', txtXY: [287, 185], dot: 'b' }
    ],
    cNone: '圆太小，一个奇点都没圈到。',
    cSome: String.raw`极点 \(1\) 在圈外，只有原点的留数计入积分。`,
    cAll: String.raw`两个留数相加恰好抵消；圈画得更大，结果反而变成 \(0\)。`
  },
  B: {
    center: [190, 155],
    decomp: String.raw`\(\frac{1}{z^2+1}=\frac{-i/2}{z-i}+\frac{i/2}{z+i}\)`,
    note: String.raw`共轭极点 \(\pm i\) 关于实轴对称，留数互为相反数。半径小于 \(1\) 时两点都在圈外，大于 \(1\) 时两点都在圈内，积分都是 \(0\)。`,
    poles: [
      { label: 'z = i', res: String.raw`-\frac{i}{2}`, re: 0, im: -0.5, pos: [190, 55], txt: 'i', txtXY: [202, 52], dot: 'a' },
      { label: 'z = -i', res: String.raw`+\frac{i}{2}`, re: 0, im: 0.5, pos: [190, 255], txt: '−i', txtXY: [202, 272], dot: 'b' }
    ],
    cNone: String.raw`两个极点 \(\pm i\) 都在圈外，积分为 \(0\)。`,
    cSome: '对称性使两个极点同进同出。',
    cAll: String.raw`两个共轭极点都在圈内，留数抵消为 \(0\)。`
  },
  C: {
    center: [290, 155],
    decomp: String.raw`\(f(z)=\frac{e^z}{(z-1)^2}\)，\(z=1\) 是二阶极点`,
    note: String.raw`唯一的二阶极点正好在圆心。无论半径多大，逆时针的积分均为 \(2\pi i e\)。切到顺时针看看它变号。`,
    poles: [
      { label: 'z = 1', res: 'e', re: Math.E, im: 0, pos: [290, 155], txt: '1', txtXY: [287, 185], dot: 'center' }
    ],
    cNone: '唯一的极点在圆心。',
    cSome: '唯一的极点在圆心。',
    cAll: '极点在圆心，因此半径变化时留数之和保持不变。'
  }
};

const contourText = new WeakMap();
function updateContourText(element, text) {
  if (contourText.get(element) === text) return;
  element.textContent = text;
  contourText.set(element, text);
}

function updateLabComment(text) {
  const comment = byId('lab-comment');
  if (contourText.get(comment) === text) return;
  comment.innerHTML = '<span>✳ 数学旁白</span> ' + text;
  contourText.set(comment, text);
}

function labSumTex(list) {
  return list.map((pole, index) => {
    const residue = pole.res;
    if (index === 0) return residue.replace(/^\+/, '');
    return residue.startsWith('-') || residue.startsWith('+') ? residue : '+' + residue;
  }).join('') || '0';
}

function labIntegralTex(re, im) {
  if (Math.abs(re) < 1e-9 && Math.abs(im) < 1e-9) return '0';
  if (Math.abs(re) < 1e-9) {
    const size = Math.abs(im);
    const sign = im < 0 ? '-' : '';
    const coefficient = Math.abs(size - 1) < 1e-9 ? ''
      : Math.abs(size - Math.E) < 1e-9 ? 'e' : fmtN(size);
    return String.raw`${sign}2\pi ${coefficient} i`;
  }
  return String.raw`2\pi\left(${fmtC({ re, im })}\right)`;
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
      updateContourText(row.children[1], inlineTex(pole.label));
      updateContourText(row.children[2], inlineTex(String.raw`\operatorname{Res}=${pole.res}`));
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
  updateContourText(byId('decomp-line'), F.decomp);
  const dirNote = labDir < 0 ? ' 顺时针绕行，整圈积分变号。' : '';
  if (onLine) {
    // 数学彩蛋：边界上的极点就像坐在门槛上的客人，留数定理不替它安排座位。
    updateContourText(byId('case-title'), '围道穿过奇点');
    byId('case-pill').textContent = '边界警报';
    updateContourText(byId('integral-result'), '未定义');
    byId('integral-result').classList.add('undefined');
    updateContourText(byId('result-detail'), String.raw`\(f\) 在路径上有奇点，通常的围道积分不存在。`);
    updateLabComment('圈线正好压在奇点上，不能直接套留数定理。先把它移进或移出。' + dirNote);
    return;
  }
  byId('integral-result').classList.remove('undefined');
  const integral = labIntegralTex(-labDir * sumIm, labDir * sumRe);
  const title = insideList.length === 0 ? '圈内没有奇点'
    : insideList.length === 1 ? '只围住 ' + inlineTex(insideList[0].label) : '圈内的奇点一起算';
  updateContourText(byId('case-title'), title);
  byId('case-pill').textContent = insideList.length + ' 个奇点';
  updateContourText(byId('integral-result'), inlineTex(integral));
  const direction = labDir < 0 ? '-' : '';
  updateContourText(byId('result-detail'), inlineTex(
    String.raw`${direction}2\pi i\cdot\left(${labSumTex(insideList)}\right)=${integral}`
  ));
  const base = insideList.length === 0 ? F.cNone : insideList.length === F.poles.length ? F.cAll : F.cSome;
  updateLabComment(base + dirNote);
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
    number: '01', title: '圈住原点，求留数', tag: '一阶极点',
    question: String.raw`\(f(z)=\frac{1}{z(z-1)}\)，求 \(\operatorname{Res}(f,0)\)`,
    steps: [
      ['认出极点', String.raw`分母含有因子 \(z\)，原点是一阶极点。`],
      [String.raw`乘回 \(z\)`, String.raw`\(z\,f(z)=\frac1{z-1}\)`],
      ['取极限', String.raw`\(\operatorname{Res}(f,0)=\lim_{z\to0}\frac1{z-1}=-1\)`]
    ],
    comments: [
      '✳ 数学旁白：极点的阶数决定该用哪条公式。',
      String.raw`✳ 数学旁白：约去 \(z\) 后，可以直接在原点代入。`,
      '✳ 数学旁白：绕原点一次时，这个负号决定了积分的符号。'
    ]
  },
  {
    number: '02', title: '分母求导，一步到位', tag: '简单零点',
    question: String.raw`\(f(z)=\frac{z+2}{z^2+1}\)，求 \(\operatorname{Res}(f,i)\)`,
    steps: [
      ['确认条件', String.raw`\(h(z)=z^2+1\)，\(h(i)=0\)，\(h'(i)=2i\ne0\)`],
      ['套用捷径', String.raw`\(\operatorname{Res}(f,i)=\frac{g(i)}{h'(i)}=\frac{i+2}{2i}\)`],
      ['化简结果', String.raw`\(\frac{i+2}{2i}=\frac12-i\)`]
    ],
    comments: [
      '✳ 数学旁白：导数不为零，说明这里是分母的简单零点。',
      String.raw`✳ 数学旁白：简单零点处可用 \(g(z_0)/h'(z_0)\) 求留数。`,
      String.raw`✳ 数学旁白：利用 \(1/i=-i\) 化简复分式。`
    ]
  },
  {
    number: '03', title: '二阶极点，求一次导', tag: '二阶极点',
    question: String.raw`\(f(z)=\frac{e^z}{(z-1)^2}\)，求 \(\operatorname{Res}(f,1)\)`,
    steps: [
      ['确认阶数', String.raw`分母含有 \((z-1)^2\)，所以 \(z=1\) 是二阶极点。`],
      ['先消去极点', String.raw`\((z-1)^2 f(z)=e^z\)`],
      [String.raw`求 \(m-1\) 次导`, String.raw`\(\operatorname{Res}(f,1)=\left.\frac{\mathrm{d}}{\mathrm{d}z}e^z\right|_{z=1}=e\)`]
    ],
    comments: [
      '✳ 数学旁白：二阶极点去掉负幂后只需求导一次。',
      String.raw`✳ 数学旁白：约去分母后，得到 \(e^z\)。`,
      String.raw`✳ 数学旁白：\(e^z\) 在 \(z=1\) 处展开的一次项系数是 \(e\)。`
    ]
  },
  {
    number: '04', title: '可去奇点，留数为零', tag: '可去奇点',
    question: String.raw`\(f(z)=\frac{\sin z}{z}\)，求 \(\operatorname{Res}(f,0)\)`,
    steps: [
      ['先看极限', String.raw`\(\lim_{z\to0}\frac{\sin z}{z}=1\)，极限存在且有限。`],
      ['展开验证', String.raw`\(\frac{\sin z}{z}=1-\frac{z^2}6+\frac{z^4}{120}-\cdots\)`],
      [String.raw`读取 \(-1\) 次项系数`, String.raw`没有负幂项，\(a_{-1}=0\)，所以 \(\operatorname{Res}(f,0)=0\)。`]
    ],
    comments: [
      '✳ 数学旁白：有限极限就是可以补在原点的函数值。',
      '✳ 数学旁白：展开只有非负幂，补上原点后是整函数。',
      '✳ 数学旁白：留数由原点邻域内的展开式决定。'
    ]
  },
  {
    number: '05', title: '本质奇点，展开数系数', tag: '本质奇点',
    question: String.raw`\(f(z)=e^{1/z}\)，求 \(\operatorname{Res}(f,0)\)`,
    steps: [
      ['认出本质奇点', String.raw`\(e^{1/z}\) 在原点的洛朗展开含无穷多个负幂项。`],
      ['换元展开', String.raw`\(e^w=\sum_{n=0}^{\infty}\frac{w^n}{n!}\)，令 \(w=1/z\)。`],
      ['写出洛朗级数', String.raw`\(e^{1/z}=1+\frac1z+\frac{1}{2z^2}+\frac{1}{6z^3}+\cdots\)`],
      [String.raw`读取 \(1/z\) 的系数`, String.raw`\(\operatorname{Res}(f,0)=1\)`]
    ],
    comments: [
      '✳ 数学旁白：这里用洛朗展开来算留数。',
      '✳ 数学旁白：无穷多个负幂项是本质奇点的标志。',
      String.raw`✳ 数学旁白：\(1/z\) 项的系数是 \(1\)。`,
      '✳ 数学旁白：留数只由这一项决定。'
    ]
  },
  {
    number: '06', title: '双极点，先消再求导', tag: '二阶极点',
    question: String.raw`\(f(z)=\frac1{z^2(z-1)}\)，求 \(\operatorname{Res}(f,0)\)`,
    steps: [
      ['确认阶数', String.raw`分母含有 \(z^2\)，因此 \(z=0\) 是二阶极点。`],
      ['先消去极点', String.raw`\(\phi(z)=z^2f(z)=\frac1{z-1}\)`],
      ['求一次导', String.raw`\(\phi'(z)=-\frac1{(z-1)^2}\)`],
      [String.raw`代入 \(z=0\)`, String.raw`\(\operatorname{Res}(f,0)=\frac{\phi'(0)}{1!}=-1\)`]
    ],
    comments: [
      '✳ 数学旁白：先数分母里该点的重数，再决定求导次数。',
      String.raw`✳ 数学旁白：约去 \(z^2\) 后，只剩下 \(1/(z-1)\)。`,
      String.raw`✳ 数学旁白：求导一次，抽出 \(\phi\) 的一次项系数。`,
      String.raw`✳ 数学旁白：另一个极点的留数为 \(\operatorname{Res}(f,1)=1\)，两项之和为 \(0\)。`
    ]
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
function fmtN(x, latex = true) {
  const minus = latex ? '-' : '−';
  const sign = x < 0 ? minus : '';
  const magnitude = Math.abs(x);
  if (magnitude < 1e-12) return '0';
  for (const d of [2, 3, 4, 5, 6, 8]) {
    const n = Math.round(magnitude * d);
    if (Math.abs(magnitude - n / d) >= 1e-9) continue;
    const divisor = gcd2(n, d);
    const numerator = n / divisor;
    const denominator = d / divisor;
    if (denominator === 1) return sign + numerator;
    return sign + (latex ? String.raw`\frac{${numerator}}{${denominator}}` : numerator + '/' + denominator);
  }
  return sign + Math.round(magnitude * 10000) / 10000;
}
function fmtC(c, latex = true) {
  const hasRe = Math.abs(c.re) >= 1e-12;
  const hasIm = Math.abs(c.im) >= 1e-12;
  if (!hasRe && !hasIm) return '0';
  const imPart = (Math.abs(Math.abs(c.im) - 1) < 1e-12 ? '' : fmtN(Math.abs(c.im), latex)) + 'i';
  if (!hasIm) return fmtN(c.re, latex);
  const minus = latex ? '-' : '−';
  if (!hasRe) return (c.im < 0 ? minus : '') + imPart;
  return fmtN(c.re, latex) + (c.im > 0 ? ' + ' : ' ' + minus + ' ') + imPart;
}
const fmtPoint = fmtC;

function residueTex(point, value) {
  return inlineTex(String.raw`\operatorname{Res}(f,${point})=${value}`);
}
function highlightedResidue(point, value) {
  return '<span class="accent">' + residueTex(point, value) + '</span>';
}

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
          String.raw`\(g(z)=z+2\)，\(h(z)=z^2+1\)。\(h(${L})=0\)，\(h'(${L})=${fmtC(hp)}\ne0\)，因此是简单零点。`,
          String.raw`\(\operatorname{Res}(f,${L})=\frac{g(${L})}{h'(${L})}=\frac{${fmtC(g)}}{${fmtC(hp)}}\)`,
          String.raw`利用 \(1/i=-i\)，化简得 \(${fmtC(res)}\)。`
        ],
        final: highlightedResidue(L, fmtC(res))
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
          String.raw`\(f=1/h\)，\(h(z)=z(z-1)(z+2)\)，\(h(${L})=0\)`,
          String.raw`\(h'(${L})=${fmtC(hp)}\)`,
          String.raw`\(\operatorname{Res}(f,${L})=\frac{1}{h'(${L})}=${fmtC(res)}\)`
        ],
        final: highlightedResidue(L, fmtC(res))
      };
    }
  },
  p3: {
    poles: [CC(1, 0)],
    build() {
      return {
        steps: [
          String.raw`分母含有 \((z-1)^2\)，\(z=1\) 是二阶极点，即 \(m=2\)。`,
          String.raw`消去极点，得 \(\phi(z)=(z-1)^2f(z)=e^z\)。`,
          String.raw`求 \(m-1=1\) 次导，得 \(\phi'(z)=e^z\)。`,
          String.raw`\(\operatorname{Res}(f,1)=\frac{\phi'(1)}{1!}=e\)`
        ],
        final: highlightedResidue('1', String.raw`e\approx2.7183`)
      };
    }
  },
  p4: {
    poles: [CC(0, 0)],
    build() {
      return {
        steps: [
          String.raw`\(z=0\) 处函数原本没有定义，但 \(\lim_{z\to0}\frac{\sin z}{z}=1\)。`,
          String.raw`\(\frac{\sin z}{z}=1-\frac{z^2}{6}+\frac{z^4}{120}-\cdots\)，展开没有负幂项。`,
          String.raw`补上 \(z=0\) 的值 \(1\) 后是整函数，且 \(a_{-1}=0\)。`
        ],
        final: highlightedResidue('0', '0') + '（可去奇点）'
      };
    }
  },
  p5: {
    poles: [CC(0, 0)],
    build() {
      return {
        steps: [
          String.raw`\(z=0\) 是本质奇点，可用洛朗展开求留数。`,
          String.raw`\(e^{1/z}=\sum_{n=0}^{\infty}\frac{1}{n!\,z^n}=1+\frac1z+\frac{1}{2z^2}+\frac{1}{6z^3}+\cdots\)`,
          String.raw`\(1/z\) 项的系数为 \(1\)。`
        ],
        final: highlightedResidue('0', '1') + '（本质奇点）'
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
    b.textContent = inlineTex('z=' + fmtPoint(z));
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
  if (g === 'inf') html = String.raw`目标是无穷远。<strong>用方法 05</strong>，先确认 \(f\) 在某个大圆外解析，再取无穷远展开的 \(1/z\) 系数的负值。若有限处只有有限个孤立奇点，也可把它们的留数求和再取负。`;
  else if (t === 'essential') html = String.raw`遇到本质奇点，<strong>用方法 04</strong>，在该点展开洛朗级数，找出 \((z-z_0)^{-1}\) 项的系数。`;
  else if (o === 'removable') html = String.raw`对于孤立奇点，若 \(\lim_{z\to z_0}(z-z_0)f(z)=0\)，则奇点可去，且 \(\operatorname{Res}(f,z_0)=0\)。若极限有限但非零，则为一阶极点，极限就是留数。其他情况可从洛朗展开判断奇点类型。`;
  else if (o === 'multi') html = String.raw`遇到高阶极点，<strong>用方法 03</strong>，先算 \(\phi(z)=(z-z_0)^m f(z)\)，再求 \(m-1\) 次导，在 \(z_0\) 处取值，除以 \((m-1)!\)。`;
  else if (t === 'rational') html = String.raw`遇到分母的简单零点，<strong>用方法 02</strong>，先确认 \(h'(z_0)\ne0\)，然后算 \(\operatorname{Res}(f,z_0)=\frac{g(z_0)}{h'(z_0)}\)。`;
  else html = String.raw`遇到一阶极点，<strong>用方法 01</strong>，求极限 \(\lim_{z\to z_0}(z-z_0)f(z)\)。`;
  if (g === 'int') html += String.raw`<br>确认路径上没有奇点，将路径内部的留数求和。对于简单闭合围道，逆时针乘 \(2\pi i\)，顺时针乘 \(-2\pi i\)。复合路径需先乘各点的绕数。`;
  const out = byId('dec-out');
  out.innerHTML = html;
  out.classList.add('show');
});

/* --- 半圆围道 ML 界 --- */
function updateSemi() {
  const R = Number(byId('semi-slider').value) / 10;
  byId('semi-r-out').textContent = R.toFixed(1);
  const bound = Math.PI * R / (R * R - 1);
  byId('semi-bound').textContent = inlineTex(bound.toFixed(3));
}
byId('semi-slider').addEventListener('input', updateSemi);
updateSemi();

/* --- 无穷远总和演示 --- */
const INF_DATA = {
  A: { poles: [['z = 0', CC(-1, 0)], ['z = 1', CC(1, 0)]], inf: CC(0, 0) },
  B: { poles: [['z = i', CC(0.5, -1)], ['z = -i', CC(0.5, 1)]], inf: CC(-1, 0) },
  C: { poles: [['z = i', CC(0, -0.5)], ['z = -i', CC(0, 0.5)]], inf: CC(0, 0) },
  D: { poles: [['z = 0', CC(-0.5, 0)], ['z = 1', CC(1 / 3, 0)], ['z = -2', CC(1 / 6, 0)]], inf: CC(0, 0) },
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
    html += '<div class="bar-row"><span>' + inlineTex(label) + '</span><div class="bar-track"><div class="bar-fill bar-pos" style="width:' + w + '%"></div></div><span class="bar-val">' + inlineTex(fmtC(res)) + '</span></div>';
  });
  const wInf = Math.round(Math.hypot(d.inf.re, d.inf.im) / maxMag * 100);
  html += '<div class="bar-row"><span>' + inlineTex(String.raw`z=\infty`) + '</span><div class="bar-track"><div class="bar-fill bar-inf" style="width:' + wInf + '%"></div></div><span class="bar-val">' + inlineTex(fmtC(d.inf)) + '</span></div>';
  byId('inf-bars').innerHTML = html;
  const total = cadd(sum, d.inf);
  byId('inf-sum').innerHTML = '有限留数之和 ' + inlineTex(fmtC(sum)) + ' 与无穷远留数 '
    + inlineTex(fmtC(d.inf)) + ' 相加得 <span class="accent">' + inlineTex(fmtC(total)) + ' ✓</span>';
}
byId('inf-select').addEventListener('change', renderInf);
renderInf();

/* --- 选择题测验 --- */
const QUIZ = [
  {
    q: String.raw`求 \(\operatorname{Res}\!\left(\frac1{z-i},i\right)\)。`,
    opts: ['1', 'i', '-i', '0'].map(inlineTex),
    a: 0,
    e: String.raw`一阶极点的留数是 \(\lim_{z\to i}(z-i)\frac1{z-i}=1\)。`
  },
  {
    q: String.raw`\(\frac{\sin z}{z}\) 在 \(z=0\) 处的留数是多少？`,
    opts: [inlineTex('0') + '（可去奇点）', inlineTex('1'), '不存在', String.raw`\(\infty\)`],
    a: 0,
    e: String.raw`展开 \(\frac{\sin z}{z}=1-\frac{z^2}6+\cdots\)，没有负幂，所以 \(a_{-1}=0\)。`
  },
  {
    q: String.raw`求 \(\operatorname{Res}\!\left(\frac{z+1}{z^2+4},2i\right)\)。`,
    opts: [String.raw`\frac12-\frac{i}4`, String.raw`\frac12+\frac{i}4`, String.raw`-\frac{i}4`, '2'].map(inlineTex),
    a: 0,
    e: String.raw`利用简单零点公式，\(g(2i)=1+2i\)，\(h'(2i)=4i\)，因此 \(\frac{1+2i}{4i}=\frac12-\frac{i}4\)。`
  },
  {
    q: String.raw`沿 \(|z|=1\) 顺时针计算 \(\oint\frac{\mathrm{d}z}{z}\)。`,
    opts: [String.raw`2\pi i`, String.raw`-2\pi i`, '0', '1'].map(inlineTex),
    a: 1,
    e: String.raw`逆时针的积分为 \(2\pi i\)，顺时针的积分为 \(-2\pi i\)。`
  },
  {
    q: String.raw`\(e^{1/z}\) 在 \(z=0\) 处的留数是多少？`,
    opts: [...['0', '1', 'e'].map(inlineTex), '不存在'],
    a: 1,
    e: String.raw`展开 \(e^{1/z}=1+\frac1z+\frac1{2z^2}+\cdots\)，\(1/z\) 项的系数为 \(1\)。`
  },
  {
    q: '极点正好落在围道上时，应该怎么办？',
    opts: ['照样套留数定理', '积分未定义，先把围道移开', '该极点留数记为 ' + inlineTex('0'), String.raw`积分等于 \(\pi\)`],
    a: 1,
    e: String.raw`\(f\) 在路径上有奇点，普通的围道积分不存在。先移动围道，把极点圈进或排出。`
  },
  {
    q: String.raw`求 \(\operatorname{Res}\!\left(\frac{1}{z^2+1},\infty\right)\)。`,
    opts: [String.raw`-\frac{i}2`, String.raw`\frac{i}2`, '0', '-1'].map(inlineTex),
    a: 2,
    e: String.raw`有限留数 \(-\frac{i}{2}\) 与 \(\frac{i}{2}\) 相加为 \(0\)，所以无穷远留数为 \(0\)。在无穷远展开也没有 \(1/z\) 项。`
  },
  {
    q: String.raw`对 \(m\) 阶极点，写下由 \(\phi^{(m-1)}(z_0)\) 求留数时的分母。`,
    opts: [...['(m-1)!', 'm!', 'm-1'].map(inlineTex), '恒为 ' + inlineTex('1')],
    a: 0,
    e: String.raw`除以 \((m-1)!\) 得到 \(\phi\) 的 \((z-z_0)^{m-1}\) 项系数。再除以 \((z-z_0)^m\) 后，它就是 \(-1\) 次项的系数。`
  }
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
    qEl.textContent = '测验完成！得分 ' + quizScore + ' / ' + QUIZ.length;
    expEl.textContent = '✳ ' + msg;
    expEl.classList.add('show');
    restartBtn.style.display = '';
    byId('quiz-progress').textContent = QUIZ.length + ' / ' + QUIZ.length + ' · 已完成';
    return;
  }
  restartBtn.style.display = 'none';
  const item = QUIZ[quizIdx];
  qEl.textContent = 'Q' + (quizIdx + 1) + ' · ' + item.q;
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
function genFactor(point) {
  if (point.im === 0) {
    if (point.re === 0) return 'z';
    return String.raw`\left(z${point.re > 0 ? '-' : '+'}${fmtN(Math.abs(point.re))}\right)`;
  }
  if (point.re === 0) {
    const coefficient = Math.abs(point.im) === 1 ? '' : fmtN(Math.abs(point.im));
    return String.raw`\left(z${point.im > 0 ? '-' : '+'}${coefficient}i\right)`;
  }
  return String.raw`\left(z-(${fmtC(point)})\right)`;
}

function genNumerator(b) {
  if (b === 0) return 'z';
  return 'z' + (b > 0 ? '+' : '-') + Math.abs(b);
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
  byId('gen-q').textContent = String.raw`\(f(z)=\frac{${genNumerator(b)}}{${genFactor(a)}\,${genFactor(c)}}\)，求 ${residueTex(fmtPoint(a), '?')}`;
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
    msg.textContent = String.raw`请把实部和虚部都填上数字（纯实数虚部填 \(0\)）。`;
    msg.className = 'check-msg bad';
    return;
  }
  const ok = Math.abs(re - genCtx.res.re) < 0.02 && Math.abs(im - genCtx.res.im) < 0.02;
  msg.textContent = ok ? '✓ 正确！' : '✗ 还不对，看下方步骤再试（可重新填写后再次检查）。';
  msg.className = 'check-msg ' + (ok ? 'ok' : 'bad');
  const L = fmtPoint(genCtx.a);
  const other = fmtPoint(genCtx.c);
  const g = fmtC(genCtx.gA);
  const derivative = fmtC(genCtx.diff);
  const result = fmtC(genCtx.res);
  const type = genCtx.gA.re === 0 && genCtx.gA.im === 0 ? '可去奇点' : '一阶极点';
  const steps = [
    String.raw`分母 \(h(z)=(z-a)(z-c)\) 在 \(z=${L}\) 处有简单零点，\(h'(${L})=(${L})-(${other})=${derivative}\)。`,
    String.raw`分子 \(g(${L})=(${L})+(${genCtx.b})=${g}\)，此点为${type}。`,
    String.raw`\(\operatorname{Res}(f,${L})=\frac{g(${L})}{h'(${L})}=\frac{${g}}{${derivative}}=${result}\)`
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
  byId('gen-final').innerHTML = highlightedResidue(L, result);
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
    p1res: fmtC(p1res, false), infSumsZero: infOK, mlDecreasing: mlOK, genSampleOK: genOK,
    ok: infOK && mlOK && genOK && Math.abs(p1res.re - 0.5) < 1e-9 && Math.abs(p1res.im + 1) < 1e-9
  };
};
