import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import {
  C, cAdd, cSub, cMul, cDiv, cAbs, compileComplexExpr, extractLaurent, inspectSingularity,
} from '../dist/complex-expr.js';
import { PHASE_PRESETS } from '../dist/phase-lab.js';
import { ROUCHE_PRESETS, evaluateHomotopy } from '../dist/rouche-lab.js';
import { INTEGRAL_MODES, evaluateIntegralMode } from '../dist/integral-studio.js';
import { POLYGON_PRESETS, polygonWinding, evaluatePolygonIntegral } from '../dist/polygon-lab.js';
import { analyzeRational, partialFractions } from '../dist/rational-lab.js';
import { SYMBOLIC_PRESETS, analyzeSymbolicResidue } from '../dist/symbolic-lab.js';
import { SERIES_MODES, evaluateSeriesSum } from '../dist/series-sum-lab.js';
import { BLITZ_POOL } from '../dist/speed-drill.js';
import { RIEMANN_FUNCS, stereoToSphere } from '../dist/riemann-lab.js';
import { evaluateDeformationIntegral } from '../dist/deform-lab.js';
import { PHYSICS_TABS } from '../dist/physics-apps.js';

const approx = (actual, expected, tol = 1e-6, msg = '') => {
  assert.ok(cAbs(cSub(actual, expected)) < tol, `${msg} got (${actual.re}, ${actual.im}), expected (${expected.re}, ${expected.im})`);
};

test('complex-expr parses textbook syntax, implicit multiply and elementary functions', () => {
  assert.ok(Math.abs(compileComplexExpr('2(1+3)')(C(0)).re - 8) < 1e-12);
  approx(compileComplexExpr('e^(i*pi)')(C(0)), C(-1, 0), 1e-12);
  approx(compileComplexExpr('2z^2 - iz + 3')(C(1, 2)), C(-1, 7), 1e-12);
  approx(compileComplexExpr('exp(iz)/z')(C(0, 1)), C(0, -Math.exp(-1)), 1e-12);
  approx(compileComplexExpr('cos(piz)')(C(1, 0)), C(-1, 0), 1e-12);
  approx(compileComplexExpr('e^(itz)')(C(0, 1), { t: 2 }), C(Math.exp(-2), 0), 1e-12);
  approx(compileComplexExpr('sin(z)/z')(C(0.5, 0.2)), compileComplexExpr('(exp(i*z)-exp(-i*z))/(2*i*z)')(C(0.5, 0.2)), 1e-12);
  approx(compileComplexExpr('cot(pi*z)')(C(0.25, 0)), C(1, 0), 1e-12);
  approx(compileComplexExpr('cosh(i*pi/2)')(C(0)), C(0, 0), 1e-12);
  assert.throws(() => compileComplexExpr(''));
  assert.throws(() => compileComplexExpr('eval(z)'));
  assert.throws(() => compileComplexExpr('sin z'));
  assert.throws(() => compileComplexExpr('(1+z'));
});

