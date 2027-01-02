// The mighty silverback of RwandaBag: watches your pointer, beats its chest and roars when clicked.
// An original character, sculpted in code.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const css = document.createElement('style');
css.textContent = `
  .buddy{position:fixed;right:78px;bottom:0;width:clamp(150px,22vw,280px);aspect-ratio:1;z-index:29}
  .buddy canvas{display:block;width:100%;height:100%;cursor:pointer;
    filter:drop-shadow(0 0 8px rgba(255,243,210,.5)) drop-shadow(0 8px 10px rgba(0,0,0,.3))}
  .buddy button{position:absolute;top:14%;left:70%;width:26px;height:26px;border:0;border-radius:50%;
    background:rgba(15,61,36,.75);color:#fff;font-size:15px;cursor:pointer}
  @media (max-width:600px){.buddy{width:128px;right:60px}}`;
document.head.appendChild(css);

const box = document.createElement('div');
box.className = 'buddy';
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.domElement.setAttribute('aria-label', 'Silverback gorilla');
box.appendChild(renderer.domElement);
const close = document.createElement('button');
close.type = 'button';
close.textContent = '\u00d7';
close.setAttribute('aria-label', 'Hide the gorilla');
box.appendChild(close);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 2.4, 7.6);
camera.lookAt(0, 1.68, 0);
scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x4a5a3a, 2.2));
const sun = new THREE.DirectionalLight(0xffe9c4, 2.8);
sun.position.set(4, 7, 6);
scene.add(sun);
const rim = new THREE.DirectionalLight(0xcfe6ff, 2.4);
rim.position.set(-5, 4, -4);
scene.add(rim);

const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const sphere = new THREE.SphereGeometry(1, 36, 24);
function ball(parent, material, x, y, z, sx, sy = sx, sz = sx) {
  const m = new THREE.Mesh(sphere, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---- Sculpting: shapes are distance fields, melted together and turned into one mesh. ----
const hyp = Math.hypot;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const carve = (a, b, k) => -join(-a, b, k);
const oval = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = x - cx, py = y - cy, pz = z - cz;
  const k0 = hyp(px / rx, py / ry, pz / rz), k1 = hyp(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k1 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
};
const limb = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return hyp(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
};
const wrinkle = (x, y, z) => Math.sin(x * 47 + Math.sin(y * 31)) * Math.sin(y * 53 + Math.sin(z * 29)) * Math.sin(z * 41 + Math.sin(x * 37));

function surface(sdf, min, max, cell) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1);
  const [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    val[id(i, j, k)] = sdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const vert = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], index = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (let axis = 0; axis < 3; axis++) for (let e = 0; e < 4; e++) {
      const a = [0, 0, 0];
      a[(axis + 1) % 3] = e & 1; a[(axis + 2) % 3] = e >> 1;
      const b = [...a]; b[axis] = 1;
      const va = val[id(i + a[0], j + a[1], k + a[2])], vb = val[id(i + b[0], j + b[1], k + b[2])];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; count++;
    }
    if (!count) continue;
    const x = min[0] + (i + sx / count) * cell, y = min[1] + (j + sy / count) * cell, z = min[2] + (k + sz / count) * cell;
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(x, y, z);
    const h = 0.008;
    const gx = sdf(x + h, y, z) - sdf(x - h, y, z), gy = sdf(x, y + h, z) - sdf(x, y - h, z), gz = sdf(x, y, z + h) - sdf(x, y, z - h);
    const len = hyp(gx, gy, gz) || 1;
    nor.push(gx / len, gy / len, gz / len);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    for (let axis = 0; axis < 3; axis++) {
      const p = [i, j, k], q = [i, j, k]; q[axis]++;
      if (q[axis] >= n[axis]) continue;
      const inside = val[id(...p)] < 0;
      if (inside === (val[id(...q)] < 0)) continue;
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      const quad = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([du, dv]) => { const c = [...p]; c[u] -= du; c[v] -= dv; return vert[id(...c)]; });
      if (!inside) quad.reverse();
      index.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
  }
  return { pos, nor, index };
}

const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const furMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
// Light both sides of a hair by the skin it grows from.
furMat.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
    'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
};

let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const colour = hex => new THREE.Color(hex);
const SKIN = colour(0x635955), COAT = colour(0x3a2f29), BROWN = colour(0x5e3d27), SILVER = colour(0xb4b1ad);

