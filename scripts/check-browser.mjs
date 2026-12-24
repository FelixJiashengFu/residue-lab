import { chromium, webkit, devices } from 'playwright';
import axe from 'axe-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { questions } from '../dist/questions.js';
import { lessons } from '../dist/lessons.js';

process.env.HOST = '127.0.0.1';
process.env.PORT = '0';
const {server} = await import('../serve.mjs');
if (!server.listening) await once(server,'listening');
const home = 'http://127.0.0.1:'+server.address().port+'/';
const touch = process.argv.includes('--touch');
const browser = await (touch ? webkit : chromium).launch();
const errors = [];
const offline = resolve('offline/留数实验室.html');
const base = {locale:'zh-CN', reducedMotion:'reduce'};

async function open(width, location=home, device) {
  const p = await browser.newPage({...base, viewport:{width,height:900},...device});
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',msg=>{if(['error','warning'].includes(msg.type()))errors.push(msg.text().slice(0,300));});
  p.on('response',r=>{if(!r.ok() && r.status()!==304) errors.push(r.status()+' '+r.url());});
  p.on('requestfailed',r=>errors.push(r.url().slice(0,120)+' '+r.failure()?.errorText));
  await p.route('**/*',route => {
    const url = route.request().url();
    if (url.startsWith(home) || url.startsWith('file:') || url.startsWith('data:')) return route.continue();
    errors.push('Unexpected request: '+url.slice(0,100));
    return route.abort();
  });
  if (location.startsWith('file:')) await p.context().setOffline(true);
  await p.goto(location);
  await p.locator('#guide-question').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  return p;
}
async function checkPage(p) {
  assert.deepEqual(errors,[]);
  assert.equal(await p.locator('.katex-error').count(),0);
  const over = await p.evaluate(()=>[...document.querySelectorAll('main>section,header,footer,body')].filter(x=>x.scrollWidth>innerWidth+1).map(x=>x.id||x.className||x.tagName));
  assert.deepEqual(over,[]);
  const repeated = await p.evaluate(()=>{
    const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);
    return ids.filter((x,i)=>ids.indexOf(x)!==i);
  });
  assert.deepEqual(repeated,[]);
}
async function accessibility(p) {
  await p.addScriptTag({content:axe.source});
  const issues = await p.evaluate(async()=>{
    const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}});
    return result.violations.map(x=>[x.id,x.nodes.slice(0,4).map(n=>n.target)]);
  });
  assert.deepEqual(issues,[]);
}
const text = async(p,s) => (await p.locator(s).textContent()).trim();
const math = async(p,s) => (await p.locator(s+' annotation').first().textContent()).trim();
async function sizes() {
  for (const w of [320,390,768,1024,1440]) {
    const p=await open(w);
    await checkPage(p);
    if (w===320 || w===1440) await accessibility(p);
    assert.equal(await p.locator('h1').count(),1);
    await p.keyboard.press('Tab');
    assert.equal(await p.locator('a.skip-link').evaluate(e=>document.activeElement===e),true);
    await p.keyboard.press('/');
    assert.ok(await p.locator('#directory').isVisible());
    await p.fill('#lookup','rouche');
    assert.ok((await p.locator('#lookup-results a').count())>=2);
    assert.equal(await text(p,'.lookup-filters button[aria-pressed=true]'),'全部');
    await p.locator('.lookup-filters').getByRole('button',{name:'术语'}).click();
    await p.fill('#lookup','留数');
    assert.equal(await text(p,'.lookup-filters button[aria-pressed=true]'),'术语');
    await p.keyboard.press('Escape');
    await p.locator('#directory').waitFor({state:'hidden'});
    await p.click('#open-directory');
    await p.fill('#lookup','主值');
    await p.click('#lookup-results a[href="#worked-principal-value"]');
    await p.locator('#worked-principal-value').waitFor();
    await p.click('.worked-toggle');
    await checkPage(p);
    await p.emulateMedia({media:'print'});
    assert.ok(await p.locator('.cheat-table').isVisible());
    assert.equal(await p.locator('#guided').isVisible(),false);
    console.log('Layout', w,'px OK');
    await p.close();
  }
}

