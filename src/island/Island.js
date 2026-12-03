import './island.css';
import * as THREE from 'three';
import { profile, projects, experience, certificates, achievements } from '../data/portfolio.js';
import { esc, imgAttrs } from '../ui/cards.js';
import { createModal } from '../ui/modal.js';
import { buildIsland } from './scene.js';

/*
 * The 3D view: a calm showcase of one isometric island.
 * Title on the left, numbered sections on the right. Picking a section (click, scroll,
 * arrow keys or a tap on the island) moves the camera to that part of the island,
 * with a dashed callout and a small card listing what lives there.
 */

const ICON = {
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M8 12h11M5 16h14"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  case: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5h6v2M3.5 12.5h17"/></svg>',
  cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 15a1.5 1.5 0 0 1 2.5-1.7L8 15"/></svg>',
  mouse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="7" y="3.5" width="10" height="17" rx="5"/><path class="wheel" d="M12 7.5v3" stroke-linecap="round"/></svg>',
  moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5Z"/></svg>',
  sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
};

const yearOf = (s = '') => (String(s).match(/\d{4}/) || [''])[0];
const featuredFirst = (list) => [...list.map((it, i) => ({ it, i }))].sort((a, b) => (b.it.featured ? 1 : 0) - (a.it.featured ? 1 : 0));

const SECTIONS = [
  {
    n: '01', title: 'Project', sub: 'Workshop', icon: ICON.code,
    line: `${projects.length} things I have built: AI tools, web apps and design work.`,
    callout: 'Open the workshop', side: 1, rise: 1, open: 'more:0',
    items: featuredFirst(projects).slice(0, 3).map(({ it, i }) => ({ open: `project:${i}`, title: it.title, sub: it.tagline, image: it.image })),
    all: { label: `All ${projects.length} projects`, open: 'more:0' },
  },
  {
    n: '02', title: 'Career', sub: 'Office', icon: ICON.case,
    line: 'Junior ERP Support Specialist today, built on IT study and team leadership.',
    callout: 'Walk through my career', side: 1, rise: 1, open: 'more:3',
    items: experience.slice(0, 3).map((e, i) => ({ open: `experience:${i}`, title: e.role.split(' / ')[0], sub: `${e.org} · ${e.start}–${e.end}` })),
    all: { label: 'Experience & education', open: 'more:3' },
  },
  {
    n: '03', title: 'Trophy', sub: 'Podium', icon: ICON.cup,
    line: `${achievements.filter((a) => a.kind === 'hackathon').length} hackathons, events and ${certificates.length} licenses & certifications.`,
    callout: `See all ${certificates.length} certificates`, side: 1, rise: -1, open: 'more:2',
    items: featuredFirst(achievements).slice(0, 3).map(({ it, i }) => ({ open: `achievement:${i}`, title: it.title, sub: [it.result, yearOf(it.date)].filter(Boolean).join(' · '), image: it.image })),
    all: { label: 'All hackathons & events', open: 'more:1' },
  },
  {
    n: '04', title: 'About', sub: 'Lighthouse', icon: ICON.wave,
    line: profile.tagline,
    callout: 'Say hello', side: -1, rise: 1, open: 'about:0',
    items: [
      profile.links.email && { href: `mailto:${profile.links.email}`, title: 'Email me', sub: profile.links.email },
      profile.links.linkedin && { href: profile.links.linkedin, title: 'LinkedIn', sub: 'Connect with me', ext: true },
      profile.links.resume && { href: import.meta.env.BASE_URL + profile.links.resume, title: 'Download my CV', sub: 'PDF, 2 pages', ext: true },
    ].filter(Boolean),
    all: { label: 'More about me', open: 'about:0' },
  },
];