test('Cauchy-Laurent extractor recovers exact residues and all three annuli', () => {
  // 1/z^2: order 2 pole, residue 0
  const p2 = inspectSingularity(compileComplexExpr('1/z^2'), C(0, 0), 0.65);
  assert.equal(p2.minNegPower, -2);
  approx(p2.residue, C(0, 0), 1e-10);
  assert.equal(p2.reliable, true);

  // e^z / (z-1)^3 at z=1 => Res = e/2
  const exp3 = inspectSingularity(compileComplexExpr('exp(z)/(z-1)^3'), C(1, 0), 0.5);
  assert.equal(exp3.minNegPower, -3);
  approx(exp3.residue, C(Math.E / 2, 0), 1e-9);

  // e^(1/z) at 0 => essential, Res = 1
  const ess = inspectSingularity(compileComplexExpr('exp(1/z)'), C(0, 0), 0.6);
  approx(ess.residue, C(1, 0), 1e-9);
  assert.equal(ess.kind, 'essential');

  // (1 - cos z) / (z^4 sin z) at 0 => order 3 pole, Res = 1/24
  const cancel = inspectSingularity(compileComplexExpr('(1-cos(z))/(z^4*sin(z))'), C(0, 0), 0.45);
  assert.equal(cancel.minNegPower, -3);
  approx(cancel.residue, C(1 / 24, 0), 1e-8);

  // 1/((z-1)(z-2)) across 3 annuli around 0: a_{-1} = 0, -1, 0
  const fAnn = compileComplexExpr('1/((z-1)*(z-2))');
  approx(extractLaurent(fAnn, C(0, 0), 0.5).residue, C(0, 0), 1e-10);
  approx(extractLaurent(fAnn, C(0, 0), 1.5).residue, C(-1, 0), 1e-10);
  approx(extractLaurent(fAnn, C(0, 0), 2.5).residue, C(0, 0), 1e-10);

  // Keyhole branch cut at -1 for a = 0.5: z^{-0.5}/(1+z) with positive branch [0, 2pi) => e^{-i pi / 2} = -i
  const kh = inspectSingularity(compileComplexExpr('z^(a-1)/(1+z)'), C(-1, 0), 0.4, { params: { a: 0.5 }, branch: 'positive' });
  approx(kh.residue, C(0, -1), 1e-9);

  // Every preset compiles cleanly
  for (const preset of PHASE_PRESETS) {
    const fn = compileComplexExpr(preset.expr);
    assert.ok(Number.isFinite(cAbs(fn(C(0.31, 0.27), { a: preset.paramDefault ?? 0.5 }, preset.branch))), preset.id);
  }
});

test('Rouche and Argument Principle presets match exact winding numbers and bounds', () => {
  const q = ROUCHE_PRESETS.find((p) => p.id === 'quintic');
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const res = evaluateHomotopy(q, 1.0, t, 360);
    assert.equal(res.roucheHolds, true);
    assert.equal(res.winding, 1);
  }

  const argP = ROUCHE_PRESETS.find((p) => p.id === 'arg-principle');
  assert.equal(evaluateHomotopy(argP, 0.6, 0).winding, -1);
  assert.equal(evaluateHomotopy(argP, 1.5, 0).winding, 3);
  assert.equal(evaluateHomotopy(argP, 2.4, 0).winding, 2);
  assert.equal(evaluateHomotopy(argP, 1.0, 0).hitOrigin, true);

  const ann = ROUCHE_PRESETS.find((p) => p.id === 'quartic-annulus');
  assert.equal(evaluateHomotopy(ann, 1.0, 1).roucheHolds, true);
  assert.equal(evaluateHomotopy(ann, 1.0, 1).winding, 1);
  assert.equal(evaluateHomotopy(ann, 2.0, 1).roucheHolds, true);
  assert.equal(evaluateHomotopy(ann, 2.0, 1).winding, 4);

  const expR = ROUCHE_PRESETS.find((p) => p.id === 'exp-rouche');
  assert.equal(evaluateHomotopy(expR, 1.0, 1).roucheHolds, true);
  assert.equal(evaluateHomotopy(expR, 1.0, 1).winding, 1);

  const cz = ROUCHE_PRESETS.find((p) => p.id === 'cubic-zeros');
  assert.equal(evaluateHomotopy(cz, 0.6, 0).winding, 1);
  assert.equal(evaluateHomotopy(cz, 1.5, 0).winding, 2);
  assert.equal(evaluateHomotopy(cz, 2.4, 0).winding, 3);
});

