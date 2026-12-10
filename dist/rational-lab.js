// Coefficients in Q(i), with each real and imaginary component reduced independently.
const MAX_COEFFICIENTS = 17;
const MAX_FACTORS = 6;
const MAX_ORDER = 8;
const MAX_TOTAL_ORDER = 16;

function fraction(numerator, denominator = 1n) {
  if (denominator === 0n) throw new Error('分数的分母不能为 0');
  if (numerator === 0n) return { numerator: 0n, denominator: 1n };
  if (denominator < 0n) return fraction(-numerator, -denominator);

  let a = numerator < 0n ? -numerator : numerator;
  let b = denominator;
  while (b !== 0n) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return { numerator: numerator / a, denominator: denominator / a };
}

const rationalZero = fraction(0n);
const rationalOne = fraction(1n);
const complexZero = { re: rationalZero, im: rationalZero };
const complexOne = { re: rationalOne, im: rationalZero };

function addFractions(a, b) {
  return fraction(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
}

function multiplyFractions(a, b) {
  return fraction(a.numerator * b.numerator, a.denominator * b.denominator);
}

function divideFractions(a, b) {
  return fraction(a.numerator * b.denominator, a.denominator * b.numerator);
}

function negateFraction(value) {
  return { numerator: -value.numerator, denominator: value.denominator };
}

function add(a, b) {
  return { re: addFractions(a.re, b.re), im: addFractions(a.im, b.im) };
}

function negate(value) {
  return { re: negateFraction(value.re), im: negateFraction(value.im) };
}

function subtract(a, b) {
  return add(a, negate(b));
}

function multiply(a, b) {
  return {
    re: addFractions(multiplyFractions(a.re, b.re), negateFraction(multiplyFractions(a.im, b.im))),
    im: addFractions(multiplyFractions(a.re, b.im), multiplyFractions(a.im, b.re))
  };
}

function magnitudeSquared(value) {
  return addFractions(multiplyFractions(value.re, value.re), multiplyFractions(value.im, value.im));
}

function divide(a, b) {
  const norm = magnitudeSquared(b);
  const product = multiply(a, { re: b.re, im: negateFraction(b.im) });
  return { re: divideFractions(product.re, norm), im: divideFractions(product.im, norm) };
}

function isZero(value) {
  return value.re.numerator === 0n && value.im.numerator === 0n;
}

function parseFraction(text) {
  if (/^[+-]?\d{1,8}$/.test(text)) return fraction(BigInt(text));

  const ratio = text.match(/^([+-]?\d{1,8})\/(\d{1,8})$/);
  if (ratio) return fraction(BigInt(ratio[1]), BigInt(ratio[2]));

  const decimal = text.match(/^([+-]?)(\d{0,8})\.(\d{1,8})$/);
  if (decimal) {
    const [, sign, whole, places] = decimal;
    return fraction(BigInt(sign + whole + places), 10n ** BigInt(places.length));
  }
  throw new Error('请输入整数、分数、小数或形如 1/2−i 的复数（各数字部分最多 8 位）');
}

export function parseComplex(input) {
  const text = input.normalize('NFKC').replaceAll('−', '-').replace(/\s/g, '');
  if (!text.endsWith('i')) return { re: parseFraction(text), im: rationalZero };

  const withoutI = text.slice(0, -1);
  const imaginaryStart = withoutI.slice(1).search(/[+-]/) + 1;
  const realPart = imaginaryStart ? withoutI.slice(0, imaginaryStart) : '0';
  const imaginaryPart = withoutI.slice(imaginaryStart);
  const imaginaryCoefficient = ['', '+', '-'].includes(imaginaryPart) ? imaginaryPart + '1' : imaginaryPart;
  return { re: parseFraction(realPart), im: parseFraction(imaginaryCoefficient) };
}

function formatFraction(value) {
  const numerator = String(value.numerator).replace('-', '−');
  return value.denominator === 1n ? numerator : `${numerator}/${value.denominator}`;
}

function formatComplexWith(value, formatPart, minus) {
  if (value.im.numerator === 0n) return formatPart(value.re);
  const negative = value.im.numerator < 0n;
  const magnitude = negative ? negateFraction(value.im) : value.im;
  const unit = (magnitude.numerator === magnitude.denominator ? '' : formatPart(magnitude)) + 'i';
  if (value.re.numerator === 0n) return (negative ? minus : '') + unit;
  return formatPart(value.re) + (negative ? ` ${minus} ` : ' + ') + unit;
}

export function formatComplex(value) {
  return formatComplexWith(value, formatFraction, '−');
}

// Multiply a Taylor polynomial by constant + linear·w, dropping powers above the cutoff.
function multiplyLinear(coefficients, constant, linear, cutoff) {
  const result = Array(Math.min(coefficients.length + 1, cutoff + 1)).fill(complexZero);
  for (let power = 0; power < coefficients.length; power += 1) {
    result[power] = add(result[power], multiply(coefficients[power], constant));
    if (power + 1 < result.length) {
      result[power + 1] = add(result[power + 1], multiply(coefficients[power], linear));
    }
  }
  return result;
}

function shiftNumerator(numerator, point, cutoff) {
  let series = [numerator[0]];
  for (const coefficient of numerator.slice(1)) {
    series = multiplyLinear(series, point, complexOne, cutoff);
    series[0] = add(series[0], coefficient);
  }
  return series;
}

// Solve denominator × quotient = numerator in increasing powers of w.
function divideSeries(numerator, denominator, cutoff) {
  const quotient = [];
  for (let power = 0; power <= cutoff; power += 1) {
    let remaining = numerator[power] ?? complexZero;
    for (let term = 1; term <= power && term < denominator.length; term += 1) {
      remaining = subtract(remaining, multiply(denominator[term], quotient[power - term]));
    }
    quotient.push(divide(remaining, denominator[0]));
  }
  return quotient;
}

function finiteResult(numerator, factors, point) {
  const { order, value } = point;
  const shiftedNumerator = shiftNumerator(numerator, value, order);
  let otherFactors = [complexOne];
  for (const factor of factors) {
    if (factor === point) continue;
    const distance = subtract(value, factor.value);
    for (let power = 0; power < factor.order; power += 1) {
      otherFactors = multiplyLinear(otherFactors, distance, complexOne, order);
    }
  }

  const quotient = divideSeries(shiftedNumerator, otherFactors, order);
  const firstNonzero = quotient.slice(0, order).findIndex(coefficient => !isZero(coefficient));
  return {
    ...point,
    actualOrder: firstNonzero === -1 ? 0 : order - firstNonzero,
    quotient,
    residue: quotient[order - 1],
    numeratorConstant: shiftedNumerator[0],
    denominatorConstant: otherFactors[0]
  };
}

function infinityResult(numerator, factors, denominatorDegree, zeroNumerator) {
  const numeratorDegree = numerator.length - 1;
  const exponent = denominatorDegree - numeratorDegree;
  const neededPower = 1 - exponent;
  let coefficient = complexZero;
  if (!zeroNumerator && neededPower >= 0) {
    // A(w) uses the original descending coefficients as ascending powers of w.
    let reversedDenominator = [complexOne];
    for (const factor of factors) {
      for (let power = 0; power < factor.order; power += 1) {
        reversedDenominator = multiplyLinear(reversedDenominator, complexOne, negate(factor.value), neededPower);
      }
    }
    coefficient = divideSeries(numerator, reversedDenominator, neededPower)[neededPower];
  }
  return { exponent, neededPower, coefficient, residue: negate(coefficient) };
}

function parseNumerator(input) {
  const fields = input.normalize('NFKC').split(',');
  if (fields.length > MAX_COEFFICIENTS) throw new Error(`分子最多输入 ${MAX_COEFFICIENTS} 个系数（16 次）`);
  const coefficients = fields.map((field, index) => {
    try {
      return parseComplex(field);
    } catch (error) {
      throw new Error(`分子第 ${index + 1} 个系数：${error.message}`);
    }
  });
  const firstNonzero = coefficients.findIndex(value => !isZero(value));
  return firstNonzero === -1 ? [complexZero] : coefficients.slice(firstNonzero);
}

function parseFactors(input) {
  if (input.length > MAX_FACTORS) throw new Error(`最多输入 ${MAX_FACTORS} 行因子`);
  const byPoint = new Map();
  let totalOrder = 0;
  input.forEach(({ point, order }, index) => {
    let value;
    try {
      value = parseComplex(point);
    } catch (error) {
      throw new Error(`第 ${index + 1} 行中心：${error.message}`);
    }
    const exponent = String(order).normalize('NFKC').trim();
    const multiplicity = Number(exponent);
    if (!/^\d+$/.test(exponent) || multiplicity < 1 || multiplicity > MAX_ORDER) {
      throw new Error(`第 ${index + 1} 行重数请输入 1 到 ${MAX_ORDER} 的整数`);
    }
    const label = formatComplex(value);
    const previous = byPoint.get(label);
    if (previous) {
      previous.order += multiplicity;
    } else {
      byPoint.set(label, { value, label, order: multiplicity });
    }
    totalOrder += multiplicity;
  });
  if (totalOrder > MAX_TOTAL_ORDER) throw new Error(`分母总次数最多为 ${MAX_TOTAL_ORDER}`);
  return { factors: [...byPoint.values()], denominatorDegree: totalOrder };
}

export function analyzeRational(numeratorInput, factorInput) {
  const numerator = parseNumerator(numeratorInput);
  const { factors, denominatorDegree } = parseFactors(factorInput);
  const zeroNumerator = numerator.length === 1 && isZero(numerator[0]);
  const finite = factors.map(point => finiteResult(numerator, factors, point));
  const infinity = infinityResult(numerator, factors, denominatorDegree, zeroNumerator);
  const finiteSum = finite.reduce((sum, point) => add(sum, point.residue), complexZero);
  return { numerator, zeroNumerator, denominatorDegree, finite, infinity, finiteSum, total: add(finiteSum, infinity.residue) };
}

const PRESETS = [
  { title: '混合极点', numerator: '1', factors: [['0', 2], ['1', 1]] },
  { title: '约分与可去', numerator: '1, -2, 1', factors: [['1', 2], ['-2', 1]] },
  { title: '共轭复极点', numerator: '1, 2', factors: [['i', 1], ['-i', 1]] },
  { title: '分数系数', numerator: '1/2, 1/3-2/3i', factors: [['1/2+i', 2], ['-1/3', 1]] },
  { title: '假分式', numerator: '1, 0, -2, 1', factors: [['1', 2]] }
];

function inlineMath(formula) {
  return String.raw`\(${formula}\)`;
}

function displayMath(formula) {
  return String.raw`\[${formula}\]`;
}

function fractionLatex(value) {
  if (value.denominator === 1n) return String(value.numerator);
  const sign = value.numerator < 0n ? '-' : '';
  const magnitude = value.numerator < 0n ? -value.numerator : value.numerator;
  return String.raw`${sign}\frac{${magnitude}}{${value.denominator}}`;
}

function complexLatex(value) {
  return formatComplexWith(value, fractionLatex, '-');
}

function powerLatex(base, exponent) {
  if (exponent === 0) return '1';
  return exponent === 1 ? base : `${base}^{${exponent}}`;
}

function numeratorLatex(coefficients) {
  const degree = coefficients.length - 1;
  const terms = [];
  coefficients.forEach((coefficient, index) => {
    if (isZero(coefficient)) return;
    const exponent = degree - index;
    if (coefficient.im.numerator !== 0n) {
      const label = complexLatex(coefficient);
      terms.push(String.raw`${terms.length ? ' + ' : ''}\left(${label}\right)${exponent ? powerLatex('z', exponent) : ''}`);
      return;
    }
    const negative = coefficient.re.numerator < 0n;
    const sign = negative ? (terms.length ? ' - ' : '-') : (terms.length ? ' + ' : '');
    const magnitude = negative ? negateFraction(coefficient.re) : coefficient.re;
    const implicitOne = exponent > 0 && magnitude.numerator === magnitude.denominator;
    const number = implicitOne ? '' : fractionLatex(magnitude);
    terms.push(sign + number + (exponent ? powerLatex('z', exponent) : ''));
  });
  return terms.join('') || '0';
}

function factorLatex(point) {
  if (isZero(point.value)) return powerLatex('z', point.order);
  const hasTwoParts = point.value.re.numerator !== 0n && point.value.im.numerator !== 0n;
  if (hasTwoParts) return powerLatex(String.raw`\left(z-\left(${complexLatex(point.value)}\right)\right)`, point.order);
  const negative = point.value.re.numerator < 0n || point.value.im.numerator < 0n;
  const offset = complexLatex(negative ? negate(point.value) : point.value);
  return powerLatex(String.raw`\left(z ${negative ? '+' : '-'} ${offset}\right)`, point.order);
}

function rationalLatex(numerator, factors) {
  const top = numeratorLatex(numerator);
  return factors.length ? String.raw`\frac{${top}}{${factors.map(factorLatex).join(String.raw`\,`)}}` : top;
}

function presetButton(preset, index) {
  const numerator = parseNumerator(preset.numerator);
  const { factors } = parseFactors(preset.factors.map(([point, order]) => ({ point, order })));
  return `<button type="button" data-preset="${index}" aria-label="${preset.title}" aria-pressed="false">
    <span>${preset.title}</span>
    <span class="rational-preset-formula">${inlineMath(rationalLatex(numerator, factors))}</span>
  </button>`;
}

function exactRadius(finite, point) {
  let nearest;
  let nearestSquare;
  for (const other of finite) {
    if (other === point || other.actualOrder === 0) continue;
    const difference = subtract(point.value, other.value);
    const squared = magnitudeSquared(difference);
    if (!nearestSquare || squared.numerator * nearestSquare.denominator < nearestSquare.numerator * squared.denominator) {
      nearestSquare = squared;
      nearest = difference;
    }
  }
  if (!nearest) return null;
  if (nearest.re.numerator !== 0n && nearest.im.numerator !== 0n) {
    return String.raw`\sqrt{${fractionLatex(nearestSquare)}}`;
  }
  const nonzero = nearest.re.numerator === 0n ? nearest.im : nearest.re;
  return fractionLatex(nonzero.numerator < 0n ? negateFraction(nonzero) : nonzero);
}

function finiteDetail(point, data) {
  const radius = exactRadius(data.finite, point);
  const residue = complexLatex(point.residue);
  const center = complexLatex(point.value);
  const classification = point.actualOrder === 0 ? '可去奇点' : `${point.actualOrder} 阶极点`;
  const cancellation = point.order - point.actualOrder;
  let reason = `分母在此处的重数为 ${point.order}，分子在该点非零。`;
  if (cancellation > 0) {
    reason = point.actualOrder === 0
      ? `分母在此处的重数为 ${point.order}，相应因子完全约去。解析延拓后的函数值为 ${inlineMath(complexLatex(point.quotient[point.order]))}。`
      : `分母在此处的重数为 ${point.order}，约去 ${cancellation} 个因子后，还剩 ${point.actualOrder} 阶极点。`;
  }
  const annulus = inlineMath(String.raw`0 < \lvert w\rvert < ${radius ?? String.raw`\infty`}`);
  const windowNote = radius === null ? '其余有限点无极点' : '最近的其余极点决定上界';
  const coefficientRows = point.quotient.slice(0, point.order).map((value, index) => {
    const power = index - point.order;
    const residueRow = power === -1;
    return `<tr${residueRow ? ' class="rational-residue-row"' : ''}><th scope="row">${inlineMath(powerLatex('w', power))}</th><td>${inlineMath(complexLatex(value))}</td><td>${residueRow ? '留数' : '主部系数'}</td></tr>`;
  }).join('');
  const removedPower = powerLatex('w', point.order);
  return `
    <div class="rational-detail-heading">
      <h4>${inlineMath(`z = ${center}`)} <span class="rational-classification">${classification}</span></h4>
      <strong>留数 <span class="rational-residue-value">${inlineMath(residue)}</span></strong>
    </div>
    <p>${reason}</p>
    <p class="rational-radius">展开范围 ${annulus}（${windowNote}）</p>
    <div class="rational-equation-scroll">
      <table class="rational-coefficients">
        <caption>以 ${inlineMath('w = z - a')} 展开的负幂系数</caption>
        <thead><tr><th scope="col">幂次</th><th scope="col">系数</th><th scope="col">含义</th></tr></thead>
        <tbody>${coefficientRows}</tbody>
      </table>
    </div>
    <details class="rational-derivation">
      <summary>查看系数怎么算</summary>
      <ol>
        <li>令 ${inlineMath(String.raw`w = z - \left(${center}\right)`)}，先把分母写成 ${inlineMath(`${removedPower} B(w)`)}。其余因子组成的 ${inlineMath('B(w)')} 满足 ${inlineMath(String.raw`B(0) = ${complexLatex(point.denominatorConstant)} \ne 0`)}。</li>
        <li>分子 ${inlineMath('A(w) = P(a + w)')} 的常数项为 ${inlineMath(complexLatex(point.numeratorConstant))}。设 ${inlineMath(String.raw`A/B = \sum_{k=0}^{\infty} c_k w^k`)}，比较 ${inlineMath(String.raw`B\cdot(A/B) = A`)} 的系数，得到
          <div class="rational-equation-scroll">${displayMath(String.raw`c_k = \frac{A_k - \sum_{j=1}^{k} B_j c_{k-j}}{B_0}`)}</div>
        </li>
        <li>从 ${inlineMath(`c_0 = ${complexLatex(point.quotient[0])}`)} 开始递推。除回 ${inlineMath(removedPower)} 后，${inlineMath(`c_{${point.order - 1}}`)} 成为 ${inlineMath('w^{-1}')} 的系数，等于 ${inlineMath(residue)}。</li>
      </ol>
    </details>`;
}

function infinityDetail(data) {
  const { exponent, neededPower, coefficient, residue } = data.infinity;
  let calculation;
  if (data.zeroNumerator) {
    calculation = '分子恒为零，所有洛朗系数都为零。';
  } else {
    const implication = neededPower < 0
      ? `最低幂次为 ${inlineMath(String(exponent))}，所以没有 ${inlineMath('w^1')} 项。`
      : `取 ${inlineMath('A(w)/B(w)')} 的 ${inlineMath(powerLatex('w', neededPower))} 系数，得到 ${inlineMath(complexLatex(coefficient))}。`;
    const ratio = String.raw`\frac{A(w)}{B(w)}`;
    const expansion = exponent === 0 ? ratio : String.raw`${powerLatex('w', exponent)} \cdot ${ratio}`;
    calculation = `分子次数 ${data.numerator.length - 1}，分母次数 ${data.denominatorDegree}。代入 ${inlineMath('z = 1/w')} 后得到 ${inlineMath(expansion)}，其中 ${inlineMath('B(0) = 1')}。${implication}`;
  }
  const residueLatex = complexLatex(residue);
  const check = String.raw`\sum_{a\in\mathbb{C}} \operatorname{Res}(f,a) + \operatorname{Res}(f,\infty) = \left(${complexLatex(data.finiteSum)}\right) + \left(${residueLatex}\right) = ${complexLatex(data.total)}`;
  return `
    <div class="rational-detail-heading">
      <h4>无穷远点</h4>
      <strong>留数 <span class="rational-residue-value">${inlineMath(residueLatex)}</span></strong>
    </div>
    <p>${calculation}</p>
    <div class="rational-infinity-formula rational-equation-scroll">${displayMath(String.raw`\operatorname{Res}(f,\infty) = -[w^1]f(1/w) = ${residueLatex}`)}</div>
    <p>变量代换时 ${inlineMath(String.raw`dz = -\frac{dw}{w^2}`)}。因此要在 ${inlineMath(String.raw`-\frac{f(1/w)}{w^2}`)} 中取 ${inlineMath('w^{-1}')} 的系数。</p>
    <p>独立校验</p>
    <div class="rational-equation-scroll">${displayMath(check)}</div>`;
}

function mountRationalLab(section) {
  section.innerHTML = `
    <div class="section-wrap">
      <div class="section-heading">
        <h2 id="rational-lab-title">精确留数计算台</h2>
        <p>输入一个有理函数，查看各点的洛朗主部、实际极点阶数和无穷远留数。实部和虚部都用精确分数运算。</p>
      </div>
      <div class="rational-workbench">
        <form class="rational-editor" novalidate>
          <h3>定义函数</h3>
          <div class="rational-presets" role="group" aria-label="示例函数">
            ${PRESETS.map(presetButton).join('')}
          </div>
          <label for="rational-numerator">分子 ${inlineMath('P(z)')} 的系数</label>
          <input id="rational-numerator" type="text" maxlength="1000" autocomplete="off" spellcheck="false" aria-label="分子 P(z) 的系数" aria-describedby="rational-numerator-hint">
          <p class="rational-hint" id="rational-numerator-hint">从最高次到常数项，以逗号隔开。输入 <code>1, 0, −2</code> 表示 ${inlineMath('z^2 - 2')}。系数可用 <code>1/2</code>、<code>0.25</code> 或 <code>1/2−i</code>。</p>
          <fieldset class="rational-factors">
            <legend>分母因子</legend>
            <p class="rational-hint">一行是 ${inlineMath('(z - a)^m')}。相同的中心会合并。移除所有因子可输入多项式。</p>
            <div class="rational-factor-heading" aria-hidden="true"><span>中心 ${inlineMath('a')}</span><span>重数 ${inlineMath('m')}</span></div>
            <div id="rational-factor-list"></div>
            <button class="rational-add" type="button" id="rational-add-factor">＋ 添加因子</button>
          </fieldset>
          <p class="rational-hint">分子最高 16 次，分母最多 ${MAX_FACTORS} 行，总次数最多 ${MAX_TOTAL_ORDER}。分母有额外常数倍时，可先把它除进分子。</p>
          <button class="button button-primary rational-submit" type="submit">计算留数 <span aria-hidden="true">↗</span></button>
          <p class="rational-error" role="alert" hidden></p>
        </form>
        <div class="rational-output">
          <h3>展开结果</h3>
          <p class="rational-status" role="status"></p>
          <div class="rational-rendered">
            <div class="rational-function rational-equation-scroll"></div>
            <div class="rational-point-picker" role="group" aria-label="选择展开点"></div>
            <div class="rational-detail"></div>
          </div>
        </div>
      </div>
    </div>`;

  const form = section.querySelector('form');
  const numerator = section.querySelector('#rational-numerator');
  const factorList = section.querySelector('#rational-factor-list');
  const addButton = section.querySelector('#rational-add-factor');
  const status = section.querySelector('.rational-status');
  const errorNotice = section.querySelector('.rational-error');
  const functionPreview = section.querySelector('.rational-function');
  const pointPicker = section.querySelector('.rational-point-picker');
  const detail = section.querySelector('.rational-detail');
  const presets = [...section.querySelectorAll('[data-preset]')];
  let data;
  let selectedPoint = 0;

  function updateRows() {
    const rows = [...factorList.children];
    rows.forEach((row, index) => {
      row.querySelector('.rational-center').setAttribute('aria-label', `第 ${index + 1} 行中心 a`);
      row.querySelector('.rational-order').setAttribute('aria-label', `第 ${index + 1} 行重数 m`);
      row.querySelector('.rational-remove').setAttribute('aria-label', `移除第 ${index + 1} 行因子`);
    });
    addButton.disabled = rows.length >= MAX_FACTORS;
  }

  function appendFactor(point = '', order = 1) {
    const row = document.createElement('div');
    row.className = 'rational-factor-row';
    row.innerHTML = `
      <input class="rational-center" type="text" maxlength="80" autocomplete="off" spellcheck="false" placeholder="如 i 或 1/2">
      <input class="rational-order" type="text" inputmode="numeric" maxlength="1" autocomplete="off">
      <button class="rational-remove" type="button"><span aria-hidden="true">×</span></button>`;
    row.querySelector('.rational-center').value = point;
    row.querySelector('.rational-order').value = order;
    factorList.append(row);
    updateRows();
    return row;
  }

  function setPreset(index) {
    presets.forEach((button, buttonIndex) => button.setAttribute('aria-pressed', String(buttonIndex === index)));
  }

  function showPending() {
    setPreset(-1);
    status.textContent = '输入已修改。点击「计算留数」更新下方结果。';
    errorNotice.hidden = true;
  }

  function renderPoint(index) {
    selectedPoint = index;
    [...pointPicker.children].forEach((button, buttonIndex) => {
      button.setAttribute('aria-pressed', String(buttonIndex === index));
    });
    detail.innerHTML = index === data.finite.length ? infinityDetail(data) : finiteDetail(data.finite[index], data);
  }

  function calculate(resetPoint = false) {
    let nextData;
    try {
      nextData = analyzeRational(numerator.value, [...factorList.children].map(row => ({
        point: row.querySelector('.rational-center').value,
        order: row.querySelector('.rational-order').value
      })));
    } catch (error) {
      errorNotice.textContent = error.message;
      errorNotice.hidden = false;
      return;
    }

    const previousLabel = resetPoint ? undefined : data?.finite[selectedPoint]?.label;
    const wasInfinity = !resetPoint && selectedPoint === data?.finite.length;
    data = nextData;
    errorNotice.hidden = true;
    functionPreview.textContent = displayMath(`f(z) = ${rationalLatex(data.numerator, data.finite)}`);
    const points = data.finite.map((point, index) => `<button type="button" data-point="${index}" aria-label="z = ${point.label}">${inlineMath(`z = ${complexLatex(point.value)}`)}</button>`);
    points.push(`<button type="button" data-point="${data.finite.length}" aria-label="∞ 无穷远">${inlineMath(String.raw`\infty`)} 无穷远</button>`);
    pointPicker.innerHTML = points.join('');
    const pointIndex = wasInfinity ? data.finite.length : data.finite.findIndex(point => point.label === previousLabel);
    renderPoint(Math.max(0, pointIndex));
    const poles = data.finite.filter(point => point.actualOrder > 0).length;
    status.textContent = `找到 ${poles} 个有限极点。选择展开点查看计算步骤。`;
  }

  function loadPreset(index) {
    const preset = PRESETS[index];
    setPreset(index);
    numerator.value = preset.numerator;
    factorList.replaceChildren();
    preset.factors.forEach(([point, order]) => appendFactor(point, order));
    calculate(true);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  form.addEventListener('input', showPending);
  presets.forEach((button, index) => button.addEventListener('click', () => loadPreset(index)));
  addButton.addEventListener('click', () => {
    appendFactor().querySelector('.rational-center').focus();
    showPending();
  });
  factorList.addEventListener('click', event => {
    const button = event.target.closest('.rational-remove');
    if (!button) return;
    const row = button.closest('.rational-factor-row');
    const neighbor = row.nextElementSibling ?? row.previousElementSibling;
    row.remove();
    updateRows();
    (neighbor?.querySelector('.rational-center') ?? addButton).focus();
    showPending();
  });
  pointPicker.addEventListener('click', event => {
    const button = event.target.closest('[data-point]');
    if (button) renderPoint(Number(button.dataset.point));
  });
  loadPreset(0);
}

if (typeof document !== 'undefined') {
  const section = document.querySelector('#rational-lab');
  if (section) mountRationalLab(section);
}
