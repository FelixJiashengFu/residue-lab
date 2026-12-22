// Truncated formal Laurent series algebra engine around a center z₀.
// Represents f(z₀ + w) ≈ w^val * (c[0] + c[1] w + ... + c[deg] w^deg),
// where c[k] are complex numbers { re, im }.
// Never uses eval or new Function.

import {
  C, cAdd, cSub, cNeg, cMul, cDiv, cAbs, cExp, cSin, cCos, cSinh, cCosh, cLog, cIsFinite,
} from './complex-expr.js';

const ZERO_TOL = 1e-11;

function isTiny(z, tol = ZERO_TOL) {
  return !cIsFinite(z) || cAbs(z) <= tol;
}

/**
 * Normalize a Laurent series by stripping leading near-zero terms (updating valuation `val`).
 * Returns { val, coeffs } where length <= order + 1.
 */
function normalizeSeries(val, coeffs, order) {
  let start = 0;
  while (start < coeffs.length && isTiny(coeffs[start])) start += 1;
  if (start === coeffs.length) {
    return { val: 0, coeffs: [C(0, 0)], isZero: true };
  }
  const shifted = coeffs.slice(start, start + order + 1);
  let end = shifted.length;
  while (end > 1 && isTiny(shifted[end - 1])) end -= 1;
  return { val: val + start, coeffs: shifted.slice(0, end), isZero: false };
}

function sConst(c) {
  if (isTiny(c)) return { val: 0, coeffs: [C(0, 0)], isZero: true };
  return { val: 0, coeffs: [c], isZero: false };
}

function sVar(center, order) {
  // z = z₀ + w
  const arr = Array(order + 1).fill(null).map(() => C(0, 0));
  arr[0] = center;
  if (order >= 1) arr[1] = C(1, 0);
  return normalizeSeries(0, arr, order);
}

function sAdd(a, b, order, sign = 1) {
  if (a.isZero && b.isZero) return sConst(C(0, 0), order);
  if (a.isZero) return sign === 1 ? b : { ...b, coeffs: b.coeffs.map(cNeg) };
  if (b.isZero) return a;
  const minVal = Math.min(a.val, b.val);
  const maxExp = Math.max(a.val + a.coeffs.length, b.val + b.coeffs.length) - 1;
  const len = Math.min(order + 8, Math.max(1, maxExp - minVal + 1));
  const out = Array(len).fill(null).map(() => C(0, 0));
  for (let i = 0; i < a.coeffs.length; i += 1) {
    const idx = a.val + i - minVal;
    if (idx < len) out[idx] = cAdd(out[idx], a.coeffs[i]);
  }
  for (let i = 0; i < b.coeffs.length; i += 1) {
    const idx = b.val + i - minVal;
    if (idx < len) out[idx] = sign === 1 ? cAdd(out[idx], b.coeffs[i]) : cSub(out[idx], b.coeffs[i]);
  }
  return normalizeSeries(minVal, out, order);
}

function sMul(a, b, order) {
  if (a.isZero || b.isZero) return sConst(C(0, 0), order);
  const len = Math.min(order + 1, a.coeffs.length + b.coeffs.length - 1);
  const out = Array(len).fill(null).map(() => C(0, 0));
  for (let i = 0; i < a.coeffs.length; i += 1) {
    if (isTiny(a.coeffs[i])) continue;
    for (let j = 0; j < b.coeffs.length && i + j < len; j += 1) {
      if (isTiny(b.coeffs[j])) continue;
      out[i + j] = cAdd(out[i + j], cMul(a.coeffs[i], b.coeffs[j]));
    }
  }
  return normalizeSeries(a.val + b.val, out, order);
}

function sDiv(a, b, order) {
  if (b.isZero) throw new Error('分母恒为零，无法作洛朗展开。');
  if (a.isZero) return sConst(C(0, 0), order);
  const b0 = b.coeffs[0];
  const q = [];
  for (let k = 0; k <= order; k += 1) {
    let rem = a.coeffs[k] ?? C(0, 0);
    for (let j = 1; j <= k && j < b.coeffs.length; j += 1) {
      rem = cSub(rem, cMul(b.coeffs[j], q[k - j]));
    }
    q.push(cDiv(rem, b0));
  }
  return normalizeSeries(a.val - b.val, q, order);
}

