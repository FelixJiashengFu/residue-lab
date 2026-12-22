// Safe recursive-descent complex expression parser & Cauchy-Laurent numerical extractor.
// Never uses eval or new Function. All functions operate on { re, im } pairs.

export const C = (re, im = 0) => ({ re, im });
export const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
export const cNeg = (a) => ({ re: -a.re, im: -a.im });
export const cMul = (a, b) => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cAbs2 = (a) => a.re * a.re + a.im * a.im;
export const cAbs = (a) => Math.hypot(a.re, a.im);
export const cConj = (a) => ({ re: a.re, im: -a.im });
export const cIsFinite = (a) => Number.isFinite(a.re) && Number.isFinite(a.im);

export function cDiv(a, b) {
  // Smith's formula avoids overflow/underflow for very large or tiny denominators.
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    if (b.re === 0) return C(NaN, NaN);
    const r = b.im / b.re;
    const d = b.re + b.im * r;
    return C((a.re + a.im * r) / d, (a.im - a.re * r) / d);
  }
  const r = b.re / b.im;
  const d = b.im + b.re * r;
  return C((a.re * r + a.im) / d, (a.im * r - a.re) / d);
}

export function cExp(a) {
  const m = Math.exp(Math.min(700, Math.max(-745, a.re)));
  if (a.re > 700) return C(NaN, NaN);
  return C(m * Math.cos(a.im), m * Math.sin(a.im));
}

export function cArg(a, branch = 'principal') {
  const angle = Math.atan2(a.im, a.re);
  if (branch === 'positive') return angle < 0 ? angle + Math.PI * 2 : angle;
  return angle;
}

export function cLog(a, branch = 'principal') {
  const r = cAbs(a);
  if (r === 0 || !Number.isFinite(r)) return C(NaN, NaN);
  return C(Math.log(r), cArg(a, branch));
}

export function cPow(base, exp, branch = 'principal') {
  // Fast path for exact integer real exponents (avoids branch cut artifacts on poles/zeros).
  if (exp.im === 0 && Number.isInteger(exp.re) && Math.abs(exp.re) <= 64) {
    let n = exp.re;
    if (n === 0) return C(1, 0);
    let neg = false;
    if (n < 0) {
      neg = true;
      n = -n;
    }
    let result = C(1, 0);
    let acc = base;
    while (n > 0) {
      if (n & 1) result = cMul(result, acc);
      n >>= 1;
      if (n) acc = cMul(acc, acc);
    }
    return neg ? cDiv(C(1, 0), result) : result;
  }
  if (base.re === 0 && base.im === 0) {
    return exp.re > 0 ? C(0, 0) : C(NaN, NaN);
  }
  return cExp(cMul(exp, cLog(base, branch)));
}

export function cSqrt(a, branch = 'principal') {
  if (a.re === 0 && a.im === 0) return C(0, 0);
  const r = Math.sqrt(cAbs(a));
  const half = cArg(a, branch) / 2;
  return C(r * Math.cos(half), r * Math.sin(half));
}

export function cSin(a) {
  return C(Math.sin(a.re) * Math.cosh(a.im), Math.cos(a.re) * Math.sinh(a.im));
}
export function cCos(a) {
  return C(Math.cos(a.re) * Math.cosh(a.im), -Math.sin(a.re) * Math.sinh(a.im));
}
export function cTan(a) {
  return cDiv(cSin(a), cCos(a));
}
export function cCot(a) {
  return cDiv(cCos(a), cSin(a));
}
export function cSec(a) {
  return cDiv(C(1, 0), cCos(a));
}
export function cCsc(a) {
  return cDiv(C(1, 0), cSin(a));
}
export function cSinh(a) {
  return C(Math.sinh(a.re) * Math.cos(a.im), Math.cosh(a.re) * Math.sin(a.im));
}
export function cCosh(a) {
  return C(Math.cosh(a.re) * Math.cos(a.im), Math.sinh(a.re) * Math.sin(a.im));
}
export function cTanh(a) {
  return cDiv(cSinh(a), cCosh(a));
}
export function cCoth(a) {
  return cDiv(cCosh(a), cSinh(a));
}

