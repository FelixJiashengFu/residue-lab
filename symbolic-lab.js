import { C, cAbs, cSub, compileComplexExpr, extractLaurent } from './complex-expr.js';
import {
  evalCenterExpr, expandLaurentSeries, seriesCoeff, seriesToLatex, formatNiceComplex,
} from './series-engine.js';

const tex = String.raw;

export const SYMBOLIC_PRESETS = [
  { id: 'cos-cancel', label: '消零三阶极点', expr: '(1-cos(z))/(z^4*sin(z))', center: '0', display: tex`\frac{1-\cos z}{z^4\sin z}` },
  { id: 'bernoulli', label: '伯努利数', expr: '1/(z^2*(exp(z)-1))', center: '0', display: tex`\frac{1}{z^2(e^z-1)}` },
  { id: 'cot-z2', label: '余切三阶', expr: 'cot(z)/z^2', center: '0', display: tex`\frac{\cot z}{z^2}` },
  { id: 'exp-triple', label: '指数三阶', expr: 'exp(z)/(z-1)^3', center: '1', display: tex`\frac{e^z}{(z-1)^3}` },
  { id: 'basel', label: '巴塞尔抽样', expr: 'pi*cot(pi*z)/z^2', center: '0', display: tex`\frac{\pi\cot(\pi z)}{z^2}` },
  { id: 'sech-pole', label: '双曲正割极点', expr: '1/cosh(z)', center: 'i*pi/2', display: tex`\frac{1}{\cosh z}` },
  { id: 'sin-tail', label: '高次泰勒抵消', expr: '(sin(z)-z)/z^6', center: '0', display: tex`\frac{\sin z-z}{z^6}` },
  { id: 'conj-double', label: '共轭二阶极点', expr: 'z^3/(z^2+1)^2', center: 'i', display: tex`\frac{z^3}{(z^2+1)^2}` },
  { id: 'alt-basel', label: '交错巴塞尔抽样', expr: 'pi*csc(pi*z)/z^2', center: '0', display: tex`\frac{\pi\csc(\pi z)}{z^2}` },
  { id: 'odd-tan', label: '奇数平方抽样', expr: 'pi*tan(pi*z)/z^2', center: '0', display: tex`\frac{\pi\tan(\pi z)}{z^2}` },
];

export function analyzeSymbolicResidue(expr, centerText = '0') {
  const center = evalCenterExpr(centerText);
  const series = expandLaurentSeries(expr, center, { order: 14 });
  const residue = seriesCoeff(series, -1);
  const minPow = series.isZero ? 0 : series.val;
  const order = minPow < 0 ? -minPow : 0;
  const kind = series.isZero ? 'zero' : order === 0 ? 'analytic' : 'pole';

  // Independent numerical cross-check using Cauchy integral on a safe small circle around center
  let numResidue = null;
  let numError = null;
  try {
    const fn = compileComplexExpr(expr);
    // Pick a small radius clear of nearby poles (0.25 works cleanly for all presets & typical inputs; retry smaller if needed).
    for (const r of [0.22, 0.12, 0.06]) {
      const extracted = extractLaurent(fn, center, r, { minPower: -4, maxPower: 2, samples: 160 });
      if (extracted.badSamples === 0 && Number.isFinite(cAbs(extracted.residue))) {
        const err = cAbs(cSub(extracted.residue, residue));
        if (numError === null || err < numError) {
          numResidue = extracted.residue;
          numError = err;
        }
      }
    }
  } catch {
    // Non-blocking: symbolic series still succeeds even if numeric probe fails.
  }

  return {
    center,
    series,
    residue,
    order,
    kind,
    numResidue,
    numError,
    seriesLatex: seriesToLatex(series, 5),
    residueLatex: formatNiceComplex(residue, { latex: true }),
    residuePlain: formatNiceComplex(residue, { latex: false }),
    centerLatex: formatNiceComplex(center, { latex: true }),
  };
}

function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i += 1) r *= i;
  return r;
}

