import { questions, topics, levels, byId, lessonFor } from './questions.js';
import { grade, diagnose } from './answers.js';
import { createSession, restoreSession, restoreRecords, due, summarize, selectQuestions,
  submitPractice, recordResult, submitExam, independent } from './drill-model.js';
import { read, write, savePosition } from './notebook.js';

const root = document.getElementById('practice-advanced');
const find = s => root.querySelector(s);
const modes = {study: '练习', exam: '模拟测验', single: '单题', review: '复盘', saved: '收藏'};
const reason = {wrong: '答错', hint: '看过提示', solution: '看过解析', done: '独立答对'};
const records = restoreRecords(read('records', {}));
const sessions = {};
for (const slot of ['study', 'exam', 'single', 'review', 'saved']) {
  const saved = restoreSession(read('drill-' + slot, null));
  if (saved?.mode === slot) sessions[slot] = saved;
}
const initialMode = read('drill-mode', 'study');
let session = Object.hasOwn(sessions, initialMode) ? sessions[initialMode] : null;
const defaultFilter = {topic: 'all', level: 'all', count: 6};
session ??= createSession(selectQuestions(defaultFilter, records), 'study', defaultFilter);
sessions[session.mode] = session;

root.innerHTML = `
  <div class="section-wrap">
    <div class="section-heading">
      <span class="section-index">07 B / 专题训练</span>
      <h2 id="practice-advanced-title">专题练习与错题复盘</h2>
      <p>共 ${questions.length} 题。练习时逐题给反馈，模拟测验允许来回修改，交卷后统一看解析。</p>
    </div>
    <form class="practice-drill-toolbar" aria-label="筛选练习">
      <label>主题<select name="topic"><option value="all">全部主题</option></select></label>
      <label>难度<select name="level"><option value="all">全部难度</option></select></label>
      <label>每组题量<select name="count"><option value="3">3 题</option><option value="6" selected>6 题</option>
        <option value="12">12 题</option><option value="${questions.length}">全部符合项</option></select></label>
      <button class="button button-primary" type="submit" value="study">开始新练习</button>
      <button type="submit" value="exam">模拟测验</button>
      <span class="filter-count"></span>
    </form>
    <div class="practice-switches" aria-label="切换上次题组" role="group"></div>
    <div class="practice-drill-layout">
      <article class="practice-drill-card" aria-labelledby="practice-drill-title">
        <div class="practice-drill-meta">
          <span class="practice-drill-topic"></span><span class="practice-drill-status"></span>
          <button type="button" id="drill-star" aria-pressed="false"></button>
        </div>
        <progress class="practice-drill-progress" aria-label="本组练习进度"></progress>
        <h3 id="practice-drill-title" tabindex="-1"></h3>
        <p class="practice-drill-prompt"></p>
        <form class="practice-drill-form" aria-labelledby="practice-drill-title">
          <div class="practice-drill-inputs" role="group" aria-label="作答区"></div>
          <div class="practice-drill-controls">
            <button class="button button-primary" type="submit">提交答案</button>
            <button class="practice-drill-hint-button" type="button">给个提示</button>
            <button class="practice-drill-reveal-button" type="button">直接看解析</button>
          </div>
        </form>
        <p class="practice-drill-feedback" role="status" tabindex="-1"></p>
        <div class="practice-drill-hints" hidden><h4>解题提示</h4><ul></ul></div>
        <div class="practice-drill-solution" hidden><h4>分步解析</h4><ol></ol><p></p></div>
        <div class="drill-links"><a id="drill-lesson">回到相关讲解 ↗</a><a href="#practice-advanced">回到本组开头 ↑</a></div>
        <details class="drill-notes"><summary>我的解题笔记</summary>
          <label for="drill-note">下次遇到这类题，先检查什么？</label>
          <textarea id="drill-note" rows="3" maxlength="600"></textarea><small data-storage-status>笔记随题保存在本机浏览器。</small>
        </details>
        <div class="exam-actions" hidden>
          <div class="exam-nav" role="group" aria-label="测验题号"></div>
          <button type="button" id="exam-prev">上一题</button>
          <button type="button" id="exam-next">下一题</button>
          <button type="button" id="exam-finish" class="button button-dark">交卷评分</button>
        </div>
        <section class="drill-report" hidden aria-label="逐题复盘"></section>
        <button class="practice-drill-next button button-dark" type="button" hidden>下一题</button>
      </article>
      <aside class="practice-drill-sidebar" aria-labelledby="practice-drill-summary-title">
        <h3 id="practice-drill-summary-title">本组进度</h3>
        <dl class="practice-drill-stats">
          <div><dt id="done-label">已完成</dt><dd data-stat="done"></dd></div>
          <div><dt>独立首答</dt><dd data-stat="independent"></dd></div>
          <div><dt>待复盘</dt><dd data-stat="review"></dd></div>
        </dl>
        <p class="practice-drill-summary" role="status"></p>
        <div class="drill-library">
          <h4>我的题本</h4>
          <p class="practice-drill-review-empty">答错、用提示或看解析的题会进入复盘。以后独立首答正确即可移出。</p>
          <div class="library-actions">
            <button class="practice-drill-review-button" type="button">开始复盘</button>
            <button id="drill-saved" type="button">练收藏</button>
          </div>
          <ul class="practice-drill-review"></ul>
        </div>
        <details class="drill-print"><summary>打印练习单</summary>
          <p>打印本组题目与留白。可另附参考答案及分步解析。</p>
          <label><input type="checkbox" id="print-key"> 附答案页</label>
          <button type="button" id="print-drill">预览练习单</button>
        </details>
      </aside>
    </div>
  </div>`;