async function controls(p) {
  assert.ok((await p.evaluate(()=>window.__selftest())).ok);
  await p.click('#orbit-flip');
  assert.match(await math(p,'#orbit-integral'),/=-2\\pi/);
  await p.click('[data-orbit="10"]');
  assert.match(await text(p,'#orbit-integral'),/极点/);
  await p.click('[data-orbit="14"]');
  assert.match(await math(p,'#orbit-integral'),/=0$/);
  await p.focus('#orbit-input');
  for (let i=0;i<4;i++) await p.keyboard.press('ArrowLeft');
  assert.match(await text(p,'#orbit-integral'),/极点/);
  await p.click('[data-term="minus2"]');
  assert.equal(await p.getAttribute('[data-n="-2"]','aria-pressed'),'true');
  await p.click('[data-angle="360"]');
  assert.match(await math(p,'#phase-live'),/=0/);
  await p.click('[data-n="-1"]');
  assert.match(await math(p,'#phase-live'),/2\\pi i/);
  await p.click('[data-angle="90"]');
  assert.match(await math(p,'#phase-live'),/1\.571/);
  await p.click('#phase-play');
  await p.waitForFunction(()=>document.querySelector('#phase-angle').valueAsNumber>90);
  await p.click('#phase-play');
  await p.click('[data-annulus-radius="65"]');
  assert.equal(await math(p,'#annulus-integral'),'0');
  await p.click('[data-annulus-radius="150"]');
  assert.equal(await math(p,'#annulus-integral'),'-2\\pi i');
  await p.click('[data-dir="-1"]');
  assert.match(await text(p,'#plot-heading'),/顺时针/);
  await p.click('[data-radius="100"]');
  assert.equal(await text(p,'#integral-result'),'未定义');
  await p.click('[data-func="B"]');
  assert.equal(await p.getAttribute('#center-dot','opacity'),'0');
  await p.click('[data-func="C"]');
  assert.match(await text(p,'#radius-tick'),/始终/);
  assert.match(await math(p,'#integral-result'),/-2\\pi e i/);
  await p.click('[data-winding-preset="boundary"]');
  assert.match(await text(p,'[data-winding-exact]'),/未定义/);
  await p.click('[data-winding-preset="annulus"]');
  assert.match(await math(p,'[data-winding-exact]'),/=4\\pi/);
  await p.fill('.poly-fields input[name=bottom]','z^2-2');
  await p.click('.poly-fields button');
  assert.match(await text(p,'.poly-message'),/超出/);
  await p.fill('.poly-fields input[name=top]','z^2-1');
  await p.fill('.poly-fields input[name=bottom]','(z-1)^2');
  await p.click('.poly-fields button');
  assert.equal(await p.inputValue('#rational-numerator'),'1, 0, −1');
  assert.equal(await text(p,'.rational-classification'),'1 阶极点');
  assert.equal(await math(p,'.rational-residue-value'),'2');
  await p.fill('#exact-radius','1');
  assert.equal(await p.locator('.exact-body').isVisible(),false);
  await p.click('.exact-controls button');
  assert.match(await text(p,'.exact-formula'),/未定义/);
  await p.click('.rational-presets [data-preset="1"]');
  assert.match(await text(p,'.exact-result'),/解析延拓/);
  await p.fill('#rational-numerator','1,');
  await p.click('.rational-submit');
  assert.ok(await p.locator('.rational-error').isVisible());
  assert.ok(!(await p.locator('.rational-rendered').isVisible()));
  assert.ok(!(await p.locator('.exact-body').isVisible()));
  await p.click('.rational-presets [data-preset="2"]');
  await p.fill('#exact-center','i');
  await p.selectOption('#exact-turns','-2');
  await p.click('.exact-controls button');
  assert.match(await math(p,'.exact-result .katex-display'),/-4/);
  await p.click('#tab-3');
  await p.click('#next-step');
  await p.keyboard.press('Tab');
  await p.click('#tab-4');
  await p.click('#tab-3');
  assert.match(await text(p,'#step-counter'),/1 \//);
  await p.focus('#tab-3');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await p.getAttribute('#tab-2','aria-selected'),'true');
  await p.focus('#semi-slider');
  await p.keyboard.press('End');
  assert.ok(Number(await math(p,'#semi-actual')) < Number(await math(p,'#semi-bound')));
  await p.fill('#gen-re','1/0');
  await p.fill('#gen-im','0');
  await p.click('#gen-check');
  assert.match(await text(p,'#gen-msg'),/有效/);
  await p.click('#gen-reveal');
  assert.ok(await p.locator('#gen-solution').isVisible());
  await checkPage(p);
  console.log('Lab controls and calculations OK');
}

