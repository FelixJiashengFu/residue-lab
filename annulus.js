(() => {
  const byId = (id) => document.getElementById(id);
  const lab = byId('annulus-lab');
  const slider = byId('annulus-slider');
  const fields = ['region', 'explanation', 'expansion', 'coefficient', 'poles', 'integral'];
  const readouts = fields.map((field) => byId('annulus-' + field));
  const presets = lab.querySelectorAll('[data-annulus-radius]');
  const tex = String.raw;
  const regions = [
    [tex`\(|z| < 1\)`, tex`两项都展开成非负幂级数。对 \(z-a\) 提出 \(-a\)，再按 \(z/a\) 展开。`,
      tex`\(f(z)=\frac12+\frac{3z}{4}+\frac{7z^2}{8}+\cdots\)`, tex`\(0\)`, '无', tex`\(0\)`],
    [tex`\(1 < |z| < 2\)`, tex`第一项提出 \(z\)，按 \(1/z\) 展开。第二项提出 \(-2\)，按 \(z/2\) 展开。`,
      tex`\[\begin{aligned}f(z)&=-\cdots-z^{-3}-z^{-2}-z^{-1}\\&\quad-\frac12-\frac{z}{4}-\frac{z^2}{8}-\cdots\end{aligned}\]`,
      tex`\(-1\)`, tex`\(1\)（留数 \(-1\)）`, tex`\(-2\pi i\)`],
    [tex`\(|z| > 2\)`, tex`两项都提出 \(z\)，分别按 \(1/z\) 和 \(2/z\) 展开。两个 \(z^{-1}\) 项恰好抵消。`,
      tex`\(f(z)=z^{-2}+3z^{-3}+7z^{-4}+\cdots\)`, tex`\(0\)`, tex`\(1\) 和 \(2\)（留数 \(-1\) 与 \(1\)）`, tex`\(0\)`]
  ];

  function updateAnnulus() {
    const radius = Number(slider.value) / 100;
    const onPole = radius === 1 || radius === 2;
    const display = radius.toFixed(2);
    const circle = byId('annulus-circle');
    circle.setAttribute('r', radius * 50);
    circle.classList.toggle('on-pole', onPole);
    byId('annulus-value').textContent = display;
    slider.setAttribute('aria-valuetext', display + (onPole ? '，积分圆经过极点' : ''));
    const region = onPole
      ? [tex`\(r=${radius}\)，积分圆经过极点`, '这个圆与收敛域边界重合。移动半径后再应用逐项积分或留数定理。',
        '没有包含整条积分圆的收敛域', '—', tex`\(z=${radius}\) 在路径上`, '未定义']
      : regions[radius < 1 ? 0 : radius < 2 ? 1 : 2];
    readouts.forEach((element, index) => { element.textContent = region[index]; });
    presets.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.annulusRadius === slider.value));
    });
  }

  slider.addEventListener('input', updateAnnulus);
  presets.forEach((button) => {
    button.addEventListener('click', () => {
      slider.value = button.dataset.annulusRadius;
      updateAnnulus();
    });
  });
  updateAnnulus();
  lab.hidden = false;
})();
