import { read, write, savePosition } from './notebook.js';
const mount = document.getElementById('advanced-examples');

  const subjects = {
    integral: '实积分',
    residue: '留数技巧',
    counting: '零点与级数'
  };

  const tex = String.raw;
  export const workedExamples = [
    {
      id: 'sech-rectangle',
      subject: 'integral',
      title: '双曲正割与矩形围道',
      keywords: '矩形 平移 cosh sech 双曲函数 条带 周期',
      question: tex`用高度为 \(\pi\) 的矩形围道求 \(\displaystyle\int_{-\infty}^{\infty}\frac{\mathrm{d}x}{\cosh x}\)。`,
      hint: tex`比较 \(\cosh(x+i\pi)\) 和 \(\cosh x\)，再留意上边的走向。`,
      steps: [
        ['闭合矩形', tex`按逆时针经过 \(-R\)、\(R\)、\(R+i\pi\)、\(-R+i\pi\)。\(\cosh z\) 的零点为 \(i\pi(k+\frac12)\)，矩形内只有一个。`, tex`\[z_0=\frac{i\pi}{2}\]`],
        ['比较两条水平边', tex`由 \(\cosh(x+i\pi)=-\cosh x\)，上边的函数值变号，且积分从 \(R\) 走到 \(-R\)。两次变号使它与底边相等。`, tex`两条水平边的积分之和为 \(2\displaystyle\int_{-R}^{R}\frac{\mathrm{d}x}{\cosh x}\)。`],
        ['估计两条竖直边', tex`在 \(z=\pm R+iy\) 上有 \(\lvert\cosh z\rvert^2=\sinh^2 R+\cos^2 y\geq\sinh^2 R\)。每条竖边长 \(\pi\)，令 \(R\to\infty\)。`, tex`每条竖边积分的绝对值至多为 \(\frac{\pi}{\sinh R}\to 0\)。`],
        ['计算留数并取极限', tex`分母在 \(z_0\) 处的导数为 \(\sinh(i\pi/2)=i\)。矩形积分为 \(2\pi i\cdot(-i)=2\pi\)，水平边贡献目标积分的两倍。`, tex`\[\int_{-\infty}^{\infty}\frac{\mathrm{d}x}{\cosh x}=\pi\]`]
      ]
    },
    {
      id: 'keyhole-branch',
      subject: 'integral',
      title: '钥匙孔围道与分支相位',
      keywords: '分支割线 支割线 钥匙孔 幂函数 beta 欧拉 x^(a−1) 正实轴',
      question: tex`设 \(0<a<1\)，求 \(I(a)=\displaystyle\int_{0}^{\infty}\frac{x^{a-1}}{1+x}\,\mathrm{d}x\)。`,
      hint: tex`把割线放在正实轴。上下两岸的辐角相差 \(2\pi\)，走向也相反。`,
      steps: [
        ['选定分支', tex`取 \(0<\arg z<2\pi\)，定义 \(z^{a-1}=\exp\big((a-1)(\ln\lvert z\rvert+i\arg z)\big)\)。在割开的圆环 \(\varepsilon<\lvert z\rvert<R\) 内应用留数定理，其中 \(0<\varepsilon<1<R\)。`, tex`上岸 \(\arg z\to0\)，下岸 \(\arg z\to2\pi\)。`],
        ['合并割线两岸', tex`先让两条径向线趋近割线。上岸从 \(\varepsilon\) 到 \(R\)，下岸从 \(R\) 回到 \(\varepsilon\)。下岸的函数值比上岸多一个相位 \(e^{2\pi ia}\)。`, tex`两岸积分之和为 \(\displaystyle(1-e^{2\pi ia})\int_{\varepsilon}^{R}\frac{x^{a-1}}{1+x}\,\mathrm{d}x\)。`],
        ['证明圆弧消失', tex`外弧和内弧积分绝对值的上界如下。外弧在 \(a<1\) 时随 \(R\to\infty\) 消失，内弧在 \(a>0\) 时随 \(\varepsilon\to0\) 消失。这两个不等式也保证原实积分两端收敛。`, tex`\[\frac{2\pi R^a}{R-1}\to0,\qquad\frac{2\pi\varepsilon^a}{1-\varepsilon}\to0\]`],
        ['求唯一留数', tex`\(z=-1\) 在这条分支上的辐角为 \(\pi\)，分母的导数为 \(1\)。`, tex`\[\operatorname{Res}(f,-1)=e^{i\pi(a-1)}=-e^{i\pi a}\]`],
        ['整理相位', tex`把 \(1-e^{2\pi ia}\) 写成 \(-2i\,e^{i\pi a}\sin(\pi a)\)，再用两岸之和等于 \(2\pi i\) 乘留数。`, tex`\[I(a)=\frac{\pi}{\sin(\pi a)}\]`]
      ]
    },
    {
      id: 'principal-value',
      subject: 'integral',
      title: '实轴极点与柯西主值',
      keywords: '主值 柯西 pv 小半圆 凹口 缩进 半留数 实轴 极点',
      question: tex`求 \(\displaystyle\operatorname{PV}\int_{-\infty}^{\infty}\frac{\mathrm{d}x}{(x-1)(x^2+1)}\)。`,
      hint: tex`用上半平面的小半圆绕开 \(z=1\)，顺着路径画出小弧的方向。`,
      steps: [
        ['对称挖去极点', tex`从 \(-R\) 沿实轴走到 \(1-\varepsilon\)，绕过极点后从 \(1+\varepsilon\) 走到 \(R\)，再沿上半圆返回。主值要求极点两侧删去相同长度 \(\varepsilon\)，普通广义积分在该极点两侧发散。`, tex`小弧 \(z=1+\varepsilon e^{i\theta}\)，\(\theta\) 从 \(\pi\) 减到 \(0\)。`],
        ['计算小弧', tex`\(z=1\) 的留数是 \(\frac12\)。把 \(f\) 分为 \(\frac{1}{2(z-1)}\) 和局部解析部分，后者乘上小弧长度趋于零。`, tex`小弧积分趋于 \(-i\pi\operatorname{Res}(f,1)=-\frac{i\pi}{2}\)。`],
        ['计算圈内留数', tex`\(z=1\) 被小弧排除，\(-i\) 在下半平面。大弧上 \(\lvert f\rvert\leq\frac{1}{(R-1)(R^2-1)}\)，长度为 \(\pi R\)，因此贡献消失。`, tex`\[\operatorname{Res}(f,i)=\frac{1}{2i(i-1)}=\frac{-1+i}{4}\]`],
        ['解出主值', tex`整圈积分等于 \(2\pi i\operatorname{Res}(f,i)\)，同时是主值加小弧极限。减去小弧贡献后，虚部恰好抵消。`, tex`\[\operatorname{PV}\int_{-\infty}^{\infty}\frac{\mathrm{d}x}{(x-1)(x^2+1)}=-\frac{\pi}{2}\]`]
      ]
    },
    {
      id: 'fourier-lorentz',
      subject: 'integral',
      title: '指数因子与傅里叶积分',
      keywords: '傅里叶 Fourier 指数 约当 Jordan 半圆 cos 正负频率',
      question: tex`对实数 \(t\)，求 \(F(t)=\displaystyle\int_{-\infty}^{\infty}\frac{e^{itx}}{1+x^2}\,\mathrm{d}x\)。`,
      hint: tex`\(\lvert e^{itz}\rvert=e^{-t\operatorname{Im}z}\)。让 \(t\) 的符号决定往哪边闭合。`,
      steps: [
        ['选择半平面', tex`\(t\geq 0\) 取上半圆，围道逆时针并包住 \(i\)。\(t<0\) 取下半圆，实轴仍从 \(-R\) 走到 \(R\)，围道顺时针并包住 \(-i\)。`, tex`两种选择都保证弧上 \(\lvert e^{itz}\rvert\leq1\)。`],
        ['控制大弧', tex`弧上 \(\lvert 1+z^2\rvert\geq R^2-1\)。用弧长乘最大模估计，且实轴积分本身绝对收敛。`, tex`大弧积分的绝对值至多为 \(\frac{\pi R}{R^2-1}\to0\)。`],
        ['分别计算', tex`分母的导数是 \(2z\)。上半圆得到 \(2\pi i\cdot\frac{e^{-t}}{2i}\)，下半圆得到 \(-2\pi i\cdot\frac{e^{t}}{-2i}\)。`, tex`\[F(t)=\begin{cases}\pi e^{-t},&t\geq0,\\ \pi e^t,&t<0.\end{cases}\]`],
        ['合并并检查', tex`\(t=0\) 给出 \(\int_{-\infty}^{\infty}\frac{\mathrm{d}x}{1+x^2}=\pi\)。正弦部分在实轴上为奇函数，积分为零。`, tex`\[F(t)=\pi e^{-\lvert t\rvert}\]`]
      ]
    },
    {
      id: 'unit-circle',
      subject: 'integral',
      title: '三角有理式的单位圆代换',
      keywords: '三角 有理 单位圆 参数 余弦 cos z=e^(iθ)',
      question: tex`对实数 \(a,b\) 满足 \(a>\lvert b\rvert\)，求 \(\displaystyle\int_{0}^{2\pi}\frac{\mathrm{d}\theta}{a+b\cos\theta}\)。`,
      hint: '若 \(b=0\) 可直接积分。否则代换后会出现两个互为倒数的根，判断哪个在单位圆内。',
      steps: [
        ['改写成围道积分', tex`令 \(z=e^{i\theta}\)，则 \(\cos\theta=(z+1/z)/2\)，\(\mathrm{d}\theta=\mathrm{d}z/(iz)\)。原积分变成单位圆上的逆时针积分。`, tex`\[\oint_{\lvert z\rvert=1}\frac{2\,\mathrm{d}z}{i(bz^2+2az+b)}\]`],
        ['辨认圈内根', tex`\(b=0\) 时原积分等于 \(2\pi/a\)。\(b\ne0\) 时，令 \(\Delta=a^2-b^2>0\)，两根为 \((-a\pm\sqrt{\Delta})/b\)。取加号的根 \(z_+\) 的模为 \(\lvert b\rvert/(a+\sqrt{\Delta})<1\)，另一根由根积为 \(1\) 知在圆外。`, tex`\[z_+=\frac{-a+\sqrt{\Delta}}{b}\]`],
        ['求留数', tex`圆内只有 \(z_+\)。二次分母在该点的导数为 \(2bz_++2a=2\sqrt{\Delta}\)。换元时的 \(1/z\) 因子已约掉。`, tex`\[\operatorname{Res}(f,z_+)=\frac{1}{i\sqrt{\Delta}}\]`],
        ['化简', tex`乘以 \(2\pi i\)。由于 \(a>\lvert b\rvert\)，原分母在整个实积分区间上为正，单位圆上也无极点。`, tex`\[\int_0^{2\pi}\frac{\mathrm{d}\theta}{a+b\cos\theta}=\frac{2\pi}{\sqrt{a^2-b^2}}\]`]
      ]
    },
    {
      id: 'quarter-circle',
      subject: 'integral',
      title: '四分之一圆与旋转对称',
      keywords: '四分之一圆 扇形 对称 四次方 x^4 旋转',
      question: tex`用第一象限的四分之一圆求 \(I=\displaystyle\int_{0}^{\infty}\frac{\mathrm{d}x}{1+x^4}\)。`,
      hint: tex`在虚轴段令 \(z=iy\)，注意 \(y\) 从 \(R\) 走向 \(0\)。`,
      steps: [
        ['画出闭合路径', tex`沿 \(0\to R\)、角度 \(0\to\pi/2\) 的圆弧、\(iR\to0\) 构成逆时针路径。\(R>1\) 时，\(z^4=-1\) 的四个根中只有一个在第一象限。`, tex`\[z_0=e^{i\pi/4}\]`],
        ['比较两条轴段', tex`实轴段给出 \(I_R=\int_0^R\frac{\mathrm{d}x}{1+x^4}\)。在虚轴段令 \(z=iy\)，有 \((iy)^4=y^4\) 且 \(\mathrm{d}z=i\,\mathrm{d}y\)，从 \(y=R\) 走回 \(0\)。`, tex`两段积分之和为 \((1-i)I_R\)。`],
        ['控制圆弧', tex`圆弧长 \(\pi R/2\)，分母的模至少为 \(R^4-1\)。原实积分也收敛。`, tex`圆弧积分的绝对值至多为 \(\frac{\pi R}{2(R^4-1)}\to0\)。`],
        ['用留数解出积分', tex`简单极点的留数是 \(1/(4z_0^3)\)，因此整圈积分为 \(\frac{\pi}{2}e^{-i\pi/4}\)。与 \((1-i)I\) 相等并约去相位。`, tex`\[I=\frac{\pi}{2\sqrt{2}}\]`]
      ]
    },
    {
      id: 'laurent-annuli',
      subject: 'residue',
      title: '同一函数的三个洛朗圆环',
      keywords: '洛朗 圆环 收敛 幂级数 z^-1 几何级数 局部留数',
      question: tex`以 \(0\) 为中心，比较 \(f(z)=\frac{1}{(z-1)(z-2)}\) 在三个收敛区域中的 \(z^{-1}\) 系数。`,
      hint: tex`先做部分分式，再根据 \(\lvert z/a\rvert\) 或 \(\lvert a/z\rvert\) 哪一个小于 \(1\) 来展开 \(\frac{1}{z-a}\)。`,
      steps: [
        ['找到收敛边界', tex`两处极点到原点的距离为 \(1\) 和 \(2\)，所以展开区域的分界是 \(\lvert z\rvert=1\) 和 \(\lvert z\rvert=2\)。`, tex`\[f(z)=-\frac{1}{z-1}+\frac{1}{z-2}\]`],
        ['原点附近', tex`当 \(\lvert z\rvert<1\)，两项都可展开成 \(z\) 的非负次幂。原点是解析点，局部留数为零。`, tex`内圆盘的 \(z^{-1}\) 系数为 \(0\)。`],
        ['中间圆环', tex`当 \(1<\lvert z\rvert<2\)，把 \(-\frac{1}{z-1}\) 展开成 \(-z^{-1}(1+z^{-1}+\cdots)\)，把 \(\frac{1}{z-2}\) 展开成非负幂。`, tex`中间圆环的 \(z^{-1}\) 系数为 \(-1\)。`],
        ['外圆环', tex`当 \(\lvert z\rvert>2\)，两项都可按 \(z^{-1}\) 展开，首项分别是 \(-z^{-1}\) 和 \(+z^{-1}\)，恰好抵消。`, tex`外圆环的 \(z^{-1}\) 系数为 \(0\)。`],
        ['联系围道积分', tex`每个区域内取逆时针圆，\(z^{-1}\) 的系数等于圆内留数和。半径跨过 \(1\) 和 \(2\) 时，分别加上 \(-1\) 和 \(+1\)。求原点的留数时，用包含其穿孔邻域的展开。`, tex`\[\operatorname{Res}(f,0)=0\]`]
      ]
    },
    {
      id: 'pole-cancellation',
      subject: 'residue',
      title: '先约去零点，再算高阶极点',
      keywords: '高阶 极点 消零 三阶 泰勒 正弦 余弦 tan',
      question: tex`判断 \(f(z)=\frac{1-\cos z}{z^4\sin z}\) 在 \(0\) 处的极点阶数并求留数。`,
      hint: tex`分子和分母都有零点。可先用半角公式化简 \(\frac{1-\cos z}{\sin z}\)。`,
      steps: [
        ['约去公共零点', tex`在 \(0\) 的穿孔邻域内，使用 \(1-\cos z=2\sin^2(z/2)\) 与 \(\sin z=2\sin(z/2)\cos(z/2)\)。`, tex`\[f(z)=\frac{\tan(z/2)}{z^4}\]`],
        ['用最低次幂确定阶数', tex`\(\tan(z/2)\) 从 \(z/2\) 起步，除以 \(z^4\) 后，最负的幂是 \(z^{-3}\)。直接按分母的零点阶数会高估极点阶数。`, tex`\(z=0\) 是三阶极点，首项为 \(\frac{1}{2z^3}\)。`],
        ['提取目标系数', tex`用 \(\sin w=w-\frac{w^3}{6}+\cdots\) 和 \(\frac{1}{\cos w}=1+\frac{w^2}{2}+\cdots\) 相乘，得到 \(\tan w=w+\frac{w^3}{3}+\cdots\)。令 \(w=z/2\) 并除以 \(z^4\)。`, tex`\[\begin{aligned} f(z)&=\frac{1}{2z^3}+\frac{1}{24z}+O(z)\\ \operatorname{Res}(f,0)&=\frac{1}{24}\end{aligned}\]`]
      ]
    },
    {
      id: 'essential-infinity',
      subject: 'residue',
      title: '无穷远本质奇点也有留数',
      keywords: '无穷远 无穷 本质奇点 e^z 变换 负号 infinity',
      question: tex`设 \(f(z)=z\big(e^z+e^{1/z}\big)\)，求 \(\operatorname{Res}(f,\infty)\) 并与有限留数核对。`,
      hint: tex`在外圆环中收集 \(z^{-1}\) 项。\(ze^z\) 只给出正幂。`,
      steps: [
        ['确认无穷远的性质', tex`令 \(w=1/z\)。\(f(1/w)=\frac{e^{1/w}}{w}+\frac{e^w}{w}\)，其中第一项有无穷多个负幂，第二项的负幂只有 \(w^{-1}\)，所以 \(w=0\) 是孤立本质奇点。`, '无穷远是孤立本质奇点。'],
        ['求外圆环的系数', tex`\(ze^z\) 不含负幂。\(ze^{1/z}\) 的展开从 \(z+1+\frac{1}{2z}+\cdots\) 开始。无穷远留数是外圆环 \(z^{-1}\) 系数的相反数。`, tex`\[\operatorname{Res}(f,\infty)=-\frac{1}{2}\]`],
        ['与有限点核对', tex`有限平面只有 \(0\) 处的孤立奇点，用同一展开可得原点留数 \(\tfrac12\)。沿大圆的积分一方面等于有限留数和乘 \(2\pi i\)，另一方面等于无穷远留数乘 \(-2\pi i\)。`, tex`\[\operatorname{Res}(f,0)+\operatorname{Res}(f,\infty)=0\]`]
      ]
    },
    {
      id: 'argument-principle',
      subject: 'counting',
      title: '辐角原理与带重数计数',
      keywords: '辐角原理 幅角原理 argument principle 重数 零点 极点 对数导数',
      question: tex`令 \(f(z)=\frac{(z^2+1)^2}{z(z-2)}\)，计算 \(\displaystyle\oint_{\lvert z\rvert=3/2}\frac{f'(z)}{f(z)}\,\mathrm{d}z\)，圆取逆时针方向。`,
      hint: tex`在 \(m\) 重零点附近写 \(f(z)=(z-z_0)^m g(z)\)，再看 \(f'/f\) 的留数。`,
      steps: [
        ['建立对数导数的留数规则', tex`局部写成 \(f=(z-z_0)^m g\)，\(g\) 在该点解析且非零。零点取 \(m>0\)，极点取 \(m<0\)。对数导数分为两项，第二项在该点解析。`, tex`\[\begin{aligned}\frac{f'}{f}&=\frac{m}{z-z_0}+\frac{g'}{g}\\ \operatorname{Res}(f'/f,z_0)&=m\end{aligned}\]`],
        ['计算边界内的重数', tex`\(\pm i\) 都是二重零点。原点是一个一阶极点，另一个一阶极点在 \(z=2\)，位于半径 \(3/2\) 的圆外。圆周上没有零点或极点。`, tex`\[N=2+2=4,\qquad P=1\]`],
        ['解读结果', tex`把对数导数的留数加总，得到 \(N-P\)。这个数也等于 \(f\) 将圆周映到复平面后所得曲线绕原点的绕数。`, tex`\[\oint\frac{f'(z)}{f(z)}\,\mathrm{d}z=2\pi i(4-1)=6\pi i\]`]
      ]
    },
    {
      id: 'rouche-polynomial',
      subject: 'counting',
      title: '鲁歇定理数单位圆内的根',
      keywords: '鲁歇 儒歇 鲁切 Rouche Rouché 多项式 计数 同伦 绕数',
      question: tex`不解方程，判断 \(P(z)=z^5+3z+1\) 在 \(\lvert z\rvert<1\) 内有几个零点。`,
      hint: tex`在圆周上比较主导项 \(3z\) 和其余两项的模。`,
      steps: [
        ['找到严格占优的项', tex`在 \(\lvert z\rvert=1\) 上，\(\lvert3z\rvert=3\)，而 \(\lvert z^5+1\rvert\leq2\)。严格不等式也保证 \(P\) 在圆周上没有零点。`, tex`\[\lvert z^5+1\rvert<\lvert3z\rvert\]`],
        ['应用鲁歇定理', tex`两项在闭圆盘邻域都解析。由圈上严格不等式，\(3z\) 与 \(3z+(z^5+1)\) 在单位圆内的零点总重数相同。`, tex`\(P(z)\) 在 \(\lvert z\rvert<1\) 内恰有一个零点（计重数）。`],
        ['用辐角原理理解', tex`让 \(3z+t(z^5+1)\) 从 \(t=0\) 连续变化到 \(t=1\)。对任何 \(t\in[0,1]\)，它在圆周上都不会变成零，因此像曲线绕原点的整数绕数保持为 \(1\)。`, '其余四个零点在单位圆外（计重数）。']
      ]
    },
    {
      id: 'cotangent-series',
      subject: 'counting',
      title: '用余切的极点求双边级数',
      keywords: '级数 余切 cot coth 整数 求和 正方形 离散',
      question: tex`对 \(a>0\)，求 \(\displaystyle\sum_{n\in\mathbb{Z}}\frac{1}{n^2+a^2}\)。`,
      hint: tex`\(\pi\cot(\pi z)\) 在每个整数处都有留数 \(1\)，可用它抽出级数的各项。`,
      steps: [
        ['构造抽样函数', tex`设 \(F(z)=\frac{\pi\cot(\pi z)}{z^2+a^2}\)。在 \(n\in\mathbb{Z}\) 处，\(\pi\cot(\pi z)\) 的首项是 \(\frac1{z-n}\)，而 \(z^2+a^2\) 非零。`, tex`\[\operatorname{Res}(F,n)=\frac{1}{n^2+a^2}\]`],
        ['计算额外的两个留数', tex`分母在 \(\pm ia\) 处有简单零点。由 \(\cot(i\pi a)=-i\coth(\pi a)\) 和余切的奇性，两处留数相等。`, tex`\[\operatorname{Res}(F,ia)=\operatorname{Res}(F,-ia)=-\frac{\pi\coth(\pi a)}{2a}\]`],
        ['让正方形边界远离整数', tex`取边界 \(\operatorname{Re}z=\pm R\) 或 \(\operatorname{Im}z=\pm R\)，其中 \(R=N+\frac12>a\)。竖边上 \(\lvert\cot(\pi z)\rvert=\lvert\tanh(\pi\operatorname{Im}z)\rvert\leq1\)，横边上 \(\lvert\cot(\pi z)\rvert\leq\coth(\pi R)\leq\coth(\pi/2)\)。`, tex`边长总和为 \(8R\)，且边界上 \(\lvert z^2+a^2\rvert\geq R^2-a^2\)。`],
        ['整圈积分趋零', tex`用上一步的统一模上界乘周长，整圈积分为 \(O(1/R)\)。留数定理把它除以 \(2\pi i\) 后化为 \(-N\) 到 \(N\) 的部分和，加上两个非整数留数。`, tex`\[\sum_{n=-N}^{N}\frac{1}{n^2+a^2}-\frac{\pi\coth(\pi a)}{a}\to0\]`],
        ['取极限', tex`原级数绝对收敛。若只要正整数项，从双边级数减去 \(n=0\) 项 \(1/a^2\) 并除以 \(2\)。`, tex`\[\sum_{n\in\mathbb{Z}}\frac{1}{n^2+a^2}=\frac{\pi\coth(\pi a)}{a}\]`]
      ]
    },
    {
      id: 'log-semicircle',
      subject: 'integral',
      title: '对数凹口半圆：一箭双雕求两个积分',
      keywords: '对数 ln log 半圆 凹口 支割线 负虚轴 实部 虚部',
      question: tex`设 \(a>0\)，求 \(\displaystyle I(a)=\int_0^\infty\frac{\ln x}{x^2+a^2}\,\mathrm dx\)。`,
      hint: tex`把对数的支割线放在负虚轴 \(( -i\infty, 0 ]\)，这样整个闭上半平面除原点外都解析！`,
      steps: [
        ['选定负虚轴割线', tex`定义 \(\operatorname{Log}z=\ln|z|+i\arg z\)，取 \(\arg z\in(-\frac\pi2,\frac{3\pi}2)\)。在闭上半平面挖去原点小圆 \(|z|=\varepsilon\) 后，\(f(z)=\frac{\operatorname{Log}z}{z^2+a^2}\) 仅在 \(z=ia\) 有唯一一阶极点。`, tex`正实轴上 \(\arg z=0\)，负实轴上 \(\arg z=\pi\)。`],
        ['合并正负实轴', tex`对负实轴段令 \(x=-u\)（\(u\) 从 \(R\) 走到 \(\varepsilon\)），注意 \(\operatorname{Log}(-u)=\ln u+i\pi\)，方向与负号相消。`, tex`两段实轴之和为 \(\displaystyle 2\int_\varepsilon^R\frac{\ln u}{u^2+a^2}\,\mathrm du + i\pi\int_\varepsilon^R\frac{\mathrm du}{u^2+a^2}\)。`],
        ['估计大小弧消失', tex`在半径 \(R\) 的大弧上，模长受 \(\frac{\sqrt{\ln^2 R+\pi^2}}{R^2-a^2}\) 控制，乘弧长 \(\pi R\) 后趋于 \(0\)；原点小弧长 \(\pi\varepsilon\)，乘 \(|\ln\varepsilon|\) 同样在 \(\varepsilon\to 0\) 时趋于 \(0\)。`, tex`\[\pi R\frac{\ln R}{R^2-a^2}\to 0,\qquad \pi\varepsilon|\ln\varepsilon|\to 0\]`],
        ['分离实部与虚部', tex`在 \(z=ia\) 处的留数为 \(\frac{\ln a+i\pi/2}{2ia}\)，乘以 \(2\pi i\) 得 \(\frac{\pi\ln a}{a}+i\frac{\pi^2}{2a}\)。比较等式两边实部即得所求，虚部还顺带验证了 \(\int_0^\infty\frac{\mathrm dx}{x^2+a^2}=\frac{\pi}{2a}\)！`, tex`\[\int_0^\infty\frac{\ln x}{x^2+a^2}\,\mathrm dx=\frac{\pi\ln a}{2a}\]`]
      ]
    },
    {
      id: 'nyquist-argument',
      subject: 'counting',
      title: '用辐角原理推导奈奎斯特稳定判据',
      keywords: '奈奎斯特 nyquist 稳定性 控制 反馈 辐角原理 右半平面 极点',
      question: tex`已知开环传递函数 \(L(s)=\frac{K}{(s+1)^3}\)（\(K>0\)），用辐角原理求使闭环特征方程 \(1+L(s)=0\) 在右半平面无零点的 \(K\) 范围。`,
      hint: tex`取包围右半平面的 D 形围道，看 \(L(i\omega)\) 何时穿过负实轴并包住临界点 \(-1\)。`,
      steps: [
        ['建立 D 形围道与辐角原理', tex`沿虚轴从 \(-iR\) 走到 \(+iR\) 再沿右半大圆回到 \(-iR\)，构成顺时针包围右半平面的围道 \(D_R\)。\(1+L(s)\) 在右半平面没有开环极点（\(P=0\)），因此 \(1+L(D_R)\) 顺时针绕原点的圈数 \(N\) 恰好等于闭环不稳定极点数 \(Z\)。`, tex`\[Z = N + P = N\]`],
        ['平移临界点至 −1', tex`\(1+L(s)\) 绕原点 \(0\) 转圈，等价于开环奈奎斯特曲线 \(L(i\omega)\) 绕临界点 \(-1\) 转圈。无穷远半圆上 \(L(s)\to 0\)，不贡献绕数。`, tex`只需追踪虚轴像曲线 \(L(i\omega)=\frac{K}{(1+i\omega)^3}\)。`],
        ['求负实轴交点', tex`当 \(\arg((1+i\omega)^3)=\pi\) 即 \(3\arctan\omega=\pi\) 时，\(\omega=\sqrt3\)，此时 \((1+i\sqrt3)^3=-8\)，故交点位于实轴 \(-K/8\) 处。`, tex`\[L(i\sqrt3)=-\frac{K}{8}\]`],
        ['得出稳定阈值', tex`当 \(0<K<8\) 时交点 \(-K/8>-1\)，曲线未包住 \(-1\)（\(N=0\implies Z=0\)，闭环稳定）；当 \(K>8\) 时曲线顺时针绕 \(-1\) 两圈（\(Z=2\) 个不稳定极点，系统发散）。`, tex`\[\text{闭环稳定} \iff 0 < K < 8\]`]
      ]
    }
  ];

