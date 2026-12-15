import { orbitResult, arrowTransform, partialIntegral } from './geometry.js';

const tex = String.raw;
const el = id => document.getElementById(id);
function mountOrbit() {
  const range = el('orbit-input');
  const plot = el('orbit-plot');
  const toggle = el('orbit-flip');
  const presets = [...document.querySelectorAll('[data-orbit]')];
  let direction = 1;
  function draw() {
    const a = range.valueAsNumber / 10;
    const turns = orbitResult(a,direction);
    const turn = direction === 1 ? '逆时针' : '顺时针';
    const status = turns === null ? 1 : turns ? 0 : 2;
    const explanation = [
      tex`\(|a|<1\)，留数为 \(1\)，绕数为 \(${direction}\)。`,
      tex`\(|a|=1\)，极点在圆周上。普通围道积分未定义。`,
      tex`\(|a|>1\)，极点在圈外，圆内处处解析。`
    ][status];
    range.setAttribute('aria-valuetext', `${a}，${presets[status].textContent}`);
    el('orbit-value').textContent = tex`\(a=${a.toFixed(1)}\)`;
    el('orbit-arrow').setAttribute('transform', arrowTransform(245,134,100,direction));
    el('orbit-dot').setAttribute('transform', `translate(${245+a*100} 134)`);
    el('orbit-description').textContent = `${turn}单位圆，实轴上的极点在 ${a}，${presets[status].textContent}。`;
    toggle.textContent = (direction > 0 ? '↺ ' : '↻ ') + turn;
    toggle.setAttribute('aria-label','反转方向，当前为' + turn);
    presets.forEach((button,i) => button.setAttribute('aria-pressed',String(i===status)));
    el('orbit-integral').textContent = turns === null ? '路径穿过极点' :
      tex`\(\displaystyle\oint_C f(z)\,\mathrm dz=${turns ? (turns<0?'-':'')+'2\\pi i' : '0'}\)`;
    el('orbit-why').textContent = explanation;
  }
  range.addEventListener('input',draw);
  toggle.addEventListener('click',() => {direction *= -1; draw();});
  presets.forEach(button => button.addEventListener('click',() => {range.value=button.dataset.orbit; draw();}));
  function coordinates(event) {
    const pt = new DOMPoint(event.clientX,event.clientY);
    return pt.matrixTransform(plot.getScreenCTM().inverse());
  }
  function setFromPointer(event) {
    const x = Math.round((coordinates(event).x - 245)/10);
    if (range.valueAsNumber !== x) { range.value = x; draw(); }
  }
  plot.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button || Math.abs(coordinates(event).y-134)>32) return;
    plot.setPointerCapture(event.pointerId);
    setFromPointer(event);
  });
  plot.addEventListener('pointermove', event => {
    if (plot.hasPointerCapture(event.pointerId)) setFromPointer(event);
  });
  draw();
}