const toolbar = find('.practice-drill-toolbar');
const form = find('.practice-drill-form');
const inputs = find('.practice-drill-inputs');
const title = find('#practice-drill-title');
const prompt = find('.practice-drill-prompt');
const progress = find('progress');
const feedback = find('.practice-drill-feedback');
const hints = find('.practice-drill-hints');
const solution = find('.practice-drill-solution');
const report = find('.drill-report');
const next = find('.practice-drill-next');
const hintButton = find('.practice-drill-hint-button');
const revealButton = find('.practice-drill-reveal-button');
const reviewButton = find('.practice-drill-review-button');
const star = find('#drill-star');
const note = find('#drill-note');
const current = () => session.pages[session.index];
const question = () => byId.get(session.ids[session.index]);
const testing = () => session.mode === 'exam' && !session.finished;
const reviewing = () => questions.filter(q => due(records[q.id]));
const savedItems = () => questions.filter(q => records[q.id]?.star);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function action(label, run) {
  const button = element('button', label);
  button.type = 'button';
  button.addEventListener('click', run);
  return button;
}
function fillList(node, items) {
  node.replaceChildren(...items.map(text => element('li', text)));
}
function setFeedback(text, state = '') {
  feedback.dataset.state = state;
  feedback.textContent = text;
}
function values() {
  const { topic, level, count } = toolbar.elements;
  return {topic: topic.value, level: level.value, count: Number(count.value)};
}
function updateCount() {
  const {topic, level, count} = values();
  const available = questions.filter(q => (topic === 'all' || topic === q.topic) && (level === 'all' || level === q.level)).length;
  find('.filter-count').textContent = `符合 ${available} 题，本组将抽 ${Math.min(count, available)} 题`;
}
for (const [key, options] of Object.entries({topic: topics, level: levels})) {
  for (const [value, label] of Object.entries(options)) toolbar.elements[key].add(new Option(label, value));
}
toolbar.addEventListener('change', updateCount);
function saveSession() {
  write('drill-mode', session.mode);
  write('drill-' + session.mode, session);
}
function remember() {
  saveSession();
  write('records', records);
  savePosition('practice-advanced', session.finished ? '查看本组结果' : `继续${modes[session.mode]} · 第 ${session.index + 1} 题`);
}
function choose(s, focus = true) {
  session = s;
  sessions[session.mode] = session;
  for (const [key, value] of Object.entries(session.filter)) toolbar.elements[key].value = value;
  updateCount();
  if (focus) {
    const target = session.mode === 'single' ? '#question-' + question().id : '#practice-advanced';
    if (location.hash !== target) history.replaceState(null,'',target);
    remember();
  }
  render();
  if (focus) focusCard();
}
function focusCard() {
  title.focus({preventScroll:true});
  find('.practice-drill-card').scrollIntoView({block:'start'});
}
function start(ids, mode, filter) {
  if (!ids.length) return;
  const previous = sessions[mode];
  if (previous && !previous.finished && previous.pages.some(p => !p.outcome) &&
      previous.pages.some(p => p.attempts || p.hints || p.outcome || p.draft.some(Boolean)) &&
      !confirm(`开始后会替换上次未完成的${modes[mode]}。错题、收藏和笔记都会保留。继续吗？`)) return;
  choose(createSession(ids, mode, filter));
}
function openSingle(id) {
  if (!byId.has(id)) return;
  const old = sessions.single;
  if (old?.ids[0] === id && (!old.finished || session === old)) choose(old);
  else start([id], 'single');
}
function renderSwitches() {
  const bar = find('.practice-switches');
  bar.replaceChildren();
  for (const [mode, s] of Object.entries(sessions)) {
    if (s === session) continue;
    bar.append(action((s.finished ? '查看' : '返回') + modes[mode] + (s.finished ? '结果' : ` · ${s.index+1}/${s.ids.length}`), () => choose(s)));
  }
  bar.hidden = !bar.childElementCount;
}
function renderLibrary() {
  const review = reviewing();
  const starred = savedItems();
  const list = find('.practice-drill-review');
  list.replaceChildren();
  const entries = questions.filter(q => due(records[q.id]) || records[q.id]?.star || records[q.id]?.note);
  for (const q of entries) {
    const row = records[q.id];
    const item = element('li');
    const flags = [row.star && '★', due(row) && reason[row.status], row.note && '笔记'].filter(Boolean).join(' · ');
    item.append(action(q.title, () => openSingle(q.id)), element('small', flags));
    list.append(item);
  }
  list.hidden = !entries.length;
  reviewButton.hidden = !review.length;
  reviewButton.textContent = `复盘 ${review.length} 题`;
  find('#drill-saved').hidden = !starred.length;
  find('#drill-saved').textContent = `练收藏 ${starred.length} 题`;
  find('[data-stat="review"]').textContent = review.length;
  star.setAttribute('aria-pressed', String(Boolean(records[question().id]?.star)));
  star.textContent = records[question().id]?.star ? '★ 已收藏' : '☆ 收藏';
}
function updateStats() {
  const n = session.ids.length;
  const exam = testing();
  const completed = session.pages.filter((p,i) => exam ? grade(byId.get(session.ids[i]),p.draft).invalid === undefined : p.outcome).length;
  const count = session.pages.filter(independent).length;
  progress.max = n;
  progress.value = completed;
  find('#done-label').textContent = exam ? '已填' : '已完成';
  find('[data-stat="done"]').textContent = `${completed}/${n}`;
  find('[data-stat="independent"]').textContent = exam ? '—' : count;
  find('.practice-drill-summary').textContent = exam ? '答完所有题再交卷。可按题号返回修改，实心标记表示已填写。' :
    '只有没用提示、第一次就答对的题，才计入独立首答。';
  if (exam) {
    [...find('.exam-nav').children].forEach((button,i) => {
      const filled = grade(byId.get(session.ids[i]),session.pages[i].draft).invalid === undefined;
      button.dataset.filled = String(filled);
      button.setAttribute('aria-label', `第 ${i+1} 题，${filled?'已填写':'未填完'}`);
      button.setAttribute('aria-current', String(i === session.index));
    });
  }
}