function sIntPow(a, n, order) {
  if (n === 0) return sConst(C(1, 0), order);
  if (a.isZero) {
    if (n > 0) return sConst(C(0, 0), order);
    throw new Error('零的负幂未定义。');
  }
  let exp = n;
  let neg = false;
  if (exp < 0) { neg = true; exp = -exp; }
  let res = sConst(C(1, 0), order);
  let base = a;
  while (exp > 0) {
    if (exp & 1) res = sMul(res, base, order);
    exp >>= 1;
    if (exp) base = sMul(base, base, order);
  }
  return neg ? sDiv(sConst(C(1, 0), order), res, order) : res;
}

// Helper: extract polynomial Taylor coefficients u(w) = u0 + u1*w + ... (require val >= 0).
function toTaylor(s, order, fnName) {
  if (s.isZero) return Array(order + 1).fill(null).map(() => C(0, 0));
  if (s.val < 0) {
    throw new Error(`函数 ${fnName}(...) 的内层在展开点存在极点，本符号引擎暂不展开本质奇点复合（可改用「相位着色与洛朗显微镜」数值提取！）。`);
  }
  const out = Array(order + 1).fill(null).map(() => C(0, 0));
  for (let i = 0; i < s.coeffs.length; i += 1) {
    const idx = s.val + i;
    if (idx <= order) out[idx] = s.coeffs[i];
  }
  return out;
}

// Compute exp(u(w)) via recurrence: E_0 = e^{u_0}, E_k = (1/k) Σ_{j=1}^k j u_j E_{k-j}
function sExp(s, order) {
  const u = toTaylor(s, order, 'exp');
  const out = Array(order + 1).fill(null).map(() => C(0, 0));
  out[0] = cExp(u[0]);
  for (let k = 1; k <= order; k += 1) {
    let acc = C(0, 0);
    for (let j = 1; j <= k; j += 1) {
      acc = cAdd(acc, cMul(C(j, 0), cMul(u[j], out[k - j])));
    }
    out[k] = cDiv(acc, C(k, 0));
  }
  return normalizeSeries(0, out, order);
}

// Compute sin(u(w)) & cos(u(w)) simultaneously via ODE recurrence:
// S' = C * u', C' = -S * u'
function sSinCos(s, order, fnName) {
  const u = toTaylor(s, order, fnName);
  const sinA = Array(order + 1).fill(null).map(() => C(0, 0));
  const cosA = Array(order + 1).fill(null).map(() => C(0, 0));
  sinA[0] = cSin(u[0]);
  cosA[0] = cCos(u[0]);
  for (let k = 1; k <= order; k += 1) {
    let ds = C(0, 0);
    let dc = C(0, 0);
    for (let j = 1; j <= k; j += 1) {
      const ju = cMul(C(j, 0), u[j]);
      ds = cAdd(ds, cMul(ju, cosA[k - j]));
      dc = cSub(dc, cMul(ju, sinA[k - j]));
    }
    sinA[k] = cDiv(ds, C(k, 0));
    cosA[k] = cDiv(dc, C(k, 0));
  }
  return {
    sin: normalizeSeries(0, sinA, order),
    cos: normalizeSeries(0, cosA, order),
  };
}

// Compute sinh(u(w)) & cosh(u(w)) simultaneously via: SH' = CH * u', CH' = SH * u'
function sSinhCosh(s, order, fnName) {
  const u = toTaylor(s, order, fnName);
  const sh = Array(order + 1).fill(null).map(() => C(0, 0));
  const ch = Array(order + 1).fill(null).map(() => C(0, 0));
  sh[0] = cSinh(u[0]);
  ch[0] = cCosh(u[0]);
  for (let k = 1; k <= order; k += 1) {
    let dsh = C(0, 0);
    let dch = C(0, 0);
    for (let j = 1; j <= k; j += 1) {
      const ju = cMul(C(j, 0), u[j]);
      dsh = cAdd(dsh, cMul(ju, ch[k - j]));
      dch = cAdd(dch, cMul(ju, sh[k - j]));
    }
    sh[k] = cDiv(dsh, C(k, 0));
    ch[k] = cDiv(dch, C(k, 0));
  }
  return {
    sinh: normalizeSeries(0, sh, order),
    cosh: normalizeSeries(0, ch, order),
  };
}

