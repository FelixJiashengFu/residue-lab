import { questions, byId, topics, levels } from './questions.js';
import { grade } from './answers.js';

const validCount = n => Number.isSafeInteger(n) && n >= 0;
const modes = ['study', 'exam', 'review', 'saved', 'single'];
const emptyPage = () => ({ draft: [], attempts: 0, hints: 0, outcome: '' });

export function restoreRecords(data) {
  const result = {};
  for (const { id } of questions) {
    const row = data?.[id];
    if (!row || typeof row !== 'object') continue;
    result[id] = {
      status: ['done', 'wrong', 'hint', 'solution'].includes(row.status) ? row.status : '',
      star: row.star === true,
      note: typeof row.note === 'string' ? row.note.slice(0, 600) : '',
      misses: validCount(row.misses) ? row.misses : 0
    };
  }
  return result;
}

export function due(record) {
  return Boolean(record?.status && record.status !== 'done');
}

export function summarize(records) {
  return Object.entries(topics).map(([topic, label]) => {
    const items = questions.filter(q => q.topic === topic);
    const done = items.filter(q => records[q.id]?.status === 'done').length;
    const review = items.filter(q => due(records[q.id])).length;
    return { topic, label, done, review, total: items.length };
  });
}

function shuffle(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Deal one per topic per round. Within a topic, prioritise unseen and due items.
export function selectQuestions({topic, level, count}, records, random = Math.random) {
  const pools = Object.keys(topics).filter(t => topic === 'all' || t === topic).map(t => {
    const eligible = questions.filter(q => q.topic === t && (level === 'all' || q.level === level));
    const mastered = q => Number(records[q.id]?.status === 'done');
    return shuffle(eligible, random).sort((a,b) => mastered(a) - mastered(b));
  });
  const ids = [];
  while (pools.some(pool => pool.length)) {
    for (const pool of shuffle(pools, random)) if (pool.length) ids.push(pool.shift().id);
  }
  return ids.slice(0, count);
}

export function createSession(ids, mode, filter = {}) {
  if (!modes.includes(mode) || !ids.length || new Set(ids).size !== ids.length || ids.some(id => !byId.has(id))) {
    throw new Error('题目列表无效');
  }
  return { ids, mode, filter, index: 0, pages: ids.map(emptyPage), finished: false };
}

export function restoreSession(data) {
  if (!Array.isArray(data?.ids) || !Array.isArray(data.pages) || data.ids.length > questions.length ||
      data.ids.length !== data.pages.length || !validCount(data.index) || data.index >= data.ids.length) return null;
  const { topic, level, count } = data.filter ?? {};
  const filter = {
    topic: Object.hasOwn(topics, topic) ? topic : 'all',
    level: Object.hasOwn(levels, level) ? level : 'all',
    count: [3, 6, 12, questions.length].includes(count) ? count : 6
  };
  let session;
  try { session = createSession(data.ids, data.mode, filter); } catch { return null; }
  session.index = data.index;
  session.finished = data.finished === true;
  for (const [i, page] of data.pages.entries()) {
    const q = byId.get(session.ids[i]);
    if (!validCount(page?.attempts) || !validCount(page.hints) || page.hints > q.hints.length ||
        !['', 'correct', 'solution', 'wrong'].includes(page.outcome) ||
        !Array.isArray(page.draft) || page.draft.length > (q.labels?.length ?? 1) ||
        page.draft.some(v => typeof v !== 'string' || v.length > 96)) return null;
    if (session.mode === 'exam') {
      if (page.hints || Boolean(page.outcome) !== session.finished || page.outcome === 'solution') return null;
    } else if (page.outcome === 'wrong' || (i < session.index && !page.outcome) ||
               (i > session.index && page.outcome)) return null;
    if (page.outcome === 'correct' || page.outcome === 'wrong') {
      const result = grade(q, page.draft);
      if (!page.attempts || result.invalid !== undefined || result.correct !== (page.outcome === 'correct')) return null;
    }
    if (session.finished && !page.outcome) return null;
    session.pages[i] = { draft: page.draft, attempts: page.attempts, hints: page.hints, outcome: page.outcome };
  }
  return session;
}

export function independent(page) {
  return page.outcome === 'correct' && page.attempts === 1 && page.hints === 0;
}

export function recordResult(records, id, status) {
  const row = records[id] ??= {};
  if (status === 'wrong') row.misses = (row.misses || 0) + 1;
  if (status === 'done' || !due(row) || status === 'wrong') row.status = status;
}

export function submitPractice(session, records) {
  const { index, ids, pages } = session;
  const page = pages[index];
  if (session.mode === 'exam' || session.finished || page.outcome) throw new Error('当前不能提交');
  const result = grade(byId.get(ids[index]), page.draft);
  if (result.invalid !== undefined) return result;
  page.attempts++;
  if (result.correct) {
    page.outcome = 'correct';
    if (independent(page)) recordResult(records, ids[index], 'done');
  } else {
    recordResult(records, ids[index], 'wrong');
  }
  return result;
}

export function submitExam(session, records) {
  if (session.mode !== 'exam' || session.finished) throw new Error('试卷已提交或不在测验中');
  const grades = session.ids.map((id, i) => grade(byId.get(id), session.pages[i].draft));
  const missing = grades.findIndex(g => g.invalid !== undefined);
  if (missing >= 0) return missing;
  grades.forEach(({correct}, i) => {
    const page = session.pages[i];
    page.attempts = 1;
    page.outcome = correct ? 'correct' : 'wrong';
    recordResult(records, session.ids[i], correct ? 'done' : 'wrong');
  });
  session.finished = true;
  return -1;
}