function mountPhasors() {
  const root = el('phasor-lab');
  root.innerHTML = tex`
    <div class="phasor-heading">
      <div><span class="tiny-label">沿单位圆逐段相加</span>
        <h3>绕完一圈，哪些项会抵消？</h3>
        <p>令 \(z=e^{it}\)，则 \(z^n\,\mathrm dz=i e^{i(n+1)t}\,\mathrm dt\)。第一张图沿圆走，第二张图追踪从起点到当前位置的累计积分。切换幂次，比较两条轨迹。</p>
      </div>
      <div id="power-pick" role="group" aria-label="选择幂次">${[-3,-2,-1,0,1,2].map(n=>tex`<button type="button" data-n="${n}"><span class="sr-only">幂次 n 等于 ${n}</span><span aria-hidden="true">\(n=${n}\)</span></button>`).join('')}</div>
    </div>
    <div class="phasor-graphs">
      <figure><figcaption>路径上的点 \(z(t)\)</figcaption>
        <svg viewBox="0 0 320 236" role="img" aria-label="沿单位圆逆时针前进的点">
          <path class="axes" d="M23 118H297M160 12V224"/><circle cx="160" cy="118" r="87" class="ghost"/>
          <path class="trace orange-line" id="walked"/><path class="ray" id="spoke"/>
          <circle id="walker" r="6" fill="#ff9e78"/>
          <text x="258" y="136">1</text><text x="283" y="108">Re</text><text x="168" y="19">Im</text>
        </svg>
      </figure>
      <figure><figcaption>累计积分 \(J(t)=\int_0^t i e^{i(n+1)s}\,\mathrm ds\)</figcaption>
        <svg viewBox="0 0 320 236" role="img" aria-labelledby="trace-title trace-info">
          <title id="trace-title">复平面上的累计积分轨迹，比例随幂次调整</title><desc id="trace-info"></desc>
          <path class="axes" id="sum-axes"/><path class="ghost" id="sum-full"/>
          <path class="trace mint-line" id="sum-trace"/><circle fill="#94eddd" id="sum-end" r="6"/>
          <text id="sum-label"></text><text id="real-axis" x="288" y="107">Re</text><text id="imag-axis">Im</text>
        </svg>
      </figure>
    </div>
    <div class="phasor-controls">
      <button type="button" id="phase-play">演示一圈</button>
      <label for="phase-angle">角度 <output id="angle-text" for="phase-angle"></output></label>
      <input type="range" id="phase-angle" min="0" max="360" step="1" value="180">
      <button type="button" data-angle="90">四分之一圈</button><button type="button" data-angle="360">走完一圈</button>
    </div>
    <div class="phasor-result"><div id="phase-live"></div><p id="phase-why"></p></div>
    <details class="phase-proof"><summary>把图上的轨迹推导出来</summary>
      <p>这里 \(t\) 用弧度。由 \(\mathrm dz=i e^{it}\mathrm dt\)，幂次增加 \(1\)。记 \(k=n+1\)，则</p>
      \[J(t)=\begin{cases}it,&k=0,\\[3pt]\dfrac{e^{ikt}-1}{k},&k\ne0.\end{cases}\]
      <p>若 \(k\) 是非零整数，走到 \(2\pi\) 时有 \(e^{2\pi ik}=1\)，累计积分回到原点。若 \(k=0\)，每一小段的贡献都沿正虚轴，合计 \(2\pi i\)。两张图独立缩放，第二张图显示积分值。</p>
    </details>`;
  const slider = el('phase-angle');
  const play = el('phase-play');
  const tau = Math.PI * 2;
  let n = -1;
  let frame = 0;
  let origin, scale, curve;
  const point = (x,y) => `${x.toFixed(2)},${y.toFixed(2)}`;
  const locationAt = (deg) => {
    const v = partialIntegral(n, deg*tau/360);
    return [origin[0]+v.re*scale, origin[1]-v.im*scale];
  };
  const dot = (id,x,y) => {el(id).setAttribute('cx',x); el(id).setAttribute('cy',y);};
  const label = (id,x,y,text) => {
    el(id).setAttribute('x',x);
    el(id).setAttribute('y',y);
    el(id).textContent = text;
  };
  const walk = Array.from({length:361},(_,deg) => point(160+87*Math.cos(deg*tau/360),118-87*Math.sin(deg*tau/360)));
  const path = (points,i) => 'M' + points.slice(0,i+1).join(' L');
  function draw() {
    const angle = slider.valueAsNumber;
    const rad = angle*tau/360;
    const x = 160 + 87*Math.cos(rad), y = 118 - 87*Math.sin(rad);
    el('walked').setAttribute('d',path(walk,angle));
    el('spoke').setAttribute('d',`M160 118 L${x} ${y}`);
    dot('walker',x,y);
    el('sum-trace').setAttribute('d',path(curve,angle));
    dot('sum-end',...locationAt(angle));
    el('angle-text').textContent = angle+'°';
    slider.setAttribute('aria-valuetext',angle+' 度');
    const {re,im} = partialIntegral(n,rad);
    const pretty = v => Number(v.toFixed(3));
    const value = angle === 360 ? (n === -1 ? tex`=2\pi i` : '=0') :
      angle === 0 ? '=0' : tex`\approx ${pretty(re)} ${pretty(im)<0?'-':'+'} ${pretty(Math.abs(im))}i`;
    el('trace-info').textContent = `走过 ${angle} 度，累计积分实部约为 ${pretty(re)}，虚部约为 ${pretty(im)}。`;
    if (!frame || angle%6===0 || angle===360) el('phase-live').textContent = tex`\(J(t)${value}\)`;
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = slider.valueAsNumber > 0 && slider.valueAsNumber < 360 ? '继续演示' : '演示一圈';
  }
  function setPower(power) {
    stop();
    n = power;
    const k = n + 1;
    origin = k ? [160+Math.sign(k)*82,118] : [160,209];
    scale = k ? 82*Math.abs(k) : 171/tau;
    curve = walk.map((_,i)=>point(...locationAt(i)));
    const [ox,oy] = origin;
    el('sum-axes').setAttribute('d', `M23 ${oy}H297 M${ox} 12 V224`);
    el('sum-full').setAttribute('d',path(curve,360));
    label('sum-label',ox+8,oy+17,'0');
    label('imag-axis',ox+9,20,'Im');
    el('real-axis').setAttribute('y',oy-10);
    el('phase-why').textContent = k ?
      tex`\(n+1=${k}\)。走满一圈时，累计积分轨迹绕自己的圆心${k<0?'顺':'逆'}时针转 ${Math.abs(k)} 圈，终点回到 \(0\)。` :
      tex`\(n+1=0\)，方向不再转动。每一步的贡献都沿正虚轴累加，走满一圈得到 \(2\pi i\)。`;
    root.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n)===n)));
    draw();
  }
  const originalTerms = ['minus3','minus2','minus1','zero','plus1','plus2'];
  document.querySelectorAll('.series-term').forEach(b => b.addEventListener('click', () => setPower(originalTerms.indexOf(b.dataset.term)-3)));
  root.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => {
    const n = Number(b.dataset.n);
    const linked = document.querySelector(`.series-term[data-term="${originalTerms[n+3]}"]`);
    if (linked) linked.click();
    else setPower(n);
  }));
  slider.addEventListener('input', () => {stop(); draw();});
  root.querySelectorAll('[data-angle]').forEach(b => b.addEventListener('click', () => {slider.value=b.dataset.angle; stop(); draw();}));
  play.addEventListener('click', () => {
    if (frame) { stop(); draw(); return; }
    const start = slider.valueAsNumber === 360 ? 0 : slider.valueAsNumber;
    const startTime = performance.now();
    play.textContent = '暂停演示';
    function animate(t) {
      const angle = Math.min(360,start + Math.floor((t-startTime)*0.06));
      if (angle !== slider.valueAsNumber) { slider.value = angle; draw(); }
      if (angle === 360) stop();
      else frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  });
  document.addEventListener('visibilitychange', () => {if (document.hidden && frame) {stop(); draw();}});
  setPower(-1);
  play.textContent = '演示一圈';
  slider.value = 360;
  draw();
}
mountOrbit();
mountPhasors();
