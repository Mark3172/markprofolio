import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
 * Mark's island: one low-poly isometric diorama, built from simple shapes at runtime
 * (no models to download). Grass top sits at y = 0.
 *
 *   back  (-x,-z): Office tower        -> Career
 *   right (+x,-z): Project workshop    -> Projects
 *   front (+x,+z): Trophy podium + rocket -> Achievements
 *   left  (-x,+z): Lighthouse + mailbox  -> About & contact
 */

const C = {
  base: '#2c303b', water: '#62c8d3', sand: '#f5d39f', grass: '#a5d46c', path: '#e88a5b',
  white: '#f7f5f1', cream: '#fbefdc', blue: '#2f6bff', blueSoft: '#8fb3ff', navy: '#1d2a4d',
  wood: '#f0a35e', woodDark: '#b9683a', gold: '#ffc53d', silver: '#cfd6e2', bronze: '#e0915a',
  red: '#ff6b5b', leaf: '#47c35a', leafDark: '#2f9e48', trunk: '#9a5a36', glass: '#30406b',
};

const mats = new Map();
function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, flatShading: false, ...extra }));
  return mats.get(key);
}

function add(parent, geo, material, x = 0, y = 0, z = 0, { shadow = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** Rounded box whose bottom sits at y. */
const rbox = (p, w, h, d, color, x, y, z, r = 0.06, extra) =>
  add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), typeof color === 'string' ? mat(color, extra) : color, x, y + h / 2, z);
