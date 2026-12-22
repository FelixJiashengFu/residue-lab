// Only course state is saved. A single storage entry lets a restore replace it atomically.
const storageKey = 'residue-lab:v1:study';
let persistent = true;
let data = {};

function unavailable() {
  persistent = false;
  document.querySelectorAll('[data-storage-status]').forEach(node => {
    node.textContent = '浏览器无法保存，请在离开前下载进度备份。';
  });
}

try {
  const raw = localStorage.getItem(storageKey);
  if (raw) {
    const decoded = JSON.parse(raw);
    if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) data = decoded;
  }
} catch (error) {
  if (!(error instanceof SyntaxError)) {
    unavailable();
    document.addEventListener('DOMContentLoaded',unavailable,{once:true});
  }
}

export function read(key, fallback) {
  return Object.hasOwn(data,key) ? data[key] ?? fallback : fallback;
}

export function write(key, value) {
  data[key] = value;
  if (!persistent) return;
  try { localStorage.setItem(storageKey, JSON.stringify(data)); }
  catch { unavailable(); }
}
export function snapshot() {
  return JSON.stringify({ course:'residue-lab', version:1, data });
}
export function replaceNotebook(next) {
  try {
    if (next) localStorage.setItem(storageKey,JSON.stringify(next));
    else localStorage.removeItem(storageKey);
    data = next || {};
    return true;
  } catch {
    unavailable();
    return false;
  }
}

export function savePosition(target, title) {
  write('resume', { target, title });
  document.dispatchEvent(new Event('study-progress'));
}
