import {
  fraction, addFractions, multiplyFractions, negateFraction, complexZero, complexOne, add,
  negate, multiply, divide, magnitudeSquared, isZero, parseComplex, formatComplex
} from './exact-complex.js';

// Exact polynomials in ascending degree. Preserve products in the denominator so, for
// example, (z²+1)³ does not need a numerical root finder for a degree-six polynomial.
const symbol = /\s*(\d+(?:\/\d+|\.\d+)?|\.\d+|[zi^()+\-*])/y;
const imaginary = parseComplex('i');
const two = parseComplex('2');
const half = fraction(1n,2n);

function checked(coefficients) {
  while (coefficients.length>1 && isZero(coefficients.at(-1))) coefficients.pop();
  for (const c of coefficients) {
    for (const part of [c.re,c.im]) {
      if (String(part.numerator).length>128 || String(part.denominator).length>128) {
        throw new Error('中间系数太大，请先化简。');
      }
    }
  }
  return coefficients;
}

function product(left,right) {
  if (left.length+right.length>18) throw new Error('多项式次数不能超过 16。');
  const out=Array(left.length+right.length-1).fill(complexZero);
  left.forEach((a,i)=>right.forEach((b,j)=>{ out[i+j]=add(out[i+j], multiply(a,b)); }));
  return checked(out);
}

function parseField(source) {
  if (!source.trim() || source.length>160) throw new Error('请填写不超过 160 个字符的多项式。');
  const text=source.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu,s=>'^'+s).normalize('NFKC').trim()
    .toLowerCase().replace(/[−–—]/g,'-').replace(/[×∙·⋅]/g,'*').replaceAll('⁄','/')
    .replace(/(\d)\s*\/\s*(?=\d)/g,'$1/');
  const tokens=[];
  for (let i=0;i<text.length;) {
    symbol.lastIndex=i;
    const match=symbol.exec(text);
    if (!match) throw new Error('支持 z、i、整数、分数、小数、加减乘、括号和非负整数次幂。分子与分母请分开填写。');
    tokens.push(match[1]);
    i=symbol.lastIndex;
  }
  let index=0;
  const take = x => tokens[index]===x && ++index;
  const group = poly => ({poly, factors:poly.length>1?[poly]:[]});

  function power() {
    let value;
    if (take('(')) {
      value=sum();
      if (!take(')')) throw new Error('缺少右括号。');
    } else {
      const token=tokens[index++];
      if (token==='z') value=group([complexZero,complexOne]);
      else if (token==='i') value=group([imaginary]);
      else if (/^[.\d]/.test(token)) value=group([parseComplex(token)]);
      else throw new Error('请检查括号、运算符和变量。');
    }
    if (take('^')) {
      const n=tokens[index++];
      if (!/^\d{1,2}$/.test(n) || Number(n)>16) throw new Error('幂次请填 0 至 16 的整数。');
      if (!Number(n) && value.poly.length===1 && isZero(value.poly[0])) throw new Error('零的零次幂未定义。');
      let poly=[complexOne];
      for (let i=0;i<Number(n);i++) poly=product(poly,value.poly);
      return {poly, factors:Array.from({length:Number(n)},()=>value.factors).flat()};
    }
    return value;
  }
  function term() {
    const negative=take('-');
    if (!negative) take('+');
    let left=power();
    if (negative) left.poly=left.poly.map(negate);
    while (take('*') || ['z','i','('].includes(tokens[index])) {
      const right=power();
      left={poly:product(left.poly,right.poly), factors:[...left.factors,...right.factors]};
      if (left.poly.length===1) left.factors=[];
    }
    return left;
  }
  function sum() {
    let left=term();
    while (tokens[index]==='+' || tokens[index]==='-') {
      const right=term();
      left=group(checked(Array.from({length:Math.max(left.poly.length,right.poly.length)},
        (_,i)=>add(left.poly[i]??complexZero,right.poly[i]??complexZero))));
    }
    return left;
  }
  const value=sum();
  if (index!==tokens.length) throw new Error('多余的字符或括号。相邻数字间请写乘号 *。');
  return value;
}

function rootInteger(n) {
  if (n===0n) return 0n;
  let a=n, b=(n+1n)/2n;
  while (b<a) { a=b; b=(a+n/a)/2n; }
  if (a*a!==n) throw new Error('二次因子的根超出有理复数范围。仅支持实部和虚部都是有理数的根。');
  return a;
}
function rootReal(value) {
  return fraction(rootInteger(value.numerator),rootInteger(value.denominator));
}

function rootComplex(value) {
  const magnitude=rootReal(magnitudeSquared(value));
  const re=rootReal(multiplyFractions(half,addFractions(magnitude,value.re)));
  const im=rootReal(multiplyFractions(half,addFractions(magnitude,negateFraction(value.re))));
  return {re, im:value.im.numerator<0n?negateFraction(im):im};
}

function roots(poly) {
  const result=[];
  let start=0;
  while (isZero(poly[start])) {
    result.push(complexZero);
    start++;
  }
  const [c,b,a]=poly.slice(start);
  const degree=poly.length-start-1;
  if (degree>2) throw new Error('请把高次分母写成一次、二次因子的乘积，例如 z(z-1)(z+2)。');
  if (degree===1) result.push(divide(negate(c),b));
  if (degree===2) {
    // Normalise the quadratic to z²+2uz+v, with roots -u ± sqrt(u²-v).
    const mid=divide(negate(b),multiply(two,a));
    const offset=rootComplex(add(multiply(mid,mid),negate(divide(c,a))));
    result.push(add(mid,offset), add(mid,negate(offset)));
  }
  return result;
}

function toField(value) {
  const text=formatComplex(value);
  try { parseComplex(text); }
  catch { throw new Error('化简后的系数或根超过 8 位数字，请缩小输入。'); }
  return text;
}

export function readPolynomials(top,bottom) {
  let numerator,denominator;
  try { numerator=parseField(top); }
  catch (e) { throw new Error('分子输入有误。'+e.message); }
  try { denominator=parseField(bottom); }
  catch (e) { throw new Error('分母输入有误。'+e.message); }
  const leading=denominator.poly.at(-1);
  if (isZero(leading)) throw new Error('分母不能是零多项式。');
  const counts=new Map();
  for (const item of denominator.factors) {
    for (const root of roots(item)) {
      const point=toField(root);
      counts.set(point,(counts.get(point)??0)+1);
    }
  }
  const factors=[];
  for (const [point,n] of counts) {
    for (let remaining=n; remaining>0; remaining-=8) factors.push({point,order:Math.min(8,remaining)});
  }
  if (factors.length>6) throw new Error('拆分后超过 6 行因子，请先手动化简。');
  const coefficients=numerator.poly.map(c=>toField(divide(c,leading))).reverse();
  return { numerator:coefficients.join(', '), factors, leading };
}