/** Cylinder whose bottom sits at y. */
const cyl = (p, rt, rb, h, color, x, y, z, seg = 16, extra) =>
  add(p, new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color, extra) : color, x, y + h / 2, z);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function sign(text, { bg = C.blue, fg = '#fff', w = 512, h = 128 } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = `700 ${Math.round(h * 0.56)}px "Space Grotesk", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

/* ------------------------------------------------------------------ */

function palm(p, x, z, s = 1, lean = 0.25, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(s);
  p.add(g);
  // ring planter like a little pot
  cyl(g, 0.42, 0.46, 0.18, C.gold, 0, -0.02, 0, 20);
  cyl(g, 0.3, 0.3, 0.2, C.sand, 0, 0, 0, 16);
  let px = 0, py = 0.1;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const h = 0.36;
    const r = 0.13 - i * 0.008;
    const seg = cyl(g, r * 0.92, r, h, i % 2 ? C.trunk : '#86492a', px, py, 0, 8);
    seg.rotation.z = -lean * (i / segs) * 0.9;
    px += Math.sin(lean * (i / segs)) * h * 0.9;
    py += h * 0.96;
  }
  const crown = new THREE.Group();
  crown.position.set(px, py, 0);
  g.add(crown);
  const leafGeo = new THREE.ConeGeometry(0.22, 1.5, 4, 1);
  leafGeo.rotateZ(-Math.PI / 2);
  leafGeo.translate(0.75, 0, 0);
  leafGeo.scale(1, 0.25, 1);
  for (let i = 0; i < 7; i++) {
    const leaf = add(crown, leafGeo, mat(i % 2 ? C.leaf : C.leafDark));
    leaf.rotation.y = (i / 7) * Math.PI * 2 + 0.3;
    leaf.rotation.z = -0.45 - (i % 3) * 0.1;
  }
  add(crown, new THREE.SphereGeometry(0.13, 8, 6), mat('#6b3b22'), 0.05, -0.08, 0.05);
  return g;
}

function lamp(p, x, z) {
  cyl(p, 0.04, 0.05, 1.3, '#6c5f73', x, 0, z, 8);
  rbox(p, 0.34, 0.07, 0.12, '#6c5f73', x + 0.12, 1.3, z, 0.03);
  add(p, new THREE.SphereGeometry(0.06, 10, 8), mat('#fff3c4', { emissive: '#ffd77a', emissiveIntensity: 1.2 }), x + 0.24, 1.27, z, { shadow: false });
  return new THREE.Vector3(x + 0.24, 1.2, z);
}
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function chair(p, x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  p.add(g);
  rbox(g, 0.26, 0.04, 0.26, C.wood, 0, 0.22, 0, 0.015);
  rbox(g, 0.26, 0.3, 0.04, C.wood, 0, 0.26, -0.11, 0.015);
  for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) rbox(g, 0.03, 0.22, 0.03, C.woodDark, a, 0, b, 0.01);
}

function table(p, x, z) {
  cyl(p, 0.03, 0.04, 0.4, C.woodDark, x, 0, z, 8);
  cyl(p, 0.26, 0.26, 0.04, C.wood, x, 0.4, z, 16);
}

/* ---------- 01 Projects: the workshop ---------- */
function workshop() {
  const g = new THREE.Group();
  rbox(g, 3.2, 0.14, 3.0, C.path, 0, 0, 0, 0.05);
  // tiles
  for (let i = -1; i <= 1; i++) rbox(g, 3.0, 0.02, 0.04, '#d77748', 0, 0.14, i * 0.8, 0.01);
  // body
  rbox(g, 2.0, 1.55, 1.7, C.white, -0.3, 0.14, -0.3, 0.08);
  rbox(g, 2.04, 0.18, 1.74, C.blue, -0.3, 0.14, -0.3, 0.04);
  // windows on the two visible faces
  const glass = mat(C.glass, { roughness: 0.25, metalness: 0.2 });
  rbox(g, 0.05, 0.75, 1.1, glass, 0.71, 0.55, -0.3, 0.02);
  rbox(g, 0.8, 0.75, 0.05, glass, -0.65, 0.55, 0.56, 0.02);
  rbox(g, 0.45, 1.05, 0.05, '#6a4a3a', 0.25, 0.32, 0.56, 0.02); // door
  // roof deck + slats
  rbox(g, 2.4, 0.12, 2.1, C.wood, -0.3, 1.69, -0.3, 0.04);
  for (let i = 0; i < 6; i++) rbox(g, 2.4, 0.04, 0.12, C.woodDark, -0.3, 1.81, -1.15 + i * 0.34, 0.015);
  // giant laptop on the roof (the "big sign" of this building)
  const lap = new THREE.Group();
  lap.position.set(-0.3, 1.86, -0.3);
  lap.rotation.y = Math.PI / 4;
  g.add(lap);
  rbox(lap, 1.5, 0.1, 1.0, '#dfe3ec', 0, 0, 0.1, 0.05);
  rbox(lap, 1.2, 0.012, 0.55, '#b8bfcd', 0, 0.1, 0.15, 0.005);
  const screen = new THREE.Group();
  screen.position.set(0, 0.08, -0.38);
  screen.rotation.x = -0.22;
  lap.add(screen);
  rbox(screen, 1.5, 1.0, 0.08, '#dfe3ec', 0, 0, 0, 0.05);
  const code = canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#121a33';
    c.fillRect(0, 0, w, h);
    const cols = ['#7cf5ff', '#ffb547', '#b18cff', '#3ddc84', '#ff6b9d'];
    for (let i = 0; i < 9; i++) {
      let x = 28 + (i % 3 === 0 ? 0 : i % 3) * 22;
      const y = 34 + i * 31;
      for (let k = 0; k < 3; k++) {
        const len = 40 + ((i * 37 + k * 53) % 120);
        c.fillStyle = cols[(i + k) % cols.length];
        c.globalAlpha = 0.9;
        c.fillRect(x, y, len, 12);
        x += len + 14;
      }
    }
    c.globalAlpha = 1;
  });
  code.wrapT = THREE.RepeatWrapping;
  const scr = add(screen, new THREE.PlaneGeometry(1.32, 0.82), new THREE.MeshBasicMaterial({ map: code, toneMapped: false }), 0, 0.5, 0.045, { shadow: false });
  scr.receiveShadow = false;
  // striped awning over the door side, with the sign on top
  const aw = new THREE.Group();
  aw.position.set(-0.3, 1.35, 0.6);
  aw.rotation.x = 0.5;
  g.add(aw);
  for (let i = 0; i < 8; i++) rbox(aw, 0.25, 0.04, 0.7, i % 2 ? C.white : C.blue, -0.875 + i * 0.25, 0, 0.32, 0.015);
  const sg = add(g, new THREE.PlaneGeometry(1.7, 0.36), new THREE.MeshStandardMaterial({ map: sign('PROJECTS'), roughness: 0.6 }), -0.3, 1.62, 0.6);
  sg.castShadow = false;
  // terrace
  table(g, 0.95, 1.0);
  chair(g, 0.95, 0.65, 0);
  chair(g, 0.95, 1.35, Math.PI);
  table(g, -0.15, 1.05);
  chair(g, -0.5, 1.05, Math.PI / 2);
  chair(g, 0.2, 1.05, -Math.PI / 2);
  lamp(g, 1.35, -1.25);
  return { group: g, top: new THREE.Vector3(-0.3, 3.1, -0.3), base: new THREE.Vector3(1.2, 0.2, 1.2), anim: (t, dt, st) => {
    scr.material.color.setScalar(0.92 + Math.sin(t * 2) * 0.08);
    code.offset.y -= dt * (st.active ? 0.45 : 0.04);
  } };
}

/* ---------- 02 Career: the office tower ---------- */
function office() {
  const g = new THREE.Group();
  rbox(g, 3.0, 0.14, 3.0, '#d9d4cc', 0, 0, 0, 0.05);
  const glass = mat(C.glass, { roughness: 0.25, metalness: 0.2 });
  let y = 0.14;
  const floors = [2.1, 1.9, 1.7];
  floors.forEach((w, i) => {
    rbox(g, w, 1.0, w, i % 2 ? C.cream : C.white, 0, y, 0, 0.08);
    // window strips on the two front faces
    for (let k = -1; k <= 1; k++) {
      rbox(g, 0.05, 0.5, 0.36, glass, w / 2, y + 0.26, k * (w / 3.2), 0.02);
      rbox(g, 0.36, 0.5, 0.05, glass, k * (w / 3.2), y + 0.26, w / 2, 0.02);
    }
    rbox(g, w + 0.08, 0.08, w + 0.08, C.blue, 0, y + 1.0, 0, 0.03);
    y += 1.08;
  });
  // roof: satellite dish + antenna with a blinking light
  const dish = add(g, new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), mat('#eef1f6', { side: THREE.DoubleSide }), 0.3, y + 0.45, 0.3);
  dish.rotation.set(Math.PI * 0.75, 0, -0.5);
  cyl(g, 0.05, 0.07, 0.35, '#9aa3b5', 0.3, y, 0.3, 8);
  cyl(g, 0.02, 0.03, 1.1, '#9aa3b5', -0.45, y, -0.45, 6);
  const blink = add(g, new THREE.SphereGeometry(0.07, 10, 8), mat(C.red, { emissive: C.red, emissiveIntensity: 1 }), -0.45, y + 1.12, -0.45, { shadow: false });
  const rings = [0, 1, 2].map(() => {
    const m = add(g, new THREE.TorusGeometry(0.3, 0.025, 6, 40), new THREE.MeshBasicMaterial({ color: '#4f8bff', transparent: true, opacity: 0, depthWrite: false }), -0.45, y + 1.12, -0.45, { shadow: false });
    m.rotation.x = Math.PI / 2;
    return m;
  });
  const dishBase = dish.rotation.y;
  // entrance canopy + sign
  rbox(g, 0.9, 0.06, 0.4, C.blue, 0.4, 0.95, 1.2, 0.02);
  rbox(g, 0.55, 0.8, 0.04, '#6a4a3a', 0.4, 0.14, 1.07, 0.02);
  const sg = add(g, new THREE.PlaneGeometry(1.5, 0.32), new THREE.MeshStandardMaterial({ map: sign('CAREER', { bg: C.navy }), roughness: 0.6 }), 0, 2.86, 0.96);
  sg.castShadow = false;
  // little bench + bushes
  rbox(g, 0.7, 0.08, 0.24, C.wood, 1.15, 0.36, -0.6, 0.03);
  rbox(g, 0.06, 0.24, 0.2, C.woodDark, 0.85, 0.14, -0.6, 0.02);
  rbox(g, 0.06, 0.24, 0.2, C.woodDark, 1.45, 0.14, -0.6, 0.02);
  for (const [bx, bz] of [[-1.15, 1.15], [1.2, 0.3]]) add(g, new THREE.IcosahedronGeometry(0.28, 0), mat(C.leafDark, { flatShading: true }), bx, 0.38, bz);
  return { group: g, top: new THREE.Vector3(0, y + 1.2, 0), base: new THREE.Vector3(0.6, 0.2, 1.4), anim: (t, dt, st) => {
    blink.material.emissiveIntensity = Math.sin(t * (st.active ? 8 : 3)) > 0 ? 1.6 : 0.1;
    dish.rotation.y = dishBase + Math.sin(t * 0.5) * 0.6;
    rings.forEach((r, i) => {
      const p = (t * 0.7 + i / 3) % 1;
      r.scale.setScalar(0.4 + p * 5);
      const want = st.active ? (1 - p) * 0.85 : 0;
      r.material.opacity += (want - r.material.opacity) * Math.min(1, dt * 6);
    });
  } };
}

/* ---------- 03 Achievements: podium, trophy, rocket ---------- */
function trophies() {
  const g = new THREE.Group();
  rbox(g, 3.2, 0.14, 3.0, C.path, 0, 0, 0, 0.05);
  // podium: 2 | 1 | 3
  const steps = [[-0.75, 0.55, C.silver, '2'], [0, 0.85, C.gold, '1'], [0.75, 0.4, C.bronze, '3']];
  const pod = new THREE.Group();
  pod.position.set(0.05, 0.14, -0.05);
  pod.rotation.y = -Math.PI / 4;
  pod.scale.setScalar(1.3);
  g.add(pod);
  for (const [x, h, top, n] of steps) {
    rbox(pod, 0.72, h, 0.72, C.white, x, 0, 0, 0.05);
    rbox(pod, 0.74, 0.08, 0.74, top, x, h, 0, 0.03);
    const num = add(pod, new THREE.PlaneGeometry(0.38, 0.38), new THREE.MeshStandardMaterial({ map: sign(n, { bg: C.white, fg: '#1d2a4d', w: 128, h: 128 }), roughness: 0.7 }), x, h * 0.5, 0.365);
    num.castShadow = false;
  }
  // trophy cup on the winner's step
  const cup = new THREE.Group();
  cup.position.set(0, 0.93, 0);
  pod.add(cup);
  const goldM = mat(C.gold, { metalness: 0.45, roughness: 0.3 });
  cyl(cup, 0.2, 0.24, 0.12, '#6a4a3a', 0, 0, 0, 16);
  cyl(cup, 0.05, 0.08, 0.3, goldM, 0, 0.12, 0, 12);
  const prof = [[0.02, 0], [0.12, 0.02], [0.28, 0.18], [0.34, 0.45], [0.32, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  add(cup, new THREE.LatheGeometry(prof, 20), goldM, 0, 0.42, 0);
  for (const s of [-1, 1]) {
    const h = add(cup, new THREE.TorusGeometry(0.12, 0.03, 8, 16, Math.PI), goldM, s * 0.33, 0.68, 0);
    h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  const star = add(cup, new THREE.OctahedronGeometry(0.1, 0), mat('#fff3c4', { emissive: C.gold, emissiveIntensity: 0.6 }), 0, 1.18, 0);
  // medals (certificates) floating in a ring around the trophy
  const ring = new THREE.Group();
  ring.position.set(0.05, 2.35, -0.05);
  g.add(ring);
  const medals = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Group();
    const a = (i / 5) * Math.PI * 2;
    m.position.set(Math.cos(a) * 1.0, Math.sin(i * 2.1) * 0.12, Math.sin(a) * 1.0);
    ring.add(m);
    const coin = add(m, new THREE.CylinderGeometry(0.16, 0.16, 0.05, 20), mat([C.gold, C.blueSoft, C.bronze, C.silver, '#ff9ec4'][i], { metalness: 0.35, roughness: 0.35 }), 0, 0, 0);
    coin.rotation.x = Math.PI / 2;
    medals.push(m);
  }
  // rocket on its launch pad (NASA Space Apps)
  const r = new THREE.Group();
  r.position.set(1.15, 0.14, -0.95);
  g.add(r);
  cyl(r, 0.42, 0.48, 0.12, '#9aa3b5', 0, 0, 0, 20);
  cyl(r, 0.24, 0.24, 1.2, C.white, 0, 0.32, 0, 18);
  add(r, new THREE.ConeGeometry(0.24, 0.5, 18), mat(C.red), 0, 1.77, 0);
  cyl(r, 0.18, 0.14, 0.2, '#9aa3b5', 0, 0.12, 0, 14);
  const win = add(r, new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), mat(C.blueSoft, { emissive: '#4a7dff', emissiveIntensity: 0.5 }), 0.17, 1.15, 0.17);
  win.rotation.set(Math.PI / 2, 0, -Math.PI / 4);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const fin = rbox(r, 0.05, 0.42, 0.26, C.blue, Math.cos(a) * 0.26, 0.3, Math.sin(a) * 0.26, 0.02);
    fin.rotation.y = -a;
  }
  const flame = add(r, new THREE.ConeGeometry(0.12, 0.3, 10), new THREE.MeshBasicMaterial({ color: '#ffb547', transparent: true, opacity: 0.85 }), 0, 0.02, 0, { shadow: false });
  flame.rotation.x = Math.PI;
  const smokeM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false });
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const m = add(g, new THREE.IcosahedronGeometry(0.22, 0), smokeM.clone(), 1.15, 0.3, -0.95, { shadow: false });
    m.userData.a = (i / 8) * Math.PI * 2;
    return m;
  });
  let was = false;
  let launch = -1;
  return {
    group: g,
    top: new THREE.Vector3(0.05, 2.9, -0.05),
    base: new THREE.Vector3(1.3, 0.2, 1.3),
    anim: (t, dt, st) => {
      ring.rotation.y = t * (st.active ? 0.9 : 0.35);
      medals.forEach((m, i) => { m.rotation.y = -t * 0.35 + Math.sin(t + i) * 0.4; m.position.y = Math.sin(t * 1.4 + i * 1.3) * 0.1; });
      star.rotation.y = t * 1.2;
      if (st.active && !was && launch < 0) launch = t + 1.1; // lift off once the camera arrives
      was = st.active;
      const lt = launch < 0 ? -1 : t - launch;
      let ry = 0.14;
      let fl = 0.8 + Math.sin(t * 18) * 0.2;
      let shake = 0;
      if (lt >= -0.9 && lt < 0) { shake = 0.025; fl = 1.4 + Math.sin(t * 30) * 0.3; }
      else if (lt >= 0 && lt < 3) { ry = 0.14 + 1.9 * lt * lt; fl = 2.6 + Math.sin(t * 30) * 0.5; }
      else if (lt >= 3 && lt < 4.6) { const p = (lt - 3) / 1.6; ry = 0.14 + (1 - easeOutCubic(p)) * 7; fl = 1.6 - p; }
      else if (lt >= 4.6) launch = -1;
      r.position.set(1.15 + (Math.random() - 0.5) * shake, ry, -0.95 + (Math.random() - 0.5) * shake);
      flame.scale.set(1 + (fl - 1) * 0.4, fl, 1 + (fl - 1) * 0.4);
      const smoking = lt >= -0.9 && lt < 2.6;
      puffs.forEach((m, i) => {
        const p = (t * 1.3 + i / puffs.length) % 1;
        const a = m.userData.a;
        m.position.set(1.15 + Math.cos(a) * p * 1.1, 0.25 + p * 0.45, -0.95 + Math.sin(a) * p * 1.1);
        m.scale.setScalar(0.4 + p * 1.4);
        const want = smoking ? (1 - p) * 0.85 : 0;
        m.material.opacity += (want - m.material.opacity) * Math.min(1, dt * 8);
        m.visible = m.material.opacity > 0.01;
      });
    },
  };
}

/* ---------- 04 About & contact: lighthouse and mailbox ---------- */
function lighthouse() {
  const g = new THREE.Group();
  // rocky base
  for (const [x, z, s] of [[0, 0, 1], [0.6, 0.5, 0.6], [-0.5, 0.6, 0.55], [0.5, -0.55, 0.5]]) add(g, new THREE.DodecahedronGeometry(0.75 * s, 0), mat('#b9b2a8', { flatShading: true }), x, 0.1 * s, z).scale.set(1, 0.45, 1);
  // tower: stacked stripes
  const h = 0.52;
  for (let i = 0; i < 6; i++) {
    const rb = 0.62 - i * 0.05;
    cyl(g, rb - 0.05, rb, h, i % 2 ? C.blue : C.white, 0, 0.3 + i * h, 0, 20);
  }
  const top = 0.3 + 6 * h;
  cyl(g, 0.56, 0.56, 0.08, C.navy, 0, top, 0, 24); // gallery
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cyl(g, 0.015, 0.015, 0.22, C.navy, Math.cos(a) * 0.52, top + 0.08, Math.sin(a) * 0.52, 4);
  }
  const lampM = mat('#fff3c4', { emissive: '#ffd36b', emissiveIntensity: 1.3, roughness: 0.3 });
  cyl(g, 0.3, 0.3, 0.42, lampM, 0, top + 0.08, 0, 16);
  add(g, new THREE.ConeGeometry(0.42, 0.42, 16), mat(C.red), 0, top + 0.71, 0);
  add(g, new THREE.SphereGeometry(0.06, 8, 6), mat(C.navy), 0, top + 0.96, 0);
  // rotating light beams
  const beam = new THREE.Group();
  beam.position.set(0, top + 0.29, 0);
  g.add(beam);
  const beamGeo = new THREE.ConeGeometry(0.45, 3.2, 20, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(-1.6, 0, 0);
  const beamM = new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const b = new THREE.Mesh(beamGeo, beamM);
    b.rotation.y = s > 0 ? 0 : Math.PI;
    beam.add(b);
  }
  // keeper's cottage
  rbox(g, 1.0, 0.7, 0.8, C.cream, 0.95, 0.12, -0.45, 0.05);
  const roof = add(g, new THREE.ConeGeometry(0.82, 0.5, 4), mat(C.blue), 0.95, 1.07, -0.45);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.85);
  rbox(g, 0.25, 0.45, 0.04, '#6a4a3a', 0.95, 0.12, -0.03, 0.02);
  // mailbox: the contact point
  const mb = new THREE.Group();
  mb.position.set(1.15, 0, 0.75);
  mb.rotation.y = Math.PI / 4;
  g.add(mb);
  rbox(mb, 0.07, 0.6, 0.07, C.woodDark, 0, 0, 0, 0.02);
  rbox(mb, 0.24, 0.24, 0.42, C.blue, 0, 0.6, 0, 0.1);
  const flag = rbox(mb, 0.03, 0.22, 0.06, C.red, 0.14, 0.72, 0.1, 0.01);
  const letter = new THREE.Group();
  g.add(letter);
  rbox(letter, 0.34, 0.03, 0.24, '#ffffff', 0, 0, 0, 0.01);
  const seal = add(letter, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10), mat(C.red), 0, 0.03, 0, { shadow: false });
  seal.castShadow = false;
  letter.visible = false;
  let beamSpin = 0;
  return {
    group: g,
    top: new THREE.Vector3(0, top + 1.05, 0),
    base: new THREE.Vector3(1.2, 0.2, 1.1),
    anim: (t, dt, st) => {
      beamSpin += dt * (st.active ? 1.6 : 0.6);
      beam.rotation.y = beamSpin;
      beamM.opacity += ((0.16 + st.night * 0.22 + (st.active ? 0.14 : 0)) - beamM.opacity) * Math.min(1, dt * 4);
      flag.rotation.x += ((st.active ? -1.3 : 0) - flag.rotation.x) * Math.min(1, dt * 6);
      // a letter flies up out of the mailbox, again and again, while this part is open
      const p = (t % 2.6) / 2.6;
      letter.visible = st.active;
      if (st.active) {
        letter.position.set(1.15 + p * 1.6, 0.95 + Math.sin(p * Math.PI) * 1.6 + p * 1.2, 0.75 + p * 1.6);
        letter.rotation.set(Math.sin(t * 6) * 0.3, p * 4, Math.cos(t * 5) * 0.3);
        letter.scale.setScalar(p < 0.85 ? 1 : (1 - p) / 0.15);
      }
    },
  };
}

/* ---------- island shell, scenery and life ---------- */
function gull() {
  const g = new THREE.Group();
  const m = mat('#ffffff');
  add(g, new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), m).rotation.z = Math.PI / 2;
  const wings = [];
  for (const s of [1, -1]) {
    const pivot = new THREE.Group();
    g.add(pivot);
    const w = rbox(pivot, 0.12, 0.02, 0.42, m, 0, 0, s * 0.22, 0.01);
    w.castShadow = true;
    wings.push([pivot, s]);
  }
  add(g, new THREE.ConeGeometry(0.03, 0.08, 6), mat(C.gold), 0.17, 0, 0).rotation.z = -Math.PI / 2;
  return { g, wings };
}

export function buildIsland() {
  const root = new THREE.Group();
  // layers: dark base slab, water, sand, grass
  rbox(root, 15, 1.2, 15, C.base, 0, -2.0, 0, 1.4);
  const water = rbox(root, 14.6, 0.55, 14.6, mat(C.water, { roughness: 0.35 }), 0, -1.05, 0, 1.3);
  rbox(root, 10.6, 0.8, 10.6, C.sand, 0, -0.85, 0, 1.6);
  rbox(root, 9.2, 0.35, 9.2, C.grass, 0, -0.35, 0, 1.3);
  // terracotta paths in a cross + central plaza
  rbox(root, 9.0, 0.04, 1.0, C.path, 0, 0, 0, 0.02);
  rbox(root, 1.0, 0.04, 9.0, C.path, 0, 0, 0, 0.02);
  cyl(root, 1.25, 1.25, 0.06, '#f2a477', 0, 0, 0, 32);
  // path stripes (like a crossing) where the paths meet the sand
  for (const [x, z, rx] of [[4.75, 0, false], [0, 4.75, true]]) {
    for (let i = -1; i <= 1; i++) rbox(root, rx ? 0.18 : 0.5, 0.03, rx ? 0.5 : 0.18, '#ffffff', rx ? i * 0.3 : x, -0.15, rx ? z : i * 0.3, 0.01);
  }

  // the "M" logo cube on a pedestal at the centre
  cyl(root, 0.42, 0.5, 0.5, C.white, 0, 0.06, 0, 20);
  const logoTex = canvasTex(256, 256, (c, w) => {
    const grd = c.createLinearGradient(0, 0, w, w);
    grd.addColorStop(0, '#2f6bff');
    grd.addColorStop(1, '#1a3fae');
    c.fillStyle = grd;
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#fff';
    c.lineWidth = 24;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(70, 182);
    c.lineTo(70, 80);
    c.lineTo(128, 140);
    c.lineTo(186, 80);
    c.lineTo(186, 182);
    c.stroke();
    c.fillStyle = '#ffb547';
    c.beginPath();
    c.arc(200, 54, 18, 0, Math.PI * 2);
    c.fill();
  });
  const logo = add(root, new RoundedBoxGeometry(0.7, 0.7, 0.7, 3, 0.12), new THREE.MeshStandardMaterial({ map: logoTex, roughness: 0.5 }), 0, 1.05, 0);

  // landmarks in the four quadrants
  const spots = [
    [workshop(), 2.55, -2.55],
    [office(), -2.55, -2.55],
    [trophies(), 2.55, 2.55],
    [lighthouse(), -2.55, 2.55],
  ];
  const landmarks = spots.map(([lm, x, z], i) => {
    lm.group.position.set(x, 0, z);
    lm.group.traverse((o) => { o.userData.section = i; });
    root.add(lm.group);
    lm.top.add(lm.group.position);
    lm.base.add(lm.group.position);
    lm.center = new THREE.Vector3(x, 1.2, z);
    return lm;
  });

  // palms, lamps, rocks
  const palms = [
    palm(root, 4.2, -0.9, 1, 0.35, 0.3),
    palm(root, 4.3, 1.0, 0.85, 0.3, -1.2),
    palm(root, -4.25, 0.9, 1.05, 0.3, 2.6),
    palm(root, -0.9, -4.3, 0.85, 0.25, 1.9),
    palm(root, 4.4, 4.0, 0.8, 0.4, -0.6),
  ];
  const lampSpots = [lamp(root, 0.75, 1.5), lamp(root, -1.5, -0.75)];
  for (const [x, z, s] of [[5.7, 2.4, 0.35], [-2.3, 6.0, 0.3], [6.0, -3.3, 0.28], [-5.9, -1.8, 0.32]]) add(root, new THREE.DodecahedronGeometry(s, 0), mat('#b9b2a8', { flatShading: true }), x, -0.7, z);

  // jetty with a small boat
  for (let i = 0; i < 6; i++) rbox(root, 0.32, 0.06, 1.1, C.wood, 5.4 + i * 0.36, -0.62, -2.4, 0.02);
  for (const dx of [5.4, 7.2]) for (const dz of [-2.85, -1.95]) cyl(root, 0.05, 0.05, 0.5, C.woodDark, dx, -0.95, dz, 6);
  const boat = new THREE.Group();
  boat.position.set(6.3, -0.55, -0.8);
  root.add(boat);
  rbox(boat, 1.1, 0.25, 0.48, C.white, 0, -0.1, 0, 0.1);
  rbox(boat, 1.12, 0.06, 0.5, C.red, 0, 0.1, 0, 0.03);
  cyl(boat, 0.02, 0.02, 0.9, C.woodDark, 0, 0.12, 0, 6);
  const sail = add(boat, new THREE.ConeGeometry(0.3, 0.75, 3), mat(C.white), 0.12, 0.62, 0);
  sail.scale.set(1, 1, 0.15);

  // wave sparkles on the water
  const waves = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 6.2 + (i % 3) * 0.2;
    const w = add(root, new RoundedBoxGeometry(0.5, 0.03, 0.08, 1, 0.015), mat('#e9fbff'), Math.cos(a) * r, -0.49, Math.sin(a) * r, { shadow: false });
    w.rotation.y = -a + Math.PI / 2;
    waves.push(w);
  }

  // seagulls circling
  const gulls = [0, 1, 2].map((i) => {
    const b = gull();
    root.add(b.g);
    return { ...b, r: 5.5 + i * 1.3, h: 5.8 + i * 0.9, s: 0.25 + i * 0.05, o: i * 2.1 };
  });

  /* ---- drifting clouds (they cast soft shadows on the island) ---- */
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1e6', emissiveIntensity: 0.35, roughness: 1, transparent: true, opacity: 0.92 });
  const clouds = [0, 1, 2, 3].map((i) => {
    const c = new THREE.Group();
    const n = 3 + (i % 2);
    for (let k = 0; k < n; k++) {
      const m = add(c, new THREE.SphereGeometry(0.5 + ((k * 7 + i) % 3) * 0.16, 16, 10), cloudM, k * 0.6 - n * 0.3, ((k + i) % 2) * 0.2, ((k * 5 + i) % 3) * 0.25 - 0.25);
      m.receiveShadow = false;
    }
    c.scale.set(1.2, 0.7, 1);
    root.add(c);
    return { c, a: Math.PI * 1.25 + (i - 1.5) * 0.75, r: 8.4 + (i % 2) * 1.2, h: 6.4 + (i % 3) * 0.6, s: 0.12 + i * 0.03 };
  });

  /* ---- a little plane towing a banner ---- */
  const plane = new THREE.Group();
  root.add(plane);
  add(plane, new THREE.CapsuleGeometry(0.16, 0.7, 4, 10), mat(C.red), 0, 0, 0).rotation.z = Math.PI / 2;
  rbox(plane, 0.3, 0.04, 1.5, C.white, 0.05, 0.02, 0, 0.02);
  rbox(plane, 0.18, 0.03, 0.6, C.white, -0.5, 0.06, 0, 0.01);
  rbox(plane, 0.18, 0.28, 0.03, C.red, -0.52, 0.06, 0, 0.01);
  const prop = rbox(plane, 0.03, 0.5, 0.06, C.navy, 0.56, -0.25, 0, 0.01);
  const bannerTex = canvasTex(1024, 192, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = C.blue;
    c.fillRect(0, 0, 18, h);
    c.fillStyle = '#15120f';
    c.font = `700 ${Math.round(h * 0.5)}px "Space Grotesk", system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText("HELLO, I'M MARK", w / 2, h / 2 + 6);
  });
  const banner = add(root, new THREE.PlaneGeometry(4.2, 0.8, 12, 1), new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.8 }), 0, 0, 0);
  const bannerPos = banner.geometry.attributes.position;
  const bannerX = Float32Array.from({ length: bannerPos.count }, (_, i) => bannerPos.getX(i));

  /* ---- a fish that jumps out of the water now and then ---- */
  const fish = new THREE.Group();
  root.add(fish);
  const fb = add(fish, new THREE.SphereGeometry(0.2, 10, 8), mat('#ff8a3d'), 0, 0, 0);
  fb.scale.set(1.6, 0.8, 0.6);
  const tail = add(fish, new THREE.ConeGeometry(0.16, 0.26, 4), mat('#ff8a3d'), -0.38, 0, 0);
  tail.rotation.z = Math.PI / 2;
  const splash = add(root, new THREE.TorusGeometry(0.3, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), 0, -0.48, 0, { shadow: false });
  splash.rotation.x = Math.PI / 2;
  fish.visible = false;

  /* ---- night: fireflies, glowing windows and lamps ---- */
  const dot = canvasTex(64, 64, (c) => {
    const g2 = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g2.addColorStop(0, 'rgba(255,255,255,1)');
    g2.addColorStop(0.35, 'rgba(255,240,170,0.8)');
    g2.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g2;
    c.fillRect(0, 0, 64, 64);
  });
  const FLIES = 40;
  const flyGeo = new THREE.BufferGeometry();
  const flyPos = new Float32Array(FLIES * 3);
  const flySeed = Array.from({ length: FLIES }, (_, i) => [Math.cos(i * 2.39) * (1 + (i % 9) * 0.5), 0.4 + (i % 5) * 0.35, Math.sin(i * 2.39) * (1 + (i % 9) * 0.5), i * 0.7]);
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe48a' }));
  root.add(flies);
  const glass = mat(C.glass, { roughness: 0.25, metalness: 0.2 });
  glass.emissive.set('#ffc46b');
  const bulbs = [mat('#fff3c4', { emissive: '#ffd77a', emissiveIntensity: 1.2 }), mat('#fff3c4', { emissive: '#ffd36b', emissiveIntensity: 1.3, roughness: 0.3 })];
  const glows = [...lampSpots, new THREE.Vector3(-2.55, 3.6, 2.55), new THREE.Vector3(2.0, 1.4, -1.6)].map((v) => {
    const l = new THREE.PointLight('#ffc56b', 0, 5, 2);
    l.position.copy(v);
    root.add(l);
    return l;
  });

  /* ---- intro: the island rises and everything pops up in turn ---- */
  const pops = [
    ...landmarks.map((lm, i) => [lm.group, 0.55 + i * 0.16]),
    ...palms.map((p, i) => [p, 1.15 + i * 0.07]),
    [logo, 1.5], [boat, 1.3], [plane, 1.8], ...clouds.map((c, i) => [c.c, 1.4 + i * 0.1]),
  ].map(([o, d]) => ({ o, d, s: o.scale.clone() }));
  const lift = landmarks.map(() => 0);
  let introDone = false;

  const update = (t, still, st = {}) => {
    const dt = st.dt ?? 0.016;
    const night = st.night ?? 0;
    // night lighting (works even with reduced motion)
    glass.emissiveIntensity = night * 0.95;
    bulbs[0].emissiveIntensity = 0.6 + night * 2.6;
    bulbs[1].emissiveIntensity = 0.8 + night * 2.4;
    glows.forEach((l) => { l.intensity = night * 9; });
    flies.material.opacity = night;
    flies.visible = night > 0.02;
    cloudM.color.setScalar(1 - night * 0.55);
    cloudM.emissiveIntensity = 0.35 * (1 - night);
    water.material.color.setHSL(0.52 + night * 0.08, 0.55 - night * 0.15, 0.6 - night * 0.28 + (still ? 0 : Math.sin(t * 0.6) * 0.012));

    // intro
    if (!introDone) {
      const q = still ? 1 : clamp01(t / 0.9);
      root.position.y = -4 * (1 - easeOutCubic(q));
      let all = q >= 1;
      for (const p of pops) {
        const k = still ? 1 : clamp01((t - p.d) / 0.55);
        if (k < 1) all = false;
        p.o.scale.copy(p.s).multiplyScalar(Math.max(0.0001, easeOutBack(k)));
      }
      introDone = all;
    }
    // hovered landmark lifts a little
    landmarks.forEach((lm, i) => {
      lift[i] += ((st.hover === i ? 0.22 : 0) - lift[i]) * Math.min(1, dt * 10);
      lm.group.position.y = lift[i];
    });
    if (still) {
      landmarks.forEach((lm, i) => lm.anim(0, 0, { ...st, active: st.active === i, night }));
      return;
    }

    logo.rotation.y = t * 0.5;
    logo.position.y = 1.05 + Math.sin(t * 1.6) * 0.06;
    landmarks.forEach((lm, i) => lm.anim(t, dt, { active: st.active === i, night }));
    boat.position.y = -0.55 + Math.sin(t * 1.3) * 0.03;
    boat.rotation.z = Math.sin(t * 1.1) * 0.05;
    waves.forEach((w, i) => { w.scale.x = 0.7 + Math.sin(t * 1.5 + i) * 0.3; });
    gulls.forEach((b) => {
      const a = t * b.s + b.o;
      b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t + b.o) * 0.3, Math.sin(a) * b.r);
      b.g.rotation.y = -a - Math.PI / 2;
      b.wings.forEach(([p, s]) => { p.rotation.x = s * Math.sin(t * 6 + b.o) * 0.45; });
    });
    clouds.forEach((c) => {
      const a = c.a + Math.sin(t * c.s + c.a) * 0.35;
      c.c.position.set(Math.cos(a) * c.r, c.h + Math.sin(t * 0.4 + c.a) * 0.15, Math.sin(a) * c.r);
      c.c.rotation.y = -a;
    });
    // plane circles high above, the banner waves behind it
    const pa = t * 0.16 + 2;
    const PR = 10.5;
    const PH = 6.2 + Math.sin(t * 0.5) * 0.3;
    plane.position.set(Math.cos(pa) * PR, PH, Math.sin(pa) * PR);
    plane.rotation.set(0.25, -pa - Math.PI / 2, 0);
    prop.rotation.x = t * 40;
    const ba = pa - 0.31;
    banner.position.set(Math.cos(ba) * PR, PH, Math.sin(ba) * PR);
    banner.rotation.set(0, -ba - Math.PI / 2, 0);
    for (let i = 0; i < bannerPos.count; i++) bannerPos.setZ(i, Math.sin(bannerX[i] * 2.2 + t * 7) * 0.1 * (2.1 - bannerX[i]) / 4.2);
    bannerPos.needsUpdate = true;
    // fish jump every 5.5 s at a new spot on the water
    const cyc = t / 5.5;
    const fp = (cyc % 1) * 5.5 / 1.1;
    const fa = Math.floor(cyc) * 2.4 + 0.7;
    const fr = 6.4;
    if (fp < 1) {
      fish.visible = true;
      const dir = new THREE.Vector3(-Math.sin(fa), 0, Math.cos(fa));
      fish.position.set(Math.cos(fa) * fr + dir.x * (fp - 0.5) * 1.4, -0.45 + Math.sin(fp * Math.PI) * 1.3, Math.sin(fa) * fr + dir.z * (fp - 0.5) * 1.4);
      fish.rotation.set(0, -fa - Math.PI / 2, Math.cos(fp * Math.PI) * 0.9);
      tail.rotation.y = Math.sin(t * 25) * 0.4;
    } else fish.visible = false;
    const sp = fp - 0.92;
    if (sp > 0 && sp < 0.6) {
      splash.position.set(Math.cos(fa) * fr + -Math.sin(fa) * 0.6, -0.48, Math.sin(fa) * fr + Math.cos(fa) * 0.6);
      splash.scale.setScalar(0.5 + sp * 3);
      splash.material.opacity = (0.6 - sp) * 1.4;
    } else splash.material.opacity = 0;
    // fireflies drift around at night
    if (flies.visible) {
      flySeed.forEach(([x, y, z, o], i) => {
        flyPos[i * 3] = x + Math.sin(t * 0.7 + o) * 0.5;
        flyPos[i * 3 + 1] = y + Math.sin(t * 1.3 + o * 2) * 0.25;
        flyPos[i * 3 + 2] = z + Math.cos(t * 0.6 + o) * 0.5;
      });
      flyGeo.attributes.position.needsUpdate = true;
    }
  };
  update(0, false);
  return { root, landmarks, update };
}
