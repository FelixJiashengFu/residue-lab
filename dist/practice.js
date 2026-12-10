(() => {
  'use strict';

  const root = document.getElementById('practice-advanced');
  if (!root) return;

  const topics = {
    local: '局部留数',
    contour: '围道与辐角',
    infinity: '无穷远点',
    integral: '实积分与主值'
  };
  const levels = {
    basic: '基础',
    intermediate: '进阶',
    challenge: '挑战'
  };

  const tex = String.raw;
  const questions = [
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
        tex`上半平面两个极点之和为 \(i\sqrt{2}\)，所以留数和是 \(-\frac{i\sqrt{2}}{4}\)。`,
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
    }
  ];

  const byId = new Map(questions.map(question => [question.id, question]));
  const review = new Set();
  let session;
  let current;

  root.innerHTML = `
    <div class="section-wrap">
      <div class="section-heading">
        <h2 id="practice-advanced-title">专题练习与错题复盘</h2>
        <p>按主题与难度选题，练习复数填空、围道判断和定积分。答题后可对照分步解析。</p>
      </div>
      <form class="practice-drill-toolbar" aria-label="筛选练习">
        <label>主题 <select name="topic"><option value="all">全部主题</option></select></label>
        <label>难度 <select name="level"><option value="all">全部难度</option></select></label>
        <button class="button button-primary" type="submit">开始新一组</button>
      </form>
      <div class="practice-drill-layout">
        <article class="practice-drill-card" aria-labelledby="practice-drill-title">
          <div class="practice-drill-meta"><span class="practice-drill-topic"></span><span class="practice-drill-status"></span></div>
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
          <button class="practice-drill-next button button-dark" type="button" hidden>下一题</button>
        </article>
        <aside class="practice-drill-sidebar" aria-labelledby="practice-drill-summary-title">
          <h3 id="practice-drill-summary-title">本组进度</h3>
          <dl class="practice-drill-stats">
            <div><dt>已完成</dt><dd data-stat="done">0</dd></div>
            <div><dt>独立首答正确</dt><dd data-stat="independent">0</dd></div>
            <div><dt>跨组待复盘</dt><dd data-stat="review">0</dd></div>
          </dl>
          <p class="practice-drill-summary" role="status" hidden></p>
          <h4>待复盘题目</h4>
          <p class="practice-drill-review-empty">答错、查看提示或直接看解析的题会记到这里。独立首答正确后会移除。</p>
          <ul class="practice-drill-review" hidden></ul>
          <button class="practice-drill-review-button button button-dark" type="button" hidden>开始复盘</button>
        </aside>
      </div>
    </div>`;

  const find = selector => root.querySelector(selector);
  const filter = find('.practice-drill-toolbar');
  const topicSelect = filter.elements.topic;
  const levelSelect = filter.elements.level;
  const title = find('#practice-drill-title');
  const progress = find('.practice-drill-progress');
  const topicLabel = find('.practice-drill-topic');
  const status = find('.practice-drill-status');
  const prompt = find('.practice-drill-prompt');
  const form = find('.practice-drill-form');
  const inputs = find('.practice-drill-inputs');
  const submitButton = form.querySelector('button[type="submit"]');
  const hintButton = find('.practice-drill-hint-button');
  const revealButton = find('.practice-drill-reveal-button');
  const feedback = find('.practice-drill-feedback');
  const hints = find('.practice-drill-hints');
  const solution = find('.practice-drill-solution');
  const next = find('.practice-drill-next');
  const summary = find('.practice-drill-summary');
  const reviewList = find('.practice-drill-review');
  const reviewEmpty = find('.practice-drill-review-empty');
  const reviewButton = find('.practice-drill-review-button');
  const doneStat = find('[data-stat="done"]');
  const independentStat = find('[data-stat="independent"]');
  const reviewStat = find('[data-stat="review"]');

  Object.entries(topics).forEach(([value, label]) => topicSelect.add(new Option(label, value)));
  Object.entries(levels).forEach(([value, label]) => levelSelect.add(new Option(label, value)));

  function shuffled(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function selectQuestions() {
    const matching = questions.filter(question =>
      (topicSelect.value === 'all' || question.topic === topicSelect.value) &&
      (levelSelect.value === 'all' || question.level === levelSelect.value)
    );

    // For mixed-topic practice, give each topic a place before drawing the rest.
    const pool = shuffled(matching);
    const firstByTopic = new Map();
    for (const question of pool) {
      if (!firstByTopic.has(question.topic)) firstByTopic.set(question.topic, question);
    }
    const selected = [...firstByTopic.values()];
    const remaining = pool.filter(question => !selected.includes(question));
    return shuffled([...selected, ...remaining.slice(0, 6 - selected.length)]);
  }

  function addListItems(list, entries) {
    list.replaceChildren(...entries.map(entry => {
      const item = document.createElement('li');
      item.textContent = entry;
      return item;
    }));
  }

  function start(items, isReview = false) {
    if (!items.length) return;
    session = { items, isReview, index: 0, completed: 0, independent: 0 };
    renderQuestion();
  }

  function renderStats() {
    doneStat.textContent = `${session.completed} / ${session.items.length}`;
    independentStat.textContent = String(session.independent);
    reviewStat.textContent = String(review.size);
    progress.max = session.items.length;
    progress.value = session.completed;
    addListItems(reviewList, [...review].map(id => byId.get(id).title));
    reviewList.hidden = review.size === 0;
    reviewEmpty.hidden = review.size > 0;
    reviewButton.hidden = review.size === 0;
  }

  function renderQuestion() {
    const question = session.items[session.index];
    current = { question, attempts: 0, shownHints: 0, complete: false };
    const mode = session.isReview ? '复盘' : levels[question.level];
    topicLabel.textContent = `${topics[question.topic]} · ${mode}`;
    status.textContent = `第 ${session.index + 1} 题 / 共 ${session.items.length} 题`;
    title.textContent = question.title;
    prompt.textContent = question.prompt;
    prompt.hidden = false;
    form.hidden = false;
    submitButton.disabled = false;
    hintButton.disabled = false;
    hintButton.textContent = '给个提示';
    revealButton.disabled = false;
    feedback.textContent = '';
    hints.hidden = true;
    hints.querySelector('ul').replaceChildren();
    solution.hidden = true;
    next.hidden = true;
    summary.hidden = true;
    renderInputs(question);
    renderStats();
  }

  function renderInputs(question) {
    inputs.replaceChildren();
    inputs.className = `practice-drill-inputs ${question.options ? 'practice-drill-options' : 'practice-drill-fields'}`;
    const labels = question.options || question.labels;
    labels.forEach((text, index) => {
      const label = document.createElement('label');
      const caption = document.createElement('span');
      const input = document.createElement('input');
      caption.textContent = text;
      if (question.options) {
        input.type = 'radio';
        input.name = 'choice';
        input.value = String(index);
        label.append(input, caption);
      } else {
        input.type = 'text';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.placeholder = '如 −1/2 或 0.25';
        label.append(caption, input);
      }
      inputs.append(label);
    });
    if (!question.options) {
      const note = document.createElement('p');
      note.className = 'practice-drill-input-note';
      note.textContent = '接受分数和小数。近似值请保留至少四位小数。';
      inputs.append(note);
    }
  }

  function parseNumber(value) {
    const normalized = value.normalize('NFKC').trim().replace(/[−–—]/g, '-').replace(/⁄/g, '/');
    const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(normalized);
    if (fraction) {
      const numerator = Number(fraction[1]);
      const denominator = Number(fraction[2]);
      return Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0
        ? numerator / denominator
        : NaN;
    }
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized) ? Number(normalized) : NaN;
  }

  function setFeedback(text, state) {
    feedback.dataset.state = state;
    feedback.textContent = text;
  }

  function recordForReview() {
    review.add(current.question.id);
    renderStats();
  }

  function finishQuestion(solved) {
    current.complete = true;
    session.completed += 1;
    const independent = solved && current.attempts === 1 && current.shownHints === 0;
    if (independent) {
      session.independent += 1;
      review.delete(current.question.id);
    } else {
      review.add(current.question.id);
    }
    renderStats();
    const question = current.question;
    const answer = question.options ? question.options[question.answer] : question.display;
    addListItems(solution.querySelector('ol'), question.steps);
    solution.querySelector('p').textContent = `答案｜${answer}`;
    solution.hidden = false;
    next.hidden = false;
    next.textContent = session.index === session.items.length - 1 ? '查看本组结果' : '下一题';
    if (!solved) {
      setFeedback('已打开解析，这道题已加入待复盘。', 'revealed');
    } else {
      setFeedback(independent ? '正确。已记为独立首答。' : '正确。这道题已加入待复盘。', 'correct');
    }
    feedback.focus();
    form.querySelectorAll('input, button').forEach(control => { control.disabled = true; });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current.complete) return;
    const question = current.question;
    let correct;
    if (question.options) {
      const selected = inputs.querySelector('input:checked');
      if (!selected) {
        setFeedback('请选择一个答案再提交。', 'error');
        inputs.querySelector('input').focus();
        return;
      }
      correct = Number(selected.value) === question.answer;
    } else {
      const fields = [...inputs.querySelectorAll('input')];
      const values = fields.map(field => parseNumber(field.value));
      const invalid = values.findIndex(value => !Number.isFinite(value));
      if (invalid !== -1) {
        setFeedback(tex`请以分数或小数填写「${question.labels[invalid]}」。分母不能为 \(0\)。`, 'error');
        fields[invalid].focus();
        return;
      }
      correct = values.every((value, index) => Math.abs(value - question.answer[index]) <= 0.000051);
    }
    current.attempts += 1;
    if (correct) {
      finishQuestion(true);
    } else {
      recordForReview();
      setFeedback('还差一点。你可以修改答案，也可以先看提示。', 'incorrect');
    }
  });

  hintButton.addEventListener('click', () => {
    const entries = current.question.hints;
    current.shownHints += 1;
    recordForReview();
    addListItems(hints.querySelector('ul'), entries.slice(0, current.shownHints));
    hints.hidden = false;
    setFeedback(`已显示第 ${current.shownHints} 条提示。`, 'hint');
    if (current.shownHints === entries.length) {
      hintButton.textContent = '提示已全部显示';
      revealButton.focus({ preventScroll: true });
      hintButton.disabled = true;
    } else {
      hintButton.textContent = '再看一条提示';
    }
  });

  revealButton.addEventListener('click', () => finishQuestion(false));

  next.addEventListener('click', () => {
    session.index += 1;
    if (session.index < session.items.length) {
      renderQuestion();
    } else {
      title.textContent = session.isReview ? '本组复盘完成' : '本组练习完成';
      topicLabel.textContent = session.isReview ? '复盘结果' : '练习结果';
      status.textContent = `已完成 ${session.completed} 题`;
      prompt.textContent = `共 ${session.items.length} 题，独立首答正确 ${session.independent} 题。`;
      form.hidden = true;
      feedback.textContent = '';
      hints.hidden = true;
      solution.hidden = true;
      next.hidden = true;
      summary.textContent = review.size ? `还有 ${review.size} 题待复盘。` : '当前没有待复盘题目。';
      summary.hidden = false;
    }
    title.focus();
  });

  filter.addEventListener('submit', event => {
    event.preventDefault();
    start(selectQuestions());
    title.focus();
  });
  reviewButton.addEventListener('click', () => {
    start([...review].map(id => byId.get(id)), true);
    title.focus();
  });

  start(selectQuestions());
})();
