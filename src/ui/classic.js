import './classic.css';
import { profile, projects, experience, certificates, achievements } from '../data/portfolio.js';
import { esc, sampleTag, imgAttrs } from './cards.js';
import { createModal } from './modal.js';

/*
 * Classic view: a plain, one-column portfolio that reads top to bottom.
 * Header -> intro -> about -> projects -> experience -> achievements -> skills -> contact.
 * Each item shows the essentials; "Details" opens the full card. No tabs, filters or effects.
 */

const ICONS = {
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.84-2.05 3.79-2.05 4.05 0 4.8 2.67 4.8 6.13V21h-4v-4.9c0-1.17-.02-2.68-1.63-2.68-1.64 0-1.89 1.28-1.89 2.6V21h-4V9.75Z"/></svg>',
  github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3 7 9 5 9-5M12 12v10"/></svg>',
  moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
  sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

const ext = (href, label, cls = '') => (href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>` : '');
const range = (a, b) => (a === b || !b ? a : `${a} – ${b}`);

/** Recruiter-friendly 2D portfolio (also the no-WebGL fallback). */
export function renderClassic(root, { canExplore, onExplore }) {
  document.body.classList.add('classic-mode');
  // Light theme by default; the visitor's choice is remembered.
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  document.body.classList.toggle('light', saved !== 'dark');
  const isLight = () => document.body.classList.contains('light');

  const l = profile.links;
  const work = experience.filter((e) => e.type !== 'education');
  const edu = experience.filter((e) => e.type === 'education');
  const current = work[0];
  const featuredProjects = projects.filter((p) => p.featured);
  const otherProjects = projects.filter((p) => !p.featured);
  const hackathons = achievements.filter((a) => a.kind === 'hackathon');
  const otherAch = achievements.filter((a) => a.kind !== 'hackathon');
  const featCerts = certificates.filter((c) => c.featured);
  const otherCerts = certificates.filter((c) => !c.featured);
  const initials = profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('');

  const buttons = `
    ${l.email ? `<a class="c-btn c-btn-primary" href="mailto:${esc(l.email)}">${ICONS.mail}Email me</a>` : ''}
    ${l.resume ? `<a class="c-btn" href="${esc(l.resume)}" download>${ICONS.doc}Download CV</a>` : ''}
    ${ext(l.linkedin, `${ICONS.linkedin}LinkedIn`, 'c-btn')}
    ${ext(l.github, `${ICONS.github}GitHub`, 'c-btn')}`;

  const section = (id, title, body, intro = '') => `
    <section class="c-sec" id="${id}" aria-labelledby="${id}-h">
      <h2 id="${id}-h">${title}</h2>
      ${intro ? `<p class="c-sec-intro">${intro}</p>` : ''}
      ${body}
    </section>`;

  // more items hidden behind a plain "Show N more" toggle
  const more = (items, label, html) => (items.length ? `<details class="c-more"><summary>Show ${items.length} more ${label}</summary>${html}</details>` : '');

  const projectCard = (p) => {
    const i = projects.indexOf(p);
    return `
      <article class="c-proj">
        <button type="button" class="c-proj-img" data-open="project:${i}" aria-label="Details: ${esc(p.title)}" style="--c:${esc(p.color || '')}">${p.image ? `<img ${imgAttrs(p.image, '(max-width: 720px) 100vw, 480px')} alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}<span class="c-ph" aria-hidden="true">${esc(p.title)}</span></button>
        <div class="c-proj-body">
          <h3>${esc(p.title)}${sampleTag(p)}</h3>
          <p>${esc(p.tagline)}</p>
          ${p.tech?.length ? `<p class="c-tech">${p.tech.slice(0, 4).map(esc).join(' · ')}</p>` : ''}
          <div class="c-links">
            <button type="button" class="c-link" data-open="project:${i}">Details</button>
            ${ext(p.links?.demo, 'Live demo ↗', 'c-link')}
            ${ext(p.links?.code, 'Code ↗', 'c-link')}
          </div>
        </div>
      </article>`;
  };

  const row = (open, when, title, sub, extra = '') => `
    <li class="c-row">
      <span class="c-when">${esc(when)}</span>
      <div class="c-what">${open ? `<button type="button" class="c-row-t" data-open="${open}">${esc(title)}</button>` : `<b class="c-row-t">${esc(title)}</b>`}${sub ? `<span>${esc(sub)}</span>` : ''}</div>
      ${extra}
    </li>`;

  const certRow = (c) =>
    row(`certificate:${certificates.indexOf(c)}`, c.date || '', c.name, c.issuer, c.url ? ext(c.url, 'Verify ↗', 'c-link c-row-x') : '');
  const achRow = (a) =>
    row(`achievement:${achievements.indexOf(a)}`, a.date || '', a.title, [a.result, a.role].filter(Boolean).join(' · ') || a.event);
  const projRow = (p) => row(`project:${projects.indexOf(p)}`, p.year || '', p.title, p.tagline);
  const eduRow = (e) => row(null, range(e.start, e.end), e.role, e.org);

  root.innerHTML = `
  <a class="c-skip" href="#main">Skip to content</a>
  <header class="c-head">
    <div class="c-head-in">
      <a class="c-brand" href="#top"><img src="logo.svg" alt="" width="32" height="32"><span>${esc(profile.nickname || profile.name)}</span></a>
      <nav class="c-nav" aria-label="Sections">
        <a href="#about">About</a><a href="#projects">Projects</a><a href="#experience">Experience</a><a href="#achievements">Achievements</a><a href="#contact">Contact</a>
      </nav>
      <div class="c-tools">
        ${l.resume ? `<a class="c-btn c-btn-sm" href="${esc(l.resume)}" download>${ICONS.doc}<span>CV</span></a>` : ''}
        <button class="c-icon" type="button" data-theme-toggle aria-label="Switch theme" title="Switch theme">${ICONS.moon}${ICONS.sun}</button>
        ${canExplore ? `<button class="c-btn c-btn-sm" type="button" data-explore title="Explore this portfolio as a 3D game">${ICONS.cube}<span>3D version</span></button>` : ''}
      </div>
    </div>
  </header>

  <main class="c-main" id="main">
    <section class="c-hero" id="top">
      <div class="c-photo">
        ${profile.photo ? `<img ${imgAttrs(profile.photo, '160px')} alt="${esc(profile.name)}" width="160" height="160" fetchpriority="high" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${esc(initials)}'}))">` : `<span>${esc(initials)}</span>`}
      </div>
      <div class="c-hero-text">
        <h1>Hi, I'm ${esc(profile.nickname || profile.name)}.</h1>
        <p class="c-role">${esc(current ? `${current.role} at ${current.org}` : profile.title)}</p>
        <p class="c-lead">${esc(profile.tagline)}</p>
        <p class="c-status">${profile.status ? `<span><span class="c-dot" aria-hidden="true"></span>${esc(profile.status)}</span>` : ''}<span class="c-loc">Based in ${esc(profile.location)}</span></p>
        <div class="c-btns">${buttons}</div>
      </div>
    </section>

    ${profile.keyFacts?.length ? `<ul class="c-facts" aria-label="Key facts">${profile.keyFacts.map((f) => `<li><b>${esc(f.value)}</b><span>${esc(f.label)}</span></li>`).join('')}</ul>` : ''}

    ${section('about', 'About', `
      <div class="c-about">
        <div class="c-prose">${profile.about.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        ${profile.testimonial?.quote ? `<figure class="c-quote"><blockquote>“${esc(profile.testimonial.quote)}”</blockquote><figcaption><b>${esc(profile.testimonial.author)}</b> · ${esc(profile.testimonial.role)}</figcaption></figure>` : ''}
      </div>`)}

    ${section('projects', 'Projects', `
      <div class="c-grid">${featuredProjects.map(projectCard).join('')}</div>
      ${more(otherProjects, 'projects', `<ul class="c-list">${otherProjects.map(projRow).join('')}</ul>`)}`,
      'A few things I have built. Select one for the full story.')}

    ${section('experience', 'Experience', `
      <ol class="c-xp">${work.map((e) => `
        <li>
          <span class="c-when">${esc(range(e.start, e.end))}</span>
          <div>
            <h3>${esc(e.role)}${sampleTag(e)}</h3>
            <p class="c-org">${esc(e.org)}${e.location ? ` · ${esc(e.location)}` : ''}</p>
            ${e.summary ? `<p>${esc(e.summary)}</p>` : ''}
            ${e.points?.length ? `<ul>${e.points.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          </div>
        </li>`).join('')}
      </ol>
      <h3 class="c-sub">Education</h3>
      <ul class="c-list">${edu.slice(0, 2).map(eduRow).join('')}</ul>
      ${more(edu.slice(2), 'courses', `<ul class="c-list">${edu.slice(2).map(eduRow).join('')}</ul>`)}`)}

    ${section('achievements', 'Achievements', `
      <div class="c-two">
        <div>
          <h3 class="c-sub">Hackathons</h3>
          <ul class="c-list">${hackathons.map(achRow).join('')}</ul>
          ${more(otherAch, 'events', `<ul class="c-list">${otherAch.map(achRow).join('')}</ul>`)}
        </div>
        <div>
          <h3 class="c-sub">Certifications</h3>
          <ul class="c-list">${featCerts.map(certRow).join('')}</ul>
          ${more(otherCerts, 'certifications', `<ul class="c-list">${otherCerts.map(certRow).join('')}</ul>`)}
        </div>
      </div>`)}

    ${section('skills', 'Skills', `
      <dl class="c-skills">${profile.skills.map((g) => `<div><dt>${esc(g.group)}</dt><dd>${g.items.map(esc).join(', ')}</dd></div>`).join('')}</dl>`)}

    <section class="c-sec c-contact" id="contact" aria-labelledby="contact-h">
      <h2 id="contact-h">Let's talk</h2>
      <p>I'm open to ERP, IT support, UI/UX and junior engineering roles in Singapore. The quickest way to reach me is email${l.email ? `: <a href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : ''}.</p>
      <div class="c-btns">${buttons}</div>
    </section>
  </main>

  <footer class="c-foot">
    <span>© ${new Date().getFullYear()} ${esc(profile.name)}</span>
    ${canExplore ? `<button type="button" class="c-link" data-explore>${ICONS.cube}Explore this portfolio as a 3D game</button>` : ''}
  </footer>`;

  // details pop-up (same cards as the 3D world)
  const modal = createModal();
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open]');
    if (!t) return;
    const [sec, i] = t.dataset.open.split(':');
    modal.show(sec, Number(i));
  });

  // game mode: switch view, and fetch the 3D code early when a visitor shows interest
  root.querySelectorAll('[data-explore]').forEach((b) => b.addEventListener('click', onExplore));
  if (canExplore) {
    let warmed = false;
    const warm = () => {
      if (warmed) return;
      warmed = true;
      import('../world/World.js').catch(() => {});
      import('./hud.js').catch(() => {});
    };
    root.querySelectorAll('[data-explore]').forEach((b) => ['pointerenter', 'focus', 'touchstart'].forEach((ev) => b.addEventListener(ev, warm, { once: true, passive: true })));
  }

  // theme switch
  const themeBtn = root.querySelector('[data-theme-toggle]');
  const syncTheme = () => {
    const light = isLight();
    themeBtn?.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#fafaf9' : '#0d1020');
  };
  syncTheme();
  themeBtn?.addEventListener('click', () => {
    document.body.classList.toggle('light');
    try { localStorage.setItem('theme', isLight() ? 'light' : 'dark'); } catch {}
    syncTheme();
  });

  // highlight the section you're reading in the header
  const links = [...root.querySelectorAll('.c-nav a')];
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const id = '#' + en.target.id;
          if (links.some((a) => a.getAttribute('href') === id)) links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === id));
        }),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    root.querySelectorAll('section[id]').forEach((s) => spy.observe(s));
  }
}