const UNARY_FUNCS = new Map([
  ['exp', (a) => cExp(a)],
  ['sin', (a) => cSin(a)],
  ['cos', (a) => cCos(a)],
  ['tan', (a) => cTan(a)],
  ['cot', (a) => cCot(a)],
  ['sec', (a) => cSec(a)],
  ['csc', (a) => cCsc(a)],
  ['sinh', (a) => cSinh(a)],
  ['cosh', (a) => cCosh(a)],
  ['tanh', (a) => cTanh(a)],
  ['coth', (a) => cCoth(a)],
  ['log', (a, b) => cLog(a, b)],
  ['ln', (a, b) => cLog(a, b)],
  ['sqrt', (a, b) => cSqrt(a, b)],
  ['abs', (a) => C(cAbs(a), 0)],
  ['arg', (a, b) => C(cArg(a, b), 0)],
  ['conj', (a) => cConj(a)],
  ['re', (a) => C(a.re, 0)],
  ['im', (a) => C(a.im, 0)],
]);

const CONSTANTS = new Map([
  ['pi', C(Math.PI, 0)],
  ['e', C(Math.E, 0)],
  ['i', C(0, 1)],
]);

const TOKEN_RE = /\s*(\d+(?:\.\d*)?|\.\d+|[a-z]+|[()+\-*/^])/y;
const SUPERSCRIPTS = new Map([
  ['⁰', '0'], ['¹', '1'], ['²', '2'], ['³', '3'], ['⁴', '4'],
  ['⁵', '5'], ['⁶', '6'], ['⁷', '7'], ['⁸', '8'], ['⁹', '9'], ['⁻', '-'],
]);

function normalizeExpr(raw) {
  return raw
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/gu, (s) => '^' + [...s].map((ch) => SUPERSCRIPTS.get(ch)).join(''))
    .normalize('NFKC')
    .toLowerCase()
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/[÷⁄]/g, '/')
    .replaceAll('π', 'pi')
    .replaceAll('√', 'sqrt');
}

/**
 * Compile a complex expression string into a safe evaluator (z, params?) => {re, im}.
 * Supported params: `a`, `t` (real numbers) and `branch` ('principal' | 'positive').
 */