async function guides(p) {
  for (const [i,lesson] of lessons.entries()) {
    await p.locator('.guide-list button').nth(i).click();
    for (const [step,[,,answer]] of lesson.steps.entries()) {
      const options=p.locator('.guide-options button');
      await options.nth((answer+1)%3).click();
      assert.ok(await p.locator('.guide-tip.wrong').isVisible());
      await options.nth(answer).click();
      assert.ok(await p.locator('.guide-tip.right').isVisible());
      await p.click('#guide-next');
      assert.equal(await p.locator('#guide-steps > div').count(),step+1);
      if (i===0 && step===1) {
        await p.reload();
        assert.equal(await p.locator('#guide-steps > div').count(),2);
      }
    }
    assert.equal(await p.getAttribute('.guide-options a','href'),'#question-'+lesson.follow);
    await checkPage(p);
  }
  console.log('All 24 guided steps and refresh OK');
}

async function quiz(p) {
  const correct=[0,0,0,1,1,1,2,0];
  for (let i=0;i<8;i++) {
    await p.locator('.quiz-opt').nth(i===0?1:correct[i]).click();
    if (i===2) {
      await p.reload();
      assert.ok(await p.locator('#quiz-next').isVisible());
      assert.match(await text(p,'#quiz-score'),/2 \/ 8/);
    }
    await p.click('#quiz-next');
  }
  assert.match(await text(p,'#quiz-score'),/7 \/ 8/);
  await p.click('#quiz-retry');
  assert.match(await text(p,'#quiz-mode'),/共 1 题/);
  await p.locator('.quiz-opt').first().click();
  await p.click('#quiz-next');
  assert.match(await text(p,'#quiz-score'),/1 \/ 1/);
  assert.equal(await p.locator('#quiz-retry').isVisible(),false);
  console.log('Diagnostic and retry OK');
}
const fields = p=>p.locator('.practice-drill-inputs input');
const submit = p=>p.click('.practice-drill-form [type=submit]');
async function review(p) {
  await p.click('#open-directory');
  await p.fill('#lookup','分子零点抵消分母');
  await p.keyboard.press('Enter');
  await p.getByRole('heading',{name:'分子零点抵消分母'}).waitFor();
  await fields(p).nth(0).fill('4');
  await fields(p).nth(1).fill('−1/6');
  await submit(p);
  assert.match(await text(p,'.practice-drill-feedback'),/零点/);
  await p.click('#drill-star');
  await p.click('.drill-notes summary');
  await p.fill('#drill-note','先检查分子！');
  await p.click('.practice-drill-hint-button');
  await p.reload();
  assert.equal(await fields(p).nth(0).inputValue(),'4');
  assert.equal(await p.inputValue('#drill-note'),'先检查分子！');
  assert.equal(await p.getAttribute('#drill-star','aria-pressed'),'true');
  assert.equal(await p.locator('.practice-drill-hints li').count(),1);
  await fields(p).nth(0).fill('3');
  await submit(p);
  assert.equal(await text(p,'[data-stat="review"]'),'1');
  await p.click('.practice-drill-next');
  assert.ok(await p.locator('.drill-report').isVisible());
  await p.click('.practice-drill-review-button');
  await fields(p).nth(0).fill('3');
  await fields(p).nth(1).fill('-1/6');
  await submit(p);
  assert.equal(await text(p,'[data-stat="review"]'),'0');
  await p.click('.practice-drill-next');
  await p.reload();
  assert.match(await text(p,'#practice-drill-title'),/复盘完成/);
  assert.equal(await text(p,'[data-drill-total]'),'1 / 48');
  await p.click('.data-settings summary');
  const download=p.waitForEvent('download');
  await p.click('#export-study');
  const file=await download;
  const stream=await file.createReadStream();
  let notes='';
  for await(const chunk of stream) notes+=chunk.toString();
  assert.match(notes,/先检查分子/);
  await p.click('.drill-print summary');
  await p.click('#print-drill');
  assert.equal(await p.locator('#worksheet article').count(),1);
  assert.equal(await p.locator('.worksheet-key').count(),0);
  await p.keyboard.press('Escape');
  await p.check('#print-key');
  await p.click('#print-drill');
  assert.equal(await p.locator('#worksheet article').count(),2);
  await p.emulateMedia({media:'print'});
  assert.ok(await p.locator('.worksheet-key').isVisible());
  assert.ok(!await p.locator('.cheat-table').isVisible());
  await p.emulateMedia({media:'screen'});
  await p.click('.worksheet-tools button:first-child');
  console.log('Practice, notes, persistence, review, export and print preview OK');
}
async function migration(p) {
  if (!await p.locator('#backup-study').isVisible()) await p.click('.data-settings summary');
  const pending=p.waitForEvent('download');
  await p.click('#backup-study');
  const file = await pending;
  const stored = await file.path();
  const other = await open(768, existsSync(offline)?pathToFileURL(offline).href:home);
  await other.click('.data-settings summary');
  await other.setInputFiles('#backup-file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version": 1}')});
  await other.getByText(/备份数据不完整/).waitFor();
  assert.equal(await text(other,'[data-drill-total]'),'0 / 48');
  other.once('dialog',async d=>d.dismiss());
  await other.setInputFiles('#backup-file',stored);
  await other.getByText(/已取消/).waitFor();
  other.once('dialog',async d=>d.accept());
  const reload=other.waitForEvent('load');
  await other.setInputFiles('#backup-file',stored);
  await reload;
  await other.getByRole('heading',{name:'本组模拟测验完成'}).waitFor();
  assert.equal(await text(other,'[data-drill-total]'),await text(p,'[data-drill-total]'));
  assert.equal(await text(other,'[data-stat=review]'),'1');
  assert.match(await text(other,'.practice-drill-review'),/笔记/);
  await other.click('.data-settings summary');
  other.once('dialog',async d=>d.accept());
  const cleared=other.waitForEvent('load');
  await other.click('#clear-study');
  await cleared;
  assert.equal(await text(other,'[data-drill-total]'),'0 / 48');
  assert.equal(await text(other,'[data-stat=review]'),'0');
  await checkPage(other);
  await other.close();
  console.log('Offline transfer, invalid file, cancellation and reset OK');
}

