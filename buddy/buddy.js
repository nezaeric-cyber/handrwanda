// Buddy: a small 3D friend in the corner who watches your pointer. Click to make it jump.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const css = document.createElement('style');
css.textContent = `
  .buddy{position:fixed;right:80px;bottom:0;width:clamp(120px,18vw,220px);aspect-ratio:5/6;z-index:29}
  .buddy canvas{display:block;width:100%;height:100%;cursor:pointer}
  .buddy button{position:absolute;top:24%;left:69%;width:26px;height:26px;border:0;border-radius:50%;
    background:rgba(15,61,36,.75);color:#fff;font-size:15px;cursor:pointer}
  @media (max-width:600px){.buddy{width:108px;right:66px}}`;
document.head.appendChild(css);

const box = document.createElement('div');
box.className = 'buddy';
document.body.appendChild(box);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.domElement.setAttribute('aria-label', 'Buddy');
box.appendChild(renderer.domElement);

const close = document.createElement('button');
close.type = 'button';
close.textContent = '×';
close.setAttribute('aria-label', 'Hide Buddy');
box.appendChild(close);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 5 / 6, 0.1, 100);
camera.position.set(0, 2.2, 9);
camera.lookAt(0, 1.85, 0);

scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x30284a, 1.8));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(3, 6, 5);
scene.add(sun);

const mat = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
const skin = mat(0xff9f5a), belly = mat(0xffe3c4), dark = mat(0x1b1830, 0.25), white = mat(0xffffff, 0.3);

function ball(parent, material, radius, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

const buddy = new THREE.Group();
const body = new THREE.Group();
buddy.add(body);
scene.add(buddy);

ball(body, skin, 0.75, 0, 0.85, 0, 1, 1.05, 0.9);
ball(body, belly, 0.5, 0, 0.75, 0.4, 1, 1.05, 0.65);

const head = new THREE.Group();
head.position.y = 2;
head.rotation.order = 'YXZ';
body.add(head);
ball(head, skin, 0.85, 0, 0, 0, 1.08, 0.95, 0.95);

const eyes = [-0.33, 0.33].map(x => {
  const eye = new THREE.Group();
  eye.position.set(x, 0.1, 0.7);
  head.add(eye);
  ball(eye, white, 0.23, 0, 0, 0, 1, 1.1, 0.7);
  const pupil = new THREE.Group();
  eye.add(pupil);
  ball(pupil, dark, 0.12, 0, 0, 0.13, 1, 1, 0.6);
  ball(pupil, white, 0.035, 0.04, 0.05, 0.21);
  return { eye, pupil };
});

ball(head, mat(0xff6f7d), 0.09, -0.55, -0.2, 0.68, 1.3, 0.8, 0.4);
ball(head, mat(0xff6f7d), 0.09, 0.55, -0.2, 0.68, 1.3, 0.8, 0.4);

const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 12, 32, Math.PI), dark);
mouth.position.set(0, -0.22, 0.81);
mouth.rotation.z = Math.PI;
head.add(mouth);

const ears = [-1, 1].map(side => {
  const ear = new THREE.Group();
  ear.position.set(side * 0.55, 0.6, 0);
  ear.rotation.z = -side * 0.4;
  head.add(ear);
  ball(ear, skin, 0.22, 0, 0.3, 0, 1, 2, 0.6);
  ball(ear, belly, 0.12, 0, 0.3, 0.1, 1, 2.2, 0.5);
  return { ear, side };
});

const arms = [-1, 1].map(side => {
  const arm = new THREE.Group();
  arm.position.set(side * 0.65, 1.15, 0);
  body.add(arm);
  ball(arm, skin, 0.17, side * 0.1, -0.3, 0, 1, 2.2, 1);
  return { arm, side };
});

for (const side of [-1, 1]) ball(buddy, skin, 0.27, side * 0.37, 0.15, 0.15, 1, 0.6, 1.4);

// Pointer position relative to Buddy's face, each from -1 to 1.
const look = { x: 0, y: 0 };
addEventListener('pointermove', e => {
  const r = box.getBoundingClientRect();
  look.x = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (innerWidth * 0.45), -1, 1);
  look.y = THREE.MathUtils.clamp((r.top + r.height * 0.4 - e.clientY) / (innerHeight * 0.6), -1, 1);
}, { passive: true });

let jumpTime = -1;
renderer.domElement.addEventListener('pointerdown', () => { if (jumpTime < 0) jumpTime = 0; });

new ResizeObserver(() => renderer.setSize(box.clientWidth, box.clientHeight, false)).observe(box);
close.addEventListener('click', () => { renderer.setAnimationLoop(null); renderer.dispose(); box.remove(); });

const { damp } = THREE.MathUtils;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  body.rotation.y = damp(body.rotation.y, look.x * 0.35, 5, dt);
  head.rotation.y = damp(head.rotation.y, look.x * 0.55, 8, dt);
  head.rotation.x = damp(head.rotation.x, -look.y * 0.4, 8, dt);

  const blink = t % 3.7 < 0.13 ? 0.1 : 1;
  for (const { eye, pupil } of eyes) {
    eye.scale.y = blink;
    pupil.position.x = damp(pupil.position.x, look.x * 0.07, 14, dt);
    pupil.position.y = damp(pupil.position.y, look.y * 0.08, 14, dt);
  }

  let lift = 0, stretch = Math.sin(t * 2.4) * 0.015;
  if (jumpTime >= 0) {
    jumpTime += dt;
    const p = jumpTime / 0.65;
    if (p >= 1) jumpTime = -1;
    else { lift = Math.sin(p * Math.PI) * 0.45; stretch = Math.sin(p * Math.PI * 2) * 0.12; }
  }
  buddy.position.y = lift;
  body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
  for (const { arm, side } of arms) arm.rotation.z = side * (0.25 + Math.sin(t * 2.4) * 0.05 + lift * 2.5);
  for (const { ear, side } of ears) ear.rotation.x = Math.sin(t * 3 + side) * 0.04 - lift * 0.6;

  renderer.render(scene, camera);
});