// look(x, y, z) says how furry a spot is (0 = bare leather), its hair colour and hair length.
function sculpt(parent, sdf, min, max, cell, look, hairs) {
  cell *= 1.4;
  hairs = Math.round(hairs * 0.55);
  const { pos, nor, index } = surface(sdf, min, max, cell);
  const col = [], tmp = new THREE.Color();
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], l = look(x, y, z);
    tmp.copy(SKIN).lerp(l.color, l.fur).multiplyScalar(1 + wrinkle(x * 0.6, y * 0.6, z * 0.6) * 0.18);
    col.push(tmp.r, tmp.g, tmp.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  const skin = new THREE.Mesh(geo, skinMat);
  skin.castShadow = skin.receiveShadow = true;
  parent.add(skin);

  // Scatter hairs evenly by triangle area.
  const areas = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  let total = 0;
  for (let t = 0; t < index.length; t += 3) {
    A.fromArray(pos, index[t] * 3); B.fromArray(pos, index[t + 1] * 3); C.fromArray(pos, index[t + 2] * 3);
    total += B.sub(A).cross(C.sub(A)).length();
    areas.push(total);
  }
  const hp = [], hn = [], hc = [], hi = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3(), flow = new THREE.Vector3(), side = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let h = 0; h < hairs; h++) {
    const r = (h + rand()) / hairs * total;
    let lo = 0, hiT = areas.length - 1;
    while (lo < hiT) { const m = (lo + hiT) >> 1; if (areas[m] < r) lo = m + 1; else hiT = m; }
    const a = index[lo * 3], b = index[lo * 3 + 1], c = index[lo * 3 + 2];
    let u = rand(), v = rand();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); C.fromArray(pos, c * 3);
    P.copy(A).addScaledVector(B.sub(A), u).addScaledVector(C.sub(A), v);
    const l = look(P.x, P.y, P.z);
    if (rand() > l.fur) continue;
    N.fromArray(nor, a * 3);
    flow.set((rand() - 0.5) * 0.7, -1 + (rand() - 0.5) * 0.5, -0.25 + (rand() - 0.5) * 0.5);
    flow.addScaledVector(N, -flow.dot(N)).normalize().addScaledVector(N, 0.3 + rand() * 0.35).normalize();
    const len = l.length * (0.6 + rand() * 0.8);
    side.crossVectors(flow, N).normalize().multiplyScalar(0.0085);
    const base = hp.length / 3, shade = 0.7 + rand() * 0.75;
    const push = (point, w, tone) => {
      hp.push(point.x + side.x * w, point.y + side.y * w, point.z + side.z * w);
      hn.push(N.x, N.y, N.z);
      hc.push(l.color.r * tone, l.color.g * tone, l.color.b * tone);
    };
    push(P, 1, shade * 0.8); push(P, -1, shade * 0.8);
    Q.copy(P).addScaledVector(flow, len * 0.55);
    push(Q, 0.65, shade); push(Q, -0.65, shade);
    Q.addScaledVector(flow, len * 0.45).y -= len * 0.22; // tip droops
    push(Q, 0, shade * 1.7);
    hi.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const hair = new THREE.BufferGeometry();
  hair.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(hn, 3));
  hair.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
  hair.setIndex(hi);
  const coat = new THREE.Mesh(hair, furMat);
  coat.receiveShadow = true;
  parent.add(coat);
}

// A seated silverback: it stays put and only looks around.
const gorilla = new THREE.Group();
scene.add(gorilla);
const torso = new THREE.Group();
gorilla.add(torso);

sculpt(torso, (x, y, z) => {
  const ax = Math.abs(x);
  let d = oval(x, y, z, 0, 0.9, 0, 0.74, 0.7, 0.62);
  d = join(d, oval(x, y, z, 0, 1.55, -0.08, 0.86, 0.72, 0.62), 0.4);
  d = join(d, oval(ax, y, z, 0.62, 1.93, -0.17, 0.55, 0.46, 0.47), 0.35);
  d = join(d, oval(x, y, z, 0, 2.2, -0.06, 0.5, 0.52, 0.46), 0.3);
  d = join(d, oval(ax, y, z, 0.32, 1.67, 0.34, 0.37, 0.28, 0.23), 0.14);
  return d + wrinkle(x * 0.35, y * 0.35, z * 0.35) * 0.008;
}, [-1.35, 0.05, -0.85], [1.35, 2.8, 0.85], 0.045, (x, y, z) => {
  const chest = (1 - smooth(0.7, 1.15, hyp(x / 0.55, (y - 1.6) / 0.42))) * smooth(0.15, 0.4, z);
  const back = smooth(0.05, -0.35, z) * smooth(2.1, 1.7, y);
  return { fur: 1 - chest * 0.93, color: COAT.clone().lerp(SILVER, back), length: 0.17 - back * 0.08 };
}, 30000);