export function compileComplexExpr(raw, { allowParams = ['a', 't'] } = {}) {
  if (typeof raw !== 'string') throw new Error('请输入有效的复变函数表达式。');
  const text = normalizeExpr(raw);
  if (!text) throw new Error('表达式不能为空。');
  if (text.length > 180) throw new Error('表达式过长，请控制在 180 个字符以内。');

  const paramSet = new Set(allowParams);
  const knownWords = [...UNARY_FUNCS.keys(), 'pi'].sort((a, b) => b.length - a.length);
  const tokens = [];
  for (let i = 0; i < text.length;) {
    TOKEN_RE.lastIndex = i;
    const match = TOKEN_RE.exec(text);
    if (!match) {
      throw new Error(`无法识别字符「${text[i]}」。支持 z、i、pi、e、四则运算、^ 以及常见初等函数。`);
    }
    const rawTok = match[1];
    if (/^[a-z]+$/.test(rawTok) && rawTok !== 'z' && !CONSTANTS.has(rawTok) && !UNARY_FUNCS.has(rawTok) && !paramSet.has(rawTok)) {
      // Split implicit-multiplication runs like `iz`, `itz`, `piz` into known atoms.
      let k = 0;
      const parts = [];
      let splitOk = true;
      while (k < rawTok.length) {
        const rest = rawTok.slice(k);
        const word = knownWords.find((w) => rest.startsWith(w));
        if (word && (word === 'pi' || k + word.length === rawTok.length)) {
          parts.push(word);
          k += word.length;
        } else if (rest[0] === 'z' || CONSTANTS.has(rest[0]) || paramSet.has(rest[0])) {
          parts.push(rest[0]);
          k += 1;
        } else {
          splitOk = false;
          break;
        }
      }
      if (splitOk) tokens.push(...parts);
      else tokens.push(rawTok);
    } else {
      tokens.push(rawTok);
    }
    i = TOKEN_RE.lastIndex;
  }

  let pos = 0;
  let nodes = 0;
  const maxNodes = 256;
  const tick = () => {
    nodes += 1;
    if (nodes > maxNodes) throw new Error('表达式结构过于复杂，请适当化简。');
  };
  const take = (tok) => (tokens[pos] === tok ? (pos += 1, true) : false);

  function canStartImplicitMul(tok) {
    if (!tok) return false;
    return tok === '(' || tok === 'z' || CONSTANTS.has(tok) || UNARY_FUNCS.has(tok) || paramSet.has(tok);
  }

  function parsePrimary() {
    tick();
    const tok = tokens[pos++];
    if (!tok) throw new Error('表达式不完整，请检查运算符或括号。');
    if (tok === '(') {
      const inner = parseAdd();
      if (!take(')')) throw new Error('缺少右括号 )。');
      return inner;
    }
    if (/^[.\d]/.test(tok)) {
      const val = Number(tok);
      if (!Number.isFinite(val)) throw new Error(`数字「${tok}」无效。`);
      const c = C(val, 0);
      return () => c;
    }
    if (tok === 'z') return (z) => z;
    if (CONSTANTS.has(tok)) {
      const c = CONSTANTS.get(tok);
      return () => c;
    }
    if (paramSet.has(tok)) {
      return (_z, params) => C(Number(params?.[tok] ?? 0), 0);
    }
    if (UNARY_FUNCS.has(tok)) {
      const fn = UNARY_FUNCS.get(tok);
      let argNode;
      if (take('(')) {
        argNode = parseAdd();
        if (!take(')')) throw new Error(`函数 ${tok}(...) 缺少右括号 )。`);
      } else if (tok === 'sqrt' && tokens[pos] && /^[.\d]/.test(tokens[pos])) {
        const val = Number(tokens[pos++]);
        const c = C(val, 0);
        argNode = () => c;
      } else {
        throw new Error(`函数 ${tok} 后请使用括号，例如 ${tok}(z)。`);
      }
      return (z, params, branch) => fn(argNode(z, params, branch), branch);
    }
    throw new Error(`未知符号「${tok}」。可用变量为 z，可用函数如 exp、sin、cos、cot、sinh、cosh、log、sqrt。`);
  }

  function parsePower() {
    const base = parsePrimary();
    if (!take('^')) return base;
    tick();
    const exp = parseUnary();
    return (z, params, branch) => cPow(base(z, params, branch), exp(z, params, branch), branch);
  }

  function parseUnary() {
    if (take('-')) {
      tick();
      const operand = parseUnary();
      return (z, params, branch) => cNeg(operand(z, params, branch));
    }
    if (take('+')) {
      tick();
      return parseUnary();
    }
    return parsePower();
  }

  function parseMul() {
    let left = parseUnary();
    while (pos < tokens.length) {
      if (take('*')) {
        tick();
        const right = parseUnary();
        const prev = left;
        left = (z, params, branch) => cMul(prev(z, params, branch), right(z, params, branch));
      } else if (take('/')) {
        tick();
        const right = parseUnary();
        const prev = left;
        left = (z, params, branch) => cDiv(prev(z, params, branch), right(z, params, branch));
      } else if (canStartImplicitMul(tokens[pos])) {
        tick();
        const right = parseUnary();
        const prev = left;
        left = (z, params, branch) => cMul(prev(z, params, branch), right(z, params, branch));
      } else {
        break;
      }
    }
    return left;
  }

  function parseAdd() {
    let left = parseMul();
    while (pos < tokens.length) {
      if (take('+')) {
        tick();
        const right = parseMul();
        const prev = left;
        left = (z, params, branch) => cAdd(prev(z, params, branch), right(z, params, branch));
      } else if (take('-')) {
        tick();
        const right = parseMul();
        const prev = left;
        left = (z, params, branch) => cSub(prev(z, params, branch), right(z, params, branch));
      } else {
        break;
      }
    }
    return left;
  }

  const root = parseAdd();
  if (pos !== tokens.length) {
    throw new Error(`多余的符号「${tokens[pos]}」。请检查括号是否匹配。`);
  }

  return function evalComplex(z, params = {}, branch = 'principal') {
    try {
      return root(z, params, branch);
    } catch {
      return C(NaN, NaN);
    }
  };
}

