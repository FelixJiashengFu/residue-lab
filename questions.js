export const topics = {
  local: '局部留数',
  contour: '围道与辐角',
  infinity: '无穷远点',
  integral: '实积分与主值'
};
export const levels = {
  basic: '基础',
  intermediate: '进阶',
  challenge: '挑战'
};

const tex = String.raw;
export const questions = [
  {
    id: 'simple-complex', topic: 'local', level: 'basic',
    title: '简单极点的复数留数',
    prompt: tex`设 \(f(z)=\frac{z+3}{z^2+4}\)。求 \(\operatorname{Res}(f,2i)\)。`,
    labels: ['实部', '虚部'], answer: [1 / 2, -3 / 4], display: tex`\(\frac12-\frac34 i\)`,
    hints: [tex`分母在 \(2i\) 处是简单零点。`, tex`把 \(\frac{3+2i}{4i}\) 写成实部加虚部的形式。`],
    steps: [
      tex`分母 \(h(z)=z^2+4\)，因此 \(h'(2i)=4i\)。`,
      tex`分子在极点处取值 \(g(2i)=3+2i\)。`,
      tex`\[\frac{g(2i)}{h'(2i)}=\frac12+\frac{3}{4i}=\frac12-\frac34i.\]`
    ]
  },
  {
    feedback: ['', tex`\(\frac12\) 是补上的函数值，对应常数项。看一次负幂。`, '分子在原点也有二阶零点。先约分再判阶。', '留数判断正确。分子从二次项开始，检查还有没有负幂。'],
    id: 'remove-cosine', topic: 'local', level: 'basic',
    title: '先辨认奇点类型',
    prompt: tex`\(f(z)=\frac{1-\cos z}{z^2}\) 在 \(z=0\) 处的类型和留数是什么？`,
    options: [tex`可去奇点，留数为 \(0\)`, tex`可去奇点，留数为 \(\frac12\)`, tex`二阶极点，留数为 \(\frac12\)`, tex`二阶极点，留数为 \(0\)`], answer: 0,
    hints: [tex`先写出 \(\cos z\) 的常数项与二次项。`, tex`留数取 \(z^{-1}\) 项的系数。`],
    steps: [
      tex`\(1-\cos z=\frac{z^2}{2}-\frac{z^4}{24}+\cdots\)。`,
      tex`除以 \(z^2\) 得 \(\frac12-\frac{z^2}{24}+\cdots\)，极限存在，可补定义 \(f(0)=\frac12\)。`,
      tex`展开中没有 \(z^{-1}\) 项，留数为 \(0\)。`
    ]
  },
  {
    id: 'double-product', topic: 'local', level: 'intermediate',
    title: '二阶极点与乘积求导',
    prompt: tex`设 \(f(z)=\frac{e^z}{z^2(z-2)}\)。求 \(\operatorname{Res}(f,0)\)。`,
    labels: ['留数'], answer: [-3 / 4], display: tex`\(-\frac34\)`,
    hints: [tex`乘回 \(z^2\) 后再求导。`, tex`\(\frac{\mathrm d}{\mathrm dz}(z-2)^{-1}=-(z-2)^{-2}\)。`],
    steps: [
      tex`\(\phi(z)=z^2f(z)=\frac{e^z}{z-2}\) 在 \(0\) 附近解析。`,
      tex`\(\phi'(z)=\frac{e^z}{z-2}-\frac{e^z}{(z-2)^2}\)。`,
      tex`\[\operatorname{Res}(f,0)=\phi'(0)=-\frac12-\frac14=-\frac34.\]`
    ]
  },
  {
    id: 'sine-order', topic: 'local', level: 'intermediate',
    title: '分子零点抵消分母',
    prompt: tex`设 \(f(z)=\frac{\sin z}{z^4}\)。输入 \(z=0\) 处的极点阶数和留数。`,
    labels: ['极点阶数', '留数'], answer: [3, -1 / 6], display: tex`三阶极点，留数 \(-\frac16\)`,
    hints: [tex`展开 \(\sin z\) 至三次项。`, tex`阶数由最低次幂决定，留数由 \(-1\) 次幂的系数决定。`],
    steps: [
      tex`\(\sin z=z-\frac{z^3}{6}+O(z^5)\)。`,
      tex`除以 \(z^4\) 得 \(z^{-3}-\frac16z^{-1}+O(z)\)。`,
      tex`最低幂是 \(-3\)，因此是三阶极点，\(z^{-1}\) 的系数是 \(-\frac16\)。`
    ]
  },
  {
    id: 'shift-series', topic: 'local', level: 'intermediate',
    title: '在偏移点展开分子',
    prompt: tex`设 \(f(z)=\frac{z^2+3z+3}{(z+1)^3}\)。求 \(\operatorname{Res}(f,-1)\)。`,
    labels: ['留数'], answer: [1], display: tex`\(1\)`,
    hints: [tex`用 \(w=z+1\) 把奇点平移到原点。`, tex`分母是 \(w^3\)，所以分子的二次项会贡献 \(w^{-1}\)。`],
    steps: [
      tex`代入 \(z=w-1\)，分子化为 \(w^2+w+1\)。`,
      tex`除以 \(w^3\) 得 \(w^{-1}+w^{-2}+w^{-3}\)。`,
      tex`\(w^{-1}\) 的系数是 \(1\)。`
    ]
  },
  {
    id: 'essential-product', topic: 'local', level: 'challenge',
    title: '本质奇点的系数卷积',
    prompt: tex`设 \(f(z)=\frac{e^{2/z}}{1+z}\)。求 \(\operatorname{Res}(f,0)\)。`,
    labels: ['留数'], answer: [1 - Math.exp(-2)], display: tex`\(1-e^{-2}\approx 0.8647\)`,
    hints: [
      tex`在 \(0<|z|<1\) 内把指数展开与几何级数相乘。`,
      tex`指数级数的 \(z^{-n}\) 项与几何级数的 \(z^{n-1}\) 项相乘，其中 \(n\ge 1\)。`
    ],
    steps: [
      tex`\[\begin{aligned}e^{2/z}&=\sum_{n=0}^{\infty}\frac{2^n}{n!}z^{-n},\\\frac{1}{1+z}&=\sum_{k=0}^{\infty}(-1)^k z^k.\end{aligned}\]两级数在任意固定半径 \(0<r<1\) 的圆周上绝对一致收敛。`,
      tex`\(k=n-1\) 时两项相乘给出 \(z^{-1}\)，故其系数为 \(\sum_{n=1}^{\infty}(-1)^{n-1}\frac{2^n}{n!}\)。`,
      tex`用 \(e^{-2}=\sum_{n=0}^{\infty}\frac{(-2)^n}{n!}\) 得到留数 \(1-e^{-2}\)。`
    ]
  },
  {
    id: 'fourth-order', topic: 'local', level: 'challenge',
    title: '四阶极点的阶乘',
    prompt: tex`设 \(f(z)=\frac{\cos z}{(z-1)^4}\)。求 \(\operatorname{Res}(f,1)\)，角度以弧度计。`,
    labels: ['留数'], answer: [Math.sin(1) / 6], display: tex`\(\frac{\sin 1}{6}\approx 0.1402\)`,
    hints: [tex`乘回 \((z-1)^4\) 后，在 \(z=1\) 处用泰勒系数。`, tex`\(\cos z\) 的三阶导数是 \(\sin z\)。`],
    steps: [
      tex`乘回四次因子后，\(\phi(z)=\cos z\)。`,
      tex`\(\phi\) 的三次泰勒项除以 \((z-1)^4\) 后给出一次负幂。`,
      tex`\(\operatorname{Res}(f,1)=\frac{\phi'''(1)}{3!}=\frac{\sin 1}{6}\)。`
    ]
  },
  {
    id: 'clockwise-circle', topic: 'contour', level: 'basic',
    title: '顺时针与圈外极点',
    prompt: tex`\(C\) 是顺时针的圆周 \(|z|=2\)。求 \[\frac{1}{2\pi i}\oint_C\frac{z+1}{z(z-3)}\,\mathrm dz.\]`,
    labels: ['归一化积分'], answer: [1 / 3], display: tex`\(\frac13\)`,
    hints: [tex`\(|z|=2\) 只包围 \(0\)。`, tex`顺时针使该点的绕数等于 \(-1\)。`],
    steps: [
      tex`\(0\) 在圈内，\(3\) 在圈外。`,
      tex`\(z=0\) 的留数为 \(\frac{0+1}{0-3}=-\frac13\)。`,
      tex`乘绕数 \(-1\) 后，归一化积分为 \(\frac13\)。`
    ]
  },
  {
    feedback: ['先检查模长是否严格小于半径。', '取一半需要另行规定主值与走法，普通积分没有这条规则。', '极点到圆心的距离恰好等于半径，不能当作圈外点。', ''],
    id: 'on-contour', topic: 'contour', level: 'basic',
    title: '奇点落在路径上',
    prompt: tex`沿逆时针圆 \(|z|=\sqrt{2}\) 积分 \(\frac{1}{z-(1+i)}\)。普通围道积分如何判定？`,
    options: [tex`等于 \(2\pi i\)`, tex`等于 \(\pi i\)`, tex`等于 \(0\)`, '简单极点在路径上，普通围道积分不存在'], answer: 3,
    hints: [tex`计算 \(|1+i|\)。`, '如果另行定义主值，必须把极限过程写出来。'],
    steps: [
      tex`\(|1+i|=\sqrt{2}\)，极点恰好位于路径上。`,
      tex`靠近极点时，被积函数含非零的 \(\frac{1}{t-t_0}\) 型项，两侧反常积分分别发散。`,
      '留数定理要求路径避开极点。'
    ]
  },
  {
    id: 'annulus-boundary', topic: 'contour', level: 'intermediate',
    title: '环域的正向边界',
    prompt: tex`\(C\) 由逆时针圆 \(|z|=3\) 和顺时针圆 \(|z|=\frac32\) 组成。求 \[\frac{1}{2\pi i}\oint_C\frac{\mathrm dz}{z(z-2)}.\]`,
    labels: ['归一化积分'], answer: [1 / 2], display: tex`\(\frac12\)`,
    hints: ['两个圆的积分相加，也可以先把每个点的绕数相加。', tex`\(0\) 被两条曲线以相反方向各围一次。`],
    steps: [
      tex`在 \(0\) 处的净绕数为 \(1-1=0\)。`,
      tex`在 \(2\) 处的净绕数为 \(1-0=1\)，留数为 \(\frac12\)。`,
      tex`归一化积分为 \(0\cdot\bigl(-\frac12\bigr)+1\cdot\frac12=\frac12\)。`
    ]
  },
  {
    id: 'winding-complex', topic: 'contour', level: 'intermediate',
    title: '复留数的加权和',
    prompt: tex`设 \(C\) 在 \(i\) 处的绕数为 \(2\)，在 \(-i\) 处为 \(-1\)。求 \[\frac{1}{2\pi i}\oint_C\frac{z+2}{z^2+1}\,\mathrm dz.\]`,
    labels: ['实部', '虚部'], answer: [1 / 2, -3], display: tex`\(\frac12-3i\)`,
    hints: [tex`分别在 \(i\) 和 \(-i\) 处使用 \(g/h'\)。`, '负的绕数要乘在整个复留数上。'],
    steps: [
      tex`\(\operatorname{Res}(f,i)=\frac{i+2}{2i}=\frac12-i\)。`,
      tex`\(\operatorname{Res}(f,-i)=\frac{-i+2}{-2i}=\frac12+i\)。`,
      tex`归一化积分为 \[2\Bigl(\frac12-i\Bigr)-\Bigl(\frac12+i\Bigr)=\frac12-3i.\]`
    ]
  },
  {
    feedback: ['第二条圆周穿过极点，普通积分不存在。', '放大时跨过了一个非零留数的极点。', '', '大圆额外围住了另一个留数非零的极点。'],
    id: 'outside-singularity', topic: 'contour', level: 'intermediate',
    title: '解析间隙允许变形',
    prompt: tex`同取逆时针方向。以下哪一组圆周对 \(f(z)=\frac{1}{z(z-2)}\) 的积分相等？`,
    options: [tex`\(|z|=1\) 与 \(|z|=2\)`, tex`\(|z|=1\) 与 \(|z|=3\)`, tex`\(|z|=1\) 与 \(|z|=\frac32\)`, tex`\(|z|=\frac32\) 与 \(|z|=3\)`], answer: 2,
    hints: ['检查圆周是否经过极点。', '再检查从一个半径变到另一个时是否越过极点。'],
    steps: [
      tex`半径为 \(2\) 的圆经过 \(z=2\)，普通积分不存在。`,
      tex`半径为 \(1\) 和 \(\frac32\) 的两圆之间没有极点，且只围住 \(z=0\)。`,
      tex`半径为 \(3\) 的圆多围住一个留数为 \(\frac12\) 的极点，积分变化 \(\pi i\)。`
    ]
  },
  {
    id: 'argument-principle', topic: 'contour', level: 'challenge',
    title: '辐角原理与重数',
    prompt: tex`设 \(F(z)=\frac{(z-1)^2(z-3)}{(z+\frac12)^3}\)，\(C\) 为逆时针圆周 \(|z|=2\)。求 \[\frac{1}{2\pi i}\oint_C\frac{F'(z)}{F(z)}\,\mathrm dz.\]`,
    labels: ['整数'], answer: [-1], display: tex`\(-1\)`,
    hints: [
      tex`\(F'/F\) 在零点的留数是正重数，在极点处是负阶数。`,
      tex`\(z=1\) 和 \(z=-\frac12\) 在圆内，\(z=3\) 在圆外。`
    ],
    steps: [
      tex`\[\frac{F'(z)}{F(z)}=\frac{2}{z-1}+\frac{1}{z-3}-\frac{3}{z+\frac12}.\]`,
      tex`边界无零极点，圆内两留数分别为 \(2\) 和 \(-3\)。`,
      tex`归一化积分为 \(Z-P=2-3=-1\)。`
    ]
  },
  {
    id: 'rouche-count', topic: 'contour', level: 'challenge',
    title: '鲁歇定理与零点个数',
    prompt: tex`多项式 \(p(z)=z^5+3z+1\) 在 \(|z|<1\) 内有几个零点？按重数计。`,
    labels: ['零点个数'], answer: [1], display: tex`\(1\)`,
    hints: [tex`在 \(|z|=1\) 上比较 \(|3z|\) 和 \(|z^5+1|\)。`, '鲁歇定理要求严格不等式。'],
    steps: [
      tex`在边界上，\[|z^5+1|\le |z|^5+1=2<3=|3z|.\]`,
      tex`鲁歇定理保证 \(p(z)\) 和 \(3z\) 在单位圆内的零点数（计重数）相同。`,
      tex`\(3z\) 只有 \(z=0\) 处的一个一阶零点，因此答案是 \(1\)。`
    ]
  },
  {
    id: 'infinity-leading', topic: 'infinity', level: 'basic',
    title: '无穷远留数的负号',
    prompt: tex`设 \(f(z)=\frac{3z+5}{z^2+4}\)。求 \(\operatorname{Res}(f,\infty)\)。`,
    labels: ['留数'], answer: [-3], display: tex`\(-3\)`,
    hints: [tex`把分子分母同除以 \(z^2\)。`, tex`无穷远留数是 \(z^{-1}\) 系数的相反数。`],
    steps: [
      tex`\(f(z)=\frac{3z^{-1}+5z^{-2}}{1+4z^{-2}}\)。`,
      tex`分母倒数的常数项为 \(1\)，其余项从 \(z^{-2}\) 起，故 \(z^{-1}\) 的系数为 \(3\)。`,
      tex`\(\operatorname{Res}(f,\infty)=-3\)。`
    ]
  },
  {
    feedback: ['', '代换后，分母中的三次幂与分子中的一次幂相差几次？', '比较分子与分母的次数，函数在远处衰减。', '这个有理函数在无穷远处的展开不会有无穷多个负幂。'],
    id: 'infinity-zero', topic: 'infinity', level: 'basic',
    title: '无穷远点的函数类型',
    prompt: tex`设 \(f(z)=\frac{z}{(z-1)^3}\)。在无穷远点补全 \(f\) 后，该点是什么类型？`,
    options: ['二阶零点', '一阶零点', '二阶极点', '本质奇点'], answer: 0,
    hints: [tex`用 \(w=1/z\) 判断 \(f(1/w)\) 在 \(w=0\) 的类型。`, tex`先化简 \(\frac{1/w}{(1/w-1)^3}\)。`],
    steps: [
      tex`\(f(1/w)=\frac{w^2}{(1-w)^3}\)。`,
      tex`分母在 \(w=0\) 处取值 \(1\)，函数解析延拓为零。`,
      tex`\(w^2\) 的系数非零，因此是二阶零点。`
    ]
  },
  {
    id: 'infinity-growing', topic: 'infinity', level: 'intermediate',
    title: '含增长项的无穷远展开',
    prompt: tex`设 \(f(z)=\frac{z^3}{(z-1)^2}\)。求 \(\operatorname{Res}(f,\infty)\)。`,
    labels: ['留数'], answer: [-3], display: tex`\(-3\)`,
    hints: [tex`把 \(f(z)\) 写成 \(z(1-z^{-1})^{-2}\)。`, tex`用 \(1+2w+3w^2+\cdots\) 展开 \((1-w)^{-2}\)。`],
    steps: [
      tex`在 \(|z|>1\) 上，\(f(z)=z(1+2z^{-1}+3z^{-2}+\cdots)\)。`,
      tex`因而 \(f(z)=z+2+3z^{-1}+\cdots\)，\(z^{-1}\) 的系数为 \(3\)。`,
      tex`取负号得无穷远留数 \(-3\)。`
    ]
  },
  {
    id: 'infinity-parameter', topic: 'infinity', level: 'intermediate',
    title: '根据留数反推参数',
    prompt: tex`若 \(f(z)=\frac{z^3+az}{z^2+1}\) 满足 \(\operatorname{Res}(f,\infty)=2\)，求实参数 \(a\)。`,
    labels: [tex`参数 \(a\)`], answer: [-1], display: tex`\(-1\)`,
    hints: [tex`把 \(f(z)\) 拆成一个多项式加一个真分式。`, tex`先从分子减去 \(z(z^2+1)\)。`],
    steps: [
      tex`多项式除法给出 \(f(z)=z+\frac{(a-1)z}{z^2+1}\)。`,
      tex`\(z^{-1}\) 的系数是 \(a-1\)，故无穷远留数是 \(1-a\)。`,
      tex`解 \(1-a=2\) 得 \(a=-1\)。`
    ]
  },
  {
    id: 'infinity-essential-inside', topic: 'infinity', level: 'intermediate',
    title: '有限本质奇点仍参与求和',
    prompt: tex`设 \(f(z)=\frac{e^{1/z}}{z-2}\)。已知 \(\operatorname{Res}(f,2)=\sqrt e\)。用无穷远留数反推 \(\operatorname{Res}(f,0)\)。`,
    labels: ['留数'], answer: [1 - Math.sqrt(Math.E)], display: tex`\(1-\sqrt e\approx -0.6487\)`,
    hints: [tex`当 \(z\) 趋于无穷时，先找 \(f(z)\) 的 \(z^{-1}\) 项。`, tex`本题有限奇点只有 \(0\) 和 \(2\)。`],
    steps: [
      tex`在无穷远处，\(e^{1/z}=1+O(z^{-1})\)，而 \(\frac{1}{z-2}=z^{-1}+O(z^{-2})\)。`,
      tex`\(\operatorname{Res}(f,\infty)=-1\)。所有有限孤立奇点的留数和为 \(1\)。`,
      tex`从 \(1\) 中扣除 \(z=2\) 的留数 \(\sqrt e\)，得到 \(1-\sqrt e\)。`
    ]
  },
  {
    id: 'infinity-essential', topic: 'infinity', level: 'challenge',
    title: '无穷远本质奇点的留数',
    prompt: tex`设 \(f(z)=\frac{e^z}{z^2}\)。求 \(\operatorname{Res}(f,\infty)\)。`,
    labels: ['留数'], answer: [-1], display: tex`\(-1\)`,
    hints: [tex`\(\infty\) 是孤立本质奇点，仍可读出局部洛朗系数。`, tex`先展开 \(e^z\)，除以 \(z^2\) 后找 \(z^{-1}\) 项。`],
    steps: [
      tex`在 \(0<|z|<\infty\) 上成立 \[f(z)=z^{-2}+z^{-1}+\frac{1}{2!}+\frac{z}{3!}+\cdots.\]`,
      tex`因此 \(\infty\) 附近的 \(z^{-1}\) 系数为 \(1\)。等价地，\(-\frac{f(1/w)}{w^2}=-e^{1/w}\)。`,
      tex`\(\operatorname{Res}(f,\infty)=-1\)，与有限孤立奇点 \(0\) 的留数相反。`
    ]
  },
  {
    feedback: ['要先有完整的外圆环，才能谈展开与主项。', '无限多个极点的留数不能直接套用有限求和公式。', '', '实轴上的正切函数也有极点，周期性不等于有界性。'],
    id: 'infinity-accumulation', topic: 'infinity', level: 'challenge',
    title: '识别累积到无穷远的极点',
    prompt: tex`怎样判断 \(f(z)=\tan z\) 在 \(\infty\) 处是否存在通常定义的留数？`,
    options: [
      tex`主项是常数，留数为 \(0\)`,
      tex`每个有限留数都是 \(-1\)，所以无穷远留数为 \(+\infty\)`,
      tex`有限极点向 \(\infty\) 累积，\(\infty\) 处没有定义通常留数所需的完整穿孔邻域`,
      tex`\(\tan z\) 在实轴上周期有界，\(\infty\) 是可去奇点`
    ], answer: 2,
    hints: [tex`找出 \(\cos z\) 的全部零点。`, tex`对任意大的 \(R\)，\(|z|>R\) 内是否仍然有极点？`],
    steps: [
      tex`\(\tan z\) 在 \(z=\frac{\pi}{2}+k\pi\)（\(k\in\mathbb Z\)）处有极点。`,
      tex`对每个 \(R\)，都有模长大于 \(R\) 的极点。`,
      tex`因此 \(\infty\) 不是孤立奇点，不能在一个完整的无穷远邻域写出所需的洛朗展开。`
    ]
  },
  {
    id: 'rational-real', topic: 'integral', level: 'basic',
    title: '半圆围道与缩放',
    prompt: tex`计算 \[\frac{1}{\pi}\int_{-\infty}^{\infty}\frac{\mathrm dx}{x^2+9}.\]`,
    labels: [tex`积分除以 \(\pi\)`], answer: [1 / 3], display: tex`\(\frac13\)`,
    hints: [tex`上半圆只围住 \(3i\)。`, tex`在 \(3i\) 的留数是 \(\frac{1}{6i}\)。`],
    steps: [
      tex`当 \(R>3\) 时，上半圆弧积分的模不超过 \(\frac{\pi R}{R^2-9}\)，随 \(R\to\infty\) 归零。`,
      tex`上半平面的唯一极点 \(3i\) 有留数 \(\frac{1}{6i}\)。`,
      tex`实积分等于 \(\frac{2\pi i}{6i}=\frac{\pi}{3}\)。`
    ]
  },
  {
    feedback: [tex`当 \(y>0\) 时，\(e^{3y}\) 会增长。`, '', '实轴从左向右，向上闭合是逆时针。再看指数在哪边衰减。', '半平面选对了。从最右端沿下方回到最左端，判断方向。'],
    id: 'fourier-closure', topic: 'integral', level: 'basic',
    title: '选择指数衰减的半平面',
    prompt: tex`用半圆闭合计算 \[\int_{-\infty}^{\infty}\frac{e^{-3ix}}{1+x^2}\,\mathrm dx.\]实轴从左向右走，应该怎么闭合？`,
    options: ['上半平面，逆时针', '下半平面，顺时针', '上半平面，顺时针', '下半平面，逆时针'], answer: 1,
    hints: [tex`令 \(z=x+iy\)，求 \(|e^{-3iz}|\)。`, tex`实轴段从 \(-R\) 走向 \(R\)，再沿弧回到 \(-R\)。`],
    steps: [
      tex`\(|e^{-3iz}|=e^{3y}\)，在 \(y\le 0\) 时不超过 \(1\)。`,
      tex`下半圆弧积分的模有上界 \(\frac{\pi R}{R^2-1}\)，随 \(R\to\infty\) 归零。`,
      tex`实轴从左到右走，下半圆闭合为顺时针，围道积分是 \(-2\pi i\) 乘圈内留数。`
    ]
  },
  {
    id: 'double-real', topic: 'integral', level: 'intermediate',
    title: '实积分里的二阶极点',
    prompt: tex`计算 \[\frac{1}{\pi}\int_{-\infty}^{\infty}\frac{\mathrm dx}{(x^2+4)^2}.\]`,
    labels: [tex`积分除以 \(\pi\)`], answer: [1 / 16], display: tex`\(\frac{1}{16}\)`,
    hints: [tex`上半平面的 \(2i\) 是二阶极点。`, tex`乘回 \((z-2i)^2\) 后只剩 \((z+2i)^{-2}\)。`],
    steps: [
      tex`在 \(|z|=R>2\) 上，\[\left|\frac{1}{(z^2+4)^2}\right|\le (R^2-4)^{-2}.\]弧长为 \(\pi R\)，因此弧段贡献趋零。`,
      tex`\(\operatorname{Res}(f,2i)=-\frac{2}{(4i)^3}=\frac{1}{32i}\)。`,
      tex`实积分等于 \(\frac{2\pi i}{32i}=\frac{\pi}{16}\)。`
    ]
  },
  {
    id: 'trig-unit-circle', topic: 'integral', level: 'intermediate',
    title: '三角积分的单位圆代换',
    prompt: tex`计算 \[\frac{1}{\pi}\int_0^{2\pi}\frac{\mathrm d\theta}{5+4\cos\theta}.\]`,
    labels: [tex`积分除以 \(\pi\)`], answer: [2 / 3], display: tex`\(\frac23\)`,
    hints: [tex`取 \(z=e^{i\theta}\)，于是 \(\cos\theta=\frac{z+z^{-1}}{2}\)。`, tex`二次分母在 \(z=-\frac12\) 与 \(z=-2\) 为零。`],
    steps: [
      tex`代入 \(\mathrm d\theta=\frac{\mathrm dz}{iz}\)，原积分为 \[\frac1i\oint_{|z|=1}\frac{\mathrm dz}{2z^2+5z+2}.\]`,
      tex`单位圆内只有 \(-\frac12\)，分母在该点的导数为 \(3\)。`,
      tex`原积分等于 \(\frac1i\cdot 2\pi i\cdot\frac13=\frac{2\pi}{3}\)。`
    ]
  },
  {
    id: 'quartic-real', topic: 'integral', level: 'intermediate',
    title: '四次分母与对称性',
    prompt: tex`计算 \[\frac{1}{\pi}\int_0^{\infty}\frac{\mathrm dx}{1+x^4}.\]`,
    labels: [tex`积分除以 \(\pi\)`], answer: [1 / (2 * Math.sqrt(2))], display: tex`\(\frac{1}{2\sqrt{2}}\approx 0.3536\)`,
    hints: [
      '被积函数为偶函数，先算整条实轴上的积分。',
      tex`上半平面的两根为 \(e^{i\pi/4}\) 和 \(e^{3i\pi/4}\)。在根 \(a\) 处 \(\frac{1}{4a^3}=-\frac{a}{4}\)。`
    ],
    steps: [
      tex`半圆弧上的积分的模不超过 \(\frac{\pi R}{R^4-1}\)，随 \(R\to\infty\) 归零。`,
      tex`上半平面两个极点的位置之和为 \(i\sqrt{2}\)，所以留数和是 \(-\frac{i\sqrt{2}}{4}\)。`,
      tex`整轴积分为 \(\frac{\pi}{\sqrt{2}}\)，取一半得 \(\frac{\pi}{2\sqrt{2}}\)。`
    ]
  },
  {
    id: 'principal-value', topic: 'integral', level: 'challenge',
    title: '实轴极点的凹口主值',
    prompt: tex`在 \(x=1\) 两侧对称挖去小区间。计算 \[\frac{1}{\pi}\operatorname{PV}\!\int_{-\infty}^{\infty}\frac{\mathrm dx}{(x-1)(x^2+1)}.\]`,
    labels: [tex`主值除以 \(\pi\)`], answer: [-1 / 2], display: tex`\(-\frac12\)`,
    hints: [tex`从实轴上方绕开 \(x=1\)，小弧从左端到右端。`, tex`小弧顺时针，极限是 \(-i\pi\operatorname{Res}(f,1)\)。`],
    steps: [
      tex`因为 \(\operatorname{Res}(f,1)=\frac12\)，凹口的小半圆积分趋于 \(-\frac{i\pi}{2}\)。上方大半圆积分随半径趋于无穷而归零。`,
      tex`闭合路径只围住 \(i\)。\[\operatorname{Res}(f,i)=\frac{1}{(i-1)2i}=\frac{-1+i}{4}.\]`,
      tex`设主值为 \(I\)，则 \[I-\frac{i\pi}{2}=2\pi i\,\frac{-1+i}{4}.\]化简得 \(I=-\frac{\pi}{2}\)。`
    ]
  },
  {
    id: 'keyhole-integral', topic: 'integral', level: 'challenge',
    title: '钥匙孔围道的分支因子',
    prompt: tex`在复平面取 \(0<\arg z<2\pi\) 的分支。计算 \[\frac{1}{\pi}\int_0^{\infty}\frac{x^{-2/3}}{1+x}\,\mathrm dx.\]`,
    labels: [tex`积分除以 \(\pi\)`], answer: [2 / Math.sqrt(3)], display: tex`\(\frac{2}{\sqrt{3}}\approx 1.1547\)`,
    hints: [tex`正实轴上侧的辐角趋于 \(0\)，下侧趋于 \(2\pi\)，且两段方向相反。`, tex`唯一极点是 \(-1\)，那里 \(\arg z=\pi\)。`],
    steps: [
      tex`设原积分为 \(I\)，两侧合计趋于 \((1-e^{-4\pi i/3})I\)。小圆与大圆积分分别为 \(O(\varepsilon^{1/3})\) 和 \(O(R^{-2/3})\)，均趋于零。`,
      tex`在 \(-1\) 的留数是 \(e^{-2\pi i/3}\)。留数定理给出 \[(1-e^{-4\pi i/3})I=2\pi i\,e^{-2\pi i/3}.\]`,
      tex`化简得 \(I=\frac{2\pi}{\sqrt{3}}\)。`
    ]
  },
  {
    id: 'read-coefficient', topic: 'local', level: 'basic', title: '从展开式读出两个数',
    prompt: tex`已知 \(f(z)=\frac{7}{z^3}-\frac{2}{z}+5+O(z)\)。求原点的极点阶数和留数。`,
    labels: ['极点阶数', '留数'], answer: [3, -2], display: tex`三阶极点，留数 \(-2\)`,
    hints: ['用最低次幂判断阶数。', tex`只取 \(z^{-1}\) 前面的数，保留符号。`],
    steps: [tex`最低幂为 \(-3\)，系数 \(7\ne0\)，所以是三阶极点。`,
      tex`缺少 \(z^{-2}\) 项不影响阶数。`, tex`一次负幂项是 \(-2z^{-1}\)，故留数为 \(-2\)。`]
  },
  {
    id: 'missing-term', topic: 'local', level: 'basic', title: '留数为零能否排除极点',
    prompt: tex`\(f(z)=\frac{1}{z^2}+3\) 在原点的性质是什么？`,
    options: ['可去奇点', tex`二阶极点，留数为 \(0\)`, tex`二阶极点，留数为 \(1\)`, '本质奇点'], answer: 1,
    feedback: ['即使留数为零，也可能有更低的负幂。', '', '最高阶负幂的系数未必是留数。', '只有有限个非零的负幂项。'],
    hints: ['式子本身就是洛朗展开。', tex`分别检查 \(z^{-2}\) 和 \(z^{-1}\) 的系数。`],
    steps: [tex`乘以 \(z^2\) 得 \(1+3z^2\)，原点处非零。`, '因此原点是二阶极点。', tex`没有 \(z^{-1}\) 项，留数为 \(0\)。`]
  },
  {
    id: 'cancel-first', topic: 'local', level: 'basic', title: '公因子改变极点的阶数',
    prompt: tex`求 \(\frac{z^2-1}{(z-1)^2}\) 在 \(z=1\) 处的极点阶数与留数。`,
    labels: ['极点阶数', '留数'], answer: [1, 2], display: tex`一阶极点，留数 \(2\)`,
    hints: ['分子可用平方差公式。', tex`约分后，乘回 \(z-1\) 再取极限。`],
    steps: [tex`在 \(z\ne1\) 时，\(f(z)=\frac{(z-1)(z+1)}{(z-1)^2}=\frac{z+1}{z-1}\)。`,
      tex`分子在 \(1\) 处为 \(2\ne0\)，实际是一阶极点。`, tex`\(\Res(f,1)=\lim_{z\to1}(z+1)=2\)。`]
  },
  {
    id: 'shift-exp', topic: 'local', level: 'intermediate', title: '三阶极点的泰勒系数',
    prompt: tex`求 \(f(z)=\frac{e^{2(z-1)}}{(z-1)^3}\) 在 \(1\) 处的留数。`,
    labels: ['留数'], answer: [2], display: tex`\(2\)`,
    hints: [tex`令 \(w=z-1\)。`, tex`分子二次项系数是二阶导数除以 \(2!\)。`],
    steps: [tex`\(e^{2w}=1+2w+\frac{4w^2}{2!}+O(w^3)\)。`, tex`除以 \(w^3\) 后，\(w^2\) 变为 \(w^{-1}\)。`, tex`留数是 \(4/2!=2\)。`]
  },
  {
    id: 'essential-shift', topic: 'local', level: 'challenge', title: '本质奇点的幂次平移',
    prompt: tex`求 \(z^2\sin(2/z)\) 在 \(0\) 处的留数。`,
    labels: ['留数'], answer: [-4/3], display: tex`\(-\frac43\)`,
    hints: [tex`乘上 \(z^2\) 后，原来哪一项会变成一次负幂？`, tex`在 \(\sin u\) 的展开中找三次项。`],
    steps: [tex`目标幂次满足 \(2-k=-1\)，故 \(k=3\)。`, tex`\(\sin u\) 的三次项是 \(-u^3/3!\)。`, tex`代入 \(u=2/z\) 并乘以 \(z^2\)，得到 \(-8/(6z)\)，留数为 \(-4/3\)。`]
  },
  {
    id: 'two-turns', topic: 'contour', level: 'basic', title: '两圈与方向',
    prompt: tex`从 \(z=1\) 出发，沿单位圆顺时针绕两次。求 \(\frac{1}{2\pi i}\oint_C \frac{3}{z}\,\mathrm dz\)。`,
    labels: ['归一化积分'], answer: [-6], display: tex`\(-6\)`,
    hints: ['每顺时针走完一圈，绕数减少一。', '归一化积分等于绕数乘留数。'],
    steps: [tex`唯一的极点是 \(0\)，留数为 \(3\)。`, tex`顺时针两圈给出绕数 \(-2\)。`, tex`归一化积分为 \((-2)\times3=-6\)。`]
  },
  {
    id: 'moving-center', topic: 'contour', level: 'basic', title: '圆心偏移后谁在圈内',
    prompt: tex`逆时针圆 \(|z-2|=3/2\) 内，\(f(z)=\frac1{z(z-3)}\) 的留数之和是多少？`,
    labels: ['留数和'], answer: [1/3], display: tex`\(\frac13\)`,
    hints: ['从圆心量距离。', tex`比较 \(|0-2|\)、\(|3-2|\) 与半径。`],
    steps: [tex`两点到 \(2\) 的距离分别是 \(2\) 和 \(1\)。`, tex`仅 \(z=3\) 在圈内。`, tex`乘回 \(z-3\) 得 \(1/z\)，代入 \(3\) 得 \(1/3\)。`]
  },
  {
    id: 'annulus-coefficient', topic: 'contour', level: 'intermediate', title: '圆环系数与中心留数',
    prompt: tex`\(f(z)=\frac1{(z-1)(z-2)}\)。在 \(1<|z|<2\) 内展开，填出 \(z^{-1}\) 系数和原点的局部留数。`,
    labels: ['圆环系数', '原点留数'], answer: [-1, 0], display: tex`\(-1,\ 0\)`,
    hints: ['中间圆环不包含原点的整个小穿孔邻域。', tex`半径 \(3/2\) 的圆只围住极点 \(1\)。`],
    steps: [tex`\(f=-1/(z-1)+1/(z-2)\)。`, tex`第一项展开为 \(-z^{-1}(1+z^{-1}+\cdots)\)，第二项只含非负幂。`,
      tex`中间环的系数为 \(-1\)。函数在 \(0\) 解析，局部留数为 \(0\)。`]
  },
  {
    id: 'real-result', topic: 'contour', level: 'intermediate', title: '虚留数给出实积分值',
    prompt: tex`圆 \(C:|z-i|=1\) 逆时针走一圈。求 \(\frac{1}{\pi}\oint_C\frac{\mathrm dz}{z^2+1}\)。`,
    labels: [tex`积分除以 \(\pi\)`], answer: [1], display: tex`\(1\)`,
    hints: [tex`\(-i\) 到圆心的距离为 \(2\)。`, tex`计算复数乘积 \(2i\cdot(1/(2i))\)。`],
    steps: [tex`圆只围住 \(i\)。`, tex`\(h'(i)=2i\)，所以留数为 \(1/(2i)=-i/2\)。`, tex`积分是 \(2\pi i/(2i)=\pi\)，除以 \(\pi\) 后得到 \(1\)。`]
  },
  {
    id: 'log-derivative', topic: 'contour', level: 'challenge', title: '从像曲线反推零点数',
    prompt: tex`\(F\) 在单位闭圆盘的邻域亚纯，边界上无零极点，盘内恰有一个二阶极点。沿逆时针边界，\(F(z)\) 的连续辐角净增 \(6\pi\)。盘内有几个零点（计重数）？`,
    labels: ['零点总重数'], answer: [5], display: tex`\(5\)`,
    hints: ['先把辐角变化换成圈数。', tex`用辐角原理求 \(N-P\) 后，再解出 \(N\)。`],
    steps: [tex`像曲线绕原点 \(6\pi/(2\pi)=3\) 圈。`, tex`辐角原理给出 \(N-P=3\)。`, tex`极点总阶数 \(P=2\)，因此 \(N=3+2=5\)。`]
  },
  {
    id: 'infinity-pair', topic: 'infinity', level: 'basic', title: '由两个有限留数配平',
    prompt: tex`有理函数只有两个有限极点，留数分别为 \(2-i\) 与 \(-3+4i\)。求无穷远留数。`,
    labels: ['实部', '虚部'], answer: [1,-3], display: tex`\(1-3i\)`,
    hints: ['实部、虚部分开求和。', '最后对整个复数取负号。'],
    steps: [tex`有限留数实部和为 \(2-3=-1\)，虚部和为 \(-1+4=3\)。`, tex`球面上总留数为 \(0\)。`, tex`无穷远留数是 \(-(-1+3i)=1-3i\)。`]
  },
  {
    id: 'polynomial-infinity', topic: 'infinity', level: 'basic', title: '无穷远极点也可能留数为零',
    prompt: tex`多项式 \(f(z)=z^3-z+1\) 在无穷远处的极点阶数和留数分别是多少？`,
    labels: ['极点阶数', '留数'], answer: [3,0], display: tex`三阶极点，留数 \(0\)`,
    hints: [tex`用 \(f(1/w)\) 判断类型。`, tex`留数看 \(f(1/w)\) 的 \(w^1\) 系数并取负号。`],
    steps: [tex`\(f(1/w)=w^{-3}-w^{-1}+1\)，最低幂是 \(-3\)。`,
      tex`留数来自 \(-f(1/w)/w^2\) 的一次负幂。`, tex`其中没有 \(w^{-1}\) 项，无穷远留数为 \(0\)。`]
  },
  {
    id: 'infinity-gap', topic: 'infinity', level: 'basic', title: '用次数差判断',
    prompt: tex`求 \(\Res\!\left(\frac{2z+7}{z^3-1},\infty\right)\)。`,
    labels: ['留数'], answer: [0], display: tex`\(0\)`,
    hints: ['分母的次数比分子高两次。', tex`在大圆外展开时，最大的幂次是 \(-2\)。`],
    steps: [tex`除以 \(z^3\) 得 \((2z^{-2}+7z^{-3})/(1-z^{-3})\)。`, tex`对 \(|z|>1\)，分母倒数为 \(1+z^{-3}+\cdots\)。`, tex`没有 \(z^{-1}\) 项，取负仍为 \(0\)。`]
  },
  {
    id: 'infinity-shift', topic: 'infinity', level: 'intermediate', title: '长除法留下的余数',
    prompt: tex`求 \(f(z)=\frac{z^2+1}{z-2}\) 在无穷远处的留数。`,
    labels: ['留数'], answer: [-5], display: tex`\(-5\)`,
    hints: ['先做多项式除法。', '也可以从唯一的有限极点反推。'],
    steps: [tex`\(z^2+1=(z-2)(z+2)+5\)。`, tex`\(f=z+2+\frac5{z-2}\)，外部展开的 \(z^{-1}\) 系数是 \(5\)。`, tex`取相反数得 \(-5\)，与 \(z=2\) 处留数配平。`]
  },
  {
    id: 'infinity-both', topic: 'infinity', level: 'challenge', title: '两端都有本质奇点',
    prompt: tex`求 \(z(e^z+e^{2/z})\) 在无穷远处的留数。`,
    labels: ['留数'], answer: [-2], display: tex`\(-2\)`,
    hints: ['分别处理两项。', tex`\(ze^z\) 没有负幂，找出另一项中指数为 \(-1\) 的项。`],
    steps: [tex`\(ze^z=z+z^2+\cdots\)。`, tex`\(ze^{2/z}=z+2+2z^{-1}+\cdots\)。`, tex`两展开在 \(0<|z|<\infty\) 有效。\(z^{-1}\) 的系数为 \(2\)，无穷远留数为 \(-2\)。`]
  },
  {
    id: 'arc-estimate', topic: 'integral', level: 'basic', title: '弧长乘最大模',
    prompt: tex`在半径 \(R>1\) 的上半圆弧上，用反三角不等式估计 \(\left|\int_{\rm arc}\frac{\mathrm dz}{1+z^2}\right|\)。哪个上界直接保证它趋于零？`,
    options: [tex`\(\frac{\pi R}{R^2+1}\)`, tex`\(\frac{\pi R}{R^2-1}\)`, tex`\(\frac{\pi R^2}{R^2-1}\)`, tex`\(\frac{1}{R^2-1}\)`], answer: 1,
    feedback: ['用分母模的下界去估计倒数。', '', '这个量不趋于零，检查曲线长度。', '还缺少弧长因子。'],
    hints: ['估模时先求分母模的下界。', tex`\(|1+z^2|\ge |z|^2-1\)，半圆长 \(\pi R\)。`],
    steps: [tex`\(|1+z^2|\ge R^2-1>0\)。`, tex`弧上函数模至多为 \(1/(R^2-1)\)。`, tex`乘上长度 \(\pi R\)，所得上界为 \(O(1/R)\)，趋于零。`]
  },
  {
    id: 'half-line', topic: 'integral', level: 'basic', title: '偶函数只取一半',
    prompt: tex`求 \(\frac1\pi\int_0^\infty\frac{\mathrm dx}{x^2+4}\)。`,
    labels: [tex`积分除以 \(\pi\)`], answer: [1/4], display: tex`\(\frac14\)`,
    hints: ['先算整条实轴，再利用偶性。', tex`上半平面只有极点 \(2i\)，留数为 \(1/(4i)\)。`],
    steps: [tex`对 \(R>2\)，大弧积分的模至多为 \(\pi R/(R^2-4)\to0\)。`, tex`实轴积分为 \(2\pi i/(4i)=\pi/2\)。`, tex`取一半，即 \(\pi/4\)，除以 \(\pi\) 得 \(1/4\)。`]
  },
  {
    id: 'small-arc', topic: 'integral', level: 'basic', title: '上方凹口的符号',
    prompt: tex`从 \(-\varepsilon\) 沿上半小圆到 \(+\varepsilon\)，求 \(\frac{1}{\pi i}\int_{\rm arc}\frac{2}{z}\,\mathrm dz\)。`,
    labels: ['归一化积分'], answer: [-2], display: tex`\(-2\)`,
    hints: ['想象笔尖从左向右越过原点上方。', tex`参数角从 \(\pi\) 减到 \(0\)。`],
    steps: [tex`取 \(z=\varepsilon e^{it}\)，有 \(\mathrm dz/z=i\,\mathrm dt\)。`, tex`积分为 \(\int_{\pi}^{0}2i\,\mathrm dt=-2\pi i\)。`, tex`除以 \(\pi i\)，得到 \(-2\)。`]
  },
  {
    id: 'fourier-cos', topic: 'integral', level: 'intermediate', title: '取傅里叶积分的实部',
    prompt: tex`求 \(\frac1\pi\int_{-\infty}^\infty\frac{\cos(2x)}{1+x^2}\,\mathrm dx\)。`,
    labels: [tex`积分除以 \(\pi\)`], answer: [Math.exp(-2)], display: tex`\(e^{-2}\)`,
    hints: [tex`把余弦换为 \(e^{2iz}\)，在最后取实部。`, tex`上半圆内 \(i\) 处的指数因子为 \(e^{-2}\)。`],
    steps: [tex`上半平面内 \(|e^{2iz}|\le1\)，弧段上界 \(\pi R/(R^2-1)\to0\)。`,
      tex`上半平面唯一留数是 \(e^{-2}/(2i)\)，故实轴指数积分为 \(\pi e^{-2}\)。`, tex`取实部再除以 \(\pi\)，得到 \(e^{-2}\)。`]
  },
  {
    id: 'sech-scale', topic: 'integral', level: 'challenge', title: '矩形围道的高度',
    prompt: tex`用实轴上方的矩形计算 \(\int_{\mathbb R}1/\cosh(2x)\,\mathrm dx\)。填出使被积函数变号的最小正高度除以 \(\pi\)，再填积分除以 \(\pi\)。`,
    labels: [tex`高度除以 \(\pi\)`, tex`积分除以 \(\pi\)`], answer: [1/2,1/2], display: tex`\(\frac12,\ \frac12\)`,
    hints: [tex`\(\cosh(2z+i\pi)=-\cosh(2z)\)。`, tex`矩形内唯一极点为 \(i\pi/4\)，留数为 \(1/(2i)\)。`],
    steps: [tex`高度 \(\pi/2\) 时函数变号，上边反向，两条水平边合计趋于 \(2I\)。`,
      tex`每条竖边的积分模至多为 \(\pi/(2\sinh(2R))\to0\)。`, tex`在 \(i\pi/4\) 处导数 \(2\sinh(i\pi/2)=2i\)，所以 \(2I=2\pi i/(2i)=\pi\)。`]
  }
];

