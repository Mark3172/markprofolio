import './style.css';
import { profile } from './data/portfolio.js';
import { esc } from './ui/cards.js';
import { renderClassic } from './ui/classic.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

const canExplore = hasWebGL();

function setView(v) {
  const u = new URL(location.href);
  if (v) u.searchParams.set('view', v);
  else u.searchParams.delete('view');
  history.replaceState(null, '', u);
}

function goClassic() {
  setView('');
  location.reload();
}

function startClassic() {
  renderClassic(app, {
    canExplore,
    onExplore: () => {
      setView('3d');
      location.reload();
    },
  });
}

// 3D view: a calm island showcase. A light placeholder shows while the 3D code loads.
async function startIsland() {
  document.body.classList.add('island-mode', 'light');
  const ph = document.createElement('div');
  ph.className = 'isl-wait';
  ph.setAttribute('role', 'status');
  ph.innerHTML = `<span></span><p>Building ${esc(profile.nickname)}'s island…</p>`;
  document.body.appendChild(ph);
  try {
    const { createIsland } = await import('./island/Island.js');
    await document.fonts?.ready; // so canvas signs use the web fonts
    createIsland(app, { onClassic: goClassic });
  } catch (err) {
    console.error(err);
    document.body.classList.remove('island-mode', 'light');
    setView('');
    startClassic();
  } finally {
    ph.classList.add('hide');
    setTimeout(() => ph.remove(), 600);
  }
}

// The classic view is the landing page: the information comes first.
// The 3D island is one click away (?view=3d links straight to it).
if (canExplore && ['3d', 'game', 'island'].includes(params.get('view'))) startIsland();
else startClassic();
