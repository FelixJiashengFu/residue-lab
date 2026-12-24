import { basicTitles, basicCounts, quizSize } from './app.js';
import { workedExamples } from './advanced-examples.js';
import { lessons } from './lessons.js';
import { questions, topics, levels, lessonFor } from './questions.js';
import { read, snapshot, replaceNotebook } from './notebook.js';
import { decodeBackup } from './backup.js';
import { restoreRecords, due, summarize } from './drill-model.js';

const sections = [
  ['learning-map','我的学习','学习路线、进度与错题复盘'],
  ['primer','复数与圆的读法','模长、距离、逆时针与积分记号'],
  ['guided','分步带练','从第一题到主值，自己选择每一步'],
  ['concept','留数与奇点','洛朗展开、可去奇点、极点与本质奇点'],
  ['phasor-lab','逐段累加积分','比较不同幂次的积分轨迹'],
  ['phase-lab','相位着色与洛朗显微镜','用颜色看见极点、割线、本质奇点并实时提取洛朗系数'],
  ['laurent-annulus','三个收敛域','比较局部留数和圆环上的展开'],
  ['contour','单圆围道实验','拖动半径，反转方向，判断边界'],
  ['winding','复合围道与绕数','带孔圆环、交叠闭路、采样积分和误差'],
  ['deform-lab','柯西围道变形同伦','把大围道收缩为三个小圆，实时核对积分守恒'],
  ['polygon-lab','自由多边形围道与角度仪','点画任意闭路、8字双环、五角星与连续辐角曲线'],
  ['polya-lab','波利亚矢量场：通量与环量','把留数看成二维流体源点、涡旋与偶极子，拖动圆周核对通量与环量'],
  ['methods','计算方法与选式','选择求导、极限或展开'],
  ['rational-lab','精确留数计算台','算式输入、因式分解、部分分式展开与洛朗主部'],
  ['symbolic-lab','形式洛朗级数推导台','初等亚纯函数泰勒展开、公因子约分与留数交叉复核'],
  ['exact-circle','自己的圆周积分','指定复圆心、半径与有向圈数，逐点验算贡献'],
  ['examples','基础分步例题','六种常见情况'],
  ['applications','实积分应用','半圆、主值、矩形、钥匙孔与单位圆'],
  ['integral-studio','十大实积分围道工作台','分段高斯求积核对半圆、主值、矩形、钥匙孔、单位圆、四分之一圆、sinx/x、狗骨头、楔形与对数半圆'],
  ['branch-lab','3D 黎曼曲面与分支漫游','旋转 √z、∛z、ln z、狗骨头 3D 叶面，观察绕分支点跨叶与闭合'],
  ['rouche-lab','辐角原理与 Rouché 同伦','双平面映射实时数零点与播放同伦变形'],
  ['physics-apps','物理与工程留数应用','拉普拉斯 Bromwich、量子因果传播子、Z 逆变换、Kramers–Kronig 与奈奎斯特稳定判据'],
  ['advanced-examples','进阶分步例题','实积分、对数围道、级数、辐角原理与奈奎斯特判据'],
  ['infinity','无穷远留数','对照大圆与有限处的留数'],
  ['riemann-lab','3D 黎曼球面与球极投影','旋转球体观察大圆爬向北极 ∞ 并反转方向'],
  ['series-sum-lab','离散留数求和实验室','余切/余割/正切正方形围道求 π²/6、π⁴/90、π²/12 与 π²/8'],
  ['practice','摸底与随机练习','八题摸底、错题复测、随机出题'],
  ['blitz-drill','闪电判阶与直觉连击','24 题池 8 题快问快答，支持数字键 1–4'],
  ['practice-advanced','专题题库','模拟测验、错题本、收藏、解题笔记、打印练习单'],
  ['cheatsheet','公式速查与避坑','公式条件、常见错误、打印']
];
const glossary = [
  ['concept','留数 · residue','孤立奇点附近，洛朗展开中一次负幂的系数。'],
  ['concept','洛朗级数 · Laurent series','允许出现负幂的展开。选定展开中心，还要指定收敛圆环。'],
  ['primer','模 · modulus','一个复数到原点的距离。两点之差的模就是两点之间的距离。'],
  ['concept','孤立奇点 · isolated singularity','在点本身失去解析性，但在某个完整的穿孔邻域内解析。'],
  ['concept','可去奇点 · removable singularity','可以补上一个有限值，使函数在该点也解析。'],
  ['methods','极点 · pole','洛朗展开中只有有限个非零负幂项，且至少有一项。最低幂决定阶数。'],
  ['concept','本质奇点 · essential singularity','每个足够小的穿孔邻域内都有无穷多个非零负幂项。'],
  ['rational-lab','主部 · principal part','洛朗级数中的全部负幂项组成的部分。'],
  ['winding','绕数 · winding number','走完整条闭路时，相对于指定点的连续辐角净变化除以一周的角度。'],
  ['contour','正向 · positive orientation','沿边界前进时，所围区域在左侧。圆环的内圈应顺时针。'],
  ['contour','留数定理 · residue theorem','用绕数对各点的留数加权求和，再乘整圈因子。须先检查路径和解析区域。'],
  ['infinity','无穷远留数 · residue at infinity','取外圆环展开中一次负幂系数的相反数，注意负号。'],
  ['worked-principal-value','柯西主值 · principal value / PV','在实轴奇点两侧对称删去小区间后取极限。普通反常积分需两侧分别收敛。'],
  ['applications','大弧估计 · ML inequality','用路径长度乘路径上被积函数模的上界，控制积分的模。'],
  ['worked-fourier-lorentz','约当引理 · Jordan’s lemma','利用复指数在适当半平面的衰减，判断大弧贡献是否消失。'],
  ['worked-keyhole-branch','割线 · branch cut','在割开的区域选定单值分支，沿割线两侧的函数值可能不同。'],
  ['worked-argument-principle','辐角原理 · argument principle','对亚纯函数，像曲线绕原点的圈数给出零点数减极点数，重数计入。'],
  ['worked-rouche-polynomial','鲁歇定理 · Rouché','若两个函数在闭域附近解析且边界上扰动严格小于主项，两者相加后域内零点总重数不变。'],
  ['phase-lab','相位着色 · phase portrait','以色相表示复数值辐角、等高线表示模长，直观识别零点、极点、割线与本质奇点。'],
  ['phase-lab','柯西积分公式提取 · Laurent extractor','沿解析圆环用周期梯形求积直接算出各阶洛朗系数与留数。'],
  ['rational-lab','部分分式展开 · partial fractions','有理函数拆为多项式与各极点洛朗主部之和，可直接核对留数。'],
  ['polygon-lab','多边形绕数 · odometer','沿闭路连续累加相邻顶点的有向张角，除以一周角度得到整数绕数。'],
  ['symbolic-lab','形式洛朗级数 · formal Laurent series','通过泰勒递推与级数除法直接完成公因子约分和留数读取。'],
  ['series-sum-lab','巴塞尔问题 · Basel problem','用 π cot(πz)/z² 的三阶极点留数 −π²/3 算出 ∑1/n² = π²/6。'],
  ['integral-studio','狗骨头围道 · dogbone contour','包围有限支割线 [−1,1] 的哑铃/共焦椭圆围道，可借无穷远留数计算积分。'],
  ['phase-lab','共形网格 · conformal grid','在像平面铺设正交棋盘线，直观观察解析映射保角与极点畸变。'],
  ['riemann-lab','黎曼球面 · Riemann sphere','通过球极投影把无穷远搬到北极，解释大圆绕向翻转与负号来源。'],
  ['deform-lab','围道变形 · Cauchy deformation','不跨过奇点地连续变形闭路，积分为恒定值。'],
  ['polya-lab','波利亚矢量场 · Pólya vector field','将 f(z) 共轭为二维流速场，围道积分实部为环量、虚部为向外通量。'],
  ['branch-lab','黎曼曲面 · Riemann surface','将多值函数展开成多层立体叶面，绕分支点连续延拓时会平滑跨叶。'],
  ['integral-studio','楔形围道 · wedge contour','张角为 2π/n 的扇形围道，常用于只包住单个极点来计算 ∫dx/(1+xⁿ)。'],
  ['physics-apps','奈奎斯特判据 · Nyquist criterion','将辐角原理应用于控制论：开环曲线绕 −1 的圈数决定闭环不稳定极点数。'],
  ['physics-apps','Bromwich 围道 / 因果传播子','拉普拉斯逆变换、量子场论 ±iε 处方、Z 逆变换与色散关系的统一核心。']
];
const normalize = str => str.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
const index = [];
function add(kind, target, label, info, extra = '') {
  index.push({kind,target,label,info,words:normalize([label,info,extra].join(' '))});
}
sections.forEach(entry => add('章节',...entry));
glossary.forEach(entry => add('术语',...entry));
lessons.forEach((item,i) => add('带练','guide-'+(i+1),item.title,item.tag));
basicTitles.forEach((title,i) => add('例题','basic-'+(i+1),title,'基础例题 '+(i+1)));
workedExamples.forEach(item => add('例题','worked-'+item.id,item.title,'进阶例题',item.keywords));
questions.forEach(q => add('练习','question-'+q.id,q.title,topics[q.topic]+' · '+levels[q.level], q.prompt));
const get = id => document.getElementById(id);
const dialog = get('directory');
const search = get('lookup');
let kind = '章节';
let manualFilter = false;
const filters = dialog.querySelector('.lookup-filters');
for (const label of ['全部',...new Set(index.map(row=>row.kind))]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => { manualFilter = true; kind = label; renderIndex(); });
  filters.append(button);
}

