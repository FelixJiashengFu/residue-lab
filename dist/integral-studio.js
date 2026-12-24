import {
  C, cAdd, cSub, cMul, cDiv, cExp, cCosh, cPow, cAbs, integrateCurveGL, formatApproxComplex,
} from './complex-expr.js';

const tex = String.raw;

export const INTEGRAL_MODES = [
  { id: 'semicircle', label: '半圆 / 傅里叶', formula: tex`\int_{-\infty}^{\infty}\frac{e^{itx}}{1+x^2}\,\mathrm dx=\pi e^{-|t|}` },
  { id: 'indent', label: '凹口 / 主值', formula: tex`\operatorname{PV}\int_{-\infty}^{\infty}\frac{\mathrm dx}{(x-1)(x^2+1)}=-\frac{\pi}{2}` },
  { id: 'rectangle', label: '矩形平移', formula: tex`\int_{-\infty}^{\infty}\frac{\mathrm dx}{\cosh x}=\pi` },
  { id: 'keyhole', label: '钥匙孔割线', formula: tex`\int_{0}^{\infty}\frac{x^{a-1}}{1+x}\,\mathrm dx=\frac{\pi}{\sin(\pi a)}` },
  { id: 'unit-circle', label: '单位圆三角', formula: tex`\int_{0}^{2\pi}\frac{\mathrm d\theta}{a+b\cos\theta}=\frac{2\pi}{\sqrt{a^2-b^2}}` },
  { id: 'quarter', label: '四分之一圆', formula: tex`\int_{0}^{\infty}\frac{\mathrm dx}{1+x^4}=\frac{\pi}{2\sqrt{2}}` },
  { id: 'sinc', label: '狄利克雷 sin x/x', formula: tex`\int_{-\infty}^{\infty}\frac{\sin x}{x}\,\mathrm dx=\pi` },
  { id: 'dogbone', label: '狗骨头 / 椭圆分支', formula: tex`\int_{-1}^{1}\frac{\mathrm dx}{\sqrt{1-x^2}}=\pi` },
  { id: 'wedge', label: '楔形扇区 1/(1+xⁿ)', formula: tex`\int_{0}^{\infty}\frac{\mathrm dx}{1+x^n}=\frac{\pi/n}{\sin(\pi/n)}` },
  { id: 'log-semi', label: '对数凹口半圆', formula: tex`\int_{0}^{\infty}\frac{\ln x}{x^2+a^2}\,\mathrm dx=\frac{\pi\ln a}{2a}` },
];

/**
 * Numerically integrate every segment of the chosen contour and compare their sum
 * directly against 2πi Σ Res(f, z_k). Used by both UI and unit tests.
 */
