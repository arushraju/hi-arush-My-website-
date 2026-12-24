// The 3D globe: scene, camera moves, picking and labels.
import * as THREE from './lib/three-bundle.js';
const { OrbitControls, GLTFLoader, MeshoptDecoder } = THREE;

const MODEL = './globe.glb';
const MODEL_BYTES = 1868452; // used when the server does not send a file size
const SKY = ['px', 'nx', 'py', 'ny', 'pz', 'nz'].map((n) => `./The_Globe_Media/${n}.png`);
const GLOBE_RADIUS = 2.75;
const SPIN = 0.12; // radians per second

// THE BANNER VIDEO: save your video with this name and it plays on the big sign.
// Without it, the sign shows your name.
const BANNER = './The_Globe_Media/banner.mp4';

// Where each section sits on the globe: latitude and longitude
const PLACES = { projects: [36, 160], career: [2, 4], hobby: [42, -4], journal: [-6, -96], training: [0, 99] };

export async function createGlobe({ canvas, labels, spots, onProgress, onPick, onFirstTouch }) {
  // Throws when the device has no WebGL. app.js then shows the simple version.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const touch = matchMedia('(pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ratio = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = !touch;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05052b);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 400);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.08, minDistance: 4.6, maxDistance: 17 });

  /* ---------- Light ---------- */
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x4a3a90, 0.62));
  const sun = new THREE.DirectionalLight(0xfff1d8, 0.62);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 });
  sun.shadow.normalBias = 0.03;
  camera.add(sun, sun.target); // the light follows the viewer, so the side you look at is always lit
  sun.position.set(-5, 5, 2);
  sun.target.position.set(0, 0, -9);
  scene.add(camera);

  /* ---------- Sky ---------- */
  const stars = makeStars();
  scene.add(stars);
  // Your own sky replaces the drawn stars once its six pictures arrive
  new THREE.CubeTextureLoader().load(SKY, (tex) => {
    scene.background = tex;
    stars.visible = false;
  }, undefined, () => {});

  /* ---------- Model ---------- */
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise((resolve, reject) => {
    loader.load(MODEL, resolve, (e) => onProgress(Math.min(e.loaded / (e.total || MODEL_BYTES), 1)), reject);
  });
  const model = gltf.scene;
  const world = new THREE.Group();
  world.add(model, makeAir());
  scene.add(world);

  const sign = model.getObjectByName('Sign_Board');
  const board = paintSign(sign);

  const mixer = new THREE.AnimationMixer(model);
  const actions = gltf.animations.map((clip) => mixer.clipAction(clip).play());

  // Blender names such as "Cylinder.001" lose their dot when three.js loads them
  const clean = (n) => THREE.PropertyBinding.sanitizeNodeName(n);
  const owner = new Map();
  const groups = new Map();
  for (const it of spots) {
    const nodes = it.objects.map((n) => model.getObjectByName(clean(n))).filter(Boolean);
    if (!nodes.length) console.warn(`No object in the model for "${it.title}"`);
    const mats = [];
    const own = new Map();
    for (const node of nodes) {
      node.traverse((o) => {
        if (!o.isMesh || owner.has(o)) return;
        owner.set(o, it.id);
        // Each project gets its own materials, so only that project lights up
        if (!own.has(o.material)) { own.set(o.material, o.material.clone()); mats.push(own.get(o.material)); own.get(o.material).userData.base = o.material.color.clone(); }
        o.material = own.get(o.material);
      });
    }
    groups.set(it.id, { it, nodes, mats, spot: new THREE.Vector3(), label: makeLabel(it) });
  }
  const meshes = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    meshes.push(o);
    o.castShadow = owner.has(o);
    o.receiveShadow = true;
  });

  // Many objects shrink to nothing and grow back in their Blender animation.
  // Find the moment each one is biggest: that gives its position, and the pose to hold while its card is open.
  const box = new THREE.Box3(), size = new THREE.Vector3();
  for (const g of groups.values()) Object.assign(g, { best: 0, min: Infinity, max: 0, path: new THREE.Box3() });
  for (let t = 0; t < 8.3; t += 0.35) {
    mixer.setTime(t);
    model.updateMatrixWorld(true);
    for (const g of groups.values()) {
      box.makeEmpty();
      g.nodes.forEach((n) => box.expandByObject(n));
      const d = box.isEmpty() ? 0 : box.getSize(size).length();
      if (d) g.path.expandByPoint(box.getCenter(new THREE.Vector3()));
      g.min = Math.min(g.min, d);
      if (d > g.max * 1.001) { g.max = d; g.best = t; box.getCenter(g.spot); }
    }
  }
  mixer.setTime(0);
  for (const g of groups.values()) {
    const names = new Set();
    g.nodes.forEach((n) => n.traverse((o) => { names.add(o.name); names.add(o.uuid); }));
    // Objects that travel, like the aircraft, are followed instead
    g.travels = !g.path.isEmpty() && g.path.getSize(size).length() > 0.6;
    g.actions = g.travels || g.min < g.max * 0.75
      ? actions.filter((a) => a.getClip().tracks.some((tr) => names.has(THREE.PropertyBinding.parseTrackName(tr.name).nodeName)))
      : [];
  }
  function hold(id) {
    for (const [key, g] of groups) {
      for (const a of g.actions) {
        a.paused = key === id;
        if (a.paused && !g.travels) a.time = g.best % a.getClip().duration;
      }
    }
  }

  // Where an object is right now, in the scene
  function whereIs(g, out) {
    if (!g.travels) return world.localToWorld(out.copy(g.spot));
    const mesh = g.nodes[0].isMesh ? g.nodes[0] : g.nodes[0].getObjectByProperty('isMesh', true);
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    return mesh.localToWorld(out.copy(mesh.geometry.boundingSphere.center));
  }

  function makeLabel(it) {
    const el = document.createElement('div');
    el.className = 'label';
    el.textContent = it.label || it.title;
    labels.append(el);
    return el;
  }

  /* ---------- Size ---------- */
  let W = 1, H = 1, home = 9;
  // Slides the picture sideways or upwards without moving the camera,
  // so an open card never covers the object it describes
  const rest = { x: 0, y: -0.045 }, shift = { ...rest };
  const applyShift = () => camera.setViewOffset(W, H, shift.x * W, shift.y * H, W, H);
  const besideCard = () => (W > 760 ? { x: Math.min(230 / W, 0.25), y: 0.03 } : { x: 0, y: 0.22 });
  function resize() {
    W = innerWidth; H = innerHeight;
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
    // Step back on narrow screens so the whole globe fits
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    home = Math.min(4.75 / Math.sin(Math.atan(Math.tan(half) * Math.min(camera.aspect, 0.98))), 16);
    applyShift();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- Camera moves ---------- */
  let spin = !calm, held = false, parked = false, near = false, active = false, move = null, screen = null;
  const tmp = new THREE.Vector3();

  // Moves around the globe instead of cutting through it
  function orbitTo(dir, dist, seconds, to = rest) {
    const target = new THREE.Vector3(), s0 = { ...shift };
    move?.finish(false);
    near = false;
    const d0 = camera.position.length();
    const from = camera.position.clone().normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(from, dir.clone().normalize());
    const none = new THREE.Quaternion(), q = new THREE.Quaternion(), t0 = controls.target.clone();
    controls.enabled = false;
    return play(seconds, (k) => {
      q.slerpQuaternions(none, turn, k);
      camera.position.copy(from).applyQuaternion(q).multiplyScalar(d0 + (dist - d0) * k);
      controls.target.lerpVectors(t0, target, k);
      camera.lookAt(controls.target);
      shift.x = s0.x + (to.x - s0.x) * k;
      shift.y = s0.y + (to.y - s0.y) * k;
      applyShift();
    });
  }
  function play(seconds, frame) {
    return new Promise((resolve) => {
      let t = 0;
      move = {
        tick(dt) {
          t = calm ? 1 : Math.min(t + dt / seconds, 1);
          frame(t * t * (3 - 2 * t));
          if (t >= 1) move.finish(true);
        },
        finish(done) { move = null; controls.enabled = true; resolve(done); },
      };
    });
  }
  const awayFromPoles = (v) => { const y = THREE.MathUtils.clamp(v.y, -0.8, 0.86); return v.setY(0).normalize().multiplyScalar(Math.sqrt(1 - y * y)).setY(y); };

  async function flyTo(id) {
    held = true;
    const g = groups.get(id);
    glow(id);
    hold(id);
    if (!g) return;
    whereIs(g, tmp);
    if (Math.hypot(tmp.x, tmp.z) < 0.7) tmp.set(camera.position.x, 1.6 * Math.hypot(camera.position.x, camera.position.z), camera.position.z);
    await orbitTo(awayFromPoles(tmp.clone().normalize()), Math.max(home * (W > 760 ? 0.66 : 0.72), 5.6), 1.3, besideCard());
  }

  function flyToSection(name) {
    parked = true;
    const [la, lo] = PLACES[name].map(THREE.MathUtils.degToRad);
    const dir = new THREE.Vector3(Math.sin(lo) * Math.cos(la), Math.sin(la), Math.cos(lo) * Math.cos(la));
    const wide = name === 'projects' ? 0.95 : 0.78;
    orbitTo(awayFromPoles(world.localToWorld(dir).normalize()), Math.max(home * wide, 6), 1.4, besideCard());
  }
  function leaveSection() {
    parked = false;
    if (!held) orbitTo(awayFromPoles(camera.position.clone().normalize()), home, 1.1);
  }

  // Straight move for close-ups, where the camera leaves its orbit
  function glide(pos, look, seconds, each) {
    near = true;
    const c0 = camera.position.clone(), t0 = controls.target.clone(), s0 = { ...shift };
    controls.enabled = false;
    return play(seconds, (k) => {
      camera.position.lerpVectors(c0, pos, k);
      controls.target.lerpVectors(t0, look, Math.min(k * 1.5, 1));
      camera.lookAt(controls.target);
      shift.x = s0.x * (1 - k); shift.y = s0.y * (1 - k);
      applyShift();
      each?.(k);
    });
  }
  const fitDistance = (h, w, partH, partW) => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(h / (2 * t * partH), w / (2 * t * camera.aspect * partW));
  };

  // The snowman holds a phone. Fly over his shoulder until its screen fills the view,
  // then lay a real web page exactly over that screen.
  const inTheWay = ['Starting_Position', 'Text002'].map((n) => model.getObjectByName(n)).filter(Boolean);
  const UP = new THREE.Vector3(0, 1, 0);
  async function flyToPhone(el) {
    held = true;
    glow(null);
    const phone = model.getObjectByName('Phone');
    world.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromBufferAttribute(phone.geometry.attributes.position);
    const my = (b.max.y - b.min.y) * 0.03, mz = (b.max.z - b.min.z) * 0.05, x = b.max.x + (b.max.x - b.min.x) * 0.02;
    const corners = [[b.max.y - my, b.max.z - mz], [b.max.y - my, b.min.z + mz], [b.min.y + my, b.min.z + mz], [b.min.y + my, b.max.z - mz]]
      .map(([y, z]) => phone.localToWorld(new THREE.Vector3(x, y, z)));
    const mid = corners[0].clone().add(corners[2]).multiplyScalar(0.5);
    const across = corners[1].clone().sub(corners[0]), downward = corners[3].clone().sub(corners[0]);
    const normal = downward.clone().cross(across).normalize();
    const w = across.length(), h = downward.length();
    el.style.height = `${Math.round((390 * h) / w)}px`;
    const stand = mid.clone().addScaledVector(normal, fitDistance(h, w, 0.76, 0.88)).addScaledVector(downward, -0.02);
    const upright = downward.clone().negate().normalize();
    await orbitTo(awayFromPoles(normal.clone().setY(0).normalize().setY(0.75).normalize()), 5.8, 1.2, { x: 0, y: 0 });
    if (!held) return;
    await glide(stand, mid, 1.9, (k) => {
      camera.up.lerpVectors(UP, upright, k).normalize();
      inTheWay.forEach((o) => { o.visible = k < 0.75; });
    });
    if (!held) return;
    screen = { el, corners };
    layScreen();
  }
  function layScreen() {
    camera.updateMatrixWorld();
    const p = screen.corners.map((c) => { v.copy(c).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; });
    screen.el.style.transform = quad(390, parseFloat(screen.el.style.height), p);
  }

  async function flyToBanner() {
    held = true;
    glow(null);
    world.updateMatrixWorld(true);
    const mid = board.localToWorld(new THREE.Vector3(0, SIGN.y, SIGN.z));
    const n = board.localToWorld(new THREE.Vector3(1, SIGN.y, SIGN.z)).sub(mid).normalize();
    if (n.dot(camera.position) < 0) n.negate();
    const top = board.localToWorld(new THREE.Vector3(0, SIGN.y + 1, SIGN.z)).sub(mid).normalize();
    await orbitTo(awayFromPoles(n.clone().setY(0.35).normalize()), Math.max(home * 0.8, 6.4), 1, { x: 0, y: 0 });
    if (held) await glide(mid.clone().addScaledVector(n, fitDistance(1.17, 2.08, 0.62, 0.8)), mid, 1.2, (k) => camera.up.lerpVectors(UP, top, k).normalize());
  }

  // Called when a card or a close-up closes
  function release() {
    held = false;
    screen = null;
    glow(null);
    hold(null);
    camera.up.copy(UP);
    inTheWay.forEach((o) => { o.visible = true; });
    if (!parked) orbitTo(awayFromPoles(camera.position.clone().normalize()), home, 1.1);
  }

  // Objects that do not match the filter go dark
  const dark = new Set();
  function dim(ids) {
    dark.clear();
    ids.forEach((id) => dark.add(id));
    for (const [id, g] of groups) g.mats.forEach((m) => m.color.copy(m.userData.base).multiplyScalar(dark.has(id) ? 0.16 : 1));
  }

  function intro() {
    camera.position.set(0.6, 1, -1).normalize().multiplyScalar(home * 2.4);
    controls.target.set(0, 0, 0);
    camera.lookAt(0, 0, 0);
    orbitTo(new THREE.Vector3(0.36, 0.42, -1), home, 1.8);
  }

  /* ---------- Picking ---------- */
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hot = null, down = null, lastMove = null;

  function at(x, y) {
    pointer.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit) return null;
    if (owner.has(hit.object)) return owner.get(hit.object);
    // Small objects are hard to tap: accept a near miss
    const p = world.worldToLocal(hit.point.clone());
    let best = null, d = touch ? 0.42 : 0.2;
    for (const [id, g] of groups) { if (g.it.quiet) continue; const e = g.spot.distanceTo(p); if (e < d) { d = e; best = id; } }
    return best;
  }
  function glow(id) {
    if (hot === id) return;
    for (const [key, on] of [[hot, false], [id, true]]) {
      const g = groups.get(key);
      if (!g) continue;
      g.label.classList.toggle('hot', on);
      g.mats.forEach((m) => { m.emissive?.copy(m.userData.base).multiplyScalar(on ? 0.45 : 0); });
    }
    hot = id;
    canvas.classList.toggle('over', Boolean(id));
  }
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, many: !e.isPrimary }; onFirstTouch(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) lastMove = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerleave', () => { lastMove = null; if (!held) glow(null); });
  canvas.addEventListener('pointerup', (e) => {
    // A drag turns the globe. Only a real tap opens a card.
    const tap = down && !down.many && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8;
    down = null;
    if (!tap || held || move) return;
    const id = at(e.clientX, e.clientY);
    if (id) onPick(id);
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); active = false; });
  canvas.addEventListener('webglcontextrestored', () => { active = true; });

  /* ---------- Labels ---------- */
  const v = new THREE.Vector3(), view = new THREE.Vector3();
  function placeLabels() {
    for (const id of dark) groups.get(id).label.classList.remove('on');
    view.copy(camera.position).normalize();
    const shown = [];
    const ranked = [...groups.entries()].filter(([id, g]) => !g.it.quiet && !dark.has(id)).map(([id, g]) => {
      whereIs(g, v);
      return { id, g, facing: v.clone().normalize().dot(view), pos: v.clone().multiplyScalar(1.09).project(camera) };
    }).sort((a, b) => (b.id === hot) - (a.id === hot) || b.facing - a.facing);
    for (const { id, g, facing, pos } of ranked) {
      let x = (pos.x * 0.5 + 0.5) * W; const y = (-pos.y * 0.5 + 0.5) * H + 30; // just below the object
      const wide = g.label.offsetWidth / 2 + 6;
      x = Math.max(wide, Math.min(W - wide, x));
      const free = shown.every((s) => Math.abs(s.x - x) > s.wide + wide || Math.abs(s.y - y) > 32);
      const on = !held && !move && (id === hot || (facing > 0.62 && free));
      g.label.classList.toggle('on', on);
      if (on || facing > 0.4) g.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      if (on) shown.push({ x, y, wide });
    }
  }

  /* ---------- Frames ---------- */
  const clock = new THREE.Clock();
  let slowFrames = 0;
  function frame() {
    requestAnimationFrame(frame);
    const raw = clock.getDelta();
    if (!active || document.hidden) return;
    const dt = Math.min(raw, 0.1);
    // Sharpness drops a step on devices that cannot keep up
    if (raw > 0.045 && raw < 0.5) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); renderer.setPixelRatio(ratio); slowFrames = 0; }

    if (!calm) mixer.update(dt);
    if (spin && !held && !parked && !move && !down) world.rotation.y += SPIN * dt * (hot ? 0.15 : 1);
    if (move) move.tick(dt); else if (near) controls.enabled = false; else controls.update();
    if (screen) layScreen();
    if (lastMove && !held && !move) glow(at(...lastMove));
    renderer.render(scene, camera);
    placeLabels();
  }
  frame();

  return {
    flyTo, flyToSection, leaveSection, flyToPhone, flyToBanner, release, dim, intro,
    get video() { return board.video; },
    setActive(on) { active = on; clock.getDelta(); },
    toggleSpin() { spin = !spin; return spin; },
  };
}