export function createIsland(root, { onClassic }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.add('island-mode', 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f9dcc4');

  const el = document.createElement('div');
  el.className = 'isl';
  el.innerHTML = `
    <div class="isl-sky" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37.3) % 100}%;top:${(i * 53.7) % 62}%;animation-delay:${(i % 7) * 0.45}s;--s:${1 + (i % 3)}px"></i>`).join('')}</div>
    <div class="isl-word" aria-hidden="true">Island</div>
    <div class="isl-stage" aria-hidden="true"></div>
    <svg class="isl-lines" aria-hidden="true"><path class="l-call"/><path class="l-card"/></svg>
    <span class="isl-dot d-call" aria-hidden="true"></span>
    <span class="isl-dot d-card" aria-hidden="true"></span>

    <header class="isl-top">
      <a class="isl-brand" href="./" data-classic><img src="${import.meta.env.BASE_URL}logo.svg" alt="" width="34" height="34"><span>${esc(profile.name)}</span></a>
      <div class="isl-tools">
        <button class="isl-round" type="button" data-night aria-pressed="false" aria-label="Night mode" title="Day / night">${ICON.moon}${ICON.sun}</button>
        <a class="isl-round" href="mailto:${esc(profile.links.email || '')}" aria-label="Email ${esc(profile.name)}" title="Email me">${ICON.mail}</a>
        <button class="isl-round" type="button" data-classic aria-label="Switch to the classic view" title="Classic view">${ICON.list}</button>
      </div>
    </header>

    <div class="isl-rail">
    <section class="isl-hero">
      <h1><b>${esc(profile.name)}'s</b><b>Island</b><span>ERP · IT · Design</span></h1>
      <button class="isl-under" type="button" data-go="0">Take the tour</button>
    </section>
    <aside class="isl-card" aria-live="polite"></aside>
    </div>

    <nav class="isl-steps" aria-label="Parts of the island">
      ${SECTIONS.map((s, i) => `<button type="button" data-step="${i}" aria-pressed="false"><span class="num">${s.n}</span><span class="lbl"><b>${esc(s.title)}</b>${esc(s.sub)}</span></button>`).join('<i class="sep" aria-hidden="true"></i>')}
    </nav>

    <div class="isl-callout">
      <button class="isl-round big" type="button" data-callout></button>
      <span class="cl-label"></span>
    </div>


    <button class="isl-scroll" type="button" data-next aria-label="Next part of the island">${ICON.mouse}<span>Scroll down</span></button>`;
  root.appendChild(el);

  const $ = (s) => el.querySelector(s);
  const stage = $('.isl-stage');
  const card = $('.isl-card');
  const callout = $('.isl-callout');
  const lineCall = $('.l-call');
  const lineCard = $('.l-card');
  const dotCall = $('.d-call');
  const dotCard = $('.d-card');
  const steps = [...el.querySelectorAll('[data-step]')];

  /* ---------- three.js ---------- */
  const small = matchMedia('(max-width: 900px)');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#fff4e8', '#e9a77d', 1.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff6ea', 2.4);
  sun.position.set(-6, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small.matches ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const island = buildIsland();
  const holder = new THREE.Group(); // spins with drag
  holder.add(island.root);
  const tiltG = new THREE.Group(); // leans gently toward the mouse
  tiltG.add(holder);
  scene.add(tiltG);
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let hoverIdx = -1;

  // day / night: follows the visitor's clock until they pick one
  let nightOn = false;
  try {
    const saved = localStorage.getItem('island-night');
    const h = new Date().getHours();
    nightOn = saved ? saved === '1' : h >= 19 || h < 6;
  } catch {}
  let nightF = nightOn ? 1 : 0;
  const nightBtn = $('[data-night]');
  const DAY = { sky: new THREE.Color('#fff4e8'), ground: new THREE.Color('#e9a77d'), sun: new THREE.Color('#fff6ea') };
  const NIGHT = { sky: new THREE.Color('#7d8cff'), ground: new THREE.Color('#2b2350'), sun: new THREE.Color('#9fb0ff') };
  function setNight(on, save) {
    nightOn = on;
    el.classList.toggle('night', on);
    nightBtn.setAttribute('aria-pressed', String(on));
    nightBtn.setAttribute('aria-label', on ? 'Day mode' : 'Night mode');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#1a1d3f' : '#f9dcc4');
    if (save) try { localStorage.setItem('island-night', on ? '1' : '0'); } catch {}
  }
  setNight(nightOn, false);

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const DIR = new THREE.Vector3(1, 0.86, 1).normalize();
  const view = { target: new THREE.Vector3(0, 0.4, 0), zoom: 0.6 }; // starts zoomed out, eases in
  const goal = { target: new THREE.Vector3(0, 0.4, 0), zoom: 1 };
  let W = 0, H = 1;

  // the free area between the left rail and the numbers, where the island lives (pixels)
  const area = { l: 0, r: 1, t: 0, b: 1 };
  const rail = $('.isl-rail');
  const stepsEl = $('.isl-steps');
  function measure() {
    if (!W) return;
    fitCard();
    const top = $('.isl-top').getBoundingClientRect().bottom;
    if (small.matches) {
      el.style.setProperty('--card-h', `${card.offsetHeight}px`);
      area.l = 0;
      area.r = W;
      area.t = $('.isl-hero').getBoundingClientRect().bottom + 8;
      area.b = stepsEl.getBoundingClientRect().top - 8;
    } else {
      const rr = Math.max($('.isl-hero').getBoundingClientRect().right, card.getBoundingClientRect().right);
      area.l = rr + 24;
      area.r = stepsEl.getBoundingClientRect().left - 24;
      area.t = top + 8;
      area.b = H - 24;
    }
    if (area.b - area.t < 120) area.b = area.t + 120;
    if (area.r - area.l < 160) { area.l = 0; area.r = W; }
  }

  // show as many list items in the card as fit next to the title, never overlapping it
  function fitCard() {
    const items = [...card.querySelectorAll('.isl-item')];
    items.forEach((it) => { it.hidden = false; });
    for (let i = items.length - 1; i > 0 && card.scrollHeight > card.clientHeight + 1; i--) items[i].hidden = true;
  }

  function layout() {
    W = stage.clientWidth || innerWidth;
    H = stage.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    measure();
  }

  function applyCamera() {
    const aspect = W / H;
    const aw = (area.r - area.l) * (small.matches ? 1.04 : 1);
    const ah = area.b - area.t;
    // the whole island is about 22 x 14 units on screen: fit it into the free area
    let half = Math.max((11 * H) / aw, (7 * H) / ah);
    half /= view.zoom;
    const cx = (area.l + area.r) / 2;
    const cy = (area.t + area.b) / 2;
    const ox = ((W / 2 - cx) / W) * 2 * half * aspect;
    const oy = ((cy - H / 2) / H) * 2 * half;
    cam.left = -half * aspect + ox;
    cam.right = half * aspect + ox;
    cam.top = half + oy;
    cam.bottom = -half + oy;
    cam.position.copy(view.target).addScaledVector(DIR, 60);
    cam.lookAt(view.target);
    cam.updateProjectionMatrix();
  }

  // smooth camera moves: ease in and out over a fixed time
  const tween = { from: { target: new THREE.Vector3(0, 0.4, 0), zoom: 0.6 }, t0: 0, dur: 1600, done: false };
  function moveCamera() {
    tween.from.target.copy(view.target);
    tween.from.zoom = view.zoom;
    tween.t0 = performance.now();
    tween.dur = reduced ? 0 : 1100;
    tween.done = false;
    el.classList.remove('settled');
  }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /* ---------- sections ---------- */
  let current = null;
  const modal = createModal();

  function itemHtml(it) {
    const inner = `${it.image ? `<span class="th"><img ${imgAttrs(it.image, '64px')} alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></span>` : ''}<span class="tx"><b>${esc(it.title)}</b><small>${esc(it.sub || '')}</small></span><span class="go" aria-hidden="true">›</span>`;
    return it.href
      ? `<a class="isl-item" href="${esc(it.href)}"${it.ext ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`
      : `<button class="isl-item" type="button" data-open="${it.open}">${inner}</button>`;
  }

  function renderCard() {
    if (current < 0) {
      card.innerHTML = `
        <p class="eyebrow">Welcome</p>
        <h2>Hi, I'm ${esc(profile.name)}</h2>
        <p class="line">${esc(profile.title.split(' @ ')[0])}. ${esc(profile.status.split(' · ')[0])}.</p>
        <div class="isl-card-act"><button class="isl-pill" type="button" data-go="0">Explore the island</button><button class="isl-link" type="button" data-open="about:0">About me</button></div>`;
      return;
    }
    const s = SECTIONS[current];
    card.innerHTML = `
      <p class="eyebrow">${s.n} · ${esc(s.title)} ${esc(s.sub)}</p>
      <p class="line">${esc(s.line)}</p>
      <div class="isl-items">${s.items.map(itemHtml).join('')}</div>
      <div class="isl-card-act"><button class="isl-link" type="button" data-open="${s.all.open}">${esc(s.all.label)} →</button></div>`;
  }

  function go(i) {
    i = Math.max(-1, Math.min(SECTIONS.length - 1, i));
    if (i === current) return;
    current = i;
    el.dataset.section = String(i);
    steps.forEach((b, k) => {
      b.classList.toggle('on', k === i);
      b.setAttribute('aria-pressed', String(k === i));
    });
    if (i < 0) {
      goal.target.set(0, 0.4, 0);
      goal.zoom = 1;
    } else {
      const s = SECTIONS[i];
      const lm = island.landmarks[i];
      // turn the island back to its home angle so the focused part faces the viewer
      spin.goal = Math.round(holder.rotation.y / (Math.PI * 2)) * Math.PI * 2;
      goal.target.copy(lm.center);
      goal.zoom = small.matches ? 1.12 : 1.15;
      callout.querySelector('[data-callout]').innerHTML = s.icon;
      callout.querySelector('[data-callout]').dataset.open = s.open;
      callout.querySelector('[data-callout]').setAttribute('aria-label', s.callout);
      callout.querySelector('.cl-label').textContent = s.callout;
    }
    $('.isl-scroll span').textContent = i >= SECTIONS.length - 1 ? 'Back to top' : 'Scroll down';
    moveCamera();
    // cross-fade the card: out, swap, in
    clearTimeout(go.swap);
    if (!card.innerHTML || reduced) swapCard();
    else {
      card.classList.add('out');
      go.swap = setTimeout(swapCard, 180);
    }
  }
  function swapCard() {
    renderCard();
    card.classList.remove('out');
    measure();
  }

  /* ---------- input ---------- */
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-step],[data-go],[data-next],[data-open],[data-classic],[data-night]');
    if (!t) return;
    if (t.dataset.night !== undefined) {
      setNight(!nightOn, true);
      return;
    }
    if (t.dataset.classic !== undefined) {
      e.preventDefault();
      onClassic();
    } else if (t.dataset.step) go(current === Number(t.dataset.step) ? -1 : Number(t.dataset.step));
    else if (t.dataset.go) go(Number(t.dataset.go));
    else if (t.dataset.next !== undefined) go(current >= SECTIONS.length - 1 ? -1 : current + 1);
    else if (t.dataset.open) {
      const [sec, idx] = t.dataset.open.split(':');
      modal.show(sec, Number(idx));
    }
  });

  const modalOpen = () => document.querySelector('.modal.on');
  let wheelLock = 0;
  let wheelSum = 0;
  addEventListener('wheel', (e) => {
    if (modalOpen()) return;
    const now = performance.now();
    if (now < wheelLock) { wheelSum = 0; return; }
    wheelSum += e.deltaY;
    if (Math.abs(wheelSum) < 40) return;
    wheelLock = now + 900;
    go(current + (wheelSum > 0 ? 1 : -1));
    wheelSum = 0;
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (modalOpen() || e.target.closest?.('input,textarea')) return;
    if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key) || (e.key === ' ' && e.target === document.body)) { e.preventDefault(); go(current + 1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home' || e.key === 'Escape') go(-1);
  }, true); // capture: runs before the pop-up closes itself, so Esc there only closes the pop-up

  // drag the island to turn it; a tap on a building picks its section; a vertical swipe changes section
  const spin = { goal: 0, vel: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let drag = null;
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  stage.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t: performance.now() };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) {
      hoverIdx = e.pointerType === 'mouse' ? pick(e) : -1;
      el.classList.toggle('hovering', hoverIdx >= 0);
      tilt.tx = (e.clientX / W) * 2 - 1;
      tilt.ty = (e.clientY / H) * 2 - 1;
      return;
    }
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (Math.abs(e.clientX - drag.sx) > 6 || Math.abs(e.clientY - drag.sy) > 6) drag.moved = true;
    if (drag.moved && Math.abs(e.clientX - drag.sx) >= Math.abs(e.clientY - drag.sy)) {
      spin.goal += dx * 0.008;
      el.classList.add('dragging');
    }
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    el.classList.remove('dragging');
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved) {
      const hit = pick(e);
      go(hit >= 0 ? (hit === current ? -1 : hit) : current);
    } else if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.3 && e.pointerType !== 'mouse') {
      go(current + (dy < 0 ? 1 : -1));
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointerleave', () => { hoverIdx = -1; tilt.tx = tilt.ty = 0; el.classList.remove('hovering'); });
  stage.addEventListener('pointercancel', () => { drag = null; el.classList.remove('dragging'); });

  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObject(island.root, true).find((h) => h.object.userData.section !== undefined);
    return hit ? hit.object.userData.section : -1;
  }

  /* ---------- callout lines ---------- */
  const v = new THREE.Vector3();
  const toScreen = (p) => {
    v.copy(p).applyMatrix4(holder.matrixWorld).project(cam);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
  };
  const place = (dot, p) => { dot.style.transform = `translate(${p.x}px, ${p.y}px)`; };

  function updateOverlay() {
    if (current < 0) return;
    const lm = island.landmarks[current];
    const a = toScreen(lm.top);
    const mobile = small.matches;
    place(dotCall, a);
    // callout sits beside the landmark (each section picks a side), kept on screen
    const s = SECTIONS[current];
    const cw = callout.offsetWidth || 180;
    const run = mobile ? 44 : 80;
    const side = mobile ? (a.x > W / 2 ? -1 : 1) : s.side;
    const rise = mobile ? 1 : s.rise;
    let cy = a.y - rise * run;
    const chh = callout.offsetHeight || 62;
    cy = Math.max(area.t + chh / 2, Math.min(area.b - chh / 2, cy));
    const dy = Math.abs(a.y - cy);
    let cx = a.x + side * (dy + (mobile ? 24 : 60));
    let left = side > 0 ? cx : cx - cw;
    const minL = mobile ? 12 : area.l;
    const maxL = (mobile ? W - 12 : area.r) - cw;
    left = Math.max(minL, Math.min(maxL, left));
    cx = side > 0 ? left : left + cw;
    callout.style.transform = `translate(${left}px, ${cy - callout.offsetHeight / 2}px)`;
    callout.classList.toggle('left', side < 0);
    lineCall.setAttribute('d', `M${a.x},${a.y} L${a.x + side * dy},${cy} L${cx - side * 4},${cy}`);

    // second line: from the card to the foot of the landmark (desktop only)
    if (!mobile) {
      const b = toScreen(lm.base);
      const cr = card.getBoundingClientRect();
      const sx = cr.right + 18;
      const sy = cr.top + cr.height / 2;
      place(dotCard, b);
      const mid = sx + Math.max(20, (b.x - sx) - Math.abs(b.y - sy));
      lineCard.setAttribute('d', `M${sx},${sy} L${mid},${sy} L${b.x},${b.y}`);
    } else lineCard.setAttribute('d', '');
  }

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let t = 0;
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    const p = tween.dur ? Math.min(1, (performance.now() - tween.t0) / tween.dur) : 1;
    const e = ease(p);
    view.target.lerpVectors(tween.from.target, goal.target, e);
    view.zoom = tween.from.zoom + (goal.zoom - tween.from.zoom) * e;
    if (p >= 1 && !tween.done) {
      tween.done = true;
      el.classList.add('settled');
    }
    holder.rotation.y += (spin.goal - holder.rotation.y) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    // day <-> night fades over about a second
    nightF += ((nightOn ? 1 : 0) - nightF) * (reduced ? 1 : Math.min(1, dt * 2.5));
    hemi.color.lerpColors(DAY.sky, NIGHT.sky, nightF);
    hemi.groundColor.lerpColors(DAY.ground, NIGHT.ground, nightF);
    hemi.intensity = 1.7 - nightF * 1.05;
    sun.color.lerpColors(DAY.sun, NIGHT.sun, nightF);
    sun.intensity = 2.4 - nightF * 1.75;
    if (!reduced) {
      tilt.x += (tilt.ty * 0.035 - tilt.x) * Math.min(1, dt * 3);
      tilt.y += (-tilt.tx * 0.035 - tilt.y) * Math.min(1, dt * 3);
      tiltG.rotation.set(tilt.x, 0, tilt.y);
    }
    island.update(t, reduced, { dt, night: nightF, active: current, hover: hoverIdx });
    applyCamera();
    scene.updateMatrixWorld();
    renderer.render(scene, cam);
    updateOverlay();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else { clock.getDelta(); frame(); }
  });
  new ResizeObserver(layout).observe(stage);
  layout();
  go(-1);
  tween.from.zoom = 0.6;
  tween.dur = reduced ? 0 : 1600;
  frame();
  requestAnimationFrame(() => el.classList.add('ready'));
  return { go };
}
