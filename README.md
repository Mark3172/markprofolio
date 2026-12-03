# markprofolio

The portfolio of **Mark** (full name Myo Set Paing, used on the CV), Junior ERP Support Specialist and IT graduate. It has two views built from the same data:

- **Classic view** (the landing page): a fast, recruiter-friendly single page that scores 99–100 in Lighthouse and has a downloadable CV.
- **3D view**: a calm showcase of Mark's island, one click away. Four landmarks on one low-poly island stand for projects, career, achievements and contact.

`?view=3d` links straight to the island. Browsers without WebGL 2 always get the classic view.

---

## Quick start

```bash
npm install
npm run dev                      # http://localhost:5173 (development mode)
npm run build && npm run preview # http://localhost:4173 (the real, production speed)
```

> **Testing speed?** Use `npm run preview`, not `npm run dev`. Dev mode serves the 3D engine unbundled and unminified, so the 3D view loads much more slowly there than it will for visitors (about 150 KB compressed).

## Edit your content

Almost everything lives in **one file: [`src/data/portfolio.js`](src/data/portfolio.js)**. Both views (and the CV) read from it, so one edit updates everything. It was filled in from Mark's LinkedIn, LinkedIn posts and GitHub (Nov 2026).

| What | Where in `portfolio.js` |
| --- | --- |
| Name, title, tagline, location, status | `profile` |
| Photo | `profile.photo` (file in `public/media/`) |
| Email, LinkedIn, GitHub, socials, CV link | `profile.links` |
| "Why hire me" cards (each links to its proof) | `profile.whyHire` |
| "At a glance" facts for recruiters | `profile.atAGlance` |
| Growth timeline (2022 → 2026) | `profile.milestones` |
| 4 key facts under the intro | `profile.keyFacts` |
| Skills | `profile.skills` |
| Recommendation quote | `profile.testimonial` |
| Projects (11) | `projects` |
| Jobs and education | `experience` |
| Certificates and licenses | `certificates` |
| Hackathons, events and awards | `achievements` |
| News posts | `news` |

To add a project, certificate, hackathon or job, copy an existing block in the same list. Set `featured: true` to put an item in the front row (keep it to the biggest few); the 3D view's cards show featured items first. Search the file for `TODO` to find optional facts still missing (availability, work authorisation, languages).

**Only add what is true.** Leave a line out rather than guess.

### News

LinkedIn and Instagram don't let a personal site pull posts automatically, so add a block to the top of `news` when you post:

```js
{
  date: '2026-11-15',            // or '2026-11' if you only know the month
  source: 'linkedin',            // linkedin | github | instagram | facebook
  title: 'We built AstroMed at NASA Space Apps Challenge Yangon',
  text: 'One or two sentences about the post.',
  link: 'https://www.linkedin.com/...',
  image: 'media/nasa.jpg',       // optional
},
```

Posts from the last 45 days get a "New" badge.

### Photos

Put photos in [`public/media/`](public/media) and point items at them with `image: 'media/your-file.jpg'`. Aim for at least 1200 px wide. A missing file is hidden rather than shown broken.

**Certificate pictures** go in `public/media/certs/`. Add `image: 'media/certs/your-file.jpg'` to a certificate in `certificates`, and it appears as a thumbnail on the card and full size in the detail view (click to open the original). Coursera, Google and Forage certificates already have pictures. AWS, CCNA, MM PROJECT and AIESEC need a scan or screenshot.

After adding or replacing photos, run:

```bash
pip install pillow               # once
python scripts/optimize_media.py
```

This makes small WebP copies in `public/media/opt/` so phones download a fraction of the size. The site still works if you skip it.

### Your CV

The **Download CV** buttons (menu, hero and contact) serve [`public/cv/Myo-Set-Paing-CV.pdf`](public/cv/Myo-Set-Paing-CV.pdf). It is generated from `portfolio.js`, so rebuild it after editing your details:

```bash
npm i -D playwright && npx playwright install chromium   # once
node scripts/build_cv.mjs
```

The layout follows recruiter and ATS advice: A4, two pages, one column, real text, standard headings (Profile, Experience, Hackathons & Projects, Education, Certifications, Skills, Awards), dates on the right and no photo. `public/cv/Myo-Set-Paing-CV.html` is the page it prints from.

## The classic view

A plain, one-column page that reads top to bottom, built for recruiters who scan in seconds:

