import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getWeatherMode, hasLiquidWater } from '../weatherMode.js';

// Small pieces share a single color attribute and material per group. The
// shop display is shallow enough to fit between the existing glass and backing.
function detailBatch(parent, name, surface) {
  const pieces = [];
  function add(color, geometry) {
    const rgb = new THREE.Color(color);
    const values = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) rgb.toArray(values, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
    pieces.push(geometry);
  }
  function block(color, x, y, z, width, height, depth, tilt = 0) {
    add(color, new THREE.BoxGeometry(width, height, depth).rotateZ(tilt).translate(x, y, z));
  }
  function oval(color, x, y, z, w, h, d, tilt = 0) {
    add(color, new THREE.SphereGeometry(1, 9, 6).scale(w, h, d).rotateZ(tilt).translate(x, y, z));
  }
  function finish() {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), surface);
    for (const piece of pieces) piece.dispose();
    mesh.name = name;
    mesh.receiveShadow = surface.isMeshStandardMaterial;
    parent.add(mesh);
    return mesh;
  }
  return { add, block, oval, finish };
}

function blossom(batch, x, y, z, size, tint) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    batch.oval(tint, x - Math.sin(a) * size * 0.55, y + Math.cos(a) * size * 0.55,
      z, size * 0.32, size * 0.46, 0.002, a);
  }
  batch.oval(0xd6a35a, x, y, z + 0.003, size * 0.18, size * 0.18, 0.002);
}

function counter(building) {
  const display = detailBatch(building, 'Tea tins, paper parcels and a sprig from the tree',
    new THREE.MeshBasicMaterial({ vertexColors: true }));
  const { block, oval } = display;
  const wood = 0x55362a;
  const paper = 0xd8b88a;
  const pine = 0x335955;
  const clay = 0xa45341;

  // Slender muntins and the rolling edge of the blind behind the shelf.
  for (const x of [2.37, 2.72, 3.07, 3.39]) block(0xbd8250, x, 1.5, -1.505, 0.011, 1.64, 0.003);
  for (const y of [0.88, 1.44, 1.99, 2.23]) block(0xc68e5b, 2.86, y, -1.502, 1.15, 0.012, 0.003);
  for (let i = 0; i < 6; i++) block(wood, 2.86, 2.34 - i * 0.037, -1.49, 1.15, 0.026, 0.008);
  block(0x754035, 2.86, 1.13, -1.449, 1.02, 0.015, 0.005);
  block(0x9f7049, 2.92, 1.539, -1.45, 0.82, 0.019, 0.005);
  for (let i = 0; i < 11; i++) block(0x533e30, 2.391 + 0.093 * i, 0.837, -1.48, 0.066, 0.288, 0.012);

  function tin(x, y, h, color) {
    block(color, x, y + h / 2, -1.478, 0.107, h, 0.041);
    block(wood, x, y + h - 0.02, -1.456, 0.11, 0.006, 0.003);
    block(paper, x, y + h * 0.47, -1.455, 0.06, 0.065, 0.002);
    blossom(display, x, y + h * 0.47, -1.451, 0.022, color);
  }
  function parcel(x, y, w, color) {
    block(color, x, y + 0.029, -1.48, w, 0.058, 0.04);
    block(0x67473c, x - 0.02, y + 0.029, -1.458, 0.012, 0.058, 0.003);
    block(0xc69962, x, y + 0.046, -1.457, w, 0.005, 0.003);
  }
  tin(2.74, 1.553, 0.164, pine);
  tin(2.87, 1.553, 0.185, clay);
  tin(3.0, 1.553, 0.147, 0x716141);
  parcel(3.19, 1.553, 0.215, 0xaa7853);
  parcel(3.178, 1.611, 0.185, paper);

  // Two weather modes leave the counter free for tea.
  if (['wet', 'clear'].includes(getWeatherMode())) {
    block(wood, 2.981, 1.148, -1.473, 0.599, 0.016, 0.044);
    oval(pine, 2.86, 1.224, -1.476, 0.106, 0.072, 0.019);
    block(0x263e3b, 2.86, 1.286, -1.474, 0.14, 0.013, 0.03);
    oval(0x263e3b, 2.86, 1.299, -1.474, 0.017, 0.012, 0.012);
    block(pine, 2.969, 1.248, -1.476, 0.101, 0.038, 0.021, 0.73);
    display.add(pine, new THREE.TorusGeometry(0.054, 0.012, 6, 18).translate(2.757, 1.23, -1.479));
    for (const x of [3.085, 3.213]) {
      oval(clay, x, 1.193, -1.476, 0.052, 0.037, 0.012);
      block(paper, x, 1.216, -1.475, 0.102, 0.018, 0.03);
    }
  }
  oval(pine, 2.466, 1.229, -1.48, 0.072, 0.097, 0.018);
  block(0x285051, 2.466, 1.33, -1.479, 0.072, 0.066, 0.028);
  block(wood, 2.418, 1.495, -1.479, 0.009, 0.29, 0.007, 0.33);
  block(wood, 2.481, 1.487, -1.476, 0.008, 0.176, 0.005, -0.52);
  for (const [x, y] of [[2.373, 1.632], [2.416, 1.565], [2.366, 1.542], [2.53, 1.573], [2.5, 1.525]]) {
    blossom(display, x, y, -1.464, 0.039, 0xdd8e98);
  }
  display.finish();

  if (!hasLiquidWater()) return;
  // Split reflections on each bead. Leave clear space over the sleeping face.
  const drops = detailBatch(building, 'Rain beads on the window',
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.57, depthWrite: false }));
  for (let i = 0; i < 95; i++) {
    const x = 2.32 + ((i * 0.618034) % 1) * 2.188;
    if ((x > 3.41 && x < 3.55) || (x > 3.004 && x < 3.26)) continue;
    const y = 0.73 + ((i * i * 0.08239) % 1) * 1.59;
    const r = 0.004 + 0.002 * (i % 4);
    drops.oval(0x4e5148, x, y, -1.408, r, r * 1.55, 0.003);
    drops.oval(0xffebbf, x - r * 0.25, y - r * 0.6, -1.404, r * 0.68, r * 0.7, 0.001);
    if (i % 7 === 0) drops.block(0xbdb796, x, y + 0.048, -1.409, 0.004, 0.09, 0.002);
  }
  drops.finish().renderOrder = 2;
}