const followUps = ['sech-scale','keyhole-integral','principal-value','fourier-cos','trig-unit-circle','quartic-real',
  'annulus-coefficient','sine-order','infinity-both','argument-principle','rouche-count','infinity-pair',
  'keyhole-integral','argument-principle'];
(() => {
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
  const saved = read('advanced', {});
  const revealedById = new Map(workedExamples.map(({id,steps})=>[id,
    Number.isInteger(saved[id]) && saved[id]>=0 && saved[id]<=steps.length ? saved[id] : 0]));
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
      <a class="practice-link" href="#question-${followUps[workedExamples.indexOf(example)]}">独立练一道相关题 →</a>
    `;

    article.querySelector('.worked-category').textContent = subjects[example.subject];
    article.querySelector('#worked-title').textContent = example.title;
    article.querySelector('.worked-question').textContent = example.question;
    article.querySelector('.worked-hint p').textContent = example.hint;

    const stepList = article.querySelector('.worked-steps');
    const stepItems = example.steps.map(([title, explanation, formula]) => {
      const item = document.createElement('li');
      const heading = document.createElement('h4');
      const body = document.createElement('p');
      const equation = document.createElement('p');
      heading.textContent = title;
      body.textContent = explanation;
      equation.className = 'worked-equation';
      equation.textContent = formula;
      item.append(heading, body, equation);
      return item;
    });
    stepList.append(...stepItems);
    const next = article.querySelector('.worked-next');
    const toggle = article.querySelector('.worked-toggle');
    const progress = article.querySelector('.worked-progress');

    function showSteps(revealed, save = true) {
      revealedById.set(example.id, revealed);
      if (save) {
        write('advanced',Object.fromEntries(revealedById));
        savePosition('worked-' + example.id,'继续进阶例题');
      }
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

    showSteps(revealedById.get(example.id) ?? 0, false);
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
