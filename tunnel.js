// A live 2D wind tunnel: lattice Boltzmann method, D2Q9, with a small
// Smagorinsky eddy viscosity to keep it stable while the obstacle is dragged.
const $ = (id) => document.getElementById(id);
const CX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const CY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const WT = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];
const NU = 0.012; // viscosity in lattice units

export function createTunnel() {
  const canvas = $('tunnel-canvas');
  const ctx = canvas.getContext('2d');
  const phone = matchMedia('(max-width: 640px)').matches;
  const NX = phone ? 150 : 240, NY = phone ? 100 : 96, N = NX * NY;
  let f = new Float32Array(N * 9), g = new Float32Array(N * 9);
  const ux = new Float32Array(N), uy = new Float32Array(N), rho = new Float32Array(N), curl = new Float32Array(N);
  const solid = new Uint8Array(N);
  const small = document.createElement('canvas');
  small.width = NX; small.height = NY;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(NX, NY);

  let shape = 'cylinder', view = 'vorticity', wind = 0.1, size = 10;
  let ox = NX * 0.22, oy = NY * 0.5, running = false, raf = 0;

  const dots = Array.from({ length: phone ? 260 : 520 }, () => ({ x: Math.random() * NX, y: Math.random() * NY, trail: [] }));

  function eq(i, r, u, v, out) {
    const uu = 1.5 * (u * u + v * v);
    for (let q = 0; q < 9; q++) {
      const cu = 3 * (CX[q] * u + CY[q] * v);
      out[i * 9 + q] = WT[q] * r * (1 + cu + 0.5 * cu * cu - uu);
    }
  }
  function inside(dx, dy) {
    const s = size;
    if (shape === 'cylinder') return dx * dx + dy * dy < s * s;
    if (shape === 'square') return Math.abs(dx) < s * 0.88 && Math.abs(dy) < s * 0.88;
    if (shape === 'plate') return Math.abs(dx) < 1.6 && Math.abs(dy) < s;
    // NACA 0015 at 14 degrees
    const a = 0.244, c = s * 4.2;
    const X = (dx * Math.cos(a) + dy * Math.sin(a)) / c + 0.4, Y = (-dx * Math.sin(a) + dy * Math.cos(a)) / c;
    if (X < 0 || X > 1) return false;
    return Math.abs(Y) < Math.max(0.75 * (0.2969 * Math.sqrt(X) - 0.126 * X - 0.3516 * X * X + 0.2843 * X ** 3 - 0.1015 * X ** 4), 0.9 / c);
  }
  function stamp() {
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, was = solid[i], now = inside(x - ox, y - oy) ? 1 : 0;
      if (was && !now) eq(i, 1, wind * 0.5, 0, f); // cells the obstacle has just left
      solid[i] = now;
    }
    // Reynolds number from the height that faces the wind
    const high = shape === 'airfoil' ? size * 4.2 : 2 * size;
    $('t-re').textContent = `Reynolds number: about ${Math.round((wind * high) / NU / 5) * 5}.`;
  }
  function reset() {
    for (let i = 0; i < N; i++) {
      const y = (i / NX) | 0, x = i % NX;
      // A slight push off-centre so the vortices start sooner
      const kick = 0.06 * Math.exp(-(((x - ox - size * 3.5) / 14) ** 2) - ((y - oy) / 12) ** 2);
      eq(i, 1, wind, kick, f);
    }
    stamp();
  }

  function step() {
    // Collide
    const tau0 = 3 * NU + 0.5;
    for (let i = 0; i < N; i++) {
      if (solid[i]) continue;
      const k = i * 9;
      let r = 0, u = 0, v = 0;
      for (let q = 0; q < 9; q++) { const a = f[k + q]; r += a; u += a * CX[q]; v += a * CY[q]; }
      u /= r; v /= r;
      const sp = Math.hypot(u, v);
      if (sp > 0.25) { u *= 0.25 / sp; v *= 0.25 / sp; }
      rho[i] = r; ux[i] = u; uy[i] = v;
      const uu = 1.5 * (u * u + v * v);
      let pxx = 0, pyy = 0, pxy = 0;
      const e = step.e;
      for (let q = 0; q < 9; q++) {
        const cu = 3 * (CX[q] * u + CY[q] * v);
        e[q] = WT[q] * r * (1 + cu + 0.5 * cu * cu - uu);
        const d = f[k + q] - e[q];
        pxx += d * CX[q] * CX[q]; pyy += d * CY[q] * CY[q]; pxy += d * CX[q] * CY[q];
      }
      const P = Math.sqrt(pxx * pxx + pyy * pyy + 2 * pxy * pxy);
      const om = 1 / (0.5 * (tau0 + Math.sqrt(tau0 * tau0 + 18 * 1.414 * 0.0036 * P / r)));
      for (let q = 0; q < 9; q++) f[k + q] += om * (e[q] - f[k + q]);
    }
    // Stream, bouncing back off the obstacle. Top and bottom wrap round.
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x;
      if (solid[i]) continue;
      const k = i * 9;
      for (let q = 0; q < 9; q++) {
        const sx = x - CX[q];
        if (sx < 0 || sx >= NX) { g[k + q] = f[k + q]; continue; }
        const j = ((y - CY[q] + NY) % NY) * NX + sx;
        g[k + q] = solid[j] ? f[k + OPP[q]] : f[j * 9 + q];
      }
    }
    [f, g] = [g, f];
    // Wind enters on the left and leaves freely on the right
    for (let y = 0; y < NY; y++) {
      eq(y * NX, 1, wind, 0, f);
      const a = (y * NX + NX - 1) * 9, b = a - 9;
      for (let q = 0; q < 9; q++) f[a + q] = f[b + q];
    }
  }
  step.e = new Float32Array(9);

  function draw() {
    const d = img.data;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = y * NX + x, p = i * 4;
      let R = 0, G = 0, B = 90;
      if (!solid[i]) {
        if (view === 'speed') {
          const t = Math.min(Math.hypot(ux[i], uy[i]) / (wind * 1.6), 1);
          R = 255 * t ** 1.8; G = 30 + 200 * t ** 1.5; B = 110 + 60 * t - 120 * t ** 4;
        } else {
          const l = x > 0 ? i - 1 : i, r = x < NX - 1 ? i + 1 : i, u = y > 0 ? i - NX : i, o = y < NY - 1 ? i + NX : i;
          curl[i] = uy[r] - uy[l] - (ux[o] - ux[u]);
          const c = Math.max(-1, Math.min(1, (curl[i] / wind) * 3.2)), m = Math.abs(c) ** 0.8;
          if (c > 0) { R = 255 * m; G = 205 * m; B = 105 - 60 * m; } else { R = 90 * m; G = 210 * m; B = 105 + 150 * m; }
        }
      }
      d[p] = R; d[p + 1] = G; d[p + 2] = B; d[p + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);
    const w = canvas.width, h = canvas.height, sx = w / NX, sy = h / NY;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, w, h);

    // Smoke carried by the flow
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = Math.max(1, w / 900);
    ctx.beginPath();
    for (const p of dots) {
      const i = (p.y | 0) * NX + (p.x | 0);
      if (p.x < 0 || p.x >= NX - 1 || p.y < 0 || p.y >= NY || solid[i] || Math.random() < 0.002) {
        p.x = Math.random() < 0.7 ? Math.random() * 6 : Math.random() * NX; p.y = Math.random() * NY; p.trail.length = 0; continue;
      }
      p.trail.push(p.x, p.y);
      if (p.trail.length > 16) p.trail.splice(0, 2);
      p.x += ux[i] * STEPS; p.y += uy[i] * STEPS;
      for (let q = 0; q < p.trail.length; q += 2) ctx[q ? 'lineTo' : 'moveTo'](p.trail[q] * sx, p.trail[q + 1] * sy);
    }
    ctx.stroke();

    // The obstacle, drawn smoothly over its blocky cells
    ctx.fillStyle = '#ffe81a';
    ctx.save();
    ctx.scale(sx, sy);
    ctx.translate(ox + 0.5, oy + 0.5);
    ctx.beginPath();
    if (shape === 'cylinder') ctx.arc(0, 0, size + 0.5, 0, 7);
    else if (shape === 'square') ctx.rect(-size * 0.92, -size * 0.92, size * 1.84, size * 1.84);
    else if (shape === 'plate') ctx.rect(-2, -size - 0.4, 4, size * 2 + 0.8);
    else {
      ctx.rotate(0.244);
      const c = size * 4.2, T = (X) => c * Math.max(0.75 * (0.2969 * Math.sqrt(X) - 0.126 * X - 0.3516 * X * X + 0.2843 * X ** 3 - 0.1015 * X ** 4), 0.008);
      for (let k = 0; k <= 40; k++) ctx.lineTo((k / 40 - 0.4) * c, -T(k / 40));
      for (let k = 40; k >= 0; k--) ctx.lineTo((k / 40 - 0.4) * c, T(k / 40));
    }
    ctx.fill();
    ctx.restore();
  }

  const STEPS = 10;
  let budget = STEPS;
  function loop() {
    if (!running) return;
    const t = performance.now();
    for (let s = 0; s < budget; s++) step();
    const ms = performance.now() - t;
    // Fewer steps per frame on slow phones, so dragging stays smooth
    if (ms > 22 && budget > 3) budget--; else if (ms < 9 && budget < STEPS) budget++;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function fit() {
    const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
    if (r.width) { canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k); }
  }

  /* ---------- Controls ---------- */
  function place(x, y) {
    ox = Math.max(NX * 0.08, Math.min(NX * 0.75, x));
    oy = Math.max(size + 2, Math.min(NY - size - 3, y));
    stamp();
  }
  let grab = null;
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * NX, ((e.clientY - r.top) / r.height) * NY]; };
  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = spot(e);
    grab = Math.hypot(x - ox, y - oy) < size * 2.2 ? [ox - x, oy - y] : [0, 0];
    canvas.setPointerCapture(e.pointerId);
    place(x + grab[0], y + grab[1]);
  });
  canvas.addEventListener('pointermove', (e) => { if (grab) { const [x, y] = spot(e); place(x + grab[0], y + grab[1]); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
  canvas.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
    if (d) { e.preventDefault(); place(ox + d[0], oy + d[1]); }
  });
  $('t-shape').addEventListener('change', (e) => { shape = e.target.value; place(ox, oy); });
  $('t-view').addEventListener('change', (e) => { view = e.target.value; });
  $('t-wind').addEventListener('input', (e) => { wind = e.target.value / 100; stamp(); });
  $('t-size').addEventListener('input', (e) => { size = Number(e.target.value); place(ox, oy); });
  $('t-reset').addEventListener('click', () => { ox = NX * 0.22; oy = NY * 0.5; reset(); });
  addEventListener('resize', fit);

  reset();
  return {
    start() { fit(); if (!running) { running = true; loop(); } },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