function storefront(building) {
  const front = detailBatch(building, 'Dyed doorway curtain and tiled shopfront',
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
  const { block, oval } = front;
  const cream = 0xf6dfbc;
  // Indigo noren, split above the entry and repeated on the hanging sign.
  block(0x704b3c, 5.327, 2.567, -1.23, 1.2, 0.037, 0.05);
  for (let i = 0; i < 3; i++) {
    const x = 4.974 + 0.354 * i;
    const h = i === 1 ? 0.505 : 0.493;
    block(i === 1 ? 0x36566b : 0x324e61, x, 2.56 - h / 2, -1.221, 0.336, h, 0.022);
    block(cream, x, 2.602 - h, -1.204, 0.33, 0.013, 0.004);
    blossom(front, x, 2.334, -1.2, 0.087, cream);
  }
  blossom(front, 5.36, 3.343, -1.268, 0.097, 0x9e5549);
  // A slatted screen and broad leaves in the cooler half of the shop.
  for (let i = 0; i < 8; i++) block(0x54453c, 4.026, 2.364 - i * 0.068, -1.509, 1.035, 0.043, 0.025);
  block(0x805c45, 4.02, 1.009, -1.492, 1.014, 0.073, 0.049);
  block(0x865043, 4.155, 1.164, -1.495, 0.279, 0.239, 0.043);
  block(0xc38254, 4.155, 1.265, -1.483, 0.31, 0.066, 0.04);
  for (let i = -3; i <= 3; i++) {
    oval(i % 2 ? 0x61734f : 0x7f8655, 4.155 + i * 0.056, 1.439 - Math.abs(i) * 0.031, -1.48,
      0.06, 0.195 - Math.abs(i) * 0.014, 0.014, -i * 0.36);
  }
  front.finish();
}

function bicycleDetails(bicycle) {
  const metal = detailBatch(bicycle, 'Spokes, chain guard and a little wicker basket',
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79, flatShading: true }));
  const { add, block, oval } = metal;
  const chrome = 0xaab3b2;
  for (const x of [-4.76, -3.82]) {
    add(chrome, new THREE.TorusGeometry(0.344, 0.009, 4, 24).translate(x, 0.43, -1.659));
    for (let i = 0; i < 7; i++) block(chrome, x, 0.43, -1.662, 0.681, 0.007, 0.006, i * Math.PI / 7);
    oval(chrome, x, 0.43, -1.637, 0.041, 0.041, 0.029);
  }
  block(0x7898a7, -4.512, 0.474, -1.59, 0.499, 0.082, 0.038, 0.085);
  oval(0x2e3f42, -4.28, 0.43, -1.57, 0.098, 0.098, 0.024);
  block(chrome, -4.28, 0.43, -1.524, 0.3, 0.024, 0.025, 0.89);
  block(0x211d1c, -4.38, 0.315, -1.49, 0.088, 0.03, 0.11);
  block(chrome, -3.741, 0.641, -1.618, 0.022, 0.438, 0.024, -0.39);
  block(chrome, -3.741, 0.641, -1.696, 0.022, 0.438, 0.024, -0.39);
  block(0xb2824b, -3.669, 0.95, -1.659, 0.321, 0.218, 0.305);
  for (const y of [0.854, 0.929, 1, 1.064]) block(0xd4af74, -3.669, y, -1.659, 0.33, 0.018, 0.314);
  for (let i = 0; i <= 5; i++) block(0x78583a, -3.81 + i * 0.055, 0.948, -1.498, 0.012, 0.218, 0.011);
  block(0xe0d1b0, -3.664, 1.086, -1.614, 0.228, 0.128, 0.105, 0.12);
  block(0xb84f36, -4.994, 0.812, -1.65, 0.058, 0.097, 0.092, -0.3);
  block(chrome, -4.802, 0.873, -1.66, 0.481, 0.031, 0.148);
  block(chrome, -4.851, 0.64, -1.613, 0.032, 0.467, 0.025, 0.404);
  metal.finish();
}

export function addCloseDetails(building, bicycle) {
  counter(building);
  storefront(building);
  bicycleDetails(bicycle);
}