export function evaluateIntegralMode(mode, params = {}) {
  if (mode === 'semicircle') {
    const R = params.R ?? 3.0;
    const t = params.t ?? 1.0;
    const upper = t >= 0;
    const f = (z) => cDiv(cExp(cMul(C(0, t), z)), cAdd(C(1, 0), cMul(z, z)));
    const realSeg = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), -R, R, 28);
    const arcSeg = upper
      ? integrateCurveGL(
        (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
        (th) => C(-R * Math.sin(th), R * Math.cos(th)),
        0, Math.PI, 28,
      )
      : integrateCurveGL(
        (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
        (th) => C(-R * Math.sin(th), R * Math.cos(th)),
        0, -Math.PI, 28,
      );
    const sum = cAdd(realSeg, arcSeg);
    const exactLoop = C(Math.PI * Math.exp(-Math.abs(t)), 0);
    const mlBound = (Math.PI * R) / (R * R - 1);
    const jordanBound = Math.abs(t) > 0.05 ? Math.PI / (Math.abs(t) * (R * R - 1)) : mlBound;
    return {
      exactLoop,
      realLimit: exactLoop,
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: '实轴段 [−R, R]', val: realSeg, color: '#7edacb' },
        { name: upper ? tex`上半大弧 \(C_R\)` : tex`下半大弧 \(C_R\)（顺时针）`, val: arcSeg, color: '#f68059' },
      ],
      boundLabel: Math.abs(t) > 0.05 ? '大弧约当上界 π/(|t|(R²−1))' : '大弧 ML 上界 πR/(R²−1)',
      bound: Math.min(mlBound, jordanBound),
      note: upper
        ? tex`\(t \ge 0\) 时上半平面内 \(|e^{itz}| = e^{-t\operatorname{Im}z} \le 1\)，选用上半圆逆时针包住 \(i\)。`
        : tex`\(t < 0\) 时改用下半圆顺时针包住 \(-i\)，弧上指数仍衰减，整圈积分仍是 \(\pi e^{-|t|}\)。`,
    };
  }

  if (mode === 'indent') {
    const R = params.R ?? 3.5;
    const eps = params.eps ?? 0.2;
    const f = (z) => cDiv(C(1, 0), cMul(cSub(z, C(1, 0)), cAdd(C(1, 0), cMul(z, z))));
    const left = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), -R, 1 - eps, 28);
    const right = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), 1 + eps, R, 28);
    const smallArc = integrateCurveGL(
      (th) => f(C(1 + eps * Math.cos(th), eps * Math.sin(th))),
      (th) => C(-eps * Math.sin(th), eps * Math.cos(th)),
      Math.PI, 0, 28,
    );
    const bigArc = integrateCurveGL(
      (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
      (th) => C(-R * Math.sin(th), R * Math.cos(th)),
      0, Math.PI, 28,
    );
    const realPV = cAdd(left, right);
    const sum = cAdd(realPV, cAdd(smallArc, bigArc));
    const exactLoop = C(-Math.PI / 2, -Math.PI / 2);
    return {
      exactLoop,
      realLimit: C(-Math.PI / 2, 0),
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: tex`实轴两段 \([-R,1-\varepsilon]\cup[1+\varepsilon,R]\)`, val: realPV, color: '#7edacb' },
        { name: tex`小弧 \(C_\varepsilon\)（顺时针上方绕行）`, val: smallArc, color: '#ffbf52' },
        { name: tex`上半大弧 \(C_R\)`, val: bigArc, color: '#f68059' },
      ],
      boundLabel: '大弧 ML 上界 πR/((R−1)(R²−1))',
      bound: (Math.PI * R) / ((R - 1) * (R * R - 1)),
      note: '小弧从左向右顺时针绕过 z=1，极限趋于 −iπ·Res(f,1) = −iπ/2；扣去后虚部恰好抵消，得到 PV = −π/2。',
    };
  }

  if (mode === 'rectangle') {
    const R = params.R ?? 2.6;
    const f = (z) => cDiv(C(1, 0), cCosh(z));
    const bottom = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), -R, R, 24);
    const right = integrateCurveGL((y) => f(C(R, y)), () => C(0, 1), 0, Math.PI, 20);
    const top = integrateCurveGL((x) => f(C(x, Math.PI)), () => C(1, 0), R, -R, 24);
    const left = integrateCurveGL((y) => f(C(-R, y)), () => C(0, 1), Math.PI, 0, 20);
    const sum = cAdd(cAdd(bottom, right), cAdd(top, left));
    const exactLoop = C(2 * Math.PI, 0);
    return {
      exactLoop,
      realLimit: C(Math.PI, 0),
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: '底边 [−R, R]', val: bottom, color: '#7edacb' },
        { name: '顶边 R+iπ → −R+iπ', val: top, color: '#8bd8bd' },
        { name: '左右竖边之和', val: cAdd(right, left), color: '#f68059' },
      ],
      boundLabel: '单条竖边 ML 上界 π/sinh(R)',
      bound: Math.PI / Math.sinh(R),
      note: 'cosh(x+iπ) = −cosh(x) 的负号与顶边反方向抵消，两条水平边贡献完全相同，而两条竖边指数衰减到 0！',
    };
  }

  if (mode === 'keyhole') {
    const a = params.a ?? 0.5;
    const eps = params.eps ?? 0.15;
    const R = params.R ?? 4.0;
    const f = (z) => cDiv(cPow(z, C(a - 1, 0), 'positive'), cAdd(C(1, 0), z));
    // Upper lip (arg = 0+) & lower lip (arg = 2π−)
    const upperLip = integrateCurveGL((x) => cDiv(C(x ** (a - 1), 0), C(1 + x, 0)), () => C(1, 0), eps, R, 32);
    const phase = cExp(C(0, 2 * Math.PI * a));
    const lowerLip = cMul(phase, integrateCurveGL((x) => cDiv(C(x ** (a - 1), 0), C(1 + x, 0)), () => C(1, 0), R, eps, 32));
    const outerArc = integrateCurveGL(
      (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
      (th) => C(-R * Math.sin(th), R * Math.cos(th)),
      1e-5, 2 * Math.PI - 1e-5, 40,
    );
    const innerArc = integrateCurveGL(
      (th) => f(C(eps * Math.cos(th), eps * Math.sin(th))),
      (th) => C(-eps * Math.sin(th), eps * Math.cos(th)),
      2 * Math.PI - 1e-5, 1e-5, 40,
    );
    const sum = cAdd(cAdd(upperLip, lowerLip), cAdd(outerArc, innerArc));
    const exactLoop = cMul(C(0, -2 * Math.PI), cExp(C(0, Math.PI * a)));
    return {
      exactLoop,
      realLimit: C(Math.PI / Math.sin(Math.PI * a), 0),
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: tex`上岸 \(\varepsilon \to R\)（\(\arg z=0\)）`, val: upperLip, color: '#7edacb' },
        { name: tex`下岸 \(R \to \varepsilon\)（相位 \(e^{2\pi ia}\)）`, val: lowerLip, color: '#a58cff' },
        { name: tex`外大圆 \(C_R\)`, val: outerArc, color: '#f68059' },
        { name: tex`内小圆 \(C_\varepsilon\)（顺时针）`, val: innerArc, color: '#ffbf52' },
      ],
      boundLabel: '外圆 / 内圆上界',
      bound: (2 * Math.PI * R ** a) / (R - 1) + (2 * Math.PI * eps ** a) / (1 - eps),
      note: tex`下岸多出相位因子 \(e^{2\pi ia}\)（当前约 ${(a * 360).toFixed(0)}°）；当 \(0 < a < 1\) 时外圆与内圆同时趋于 \(0\)。`,
    };
  }

  if (mode === 'unit-circle') {
    const a = params.a ?? 2.0;
    const b = params.b ?? 1.0;
    const safeB = Math.max(-a + 0.15, Math.min(a - 0.15, b));
    const loop = integrateCurveGL(
      (th) => C(1 / (a + safeB * Math.cos(th)), 0),
      () => C(1, 0),
      0, 2 * Math.PI, 28,
    );
    const exact = C((2 * Math.PI) / Math.sqrt(a * a - safeB * safeB), 0);
    const zIn = Math.abs(safeB) < 1e-6 ? 0 : (-a + Math.sqrt(a * a - safeB * safeB)) / safeB;
    const zOut = Math.abs(safeB) < 1e-6 ? null : (-a - Math.sqrt(a * a - safeB * safeB)) / safeB;
    return {
      exactLoop: exact,
      realLimit: exact,
      sum: loop,
      error: cAbs(cSub(loop, exact)),
      zIn,
      zOut,
      safeB,
      segments: [
        { name: '单位圆逆时针积分 ∮ dz/[i(bz²+2az+b)/2]', val: loop, color: '#7edacb' },
      ],
      boundLabel: '圈内极点模 |z₊|（必须 < 1）',
      bound: Math.abs(zIn),
      note: Math.abs(safeB) < 1e-6
        ? 'b = 0 时仅原点 z = 0 是简单极点，积分直接为 2π/a。'
        : `两个互为倒数的实极点为 z₊ ≈ ${zIn.toFixed(3)}（圈内）与 z₋ ≈ ${zOut.toFixed(3)}（圈外）。`,
    };
  }

  if (mode === 'sinc') {
    const R = params.R ?? 4.0;
    const eps = params.eps ?? 0.2;
    const f = (z) => cDiv(cExp(cMul(C(0, 1), z)), z);
    const left = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), -R, -eps, 28);
    const right = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), eps, R, 28);
    const smallArc = integrateCurveGL(
      (th) => f(C(eps * Math.cos(th), eps * Math.sin(th))),
      (th) => C(-eps * Math.sin(th), eps * Math.cos(th)),
      Math.PI, 0, 28,
    );
    const bigArc = integrateCurveGL(
      (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
      (th) => C(-R * Math.sin(th), R * Math.cos(th)),
      0, Math.PI, 40,
    );
    const realPV = cAdd(left, right);
    const sum = cAdd(realPV, cAdd(smallArc, bigArc));
    return {
      exactLoop: C(0, 0),
      realLimit: C(Math.PI, 0),
      sum,
      error: cAbs(sum),
      segments: [
        { name: tex`实轴两段 \([-R,-\varepsilon]\cup[\varepsilon,R]\)`, val: realPV, color: '#7edacb' },
        { name: tex`小弧 \(C_\varepsilon\)（顺时针上方绕行）`, val: smallArc, color: '#ffbf52' },
        { name: tex`上半大弧 \(C_R\)（约当引理）`, val: bigArc, color: '#f68059' },
      ],
      boundLabel: '约当引理大弧上界 π/R',
      bound: Math.PI / R,
      note: tex`闭路内无奇点，故整圈积分为 \(0\)。小弧趋于 \(-i\pi\)，取虚部即得 \(\int_{-\infty}^{\infty}\frac{\sin x}{x}\,\mathrm dx=\pi\)。`,
    };
  }

  if (mode === 'dogbone') {
    const eta = params.eta ?? 0.35;
    const loop = integrateCurveGL(
      (th) => {
        const sh = C(Math.sinh(eta) * Math.cos(th), Math.cosh(eta) * Math.sin(th));
        return cDiv(C(1, 0), sh);
      },
      (th) => C(-Math.cosh(eta) * Math.sin(th), Math.sinh(eta) * Math.cos(th)),
      0, 2 * Math.PI, 32,
    );
    const exactLoop = C(0, 2 * Math.PI);
    return {
      exactLoop,
      realLimit: C(Math.PI, 0),
      sum: loop,
      error: cAbs(cSub(loop, exactLoop)),
      segments: [
        { name: tex`共焦椭圆围道 \(z=\cosh(\eta+i\theta)\)`, val: loop, color: '#7edacb' },
      ],
      boundLabel: '椭圆短半轴 sinh(η)（→0 贴近割线）',
      bound: Math.sinh(eta),
      note: tex`将狗骨头围道光滑等价为共焦椭圆；无论 \(\eta>0\) 多小，逆时针积分恒等于 \(2\pi i(-\Res(f,\infty))=2\pi i\)，上下两岸相加即 \(2iI=2\pi i\)！`,
    };
  }

  if (mode === 'wedge') {
    const n = Math.round(params.n ?? 5);
    const R = params.R ?? 2.8;
    const alpha = (2 * Math.PI) / n;
    const f = (z) => cDiv(C(1, 0), cAdd(C(1, 0), cPow(z, C(n, 0))));
    const realSeg = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), 0, R, 28);
    const arcSeg = integrateCurveGL(
      (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
      (th) => C(-R * Math.sin(th), R * Math.cos(th)),
      0, alpha, 24,
    );
    const dir = C(Math.cos(alpha), Math.sin(alpha));
    const raySeg = integrateCurveGL((r) => f(cMul(C(r, 0), dir)), () => dir, R, 0, 28);
    const sum = cAdd(cAdd(realSeg, arcSeg), raySeg);
    const exactLoop = C((2 * Math.PI / n) * Math.sin(Math.PI / n), -(2 * Math.PI / n) * Math.cos(Math.PI / n));
    const realLimit = C((Math.PI / n) / Math.sin(Math.PI / n), 0);
    return {
      exactLoop,
      realLimit,
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: '实轴段 [0, R]', val: realSeg, color: '#7edacb' },
        { name: tex`斜边 \(Re^{i2\pi/${n}} \to 0\)`, val: raySeg, color: '#a58cff' },
        { name: tex`扇形圆弧（夹角 \(2\pi/${n}\)）`, val: arcSeg, color: '#f68059' },
      ],
      boundLabel: `扇弧 ML 上界 (2πR)/(${n}(R^${n}−1))`,
      bound: (2 * Math.PI * R) / (n * (R ** n - 1)),
      note: tex`扇区张角取 \(2\pi/${n}\) 时，内部永远只包住唯一极点 \(z_0=e^{i\pi/${n}}\)；斜边上 \(z^{${n}}=r^{${n}}\) 不变，两边合并为 \((1-e^{i2\pi/${n}})I_R\)。`,
    };
  }

  if (mode === 'log-semi') {
    const a = params.a ?? 1.5;
    const eps = Math.min(params.eps ?? 0.12, a * 0.45);
    const R = Math.max(params.R ?? 5.0, a + 1.5);
    const evalLogUhp = (re, im, argVal) => cDiv(C(Math.log(Math.hypot(re, im)), argVal), C(re * re - im * im + a * a, 2 * re * im));
    const posReal = integrateCurveGL((x) => cDiv(C(Math.log(x), 0), C(x * x + a * a, 0)), () => C(1, 0), eps, R, 36);
    const negReal = integrateCurveGL((x) => cDiv(C(Math.log(-x), Math.PI), C(x * x + a * a, 0)), () => C(1, 0), -R, -eps, 36);
    const bigArc = integrateCurveGL(
      (th) => evalLogUhp(R * Math.cos(th), R * Math.sin(th), th),
      (th) => C(-R * Math.sin(th), R * Math.cos(th)),
      0, Math.PI, 36,
    );
    const smallArc = integrateCurveGL(
      (th) => evalLogUhp(eps * Math.cos(th), eps * Math.sin(th), th),
      (th) => C(-eps * Math.sin(th), eps * Math.cos(th)),
      Math.PI, 0, 28,
    );
    const sum = cAdd(cAdd(posReal, negReal), cAdd(bigArc, smallArc));
    const exactLoop = C((Math.PI * Math.log(a)) / a, (Math.PI * Math.PI) / (2 * a));
    const realLimit = C((Math.PI * Math.log(a)) / (2 * a), 0);
    return {
      exactLoop,
      realLimit,
      sum,
      error: cAbs(cSub(sum, exactLoop)),
      segments: [
        { name: tex`正实轴 \([\varepsilon, R]\)（\(\arg z=0\)）`, val: posReal, color: '#7edacb' },
        { name: tex`负实轴 \([-R, -\varepsilon]\)（\(\arg z=\pi\)）`, val: negReal, color: '#a58cff' },
        { name: tex`小弧 \(C_\varepsilon\)（顺时针避开 0）`, val: smallArc, color: '#ffbf52' },
        { name: tex`上半大弧 \(C_R\)`, val: bigArc, color: '#f68059' },
      ],
      boundLabel: '大弧 + 小弧 ML 上界',
      bound: (Math.PI * R * Math.hypot(Math.log(R), Math.PI)) / (R * R - a * a)
        + (Math.PI * eps * Math.hypot(Math.log(eps), Math.PI)) / (a * a - eps * eps),
      note: tex`支割线藏在负虚轴，上半平面内单值解析！实部给出 \(2I=\frac{\pi\ln a}{a}\)（\(a=1\) 时对称归零），虚部同时免费送出 \(\int_0^\infty\frac{\mathrm dx}{x^2+a^2}=\frac{\pi}{2a}\)！`,
    };
  }

  // quarter circle
  const R = params.R ?? 2.8;
  const f = (z) => cDiv(C(1, 0), cAdd(C(1, 0), cPow(z, C(4, 0))));
  const realSeg = integrateCurveGL((x) => f(C(x, 0)), () => C(1, 0), 0, R, 24);
  const arcSeg = integrateCurveGL(
    (th) => f(C(R * Math.cos(th), R * Math.sin(th))),
    (th) => C(-R * Math.sin(th), R * Math.cos(th)),
    0, Math.PI / 2, 24,
  );
  const imagSeg = integrateCurveGL((y) => f(C(0, y)), () => C(0, 1), R, 0, 24);
  const sum = cAdd(cAdd(realSeg, arcSeg), imagSeg);
  const exactLoop = C((Math.PI / 2) * Math.cos(-Math.PI / 4), (Math.PI / 2) * Math.sin(-Math.PI / 4));
  return {
    exactLoop,
    realLimit: C(Math.PI / (2 * Math.SQRT2), 0),
    sum,
    error: cAbs(cSub(sum, exactLoop)),
    segments: [
      { name: '实轴段 [0, R]', val: realSeg, color: '#7edacb' },
      { name: tex`虚轴段 \(iR \to 0\)（\(=-i I_R\)）`, val: imagSeg, color: '#a58cff' },
      { name: tex`四分之一圆弧 \(C_R\)`, val: arcSeg, color: '#f68059' },
    ],
    boundLabel: '四分之一弧上界 πR/(2(R⁴−1))',
    bound: (Math.PI * R) / (2 * (R ** 4 - 1)),
    note: tex`四个根 \(e^{i(2k+1)\pi/4}\) 均匀分布在单位圆上，第一象限只包住 \(e^{i\pi/4}\)；两轴合并成 \((1-i)I_R\)。`,
  };
}