// Compute log(u(w)) via L' = u' / u (requires u(0) != 0)
function sLog(s, order) {
  const u = toTaylor(s, order, 'log');
  if (isTiny(u[0])) throw new Error('log(...) 在该展开点遇到零点（对数分支点），无法作洛朗展开。');
  const out = Array(order + 1).fill(null).map(() => C(0, 0));
  out[0] = cLog(u[0]);
  for (let k = 1; k <= order; k += 1) {
    let acc = cMul(C(k, 0), u[k]);
    for (let j = 1; j < k; j += 1) {
      acc = cSub(acc, cMul(C(j, 0), cMul(out[j], u[k - j])));
    }
    out[k] = cDiv(acc, cMul(C(k, 0), u[0]));
  }
  return normalizeSeries(0, out, order);
}

const KNOWN_FUNCS = ['exp', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh', 'coth', 'log', 'ln'];
const TOKEN_RE = /\s*(\d+(?:\.\d*)?|\.\d+|[a-z]+|[()+\-*/^])/y;
const SUP = new Map([['⁰', '0'], ['¹', '1'], ['²', '2'], ['³', '3'], ['⁴', '4'], ['⁵', '5'], ['⁶', '6'], ['⁷', '7'], ['⁸', '8'], ['⁹', '9'], ['⁻', '-']]);

function tokenize(raw) {
  const text = raw
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/gu, (s) => '^' + [...s].map((ch) => SUP.get(ch)).join(''))
    .normalize('NFKC').toLowerCase().trim()
    .replace(/[−–—]/g, '-').replace(/[×·⋅]/g, '*').replace(/[÷⁄]/g, '/')
    .replaceAll('π', 'pi');
  if (!text) throw new Error('表达式不能为空。');
  if (text.length > 160) throw new Error('表达式过长。');

  const sortedWords = [...KNOWN_FUNCS, 'pi'].sort((a, b) => b.length - a.length);
  const tokens = [];
  for (let i = 0; i < text.length;) {
    TOKEN_RE.lastIndex = i;
    const match = TOKEN_RE.exec(text);
    if (!match) throw new Error(`无法识别字符「${text[i]}」。`);
    const rawTok = match[1];
    if (/^[a-z]+$/.test(rawTok) && !['z', 'i', 'e', 'pi', ...KNOWN_FUNCS].includes(rawTok)) {
      let k = 0;
      const parts = [];
      let ok = true;
      while (k < rawTok.length) {
        const rest = rawTok.slice(k);
        const word = sortedWords.find((w) => rest.startsWith(w));
        if (word && (word === 'pi' || k + word.length === rawTok.length)) {
          parts.push(word);
          k += word.length;
        } else if (['z', 'i', 'e'].includes(rest[0])) {
          parts.push(rest[0]);
          k += 1;
        } else {
          ok = false;
          break;
        }
      }
      if (ok) tokens.push(...parts);
      else tokens.push(rawTok);
    } else {
      tokens.push(rawTok);
    }
    i = TOKEN_RE.lastIndex;
  }
  return tokens;
}

/**
 * Evaluate a constant complex center string like "0", "1", "i", "pi/2", "i*pi/2", "-1+2i".
 */
export function evalCenterExpr(raw) {
  const s = expandLaurentSeries(raw, C(0, 0), { order: 2 });
  if (s.isZero) return C(0, 0);
  if (s.val !== 0 || s.coeffs.length > 1) throw new Error('展开中心必须是常数复数（不能含 z）。');
  return s.coeffs[0];
}

/**
 * Expand a meromorphic expression around `center` as a formal truncated Laurent series.
 * Uses extra internal guard precision so leading cancellations (e.g. (1-cos z)/(z^4 sin z))
 * still yield accurate terms through `w^maxPower`.
 */
