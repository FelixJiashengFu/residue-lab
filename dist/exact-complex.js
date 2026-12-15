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

export {
  fraction, rationalZero, rationalOne, complexZero, complexOne, addFractions, multiplyFractions,
  divideFractions, negateFraction, add, negate, subtract, multiply, magnitudeSquared, divide,
  isZero, parseFraction, formatComplexWith
};
