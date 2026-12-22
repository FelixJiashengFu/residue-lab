const math = (latex) => String.raw`\(${latex}\)`;
const pi = String.raw`\pi`;
const imaginaryUnit = String.raw`\mathrm{i}`;
const contourIntegral = String.raw`\oint_C f(z)\,\mathrm{d}z`;

const poles = [
  { label: '0', x: 0, y: 0, re: 1, im: 0 },
  { label: '1', x: 1, y: 0, re: 2, im: -1 },
  { label: '−i', x: 0, y: -1, re: 0, im: -1 },
];

const presets = [
  {
    id: 'single',
    label: '单圈',
    circles: [{ x: 0, radius: 0.65, turns: 1 }, { x: 1, radius: 0.55, turns: 0 }],
    note: `圆 ${math('A')} 只绕原点一次。转动方向或增大半径，观察哪些留数开始计入。`,
  },
  {
    id: 'annulus',
    label: '带孔圆环',
    circles: [{ x: 0, radius: 1.65, turns: 1 }, { x: 0, radius: 0.55, turns: -1 }],
    note: '外边界逆时针、内边界顺时针，沿两条边界走时，圆环区域始终在左侧。原点的两个绕数抵消，只余圆环区域中的极点。',
  },
  {
    id: 'repeat',
    label: '重复与反向',
    circles: [{ x: 0, radius: 0.65, turns: 2 }, { x: 1.2, radius: 0.55, turns: -1 }],
    note: `原点的留数算两次，${math('z=1')} 的留数带负号。求出的积分是实数，来自加权和的纯虚部。`,
  },
  {
    id: 'overlap',
    label: '交叠闭路',
    circles: [{ x: -0.45, radius: 0.85, turns: 1 }, { x: 0.45, radius: 0.85, turns: 1 }],
    note: `两圈的交叠部分绕数为 ${math('+2')}。对各条闭路分别积分再相加，交叠区域会按绕数计入。`,
  },
  {
    id: 'boundary',
    label: '路径碰到极点',
    circles: [{ x: 1, radius: 1, turns: 1 }, { x: 0, radius: 0.6, turns: 0 }],
    note: `${math('z=0')} 落在圆 ${math('A')} 上，普通围道积分未定义。稍微缩小或增大该圆的半径，比较极点两侧的结果。`,
  },
];

const boundaryTolerance = 1e-9;

function winding(circle, point) {
  if (circle.turns === 0) return 0;

  const distance = Math.hypot(point.x - circle.x, point.y);
  if (Math.abs(distance - circle.radius) <= boundaryTolerance) return null;
  return distance < circle.radius ? circle.turns : 0;
}

function residuesFor(circles) {
  return poles.map((pole) => {
    const counts = circles.map((circle) => winding(circle, pole));
    const count = counts.includes(null) ? null : counts[0] + counts[1];

    return {
      pole,
      counts,
      count,
      weighted: count === null ? null : { re: count * pole.re, im: count * pole.im },
    };
  });
}

function integrateCircle(circle, samples) {
  let sumRe = 0;
  let sumIm = 0;
  const step = 2 * Math.PI / samples;

  for (let index = 0; index < samples; index += 1) {
    const theta = (index + 0.5) * step;
    const radiusX = circle.radius * Math.cos(theta);
    const radiusY = circle.radius * Math.sin(theta);
    const x = circle.x + radiusX;
    const y = radiusY;

    // 中点法沿逆时针圆采样，乘有向圈数即可得到重复与反向积分。
    for (const pole of poles) {
      const dx = x - pole.x;
      const dy = y - pole.y;
      const denominator = dx * dx + dy * dy;
      const real = (pole.re * dx + pole.im * dy) / denominator;
      const imag = (pole.im * dx - pole.re * dy) / denominator;
      sumRe += real * -radiusY - imag * radiusX;
      sumIm += real * radiusX - imag * radiusY;
    }
  }

  return { re: sumRe * step * circle.turns, im: sumIm * step * circle.turns };
}

function combineComplex(values) {
  return values.reduce((sum, value) => ({
    re: sum.re + value.re,
    im: sum.im + value.im,
  }), { re: 0, im: 0 });
}