/**
 * Extract Laurent coefficients a_n around `center` on circle |z - center| = radius via
 * the exponentially accurate periodic trapezoidal rule:
 *   a_n = (1 / 2π) ∫_0^{2π} f(center + r e^{iθ}) r^{-n} e^{-inθ} dθ
 */
export function extractLaurent(fn, center, radius, {
  minPower = -6,
  maxPower = 4,
  samples = 128,
  params = {},
  branch = 'principal',
} = {}) {
  if (!(radius > 0) || !Number.isFinite(radius)) {
    throw new Error('探测圆半径必须为正数。');
  }
  const N = samples;
  const fVals = new Array(N);
  let maxMag = 0;
  let badSamples = 0;

  for (let j = 0; j < N; j += 1) {
    const theta = (2 * Math.PI * j) / N;
    const z = C(center.re + radius * Math.cos(theta), center.im + radius * Math.sin(theta));
    const val = fn(z, params, branch);
    if (!cIsFinite(val)) {
      badSamples += 1;
      fVals[j] = C(0, 0);
    } else {
      fVals[j] = val;
      const m = cAbs(val);
      if (m > maxMag) maxMag = m;
    }
  }

  const coeffs = [];
  for (let n = minPower; n <= maxPower; n += 1) {
    let sumRe = 0;
    let sumIm = 0;
    const invRn = radius ** -n;
    for (let j = 0; j < N; j += 1) {
      const ang = (-2 * Math.PI * n * j) / N;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const v = fVals[j];
      sumRe += v.re * cosA - v.im * sinA;
      sumIm += v.re * sinA + v.im * cosA;
    }
    const scale = invRn / N;
    const value = C(sumRe * scale, sumIm * scale);
    coeffs.push({ n, value, mag: cAbs(value) });
  }

  const resEntry = coeffs.find((c) => c.n === -1);
  return {
    coeffs,
    residue: resEntry ? resEntry.value : C(0, 0),
    maxMag,
    badSamples,
  };
}

/**
 * Compute Laurent spectrum + cross-check radius invariance (r vs 0.90 r)
 * and classify the apparent singularity/annulus behavior.
 */
