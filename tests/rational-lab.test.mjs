import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeCircle, analyzeRational, formatComplex, parseComplex } from '../dist/rational-lab.js';

const factor = (point, order = 1) => ({ point, order });
const residues = result => result.finite.map(point => formatComplex(point.residue));

test('normalizes exact real, fractional and complex input', () => {
  assert.equal(formatComplex(parseComplex('０．１ ＋ ０．３５ｉ')), '1/10 + 7/20i');
  assert.equal(formatComplex(parseComplex('−i')), '−i');
  assert.equal(formatComplex(parseComplex('1/2 + i')), '1/2 + i');
  assert.equal(formatComplex(parseComplex('-0/13-.5i')), '−1/2i');
});

test('computes each Laurent coefficient at a repeated pole', () => {
  const result = analyzeRational('1', [factor('0', 2), factor('1')]);
  assert.equal(result.finite[0].actualOrder, 2);
  assert.deepEqual(result.finite[0].quotient.map(formatComplex), ['−1', '−1', '−1']);
  assert.deepEqual(residues(result), ['−1', '1']);
  assert.equal(formatComplex(result.infinity.residue), '0');
});

test('combines equivalent centers and keeps higher poles even when their residue is zero', () => {
  const result = analyzeRational('1', [factor('1/2', 8), factor('0.5', 8)]);
  assert.equal(result.finite.length, 1);
  assert.equal(result.finite[0].actualOrder, 16);
  assert.equal(formatComplex(result.finite[0].quotient[0]), '1');
  assert.deepEqual(residues(result), ['0']);
});

test('reports both full cancellation and order reduction', () => {
  const result = analyzeRational('1, -2, 1', [factor('1', 2), factor('-2')]);
  assert.equal(result.finite[0].actualOrder, 0);
  assert.equal(formatComplex(result.finite[0].quotient[2]), '1/3');
  assert.deepEqual(residues(result), ['0', '1']);
  assert.equal(formatComplex(result.infinity.residue), '−1');

  const partial = analyzeRational('1, 0, -2, 1', [factor('1', 2)]);
  assert.equal(partial.finite[0].actualOrder, 1);
  assert.deepEqual(residues(partial), ['1']);
  assert.equal(formatComplex(partial.infinity.residue), '−1');
});

test('resolves complex poles with exact real and imaginary components', () => {
  const result = analyzeRational('1, 2', [factor('i'), factor('-i')]);
  assert.deepEqual(residues(result), ['1/2 − i', '1/2 + i']);
  assert.equal(formatComplex(result.infinity.residue), '−1');
  assert.equal(formatComplex(result.total), '0');
});

test('retains exact integers beyond the safe floating-point integer range', () => {
  const result = analyzeRational('99999999', [factor('0'), factor('1/99999999')]);
  assert.deepEqual(residues(result), ['−9999999800000001', '9999999800000001']);
});

test('extracts the infinity residue from a non-proper quotient independently', () => {
  const result = analyzeRational('0, 2, 3, 5', [factor('2')]);
  assert.deepEqual(residues(result), ['19']);
  assert.equal(result.infinity.exponent, -1);
  assert.equal(result.infinity.neededPower, 2);
  assert.equal(formatComplex(result.infinity.coefficient), '19');
  assert.equal(formatComplex(result.infinity.residue), '−19');
  assert.equal(formatComplex(result.total), '0');
});

test('handles a polynomial and an identically zero numerator', () => {
  const polynomial = analyzeRational('1, 0, -3', []);
  assert.equal(polynomial.finite.length, 0);
  assert.equal(formatComplex(polynomial.infinity.residue), '0');

  const zero = analyzeRational('0, 0', [factor('2', 3)]);
  assert.equal(zero.zeroNumerator, true);
  assert.equal(zero.finite[0].actualOrder, 0);
  assert.equal(formatComplex(zero.infinity.residue), '0');
});

test('rejects malformed values and out-of-range inputs with field context', () => {
  assert.throws(() => analyzeRational('1, ', []), /分子第 2 个系数/);
  assert.throws(() => analyzeRational('1', [factor('1/0')]), /第 1 行中心.*分母不能为 0/);
  assert.throws(() => analyzeRational('1', [factor('1', 0)]), /第 1 行重数/);
  assert.throws(() => analyzeRational('1', [factor('1', 8), factor('2', 8), factor('3')]), /分母总次数最多/);
});

test('circle integral uses signed turns, including complex multiplication by 2i', () => {
  const data = analyzeRational('1, 2', [factor('i'),factor('-i')]);
  const result = analyzeCircle(data,'i','1/3',-2);
  assert.deepEqual(result.rows.map(r=>r.position),['inside','outside']);
  assert.equal(formatComplex(result.sum),'−1 + 2i');
  assert.equal(formatComplex(result.coefficient),'−4 − 2i');
  assert.equal(formatComplex(analyzeCircle(data,'0','2',3).coefficient),'6i');
});

test('a genuine pole on the circle is undefined, including one with zero residue', () => {
  const data = analyzeRational('1',[factor('3/5+4/5i',2)]);
  assert.equal(analyzeCircle(data,'0','1',1).coefficient,null);
  const cancelled=analyzeRational('1,-1',[factor('1'),factor('0')]);
  assert.equal(formatComplex(analyzeCircle(cancelled,'0','1',1).coefficient),'2i');
  assert.equal(formatComplex(analyzeCircle(analyzeRational('1, 2',[]),'1','2',1).coefficient),'0');
});

test('squared distances decide even sub-floating-point differences at the boundary', () => {
  const data=analyzeRational('1',[factor('1+0.00000001i')]);
  assert.equal(Math.hypot(1,1e-8),1);
  assert.equal(analyzeCircle(data,'0','1',1).rows[0].position,'outside');
  assert.equal(analyzeCircle(data,'0.00000001i','1',1).rows[0].position,'boundary');
  assert.equal(analyzeCircle(data,'0.00000001','1',1).rows[0].position,'inside');
  for(const radius of ['0','i','-1','1/0','0.0']) assert.throws(()=>analyzeCircle(data,'0',radius,1),/半径/);
  assert.throws(()=>analyzeCircle(data,'xyz','1',1),/圆心/);
  assert.throws(()=>analyzeCircle(data,'i','1',0),/圈/);
});
