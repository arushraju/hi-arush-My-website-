// Starts the site: sections, filters, cards, sound, and then the globe.
import { items } from './content.js';
import { sound } from './sound.js';

window.siteStarted = true;
const inPhone = location.hash === '#phone'; // this page is running on the snowman's phone
const $ = (id) => document.getElementById(id);
const body = document.body;
const card = $('card');
const byId = new Map(items.map((it) => [it.id, it]));
const projects = items.filter((it) => it.section === 'projects');
const hobbies = items.filter((it) => it.section === 'hobby');
const SECTIONS = ['career', 'projects', 'journal', 'training', 'hobby'];

let globe = null;     // filled in once the 3D scene is ready
let section = null;   // the open section on the globe
let current = null;   // the open card
let order = projects; // what Previous and Next go through

/* ---------- Your sections in index.html ---------- */
document.querySelectorAll('.fill, .intro').forEach((el) => {
  el.classList.toggle('empty', !el.textContent.trim() && !el.querySelector('img, video, iframe'));
});
document.querySelectorAll('.picture').forEach((img) => {
  const show = () => img.classList.add('ready');
  if (img.complete && img.naturalWidth) show(); else img.addEventListener('load', show);
});

/* ---------- Lists of projects and hobbies ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = (it) => { const [y, m] = it.started.split('-'); return `${MONTHS[m - 1]} ${y}`; };
const tags = (it) => (it.section === 'projects' ? `${when(it)}. ${it.purpose.join(', ')}. ${it.subject.join(', ')}.` : '');

function make(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}
// One line in a list. On the globe it opens a card, on the 2D website it opens its own page.
function entry(it) {
  const flat = body.dataset.view === 'flat';
  const el = make(flat ? 'a' : 'button', 'item');
  if (flat) {
    el.href = `#item-${it.id}`;
    if (it.image) el.append(picture(it.image));
  } else {
    el.addEventListener('click', () => { sound.play('click'); visit(it.id); });
  }
  el.append(make('span', 'name', it.label || it.title));
  if (it.section === 'projects') el.append(make('span', 'when', tags(it)));
  return el;
}
function picture(src) {
  const img = new Image();
  img.loading = 'lazy';
  img.alt = '';
  img.src = src;
  return img;
}

/* ---------- The 2D website: one page at a time ----------
   The address decides which page shows, so the Back button works:
   #home  #career  #career-company  #projects  #journal  #training  #hobby  #item-crowd ... */
const PARTS = ['company', 'research', 'education'];

function setupPages() {
  // Home
  const about = byId.get('about');
  const text = make('div', 'text');
  text.innerHTML = about.html;
  const menu = make('div', 'menu');
  const empty = (id) => !$(id).querySelector('.fill:not(.empty)');
  for (const [id, note] of [
    ['career', 'Company, research and education'],
    ['projects', `${projects.length} projects`],
    ['journal', empty('journal') ? 'Coming soon' : ''],
    ['training', empty('training') ? 'Coming soon' : ''],
    ['hobby', hobbies.map((h) => (h.label || h.title).replace('!', '')).join(', ')],
  ]) {
    const a = make('a', 'item');
    a.href = `#${id}`;
    a.append(make('span', 'name', $(id).querySelector('h2').textContent));
    if (note) a.append(make('span', 'when', note));
    menu.append(a);
  }
  $('about').replaceChildren(make('h2', '', about.title), text, menu);

  const home = make('a', '', 'Home');
  home.href = '#home';
  home.dataset.section = 'home';
  document.querySelector('.tabs').prepend(home);

  // Career: Company, Research and Education each get their own page
  const sub = make('nav', 'subtabs');
  sub.setAttribute('aria-label', 'Career');
  document.querySelectorAll('#career > h3').forEach((h, i) => {
    const part = make('div', 'part');
    part.dataset.part = PARTS[i];
    h.before(part);
    let el = h;
    do { const next = el.nextElementSibling; part.append(el); el = next; } while (el && el.tagName !== 'H3');
    const a = make('a', '', h.textContent);
    a.href = `#career-${PARTS[i]}`;
    a.dataset.part = PARTS[i];
    sub.append(a);
    if (!i) part.before(sub);
  });

  // Page for a single project or hobby
  const item = make('section');
  item.id = 'item';
  $('sections').append(item);
}

