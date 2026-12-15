import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { grade, matches, parseNumber, diagnose } from '../dist/answers.js';
import { questions, topics, levels, byId, lessonFor } from '../dist/questions.js';
import { lessons } from '../dist/lessons.js';
import { orbitResult, partialIntegral } from '../dist/geometry.js';
import { createSession, selectQuestions, restoreSession, restoreRecords, submitExam, submitPractice, recordResult,
  due, independent, summarize } from '../dist/drill-model.js';

test('accepts ordinary textbook answer syntax, with power before unary minus', () => {
  for (const [text,expected] of Object.entries({
    '−１ ／ ６':-1/6, '−.5':-0.5, '1-e^(-2)':1-Math.exp(-2), 'sin(1)/6':Math.sin(1)/6,
    'exp(-2)':Math.exp(-2), 'cos(π)': -1, 'sqrt(2)/4':1/(2*Math.sqrt(2)), '√2/4':Math.sqrt(2)/4,
    '2/(3*sqrt(9))':2/9, '2(2+3)':10, '7÷2':3.5, 'e⁻²':Math.exp(-2),
    '2pi':2*Math.PI, '(-2)^2':4, '-2^2':-4, '2^3^2':512
  })) assert.ok(Math.abs(parseNumber(text)-expected) < 1e-12, text);
});

test('rejects bad syntax, zero denominators, non-real and unbounded inputs', () => {
  for (const input of ['', '  ', '1/0', '1/(2-2)', '0/0', '0^0','sqrt(-1)','2i','1 2',
    '1+','2.3.4','sin()', '2+)', '0x10', 'Math.PI', 'foo', '1;2', 'alert(1)', '1'.repeat(97),
    '1+2z','9999999999999','(2^99)^20','1/Infinity']) assert.ok(Number.isNaN(parseNumber(input)), input);
  assert.equal(matches(0.3333,1/3), true);
  assert.equal(matches(0.33,1/3), false);
  assert.equal(matches(0.01,0),false);
});

test('the 48 questions are balanced, unique, gradable and have follow-up material', () => {
  assert.equal(questions.length,48);
  assert.equal(byId.size, questions.length);
  const advanced = readFileSync(new URL('../dist/advanced-examples.js',import.meta.url),'utf8');
  const html = readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
  for (const item of summarize({})) {
    assert.equal(item.total,12);
    for (const level of Object.keys(levels)) {
      assert.ok(questions.some(q=>q.topic===item.topic && q.level===level));
    }
  }
  for (const q of questions) {
    const source = lessonFor(q);
    assert.ok(html.includes(`id="${source}"`) || advanced.includes(`id: '${source.replace('worked-','')}'`),q.id);
    assert.ok(q.hints.length===2 && q.steps.length >=3,q.id);
    if (q.options) {
      assert.ok(q.options[q.answer] && q.feedback.length === q.options.length);
      q.options.forEach((_,i)=>{
        const g = grade(q,[String(i)]);
        assert.equal(g.correct,i===q.answer);
        if (!g.correct) assert.ok(diagnose(q,g));
      });
    } else {
      assert.equal(q.labels.length, q.answer.length);
      assert.ok(q.display && q.answer.every(Number.isFinite));
      assert.ok(grade(q,q.answer.map(x=>x.toFixed(4))).correct, q.id);
    }
    assert.equal(grade(q,[]).invalid,0);
  }
  for (const lesson of lessons) {
    assert.ok(byId.has(lesson.follow));
    assert.equal(lesson.steps.length,4);
    for (const [name, text, answer, options, reasons] of lesson.steps) {
      assert.ok(name && text && options[answer]);
      assert.equal(options.length,reasons.length);
      assert.ok(reasons.every(Boolean));
    }
  }
});

test('all guided and question bank math compiles with the site’s copy of KaTeX', () => {
  const scope = {self:{}};
  runInNewContext(readFileSync(new URL('../dist/vendor/katex/katex.min.js',import.meta.url),'utf8'),scope);
  let count = 0;
  function verify(item) {
    if (item && typeof item === 'object') return Object.values(item).forEach(verify);
    if (typeof item !== 'string') return;
    const rest = item.replace(/\\\((.*?)\\\)|\\\[(.*?)\\\]/gs,(_,inline,display)=>{
      scope.self.katex.renderToString(inline ?? display, {throwOnError:true, displayMode:Boolean(display),
        macros:{'\\Res':'\\operatorname{Res}','\\Ind':'\\operatorname{Ind}'}});
      count++;
      return '';
    });
    assert.doesNotMatch(rest,/\\[()[\]]/);
  }
  verify([lessons, questions]);
  assert.ok(count > 300);
});

test('feedback isolates the missed field and explains common numeric errors', () => {
  for (const [id,draft,why] of [
    ['sine-order',['4','-1/6'],/留数」正确.*零点/],
    ['simple-complex',['1/2','3/4'],/实部」正确.*符号/],
    ['fourth-order',['sin(1)'],/三阶导数/],
    ['quartic-real',['1/sqrt(2)'],/整条实轴/],
    ['infinity-leading',['3'],/负号/],
    ['rational-real',['pi/3'],/单位/]
  ]) {
    const q=byId.get(id);
    assert.match(diagnose(q,grade(q,draft)),why);
  }
});