test('all 8 real-integral studio contours satisfy residue theorem to high accuracy', () => {
  assert.equal(INTEGRAL_MODES.length, 8);
  const cases = [
    ['semicircle', { R: 3.0, t: 1.0 }],
    ['semicircle', { R: 3.0, t: -1.5 }],
    ['semicircle', { R: 3.0, t: 0.0 }],
    ['indent', { R: 3.5, eps: 0.2 }],
    ['rectangle', { R: 2.6 }],
    ['keyhole', { a: 0.5, eps: 0.15, R: 4.0 }],
    ['keyhole', { a: 0.3, eps: 0.12, R: 4.5 }],
    ['unit-circle', { a: 2.0, b: 1.0 }],
    ['unit-circle', { a: 2.0, b: 0.0 }],
    ['quarter', { R: 2.8 }],
    ['sinc', { R: 4.0, eps: 0.2 }],
    ['dogbone', { eta: 0.35 }],
    ['dogbone', { eta: 0.08 }],
  ];
  for (const [mode, params] of cases) {
    const res = evaluateIntegralMode(mode, params);
    assert.ok(res.error < 1e-5, `${mode} ${JSON.stringify(params)} err=${res.error}`);
  }
});

test('polygon winding odometer matches exact integers and Gauss-Legendre integral', () => {
  const expected = {
    triangle: [1, 0, 0],
    figure8: [1, -1, 0],
    double: [2, 0, 0],
    pentagram: [2, 0, 0],
    'cw-rect': [-1, -1, 0],
    slit: [0, 1, 1],
  };
  for (const preset of POLYGON_PRESETS) {
    const res = evaluatePolygonIntegral(preset.pts);
    assert.equal(res.hit, false, preset.id);
    assert.deepEqual(res.rows.map((r) => r.winding), expected[preset.id], preset.id);
    assert.ok(res.error < 1e-6, `${preset.id} err=${res.error}`);
  }
  // Boundary pole detection
  assert.equal(polygonWinding([[-1, 0], [1, 0], [0, 1]], C(0, 0)).hit, true);
});

test('exact rational partial fraction decomposition reconstructs P(z)/D(z)', () => {
  const toC = (q) => C(Number(q.re.numerator) / Number(q.re.denominator), Number(q.im.numerator) / Number(q.im.denominator));
  const evalDesc = (poly, z) => poly.reduce((acc, c) => cAdd(cMul(acc, z), toC(c)), C(0, 0));
  const cases = [
    ['1', [{ point: '0', order: 2 }, { point: '1', order: 1 }]],
    ['1, 0, -2, 1', [{ point: '1', order: 2 }]],
    ['1, 2', [{ point: 'i', order: 1 }, { point: '-i', order: 1 }]],
    ['1, -2, 1', [{ point: '1', order: 2 }, { point: '-2', order: 1 }]],
    ['2, 0, 3, -1, 5', [{ point: '0', order: 1 }, { point: '2', order: 2 }]],
  ];
  const probe = C(1.7, -0.8);
  for (const [num, factors] of cases) {
    const data = analyzeRational(num, factors);
    const pf = partialFractions(data);
    let lhs = evalDesc(data.numerator, probe);
    for (const f of data.finite) {
      let denom = C(1, 0);
      for (let k = 0; k < f.order; k += 1) denom = cMul(denom, cSub(probe, toC(f.value)));
      lhs = cDiv(lhs, denom);
    }
    let rhs = evalDesc(pf.polynomial, probe);
    for (const term of pf.terms) {
      let denom = C(1, 0);
      for (let k = 0; k < term.order; k += 1) denom = cMul(denom, cSub(probe, toC(term.point)));
      rhs = cAdd(rhs, cDiv(toC(term.coeff), denom));
    }
    approx(rhs, lhs, 1e-10, num);
  }
});