- **Simple order**: intro (photo, role, one-line pitch, Email / CV / LinkedIn / GitHub) → 4 key facts → About (with the recommendation) → Projects → Experience (with Education) → Achievements (hackathons and certifications side by side) → Skills → Contact.
- **Short menu**: About, Projects, Experience, Achievements, Contact, plus CV, theme and "3D version" buttons. On phones the menu scrolls sideways under the logo.
- **Only the essentials on the page**: the 4 featured projects get cards; everything else is a one-line list. "Details" (or clicking a title) opens the full card, the same one the 3D world uses. Older items fold away behind "Show N more".
- **Calm**: no tabs, filters, animated backgrounds, counters or cursor effects. Light theme by default, dark on request (remembered).
- **3D view entry points**: the "3D version" button in the menu and a link in the footer. The 3D code starts downloading when a visitor hovers or taps one of them.

`profile.whyHire`, `atAGlance`, `milestones` and `services` are no longer shown anywhere (kept in `portfolio.js` in case you want them back). `news` is kept for a news list in the details pop-up.

## The 3D view

One isometric, low-poly island on a warm gradient, inspired by studio-style 3D landing pages. The big title sits on the left, numbered sections on the right.

| # | Landmark | What's there |
| --- | --- | --- |
| **01** | Project workshop (giant laptop on the roof) | Featured projects, then all of them |
| **02** | Career office tower | Jobs and education |
| **03** | Trophy podium and rocket, medals circling | Hackathons, events and certifications |
| **04** | Lighthouse and mailbox | About, email, LinkedIn and the CV |

Picking a number (or scrolling, the arrow keys, or tapping a building) eases the camera to that part of the island. Each part has its own moment: code scrolls on the workshop laptop, signal rings pulse from the office antenna, the rocket launches and lands again, and a letter flies out of the lighthouse mailbox. A dashed callout points at it, and the card bottom-left lists what lives there; every item opens the same detail card as the classic view. Drag to turn the island. **Esc** or **Home** goes back to the whole island. The list button top-right switches to the classic view.

Also on the island: drifting clouds, seagulls, a plane towing a "Hello, I'm Mark" banner, a jumping fish and a bobbing boat. It rises and pops into place on load, leans gently toward the mouse, and buildings lift on hover. The moon/sun button switches **day and night** (glowing windows and lamps, stars and fireflies); it follows the visitor's clock until they pick one.

The island is built from simple shapes in [`src/island/scene.js`](src/island/scene.js) (no models to download). The page, sections and callouts are in [`src/island/Island.js`](src/island/Island.js) and [`island.css`](src/island/island.css). Section texts and items come from `portfolio.js`.

## Speed, accessibility and search

Lighthouse mobile (local production build): **99 performance, 100 accessibility, 100 best practices, 100 SEO**, with the largest paint at about 1.5 s (Google's "good" is under 2.5 s).

- The hero paints immediately, and fonts don't block it.
- Photos are served as responsive WebP.
- The 3D background (dark theme only) starts on the first interaction and is skipped on data-saver or slow connections.
- The 3D code is lazy-loaded and split from the classic view.
- Keyboard users get a "Skip to content" link, every button has a label, and reduced-motion users get no animations.
- Search engines get a descriptive title and description, Open Graph tags, `robots.txt` and Person structured data.

## Project structure

```
index.html              page shell, SEO tags, fonts
public/
  logo.svg, favicon.svg monogram logo
  media/                photos and screenshots (+ opt/ WebP copies)
  cv/                   generated CV (PDF + HTML source)
src/
  main.js               picks the view
  data/portfolio.js     ALL the content
  ui/classic.js/.css    classic view (light/dark themes)
  ui/cards.js, modal.js detail cards shared by both views
  island/Island.js      the 3D view: title, sections, callouts, camera
  island/scene.js       the island diorama (Three.js)
  island/island.css     3D view styles
scripts/
  build_cv.mjs          builds the CV from portfolio.js
  optimize_media.py     makes WebP photo sizes
```

## Deploy

Vercel works with no config and builds a preview for every pull request. `netlify.toml` is included for Netlify. Any static host works: build with `npm run build` and publish `dist/`.

## Tech

Three.js and Vite, plain JavaScript, no framework. The island and its signs are made at runtime, so there are no models to download. Rendering pauses when the tab is hidden, and reduced-motion visitors get a still island.
