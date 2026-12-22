import {
  fraction, rationalZero, complexZero, complexOne, multiplyFractions, negateFraction, add, negate,
  subtract, multiply, magnitudeSquared, divide, isZero, parseFraction, parseComplex,
  formatComplexWith, formatComplex
} from './exact-complex.js';
import { readPolynomials } from './polynomial-input.js';
export { parseComplex, formatComplex } from './exact-complex.js';
import { arrowTransform } from './geometry.js';

// Coefficients in Q(i), with each real and imaginary component reduced independently.
const MAX_COEFFICIENTS = 17;
const MAX_FACTORS = 6;
const MAX_ORDER = 8;
const MAX_TOTAL_ORDER = 16;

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

// Multiply descending-power polynomial by (z - a).
function multiplyDescByLinear(poly, a) {
  const negA = negate(a);
  const out = Array(poly.length + 1).fill(complexZero);
  for (let i = 0; i < poly.length; i += 1) {
    out[i] = add(out[i], poly[i]);
    out[i + 1] = add(out[i + 1], multiply(poly[i], negA));
  }
  return out;
}

// Exact polynomial quotient of numerator by monic denominator in descending powers.
export function partialFractions(data) {
  let denom = [complexOne];
  for (const point of data.finite) {
    for (let k = 0; k < point.order; k += 1) {
      denom = multiplyDescByLinear(denom, point.value);
    }
  }
  const numLen = data.numerator.length;
  const denLen = denom.length;
  let polynomial = [complexZero];
  if (!data.zeroNumerator && numLen >= denLen) {
    const rem = data.numerator.slice();
    const qLen = numLen - denLen + 1;
    polynomial = Array(qLen).fill(complexZero);
    for (let i = 0; i < qLen; i += 1) {
      const lead = rem[i];
      polynomial[i] = lead;
      for (let j = 0; j < denLen; j += 1) {
        rem[i + j] = subtract(rem[i + j], multiply(lead, denom[j]));
      }
    }
    const firstNz = polynomial.findIndex(c => !isZero(c));
    polynomial = firstNz === -1 ? [complexZero] : polynomial.slice(firstNz);
  }
  const terms = [];
  for (const point of data.finite) {
    if (point.actualOrder === 0) continue;
    for (let j = point.actualOrder; j >= 1; j -= 1) {
      const coeff = point.quotient[point.order - j];
      if (!isZero(coeff)) terms.push({ point: point.value, order: j, coeff });
    }
  }
  return { polynomial, terms };
}