function mountSymbolicLab(root) {
  root.innerHTML = tex`
    <div class="section-wrap">
      <div class="section-heading">
        <span class="section-index">03 B / 形式洛朗级数推导台</span>
        <h2 id="symbolic-lab-title">像手算一样，<span class="underline-orange">展开每一项求留数</span></h2>
        <p>不仅能算有理函数，还支持 \(\exp,\sin,\cos,\tan,\cot,\sinh,\cosh,\ln\) 等亚纯函数。自动完成平移代换、公因子约分、读取 \(w^{-1}\) 系数，并与柯西数值积分交叉验证。</p>
      </div>
      <div class="sym-presets" role="group" aria-label="选择经典非有理函数预设">
        ${SYMBOLIC_PRESETS.map((p) => `<button type="button" data-sym-preset="${p.id}" aria-pressed="false"><span>${p.label}</span><small>\\(${p.display}\\)</small></button>`).join('')}
      </div>
      <form class="sym-form" aria-label="自定义符号洛朗展开">
        <label>函数 \(f(z)\)<input id="sym-expr" type="text" maxlength="160" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="如 (exp(z)-1-z)/z^5"></label>
        <label>展开中心 \(z_0\)<input id="sym-center" type="text" maxlength="48" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="如 0、1、i、i*pi/2"></label>
        <button type="submit" class="button button-primary">展开并求留数</button>
      </form>
      <p id="sym-msg" class="sym-msg" role="status"></p>
      <div id="sym-result" class="sym-result" aria-live="polite"></div>
    </div>`;

  const exprInput = root.querySelector('#sym-expr');
  const centerInput = root.querySelector('#sym-center');
  const msg = root.querySelector('#sym-msg');
  const out = root.querySelector('#sym-result');
  const presetBtns = [...root.querySelectorAll('[data-sym-preset]')];

  function render() {
    let res;
    try {
      res = analyzeSymbolicResidue(exprInput.value, centerInput.value || '0');
    } catch (error) {
      msg.textContent = error.message;
      msg.dataset.state = 'error';
      out.hidden = true;
      return;
    }
    msg.textContent = '';
    msg.dataset.state = '';
    out.hidden = false;

    const kindLabel = res.kind === 'zero'
      ? '恒为零函数'
      : res.order === 0
        ? '解析 / 可去奇点'
        : `${res.order} 阶极点`;

    const derivFormula = res.order >= 1
      ? tex`\Res(f,z_0)=\frac{1}{${factorial(res.order - 1)}}\left.\frac{\mathrm d^{${res.order - 1}}}{\mathrm dz^{${res.order - 1}}}\big(w^{${res.order}}f(z)\big)\right|_{w=0}=${res.residueLatex}`
      : tex`\text{无负幂项} \implies \Res(f,z_0)=0`;

    const checkText = res.numError !== null
      ? `与小圆柯西积分提取值交叉误差：${res.numError < 1e-10 ? '< 1e−10' : res.numError.toExponential(2)} ${res.numError < 1e-5 ? '✓ 高度一致' : '（注意邻近奇点可能影响小圆半径）'}`
      : '已由截断形式幂级数递推计算。';

    const termRows = [];
    const maxDisplay = Math.min(res.series.coeffs.length, 8);
    for (let i = 0; i < maxDisplay; i += 1) {
      const c = res.series.coeffs[i];
      if (cAbs(c) < 1e-9) continue;
      const p = res.series.val + i;
      const isRes = p === -1;
      termRows.push(`<tr${isRes ? ' class="sym-res-row"' : ''}>
        <th scope="row"><span class="sr-only">w 的 ${p} 次幂</span><span aria-hidden="true">${tex`\(w^{${p}}\)`}</span></th>
        <td>${tex`\(${formatNiceComplex(c, { latex: true })}\)`}</td>
        <td>${isRes ? '留数 a₋₁' : p < 0 ? '主部负幂' : '解析部分'}</td>
      </tr>`);
    }

    out.innerHTML = `
      <div class="sym-head">
        <div><span class="sym-badge" data-kind="${res.kind}">${kindLabel}</span><span class="sym-center">展开点 ${tex`\(z_0=${res.centerLatex}\)`}，记 ${tex`\(w=z-z_0\)`}</span></div>
        <div class="sym-final">留数 ${tex`\(\Res=${res.residueLatex}\)`}</div>
      </div>
      <ol class="sym-steps">
        <li>
          <strong>1. 平移代换并合并展开</strong>
          <div class="sym-eq">${tex`\[f(z_0+w)=${res.seriesLatex}\]`}</div>
        </li>
        <li>
          <strong>2. 识别最低幂次与真实阶数</strong>
          <p>${res.order === 0
            ? '约去公因子后没有出现负幂项，该点为解析点或可去奇点，留数为 0。'
            : `分子分母自动约去公共零点后，最低非零负幂为 ${tex`\(w^{-${res.order}}\)`}，因此实际为 ${res.order} 阶极点。`}</p>
        </li>
        <li>
          <strong>3. 对照求导公式并读取系数</strong>
          <div class="sym-eq">${tex`\[${derivFormula}\]`}</div>
        </li>
      </ol>
      ${termRows.length ? `<div class="sym-table-scroll"><table class="rational-coefficients"><thead><tr><th>幂次</th><th>识别系数（有理数 / e / π）</th><th>含义</th></tr></thead><tbody>${termRows.join('')}</tbody></table></div>` : ''}
      <p class="sym-check no-math-render">${checkText}</p>`;
  }

  function loadPreset(preset) {
    exprInput.value = preset.expr;
    centerInput.value = preset.center;
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.symPreset === preset.id)));
    render();
  }

  presetBtns.forEach((btn) => btn.addEventListener('click', () => {
    const found = SYMBOLIC_PRESETS.find((p) => p.id === btn.dataset.symPreset);
    if (found) loadPreset(found);
  }));
  root.querySelector('.sym-form').addEventListener('submit', (event) => {
    event.preventDefault();
    presetBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    render();
  });

  loadPreset(SYMBOLIC_PRESETS[0]);
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('symbolic-lab');
  if (el) mountSymbolicLab(el);
}
