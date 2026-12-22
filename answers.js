// A deliberately small arithmetic grammar. Never run student input as JavaScript.
const functions = new Map([['sqrt', Math.sqrt], ['sin', Math.sin], ['cos', Math.cos], ['exp', Math.exp]]);
const constants = new Map([['pi', Math.PI], ['e', Math.E]]);
const token = /\s*(\d+(?:\.\d*)?|\.\d+|sqrt|sin|cos|exp|pi|e|[()+\-*/^])/y;

export function parseNumber(input) {
  if (typeof input !== 'string' || input.length > 96) return NaN;
  const text = input.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/gu, s => '^' + s)
    .normalize('NFKC').toLowerCase().trim().replace(/[−–—]/g, '-').replace(/[⁄÷]/g, '/')
    .replace(/[×·⋅]/g, '*').replaceAll('π', 'pi').replaceAll('√', 'sqrt');
  const terms = [];
  for (let i = 0; i < text.length; ) {
    token.lastIndex = i;
    const match = token.exec(text);
    if (!match) return NaN;
    terms.push(match[1]);
    i = token.lastIndex;
  }

  let at = 0;
  const take = t => terms[at] === t && ++at;
  function number(x) {
    if (!Number.isFinite(x) || Math.abs(x) > 1e12) throw new RangeError();
    return x;
  }
  function atom() {
    const t = terms[at++];
    if (constants.has(t)) return constants.get(t);
    if (t === '(' || functions.has(t)) {
      if (t !== '(' && !take('(')) {
        if (t === 'sqrt' && /^\d/.test(terms[at])) return Math.sqrt(number(Number(terms[at++])));
        throw new SyntaxError();
      }
      const value = expression();
      if (!take(')')) throw new SyntaxError();
      return t === '(' ? value : number(functions.get(t)(value));
    }
    return number(Number(t));
  }
  function unary() {
    if (take('-')) return -unary();
    if (take('+')) return unary();
    const x = atom();
    if (!take('^')) return x;
    const power = unary();
    if (x === 0 && power === 0) throw new RangeError();
    return number(x ** power);
  }
  function product() {
    let x = unary();
    while (at < terms.length) {
      if (take('/')) x = number(x / unary());
      else if (take('*') || terms[at] === '(' || constants.has(terms[at]) || functions.has(terms[at])) {
        x = number(x * unary());
      } else break;
    }
    return x;
  }
  function expression() {
    let x = product();
    while (at < terms.length) {
      if (take('+')) x = number(x + product());
      else if (take('-')) x = number(x - product());
      else break;
    }
    return x;
  }
  try {
    const value = expression();
    return at === terms.length ? value : NaN;
  } catch {
    return NaN;
  }
}

export function matches(value, expected) {
  return Number.isFinite(value) && Math.abs(value - expected) <= 0.00005 + 1e-12;
}

// All grading paths share this function, including papers restored after a refresh.
export function grade(q, draft) {
  if (q.options) {
    const i = draft[0];
    if (!q.options.some((_, n) => String(n) === i)) return { invalid: 0 };
    return { correct: i === String(q.answer), choice: Number(i) };
  }
  const values = q.labels.map((_, i) => parseNumber(draft[i]));
  const invalid = values.findIndex(x => !Number.isFinite(x));
  if (invalid >= 0) return { invalid };
  const errors = q.answer.flatMap((a, i) => matches(values[i], a) ? [] : [i]);
  return { correct: !errors.length, errors, values };
}

export function diagnose(q, result) {
  if (q.options) return q.feedback?.[result.choice] || q.hints[0];
  const index = result.errors[0];
  const current = result.values[index];
  const expected = q.answer[index];
  const good = q.labels.filter((_, i) => !result.errors.includes(i));
  const prefix = (good.length ? `「${good.join('、')}」正确。` : '') + `再看「${q.labels[index]}」。`;
  let reason = q.hints[0];
  if (expected && matches(current, -expected)) {
    if (q.topic === 'infinity') reason = '数值只差一个负号。检查从外圆环系数到无穷远留数时的符号。';
    else if (q.labels[index] === '虚部') reason = String.raw`虚部符号相反。注意 \(1/i=-i\)，负绕数要乘整个复数。`;
    else if (q.topic === 'contour') reason = '符号刚好相反。逐点核对有向绕数与留数的符号。';
    else reason = '结果只差一个负号。' + q.hints[1];
  } else if (expected && q.topic === 'integral' && matches(current, expected * Math.PI)) {
    reason = String.raw`检查题目要求的单位。你可能还没有除以 \(\pi\)。`;
  } else if (q.id === 'sine-order' && index === 0 && current === 4) {
    reason = String.raw`分母有四个 \(z\)，但 \(\sin z\) 在原点也有一个零点。先约去公共因子。`;
  } else if (q.id === 'fourth-order' && matches(current, expected * 6)) {
    reason = String.raw`你算出了三阶导数。再除以 \(3!\) 才是三次项系数。`;
  } else if (q.id === 'quartic-real' && matches(current, expected * 2)) {
    reason = '这是整条实轴上的值。被积函数是偶函数，题目只要求正半轴。';
  } else if (q.id === 'double-product' && matches(current, -0.5)) {
    reason = String.raw`求导时还要对 \((z-2)^{-1}\) 求导，乘积有两项。`;
  }
  return prefix + reason;
}
