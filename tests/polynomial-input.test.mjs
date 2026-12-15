import test from 'node:test';
import assert from 'node:assert/strict';
import { readPolynomials } from '../dist/polynomial-input.js';
import { analyzeRational, formatComplex } from '../dist/rational-lab.js';

const convert=(p,q)=>{
  const {numerator,factors}=readPolynomials(p,q);
  return analyzeRational(numerator,factors);
};

test('ordinary textbook input keeps exact complex and repeated quadratic roots', () => {
  const result=convert('z+2','z²＋1');
  assert.deepEqual(result.finite.map(p=>[p.label,formatComplex(p.residue)]),[['i','1/2 − i'],['−i','1/2 + i']]);
  const double=convert('1','(z^2+4)^2');
  assert.deepEqual(double.finite.map(p=>[p.label,p.actualOrder,formatComplex(p.residue)]),[['2i',2,'−1/32i'],['−2i',2,'1/32i']]);
  const imaginary=convert('1','z^2-2i');
  assert.deepEqual(imaginary.finite.map(p=>p.label),['1 + i','−1 − i']);
});

test('collects coefficients and handles cancellation, signs, constants and repeated roots', () => {
  assert.equal(readPolynomials('(z+i)(z-i)','1').numerator,'1, 0, 1');
  assert.equal(readPolynomials('-z^2 + 2 z − 5/6','1').numerator,'−1, 2, −5/6');
  assert.equal(readPolynomials('z+2','(-z+1)(2z-3)').numerator,'−1/2, −1');
  assert.equal(readPolynomials('1/2*z+1/3','1/6').numerator,'3, 2');
  const data=convert('z^2-1','(z-1)^2');
  assert.equal(data.finite[0].actualOrder,1);
  assert.equal(formatComplex(data.finite[0].residue),'2');
  assert.equal(convert('1','z^16').finite[0].actualOrder,16);
  assert.deepEqual(convert('1','z(z-1)(z+2)').finite.map(p=>p.label),['0','1','−2']);
  assert.deepEqual(convert('1','z^3-z').finite.map(p=>p.label),['0','1','−1']);
  assert.equal(convert('z^2','z-z+2').finite.length,0);
});

test('factoring agrees with an independent sweep of all small integer pairs', () => {
  for(let a=-5;a<=5;a++) for(let b=-5;b<=5;b++) {
    const c=-(a+b), d=a*b;
    const fmt=n=>n>=0?'+'+n:String(n);
    const simple=convert('z^2+3z-5',`z^2${fmt(c)}z${fmt(d)}`);
    const roots=simple.finite.flatMap(p=>Array(p.order).fill(p.label)).map(s=>Number(s.replace('−','-')));
    assert.deepEqual(roots.sort((a,b)=>a-b),[a,b].sort((a,b)=>a-b));
    assert.equal(formatComplex(simple.total),'0');
  }
});

test('refuses nonrepresentable roots, malformed expressions and unreasonable powers explicitly', () => {
  for (const bad of ['z^2-2','z^3+z+1','z^17','z^-2','z/0','0', '0*z', 'z-z','z^2-','((z)', '1 2',
    'z(z-1)(z-2)(z-3)(z-4)(z-5)(z-6)', 'z^(2)','1/(z+1)','z ** 2','<script>','2'.repeat(200),'1/0']) {
    assert.throws(()=>readPolynomials('1',bad),bad);
  }
  assert.throws(()=>readPolynomials('sin(z)','1'),/分子/);
  assert.throws(()=>readPolynomials('((99^16)^16)^16','1'),/中间系数/);
});