function renderInputs(q, page) {
  inputs.replaceChildren();
  inputs.className = `practice-drill-inputs ${q.options ? 'practice-drill-options' : 'practice-drill-fields'}`;
  (q.options || q.labels).forEach((text, i) => {
    const label = element('label');
    const caption = element('span', text);
    const field = element('input');
    field.disabled = Boolean(page.outcome);
    field.autocomplete = 'off';
    if (q.options) {
      field.type = 'radio';
      field.name = 'choice';
      field.value = String(i);
      field.checked = page.draft[0] === String(i);
      const letter = element('span', 'ABCD'[i], 'option-letter');
      label.append(field, letter, caption);
    } else {
      field.type = 'text';
      field.maxLength = 96;
      field.value = page.draft[i] || '';
      field.spellcheck = false;
      field.autocapitalize = 'off';
      field.placeholder = '如 −1/2 或 sqrt(2)/4';
      label.append(caption, field);
    }
    inputs.append(label);
  });
  if (!q.options) {
    const pad = element('div', '', 'math-pad');
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', '快捷输入数学符号');
    let lastInput = inputs.querySelector('input');
    inputs.querySelectorAll('input').forEach(inp => inp.addEventListener('focus', () => { lastInput = inp; }));
    for (const [label, snippet] of [['−','-'],['/','/'],['sqrt()','sqrt()'],['sin()','sin()'],['cos()','cos()'],['exp()','exp()'],['π','pi'],['e','e'],['^','^']]) {
      const btn = element('button', label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        const target = lastInput && !lastInput.disabled ? lastInput : inputs.querySelector('input:not(:disabled)');
        if (!target) return;
        const start = target.selectionStart ?? target.value.length;
        const end = target.selectionEnd ?? target.value.length;
        target.value = target.value.slice(0, start) + snippet + target.value.slice(end);
        const caret = snippet.endsWith('()') ? start + snippet.length - 1 : start + snippet.length;
        target.focus();
        target.setSelectionRange(caret, caret);
        target.dispatchEvent(new Event('input', { bubbles: true }));
      });
      pad.append(btn);
    }
    inputs.append(pad);
    inputs.append(element('p', '可填分数、小数或算式，如 1/3、1-e^(-2)、sin(1)/6。用 * 表示乘法，角度用弧度。近似值至少保留四位小数。', 'practice-drill-input-note'));
  }
}