export function inspectSingularity(fn, center, radius, options = {}) {
  const main = extractLaurent(fn, center, radius, { samples: 160, ...options });
  const check = extractLaurent(fn, center, radius * 0.9, { samples: 160, ...options });

  const scale = Math.max(1, main.maxMag);
  const resDiff = cAbs(cSub(main.residue, check.residue));
  const maxCoeffDiff = Math.max(
    ...main.coeffs.map((c, idx) => cAbs(cSub(c.value, check.coeffs[idx].value))),
  );
  const tol = 1e-6 * scale;
  const reliable = main.badSamples === 0 && check.badSamples === 0 && maxCoeffDiff < 1e-3 * Math.max(1, ...main.coeffs.map((c) => c.mag));

  // Clean display threshold: suppress pure rounding dust.
  const negTerms = main.coeffs.filter((c) => c.n < 0);
  const significantNeg = negTerms.filter((c) => c.mag > 1e-6 * Math.max(1, ...main.coeffs.map((x) => x.mag)));
  const minNegPower = significantNeg.length ? Math.min(...significantNeg.map((c) => c.n)) : 0;

  let kind = 'analytic';
  let label = '解析 / 可去奇点';
  if (main.badSamples > 0 || check.badSamples > 0) {
    kind = 'singular-on-circle';
    label = '圆周靠近奇点或溢出';
  } else if (!reliable && resDiff > tol) {
    kind = 'crossed';
    label = '圆环内可能含其他奇点或支割线';
  } else if (significantNeg.length === 0) {
    const atCenter = fn(center, options.params ?? {}, options.branch ?? 'principal');
    if (!cIsFinite(atCenter)) {
      kind = 'removable';
      label = '可去奇点';
    } else {
      kind = 'analytic';
      label = '区域内解析';
    }
  } else if (minNegPower === (options.minPower ?? -6) && negTerms[0].mag > 1e-4) {
    // Wait: also check if neg terms decay super-slowly or are all nonzero (essential-like)
    const nonzeroNegCount = negTerms.filter((c) => c.mag > 1e-7 * Math.max(1, ...main.coeffs.map((x) => x.mag))).length;
    if (nonzeroNegCount >= Math.min(5, negTerms.length)) {
      kind = 'essential';
      label = '疑似本质奇点（或高阶极点 / 圆内含多奇点）';
    } else {
      kind = 'pole';
      label = `${-minNegPower} 阶极点`;
    }
  } else {
    kind = 'pole';
    label = `${-minNegPower} 阶极点`;
  }

  return {
    ...main,
    resDiff,
    maxCoeffDiff,
    reliable,
    minNegPower,
    kind,
    label,
  };
}

/**
 * Format a floating complex number nicely for UI readouts (plain text or LaTeX).
 */
export function formatApproxComplex(c, { digits = 4, latex = false, eps = 1e-7 } = {}) {
  if (!cIsFinite(c)) return latex ? String.raw`\text{未定义}` : '未定义';
  const re = Math.abs(c.re) < eps ? 0 : c.re;
  const im = Math.abs(c.im) < eps ? 0 : c.im;
  if (re === 0 && im === 0) return '0';

  const fmtNum = (x) => {
    const s = x.toFixed(digits).replace(/\.?0+$/, '');
    return s === '-0' ? '0' : s;
  };
  const minus = latex ? '-' : '−';
  const fmtSigned = (x) => (x < 0 ? minus + fmtNum(-x) : fmtNum(x));

  if (im === 0) return fmtSigned(re);
  const absIm = Math.abs(im);
  const imBody = Math.abs(absIm - 1) < eps ? 'i' : `${fmtNum(absIm)}i`;
  if (re === 0) return (im < 0 ? minus : '') + imBody;
  return `${fmtSigned(re)} ${im < 0 ? minus : '+'} ${imBody}`;
}

/**
 * Compute continuous Gauss-Legendre 8-point integral of fn(z) along a straight line segment p0 -> p1.
 */
const GL8_X = [
  -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
  0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363,
];
const GL8_W = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
  0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763,
];

export function integrateCurveGL(paramFn, dParamFn, a, b, panels = 16) {
  let sumRe = 0;
  let sumIm = 0;
  const h = (b - a) / panels;
  for (let p = 0; p < panels; p += 1) {
    const mid = a + (p + 0.5) * h;
    const half = h / 2;
    for (let k = 0; k < 8; k += 1) {
      const t = mid + half * GL8_X[k];
      const w = half * GL8_W[k];
      const v = paramFn(t);
      const dz = dParamFn(t);
      if (!cIsFinite(v) || !cIsFinite(dz)) return C(NaN, NaN);
      const prod = cMul(v, dz);
      sumRe += w * prod.re;
      sumIm += w * prod.im;
    }
  }
  return C(sumRe, sumIm);
}