function renderIndex() {
  const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  [...filters.children].forEach(el=>el.setAttribute('aria-pressed',String(kind===el.textContent)));
  const rows = index.filter(item => (kind==='全部' || item.kind===kind) && terms.every(t=>item.words.includes(t)));
  const output = get('lookup-results');
  output.replaceChildren(...rows.map(({kind,target,label,info})=>{
    const a = document.createElement('a');
    a.href = '#' + target;
    const badge = document.createElement('span');
    badge.textContent = kind;
    const title = document.createElement('strong');
    title.textContent = label;
    const hint = document.createElement('small');
    hint.textContent = info;
    a.append(badge,title,hint);
    return a;
  }));
  output.scrollTop = 0;
  dialog.querySelector('.lookup-status').textContent = rows.length ?
    `共 ${rows.length} 项 · 回车打开第一项` : '没有找到。可切换到全部，或只输入一个关键词。';
}

get('open-directory').addEventListener('click', () => {
  kind = '章节';
  manualFilter = false;
  search.value = '';
  renderIndex();
  dialog.showModal();
  search.focus();
});
get('close-directory').addEventListener('click', () => dialog.close());
search.addEventListener('input', () => {
  if (!manualFilter) kind = search.value.trim() ? '全部' : '章节';
  renderIndex();
});
search.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) {
    event.preventDefault();
    dialog.close();
    return;
  }
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    get('lookup-results').querySelector('a')?.click();
  }
});
dialog.addEventListener('click', event => {
  if (event.target.closest('a')) dialog.close();
  if (event.target === dialog) {
    const {x,y,right,bottom} = dialog.getBoundingClientRect();
    if (event.clientX < x || event.clientX > right || event.clientY < y || event.clientY > bottom) dialog.close();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === '/' && !document.body.classList.contains('print-worksheet') && !dialog.open && !event.metaKey && !event.altKey && !event.ctrlKey &&
      !event.target.closest('input,textarea,select,[contenteditable]')) {
    event.preventDefault();
    get('open-directory').click();
  }
});