// Arms pivot at the shoulder; knuckles rest on the ground.
const arms = [-1, 1].map(side => {
  const arm = new THREE.Group();
  arm.position.set(side * 1.0, 1.85, 0);
  torso.add(arm);
  const elbow = [side * 0.24, -0.78, 0.02], wrist = [side * 0.25, -1.52, 0.42];
  sculpt(arm, (x, y, z) => {
    let d = limb(x, y, z, [0, 0, -0.05], elbow, 0.36, 0.27);
    d = join(d, limb(x, y, z, elbow, wrist, 0.29, 0.17), 0.12);
    d = join(d, oval(x, y, z, side * 0.25, -1.63, 0.5, 0.23, 0.17, 0.2), 0.1);
    for (let f = -1.5; f <= 1.5; f++) {
      const fx = side * 0.25 + f * 0.108;
      d = join(d, limb(x, y, z, [fx, -1.62, 0.6], [fx, -1.72, 0.72], 0.068, 0.062), 0.035);
      d = join(d, limb(x, y, z, [fx, -1.72, 0.72], [fx, -1.78, 0.6], 0.062, 0.05), 0.025);
    }
    return d + wrinkle(x, y, z) * 0.004;
  }, [-0.8, -1.88, -0.5], [0.8, 0.45, 0.88], 0.027, (x, y, z) => ({
    fur: smooth(-1.6, -1.4, y), color: COAT, length: 0.12 + 0.09 * smooth(-0.6, -1.1, y) * smooth(-1.5, -1.25, y)
  }), 12000);
  return { arm, side };
});

// Folded legs and feet.
for (const side of [-1, 1]) {
  const knee = [side * 0.9, 0.5, 0.45], ankle = [side * 0.52, 0.2, 0.7];
  sculpt(gorilla, (x, y, z) => {
    let d = limb(x, y, z, [side * 0.42, 0.6, -0.08], knee, 0.4, 0.27);
    d = join(d, limb(x, y, z, knee, ankle, 0.25, 0.15), 0.12);
    d = join(d, oval(x, y, z, side * 0.48, 0.14, 0.88, 0.2, 0.13, 0.28), 0.1);
    for (let f = -1.5; f <= 1.5; f++) {
      const fx = side * 0.48 + f * 0.1;
      d = join(d, limb(x, y, z, [fx, 0.12, 1.05], [fx * 1.02, 0.08, 1.21], 0.06, 0.05), 0.03);
    }
    return d + wrinkle(x, y, z) * 0.004;
  }, [side < 0 ? -1.35 : 0, -0.02, -0.55], [side < 0 ? 0 : 1.35, 1.1, 1.3], 0.028, (x, y, z) => ({
    fur: 1 - smooth(0.76, 0.92, z) * smooth(0.36, 0.24, y), color: COAT, length: 0.13
  }), 7000);
}

const head = new THREE.Group();
head.position.set(0, 2.5, 0.25);
head.rotation.order = 'YXZ';
torso.add(head);