function makeStars() {
  const n = 1400, pos = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) v.randomDirection().multiplyScalar(120 + Math.random() * 60).toArray(pos, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.7, sizeAttenuation: false }));
}

// A thin blue glow around the edge of the globe
function makeAir() {
  return new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS * 1.13, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.0); p = normalize(q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: 'varying vec3 n; varying vec3 p; void main(){ float a = pow(clamp(dot(normalize(n), p), 0.0, 1.0), 2.4); gl_FragColor = vec4(vec3(0.35, 0.55, 1.0) * a * 1.6, a); }',
  }));
}

// The sign: shows your name, or your video as soon as there is one
const SIGN = { height: 0.95798, bottom: -0.084993, y: 0.5955, z: 0.0237, w: 0.8, h: 0.45 };
function paintSign(sign) {
  // The compressed file stores the sign at another scale. Work it out from its height in Blender.
  const b = new THREE.Box3().setFromBufferAttribute(sign.geometry.attributes.position);
  const k = (b.max.y - b.min.y) / SIGN.height;
  const board = new THREE.Group();
  board.scale.setScalar(k);
  board.position.set((b.min.x + b.max.x) / 2, b.min.y - SIGN.bottom * k, (b.min.z + b.max.z) / 2 - SIGN.z * k);
  sign.add(board);

  const c = document.createElement('canvas');
  c.width = 1024; c.height = 576;
  const x = c.getContext('2d');
  const paint = () => {
    x.clearRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff3d6';
    x.textAlign = 'center';
    x.font = '700 170px "Sour Gummy", "Trebuchet MS", sans-serif';
    x.fillText('Arush Raju', 512, 260);
    x.fillText('Chinchkhede', 512, 440, 960);
  };
  paint();
  const name = new THREE.CanvasTexture(c);
  name.anisotropy = 4;
  document.fonts?.load('700 170px "Sour Gummy"').then(() => { paint(); name.needsUpdate = true; }).catch(() => {});

  const mat = new THREE.MeshBasicMaterial({ map: name, transparent: true });
  const faces = [[-0.0215, -1], [0.0402, 1]].map(([px, turn]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), mat);
    p.position.set(px, SIGN.y, SIGN.z);
    p.rotation.y = (turn * Math.PI) / 2;
    board.add(p);
    return p;
  });

  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', src: BANNER });
  video.addEventListener('loadeddata', () => {
    board.video = video;
    const film = new THREE.VideoTexture(video);
    faces.forEach((f) => { Object.assign(f.material, { map: film, transparent: false, needsUpdate: true }); });
    // Keep the shape of the video, whatever it is
    const a = video.videoWidth / video.videoHeight / (SIGN.w / SIGN.h);
    faces.forEach((f) => f.scale.set(Math.min(a, 1), Math.min(1 / a, 1), 1));
    video.play().catch(() => addEventListener('pointerdown', () => video.play(), { once: true }));
  }, { once: true });
  return board;
}

// CSS transform that puts a w by h rectangle onto four points of the screen
function quad(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, i = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((n) => n.toFixed(9)).join(',')})`;
}
