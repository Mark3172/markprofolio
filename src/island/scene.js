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
}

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
  return { group: g, top: new THREE.Vector3(-0.3, 3.1, -0.3), base: new THREE.Vector3(1.2, 0.2, 1.2), anim: (t) => { scr.material.color.setScalar(0.92 + Math.sin(t * 2) * 0.08); } };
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
  return { group: g, top: new THREE.Vector3(0, y + 1.2, 0), base: new THREE.Vector3(0.6, 0.2, 1.4), anim: (t) => { blink.material.emissiveIntensity = Math.sin(t * 3) > 0 ? 1.4 : 0.1; } };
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
  return {
    group: g,
    top: new THREE.Vector3(0.05, 2.9, -0.05),
    base: new THREE.Vector3(1.3, 0.2, 1.3),
    anim: (t) => {
      ring.rotation.y = t * 0.35;
      medals.forEach((m, i) => { m.rotation.y = -t * 0.35 + Math.sin(t + i) * 0.4; m.position.y = Math.sin(t * 1.4 + i * 1.3) * 0.1; });
      star.rotation.y = t * 1.2;
      flame.scale.y = 0.8 + Math.sin(t * 18) * 0.2;
      r.position.y = 0.14 + Math.max(0, Math.sin(t * 0.8)) * 0.04;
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
  return {
    group: g,
    top: new THREE.Vector3(0, top + 1.05, 0),
    base: new THREE.Vector3(1.2, 0.2, 1.1),
    anim: (t) => { beam.rotation.y = t * 0.6; flag.rotation.x = Math.sin(t * 2) > 0.6 ? -0.5 : 0; },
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
  palm(root, 4.2, -0.9, 1, 0.35, 0.3);
  palm(root, 4.3, 1.0, 0.85, 0.3, -1.2);
  palm(root, -4.25, 0.9, 1.05, 0.3, 2.6);
  palm(root, -0.9, -4.3, 0.85, 0.25, 1.9);
  palm(root, 4.4, 4.0, 0.8, 0.4, -0.6);
  lamp(root, 0.75, 1.5);
  lamp(root, -1.5, -0.75);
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

  const update = (t, still) => {
    if (still) return;
    logo.rotation.y = t * 0.5;
    logo.position.y = 1.05 + Math.sin(t * 1.6) * 0.06;
    landmarks.forEach((lm) => lm.anim(t));
    boat.position.y = -0.55 + Math.sin(t * 1.3) * 0.03;
    boat.rotation.z = Math.sin(t * 1.1) * 0.05;
    waves.forEach((w, i) => { w.scale.x = 0.7 + Math.sin(t * 1.5 + i) * 0.3; });
    gulls.forEach((b) => {
      const a = t * b.s + b.o;
      b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t + b.o) * 0.3, Math.sin(a) * b.r);
      b.g.rotation.y = -a - Math.PI / 2;
      b.wings.forEach(([p, s]) => { p.rotation.x = s * Math.sin(t * 6 + b.o) * 0.45; });
    });
    water.material.color.setHSL(0.51, 0.55, 0.6 + Math.sin(t * 0.6) * 0.012);
  };
  update(0, false);
  return { root, landmarks, update };
}
