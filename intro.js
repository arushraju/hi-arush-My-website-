// The loading screen: air flows past the sun and sheds vortices behind it.
// Moving the pointer stirs the air.
export function startIntro(canvas, orbit) {
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, k, cx, cy, R, dots = [], swirls = [], raf = 0, last = 0, born = 0, side = 1, speed = 1, shown = 0, goal = 0;
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, power: 0 };

  function fit() {
    k = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * k; canvas.height = H * k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = '#05052b';
    ctx.fillRect(0, 0, W, H);
    const a = canvas.getBoundingClientRect(), o = orbit.getBoundingClientRect();
    cx = o.left - a.left + o.width / 2; cy = o.top - a.top + o.height / 2; R = o.width * 0.27;
    dots = Array.from({ length: Math.min(900, Math.round((W * H) / 1100)) }, () => ({ x: Math.random() * W, y: Math.random() * H, c: Math.random() }));
  }
  const v = [0, 0];
  function velocity(x, y) {
    // Ideal flow past a cylinder
    const dx = x - cx, dy = y - cy, r2 = Math.max(dx * dx + dy * dy, R * R * 0.6), U = 95 * speed, q = (R * R) / (r2 * r2);
    v[0] = U * (1 - q * (dx * dx - dy * dy));
    v[1] = -U * 2 * q * dx * dy;
    for (const s of swirls) {
      const a = x - s.x, b = y - s.y, d = a * a + b * b, f = (s.g * Math.min(s.age, 1)) / (d + s.r * s.r);
      v[0] -= b * f; v[1] += a * f;
    }
    if (pointer.power > 0.01) {
      const a = x - pointer.x, b = y - pointer.y, f = Math.exp(-(a * a + b * b) / 5000) * pointer.power;
      v[0] += pointer.vx * f - b * f * 2; v[1] += pointer.vy * f + a * f * 2;
    }
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 1000, 0.05) || 0.016;
    last = t;
    shown += (goal - shown) * Math.min(1, dt * 4);
    orbit.querySelector('.arm').style.transform = `rotate(${shown * 360}deg)`;

    born += dt * speed;
    if (born > 0.85) {
      born = 0; side = -side;
      swirls.push({ x: cx + R * 1.3, y: cy + side * R * 0.62, g: -side * 95 * R * 1.15, r: R * 0.55, age: 0 });
    }
    for (const s of swirls) { s.x += 66 * speed * dt; s.age += dt; s.r += 3 * dt; }
    swirls = swirls.filter((s) => s.x < W + 200);
    pointer.power *= 0.96;

    ctx.fillStyle = 'rgba(5, 5, 43, .07)';
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 1.3;
    for (const [from, to, colour] of [[0, 0.72, 'rgba(150, 170, 255, .55)'], [0.72, 0.9, 'rgba(90, 210, 255, .7)'], [0.9, 1.01, 'rgba(255, 205, 60, .8)']]) {
      ctx.strokeStyle = colour;
      ctx.beginPath();
      for (const p of dots) {
        if (p.c < from || p.c >= to) continue;
        velocity(p.x, p.y);
        const x = p.x + v[0] * dt, y = p.y + v[1] * dt;
        ctx.moveTo(p.x, p.y); ctx.lineTo(x, y);
        p.x = x; p.y = y;
        if (x > W + 5 || x < -60 || y < -20 || y > H + 20 || Math.random() < 0.002) { p.x = Math.random() < 0.75 ? -5 : Math.random() * W; p.y = Math.random() * H; }
      }
      ctx.stroke();
    }
  }
  function stir(e) {
    pointer.vx = (pointer.vx + e.movementX * 30) * 0.6; pointer.vy = (pointer.vy + e.movementY * 30) * 0.6;
    const a = canvas.getBoundingClientRect();
    pointer.x = e.clientX - a.left; pointer.y = e.clientY - a.top; pointer.power = 1;
  }
  fit();
  addEventListener('resize', fit);
  addEventListener('pointermove', stir);
  if (calm) { for (let i = 0; i < 90; i++) frame(i * 16); cancelAnimationFrame(raf); } else raf = requestAnimationFrame(frame);

  return {
    progress(p) { goal = p; if (calm) orbit.querySelector('.arm').style.transform = `rotate(${p * 360}deg)`; },
    rush() { speed = 5; },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('pointermove', stir); },
  };
}
