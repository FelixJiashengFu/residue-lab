// Unit circle, simple pole at the real coordinate a.
export function orbitResult(a, direction) {
  const distance = Math.abs(a);
  return distance === 1 ? null : distance < 1 ? direction : 0;
}

// Integral of z^n dz along the unit circle from angle 0 to t, in radians.
export function partialIntegral(n,t) {
  const k = n + 1;
  if (!k) return { re: 0, im: t };
  return { re: -2 * Math.sin(k*t/2)**2 / k, im: Math.sin(k*t)/k };
}

export function arrowTransform(cx, cy, radius, direction, angle = Math.PI/4) {
  const x = cx + radius*Math.cos(angle);
  const y = cy - radius*Math.sin(angle);
  return `translate(${x} ${y}) rotate(${-angle*180/Math.PI - direction*90})`;
}