sculpt(head, (x, y, z) => {
  const ax = Math.abs(x);
  let d = oval(x, y, z, 0, 0.08, -0.1, 0.52, 0.52, 0.5);
  d = join(d, oval(x, y, z, 0, 0.5, -0.2, 0.27, 0.42, 0.34), 0.22); // crest
  d = join(d, oval(ax, y, z, 0.28, -0.14, 0.18, 0.25, 0.28, 0.25), 0.12); // cheeks
  d = join(d, oval(x, y, z, 0, -0.31, 0.34, 0.35, 0.27, 0.33), 0.09); // muzzle
  d = join(d, oval(x, y, z, 0, -0.44, 0.24, 0.3, 0.18, 0.31), 0.07); // jaw
  d = join(d, limb(ax, y, z, [0, 0.19, 0.46], [0.34, 0.145, 0.35], 0.125, 0.09), 0.07); // brow
  d = carve(d, hyp(ax - 0.19, y - 0.035, z - 0.52) - 0.12, 0.04); // eye sockets
  d = join(d, limb(x, y, z, [0, 0.1, 0.44], [0, -0.1, 0.6], 0.055, 0.08), 0.06); // nose bridge
  d = join(d, oval(ax, y, z, 0.115, -0.15, 0.605, 0.15, 0.115, 0.125), 0.04); // nostril flanges
  d = carve(d, limb(x, y, z, [0, -0.04, 0.72], [0, -0.16, 0.74], 0.008, 0.012), 0.025);
  d = carve(d, oval(ax, y - (ax - 0.095) * 0.5, z, 0.095, -0.155, 0.715, 0.055, 0.036, 0.1), 0.02); // nostrils
  d = carve(d, limb(ax, y, z, [0, -0.36, 0.69], [0.13, -0.365, 0.66], 0.022, 0.02), 0.025); // mouth
  d = carve(d, limb(ax, y, z, [0.13, -0.365, 0.66], [0.26, -0.43, 0.54], 0.02, 0.008), 0.025);
  d = join(d, oval(ax, y, z, 0.53, 0.05, -0.08, 0.075, 0.14, 0.09), 0.03); // ears
  d = carve(d, oval(ax, y, z, 0.59, 0.05, -0.05, 0.05, 0.08, 0.05), 0.02);
  const face = smooth(0.2, 0.45, z);
  return d + wrinkle(x, y, z) * 0.0025 + Math.sin((y + x * x * 0.8) * 95) * 0.004 * face * smooth(0.35, 0.1, Math.abs(y + 0.04));
}, [-0.68, -0.68, -0.68], [0.68, 0.98, 0.82], 0.018, (x, y, z) => {
  const face = smooth(0.16, 0.34, z) * (1 - smooth(0.85, 1.15, hyp(x / 0.42, (y + 0.18) / 0.45)));
  const ear = smooth(0.48, 0.54, Math.abs(x)) * smooth(0.28, 0.18, Math.abs(y - 0.05));
  return { fur: 1 - Math.max(face, ear), color: COAT.clone().lerp(BROWN, smooth(0.25, 0.65, y)), length: 0.065 + 0.05 * smooth(0.3, 0.7, y) };
}, 17000);

const leather = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.55, side: THREE.DoubleSide });
const glossy = (color, roughness = 0.08) => new THREE.MeshStandardMaterial({ color, roughness });
const eyeWhite = glossy(0x0d0705), iris = glossy(0x2e1506), black = glossy(0x030202), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
const lidGeo = new THREE.SphereGeometry(0.09, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.34);

const eyes = [-0.19, 0.19].map(x => {
  const eye = new THREE.Group();
  eye.position.set(x * 0.95, 0.035, 0.39);
  eye.scale.setScalar(0.92);
  head.add(eye);
  const pupil = new THREE.Group(); // the eyeball, which turns
  eye.add(pupil);
  ball(pupil, eyeWhite, 0, 0, 0, 0.082);
  ball(pupil, iris, 0, 0, 0.068, 0.038, 0.038, 0.017);
  ball(pupil, black, 0, 0, 0.082, 0.018, 0.018, 0.006);
  ball(eye, glint, 0.018, 0.018, 0.087, 0.006);
  const lid = new THREE.Mesh(lidGeo, leather);
  const lower = new THREE.Mesh(lidGeo, leather);
  lower.rotation.x = Math.PI - 0.12;
  eye.add(lid, lower);
  return { lid, pupil };
});


// Its RwandaBag ecobag: woven carton strips, black trim, worn across the chest.
const weave = document.createElement('canvas');
weave.width = weave.height = 256;
const g = weave.getContext('2d');
const strips = ['#1747b5', '#ef6a1f', '#1747b5', '#c9ced6', '#1747b5', '#7fae1e', '#ef6a1f', '#1747b5'];
for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
  g.fillStyle = (row + col) % 2 ? '#f4f4f0' : strips[(row * 7 + col * 3 + (row * col) % 5) % strips.length];
  g.fillRect(col * 32, row * 32, 32, 32);
  g.fillStyle = 'rgba(0,0,0,.28)'; // shadow where one strip passes under the next
  if ((row + col) % 2) g.fillRect(col * 32, row * 32, 3, 32); else g.fillRect(col * 32, row * 32, 32, 3);
}
const woven = new THREE.CanvasTexture(weave);
woven.colorSpace = THREE.SRGBColorSpace;
const bag = new THREE.Group();
bag.position.set(-0.47, 0.9, 0.95);
bag.scale.setScalar(1.4);
bag.rotation.set(-0.08, -0.22, 0.07);
torso.add(bag);
const bodyGeo = new THREE.BoxGeometry(0.78, 0.66, 0.24);
const corners = bodyGeo.attributes.position;
for (let i = 0; i < corners.count; i++) if (corners.getY(i) < 0) corners.setX(i, corners.getX(i) * 0.86);
bodyGeo.computeVertexNormals();
bag.add(new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ map: woven, roughness: 0.38 })));
const trim = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.6 });
for (const [y, w] of [[0.33, 0.81], [-0.33, 0.69]]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.27), trim);
  edge.position.y = y;
  bag.add(edge);
}
const hide = new THREE.MeshStandardMaterial({ color: 0x9a5524, roughness: 0.5 });
const cord = (parent, points, radius) => parent.add(new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 48, radius, 10), hide));
cord(bag, [[-0.2, 0.34, 0.08], [-0.13, 0.52, 0.09], [0.13, 0.52, 0.09], [0.2, 0.34, 0.08]], 0.028); // handle
cord(torso, [[-0.14, 1.32, 0.94], [-0.02, 1.52, 0.76], [0.25, 1.86, 0.68], [0.5, 2.2, 0.55], [0.62, 2.48, 0.18], [0.55, 2.42, -0.3]], 0.045);
const label = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
label.position.set(0, -0.02, 0.132);
bag.add(label);
new THREE.TextureLoader().load(new URL('../photos/logo-mark.png', import.meta.url).href, tex => {
  tex.colorSpace = THREE.SRGBColorSpace;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.27), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mark.position.set(0, -0.02, 0.135);
  bag.add(mark);
});