export function expandLaurentSeries(expr, center = C(0, 0), { order = 16 } = {}) {
  const tokens = tokenize(expr);
  const workOrder = Math.max(order + 6, 20);
  let pos = 0;
  const take = (tok) => (tokens[pos] === tok ? (pos += 1, true) : false);
  const canStartMul = (tok) => Boolean(tok && (tok === '(' || ['z', 'i', 'e', 'pi', ...KNOWN_FUNCS].includes(tok)));

  function parsePrimary() {
    const tok = tokens[pos++];
    if (!tok) throw new Error('表达式不完整。');
    if (tok === '(') {
      const inner = parseAdd();
      if (!take(')')) throw new Error('缺少右括号 )。');
      return inner;
    }
    if (/^[.\d]/.test(tok)) return sConst(C(Number(tok), 0), workOrder);
    if (tok === 'z') return sVar(center, workOrder);
    if (tok === 'i') return sConst(C(0, 1), workOrder);
    if (tok === 'e') return sConst(C(Math.E, 0), workOrder);
    if (tok === 'pi') return sConst(C(Math.PI, 0), workOrder);
    if (KNOWN_FUNCS.includes(tok)) {
      if (!take('(')) throw new Error(`函数 ${tok} 后请使用括号。`);
      const arg = parseAdd();
      if (!take(')')) throw new Error(`函数 ${tok}(...) 缺少右括号。`);
      if (tok === 'exp') return sExp(arg, workOrder);
      if (tok === 'log' || tok === 'ln') return sLog(arg, workOrder);
      if (tok === 'sin') return sSinCos(arg, workOrder, tok).sin;
      if (tok === 'cos') return sSinCos(arg, workOrder, tok).cos;
      if (tok === 'tan') { const p = sSinCos(arg, workOrder, tok); return sDiv(p.sin, p.cos, workOrder); }
      if (tok === 'cot') { const p = sSinCos(arg, workOrder, tok); return sDiv(p.cos, p.sin, workOrder); }
      if (tok === 'sec') { const p = sSinCos(arg, workOrder, tok); return sDiv(sConst(C(1, 0), workOrder), p.cos, workOrder); }
      if (tok === 'csc') { const p = sSinCos(arg, workOrder, tok); return sDiv(sConst(C(1, 0), workOrder), p.sin, workOrder); }
      if (tok === 'sinh') return sSinhCosh(arg, workOrder, tok).sinh;
      if (tok === 'cosh') return sSinhCosh(arg, workOrder, tok).cosh;
      if (tok === 'tanh') { const p = sSinhCosh(arg, workOrder, tok); return sDiv(p.sinh, p.cosh, workOrder); }
      if (tok === 'coth') { const p = sSinhCosh(arg, workOrder, tok); return sDiv(p.cosh, p.sinh, workOrder); }
    }
    throw new Error(`符号展开暂不支持「${tok}」。`);
  }

  function parsePower() {
    const base = parsePrimary();
    if (!take('^')) return base;
    // Allow negative/positive integer exponents in ^n or ^(-n), or e^(series)
    const expSeries = parseUnary();
    if (base.val === 0 && !base.isZero && base.coeffs.length === 1 && Math.abs(base.coeffs[0].re - Math.E) < 1e-12 && Math.abs(base.coeffs[0].im) < 1e-12) {
      return sExp(expSeries, workOrder);
    }
    if (!expSeries.isZero && (expSeries.val !== 0 || expSeries.coeffs.length > 1 || Math.abs(expSeries.coeffs[0].im) > 1e-12)) {
      throw new Error('底数不为 e 时，幂次请使用整数。');
    }
    const n = expSeries.isZero ? 0 : expSeries.coeffs[0].re;
    if (!Number.isInteger(n) || Math.abs(n) > 16) throw new Error('幂次请使用 −16 至 16 的整数。');
    return sIntPow(base, n, workOrder);
  }

  function parseUnary() {
    if (take('-')) {
      const s = parseUnary();
      return s.isZero ? s : { ...s, coeffs: s.coeffs.map(cNeg) };
    }
    if (take('+')) return parseUnary();
    return parsePower();
  }

  function parseMul() {
    let left = parseUnary();
    while (pos < tokens.length) {
      if (take('*')) left = sMul(left, parseUnary(), workOrder);
      else if (take('/')) left = sDiv(left, parseUnary(), workOrder);
      else if (canStartMul(tokens[pos])) left = sMul(left, parseUnary(), workOrder);
      else break;
    }
    return left;
  }

  function parseAdd() {
    let left = parseMul();
    while (pos < tokens.length) {
      if (take('+')) left = sAdd(left, parseMul(), workOrder, 1);
      else if (take('-')) left = sAdd(left, parseMul(), workOrder, -1);
      else break;
    }
    return left;
  }

  const result = parseAdd();
  if (pos !== tokens.length) throw new Error(`多余的符号「${tokens[pos]}」。`);
  return normalizeSeries(result.val, result.coeffs, Math.min(order, result.coeffs.length - 1));
}

/**
 * Retrieve the coefficient of w^power from a normalized Laurent series.
 */
export function seriesCoeff(series, power) {
  if (series.isZero) return C(0, 0);
  const idx = power - series.val;
  if (idx < 0 || idx >= series.coeffs.length) return C(0, 0);
  return series.coeffs[idx];
}

/**
 * Try to recognize a simple rational number p/q (|q| <= 1200) or rational multiple of e / π.
 * Returns { tex, plain } or null.
 */
function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) { const t = x % y; x = y; y = t; }
  return x || 1;
}