async function exam(p) {
  await p.selectOption('select[name=level]','basic');
  await p.selectOption('select[name=count]','3');
  await p.click('button[value=exam]');
  assert.equal(await p.locator('.practice-drill-hint-button').isVisible(),false);
  await p.click('#exam-finish');
  assert.match(await text(p,'.practice-drill-feedback'),/选择|请填/);
  let correct=0;
  for (let i=0;i<3;i++) {
    const prompt = await text(p,'.practice-drill-prompt');
    const q=questions.find(item=>prompt.includes(item.prompt.split(/\\[([]/)[0]) &&
      item.prompt.replace(/\\\((.*?)\\\)|\\\[(.*?)\\\]/gs,(_,a,b)=>prompt.includes(a??b)?'':'!').split('!').length===1 &&
      item.prompt.split(/\\\(.*?\\\)|\\\[.*?\\\]/gs).every(part=>prompt.includes(part)));
    assert.ok(q, prompt);
    if (q.options) {
      await fields(p).nth((q.answer+(i?0:1))%q.options.length).check();
    } else {
      for (let j=0;j<q.answer.length;j++) await fields(p).nth(j).fill(i?q.answer[j].toFixed(5):'99');
    }
    if (i) correct++;
    if (i===1) {
      await p.reload();
      assert.equal(await p.locator('.exam-nav [data-filled=true]').count(),2);
      await p.click('#exam-prev');
      await p.click('#exam-next');
    }
    if (i<2) await p.click('#exam-next');
  }
  assert.equal(await text(p,'[data-stat="independent"]'),'—');
  await p.click('#exam-finish');
  assert.match(await text(p,'.practice-drill-prompt'),new RegExp(correct+' / 3'));
  assert.equal(await p.locator('.drill-report details').count(),3);
  assert.equal(await text(p,'[data-stat="review"]'),'1');
  await p.reload();
  assert.match(await text(p,'#practice-drill-title'),/模拟测验完成/);
  await checkPage(p);
  console.log('Mock exam, revisit, validation and delayed scoring OK');
}

async function fullCourse() {
  const p = await open(320,existsSync(offline)?pathToFileURL(offline).href:home);
  await p.click('#primer summary');
  await p.click('.learning-paths summary');
  await p.click('.phase-proof summary');
  await p.click('.polynomial-entry summary');
  for (const preset of await p.locator('.rational-presets button').all()) {
    await preset.click();
    for (const point of await p.locator('.rational-point-picker button').all()) {
      await point.click();
      await checkPage(p);
    }
  }
  for (const button of await p.locator('.worked-rail button').all()) {
    await button.click();
    await p.click('.worked-toggle');
    await checkPage(p);
  }
  for (const button of await p.locator('.example-tabs button').all()) {
    await button.click();
    while (await p.locator('#next-step').isEnabled()) await p.click('#next-step');
    await checkPage(p);
  }
  await accessibility(p);
  const url=p.url().split('#')[0];
  for (const q of questions) {
    await p.goto(url+'#question-'+q.id);
    await p.getByRole('heading',{name:q.title,exact:true}).waitFor();
    await p.click('.practice-drill-hint-button');
    await p.click('.practice-drill-hint-button');
    if (q.options) await fields(p).nth(q.answer).check();
    else {
      for (let i=0;i<q.labels.length;i++) await fields(p).nth(i).fill(q.answer[i].toFixed(4));
    }
    await submit(p);
    assert.equal(await p.getAttribute('.practice-drill-feedback','data-state'),'correct',q.id);
    await checkPage(p);
    await p.click('.practice-drill-next');
  }
  assert.equal(await text(p,'[data-stat=review]'),String(questions.length));
  await p.click('.practice-drill-review-button');
  await p.click('.drill-print summary');
  await p.check('#print-key');
  await p.click('#print-drill');
  await p.emulateMedia({media:'print'});
  assert.equal(await p.locator('#worksheet article').count(),questions.length*2);
  assert.ok(await p.locator('#worksheet').isVisible());
  assert.equal(await p.locator('.katex-error').count(),0);
  await p.emulateMedia({media:'screen'});
  await p.click('.worksheet-tools button:first-child');
  await p.close();
  console.log('All examples, presets, questions and printable solutions OK at 320 px');
}

async function touchChecks() {
  const urls=[home];
  if (existsSync(offline)) urls.push(pathToFileURL(offline).href);
  for (const profile of ['iPad Pro 11','iPad Pro 11 landscape','iPhone 13']) {
    for (const url of urls) {
      const p=await open(devices[profile].viewport.width, url, devices[profile]);
      await checkPage(p);
      const lines=await p.locator('.orbit-heading strong').evaluate(e=>e.offsetHeight/parseFloat(getComputedStyle(e).fontSize));
      assert.ok(lines<2, 'The short lab label should fit on one line');
      await p.tap('#orbit-flip');
      assert.match(await math(p,'#orbit-integral'),/=-2/);
      await p.tap('[data-orbit="10"]');
      assert.match(await text(p,'#orbit-why'),/未定义/);
      await p.locator('#orbit-plot').scrollIntoViewIfNeeded();
      const box=await p.locator('#orbit-plot').boundingBox();
      await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      await p.waitForFunction(()=>document.querySelector('#orbit-input').value==='0');
      await p.tap('.guide-options button:nth-child(3)');
      await p.tap('#guide-next');
      await p.tap('#open-directory');
      await p.fill('#lookup','分子零点抵消分母');
      await p.tap('a[href="#question-sine-order"]');
      await p.getByRole('heading',{name:'分子零点抵消分母',exact:true}).waitFor();
      await fields(p).nth(0).fill('3');
      await fields(p).nth(1).fill('-1/6');
      await p.tap('.practice-drill-form [type=submit]');
      assert.equal(await p.getAttribute('.practice-drill-feedback','data-state'),'correct');
      await p.reload();
      await p.locator('#guide-question').waitFor();
      assert.equal(await text(p,'[data-drill-total]'),'1 / 48');
      await p.tap('.poly-fields button');
      await p.fill('#exact-radius','1');
      await p.tap('.exact-controls button');
      assert.match(await text(p,'.exact-formula'),/未定义/);
      await p.tap('[data-n="0"]');
      await p.tap('[data-angle="360"]');
      assert.match(await math(p,'#phase-live'),/=0/);
      await checkPage(p);
      await p.close();
      console.log(profile,url===home?'web':'offline','OK');
    }
  }
}

async function chromiumChecks() {
  await sizes();
  const p=await open(390);
  await controls(p);
  await guides(p);
  await quiz(p);
  await review(p);
  await exam(p);
  await migration(p);
  await newLabs(p);
  await checkPage(p);
  await p.close();
  if (existsSync(offline)) {
    const f=await open(768,pathToFileURL(offline).href);
    await controls(f);
    await checkPage(f);
    await f.close();
    console.log('Offline HTML, network disabled OK');
  }
  if (process.argv.includes('--full')) await fullCourse();
}

async function newLabs(p) {
  // Phase Portrait & Cauchy-Laurent Microscope
  await p.click('[data-phase-preset="double-pole"]');
  assert.match(await text(p, '#phase-kind-badge'), /2 阶极点/);
  assert.equal(await text(p, '#phase-res-val'), '0');
  await p.click('[data-phase-preset="annulus"]');
  assert.match(await text(p, '#phase-res-val'), /−1/);
  await p.click('[data-phase-r="0.5"]');
  assert.equal(await text(p, '#phase-res-val'), '0');
  await p.click('[data-phase-r="2.4"]');
  assert.equal(await text(p, '#phase-res-val'), '0');
  await p.fill('#phase-expr-input', 'exp(iz)/z');
  await p.click('.phase-expr-form button[type=submit]');
  assert.match(await text(p, '#phase-expr-msg'), /已绘制/);
  await p.click('[data-phase-r="0.5"]');
  assert.equal(await text(p, '#phase-res-val'), '1');
  // Test invalid expression error handling
  await p.fill('#phase-expr-input', 'eval(z)');
  await p.click('.phase-expr-form button[type=submit]');
  assert.equal(await p.getAttribute('#phase-expr-msg', 'data-state'), 'error');

  // Polygon Winding Odometer
  await p.click('[data-poly-preset="figure8"]');
  assert.match(await text(p, '#poly-rows'), /\+1[\s\S]*−1/);
  await p.click('[data-poly-preset="pentagram"]');
  assert.match(await text(p, '#poly-rows'), /\+2/);
  await p.selectOption('#poly-target', '1');
  await p.click('#poly-reverse');
  assert.match(await text(p, '#poly-rows'), /−2/);

  // Partial Fractions inside Rational Lab
  await p.click('.rational-presets [data-preset="4"]');
  assert.match(await math(p, '.rational-pf'), /z/);

  // 10-Mode Real Integral Studio
  for (const mode of ['semicircle', 'indent', 'rectangle', 'keyhole', 'unit-circle', 'quarter', 'sinc', 'dogbone', 'wedge', 'log-semi']) {
    await p.click(`[data-studio-mode="${mode}"]`);
    assert.match(await text(p, '#studio-err'), /< 1e−10|e-/);
  }

  // Pólya Vector Field Flux & Circulation Lab
  await p.click('[data-polya-preset="vortex"]');
  assert.match(await text(p, '#polya-circ'), /2π/);
  assert.equal(await text(p, '#polya-flux'), '0');
  await p.click('[data-polya-preset="dipole"]');
  assert.equal(await text(p, '#polya-circ'), '0');
  assert.equal(await text(p, '#polya-flux'), '0');
  await p.click('[data-polya-preset="source-sink"]');
  await p.click('#polya-enclose-all');
  assert.equal(await text(p, '#polya-flux'), '0');

  // 3D Riemann Surface & Branch-Cut Lab
  await p.click('[data-branch-surface="sqrt"]');
  assert.match(await text(p, '#branch-status'), /跨叶/);
  await p.click('[data-branch-surface="cbrt"]');
  await p.click('[data-branch-surface="log"]');
  assert.match(await text(p, '#branch-sheet'), /πi/);
  await p.click('[data-branch-surface="dogbone"]');
  assert.match(await text(p, '#branch-status'), /闭合/);
  await p.click('[data-dloop="single"]');
  assert.match(await text(p, '#branch-status'), /跨叶/);

  // Phase Conformal Grid mode + new presets
  await p.selectOption('#phase-render-mode', 'grid');
  await p.click('[data-phase-preset="cos-cancel"]');
  assert.match(await text(p, '#phase-res-val'), /0\.0417/);
  await p.selectOption('#phase-render-mode', 'enhanced');

  // Symbolic Laurent Series Derivation Lab
  await p.click('[data-sym-preset="bernoulli"]');
  assert.match(await math(p, '.sym-final'), /\\frac\{1\}\{12\}/);
  await p.click('[data-sym-preset="basel"]');
  assert.match(await math(p, '.sym-final'), /\\pi\^2/);
  await p.click('[data-sym-preset="alt-basel"]');
  assert.match(await math(p, '.sym-final'), /\\frac\{\\pi\^2\}\{6\}/);
  await p.click('[data-sym-preset="odd-tan"]');
  assert.match(await math(p, '.sym-final'), /\\pi\^2/);
  await p.fill('#sym-expr', '(exp(z)-1-z)/z^5');
  await p.fill('#sym-center', '0');
  await p.click('.sym-form button[type=submit]');
  assert.match(await math(p, '.sym-final'), /\\frac\{1\}\{24\}/);

  // Discrete Series Summation Lab
  for (const mode of ['cot-quad', 'basel-z2', 'csc-alt', 'basel-z4', 'alt-basel', 'odd-sq']) {
    await p.click(`[data-ss-mode="${mode}"]`);
    assert.ok(Number(await text(p, '#ss-exact')) > 0);
  }

  // Rapid Blitz Drill
  await p.click('.blitz-opts button >> nth=0');
  assert.ok(await p.locator('#blitz-next').isVisible());
  await p.click('#blitz-start');
  assert.match(await text(p, '#blitz-score'), /0 \/ 8/);

  // 3D Riemann Sphere lab
  await p.click('[data-riemann-func="tan-noniso"]');
  assert.match(await text(p, '#riemann-inf'), /不存在/);
  await p.click('[data-riemann-func="nonzero-inf"]');
  await p.click('[data-rview="north"]');

  // Cauchy Deformation lab
  await p.click('[data-dshape="blob"]');
  await p.fill('#deform-s', '1');
  await p.dispatchEvent('#deform-s', 'input');
  assert.match(await text(p, '#deform-err'), /< 1e−10|e-/);

  // Physics & Engineering Apps tabs
  for (const tab of ['laplace', 'propagator', 'ztrans', 'kk', 'nyquist']) {
    await p.click(`[data-phys-tab="${tab}"]`);
  }
  await p.fill('#nyq-k', '10');
  await p.dispatchEvent('#nyq-k', 'input');
  assert.match(await text(p, '#nyq-note'), /失稳发散/);
  await p.click('[data-phys-tab="kk"]');
  assert.match(await text(p, '#kk-readout'), /误差/);
  await p.click('[data-phys-tab="propagator"]');
  await p.click('[data-prop="fey"]');
  assert.match(await text(p, '#prop-note'), /费曼/);

  // Argument Principle & Rouche Homotopy Lab
  await p.click('[data-rouche-preset="quintic"]');
  assert.match(await text(p, '#rouche-winding'), /\+1 圈/);
  assert.match(await text(p, '#rouche-ineq'), /满足/);
  await p.click('[data-rouche-preset="arg-principle"]');
  await p.click('[data-jump-r="0.6"]');
  assert.match(await text(p, '#rouche-winding'), /−1 圈/);
  await p.click('[data-jump-r="1.5"]');
  assert.match(await text(p, '#rouche-winding'), /\+3 圈/);
  await p.click('[data-jump-r="2.4"]');
  assert.match(await text(p, '#rouche-winding'), /\+2 圈/);
  await p.click('[data-rouche-preset="quartic-annulus"]');
  await p.click('[data-jump-r="2"]');
  assert.match(await text(p, '#rouche-winding'), /\+4 圈/);

  // Quick Math Pad in Random Generator
  await p.focus('#gen-re');
  await p.fill('#gen-re', '');
  await p.click('.math-pad[data-target-group="gen"] button[data-insert="sqrt()"]');
  assert.equal(await p.inputValue('#gen-re'), 'sqrt()');

  await checkPage(p);
  console.log('New labs (phase, polygon, partial fractions, integral studio, rouche, math pad) OK');
}

try {
  if (touch) await touchChecks();
  else await chromiumChecks();
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