test('mixed paper covers every subject before sampling a second round, without duplicates', () => {
  for (const topic of ['all',...Object.keys(topics)]) for (const level of ['all',...Object.keys(levels)]) {
    const eligible=questions.filter(q=>(topic==='all'||topic===q.topic)&&(level==='all'||level===q.level));
    for (const count of [3,6,12,48]) {
      const ids=selectQuestions({topic,level,count},{},()=>0.75);
      assert.equal(ids.length,Math.min(count,eligible.length));
      assert.equal(new Set(ids).size,ids.length);
      assert.ok(ids.every(id=>eligible.includes(byId.get(id))));
      if(topic==='all' && count>=4) assert.equal(new Set(ids.slice(0,4).map(id=>byId.get(id).topic)).size,4);
    }
  }
  const topic='local', first=questions[0].id;
  const ids=selectQuestions({topic,level:'all',count:12},{[first]:{status:'done'}},()=>0);
  assert.equal(ids.at(-1),first);
});

test('incorrect formats do not count, a retry stays due, an independent review clears it', () => {
  const records = {};
  const id='simple-complex';
  let s=createSession([id],'study');
  s.pages[0].draft=['1/2','1/0'];
  assert.equal(submitPractice(s,records).invalid,1);
  assert.equal(s.pages[0].attempts,0);
  s.pages[0].draft=['1/2','3/4'];
  assert.equal(submitPractice(s,records).correct,false);
  assert.ok(due(records[id]));
  s=restoreSession(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(s.pages[0].draft,['1/2','3/4']);
  s.pages[0].draft[1]='-3/4';
  assert.ok(submitPractice(s,records).correct);
  assert.ok(!independent(s.pages[0]) && due(records[id]));
  assert.throws(()=>submitPractice(s,records));
  const r=createSession([id],'review');
  r.pages[0].draft=['1/2','-3/4'];
  assert.ok(submitPractice(r,records).correct);
  assert.ok(independent(r.pages[0]) && !due(records[id]));
  assert.equal(records[id].misses,1);
  assert.equal(summarize(records)[0].done,1);
  recordResult(records,id,'hint');
  assert.ok(due(records[id]));
});

test('an exam grades only after every response is valid and cannot be submitted twice', () => {
  const records={};
  const s=createSession(['two-turns','on-contour'],'exam');
  s.pages[0].draft=['-6'];
  assert.throws(()=>submitPractice(s,records));
  assert.equal(submitExam(s,records),1);
  assert.deepEqual(records,{});
  assert.ok(!s.finished);
  s.pages[1].draft=['1'];
  assert.equal(submitExam(s,records),-1);
  assert.ok(s.finished && independent(s.pages[0]) && due(records['on-contour']));
  assert.throws(()=>submitExam(s,records));
  assert.deepEqual(restoreSession(JSON.parse(JSON.stringify(s))).pages,s.pages);
});

test('restoration is bounded and discards unsupported question ids and states', () => {
  const s=createSession(['half-line'],'study');
  for (const data of [null,{}, { ...s, ids:['missing'] },{...s,index:-1},{...s,index:1},
    {...s,finished:true},{...s,pages:[null]},{...s,pages:[{...s.pages[0],draft:['x'.repeat(200)]}]}]) {
    assert.equal(restoreSession(data),null);
  }
  assert.deepEqual(restoreRecords({unknown:{status:'done'}}),{});
  assert.throws(()=>createSession(['half-line','half-line'],'exam'));
});

test('a pole on either endpoint is undefined and the unit circle respects orientation', () => {
  for (const sign of [-1,1]) {
    for (const a of [-1,1]) assert.equal(orbitResult(a,sign),null);
    assert.equal(orbitResult(-1.5,sign),0);
    assert.equal(orbitResult(.5,sign),sign);
  }
});

test('compare the entire partial-integral trace to direct midpoint quadrature', () => {
  for (let n=-3;n<=2;n++) for (const angle of [0,37,90,180,245,360]) {
    const t=angle*Math.PI/180;
    const exact=partialIntegral(n,t);
    const dt=t/8000;
    let re=0, im=0;
    for(let j=0;j<8000;j++) {
      const theta=(j+0.5)*dt;
      const fRe=Math.cos(n*theta),fIm=Math.sin(n*theta);
      re+=dt*(-fRe*Math.sin(theta)-fIm*Math.cos(theta));
      im+=dt*(fRe*Math.cos(theta)-fIm*Math.sin(theta));
    }
    assert.ok(Math.hypot(exact.re-re,exact.im-im)<2e-7);
    if(angle===360) assert.ok(Math.hypot(exact.re,exact.im-(n===-1?2*Math.PI:0))<1e-12);
  }
});

test('portable progress only accepts this course and validates all sessions before replacing data', async () => {
  const {decodeBackup} = await import('../dist/backup.js');
  const limits = {basicCounts:[3,4],quizSize:8,advancedCounts:new Map([['worked',4]]),targets:new Set(['guided'])};
  const valid = {
    'basic-examples':[0,2], advanced:{worked:2},
    guide:{active:1,steps:[2,0,0,0,0,0]},
    quiz:{ids:[2,4],index:1,answers:[0]},
    records:{'half-line':{status:'wrong',star:true,note:'先看范围再算'}},
    'drill-mode':'study', 'drill-study':createSession(['half-line'],'study'),
    resume:{target:'guided',title:'继续带练'}
  };
  const encode = data => JSON.stringify({course:'residue-lab',version:1,data});
  const result=decodeBackup(encode(valid),limits);
  assert.equal(result.records['half-line'].note,'先看范围再算');
  assert.equal(result['drill-study'].ids[0],'half-line');
  for(const malformed of ['not json','{}',encode({}),encode({unrelated:'x'}),encode({quiz:{ids:[0,0],index:0,answers:[]}}),
    encode({records:{unknown:{}}}),encode({'drill-exam':valid['drill-study']}),encode({records:{'half-line':{note:'a'.repeat(601)}}}),
    encode({resume:{target:'other',title:'bad'}}),encode({advanced:{worked:5}})]) {
    assert.throws(()=>decodeBackup(malformed,limits));
  }
});