export const byId = new Map(questions.map(q => [q.id, q]));
const links = {
  concept: ['read-coefficient', 'remove-cosine', 'missing-term', 'essential-shift'],
  'laurent-annulus': ['annulus-coefficient'],
  'rational-lab': ['cancel-first', 'shift-series', 'simple-complex'],
  'worked-pole-cancellation': ['sine-order', 'shift-exp', 'fourth-order', 'double-product'],
  'worked-essential-infinity': ['infinity-both', 'infinity-essential', 'infinity-essential-inside'],
  'worked-argument-principle': ['argument-principle', 'log-derivative'],
  'worked-rouche-polynomial': ['rouche-count'],
  winding: ['annulus-boundary', 'winding-complex', 'two-turns', 'moving-center'],
  'worked-principal-value': ['principal-value', 'small-arc'],
  'worked-keyhole-branch': ['keyhole-integral'],
  'worked-fourier-lorentz': ['fourier-closure', 'fourier-cos'],
  'worked-unit-circle': ['trig-unit-circle'],
  'worked-quarter-circle': ['quartic-real'],
  'worked-sech-rectangle': ['sech-scale']
};

export function lessonFor(q) {
  return Object.keys(links).find(key => links[key].includes(q.id)) ??
    {local: 'methods', contour: 'contour', infinity: 'infinity', integral: 'applications'}[q.topic];
}