test('all new lab KaTeX formulas compile cleanly with the bundled KaTeX', () => {
  const scope = { self: {} };
  runInNewContext(readFileSync(new URL('../dist/vendor/katex/katex.min.js', import.meta.url), 'utf8'), scope);
  const katex = scope.self.katex;
  const macros = { '\\Res': '\\operatorname{Res}', '\\Ind': '\\operatorname{Ind}' };
  for (const p of PHASE_PRESETS) katex.renderToString(p.formula, { throwOnError: true, macros });
  for (const p of ROUCHE_PRESETS) {
    katex.renderToString(p.formula, { throwOnError: true, macros });
    katex.renderToString(p.fTex, { throwOnError: true, macros });
    katex.renderToString(p.gTex, { throwOnError: true, macros });
  }
  for (const m of INTEGRAL_MODES) katex.renderToString(m.formula, { throwOnError: true, displayMode: true, macros });
  for (const p of SYMBOLIC_PRESETS) katex.renderToString(p.display, { throwOnError: true, macros });
  for (const m of SERIES_MODES) {
    katex.renderToString(m.kernelTex, { throwOnError: true, macros });
    katex.renderToString(m.sumTex, { throwOnError: true, macros });
  }
  for (const b of BLITZ_POOL) {
    assert.ok(b.opts[b.a] !== undefined && b.why);
    for (const s of [b.q, ...b.opts]) {
      s.replace(/\\\((.*?)\\\)/gs, (_, inner) => {
        katex.renderToString(inner, { throwOnError: true, macros });
        return '';
      });
    }
  }
});

test('formal Laurent series engine computes exact residues for all symbolic presets', () => {
  const expected = {
    'cos-cancel': [3, C(1 / 24, 0)],
    bernoulli: [3, C(1 / 12, 0)],
    'cot-z2': [3, C(-1 / 3, 0)],
    'exp-triple': [3, C(Math.E / 2, 0)],
    basel: [3, C(-(Math.PI ** 2) / 3, 0)],
    'sech-pole': [1, C(0, -1)],
    'sin-tail': [3, C(1 / 120, 0)],
    'conj-double': [2, C(0.5, 0)],
  };
  for (const preset of SYMBOLIC_PRESETS) {
    const res = analyzeSymbolicResidue(preset.expr, preset.center);
    const [expOrder, expVal] = expected[preset.id];
    assert.equal(res.order, expOrder, preset.id);
    approx(res.residue, expVal, 1e-8, preset.id);
    if (res.numError !== null) {
      assert.ok(res.numError < 1e-5, `${preset.id} numeric mismatch ${res.numError}`);
    }
  }
  assert.equal(analyzeSymbolicResidue('(exp(z)-1-z)/z^5', '0').order, 3);
  approx(analyzeSymbolicResidue('(exp(z)-1-z)/z^5', '0').residue, C(1 / 24, 0), 1e-9);
});

test('discrete cotangent and cosecant series sums converge to exact closed forms', () => {
  assert.equal(SERIES_MODES.length, 4);
  for (const mode of SERIES_MODES) {
    const s1 = evaluateSeriesSum(mode.id, 3, 1.0);
    const s2 = evaluateSeriesSum(mode.id, 12, 1.0);
    assert.ok(s2.tailErr < s1.tailErr, `${mode.id} should converge`);
    assert.ok(s2.bound < s1.bound, `${mode.id} boundary bound should shrink`);
  }
  assert.ok(evaluateSeriesSum('basel-z4', 10).tailErr < 5e-4);
  assert.ok(evaluateSeriesSum('csc-alt', 10, 1.0).tailErr < 1e-2);
});

test('Riemann sphere stereographic projection stays on the unit sphere and maps poles properly', () => {
  assert.deepEqual(stereoToSphere(0, 0), [0, 0, -1]);
  const eq = stereoToSphere(1, 0);
  assert.ok(Math.abs(eq[2]) < 1e-12 && Math.abs(Math.hypot(...eq) - 1) < 1e-12);
  const far = stereoToSphere(1e4, -2e4);
  assert.ok(far[2] > 0.99999 && Math.abs(Math.hypot(...far) - 1) < 1e-12);
  assert.equal(RIEMANN_FUNCS.length, 5);
  assert.equal(PHYSICS_TABS.length, 4);
});

test('Cauchy deformation keeps the loop integral invariant from outer hull to 3 small circles', () => {
  for (const shape of ['square', 'blob']) {
    for (const s of [0, 0.25, 0.5, 0.75, 0.9, 1.0]) {
      const res = evaluateDeformationIntegral(s, shape);
      assert.ok(res.err < 1e-5, `${shape} s=${s} err=${res.err}`);
    }
  }
});