function answerText(q) {
  return q.options ? q.options[q.answer] : q.display;
}
function explain(q, page) {
  solution.hidden = false;
  fillList(solution.querySelector('ol'), q.steps);
  solution.querySelector('p').textContent = '答案｜' + answerText(q);
  next.hidden = false;
  next.textContent = session.index + 1 < session.ids.length ? '下一题 →' : '查看本组结果';
  if (page.outcome === 'solution') setFeedback('已展开解析，稍后请在题本中独立复做。','revealed');
  else setFeedback(independent(page) ? '正确，已记为独立首答。' : '这次答对了。之后独立复做一次，就能移出待复盘。', 'correct');
}
function render() {
  const q = question();
  const page = current();
  const exam = testing();
  const done = session.finished;
  renderSwitches();
  renderLibrary();
  title.textContent = done ? `本组${modes[session.mode]}完成` : exam ? `第 ${session.index+1} 题` : q.title;
  find('.practice-drill-topic').textContent = done ? '逐题复盘' : `${modes[session.mode]} · ${topics[q.topic]} · ${levels[q.level]}`;
  find('.practice-drill-status').textContent = done ? `共 ${session.ids.length} 题` : `第 ${session.index+1} / ${session.ids.length} 题`;
  setFeedback('');
  form.hidden = done;
  prompt.textContent = done ? '' : q.prompt;
  star.hidden = done || exam;
  report.hidden = !done;
  report.replaceChildren();
  hints.hidden = solution.hidden = next.hidden = true;
  find('.practice-drill-controls').hidden = exam || Boolean(page.outcome);
  find('.drill-notes').hidden = find('.drill-links').hidden = done || exam;
  find('.drill-library').hidden = find('.drill-print').hidden = exam;
  find('.exam-actions').hidden = !exam;
  if (done) {
    renderReport();
  } else {
    renderInputs(q, page);
    note.value = records[q.id]?.note || '';
    find('.drill-notes').open = Boolean(note.value);
    find('#drill-lesson').href = '#' + lessonFor(q);
    if (exam) {
      find('.exam-nav').replaceChildren(...session.ids.map((_,i) => action(String(i+1), () => move(i))));
      find('#exam-prev').disabled = session.index === 0;
      find('#exam-next').disabled = session.index === session.ids.length - 1;
    } else {
      if (page.hints) {
        hints.hidden = false;
        fillList(hints.querySelector('ul'), q.hints.slice(0,page.hints));
      }
      hintButton.disabled = page.hints >= q.hints.length;
      hintButton.textContent = hintButton.disabled ? '提示已展示完' : page.hints ? '再看一条提示' : '给个提示';
      if (page.outcome) explain(q,page);
    }
  }
  updateStats();
}

