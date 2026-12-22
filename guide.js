import { lessons } from './lessons.js';
import { read, write, savePosition } from './notebook.js';

const root = document.getElementById('guide-lab');
const saved = read('guide', {});
const stage = lessons.map(({steps},i) => {
  const n = saved?.steps?.[i];
  return Number.isInteger(n) && n >= 0 && n <= steps.length ? n : 0;
});
let active = Number.isInteger(saved.active) && lessons[saved.active] ? saved.active : 0;

root.innerHTML = `
  <nav aria-label="带练题目" class="guide-list"></nav>
  <div class="guide-work">
    <div class="guide-head"><span id="guide-tag"></span><span id="guide-count"></span></div>
    <h3 id="guide-question" tabindex="-1"></h3>
    <div id="guide-steps"></div>
    <div class="guide-current">
      <h4 tabindex="-1"></h4>
      <div class="guide-options" role="group" aria-label="选择这一步的答案"></div>
      <p class="guide-tip" role="status"></p>
      <button type="button" id="guide-next" class="button button-dark" hidden>继续下一步 →</button>
    </div>
    <div class="guide-bottom">
      <a id="guide-reference">回看讲解 ↗</a>
      <button type="button" id="guide-again">重做本题</button>
    </div>
  </div>`;
const find = selector => root.querySelector(selector);
const next = find('#guide-next');
const heading = find('h4');
const choices = find('.guide-options');
const tip = find('.guide-tip');

function save() {
  write('guide', {active, steps:stage});
  savePosition('guided', `继续带练 · 第 ${active+1} 题`);
}

function updateList() {
  const lesson = lessons[active];
  find('#guide-count').textContent = `已完成 ${stage[active]} / ${lesson.steps.length} 步`;
  [...find('nav').children].forEach((button,i) => {
    button.setAttribute('aria-current', String(i === active));
    const complete = stage[i] === lessons[i].steps.length;
    button.querySelector('span').textContent = complete ? '✓' : '0'+(i+1);
    button.setAttribute('aria-description', `${complete?'已完成':'已完成 '+stage[i]+' 步'}`);
  });
}
function select(index, focus = true) {
  active = index;
  if (focus) save();
  const lesson = lessons[index];
  find('#guide-tag').textContent = `题 ${index+1} · ${lesson.tag}`;
  find('#guide-question').textContent = lesson.prompt;
  find('#guide-reference').href = '#' + lesson.read;
  showStage();
  if (focus) {
    find('#guide-question').focus({preventScroll:true});
    find('.guide-work').scrollIntoView({block:'nearest'});
  }
}
lessons.forEach((item,i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(document.createElement('span'),item.title);
  button.addEventListener('click',()=>select(i));
  find('nav').append(button);
});

function showStage() {
  const lesson = lessons[active];
  const index = stage[active];
  const step = lesson.steps[index];
  updateList();
  tip.textContent = '';
  tip.className = 'guide-tip';
  choices.replaceChildren();
  next.hidden = true;
  find('#guide-steps').replaceChildren(...lesson.steps.slice(0,index).map(([name,,answer,,why],i) => {
    const line = document.createElement('div');
    const label = document.createElement('strong');
    const detail = document.createElement('span');
    label.textContent = `${i+1}　${name}`;
    detail.textContent = why[answer];
    line.append(label,detail);
    return line;
  }));
  if (!step) {
    heading.textContent = '已完成！上面是你的完整解法。';
    const similar = document.createElement('a');
    similar.className = 'button button-primary';
    similar.href = '#question-' + lesson.follow;
    similar.textContent = '独立练一道同类题 →';
    const onward = document.createElement('button');
    const unfinished = lessons.findIndex(({steps},i) => stage[i] < steps.length);
    if (unfinished >= 0) {
      onward.type = 'button';
      onward.className = 'button button-quiet';
      onward.textContent = `继续第 ${unfinished+1} 题`;
      onward.addEventListener('click', () => select(unfinished));
      choices.append(onward);
    }
    choices.prepend(similar);
    return;
  }
  const [name,text,answer,options,feedback] = step;
  heading.textContent = `${index+1} · ${name}　${text}`;
  options.forEach((option,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const letter = document.createElement('span');
    letter.textContent = 'ABC'[i];
    button.append(letter,option);
    button.addEventListener('click', () => {
      if (index !== stage[active]) return;
      const correct = i === answer;
      button.dataset.result = correct ? 'yes' : 'no';
      tip.className = 'guide-tip ' + (correct ? 'right' : 'wrong');
      tip.textContent = (correct ? '答对了。' : '再试一次。') + feedback[i];
      if (correct) {
        stage[active]++;
        save();
        updateList();
        next.hidden = false;
        next.textContent = stage[active] === lesson.steps.length ? '查看完整解法 →' : '继续下一步 →';
        [...choices.children].forEach(el => {el.disabled = true;});
        next.focus({preventScroll:true});
        next.scrollIntoView({block:'nearest'});
      } else tip.scrollIntoView({block:'nearest'});
    });
    choices.append(button);
  });
}
next.addEventListener('click', () => {
  showStage();
  heading.focus({preventScroll:true});
  find('.guide-current').scrollIntoView({block:'nearest'});
});
find('#guide-again').addEventListener('click', () => {
  stage[active] = 0;
  select(active);
});
function follow() {
  const target = /^#guide-([1-6])$/.exec(location.hash);
  if (!target) return false;
  select(Number(target[1])-1);
  document.getElementById('guided').scrollIntoView();
  return true;
}
window.addEventListener('hashchange', follow);
if (!follow()) select(active,false);