function tryRational(x, tol = 1e-8) {
  if (!Number.isFinite(x)) return null;
  if (Math.abs(x) < tol) return { num: 0, den: 1 };
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  // Continued fraction approximation
  let h1 = 1; let h0 = 0; let k1 = 0; let k0 = 1;
  let b = ax;
  for (let i = 0; i < 16; i += 1) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > 1200) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(ax - h1 / k1) < tol) {
      const g = gcd(h1, k1);
      return { num: sign * (h1 / g), den: k1 / g };
    }
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }
  return null;
}

function formatRatFactor(r, unit, latex) {
  if (r.num === 0) return '0';
  const neg = r.num < 0;
  const an = Math.abs(r.num);
  const sign = neg ? (latex ? '-' : '−') : '';
  if (r.den === 1) {
    if (unit && an === 1) return sign + unit;
    return sign + an + unit;
  }
  if (latex) {
    const top = unit ? (an === 1 ? unit : `${an}${unit}`) : String(an);
    return `${sign}\\frac{${top}}{${r.den}}`;
  }
  return `${sign}${an}${unit}/${r.den}`;
}

export function formatNiceReal(x, { latex = false } = {}) {
  if (!Number.isFinite(x)) return latex ? String.raw`\text{未定义}` : '未定义';
  if (Math.abs(x) < 1e-9) return '0';
  for (const [unit, val] of [['', 1], ['e', Math.E], [latex ? '\\pi' : 'π', Math.PI], [latex ? '\\pi^2' : 'π²', Math.PI * Math.PI]]) {
    const r = tryRational(x / val, 1e-8);
    if (r) return formatRatFactor(r, unit, latex);
  }
  const s = x.toFixed(5).replace(/\.?0+$/, '');
  return (latex ? s : s.replace('-', '−')) || '0';
}

export function formatNiceComplex(z, { latex = false } = {}) {
  if (!cIsFinite(z)) return latex ? String.raw`\text{未定义}` : '未定义';
  const hasRe = Math.abs(z.re) >= 1e-9;
  const hasIm = Math.abs(z.im) >= 1e-9;
  if (!hasRe && !hasIm) return '0';
  const reStr = hasRe ? formatNiceReal(z.re, { latex }) : '';
  if (!hasIm) return reStr;
  const absIm = Math.abs(z.im);
  const imMag = Math.abs(absIm - 1) < 1e-9 ? '' : formatNiceReal(absIm, { latex });
  const minus = latex ? '-' : '−';
  if (!hasRe) return `${z.im < 0 ? minus : ''}${imMag}i`;
  return `${reStr} ${z.im < 0 ? minus : '+'} ${imMag}i`;
}

/**
 * Format a Laurent series cleanly in LaTeX around w = z - z₀ up to `maxTerms`.
 */
export function seriesToLatex(series, maxTerms = 5) {
  if (series.isZero) return '0';
  const terms = [];
  let shown = 0;
  for (let i = 0; i < series.coeffs.length && shown < maxTerms; i += 1) {
    const c = series.coeffs[i];
    if (isTiny(c, 1e-9)) continue;
    const p = series.val + i;
    const hasRe = Math.abs(c.re) >= 1e-9;
    const hasIm = Math.abs(c.im) >= 1e-9;
    let coeffTex;
    let negative = false;
    if (hasRe && hasIm) {
      coeffTex = `\\left(${formatNiceComplex(c, { latex: true })}\\right)`;
    } else if (!hasIm) {
      negative = c.re < 0;
      const mag = Math.abs(c.re);
      coeffTex = (p !== 0 && Math.abs(mag - 1) < 1e-9) ? '' : formatNiceReal(mag, { latex: true });
    } else {
      negative = c.im < 0;
      const mag = Math.abs(c.im);
      coeffTex = (Math.abs(mag - 1) < 1e-9 ? '' : formatNiceReal(mag, { latex: true })) + 'i';
    }
    const sign = terms.length === 0 ? (negative ? '-' : '') : (negative ? ' - ' : ' + ');
    let varTex = '';
    if (p === 1) varTex = 'w';
    else if (p > 1) varTex = `w^{${p}}`;
    else if (p === -1) varTex = 'w^{-1}';
    else if (p < -1) varTex = `w^{${p}}`;
    const term = varTex ? (coeffTex ? `${coeffTex}${varTex}` : varTex) : (coeffTex || '1');
    terms.push(sign + term);
    shown += 1;
  }
  return (terms.join('') || '0') + ' + \\cdots';
}