function drawStudioSvg(mode, params, evalRes) {
  const bg = '<rect width="420" height="280" fill="#121923" rx="10"/>';
  if (mode === 'semicircle') {
    const R = params.R;
    const upper = params.t >= 0;
    const cy = upper ? 196 : 84;
    const scale = 148 / Math.max(2.2, R);
    const rx = R * scale;
    const sweep = upper ? 0 : 1;
    const poleY = cy - (upper ? scale : -scale);
    const poleLabel = upper ? 'i' : '−i';
    const otherY = cy + (upper ? scale : -scale);
    return `${bg}
      <path d="M22 ${cy}H398M210 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <path d="M${210 + rx} ${cy} A${rx} ${rx} 0 0 ${sweep} ${210 - rx} ${cy} Z" fill="rgba(246,128,89,0.09)" stroke="#f68059" stroke-width="2.8"/>
      <path d="M${210 - rx} ${cy}H${210 + rx}" stroke="#7edacb" stroke-width="3.2"/>
      <circle cx="210" cy="${poleY}" r="6" fill="#f68059"/><text x="220" y="${poleY + 4}" fill="#ffbe9e" font-size="14" font-family="Georgia,serif">${poleLabel}</text>
      <circle cx="210" cy="${otherY}" r="5" fill="#637480"/><text x="220" y="${otherY + 4}" fill="#8ea1ad" font-size="13" font-family="Georgia,serif">${upper ? '−i' : 'i'}</text>
      <text x="${210 - rx - 14}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">−R</text>
      <text x="${210 + rx + 4}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">R</text>`;
  }
  if (mode === 'indent') {
    const R = params.R;
    const eps = params.eps;
    const cy = 200;
    const scale = 152 / Math.max(2.4, R);
    const ox = 210;
    const rx = R * scale;
    const p1x = ox + scale;
    const epsPx = Math.max(12, eps * scale);
    return `${bg}
      <path d="M22 ${cy}H398M${ox} 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <path d="M${ox + rx} ${cy} A${rx} ${rx} 0 0 0 ${ox - rx} ${cy}" fill="rgba(246,128,89,0.08)" stroke="#f68059" stroke-width="2.6"/>
      <path d="M${ox - rx} ${cy}H${p1x - epsPx}" stroke="#7edacb" stroke-width="3.2"/>
      <path d="M${p1x + epsPx} ${cy}H${ox + rx}" stroke="#7edacb" stroke-width="3.2"/>
      <path d="M${p1x - epsPx} ${cy} A${epsPx} ${epsPx} 0 0 1 ${p1x + epsPx} ${cy}" fill="none" stroke="#ffbf52" stroke-width="3"/>
      <circle cx="${ox}" cy="${cy - scale}" r="6" fill="#f68059"/><text x="${ox + 9}" y="${cy - scale + 4}" fill="#ffbe9e" font-size="14" font-family="Georgia,serif">i</text>
      <circle cx="${p1x}" cy="${cy}" r="5.5" fill="#ffbf52"/><text x="${p1x - 4}" y="${cy + 19}" fill="#ffe09e" font-size="13" font-family="Georgia,serif">1</text>
      <circle cx="${ox}" cy="${cy + scale}" r="4.5" fill="#637480"/><text x="${ox + 9}" y="${cy + scale + 4}" fill="#8ea1ad" font-size="12" font-family="Georgia,serif">−i</text>`;
  }
  if (mode === 'rectangle') {
    const R = params.R;
    const sy = 44;
    const cy = 220;
    const scaleX = 165 / Math.max(2.0, R);
    const rx = R * scaleX;
    const topY = cy - Math.PI * sy;
    return `${bg}
      <path d="M22 ${cy}H398M210 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <rect x="${210 - rx}" y="${topY}" width="${2 * rx}" height="${cy - topY}" fill="rgba(126,218,203,0.08)" stroke="#f68059" stroke-width="2.4"/>
      <path d="M${210 - rx} ${cy}H${210 + rx}" stroke="#7edacb" stroke-width="3.4"/>
      <path d="M${210 - rx} ${topY}H${210 + rx}" stroke="#8bd8bd" stroke-width="3.4"/>
      <circle cx="210" cy="${(cy + topY) / 2}" r="6" fill="#f68059"/>
      <text x="220" y="${(cy + topY) / 2 + 5}" fill="#ffbe9e" font-size="13" font-family="Georgia,serif">iπ/2</text>
      <text x="${210 + rx + 5}" y="${topY + 4}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">R+iπ</text>
      <text x="${210 - rx - 14}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">−R</text>
      <text x="${210 + rx + 4}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">R</text>`;
  }
  if (mode === 'keyhole') {
    const R = params.R;
    const eps = params.eps;
    const scale = 112 / Math.max(2.0, R);
    const ox = 210; const oy = 140;
    const rPx = R * scale;
    const ePx = Math.max(15, eps * scale);
    const gap = 8;
    const dxR = Math.sqrt(Math.max(1, rPx * rPx - gap * gap));
    const dxE = Math.sqrt(Math.max(1, ePx * ePx - gap * gap));
    return `${bg}
      <path d="M22 ${oy}H398M${ox} 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <line x1="${ox}" y1="${oy}" x2="404" y2="${oy}" stroke="#a58cff" stroke-width="2" stroke-dasharray="5 4"/>
      <path d="M${ox + dxR} ${oy - gap} A${rPx} ${rPx} 0 1 0 ${ox + dxR} ${oy + gap}" fill="none" stroke="#f68059" stroke-width="2.6"/>
      <path d="M${ox + dxE} ${oy - gap} A${ePx} ${ePx} 0 1 0 ${ox + dxE} ${oy + gap}" fill="none" stroke="#ffbf52" stroke-width="2.6"/>
      <line x1="${ox + dxE}" y1="${oy - gap}" x2="${ox + dxR}" y2="${oy - gap}" stroke="#7edacb" stroke-width="3"/>
      <line x1="${ox + dxR}" y1="${oy + gap}" x2="${ox + dxE}" y2="${oy + gap}" stroke="#a58cff" stroke-width="3"/>
      <circle cx="${ox - scale}" cy="${oy}" r="6" fill="#f68059"/><text x="${ox - scale - 10}" y="${oy + 20}" fill="#ffbe9e" font-size="13" font-family="Georgia,serif">−1</text>
      <rect x="${ox + rPx + 7}" y="${oy - 29}" width="76" height="19" rx="4" fill="#121923" fill-opacity="0.9"/>
      <text x="${ox + rPx + 12}" y="${oy - 15}" fill="#7edacb" font-size="11">上岸 arg=0</text>
      <rect x="${ox + rPx + 7}" y="${oy + 10}" width="81" height="19" rx="4" fill="#121923" fill-opacity="0.9"/>
      <text x="${ox + rPx + 12}" y="${oy + 24}" fill="#c6b5ff" font-size="11">下岸 arg=2π</text>`;
  }
  if (mode === 'unit-circle') {
    const ox = 210; const oy = 140; const sc = 78;
    const zinX = ox + evalRes.zIn * sc;
    const zoutClamped = evalRes.zOut === null ? null : Math.max(-2.3, Math.min(2.3, evalRes.zOut));
    return `${bg}
      <path d="M22 ${oy}H398M${ox} 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <circle cx="${ox}" cy="${oy}" r="${sc}" fill="rgba(126,218,203,0.1)" stroke="#7edacb" stroke-width="2.8"/>
      <circle cx="${zinX}" cy="${oy}" r="6.5" fill="#f68059"/>
      <text x="${zinX - 10}" y="${oy - 12}" fill="#ffbe9e" font-size="12" font-family="SFMono-Regular,monospace">z₊</text>
      ${zoutClamped !== null ? `<circle cx="${ox + zoutClamped * sc}" cy="${oy}" r="5.5" fill="#6d7e8a"/><text x="${ox + zoutClamped * sc - 10}" y="${oy + 20}" fill="#a4b6c1" font-size="12" font-family="SFMono-Regular,monospace">z₋</text>` : ''}
      <text x="${ox + sc + 5}" y="${oy + 15}" fill="#9fb0bc" font-size="12">1</text>
      <text x="${ox - sc - 16}" y="${oy + 15}" fill="#9fb0bc" font-size="12">−1</text>`;
  }
  if (mode === 'sinc') {
    const R = params.R;
    const eps = params.eps;
    const cy = 200;
    const scale = 152 / Math.max(2.4, R);
    const ox = 210;
    const rx = R * scale;
    const epsPx = Math.max(14, eps * scale);
    return `${bg}
      <path d="M22 ${cy}H398M${ox} 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <path d="M${ox + rx} ${cy} A${rx} ${rx} 0 0 0 ${ox - rx} ${cy}" fill="rgba(246,128,89,0.08)" stroke="#f68059" stroke-width="2.6"/>
      <path d="M${ox - rx} ${cy}H${ox - epsPx}" stroke="#7edacb" stroke-width="3.2"/>
      <path d="M${ox + epsPx} ${cy}H${ox + rx}" stroke="#7edacb" stroke-width="3.2"/>
      <path d="M${ox - epsPx} ${cy} A${epsPx} ${epsPx} 0 0 1 ${ox + epsPx} ${cy}" fill="none" stroke="#ffbf52" stroke-width="3"/>
      <circle cx="${ox}" cy="${cy}" r="5.5" fill="#ffbf52"/><text x="${ox - 4}" y="${cy + 19}" fill="#ffe09e" font-size="13" font-family="Georgia,serif">0</text>
      <text x="${ox - rx - 14}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">−R</text>
      <text x="${ox + rx + 4}" y="${cy + 18}" fill="#cad6dc" font-size="12" font-family="SFMono-Regular,monospace">R</text>`;
  }
  if (mode === 'dogbone') {
    const eta = params.eta;
    const ox = 210; const oy = 140;
    const sc = 112;
    const aPx = Math.cosh(eta) * sc;
    const bPx = Math.max(6, Math.sinh(eta) * sc);
    return `${bg}
      <path d="M22 ${oy}H398M${ox} 18V262" stroke="#4f5f6b" stroke-width="1"/>
      <line x1="${ox - sc}" y1="${oy}" x2="${ox + sc}" y2="${oy}" stroke="#a58cff" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="${ox}" cy="${oy}" rx="${aPx.toFixed(1)}" ry="${bPx.toFixed(1)}" fill="rgba(126,218,203,0.1)" stroke="#7edacb" stroke-width="2.6"/>
      <circle cx="${ox - sc}" cy="${oy}" r="5.5" fill="#f68059"/><text x="${ox - sc - 16}" y="${oy + 22}" fill="#ffbe9e" font-size="12" font-family="Georgia,serif">−1</text>
      <circle cx="${ox + sc}" cy="${oy}" r="5.5" fill="#f68059"/><text x="${ox + sc + 6}" y="${oy + 22}" fill="#ffbe9e" font-size="12" font-family="Georgia,serif">1</text>
      <text x="16" y="24" fill="#c7d6df" font-size="11.5" font-family="SFMono-Regular,monospace">支割线 [−1, 1] · η = ${eta.toFixed(2)}</text>`;
  }
  if (mode === 'wedge') {
    const n = Math.round(params.n ?? 5);
    const R = params.R;
    const ox = 155; const oy = 228;
    const sc = 178 / Math.max(2.0, R);
    const rPx = R * sc;
    const alpha = (2 * Math.PI) / n;
    const ex = ox + rPx * Math.cos(alpha);
    const ey = oy - rPx * Math.sin(alpha);
    const largeArc = alpha > Math.PI ? 1 : 0;
    const roots = Array.from({ length: n }, (_, k) => {
      const th = ((2 * k + 1) * Math.PI) / n;
      const x = ox + Math.cos(th) * sc;
      const y = oy - Math.sin(th) * sc;
      const active = k === 0;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${active ? 6.5 : 4.2}" fill="${active ? '#f68059' : '#5e707d'}"/>`;
    }).join('');
    const p0x = ox + Math.cos(Math.PI / n) * sc;
    const p0y = oy - Math.sin(Math.PI / n) * sc;
    return `${bg}
      <path d="M22 ${oy}H398M${ox} 16V264" stroke="#4f5f6b" stroke-width="1"/>
      <path d="M${ox} ${oy}L${(ox + rPx).toFixed(1)} ${oy}A${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 ${largeArc} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}Z" fill="rgba(246,128,89,0.10)" stroke="#f68059" stroke-width="2.6"/>
      <line x1="${ox}" y1="${oy}" x2="${(ox + rPx).toFixed(1)}" y2="${oy}" stroke="#7edacb" stroke-width="3.2"/>
      <line x1="${ex.toFixed(1)}" y1="${ey.toFixed(1)}" x2="${ox}" y2="${oy}" stroke="#a58cff" stroke-width="3.2"/>
      ${roots}
      <text x="${(p0x + 9).toFixed(1)}" y="${(p0y + 3).toFixed(1)}" fill="#ffbe9e" font-size="12" font-family="Georgia,serif">e^{iπ/${n}}</text>
      <text x="16" y="24" fill="#c7d6df" font-size="11.5" font-family="SFMono-Regular,monospace">楔形张角 2π/${n} = ${(360 / n).toFixed(0)}°（恰含 1 个极点）</text>`;
  }
  if (mode === 'log-semi') {
    const a = params.a;
    const R = Math.max(params.R, a + 1.5);
    const eps = Math.min(params.eps, a * 0.45);
    const cy = 198;
    const ox = 210;
    const scale = 152 / Math.max(2.6, R);
    const rx = R * scale;
    const epsPx = Math.max(13, eps * scale);
    const poleY = cy - a * scale;
    return `${bg}
      <path d="M22 ${cy}H398M${ox} 18V264" stroke="#4f5f6b" stroke-width="1"/>
      <line x1="${ox}" y1="${cy}" x2="${ox}" y2="268" stroke="#a58cff" stroke-width="2.6" stroke-dasharray="5 4"/>
      <path d="M${ox + rx} ${cy} A${rx} ${rx} 0 0 0 ${ox - rx} ${cy}" fill="rgba(246,128,89,0.08)" stroke="#f68059" stroke-width="2.6"/>
      <path d="M${ox - rx} ${cy}H${ox - epsPx}" stroke="#a58cff" stroke-width="3.2"/>
      <path d="M${ox + epsPx} ${cy}H${ox + rx}" stroke="#7edacb" stroke-width="3.2"/>
      <path d="M${ox - epsPx} ${cy} A${epsPx} ${epsPx} 0 0 1 ${ox + epsPx} ${cy}" fill="none" stroke="#ffbf52" stroke-width="3"/>
      <circle cx="${ox}" cy="${poleY.toFixed(1)}" r="6" fill="#f68059"/>
      <text x="${ox + 9}" y="${(poleY + 4).toFixed(1)}" fill="#ffbe9e" font-size="13" font-family="Georgia,serif">ia (${a.toFixed(1)}i)</text>
      <text x="${ox + 8}" y="256" fill="#c6b5ff" font-size="11">负虚轴支割线</text>
      <text x="16" y="24" fill="#c7d6df" font-size="11.5" font-family="SFMono-Regular,monospace">负实轴 arg=π · 正实轴 arg=0</text>`;
  }
  // quarter
  const R = params.R;
  const ox = 175; const oy = 225;
  const sc = 175 / Math.max(2.0, R);
  const rPx = R * sc;
  const roots = [1, 3, 5, 7].map((k) => {
    const th = (k * Math.PI) / 4;
    const x = ox + Math.cos(th) * sc;
    const y = oy - Math.sin(th) * sc;
    const active = k === 1;
    return `<circle cx="${x}" cy="${y}" r="${active ? 6.5 : 4.5}" fill="${active ? '#f68059' : '#5e707d'}"/>`;
  }).join('');
  return `${bg}
    <path d="M22 ${oy}H398M${ox} 16V264" stroke="#4f5f6b" stroke-width="1"/>
    <path d="M${ox} ${oy}L${ox + rPx} ${oy}A${rPx} ${rPx} 0 0 0 ${ox} ${oy - rPx}Z" fill="rgba(246,128,89,0.09)" stroke="#f68059" stroke-width="2.6"/>
    <line x1="${ox}" y1="${oy}" x2="${ox + rPx}" y2="${oy}" stroke="#7edacb" stroke-width="3.2"/>
    <line x1="${ox}" y1="${oy - rPx}" x2="${ox}" y2="${oy}" stroke="#a58cff" stroke-width="3.2"/>
    ${roots}
    <text x="${ox + Math.SQRT1_2 * sc + 8}" y="${oy - Math.SQRT1_2 * sc + 2}" fill="#ffbe9e" font-size="12" font-family="Georgia,serif">e^{iπ/4}</text>
    <text x="${ox + rPx + 4}" y="${oy + 16}" fill="#cad6dc" font-size="12">R</text>
    <text x="${ox - 24}" y="${oy - rPx + 4}" fill="#cad6dc" font-size="12">iR</text>`;
}

