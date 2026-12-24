// SOUND
// The site changes its background sound depending on what the visitor is looking at.
// To use your own sound, put the file in The_Globe_Media/sounds/ and write its path below.
// While a line is empty (''), a soft built-in sound plays instead.
export const files = {
  globe: '',      // turning the globe
  career: '',
  projects: '',
  journal: '',
  training: '',
  hobby: '',
  phone: '',      // the 2D website on the snowman's phone
  tunnel: '',     // the wind tunnel
  click: '',      // short sound for buttons
  fly: '',        // short sound when the camera moves
};
const VOLUME = 0.5; // 0 to 1

// Built-in sounds: a chord (in Hz), how bright it is, and how much wind is in it
const moods = {
  globe:    { chord: [110, 164.8, 220, 277.2], bright: 700, wind: 0.05 },
  career:   { chord: [130.8, 196, 261.6, 329.6], bright: 900, wind: 0.02 },
  projects: { chord: [146.8, 220, 293.7, 370], bright: 1100, wind: 0.03 },
  journal:  { chord: [98, 146.8, 196, 246.9], bright: 550, wind: 0.02 },
  training: { chord: [123.5, 185, 246.9, 311.1], bright: 850, wind: 0.02 },
  hobby:    { chord: [174.6, 220, 261.6, 349.2], bright: 1300, wind: 0.01 },
  phone:    { chord: [196, 246.9, 293.7, 392], bright: 800, wind: 0 },
  tunnel:   { chord: [55, 82.4], bright: 300, wind: 0.5 },
};

let ctx = null, master = null, on = false, scene = 'globe', now = null, noise = null;

function start() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0, last = 0; i < d.length; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 6; }
}

// Background sound made in the browser
function synth(name, out) {
  const m = moods[name] || moods.globe, t = ctx.currentTime, all = [];
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = m.bright;
  low.connect(out);
  const drift = ctx.createOscillator(), depth = ctx.createGain();
  drift.frequency.value = 0.07;
  depth.gain.value = m.bright * 0.35;
  drift.connect(depth).connect(low.frequency);
  drift.start();
  all.push(drift);
  m.chord.forEach((hz, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = i ? 'triangle' : 'sine';
    o.frequency.value = hz;
    o.detune.value = (i % 2 ? 1 : -1) * 4;
    g.gain.value = 0.11 / Math.sqrt(m.chord.length);
    l.frequency.value = 0.05 + i * 0.031;
    lg.gain.value = 0.045;
    l.connect(lg).connect(g.gain);
    o.connect(g).connect(low);
    o.start(t); l.start(t);
    all.push(o, l);
  });
  let wind = null;
  if (m.wind) {
    const n = ctx.createBufferSource(), g = ctx.createGain();
    wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 420;
    wind.Q.value = 0.7;
    n.buffer = noise; n.loop = true;
    g.gain.value = m.wind;
    n.connect(wind).connect(g).connect(out);
    n.start();
    all.push(n);
  }
  return { wind, stop: (at) => all.forEach((x) => x.stop(at)) };
}

function change(name, file) {
  if (!ctx || !on) return;
  const key = file || files[name] || name;
  if (now?.key === key) return;
  const t = ctx.currentTime, old = now;
  if (old) {
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setTargetAtTime(0, t, 0.5);
    if (old.stop) old.stop(t + 3);
    if (old.audio) setTimeout(() => old.audio.pause(), 2500);
  }
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, t, 0.8);
  gain.connect(master);
  const me = now = { key, gain };
  const own = file || files[name];
  if (!own) { Object.assign(me, synth(name, gain)); return; }
  const audio = me.audio = new Audio(own);
  audio.loop = true;
  ctx.createMediaElementSource(audio).connect(gain);
  audio.play().catch(() => {});
  // A missing file falls back to the built-in sound
  audio.addEventListener('error', () => { if (now === me) { me.audio = null; Object.assign(me, synth(name, gain)); } });
}

export const sound = {
  get on() { return on; },
  set(state) {
    on = state;
    if (on) { start(); ctx.resume(); change(scene); }
    if (ctx) master.gain.setTargetAtTime(on ? VOLUME : 0, ctx.currentTime, 0.2);
    if (now?.audio) on ? now.audio.play().catch(() => {}) : now.audio.pause();
  },
  // What the visitor is looking at. A project can bring its own file.
  scene(name, file) { scene = name; change(name, file); },
  wind(v) { if (now?.wind) now.wind.frequency.setTargetAtTime(150 + v * 45, ctx.currentTime, 0.2); },
  duck(quiet) { if (ctx && on) master.gain.setTargetAtTime(quiet ? VOLUME * 0.08 : VOLUME, ctx.currentTime, 0.3); },
  play(name) {
    if (!ctx || !on) return;
    if (files[name]) { const a = new Audio(files[name]); a.volume = VOLUME; a.play().catch(() => {}); return; }
    const t = ctx.currentTime, g = ctx.createGain();
    g.connect(master);
    if (name === 'fly') {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      n.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(200, t);
      f.frequency.exponentialRampToValueAtTime(1100, t + 0.5);
      f.frequency.exponentialRampToValueAtTime(180, t + 1.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      n.connect(f).connect(g); n.start(t); n.stop(t + 1.3);
    } else {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(990, t + 0.06);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); o.start(t); o.stop(t + 0.18);
    }
  },
};
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { ctx.suspend(); now?.audio?.pause(); } else if (on) { ctx.resume(); now?.audio?.play().catch(() => {}); }
});