function partialFractionLatex(data) {
  const { polynomial, terms } = partialFractions(data);
  const parts = [];
  const hasPoly = !(polynomial.length === 1 && isZero(polynomial[0]));
  if (hasPoly) parts.push(numeratorLatex(polynomial));
  for (const term of terms) {
    const base = factorLatex({ value: term.point, order: term.order });
    if (term.coeff.im.numerator !== 0n) {
      parts.push(String.raw`${parts.length ? ' + ' : ''}\frac{${complexLatex(term.coeff)}}{${base}}`);
      continue;
    }
    const negative = term.coeff.re.numerator < 0n;
    const sign = negative ? (parts.length ? ' - ' : '-') : (parts.length ? ' + ' : '');
    const mag = negative ? negateFraction(term.coeff.re) : term.coeff.re;
    parts.push(String.raw`${sign}\frac{${fractionLatex(mag)}}{${base}}`);
  }
  return parts.join('') || '0';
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
  return `<button type="button" data-preset="${index}" aria-pressed="false">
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
    return `<tr${residueRow ? ' class="rational-residue-row"' : ''}><th scope="row"><span class="sr-only">w 的 ${power} 次幂</span>${inlineMath(powerLatex('w', power))}</th><td>${inlineMath(complexLatex(value))}</td><td>${residueRow ? '留数' : '主部系数'}</td></tr>`;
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

// Compare squared distances as rational numbers, including arbitrarily close boundary cases.
// The result is stored as the complex coefficient of π, so no floating point is needed.
export function analyzeCircle(data, centerText, radiusText, turns) {
  let center, radius;
  try { center = parseComplex(centerText); }
  catch (error) { throw new Error('圆心输入有误。' + error.message); }
  try { radius = parseFraction(radiusText.trim().normalize('NFKC').replaceAll('−','-')); }
  catch { throw new Error('半径请填正整数、分数或小数，分母不能为零。'); }
  if (radius.numerator <= 0n) throw new Error('半径必须大于零。');
  if (!Number.isSafeInteger(turns) || !turns || Math.abs(turns)>3) throw new Error('请选择一到三圈和绕行方向。');
  const square = multiplyFractions(radius,radius);
  const rows = data.finite.map(point => {
    const delta = subtract(point.value,center);
    const distance = magnitudeSquared(delta);
    const diff = distance.numerator*square.denominator - square.numerator*distance.denominator;
    const position = diff < 0n ? 'inside' : diff > 0n ? 'outside' : 'boundary';
    const crossing = position === 'boundary' && point.actualOrder > 0;
    const weight = crossing ? null : position === 'inside' && point.actualOrder ? turns : 0;
    const contribution = crossing ? null : multiply(point.residue,{ re: fraction(BigInt(weight)), im: rationalZero });
    return { point, delta, distance, position, contribution };
  });
  const valid = rows.every(row => row.contribution !== null);
  const sum = valid ? rows.reduce((acc,row)=>add(acc,row.contribution),complexZero) : null;
  const coefficient = valid ? multiply(sum,{re:rationalZero,im:fraction(2n)}) : null;
  return { center, radius, square, rows, turns, sum, coefficient };
}

const circleEditor = String.raw`
  <section class="exact-circle" id="exact-circle" aria-labelledby="exact-heading">
    <div>
      <h3 id="exact-heading">对这个函数做圆周积分</h3>
      <div id="circle-function" class="rational-equation-scroll"></div>
      <p>路径取 \(|z-c|=r\)。输入复圆心和正半径，比较距离平方，避免小数舍入把极点误判在圆周上。</p>
    </div>
    <form class="exact-controls" aria-label="精确圆周积分">
      <label>圆心 \(c\)<input id="exact-center" type="text" value="0" maxlength="72" autocomplete="off" spellcheck="false"></label>
      <label>半径 \(r\)<input id="exact-radius" type="text" value="1/2" maxlength="24" autocomplete="off"></label>
      <label>有向圈数<select id="exact-turns">
        <option value="1">逆时针 1 圈</option><option value="2">逆时针 2 圈</option><option value="3">逆时针 3 圈</option>
        <option value="-1">顺时针 1 圈</option><option value="-2">顺时针 2 圈</option><option value="-3">顺时针 3 圈</option>
      </select></label>
      <button type="submit" class="button button-dark">计算积分</button>
    </form>
    <p class="exact-notice" role="status"></p>
    <div class="exact-body">
      <figure><svg id="exact-plot" viewBox="0 0 320 292" role="img" aria-label="以圆心为原点的围道与各点相对位置，编号见表"></svg>
        <figcaption>以圆心为参照，点号对应表格。图形按比例缩放，极近的点可能重叠，请以表格的精确比较为准。</figcaption>
      </figure>
      <div class="exact-result"></div>
    </div>
  </section>`;

function circlePicture({rows,radius,turns}) {
  const fromFraction = v => Number(v.numerator)/Number(v.denominator);
  const r = fromFraction(radius);
  const scale = 119/Math.max(r, ...rows.map(row => Math.sqrt(fromFraction(row.distance))));
  const markers = rows.map(({point,position,delta},i) => {
    const x = 160 + scale*fromFraction(delta.re);
    const y = 146 - scale*fromFraction(delta.im);
    const color = !point.actualOrder ? '#d0d5df' : position==='boundary' ? '#ffbf52' :
      position==='inside' ? '#ff8f6a' : '#9fe7d9';
    return `<g transform="translate(${x} ${y})"><circle r="6" fill="${color}" stroke="#121923" stroke-width="2"/>
      <text x="9" y="-8" fill="${color}" font-size="15">${i+1}</text></g>`;
  });
  return `<path d="M13 146H307 M160 8V284" stroke="#50616c"/>
    <circle cx="160" cy="146" r="${r*scale}" stroke="#7edacb" stroke-width="2" fill="#7edacb18"/>
    ${r*scale>12 ? `<path d="M-8 -5 4 0 -8 5" transform="${arrowTransform(160,146,r*scale,Math.sign(turns))}" stroke="#7edacb" fill="none" stroke-width="2.5"/>` : ''}
    <text x="146" y="161" font-size="14" font-style="italic" fill="#d6dfe1">c</text>
    ${markers.join('')}`;
}

function integralLatex(coefficient) {
  const terms = [];
  for (const [value,unit] of [[coefficient.re,''],[coefficient.im,'i']]) {
    if (!value.numerator) continue;
    const negative = value.numerator < 0n;
    const magnitude = negative ? negateFraction(value) : value;
    const size = magnitude.numerator === magnitude.denominator ? '' : fractionLatex(magnitude);
    const sign = negative ? '-' : terms.length ? '+' : '';
    terms.push(String.raw`${sign}${size}\pi ${unit}`);
  }
  return terms.join('') || '0';
}

function circleDetails({rows, square, sum, coefficient}) {
  const tags = {inside:'圈内', outside:'圈外', boundary:'圆周上'};
  const table = rows.map(({point, distance, position, contribution},i) => {
    const symbol = {inside:'\\lt',outside:'\\gt',boundary:'='}[position];
    const comparison = inlineMath(`${fractionLatex(distance)} ${symbol} ${fractionLatex(square)}`);
    return `<tr>
      <th scope="row">${i+1}　${inlineMath(complexLatex(point.value))}</th>
      <td>${comparison}</td>
      <td>${tags[position]}${point.actualOrder ? '' : ' · 可去'}</td>
      <td>${inlineMath(complexLatex(point.residue))}</td>
      <td>${contribution ? inlineMath(complexLatex(contribution)) : '未定义'}</td></tr>`;
  }).join('');
  const result = sum === null ? '<strong>圆周穿过极点，普通围道积分未定义。</strong> 移动圆心或改变半径再试。' :
    `加权留数和 ${inlineMath('S='+complexLatex(sum))}
      ${displayMath(String.raw`\oint_C f(z)\,\mathrm dz=2\pi i S=${integralLatex(coefficient)}`)}`;
  return `${rows.length ? `<div class="rational-equation-scroll" tabindex="0" role="region" aria-label="距离和贡献表">
    <table class="rational-coefficients"><thead><tr><th>点号与中心</th><th>${inlineMath('|a-c|^2')} 与 ${inlineMath('r^2')}</th><th>位置</th><th>留数</th><th>加权贡献</th></tr></thead>
    <tbody>${table}</tbody></table></div>` : '<p>多项式在整个复平面解析，闭路积分为零。</p>'}
    ${rows.some(row=>!row.point.actualOrder) ? '<p>可去奇点按补值后的解析延拓计算，即使落在圆周上也没有极点贡献。</p>' : ''}
    <p>圈内每个极点的留数乘上有向圈数，再相加。顺时针取负，逆时针取正。</p>
    <div class="exact-formula" role="status">${result}</div>`;
}

function mountCircle(section) {
  const editor = section.querySelector('.exact-controls');
  const notice = section.querySelector('.exact-notice');
  const body = section.querySelector('.exact-body');
  let data;
  function render() {
    if (!data) return;
    try {
      const result = analyzeCircle(data,editor.querySelector('#exact-center').value,
        editor.querySelector('#exact-radius').value,Number(editor.querySelector('#exact-turns').value));
      notice.textContent = '';
      body.hidden = false;
      body.querySelector('svg').innerHTML = circlePicture(result);
      body.querySelector('.exact-result').innerHTML = circleDetails(result);
    } catch (error) {
      notice.textContent = error.message;
      body.hidden = true;
    }
  }
  editor.addEventListener('submit', event => { event.preventDefault(); render(); });
  editor.addEventListener('input', () => {
    if (!data) return;
    notice.textContent = '路径已修改，点击「计算积分」更新结果。';
    body.hidden = true;
  });
  return value => {
    data = value;
    section.querySelector('#circle-function').textContent = data ?
      inlineMath(String.raw`\displaystyle f(z)=${rationalLatex(data.numerator,data.finite)}`) : '';
    editor.querySelector('button').disabled = !data;
    if (data) render();
    else {
      notice.textContent = '函数已修改，请先在上方重新计算留数。';
      body.hidden = true;
    }
  };
}


function mountRationalLab(section) {
  section.innerHTML = `
    <div class="section-wrap">
      <div class="section-heading">
        <h2 id="rational-lab-title">精确留数计算台</h2>
        <p>输入一个有理函数，查看各点的洛朗主部、实际极点阶数和无穷远留数。实部和虚部都用精确分数运算。</p>
      </div>
      <form class="polynomial-entry" aria-label="按算式填写有理函数">
        <h3>直接写分子和分母</h3>
        <p>试试下方算式。载入后会自动拆成系数和线性因子，也可以直接在下方手填。</p>
        <div class="poly-fields">
          <label>分子算式<input name="top" type="text" value="z+2" maxlength="160" autocomplete="off" spellcheck="false" autocapitalize="off"></label>
          <label>分母算式<input name="bottom" type="text" value="z^2+1" maxlength="160" autocomplete="off" spellcheck="false" autocapitalize="off"></label>
          <button class="button button-dark" type="submit">载入并计算</button>
        </div>
        <details><summary>输入示例与适用范围</summary>
          <p>支持 <code>z</code>、<code>i</code>、括号、乘法、非负整数次幂与分数系数。用 <code>1/2*z</code> 表示 ${inlineMath('z/2')}。高次分母请写成一次、二次因子及其幂的乘积，根的实部与虚部须为有理数。超出范围时不会用近似根代替。</p>
          <div class="poly-samples">
            <button type="button" data-top="z^2-1" data-bottom="(z-1)^2">约分降阶</button>
            <button type="button" data-top="1" data-bottom="z(z-1)(z+2)">三个极点</button>
            <button type="button" data-top="z+2" data-bottom="z^2+1">共轭复根</button>
            <button type="button" data-top="1" data-bottom="(z^2+4)^2">重复二次因子</button>
          </div>
        </details>
        <p class="poly-message" role="status"></p>
      </form>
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
            <div class="rational-pf rational-equation-scroll"></div>
            <div class="rational-point-picker" role="group" aria-label="选择展开点"></div>
            <div class="rational-detail"></div>
          </div>
        </div>
      </div>
      ${circleEditor}
    </div>`;

  const updateCircle = mountCircle(section);
  const rendered = section.querySelector('.rational-rendered');
  const form = section.querySelector('.rational-editor');
  const numerator = section.querySelector('#rational-numerator');
  const factorList = section.querySelector('#rational-factor-list');
  const addButton = section.querySelector('#rational-add-factor');
  const status = section.querySelector('.rational-status');
  const errorNotice = section.querySelector('.rational-error');
  const functionPreview = section.querySelector('.rational-function');
  const pfPreview = section.querySelector('.rational-pf');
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
    message.textContent = '';
    rendered.hidden = true;
    updateCircle(null);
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
      rendered.hidden = true;
      updateCircle(null);
      errorNotice.textContent = error.message;
      errorNotice.hidden = false;
      return;
    }

    const previousLabel = resetPoint ? undefined : data?.finite[selectedPoint]?.label;
    const wasInfinity = !resetPoint && selectedPoint === data?.finite.length;
    data = nextData;
    rendered.hidden = false;
    updateCircle(data);
    errorNotice.hidden = true;
    functionPreview.textContent = displayMath(`f(z) = ${rationalLatex(data.numerator, data.finite)}`);
    pfPreview.innerHTML = `<span class="rational-pf-label">部分分式展开</span>${displayMath(partialFractionLatex(data))}`;
    const points = data.finite.map((point, index) => `<button type="button" data-point="${index}" aria-label="z = ${point.label}">${inlineMath(`z = ${complexLatex(point.value)}`)}</button>`);
    points.push(`<button type="button" data-point="${data.finite.length}" aria-label="∞ 无穷远">${inlineMath(String.raw`\infty`)} 无穷远</button>`);
    pointPicker.innerHTML = points.join('');
    const pointIndex = wasInfinity ? data.finite.length : data.finite.findIndex(point => point.label === previousLabel);
    renderPoint(Math.max(0, pointIndex));
    const poles = data.finite.filter(point => point.actualOrder > 0).length;
    status.textContent = `找到 ${poles} 个有限极点。选择展开点查看计算步骤。`;
  }

  const expression = section.querySelector('.polynomial-entry');
  const message = expression.querySelector('.poly-message');
  expression.addEventListener('submit', event => {
    event.preventDefault();
    let input;
    try {
      input = readPolynomials(expression.elements.top.value,expression.elements.bottom.value);
      analyzeRational(input.numerator,input.factors);
    } catch (error) {
      message.textContent = error.message + ' 本次算式未载入。';
      message.dataset.state = 'error';
      return;
    }
    setPreset(-1);
    numerator.value = input.numerator;
    factorList.replaceChildren();
    input.factors.forEach(({point,order}) => appendFactor(point,order));
    calculate(true);
    message.dataset.state = 'success';
    const normal = isZero(subtract(input.leading,complexOne)) ? '' :
      `已将分子分母同时除以分母的首项系数 ${inlineMath(complexLatex(input.leading))}。`;
    message.textContent = normal + `已载入下方计算台。分母有 ${data.finite.length} 个不同的零点，约分后的实际阶数见展开结果。`;
    section.querySelector('.rational-output').scrollIntoView({block:'start'});
  });
  expression.addEventListener('input', () => {
    message.dataset.state = '';
    message.textContent = '尚未载入。下方计算台保留原函数。';
  });
  expression.querySelectorAll('[data-top]').forEach(button => button.addEventListener('click', () => {
    expression.elements.top.value=button.dataset.top;
    expression.elements.bottom.value=button.dataset.bottom;
    expression.requestSubmit();
  }));

  function loadPreset(index) {
    message.textContent = '';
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
