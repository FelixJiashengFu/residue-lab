(() => {
  const mount = document.getElementById('advanced-examples');
  if (!mount) return;

  const subjects = {
    integral: '实积分',
    residue: '留数技巧',
    counting: '零点与级数'
  };

  const workedExamples = [
    {
      id: 'sech-rectangle',
      subject: 'integral',
      title: '双曲正割与矩形围道',
      keywords: '矩形 平移 cosh sech 双曲函数 条带 周期',
      question: '用高度为 π 的矩形围道求 ∫_{−∞}^{∞} dx/cosh x。',
      hint: '比较 cosh(x+iπ) 和 cosh x，再留意上边的走向。',
      steps: [
        ['闭合矩形', '按逆时针经过 −R、R、R+iπ、−R+iπ。cosh z 的零点在 z = iπ(k+1/2)，矩形内只有一个。', 'z₀ = iπ/2'],
        ['比较两条水平边', '由 cosh(x+iπ) = −cosh x，上边的函数值变号，且积分从 R 走到 −R。两次变号使它与底边相等。', '底边 + 顶边 = 2∫_{−R}^{R} dx/cosh x'],
        ['估计两条竖直边', '在 z = ±R+iy 上，|cosh z|² = sinh²R + cos²y ≥ sinh²R。每条竖边长 π，两条边的积分都随 R→∞ 消失。', '|竖边积分| ≤ π/sinh R → 0'],
        ['计算留数并取极限', '分母在 z₀ 处的导数为 sinh(iπ/2) = i。矩形积分为 2πi·(−i) = 2π，水平边贡献目标积分的两倍。', '∫_{−∞}^{∞} dx/cosh x = π']
      ]
    },
    {
      id: 'keyhole-branch',
      subject: 'integral',
      title: '钥匙孔围道与分支相位',
      keywords: '分支割线 支割线 钥匙孔 幂函数 beta 欧拉 x^(a−1) 正实轴',
      question: '设 0 < a < 1，求 I(a) = ∫_{0}^{∞} x^(a−1)/(1+x) dx。',
      hint: '把割线放在正实轴。上下两岸的辐角相差 2π，走向也相反。',
      steps: [
        ['选定分支', '令 z^(a−1) = exp((a−1)(ln|z|+i arg z))，取 0 < arg z < 2π。在割开的圆环 ε < |z| < R 内应用留数定理，其中 0 < ε < 1 < R。', '上岸 arg z→0，下岸 arg z→2π'],
        ['合并割线两岸', '先让两条径向线趋近割线。上岸从 ε 到 R，下岸从 R 回到 ε。下岸的函数值比上岸多一个相位 e^(2πia)。', '两岸之和 = (1−e^(2πia))∫_{ε}^{R} x^(a−1)/(1+x) dx'],
        ['证明圆弧消失', '外弧的积分绝对值至多为 2πRᵃ/(R−1)，内弧至多为 2πεᵃ/(1−ε)。这两个上界分别在 a < 1 和 a > 0 时趋于零，也正是原实积分两端收敛所需的条件。', '外弧 → 0（R→∞），内弧 → 0（ε→0）'],
        ['求唯一留数', 'z = −1 在这条分支上的辐角为 π，分母的导数为 1。', 'Res(f, −1) = e^(iπ(a−1)) = −e^(iπa)'],
        ['整理相位', '把 1−e^(2πia) 写成 −2i·e^(iπa)·sin(πa)，再用两岸之和等于 2πi 乘留数。', 'I(a) = π/sin(πa)']
      ]
    },
    {
      id: 'principal-value',
      subject: 'integral',
      title: '实轴极点与柯西主值',
      keywords: '主值 柯西 pv 小半圆 凹口 缩进 半留数 实轴 极点',
      question: '求 PV ∫_{−∞}^{∞} dx/[(x−1)(x²+1)]。',
      hint: '用上半平面的小半圆绕开 z=1，顺着路径画出小弧的方向。',
      steps: [
        ['对称挖去极点', '从 −R 沿实轴走到 1−ε，绕过极点后从 1+ε 走到 R，再沿上半圆返回。主值要求极点两侧删去相同长度 ε，普通广义积分在该极点两侧发散。', '小弧 z = 1+εe^(iθ)，θ 从 π 减到 0'],
        ['计算小弧', 'z=1 的留数是 1/2。把 f 分为 (1/2)/(z−1) 和局部解析部分，后者乘上小弧长度趋于零。', '小弧积分 → −iπ·Res(f, 1) = −iπ/2'],
        ['计算圈内留数', 'z=1 被小弧排除，−i 在下半平面。大弧上 |f| ≤ 1/[(R−1)(R²−1)]，长度 πR，因此贡献消失。', 'Res(f, i) = 1/[2i(i−1)] = (−1+i)/4'],
        ['解出主值', '整圈积分等于 2πi·Res(f,i)，同时是主值加小弧极限。解除小弧贡献后，虚部恰好抵消。', 'PV ∫_{−∞}^{∞} dx/[(x−1)(x²+1)] = −π/2']
      ]
    },
    {
      id: 'fourier-lorentz',
      subject: 'integral',
      title: '指数因子与傅里叶积分',
      keywords: '傅里叶 Fourier 指数 约当 Jordan 半圆 cos 正负频率',
      question: '对实数 t，求 F(t) = ∫_{−∞}^{∞} e^(itx)/(1+x²) dx。',
      hint: '|e^(itz)| = e^(−t·Im z)。让 t 的符号决定往哪边闭合。',
      steps: [
        ['选择半平面', 't ≥ 0 取上半圆，围道逆时针并包住 i。t < 0 取下半圆，实轴仍从 −R 走到 R，围道顺时针并包住 −i。', '两种选择都保证弧上 |e^(itz)| ≤ 1'],
        ['控制大弧', '弧上 |1+z²| ≥ R²−1。用弧长乘最大模估计，且实轴积分本身绝对收敛。', '|大弧积分| ≤ πR/(R²−1) → 0'],
        ['分别计算', '分母的导数是 2z。上半圆得到 2πi·e^(−t)/(2i)，下半圆得到 −2πi·eᵗ/(−2i)。', 't ≥ 0 时 F(t) = πe^(−t)，t < 0 时 F(t) = πeᵗ'],
        ['合并并检查', 't=0 给出 ∫dx/(1+x²)=π。正弦部分在实轴上为奇函数，积分为 0。', 'F(t) = πe^(−|t|)']
      ]
    },
    {
      id: 'unit-circle',
      subject: 'integral',
      title: '三角有理式的单位圆代换',
      keywords: '三角 有理 单位圆 参数 余弦 cos z=e^(iθ)',
      question: '对实数 a > |b|，求 ∫_{0}^{2π} dθ/(a+b cos θ)。',
      hint: '代换后会出现两个互为倒数的根。判断哪个在单位圆内。',
      steps: [
        ['改写成围道积分', '令 z=e^(iθ)，则 cos θ=(z+1/z)/2，dθ=dz/(iz)。原积分变成单位圆上的逆时针积分。', '∮_{|z|=1} (2/i) dz/(bz²+2az+b)'],
        ['辨认圈内根', 'b=0 时原积分直接等于 2π/a。b≠0 时，令 Δ=a²−b²>0，两根为 (−a±√Δ)/b。取加号的根 z₊ 的模为 |b|/(a+√Δ)<1，另一根由根积 1 知在圆外。', 'z₊ = (−a+√Δ)/b'],
        ['求留数', '圆内只有 z₊，二次分母在该点的导数为 2bz₊+2a = 2√Δ。换元时的 1/z 因子已约掉。', 'Res(f, z₊) = 1/(i√Δ)'],
        ['化简', '乘以 2πi。由于 a > |b|，原分母在整个实积分区间上为正，单位圆上也无极点。', '∫_{0}^{2π} dθ/(a+b cos θ) = 2π/√(a²−b²)']
      ]
    },
    {
      id: 'quarter-circle',
      subject: 'integral',
      title: '四分之一圆与旋转对称',
      keywords: '四分之一圆 扇形 对称 四次方 x^4 旋转',
      question: '用第一象限的四分之一圆求 I = ∫_{0}^{∞} dx/(1+x⁴)。',
      hint: '在虚轴段令 z=iy，注意 y 从 R 走向 0。',
      steps: [
        ['画出闭合路径', '沿 0→R、角度 0→π/2 的圆弧、iR→0 构成逆时针路径。R>1 时，z⁴=−1 的四个根中只有 e^(iπ/4) 在第一象限。', 'z₀ = e^(iπ/4)'],
        ['比较两条轴段', '实轴段给出 Iᴿ = ∫_{0}^{R} dx/(1+x⁴)。在虚轴段令 z=iy，有 (iy)⁴=y⁴ 且 dz=i dy，从 y=R 走回 0。', '两轴段积分之和 = (1−i)Iᴿ'],
        ['控制圆弧', '圆弧长 πR/2，分母的模至少为 R⁴−1。原实积分也收敛。', '|圆弧积分| ≤ πR/[2(R⁴−1)] → 0'],
        ['用留数解出 I', '简单极点的留数是 1/(4z₀³)，因此整圈积分为 (π/2)e^(−iπ/4)。与 (1−i)I 相等并约去相位。', 'I = π/(2√2)']
      ]
    },
    {
      id: 'laurent-annuli',
      subject: 'residue',
      title: '同一函数的三个洛朗圆环',
      keywords: '洛朗 圆环 收敛 幂级数 z^-1 几何级数 局部留数',
      question: '以 0 为中心，比较 f(z)=1/[(z−1)(z−2)] 在三个收敛区域中的 z⁻¹ 系数。',
      hint: '先做部分分式，再根据 |z/a| 或 |a/z| 哪一个小于 1 来展开 1/(z−a)。',
      steps: [
        ['找到收敛边界', '两处极点到原点的距离为 1、2，所以展开区域的分界是 |z|=1 和 |z|=2。', 'f(z) = −1/(z−1) + 1/(z−2)'],
        ['原点附近', '当 |z|<1，两项都可展开成 z 的非负次幂。原点是解析点，局部留数为 0。', '内圆盘的 z⁻¹ 系数 = 0'],
        ['中间圆环', '当 1<|z|<2，把 −1/(z−1) 展开成 −z⁻¹(1+z⁻¹+⋯)，把 1/(z−2) 展开成非负幂。', '中间圆环的 z⁻¹ 系数 = −1'],
        ['外圆环', '当 |z|>2，两项都可按 z⁻¹ 展开，首项分别是 −z⁻¹ 和 +z⁻¹，恰好抵消。', '外圆环的 z⁻¹ 系数 = 0'],
        ['联系围道积分', '每个区域内取逆时针圆，z⁻¹ 的系数等于圆内留数和。半径跨过 1、2 时，分别加上 −1、+1。求原点的留数时必须使用包含其穿孔邻域的展开。', 'Res(f, 0) = 0']
      ]
    },
    {
      id: 'pole-cancellation',
      subject: 'residue',
      title: '先约去零点，再算高阶极点',
      keywords: '高阶 极点 消零 三阶 泰勒 正弦 余弦 tan',
      question: '判断 f(z)=(1−cos z)/(z⁴ sin z) 在 0 处的极点阶数并求留数。',
      hint: '分子和分母都有零点。可先用半角公式化简 (1−cos z)/sin z。',
      steps: [
        ['约去公共零点', '在 0 的穿孔邻域内，使用 1−cos z=2sin²(z/2) 与 sin z=2sin(z/2)cos(z/2)。', 'f(z) = tan(z/2)/z⁴'],
        ['用最低次幂确定阶数', 'tan(z/2) 从 z/2 起步，除以 z⁴ 后，最负的幂是 z⁻³。直接按分母的零点阶数会高估极点阶数。', 'z=0 是三阶极点，首项为 1/(2z³)'],
        ['提取目标系数', '用 sin w = w−w³/6+⋯ 和 1/cos w = 1+w²/2+⋯ 相乘，得到 tan w = w+w³/3+⋯。令 w=z/2 并除以 z⁴。', 'f(z) = 1/(2z³) + 1/(24z) + O(z)，Res(f, 0)=1/24']
      ]
    },
    {
      id: 'essential-infinity',
      subject: 'residue',
      title: '无穷远本质奇点也有留数',
      keywords: '无穷远 无穷 本质奇点 e^z 变换 负号 infinity',
      question: '设 f(z)=z·(eᶻ+e^(1/z))，求 Res(f, ∞) 并与有限留数核对。',
      hint: '在外圆环中收集 z⁻¹ 项。z·eᶻ 只给出正幂。',
      steps: [
        ['确认无穷远的性质', '令 w=1/z。f(1/w)=e^(1/w)/w+eʷ/w，其中第一项有无穷多个负幂，第二项的负幂只有 w⁻¹，所以 w=0 是孤立本质奇点。', '无穷远是孤立本质奇点'],
        ['求外圆环的系数', 'z·eᶻ 不含负幂。z·e^(1/z) 的展开从 z+1+1/(2z)+⋯ 开始。无穷远留数是外圆环 z⁻¹ 系数的相反数。', 'Res(f, ∞) = −1/2'],
        ['与有限点核对', '有限平面只有 0 处的孤立奇点，用同一展开可得原点留数 1/2。沿大圆的积分一方面等于有限留数和乘 2πi，另一方面等于无穷远留数乘 −2πi。', 'Res(f, 0) + Res(f, ∞) = 1/2−1/2 = 0']
      ]
    },
    {
      id: 'argument-principle',
      subject: 'counting',
      title: '辐角原理与带重数计数',
      keywords: '辐角原理 幅角原理 argument principle 重数 零点 极点 对数导数',
      question: '令 f(z)=(z²+1)²/[z(z−2)]，计算 ∮_{|z|=3/2} f′(z)/f(z) dz，圆取逆时针方向。',
      hint: '在 m 重零点附近写 f(z)=(z−z₀)ᵐ·g(z)，再看 f′/f 的留数。',
      steps: [
        ['建立对数导数的留数规则', '局部写成 f=(z−z₀)ᵐg，g 在该点解析且非零。零点取 m>0，极点取 m<0。对数导数分解为两个部分，第二部分在该点解析。', 'f′/f = m/(z−z₀)+g′/g，Res(f′/f,z₀)=m'],
        ['计算边界内的重数', '单位距离上的 ±i 都是二重零点。原点是一个一阶极点，另一个一阶极点在 z=2，位于半径 3/2 的圆外。圆周上没有零点或极点。', 'N = 2+2 = 4，P = 1'],
        ['解读结果', '把对数导数的留数加总，得到 N−P。也可理解为 f 沿圆周行走时，像曲线绕原点的绕数。', '∮ f′(z)/f(z) dz = 2πi(4−1) = 6πi']
      ]
    },
    {
      id: 'rouche-polynomial',
      subject: 'counting',
      title: '鲁歇定理数单位圆内的根',
      keywords: '鲁歇 儒歇 鲁切 Rouche Rouché 多项式 计数 同伦 绕数',
      question: '不解方程，判断 P(z)=z⁵+3z+1 在 |z|<1 内有几个零点。',
      hint: '在圆周上比较主导项 3z 和其余两项的模。',
      steps: [
        ['找到严格占优的项', '在 |z|=1 上，|3z|=3，而 |z⁵+1|≤2。严格不等式也保证 P 在圆周上没有零点。', '|z⁵+1| < |3z|'],
        ['应用鲁歇定理', '两项在闭圆盘邻域都解析。由圈上严格不等式，3z 与 3z+(z⁵+1) 在单位圆内的零点总重数相同。', 'P(z) 在 |z|<1 内恰有一个零点（计重数）'],
        ['用辐角原理理解', '让 3z+t(z⁵+1) 从 t=0 连续变化到 t=1。对任何 t∈[0,1]，它在圆周上都不会变成零，因此像曲线绕原点的整数绕数保持为 1。', '四个其余零点在单位圆外（计重数）']
      ]
    },
    {
      id: 'cotangent-series',
      subject: 'counting',
      title: '用余切的极点求双边级数',
      keywords: '级数 余切 cot coth 整数 求和 正方形 离散',
      question: '对 a>0，求 ∑_{n∈ℤ} 1/(n²+a²)。',
      hint: 'π cot(πz) 在每个整数处都有留数 1，可用它抽出级数的各项。',
      steps: [
        ['构造抽样函数', '设 F(z)=π cot(πz)/(z²+a²)。在 n∈ℤ 处，π cot(πz) 的首项是 1/(z−n)，而分母非零。', 'Res(F,n) = 1/(n²+a²)'],
        ['计算额外的两个留数', '分母在 ±ia 处有简单零点。由 cot(iπa)=−i coth(πa) 和 cot 的奇性，两处留数相等。', 'Res(F,ia) = Res(F,−ia) = −π coth(πa)/(2a)'],
        ['让正方形边界远离整数', '取边界 Re z=±R 或 Im z=±R，其中 R=N+1/2>a。竖边上 |cot(πz)|=|tanh(π·Im z)|≤1，横边上 |cot(πz)|≤coth(πR)≤coth(π/2)。', '边长总和 8R，且边界上 |z²+a²|≥R²−a²'],
        ['整圈积分趋零', '用上一步的统一模上界乘周长，整圈积分为 O(1/R)。留数定理把它除以 2πi 后化为 −N 到 N 的部分和，加上两个非整数留数。', '∑_{n=−N}^{N} 1/(n²+a²) − π coth(πa)/a → 0'],
        ['取极限', '原级数绝对收敛。若只要正整数项，从双边级数减去 n=0 项 1/a² 并除以 2。', '∑_{n∈ℤ} 1/(n²+a²) = π coth(πa)/a']
      ]
    }
  ];

  mount.innerHTML = `
    <div class="section-wrap">
      <div class="section-heading">
        <h2 id="advanced-examples-title">进阶<span class="underline-orange">分步例题</span></h2>
        <p>练习选围道、估计弧段和计算重数。搜索你想练的方法，再逐步核对推导。</p>
      </div>
      <div class="worked-filters">
        <label>搜索例题
          <input id="worked-query" type="search" placeholder="如 主值、无穷远、Rouché" autocomplete="off">
        </label>
        <label>主题
          <select id="worked-subject">
            <option value="">全部主题</option>
          </select>
        </label>
        <p id="worked-count" role="status" aria-atomic="true"></p>
      </div>
      <div class="worked-layout">
        <nav class="worked-rail" aria-label="例题列表">
          <ul id="worked-list"></ul>
        </nav>
        <div id="worked-detail"></div>
      </div>
    </div>
  `;

  const search = mount.querySelector('#worked-query');
  const subject = mount.querySelector('#worked-subject');
  const count = mount.querySelector('#worked-count');
  const list = mount.querySelector('#worked-list');
  const rail = mount.querySelector('.worked-rail');
  const detail = mount.querySelector('#worked-detail');
  const revealedById = new Map();
  let currentId;
  let displayedId;

  const normalize = (value) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const searchIndex = new Map(workedExamples.map((example) => [
    example.id,
    normalize([example.title, subjects[example.subject], example.keywords, example.question].join(' '))
  ]));

  Object.entries(subjects).forEach(([value, name]) => {
    subject.add(new Option(name, value));
  });

  function writeMath(element, text) {
    const parts = text.split(/([_^]\{[^}]+\})/u);
    parts.forEach((part, index) => {
      if (index % 2 === 0) {
        element.append(part);
        return;
      }
      const script = document.createElement(part[0] === '_' ? 'sub' : 'sup');
      script.textContent = part.slice(2, -1);
      element.append(script);
    });
  }

  function renderExample(example) {
    displayedId = example?.id;
    detail.replaceChildren();

    if (!example) {
      const empty = document.createElement('p');
      empty.className = 'worked-empty';
      empty.textContent = '没有匹配的例题。试试缩短关键词，或选择全部主题。';
      detail.append(empty);
      return;
    }

    const article = document.createElement('article');
    article.id = `worked-${example.id}`;
    article.className = 'worked-card';
    article.setAttribute('aria-labelledby', 'worked-title');
    article.innerHTML = `
      <div class="worked-category"></div>
      <h3 id="worked-title" tabindex="-1"></h3>
      <p class="worked-question"></p>
      <details class="worked-hint"><summary>看提示</summary><p></p></details>
      <div class="worked-actions">
        <button type="button" class="button button-dark worked-next" aria-controls="worked-steps">揭晓下一步</button>
        <button type="button" class="worked-toggle" aria-controls="worked-steps"></button>
        <span class="worked-progress" role="status" aria-atomic="true"></span>
      </div>
      <ol class="worked-steps" id="worked-steps"></ol>
    `;

    article.querySelector('.worked-category').textContent = subjects[example.subject];
    article.querySelector('#worked-title').textContent = example.title;
    writeMath(article.querySelector('.worked-question'), example.question);
    article.querySelector('.worked-hint p').textContent = example.hint;

    const stepList = article.querySelector('.worked-steps');
    const stepItems = example.steps.map(([title, explanation, formula]) => {
      const item = document.createElement('li');
      const heading = document.createElement('h4');
      const body = document.createElement('p');
      const equation = document.createElement('p');
      heading.textContent = title;
      writeMath(body, explanation);
      equation.className = 'worked-equation';
      writeMath(equation, formula);
      item.append(heading, body, equation);
      return item;
    });
    stepList.append(...stepItems);
    const next = article.querySelector('.worked-next');
    const toggle = article.querySelector('.worked-toggle');
    const progress = article.querySelector('.worked-progress');

    function showSteps(revealed) {
      revealedById.set(example.id, revealed);
      stepList.hidden = revealed === 0;
      stepItems.forEach((item, index) => {
        item.hidden = index >= revealed;
      });
      const complete = revealed === stepItems.length;
      next.setAttribute('aria-disabled', String(complete));
      next.textContent = complete ? '已展示全部' : '揭晓下一步';
      toggle.textContent = complete ? '收起步骤' : '展开全部';
      progress.textContent = `已揭晓 ${revealed} / ${stepItems.length} 步`;
    }

    next.addEventListener('click', () => {
      const revealed = revealedById.get(example.id);
      if (revealed < stepItems.length) showSteps(revealed + 1);
    });
    toggle.addEventListener('click', () => {
      const complete = revealedById.get(example.id) === stepItems.length;
      showSteps(complete ? 0 : stepItems.length);
    });

    showSteps(revealedById.get(example.id) ?? 0);
    detail.append(article);
  }

  function filterExamples() {
    const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const matches = workedExamples.filter((example) =>
      (!subject.value || example.subject === subject.value) &&
      terms.every((term) => searchIndex.get(example.id).includes(term))
    );
    const selection = matches.find(({ id }) => id === currentId) ?? matches[0];
    currentId = selection?.id;
    count.textContent = `共 ${matches.length} 道例题`;
    rail.hidden = matches.length === 0;
    list.replaceChildren(...matches.map((example) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-current', String(example.id === currentId));
      button.textContent = example.title;
      button.addEventListener('click', () => {
        currentId = example.id;
        [...list.querySelectorAll('button')].forEach((option) => {
          option.setAttribute('aria-current', String(option === button));
        });
        if (displayedId !== currentId) renderExample(example);
        detail.querySelector('h3').focus();
      });
      item.append(button);
      return item;
    }));
    if (displayedId !== currentId || !selection) renderExample(selection);
  }

  function followExampleLink() {
    const hash = window.location.hash;
    const linked = workedExamples.find(({ id }) => hash === `#worked-${id}`);
    if (!linked) return false;
    currentId = linked.id;
    search.value = '';
    subject.value = '';
    filterExamples();
    document.getElementById(`worked-${currentId}`).scrollIntoView();
    return true;
  }

  search.addEventListener('input', filterExamples);
  subject.addEventListener('change', filterExamples);
  window.addEventListener('hashchange', followExampleLink);
  if (!followExampleLink()) filterExamples();
})();