function complexLatex(re, im, unit = '') {
  const unsigned = (value, suffix) => `${value === 1 && suffix ? '' : value}${suffix}`;
  const real = re ? `${re < 0 ? '-' : ''}${unsigned(Math.abs(re), unit)}` : '';
  if (!im) return real || '0';

  const imaginary = unsigned(Math.abs(im), `${unit}${imaginaryUnit}`);
  if (!real) return `${im < 0 ? '-' : ''}${imaginary}`;
  return `${real} ${im < 0 ? '-' : '+'} ${imaginary}`;
}

function formatWinding(count) {
  return count > 0 ? `+${count}` : String(count);
}

function numericalErrorLatex(error) {
  if (error === 0) return '0';
  const [mantissa, exponent] = error.toExponential(2).split('e');
  return String.raw`${mantissa}\times 10^{${Number(exponent)}}`;
}

const plane = { x: 250, y: 167, scale: 60 };
const xPixel = (x) => plane.x + x * plane.scale;
const yPixel = (y) => plane.y - y * plane.scale;

function drawCircle(circle, index) {
  if (!circle.turns) return '';

  const cx = xPixel(circle.x);
  const r = circle.radius * plane.scale;
  const angle = index === 0 ? 0.85 : 3.95;
  const x = cx + r * Math.cos(angle);
  const y = plane.y - r * Math.sin(angle);
  const direction = Math.sign(circle.turns);
  const tx = -Math.sin(angle) * direction;
  const ty = -Math.cos(angle) * direction;
  const accent = index === 0 ? 'a' : 'b';
  const blade = 8;
  const wing = 4;

  return `<g class="winding-loop winding-loop-${accent}">
    <circle cx="${cx}" cy="${plane.y}" r="${r}"/>
    <path d="M ${x - tx * blade - ty * wing} ${y - ty * blade + tx * wing} L ${x} ${y} L ${x - tx * blade + ty * wing} ${y - ty * blade - tx * wing}"/>
  </g>`;
}

function drawPoles(rows) {
  return rows.map(({ pole, count }) => {
    const x = xPixel(pole.x);
    const y = yPixel(pole.y);
    const className = count === null ? 'winding-pole-hit' : count ? 'winding-pole-active' : '';

    return `<g class="winding-pole ${className}">
      <circle cx="${x}" cy="${y}" r="9"/>
      <circle cx="${x}" cy="${y}" r="4"/>
      <text x="${x + 12}" y="${y + 19}">${pole.label}</text>
    </g>`;
  }).join('');
}

function controlsFor(id, label) {
  const options = [-3, -2, -1, 0, 1, 2, 3].map((turns) => {
    const direction = turns < 0 ? '顺时针' : '逆时针';
    return `<option value="${turns}">${turns ? `${formatWinding(turns)} · ${direction}` : '0 · 停用'}</option>`;
  }).join('');

  return `<fieldset class="winding-controls winding-controls-${id}">
    <legend><span class="winding-legend-mark"></span>圆 ${math(label)}</legend>
    <div class="winding-range">
      <label for="winding-${id}-x">圆 ${math(label)} 的圆心（实轴）</label>
      <output for="winding-${id}-x" data-circle-output="${id}-x"></output>
      <input id="winding-${id}-x" data-input type="range" min="-1.2" max="1.2" step="0.05">
    </div>
    <div class="winding-range">
      <label for="winding-${id}-radius">圆 ${math(label)} 的半径</label>
      <output for="winding-${id}-radius" data-circle-output="${id}-radius"></output>
      <input id="winding-${id}-radius" data-input type="range" min="0.25" max="2.4" step="0.05">
    </div>
    <label class="winding-select" for="winding-${id}-turns"><span>圆 ${math(label)} 的有向圈数</span>
      <select id="winding-${id}-turns" data-input>${options}</select>
    </label>
  </fieldset>`;
}