function renderReport() {
  const total = session.ids.length;
  const correct = session.pages.filter(independent).length;
  const retry = session.ids.filter((_,i) => !independent(session.pages[i]));
  prompt.textContent = `${session.mode==='exam'?'测验得分':'独立首答正确'} ${correct} / ${total}`;
  if (retry.length) report.append(action(`再做本组 ${retry.length} 道待巩固题`, () => start(retry,'review')));
  report.append(action('重做整组', () => start([...session.ids],session.mode,session.filter)));
  session.ids.forEach((id,i) => {
    const page = session.pages[i];
    const q = byId.get(id);
    const details = element('details');
    const label = independent(page) ? '✓ 独立答对' : page.outcome === 'solution' ? '看了解析' :
      page.outcome === 'wrong' ? '答错' : '订正或用过提示';
    details.append(element('summary', `${i+1}. ${q.title} · ${label}`), element('p',q.prompt));
    if (page.draft.some(Boolean)) {
      const answer = q.options ? q.options[Number(page.draft[0])] : page.draft.join('，');
      details.append(element('p','你的作答｜' + answer, q.options ? '' : 'no-math-render'));
    }
    if (page.outcome === 'wrong') details.append(element('p', diagnose(q,grade(q,page.draft))));
    details.append(element('strong','参考答案｜'+answerText(q)));
    const steps = element('ol');
    fillList(steps,q.steps);
    const link = element('a','复习相关讲解 ↗');
    link.href = '#' + lessonFor(q);
    details.append(steps,link);
    report.append(details);
  });
}

function refreshCard() {
  remember();
  render();
  feedback.focus({preventScroll:true});
  feedback.scrollIntoView({block:'nearest'});
}
function showInvalid(q, i) {
  setFeedback(q.options ? '请选择一个选项。' : `检查「${q.labels[i]}」。请填有效实数或算式，分母不能为零，函数请加括号。`,'error');
  inputs.querySelectorAll('input')[i].focus();
}
function move(i) {
  if (i < 0 || i >= session.ids.length) return;
  session.index = i;
  remember();
  render();
  focusCard();
}

form.addEventListener('input', () => {
  if (current().outcome || session.finished) return;
  const fresh = current().draft.length === 0;
  current().draft = question().options ? [inputs.querySelector(':checked').value] :
    [...inputs.querySelectorAll('input')].map(el => el.value);
  setFeedback('');
  if (fresh) remember();
  else saveSession();
  if (testing()) updateStats();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (current().outcome || session.finished) return;
  if (testing()) {
    if (session.index+1 < session.ids.length) move(session.index+1);
    else find('#exam-finish').focus();
    return;
  }
  const result = submitPractice(session, records);
  if (result.invalid !== undefined) return showInvalid(question(), result.invalid);
  if (result.correct) return refreshCard();
  remember();
  renderLibrary();
  setFeedback(diagnose(question(), result), 'incorrect');
});
hintButton.addEventListener('click', () => {
  current().hints++;
  recordResult(records,question().id,'hint');
  remember();
  render();
  setFeedback(`已显示第 ${current().hints} 条提示。`,'hint');
  (hintButton.disabled ? revealButton : hintButton).focus({preventScroll:true});
  hints.scrollIntoView({block:'nearest'});
});
revealButton.addEventListener('click', () => {
  current().outcome = 'solution';
  recordResult(records,question().id,'solution');
  refreshCard();
});
next.addEventListener('click', () => {
  if (session.index + 1 < session.ids.length) return move(session.index+1);
  session.finished = true;
  remember();
  render();
  focusCard();
});
find('#exam-prev').addEventListener('click', () => move(session.index-1));
find('#exam-next').addEventListener('click', () => move(session.index+1));
find('#exam-finish').addEventListener('click', () => {
  if (!testing()) return;
  const missing = submitExam(session, records);
  if (missing >= 0) {
    move(missing);
    showInvalid(question(), grade(question(),current().draft).invalid);
    return;
  }
  remember();
  render();
  focusCard();
});
star.addEventListener('click', () => {
  const entry = records[question().id] ??= {};
  entry.star = !entry.star;
  remember();
  renderLibrary();
});
note.addEventListener('input', () => {
  (records[question().id] ??= {}).note = note.value;
  write('records', records);
});
note.addEventListener('change', renderLibrary);
toolbar.addEventListener('submit', event => {
  event.preventDefault();
  const filter = values();
  start(selectQuestions(filter,records), event.submitter?.value || 'study', filter);
});
function startReview() {
  const ids = reviewing().map(q=>q.id);
  if (ids.length) start(ids,'review');
}
reviewButton.addEventListener('click', startReview);
find('#drill-saved').addEventListener('click', () => start(savedItems().map(q => q.id),'saved'));