function buildItem(it) {
  const list = it.section === 'hobby' ? hobbies : order.includes(it) ? order : projects;
  const at = list.indexOf(it), parent = it.section;
  const back = make('a', 'back', parent === 'hobby' ? 'All hobbies' : 'All projects');
  back.href = `#${parent}`;
  const text = make('div', 'text');
  text.innerHTML = it.html;
  const actions = make('div', 'card-actions');
  if (it.link) {
    const a = make('a', 'button primary', it.linkText || 'Open project');
    Object.assign(a, { href: it.link, target: '_blank', rel: 'noopener' });
    actions.append(a);
  }
  const parts = [back, make('h2', '', it.title)];
  if (tags(it)) parts.push(make('p', 'when', tags(it)));
  if (it.image) parts.push(picture(it.image));
  parts.push(text, actions);
  if (list.length > 1) {
    const pager = make('nav', 'pager');
    pager.setAttribute('aria-label', 'More');
    for (const [word, by] of [['Previous', -1], ['Next', 1]]) {
      const other = list[(at + by + list.length) % list.length];
      const a = make('a', 'item');
      a.href = `#item-${other.id}`;
      a.append(make('span', 'when', word), make('span', 'name', other.label || other.title));
      pager.append(a);
    }
    parts.push(pager);
  }
  $('item').replaceChildren(...parts);
}

