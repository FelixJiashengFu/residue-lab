(() => {
  const byId = (id) => document.getElementById(id);
  const lab = byId('annulus-lab');
  const slider = byId('annulus-slider');
  const fields = ['region', 'explanation', 'expansion', 'coefficient', 'poles', 'integral'];
  const readouts = fields.map((field) => byId('annulus-' + field));
  const presets = lab.querySelectorAll('[data-annulus-radius]');
  const regions = [
    ['|z| < 1', '两项都展开成正幂级数。对 z−a 提出 −a，再按 z/a 展开。',
      'f(z) = 1/2 + 3z/4 + 7z²/8 + ⋯', '0', '无', '0'],
    ['1 < |z| < 2', '第一项提出 z，按 1/z 展开；第二项提出 −2，按 z/2 展开。',
      'f(z) = −⋯ − z⁻³ − z⁻² − z⁻¹ − 1/2 − z/4 − z²/8 − ⋯', '−1', '1（留数 −1）', '−2πi'],
    ['|z| > 2', '两项都提出 z，分别按 1/z 和 2/z 展开。得到的两个 z⁻¹ 项恰好抵消。',
      'f(z) = z⁻² + 3z⁻³ + 7z⁻⁴ + ⋯', '0', '1 和 2（留数 −1 与 +1）', '0']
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
      ? ['r = ' + radius + '，积分圆经过极点', '这个圆与收敛域边界重合。移动半径后再应用逐项积分或留数定理。',
        '没有包含整条积分圆的收敛域', '—', 'z = ' + radius + ' 在路径上', '未定义']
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