function openPrimer() {
  if (location.hash === '#primer') get('primer').open = true;
}
window.addEventListener('hashchange', openPrimer);
openPrimer();
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  if (link.hash === '#primer') get('primer').open = true;
  // Dynamic targets may have been replaced while the location still has the old hash.
  if (link.hash === location.hash && /^#(worked|guide|basic)-/.test(link.hash)) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
});

function updateResume() {
  const last = read('resume',null);
  if (!last || typeof last.title !== 'string' || !index.some(item=>item.target===last.target)) return;
  get('resume-link').href = '#' + last.target;
  get('resume-link').textContent = last.title.slice(0,28) + ' →';
}
document.addEventListener('study-progress', updateResume);
updateResume();

get('clear-study').addEventListener('click', () => {
  if (!confirm('清除本浏览器中留数实验室的全部学习记录？包括练习、测验、错题、收藏和笔记。此操作无法撤销。')) return;
  if (replaceNotebook(null)) {
    history.replaceState(null,'','#learning-map');
    location.reload();
  } else get('data-message').textContent = '浏览器禁止读写本地记录。刷新即可重置当前页面。';
});
function download(content,type,name) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),5000);
}
get('backup-study').addEventListener('click', () => {
  const contents = snapshot();
  if (!Object.keys(JSON.parse(contents).data).length) {
    get('data-message').textContent = '还没有学习记录。先试一道带练题吧。';
    return;
  }
  download(contents,'application/json','留数实验室-进度备份.json');
  get('data-message').textContent = '已生成本地进度备份。可在另一台设备的「我的学习」里导入。';
});
get('restore-study').addEventListener('click',()=>get('backup-file').click());
get('backup-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value='';
  if (!file) return;
  const message = get('data-message');
  try {
    if (file.size>1024*1024) throw new Error('备份超过 1 MB，未导入。');
    const state = decodeBackup(await file.text(), {
      basicCounts, quizSize,
      advancedCounts:new Map(workedExamples.map(e=>[e.id,e.steps.length])),
      targets:new Set(index.map(item=>item.target))
    });
    const rows = Object.values(state.records || {});
    const detail = `备份含 ${rows.filter(row=>row.status==='done').length} 道独立答对的专题题、${rows.filter(due).length} 道待复盘题和 ${rows.filter(row=>row.note).length} 条笔记。`;
    if (!confirm(detail+'将覆盖这个浏览器的留数实验室学习记录。确定导入吗？')) {
      message.textContent='已取消，原记录保持不变。';
      return;
    }
    if (!replaceNotebook(state)) throw new Error('浏览器无法保存备份。原记录未被替换。');
    history.replaceState(null,'','#learning-map');
    location.reload();
  } catch (error) {
    message.textContent = error.message;
  }
});
get('export-study').addEventListener('click', () => {
  const records = restoreRecords(read('records',{}));
  const lines = ['留数实验室 · 我的专题复习笔记',new Date().toLocaleDateString('zh-CN'),''];
  for (const item of summarize(records)) lines.push(`${item.label}　独立答对 ${item.done}/${item.total}　待复盘 ${item.review}`);
  const entries = questions.filter(q => due(records[q.id]) || records[q.id]?.star || records[q.id]?.note);
  if (!entries.length) lines.push('','本次还没有错题、收藏或笔记。');
  entries.forEach(q => {
    const row = records[q.id];
    const labels = [due(row) && '待复盘',row.star && '收藏',row.note && '笔记'].filter(Boolean).join(' · ');
    const detail = index.find(item=> item.target === lessonFor(q));
    lines.push('',`—— ${q.title}（${labels}）——`,q.prompt,...(q.options || q.labels));
    if (row.note) lines.push('我的笔记',row.note);
    lines.push('参考解法',...q.steps, '复习章节　'+detail.label);
  });
  download('\ufeff'+lines.join('\n'),'text/plain;charset=utf-8','留数实验室-复习笔记.txt');
  get('data-message').textContent = `已整理 ${entries.length} 道题，导出为纯文本，保留 LaTeX 公式。`;
});