function updateProgress() {
  const stats = summarize(records);
  const count = stats.reduce((n,s) => n + s.done,0);
  const review = reviewing().length;
  document.querySelectorAll('[data-review-count]').forEach(el => {el.textContent = review;});
  document.querySelectorAll('[data-drill-total]').forEach(el => {el.textContent = `${count} / ${questions.length}`;});
  const button = document.querySelector('#review-now');
  button.disabled = !review;
  button.textContent = review ? `复盘 ${review} 道题 →` : '暂时没有待复盘题';
  const overview = document.querySelector('#topic-progress');
  overview.replaceChildren(...stats.map(s => {
    const item = action('', () => {
      const f = {topic:s.topic, level:'all', count:3};
      start(selectQuestions(f,records),'study',f);
    });
    const meter = element('progress');
    meter.max = s.total;
    meter.value = s.done;
    meter.setAttribute('aria-label',s.label+'独立答对题数');
    item.append(element('strong',s.label), element('span',`${s.done} / ${s.total}`),meter,
      element('small',s.review ? `待复盘 ${s.review} 题` : '练习 3 题 →'));
    return item;
  }));
}
document.addEventListener('study-progress',updateProgress);
document.querySelector('#review-now').addEventListener('click',startReview);
document.querySelector('#mock-now').addEventListener('click', () => start(selectQuestions(defaultFilter,records),'exam',defaultFilter));

function openLinkedQuestion() {
  if (location.hash.startsWith('#question-')) openSingle(location.hash.slice(10));
}
window.addEventListener('hashchange', openLinkedQuestion);
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#question-"]');
  if (link && link.hash === location.hash) openLinkedQuestion();
});
choose(session,false);
updateProgress();
openLinkedQuestion();

const paper = document.querySelector('#worksheet');
let previousScroll = 0;
function closePreview() {
  if (!document.body.classList.contains('print-worksheet')) return;
  document.body.classList.remove('print-worksheet');
  paper.replaceChildren();
  find('#print-drill').focus({preventScroll:true});
  window.scrollTo({top:previousScroll,behavior:'instant'});
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closePreview();
});
find('#print-drill').addEventListener('click', () => {
  previousScroll = window.scrollY;
  const back = action('← 返回练习',closePreview);
  const print = action('打印练习单', ()=>window.print());
  print.className = 'button button-dark';
  const tools = element('div','','worksheet-tools');
  tools.append(back,print);
  paper.replaceChildren(tools,element('h1','留数实验室 · 专题练习单'),element('p',`共 ${session.ids.length} 题　　姓名 ______________　　日期 ______________`));
  const key = element('div', '', 'worksheet-key');
  key.append(element('h2','参考答案与推导'));
  session.ids.forEach((id,i) => {
    const q = byId.get(id);
    const item = element('article');
    item.append(element('b',`${i+1}. ${topics[q.topic]} · ${levels[q.level]}`),element('p', q.prompt));
    const list = element('ol');
    if (q.options) {
      list.type = 'A';
      fillList(list,q.options);
      item.append(list);
    } else item.append(element('p', q.labels.join(' __________　')+' __________'));
    paper.append(item);
    const solution = element('article');
    const steps = element('ol');
    fillList(steps,q.steps);
    solution.append(element('b',`${i+1}. ${answerText(q)}`),steps);
    key.append(solution);
  });
  if (find('#print-key').checked) paper.append(key);
  document.body.classList.add('print-worksheet');
  window.scrollTo({top:0,behavior:'instant'});
  back.focus({preventScroll:true});
});