function mountIntegralStudio(root) {
  root.innerHTML = tex`
    <div class="studio-shell">
      <div class="studio-head">
        <div>
          <span class="tiny-label">CONTOUR INTEGRAL STUDIO · 十大实积分围道工作台</span>
          <h3>切换围道类型，分段数值核对 \(\sum \text{各段}=2\pi i\sum\Res\)</h3>
        </div>
        <div class="studio-tabs" role="group" aria-label="选择实积分围道类型">
          ${INTEGRAL_MODES.map((m) => `<button type="button" data-studio-mode="${m.id}" aria-pressed="false">${m.label}</button>`).join('')}
        </div>
      </div>
      <div class="studio-formula" id="studio-formula"></div>
      <div class="studio-grid">
        <div class="studio-visual">
          <svg id="studio-svg" viewBox="0 0 420 280" role="img" aria-label="当前实积分围道示意图"></svg>
          <div id="studio-sliders" class="studio-sliders"></div>
          <p id="studio-note" class="studio-note"></p>
        </div>
        <div class="studio-metrics" aria-live="polite">
          <div id="studio-segments" class="studio-segments"></div>
          <div class="studio-totals">
            <div><span>数值总和 Σ 各段</span><strong id="studio-sum" class="no-math-render"></strong></div>
            <div><span>留数定理精确值</span><strong id="studio-exact" class="no-math-render"></strong></div>
            <div><span>闭路核对误差</span><strong id="studio-err" class="no-math-render"></strong></div>
            <div><span id="studio-bound-label">上界</span><strong id="studio-bound" class="no-math-render"></strong></div>
          </div>
          <div class="studio-limit">实轴目标极限值：<strong id="studio-limit" class="no-math-render"></strong></div>
        </div>
      </div>
    </div>`;

  const modeBtns = [...root.querySelectorAll('[data-studio-mode]')];
  const slidersBox = root.querySelector('#studio-sliders');
  let mode = 'semicircle';
  const state = { R: 3.0, t: 1.0, eps: 0.2, a: 0.5, b: 1.0, eta: 0.35, n: 5 };

  function buildSliders() {
    const configs = {
      semicircle: [
        ['R', '半圆半径 R', 1.5, 8.0, 0.1],
        ['t', '傅里叶频率 t（试着拉成负值！）', -3.0, 3.0, 0.2],
      ],
      indent: [
        ['R', '大半圆半径 R', 2.0, 8.0, 0.2],
        ['eps', '小半圆半径 ε', 0.05, 0.45, 0.02],
      ],
      rectangle: [
        ['R', '矩形半宽 R', 1.0, 5.0, 0.1],
      ],
      keyhole: [
        ['a', '指数参数 a ∈ (0,1)', 0.15, 0.85, 0.05],
        ['eps', '内圆半径 ε', 0.05, 0.35, 0.02],
        ['R', '外圆半径 R', 2.0, 7.0, 0.2],
      ],
      'unit-circle': [
        ['a', '常数项 a', 1.2, 4.0, 0.1],
        ['b', '余弦系数 b（|b|<a）', -2.5, 2.5, 0.1],
      ],
      quarter: [
        ['R', '四分之一弧半径 R', 1.4, 6.0, 0.1],
      ],
      sinc: [
        ['R', '大半圆半径 R', 2.0, 10.0, 0.2],
        ['eps', '小半圆半径 ε', 0.05, 0.5, 0.02],
      ],
      dogbone: [
        ['eta', '椭圆贴合参数 η（拖小观察逼近 [−1,1]）', 0.05, 0.85, 0.02],
      ],
      wedge: [
        ['n', '幂次 n（扇区夹角 2π/n）', 3, 8, 1],
        ['R', '扇弧半径 R', 1.5, 6.0, 0.1],
      ],
      'log-semi': [
        ['a', '极点高度 a（试着滑过 a = 1！）', 0.4, 3.0, 0.1],
        ['eps', '原点凹口 ε', 0.05, 0.25, 0.02],
        ['R', '大半圆半径 R', 3.5, 9.0, 0.2],
      ],
    };
    const items = configs[mode];
    slidersBox.innerHTML = items.map(([key, label, min, max, step]) => `
      <label for="studio-${key}"><span>${label}</span><output id="studio-out-${key}">${state[key].toFixed(2)}</output>
        <input id="studio-${key}" data-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${state[key]}">
      </label>`).join('');
    slidersBox.querySelectorAll('input').forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.param;
        state[key] = input.valueAsNumber;
        if (mode === 'unit-circle' && key === 'a') {
          const lim = Number((state.a - 0.15).toFixed(2));
          state.b = Math.max(-lim, Math.min(lim, state.b));
          const bInput = slidersBox.querySelector('#studio-b');
          if (bInput) { bInput.min = String(-lim); bInput.max = String(lim); bInput.value = String(state.b); }
        }
        render();
      });
    });
  }

  function render() {
    const info = INTEGRAL_MODES.find((m) => m.id === mode);
    root.querySelector('#studio-formula').textContent = tex`\[${info.formula}\]`;
    const evalRes = evaluateIntegralMode(mode, state);
    root.querySelector('#studio-svg').innerHTML = drawStudioSvg(mode, state, evalRes);
    root.querySelector('#studio-note').textContent = evalRes.note;
    slidersBox.querySelectorAll('input').forEach((input) => {
      const k = input.dataset.param;
      const out = slidersBox.querySelector(`#studio-out-${k}`);
      if (out) out.textContent = k === 'n' ? String(Math.round(state[k])) : (k === 'b' && evalRes.safeB !== undefined ? evalRes.safeB : state[k]).toFixed(2);
    });
    root.querySelector('#studio-segments').innerHTML = evalRes.segments.map((s) => `
      <div class="studio-seg-row"><span class="studio-dot" style="background:${s.color}"></span><span>${s.name}</span><strong class="no-math-render">${formatApproxComplex(s.val, { digits: 4 })}</strong></div>`).join('');
    root.querySelector('#studio-sum').textContent = formatApproxComplex(evalRes.sum, { digits: 5 });
    root.querySelector('#studio-exact').textContent = formatApproxComplex(evalRes.exactLoop, { digits: 5 });
    root.querySelector('#studio-err').textContent = evalRes.error < 1e-10 ? '< 1e−10' : evalRes.error.toExponential(2);
    root.querySelector('#studio-bound-label').textContent = evalRes.boundLabel;
    root.querySelector('#studio-bound').textContent = evalRes.bound.toFixed(4);
    root.querySelector('#studio-limit').textContent = formatApproxComplex(evalRes.realLimit, { digits: 5 });
  }

  function selectMode(next) {
    mode = next;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.studioMode === mode)));
    if (mode === 'semicircle') { state.R = 3.0; state.t = 1.0; }
    if (mode === 'indent') { state.R = 3.5; state.eps = 0.2; }
    if (mode === 'rectangle') { state.R = 2.6; }
    if (mode === 'keyhole') { state.a = 0.5; state.eps = 0.15; state.R = 4.0; }
    if (mode === 'unit-circle') { state.a = 2.0; state.b = 1.0; }
    if (mode === 'quarter') { state.R = 2.8; }
    if (mode === 'sinc') { state.R = 4.0; state.eps = 0.2; }
    if (mode === 'dogbone') { state.eta = 0.35; }
    if (mode === 'wedge') { state.n = 5; state.R = 2.8; }
    if (mode === 'log-semi') { state.a = 1.5; state.eps = 0.12; state.R = 5.0; }
    buildSliders();
    render();
  }

  modeBtns.forEach((b) => b.addEventListener('click', () => selectMode(b.dataset.studioMode)));
  selectMode('semicircle');
}

if (typeof document !== 'undefined') {
  const el = document.getElementById('integral-studio');
  if (el) mountIntegralStudio(el);
}