// The roar: an open mouth with four fangs, grown while the chest beats.
const roar = new THREE.Group();
roar.position.set(0, -0.39, 0.655);
head.add(roar);
ball(roar, glossy(0x2a0807, 0.6), 0, 0, 0, 0.17, 0.11, 0.045);
ball(roar, glossy(0xa2454a, 0.45), 0, -0.05, 0.03, 0.09, 0.035, 0.03);
const ivory = glossy(0xe9dfc4, 0.35);
for (const x of [-0.105, 0.105]) {
  ball(roar, ivory, x, 0.055, 0.04, 0.022, 0.045, 0.018);
  ball(roar, ivory, x * 0.85, -0.065, 0.04, 0.018, 0.034, 0.016);
}
roar.visible = false;

// Pointer position relative to the gorilla's face, each from -1 to 1.
const look = { x: 0, y: 0 };
addEventListener('pointermove', e => {
  const r = box.getBoundingClientRect();
  look.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth * 0.45), -1, 1);
  look.y = THREE.MathUtils.clamp((r.top + r.height * 0.3 - e.clientY) / (innerHeight * 0.6), -1, 1);
}, { passive: true });

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let beat = -1, nextBeat = 4;
renderer.domElement.addEventListener('pointerdown', () => { if (beat < 0) beat = 0; });

document.body.appendChild(box);
new ResizeObserver(() => renderer.setSize(box.clientWidth, box.clientHeight, false)).observe(box);
close.addEventListener('click', () => { renderer.setAnimationLoop(null); renderer.dispose(); box.remove(); });

const { damp, lerp, clamp } = THREE.MathUtils;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  torso.rotation.y = damp(torso.rotation.y, look.x * 0.22, 3, dt);
  head.rotation.y = damp(head.rotation.y, look.x * 0.6, 6, dt);
  head.rotation.x = damp(head.rotation.x, -look.y * 0.35, 6, dt);

  const blink = t % 4.3 < 0.14;
  for (const { lid, pupil } of eyes) {
    lid.rotation.x = damp(lid.rotation.x, blink ? 1.45 : 0.12, 35, dt);
    pupil.rotation.y = damp(pupil.rotation.y, look.x * 0.25, 14, dt);
    pupil.rotation.x = damp(pupil.rotation.x, -look.y * 0.2, 14, dt);
  }

  const breath = Math.sin(t * 1.7) * 0.012;
  torso.scale.set(1 + breath, 1 + breath * 0.6, 1 + breath);

  // Every so often it shows its strength.
  if (beat < 0 && t > nextBeat && !calm.matches) beat = 0;
  let raise = 0, time = 0;
  if (beat >= 0) {
    beat += dt;
    time = beat;
    if (time >= 2) { beat = -1; nextBeat = t + 15; }
    else raise = clamp(Math.min(time / 0.3, (2 - time) / 0.35), 0, 1);
  }
  for (const { arm, side } of arms) {
    const hit = Math.max(0, Math.sin(time * 20) * side);
    arm.rotation.x = lerp(0, -1.25 - hit * 0.22, raise);
    arm.rotation.z = lerp(0, -side * (0.35 + hit * 0.32), raise);
  }
  head.rotation.x -= raise * 0.02; // chin up
  torso.position.y = raise * 0.08; // rises tall
  roar.visible = raise > 0.15;
  roar.scale.set(1, raise, 1);

  renderer.render(scene, camera);
});