function route(first) {
  const [page, ...rest] = location.hash.slice(1).split('-');
  const detail = rest.join('-');
  let show = page === 'home' || !page ? 'about' : page, tab = page || 'home';
  if (page === 'item' && byId.has(detail) && detail !== 'about') {
    buildItem(byId.get(detail));
    tab = byId.get(detail).section;
  } else if (!SECTIONS.includes(page)) { show = 'about'; tab = 'home'; }
  const part = PARTS.includes(detail) ? detail : PARTS[0];
  document.querySelectorAll('.part').forEach((p) => { p.hidden = p.dataset.part !== part; });
  document.querySelectorAll('.subtabs a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.part === part)));
  document.querySelectorAll('#sections > section').forEach((s) => s.classList.toggle('current', s.id === show));
  document.querySelectorAll('.tabs a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.section === tab)));
  const h = $(show).querySelector('h2');
  document.title = show === 'about' ? 'Arush Raju Chinchkhede | Compressible Aerodynamics' : `${h.textContent} | Arush Raju Chinchkhede`;
  scrollTo(0, 0);
  if (first !== true) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

/* ---------- Project filters ---------- */
const used = (key) => [...new Set(projects.flatMap((p) => p[key]))];
function options(select, list) {
  select.replaceChildren(...list.map(([value, text]) => { const o = make('option', '', text); o.value = value; return o; }));
}
options($('f-time'), [['new', 'Newest'], ['old', 'Oldest'], ...[...new Set(projects.map((p) => p.started.slice(0, 4)))].sort().reverse().map((y) => [y, y])]);
options($('f-purpose'), [['', 'All'], ...used('purpose').map((v) => [v, v])]);
options($('f-subject'), [['', 'All'], ...used('subject').map((v) => [v, v])]);

function filterProjects() {
  const time = $('f-time').value, purpose = $('f-purpose').value, subject = $('f-subject').value;
  order = projects
    .filter((p) => (!purpose || p.purpose.includes(purpose)) && (!subject || p.subject.includes(subject)) && (!/^\d/.test(time) || p.started.startsWith(time)))
    .sort((a, b) => (time === 'old' ? 1 : -1) * a.started.localeCompare(b.started));
  $('project-list').replaceChildren(...order.map(entry));
  $('f-count').textContent = order.length ? `${order.length} of ${projects.length} projects` : 'No project matches all three filters. Set one of them back to All.';
  // The projects that do not match go dark on the globe
  globe?.dim(section === 'projects' && order.length < projects.length ? projects.filter((p) => !order.includes(p)).map((p) => p.id) : []);
}
['f-time', 'f-purpose', 'f-subject'].forEach((id) => $(id).addEventListener('change', () => { sound.play('click'); filterProjects(); }));

/* ---------- Views ---------- */
function setView(view) {
  body.dataset.view = view;
  $('loader').classList.toggle('done', view !== 'loading');
  $('loader').inert = view !== 'loading';
  if (view === 'flat') $('loader').hidden = true;
  $('hobby-list').replaceChildren(...hobbies.map(entry));
  filterProjects();
  if (view === 'flat') {
    setupPages();
    addEventListener('hashchange', route);
    route(true);
    // Only inside the snowman's phone are these hidden: the globe is already around it
    if (inPhone) { $('to-globe').hidden = true; $('btn-sound').hidden = true; $('btn-tunnel').hidden = true; }
  }
  globe?.setActive(view === 'globe');
}

/* ---------- Sections on the globe ---------- */
function openSection(name, part) {
  if (body.dataset.view !== 'globe') return;
  section = name;
  if (card.open) card.close();
  $('sections').classList.add('open');
  $('hint').classList.add('gone');
  document.querySelectorAll('#sections > section').forEach((s) => s.classList.toggle('current', s.id === name));
  document.querySelectorAll('.tabs a').forEach((a) => a.setAttribute('aria-current', String(a.dataset.section === name)));
  $('sections').scrollTop = 0;
  if (part) $(part)?.scrollIntoView({ block: 'start' });
  filterProjects();
  globe.flyToSection(name);
  sound.play('fly');
  sound.scene(name);
}
function closeSection() {
  section = null;
  $('sections').classList.remove('open');
  document.querySelectorAll('.tabs a').forEach((a) => a.removeAttribute('aria-current'));
  globe?.dim([]);
  globe?.leaveSection();
  sound.scene('globe');
}
document.querySelectorAll('.tabs a').forEach((a) => a.addEventListener('click', (e) => {
  if (body.dataset.view !== 'globe') return; // on the 2D website these are normal links
  e.preventDefault();
  section === a.dataset.section ? closeSection() : openSection(a.dataset.section);
}));
$('panel-close').addEventListener('click', () => { sound.play('click'); closeSection(); });

/* ---------- Cards ---------- */
function openCard(it) {
  current = it;
  $('card-title').textContent = it.title;
  $('card-tags').textContent = tags(it);
  $('card-body').innerHTML = it.html;
  const img = $('card-image');
  img.hidden = true;
  img.onload = () => { img.hidden = false; };
  if (it.image) img.src = it.image; else img.removeAttribute('src');
  $('card-link').hidden = !it.link;
  if (it.link) $('card-link').href = it.link;
  $('card-link').textContent = it.linkText || 'Open project';
  $('card-tunnel').hidden = !(it.subject?.includes('CFD') || it.subject?.includes('Aerospace'));
  $('card-prev').hidden = $('card-next').hidden = it.id === 'about';
  $('sections').classList.remove('open');
  if (!card.open) card.showModal();
  card.scrollTop = 0;
  sound.scene(it.section === 'about' ? 'globe' : it.section, it.sound);
}
// Turn the globe to the object first, then open its card
async function visit(id) {
  const it = byId.get(id);
  if (!it) return;
  sound.play('fly');
  await globe.flyTo(id);
  openCard(it);
}
function step(by) {
  const list = current.section === 'hobby' ? hobbies : order.includes(current) ? order : projects;
  visit(list[(list.indexOf(current) + by + list.length) % list.length].id);
}
card.addEventListener('close', () => {
  globe?.release();
  if (section) { $('sections').classList.add('open'); globe.flyToSection(section); sound.scene(section); } else sound.scene('globe');
});
card.addEventListener('click', (e) => {
  const r = card.getBoundingClientRect();
  if (e.target === card && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) card.close();
});
$('card-close').addEventListener('click', () => card.close());
$('card-next').addEventListener('click', () => step(1));
$('card-prev').addEventListener('click', () => step(-1));
$('card-tunnel').addEventListener('click', () => { card.close(); openTunnel(); });

/* ---------- Close-ups: the snowman's phone and the banner ---------- */
let closeUp = null;
async function openPhone() {
  if (closeUp) return;
  if (section) closeSection();
  closeUp = 'phone';
  body.classList.add('focus');
  const frame = $('phone').firstElementChild;
  frame.src ||= `${frame.dataset.src}#phone`; // start loading the 2D website while the camera flies
  sound.play('fly');
  sound.scene('phone');
  await globe.flyToPhone($('phone'));
  if (closeUp !== 'phone') return;
  $('phone').hidden = false;
  $('focus-open').hidden = false;
  $('focus-bar').hidden = false;
  $('focus-back').focus();
}
async function openBanner() {
  if (closeUp) return;
  if (section) closeSection();
  closeUp = 'banner';
  body.classList.add('focus');
  sound.play('fly');
  await globe.flyToBanner();
  if (closeUp !== 'banner') return;
  $('focus-open').hidden = true;
  $('focus-bar').hidden = false;
  $('focus-back').focus();
  if (globe.video) { globe.video.muted = !sound.on; sound.duck(true); }
}
function leaveCloseUp() {
  if (!closeUp) return;
  closeUp = null;
  $('phone').hidden = true;
  $('focus-bar').hidden = true;
  body.classList.remove('focus');
  if (globe.video) globe.video.muted = true;
  sound.duck(false);
  sound.play('fly');
  sound.scene('globe');
  globe.release();
}
$('focus-back').addEventListener('click', leaveCloseUp);
$('btn-2d').addEventListener('click', openPhone);

/* ---------- Wind tunnel ---------- */
let tunnel = null;
async function openTunnel() {
  $('tunnel').showModal();
  globe?.setActive(false);
  sound.scene('tunnel');
  tunnel ??= (await import('./tunnel.js')).createTunnel();
  if ($('tunnel').open) tunnel.start();
}
$('tunnel').addEventListener('close', () => {
  tunnel?.stop();
  globe?.setActive(body.dataset.view === 'globe');
  sound.scene(section || 'globe');
});
$('tunnel-close').addEventListener('click', () => $('tunnel').close());
$('btn-tunnel').addEventListener('click', openTunnel);
$('t-wind').addEventListener('input', (e) => sound.wind(Number(e.target.value)));

/* ---------- Other buttons ---------- */
function setSound(state) {
  sound.set(state);
  $('btn-sound').setAttribute('aria-pressed', String(state));
  if (closeUp === 'banner' && globe.video) globe.video.muted = !state;
}
$('btn-sound').addEventListener('click', () => { setSound(!sound.on); sound.play('click'); });
$('btn-spin').addEventListener('click', () => { sound.play('click'); $('btn-spin').setAttribute('aria-pressed', String(globe.toggleSpin())); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || card.open || $('tunnel').open) return;
  if (closeUp) leaveCloseUp(); else if (section) closeSection();
});

function pick(id) {
  if (id === 'phone') openPhone();
  else if (id === 'banner') openBanner();
  else if (byId.has(id)) visit(id);
  else openSection(id.split('-')[0], id.includes('-') ? id : null);
}

/* ---------- Start ---------- */
if (new URLSearchParams(location.search).get('view') === '2d') {
  setView('flat');
} else {
  const { startIntro } = await import('./intro.js');
  const intro = startIntro($('flow'), document.querySelector('.orbit'));
  const slow = setTimeout(() => { if (!globe) $('load-text').textContent = 'Slow connection. The 2D website opens straight away.'; }, 12000);
  try {
    const { createGlobe } = await import('./globe.js');
    globe = await createGlobe({
      canvas: $('canvas'),
      labels: $('labels'),
      spots: [
        ...items,
        { id: 'career-company', title: 'Company', objects: ['Career_Company'] },
        { id: 'career-research', title: 'Research', objects: ['Career_Research'] },
        { id: 'career-education', title: 'Education', objects: ['Career_Education'] },
        { id: 'journal', title: 'Journal', objects: ['Notes', 'Text_Journal'], quiet: true },
        { id: 'training', title: 'Training', objects: ['Training_Board', 'Text_Training'], quiet: true },
        { id: 'career', title: 'Career', objects: ['Text_Career'], quiet: true },
        { id: 'projects', title: 'Projects', objects: ['Text'], quiet: true },
        { id: 'hobby', title: 'Hobby', objects: ['Text_Hobby'], quiet: true },
        { id: 'phone', title: '2D website', objects: ['Phone', 'Starting_Position'] },
        { id: 'banner', title: 'Banner', objects: ['Sign_Board'], quiet: true },
      ],
      onProgress(p) {
        intro.progress(p * 0.96);
        if (!globe) $('load-text').textContent = `Loading the globe: ${Math.round(p * 100)}%`;
      },
      onPick: pick,
      onFirstTouch: () => $('hint').classList.add('gone'),
    });
    intro.progress(1);
    $('load-text').textContent = 'Ready';
    document.querySelector('.orbit').classList.add('ready');
    const enter = (withSound) => {
      setSound(withSound);
      sound.play('fly');
      intro.rush();
      setView('globe');
      globe.intro();
      setTimeout(() => { intro.stop(); $('loader').hidden = true; }, 900);
    };
    for (const [id, s] of [['btn-start', true], ['enter-sound', true], ['enter-quiet', false]]) {
      $(id).disabled = false;
      $(id).addEventListener('click', () => enter(s), { once: true });
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('btn-spin').setAttribute('aria-pressed', 'false');
  } catch (err) {
    // No 3D support, or the model could not load: show the 2D website instead
    console.warn('The 3D globe is not available, showing the 2D website.', err);
    intro.stop();
    setView('flat');
    $('to-globe').textContent = 'Try 3D again';
    $('sections').prepend(make('p', 'when', 'The 3D globe could not start on this device, so this is the 2D website.'));
  } finally {
    clearTimeout(slow);
  }
}
