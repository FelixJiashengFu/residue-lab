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

  const questions = [
    {
      id: 'simple-complex', topic: 'local', level: 'basic',
      title: '简单极点的复数留数',
      prompt: 'f(z) = (z + 3)/(z² + 4)。求 Res(f, 2i)。',
      labels: ['实部', '虚部'], answer: [1 / 2, -3 / 4], display: '1/2 − 3i/4',
      hints: ['分母在 2i 处是简单零点。', '把 (3 + 2i)/(4i) 写成实部加虚部的形式。'],
      steps: ['h(z) = z² + 4，因此 h′(2i) = 4i。', '代入分子：g(2i) = 3 + 2i。', 'g(2i)/h′(2i) = 1/2 + 3/(4i) = 1/2 − 3i/4。']
    },
    {
      id: 'remove-cosine', topic: 'local', level: 'basic',
      title: '先辨认奇点类型',
      prompt: 'f(z) = (1 − cos z)/z² 在 z = 0 处的类型和留数是什么？',
      options: ['可去奇点，留数为 0', '可去奇点，留数为 1/2', '二阶极点，留数为 1/2', '二阶极点，留数为 0'], answer: 0,
      hints: ['先写出 cos z 的常数项与二次项。', '留数取 z⁻¹ 项的系数。'],
      steps: ['1 − cos z = z²/2 − z⁴/24 + ⋯。', '除以 z² 得到 1/2 − z²/24 + ⋯，极限存在，可补定义 f(0) = 1/2。', '展开中没有 z⁻¹ 项，留数为 0。']
    },
    {
      id: 'double-product', topic: 'local', level: 'intermediate',
      title: '二阶极点与乘积求导',
      prompt: 'f(z) = eᶻ/[z²(z − 2)]。求 Res(f, 0)。',
      labels: ['留数'], answer: [-3 / 4], display: '−3/4',
      hints: ['乘回 z² 后再求导。', 'd[(z − 2)⁻¹]/dz = −(z − 2)⁻²。'],
      steps: ['φ(z) = z²f(z) = eᶻ/(z − 2) 在 0 附近解析。', 'φ′(z) = eᶻ/(z − 2) − eᶻ/(z − 2)²。', 'Res(f, 0) = φ′(0) = −1/2 − 1/4 = −3/4。']
    },
    {
      id: 'sine-order', topic: 'local', level: 'intermediate',
      title: '分子零点抵消分母',
      prompt: 'f(z) = sin z/z⁴。输入 z = 0 处的极点阶数和留数。',
      labels: ['极点阶数', '留数'], answer: [3, -1 / 6], display: '三阶极点，留数 −1/6',
      hints: ['展开 sin z 至三次项。', '阶数由最低次幂决定，留数由 −1 次幂的系数决定。'],
      steps: ['sin z = z − z³/6 + O(z⁵)。', '除以 z⁴ 得 z⁻³ − z⁻¹/6 + O(z)。', '最低幂是 −3，因此是三阶极点，z⁻¹ 的系数是 −1/6。']
    },
    {
      id: 'shift-series', topic: 'local', level: 'intermediate',
      title: '在偏移点展开分子',
      prompt: 'f(z) = (z² + 3z + 3)/(z + 1)³。求 Res(f, −1)。',
      labels: ['留数'], answer: [1], display: '1',
      hints: ['用 w = z + 1 把奇点平移到原点。', '分母是 w³，所以分子的二次项会贡献 w⁻¹。'],
      steps: ['代入 z = w − 1，分子化为 w² + w + 1。', '除以 w³ 得 w⁻¹ + w⁻² + w⁻³。', 'w⁻¹ 的系数是 1。']
    },
    {
      id: 'essential-product', topic: 'local', level: 'challenge',
      title: '本质奇点的系数卷积',
      prompt: 'f(z) = e^(2/z)/(1 + z)。求 Res(f, 0)，用分数或至少四位小数填写。',
      labels: ['留数'], answer: [1 - Math.exp(-2)], display: '1 − e⁻² ≈ 0.8647',
      hints: ['在 0 < |z| < 1 内把指数展开与几何级数相乘。', '指数级数的 z⁻ⁿ 项与几何级数的 zⁿ⁻¹ 项相乘，n ≥ 1。'],
      steps: ['e^(2/z) = Σₙ₌₀∞ (2ⁿ/n!)z⁻ⁿ，而 1/(1 + z) = Σₖ₌₀∞ (−1)ᵏzᵏ。两级数在任意固定半径 0 < r < 1 的圆周上绝对一致收敛。', '系数为 Σₙ₌₁∞ (−1)ⁿ⁻¹2ⁿ/n!，其中 k = n − 1。', '用 e⁻² = Σₙ₌₀∞ (−2)ⁿ/n! 得到 1 − e⁻²。']
    },
    {
      id: 'fourth-order', topic: 'local', level: 'challenge',
      title: '四阶极点的阶乘',
      prompt: 'f(z) = cos z/(z − 1)⁴。求 Res(f, 1)，角度以弧度计。',
      labels: ['留数'], answer: [Math.sin(1) / 6], display: 'sin(1)/6 ≈ 0.1402',
      hints: ['乘回 (z − 1)⁴ 后，在 z = 1 处用泰勒系数。', 'cos z 的三阶导数是 sin z。'],
      steps: ['乘回四次因子后，φ(z) = cos z。', 'φ 的三次泰勒项除以 (z − 1)⁴ 后给出一次负幂。', 'Res(f, 1) = φ‴(1)/3! = sin(1)/6。']
    },
    {
      id: 'clockwise-circle', topic: 'contour', level: 'basic',
      title: '顺时针与圈外极点',
      prompt: 'C 是顺时针的 |z| = 2。求 (1/2πi)∮₍C₎ (z + 1)/[z(z − 3)] dz。',
      labels: ['归一化积分'], answer: [1 / 3], display: '1/3',
      hints: ['|z| = 2 只包围 0。', '顺时针使该点的绕数等于 −1。'],
      steps: ['0 在圈内，3 在圈外。', 'z = 0 的留数为 (0 + 1)/(0 − 3) = −1/3。', '乘绕数 −1 后，归一化积分为 1/3。']
    },
    {
      id: 'on-contour', topic: 'contour', level: 'basic',
      title: '奇点落在路径上',
      prompt: '沿逆时针圆 |z| = √2 积分 1/[z − (1 + i)]。普通围道积分如何判定？',
      options: ['等于 2πi', '等于 πi', '等于 0', '简单极点在路径上，普通围道积分不存在'], answer: 3,
      hints: ['计算 |1 + i|。', '如果另行定义主值，必须把极限过程写出来。'],
      steps: ['|1 + i| = √2，极点恰好位于路径上。', '靠近极点时，参数积分的被积函数含非零的 1/(t − t₀) 型项，两侧反常积分分别发散。', '留数定理要求路径避开极点。']
    },
    {
      id: 'annulus-boundary', topic: 'contour', level: 'intermediate',
      title: '环域的正向边界',
      prompt: 'C 由逆时针 |z| = 3 和顺时针 |z| = 3/2 组成。求 (1/2πi)∮₍C₎ dz/[z(z − 2)]。',
      labels: ['归一化积分'], answer: [1 / 2], display: '1/2',
      hints: ['两个圆的积分相加，也可以先把每个点的绕数相加。', '0 被两条曲线以相反方向各围一次。'],
      steps: ['在 0 处的净绕数为 1 − 1 = 0。', '在 2 处的净绕数为 1 − 0 = 1，留数为 1/2。', '归一化积分为 0 × (−1/2) + 1 × (1/2) = 1/2。']
    },
    {
      id: 'winding-complex', topic: 'contour', level: 'intermediate',
      title: '复留数的加权和',
      prompt: '设 C 在 i 处的绕数为 2，在 −i 处为 −1。求 (1/2πi)∮₍C₎ (z + 2)/(z² + 1) dz。',
      labels: ['实部', '虚部'], answer: [1 / 2, -3], display: '1/2 − 3i',
      hints: ['分别在 i 和 −i 处使用 g/h′。', '负的绕数要乘在整个复留数上。'],
      steps: ['Res(f, i) = (i + 2)/(2i) = 1/2 − i。', 'Res(f, −i) = (−i + 2)/(−2i) = 1/2 + i。', '归一化积分为 2(1/2 − i) − (1/2 + i) = 1/2 − 3i。']
    },
    {
      id: 'outside-singularity', topic: 'contour', level: 'intermediate',
      title: '解析间隙允许变形',
      prompt: '同取逆时针方向。以下哪一组圆周对 f(z) = 1/[z(z − 2)] 的积分相等？',
      options: ['|z| = 1 与 |z| = 2', '|z| = 1 与 |z| = 3', '|z| = 1 与 |z| = 3/2', '|z| = 3/2 与 |z| = 3'], answer: 2,
      hints: ['检查圆周是否经过极点。', '再检查从一个半径变到另一个时是否越过极点。'],
      steps: ['半径 2 的圆经过 z = 2，普通积分不存在。', '半径 1 与 3/2 之间没有极点，两个圆均只围住 z = 0。', '半径 3 的圆多围住一个留数为 1/2 的极点，积分变化 πi。']
    },
    {
      id: 'argument-principle', topic: 'contour', level: 'challenge',
      title: '辐角原理与重数',
      prompt: 'F(z) = (z − 1)²(z − 3)/(z + 1/2)³。C 为逆时针 |z| = 2。求 (1/2πi)∮₍C₎ F′(z)/F(z) dz。',
      labels: ['整数'], answer: [-1], display: '−1',
      hints: ['F′/F 在零点的留数是正重数，在极点处是负阶数。', 'z = 1 和 z = −1/2 在圆内，z = 3 在圆外。'],
      steps: ['F′/F = 2/(z − 1) + 1/(z − 3) − 3/(z + 1/2)。', '边界无零极点，圆内两留数分别为 2 和 −3。', '归一化积分为 Z − P = 2 − 3 = −1。']
    },
    {
      id: 'rouche-count', topic: 'contour', level: 'challenge',
      title: '鲁歇定理与零点个数',
      prompt: '多项式 p(z) = z⁵ + 3z + 1 在 |z| < 1 内有几个零点？按重数计。',
      labels: ['零点个数'], answer: [1], display: '1',
      hints: ['在 |z| = 1 上比较 |3z| 和 |z⁵ + 1|。', '鲁歇定理要求严格不等式。'],
      steps: ['在边界上，|z⁵ + 1| ≤ |z|⁵ + 1 = 2 < 3 = |3z|。', '鲁歇定理保证 p 和 3z 在单位圆内零点数（计重数）相同。', '3z 只有 z = 0 处的一个一阶零点，因此答案是 1。']
    },
    {
      id: 'infinity-leading', topic: 'infinity', level: 'basic',
      title: '无穷远留数的负号',
      prompt: 'f(z) = (3z + 5)/(z² + 4)。求 Res(f, ∞)。',
      labels: ['留数'], answer: [-3], display: '−3',
      hints: ['把分子分母同除以 z²。', '无穷远留数是 z⁻¹ 系数的相反数。'],
      steps: ['f(z) = (3z⁻¹ + 5z⁻²)/(1 + 4z⁻²)。', '分母倒数的常数项为 1，其余项从 z⁻² 起，故 z⁻¹ 的系数为 3。', 'Res(f, ∞) = −3。']
    },
    {
      id: 'infinity-zero', topic: 'infinity', level: 'basic',
      title: '无穷远点的函数类型',
      prompt: 'f(z) = z/(z − 1)³。在无穷远点补全 f 后，它的类型是什么？',
      options: ['二阶零点', '一阶零点', '二阶极点', '本质奇点'], answer: 0,
      hints: ['用 w = 1/z 判断 f(1/w) 在 w = 0 的类型。', '先化简 (1/w)/(1/w − 1)³。'],
      steps: ['f(1/w) = w²/(1 − w)³。', '分母在 w = 0 处取值 1，函数解析延拓为零。', 'w² 的系数非零，因此是二阶零点。']
    },
    {
      id: 'infinity-growing', topic: 'infinity', level: 'intermediate',
      title: '含增长项的无穷远展开',
      prompt: 'f(z) = z³/(z − 1)²。求 Res(f, ∞)。',
      labels: ['留数'], answer: [-3], display: '−3',
      hints: ['把 f 写成 z(1 − 1/z)⁻²。', '用 1 + 2w + 3w² + ⋯ 展开 (1 − w)⁻²。'],
      steps: ['在 |z| > 1 上，f(z) = z(1 + 2/z + 3/z² + ⋯)。', '即 f(z) = z + 2 + 3/z + ⋯，因此 z⁻¹ 的系数为 3。', '取负号得无穷远留数 −3。']
    },
    {
      id: 'infinity-parameter', topic: 'infinity', level: 'intermediate',
      title: '根据留数反推参数',
      prompt: '若 f(z) = (z³ + az)/(z² + 1) 满足 Res(f, ∞) = 2，求实参数 a。',
      labels: ['参数 a'], answer: [-1], display: '−1',
      hints: ['把 f 拆成一个多项式加一个真分式。', '先从分子减去 z(z² + 1)。'],
      steps: ['多项式除法给出 f(z) = z + (a − 1)z/(z² + 1)。', 'z⁻¹ 的系数是 a − 1，故无穷远留数是 1 − a。', '解 1 − a = 2 得 a = −1。']
    },
    {
      id: 'infinity-essential-inside', topic: 'infinity', level: 'intermediate',
      title: '有限本质奇点仍参与求和',
      prompt: 'f(z) = e^(1/z)/(z − 2)。已知 Res(f, 2) = √e。用无穷远留数反推 Res(f, 0)。',
      labels: ['留数'], answer: [1 - Math.sqrt(Math.E)], display: '1 − √e ≈ −0.6487',
      hints: ['当 z 趋于无穷时，先找 f 的 z⁻¹ 项。', '本题有限奇点只有 0 和 2。'],
      steps: ['无穷远处，e^(1/z) = 1 + O(1/z)，1/(z − 2) = 1/z + O(1/z²)。', 'Res(f, ∞) = −1。有限所有孤立奇点的留数和为 1。', '从 1 中扣除 z = 2 的留数 √e，得到 1 − √e。']
    },
    {
      id: 'infinity-essential', topic: 'infinity', level: 'challenge',
      title: '无穷远本质奇点的留数',
      prompt: 'f(z) = eᶻ/z²。求 Res(f, ∞)。',
      labels: ['留数'], answer: [-1], display: '−1',
      hints: ['∞ 是孤立本质奇点，仍可读出局部洛朗系数。', '先展开 eᶻ，除以 z² 后找 z⁻¹ 项。'],
      steps: ['展开 f(z) = z⁻² + z⁻¹ + 1/2! + z/3! + ⋯，该展开在 0 < |z| < ∞ 成立。', '因此 ∞ 附近的 z⁻¹ 系数为 1。等价地，−f(1/w)/w² = −e^(1/w)。', 'Res(f, ∞) = −1，与有限孤立奇点 0 的留数相反。']
    },
    {
      id: 'infinity-accumulation', topic: 'infinity', level: 'challenge',
      title: '识别累积到无穷远的极点',
      prompt: '怎样判断 f(z) = tan z 在 ∞ 处是否存在通常定义的留数？',
      options: ['主项是常数，留数为 0', '每个有限留数都是 −1，所以无穷远留数为 +∞', '有限极点向 ∞ 累积，∞ 处没有定义通常留数所需的完整穿孔邻域', 'tan z 在实轴上周期有界，∞ 是可去奇点'], answer: 2,
      hints: ['找出 cos z 的全部零点。', '对任意大的 R，|z| > R 内是否仍然有极点？'],
      steps: ['tan z 在 z = π/2 + kπ（k 为整数）处有极点。', '对每个 R，都有模长大于 R 的极点。', '因此 ∞ 不是孤立奇点，不能在一个完整的无穷远邻域写出所需的洛朗展开。']
    },
    {
      id: 'rational-real', topic: 'integral', level: 'basic',
      title: '半圆围道与缩放',
      prompt: '计算 (1/π)∫₋∞^∞ dx/(x² + 9)。',
      labels: ['积分除以 π'], answer: [1 / 3], display: '1/3',
      hints: ['上半圆只围住 3i。', '在 3i 的留数是 1/(6i)。'],
      steps: ['当 R > 3 时，上半圆弧积分的模 ≤ πR/(R² − 9)，随 R → ∞ 归零。', '上半平面的唯一极点 3i 有留数 1/(6i)。', '实积分等于 2πi/(6i) = π/3。']
    },
    {
      id: 'fourier-closure', topic: 'integral', level: 'basic',
      title: '选择指数衰减的半平面',
      prompt: '用半圆闭合计算 ∫₋∞^∞ e^(−3ix)/(1 + x²) dx。实轴从左向右走，应该怎么闭合？',
      options: ['上半平面，逆时针', '下半平面，顺时针', '上半平面，顺时针', '下半平面，逆时针'], answer: 1,
      hints: ['令 z = x + iy，求 |e^(−3iz)|。', '实轴段从 −R 走向 R，再沿弧回到 −R。'],
      steps: ['|e^(−3iz)| = e^(3y)，在 y ≤ 0 时不超过 1。', '下半圆弧的模有上界 πR/(R² − 1)，随 R → ∞ 归零。', '实轴从左到右走，下半圆闭合为顺时针，围道积分是 −2πi 乘圈内留数。']
    },
    {
      id: 'double-real', topic: 'integral', level: 'intermediate',
      title: '实积分里的二阶极点',
      prompt: '计算 (1/π)∫₋∞^∞ dx/(x² + 4)²。',
      labels: ['积分除以 π'], answer: [1 / 16], display: '1/16',
      hints: ['上半平面的 2i 是二阶极点。', '乘回 (z − 2i)² 后只剩 (z + 2i)⁻²。'],
      steps: ['在 |z| = R > 2 上，|1/(z² + 4)²| ≤ (R² − 4)⁻²，弧长为 πR，因此弧段贡献趋零。', 'Res(f, 2i) = −2/(4i)³ = 1/(32i)。', '实积分等于 2πi/(32i) = π/16。']
    },
    {
      id: 'trig-unit-circle', topic: 'integral', level: 'intermediate',
      title: '三角积分的单位圆代换',
      prompt: '计算 (1/π)∫₀^2π dθ/(5 + 4 cos θ)。',
      labels: ['积分除以 π'], answer: [2 / 3], display: '2/3',
      hints: ['取 z = e^(iθ)，于是 cos θ = (z + z⁻¹)/2。', '得到的二次分母在 z = −1/2 与 z = −2 为零。'],
      steps: ['dθ = dz/(iz)，原积分为 (1/i)∮ dz/(2z² + 5z + 2)。', '单位圆内只有 −1/2，分母在该点的导数为 3。', '原积分等于 (1/i) × 2πi × (1/3) = 2π/3。']
    },
    {
      id: 'quartic-real', topic: 'integral', level: 'intermediate',
      title: '四次分母与对称性',
      prompt: '计算 (1/π)∫₀^∞ dx/(1 + x⁴)。',
      labels: ['积分除以 π'], answer: [1 / (2 * Math.sqrt(2))], display: '1/(2√2) ≈ 0.3536',
      hints: ['被积函数为偶函数，先算整条实轴上的积分。', '上半平面的两根为 e^(iπ/4) 和 e^(3iπ/4)，在根 a 处 1/(4a³) = −a/4。'],
      steps: ['半圆弧上的积分估计为 πR/(R⁴ − 1)，随 R → ∞ 归零。', '上半平面两个极点之和为 i√2，所以留数和是 −i√2/4。', '整轴积分为 π/√2，取一半得 π/(2√2)。']
    },
    {
      id: 'principal-value', topic: 'integral', level: 'challenge',
      title: '实轴极点的凹口主值',
      prompt: '计算 (1/π) PV∫₋∞^∞ dx/[(x − 1)(x² + 1)]，在 x = 1 两侧对称挖去小区间。',
      labels: ['主值除以 π'], answer: [-1 / 2], display: '−1/2',
      hints: ['从实轴上方绕开 x = 1，小弧从左端到右端。', '小弧顺时针，极限是 −iπ Res(f, 1)。'],
      steps: ['凹口的小半圆积分趋于 −iπ/2，因为 Res(f, 1) = 1/2。上方大半圆积分随半径趋于无穷而归零。', '闭合路径只围住 i。Res(f, i) = 1/[(i − 1)2i] = (−1 + i)/4。', 'PV − iπ/2 = 2πi × (−1 + i)/4，化简得 PV = −π/2。']
    },
    {
      id: 'keyhole-integral', topic: 'integral', level: 'challenge',
      title: '钥匙孔围道的分支因子',
      prompt: '计算 (1/π)∫₀^∞ x^(−2/3)/(1 + x) dx。在复平面取 0 < arg z < 2π 的分支。',
      labels: ['积分除以 π'], answer: [2 / Math.sqrt(3)], display: '2/√3 ≈ 1.1547',
      hints: ['正实轴上侧的辐角趋于 0，下侧趋于 2π，且两段方向相反。', '唯一极点是 −1，那里 arg z = π。'],
      steps: ['若 I 为原积分，两侧合计趋于 (1 − e^(−4πi/3))I。小圆积分为 O(ε^(1/3))，大圆积分为 O(R^(−2/3))，两者均趋零。', '在 −1 的留数是 e^(−2πi/3)。留数定理给出 (1 − e^(−4πi/3))I = 2πi e^(−2πi/3)。', '化简得 I = 2π/√3。']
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
        setFeedback(`请以分数或小数填写「${question.labels[invalid]}」。分母不能为 0。`, 'error');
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