function mountWindingLab(root) {
  root.innerHTML = `
    <div class="winding-shell">
      <div class="winding-toolbar">
        <div class="winding-presets" role="group" aria-label="围道预设">
          ${presets.map(({ id, label }) => `<button type="button" data-winding-preset="${id}" aria-pressed="false">${label}</button>`).join('')}
        </div>
        <div class="winding-function">${math(String.raw`f(z)=\frac{1}{z}+\frac{2-${imaginaryUnit}}{z-1}-\frac{${imaginaryUnit}}{z+${imaginaryUnit}}`)}</div>
      </div>
      <p class="winding-note" data-winding-note></p>
      <div class="winding-workspace">
        <div class="winding-visual">
          <svg class="winding-plot" viewBox="0 0 500 335" role="img" aria-labelledby="winding-plot-title winding-plot-detail">
            <title id="winding-plot-title">两条有向圆形闭路在复平面的位置</title>
            <desc id="winding-plot-detail"></desc>
            <defs><pattern id="winding-grid" width="30" height="30" x="10" y="17" patternUnits="userSpaceOnUse"><path d="M 30 0 H 0 V 30"/></pattern></defs>
            <rect width="500" height="335" fill="url(#winding-grid)"/>
            <path class="winding-axes" d="M 14 167 H 484 M 250 322 V 13 M 478 163 L 484 167 L 478 171 M 246 20 L 250 13 L 254 20"/>
            <text class="winding-axis-label" x="468" y="155">Re</text>
            <text class="winding-axis-label" x="263" y="23">Im</text>
            <g data-winding-plot></g>
          </svg>
          <div class="winding-control-grid">${controlsFor('a', 'A')}${controlsFor('b', 'B')}</div>
        </div>
        <div class="winding-results">
          <h3>逐点相加</h3>
          <p>每个极点的留数乘以它的总绕数。</p>
          <table class="winding-table">
            <caption class="sr-only">极点在各圆的绕数、留数及加权贡献</caption>
            <thead><tr><th scope="col">极点</th><th scope="col">圆 ${math('A')}</th><th scope="col">圆 ${math('B')}</th><th scope="col">总绕数</th><th scope="col">留数</th><th scope="col">贡献</th></tr></thead>
            <tbody data-winding-rows></tbody>
          </table>
          <div class="winding-result" aria-live="polite">
            <span data-winding-sum></span>
            <strong data-winding-exact></strong>
          </div>
          <div class="winding-numeric">
            <label class="winding-select" for="winding-samples">数值积分 · 每条启用圆的采样点
              <select id="winding-samples" data-input><option value="16">16</option><option value="64" selected>64</option><option value="256">256</option></select>
            </label>
            <p data-winding-numeric></p>
            <p>用圆的参数方程做复合中点求积。路径接近极点时，试着增加采样点观察误差。</p>
          </div>
        </div>
      </div>
    </div>
    <div class="winding-theory">
      <div>
        <h3>绕数是净转角除以 ${math(`2${pi}`)}</h3>
        <p>沿路径走完，连续追踪向量 ${math('z-a')} 的辐角。逆时针一圈记 ${math('+1')}，顺时针一圈记 ${math('-1')}。两条路径构成的闭路之和，对同一点的绕数分别相加。</p>
        <p class="winding-equation">${math(String.raw`\operatorname{Ind}(C,a)=\frac{1}{2${pi}${imaginaryUnit}}\oint_C\frac{\mathrm{d}z}{z-a}`)}</p>
      </div>
      <div>
        <h3>用绕数推广留数定理</h3>
        <p>设 ${math('f')} 在开集 ${math('D')} 内除有限个孤立奇点外解析，闭路 ${math('C')} 位于 ${math('D')} 中且避开奇点，并且 ${math('C')} 对 ${math('D')} 外各点的绕数均为 ${math('0')}。则每个奇点按其绕数计权。</p>
        <p class="winding-equation">${math(String.raw`${contourIntegral}=2${pi}${imaginaryUnit}\sum_k \operatorname{Ind}(C,a_k)\allowbreak\operatorname{Res}(f,a_k)`)}</p>
      </div>
    </div>`;

  const element = (part) => root.querySelector(`[data-winding-${part}]`);
  const controls = ['a', 'b'].map((id) => Object.fromEntries(
    ['x', 'radius', 'turns'].map((field) => [field, root.querySelector(`#winding-${id}-${field}`)]),
  ));
  const buttons = [...root.querySelectorAll('[data-winding-preset]')];
  const readouts = [...root.querySelectorAll('[data-circle-output]')];
  const sampleSelect = root.querySelector('#winding-samples');
  const plotDetail = root.querySelector('#winding-plot-detail');
  let activePreset = '';

  function render() {
    const circles = controls.map((inputs) => ({
      x: inputs.x.valueAsNumber,
      radius: inputs.radius.valueAsNumber,
      turns: Number(inputs.turns.value),
    }));

    readouts.forEach((output) => {
      const input = root.querySelector(`#winding-${output.dataset.circleOutput}`);
      output.value = math(input.valueAsNumber.toFixed(2));
    });

    const rows = residuesFor(circles);
    const hit = rows.filter(({ count }) => count === null);
    plotDetail.textContent = rows.map(({ pole, count }) => `极点 ${pole.label}，${count === null ? '在路径上' : `总绕数 ${formatWinding(count)}`}`).join('。');
    element('plot').innerHTML = circles.map(drawCircle).join('') + drawPoles(rows);
    element('rows').innerHTML = rows.map(({ pole, counts, count, weighted }) => `
      <tr>
        <th scope="row"><span class="sr-only">极点 ${pole.label}</span>${math(complexLatex(pole.x, pole.y))}</th>
        ${counts.map((value) => value === null
          ? '<td class="winding-hit">穿过极点</td>'
          : `<td>${math(formatWinding(value))}</td>`).join('')}
        <td>${count === null ? '—' : math(formatWinding(count))}</td>
        <td>${math(complexLatex(pole.re, pole.im))}</td>
        <td>${weighted ? math(complexLatex(weighted.re, weighted.im)) : '—'}</td>
      </tr>`).join('');

    const exact = element('exact');
    if (hit.length) {
      exact.textContent = '普通围道积分未定义';
      exact.classList.add('winding-hit');
      element('sum').textContent = `路径经过极点 ${hit.map(({ pole }) => math(`z=${complexLatex(pole.x, pole.y)}`)).join('、')}`;
      element('numeric').textContent = '每条启用路径都必须避开极点，才能分别积分再相加。';
      return;
    }

    const sum = combineComplex(rows.map(({ weighted }) => weighted));
    const integral = { re: -2 * Math.PI * sum.im, im: 2 * Math.PI * sum.re };
    const samples = Number(sampleSelect.value);
    const numerical = combineComplex(
      circles.filter(({ turns }) => turns).map((circle) => integrateCircle(circle, samples)),
    );
    const error = Math.hypot(integral.re - numerical.re, integral.im - numerical.im);
    const approximate = complexLatex(Number(numerical.re.toFixed(6)), Number(numerical.im.toFixed(6)));

    exact.textContent = math(`${contourIntegral}=${complexLatex(-2 * sum.im, 2 * sum.re, pi)}`);
    exact.classList.remove('winding-hit');
    element('sum').textContent = `加权留数和为 ${math(complexLatex(sum.re, sum.im))}`;
    element('numeric').textContent = `近似值 ${math(approximate)}，绝对误差 ${math(numericalErrorLatex(error))}`;
  }

  function updatePresetState(id) {
    activePreset = id;
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.windingPreset === id));
    });
    element('note').textContent = presets.find((preset) => preset.id === id)?.note ??
      '改变圆心、半径或有向圈数，比较两个圆对每个极点的贡献。';
  }

  function applyPreset(preset) {
    preset.circles.forEach((circle, index) => {
      Object.entries(circle).forEach(([field, value]) => {
        controls[index][field].value = value;
      });
    });
    updatePresetState(preset.id);
    render();
  }

  buttons.forEach((button) => button.addEventListener('click', () => {
    applyPreset(presets.find(({ id }) => id === button.dataset.windingPreset));
  }));
  root.addEventListener('input', ({ target }) => {
    if (!target.matches('[data-input]')) return;
    if (target !== sampleSelect && activePreset) updatePresetState('');
    render();
  });
  applyPreset(presets[0]);
}

const lab = document.getElementById('contour-advanced');
if (lab) mountWindingLab(lab);
