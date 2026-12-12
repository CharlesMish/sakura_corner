import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Small authored performances, with a private clock and no shared random calls.
// Only the selected weather's inhabitant is constructed.
export const LIFE_SPEC = Object.freeze({
  cat: { position: [2.97, 1.14, -1.477], depthScale: 0.08 },
  bird: { position: [0.8, -0.02, 2.05], cycle: 38 },
  flock: { count: 5, cycle: 83, start: 12, duration: 42 },
});

function ellipsoid(size, at) {
  return new THREE.SphereGeometry(1, 10, 7).scale(...size).translate(...at);
}

function batch(parent, name, surface, pieces) {
  const flat = pieces.map(piece => piece.index ? piece.toNonIndexed() : piece);
  const mesh = new THREE.Mesh(mergeGeometries(flat), surface);
  mesh.name = name;
  parent.add(mesh);
  for (const geometry of new Set([...pieces, ...flat])) geometry.dispose();
  return mesh;
}

function sleepingCat(snow) {
  const group = new THREE.Group();
  group.name = 'Small life: orange-and-white cat asleep inside the shop';
  group.position.set(...LIFE_SPEC.cat.position);
  // The existing interior is a shallow stage: keep the animal between the
  // warm backing and glass, resting on the existing counter, below the shelf.
  group.scale.set(snow ? 0.94 : 1, 1, LIFE_SPEC.cat.depthScale);
  const fur = new THREE.MeshBasicMaterial({ vertexColors: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xe9d3ad });
  const shade = new THREE.MeshBasicMaterial({ color: 0x402927 });
  // Painted markings follow the breathing body. All warm tones share one
  // vertex-colored batch, even for the narrow stripes and pink inner ears.
  function ginger(geometry, color) {
    const positions = geometry.attributes.position;
    const values = new Float32Array(positions.count * 3);
    const base = new THREE.Color(color);
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, Math.max(0, positions.getY(i)));
      base.clone().multiplyScalar(0.71 + positions.getY(i) * 1.3).toArray(values, 3 * i);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
    return geometry;
  }
  function curve(points, width) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(path, 12, width, 5, false);
  }
  function marking(x, y, z, w, h, tilt, color) {
    return ginger(new THREE.ConeGeometry(w, h, 6).rotateZ(tilt).translate(x, y, z), color);
  }
  const orange = [
    ginger(ellipsoid([0.247, 0.142, 0.185], [-0.059, 0.139, -0.025]), 0xbe6c35),
    ginger(ellipsoid([0.118, 0.1, 0.105], [0.155, 0.127, 0.166]), 0xcd783f),
    ginger(curve([[-0.264, 0.12, 0.065], [-0.247, 0.069, 0.17], [-0.134, 0.039, 0.194],
      [-0.015, 0.053, 0.198], [0.077, 0.101, 0.204]], 0.035), 0xa35328),
  ];
  for (const [x, tilt] of [[0.084, 0.29], [0.224, -0.26]]) {
    orange.push(marking(x, 0.217, 0.109, 0.054, 0.126, tilt, 0xc87036),
      marking(x, 0.223, 0.154, 0.03, 0.069, tilt, 0xe7a07c));
  }
  for (const [x, y, angle] of [[-0.211, 0.194, 0.49], [-0.157, 0.219, 0.33],
    [-0.094, 0.226, 0.22], [-0.031, 0.209, 0.13]]) {
    orange.push(marking(x, y, 0.111, 0.019, 0.084, Math.PI + angle, 0x934b29));
  }
  for (const x of [0.121, 0.154, 0.187]) {
    orange.push(marking(x, 0.2, 0.244, 0.01, x === 0.154 ? 0.051 : 0.034, Math.PI, 0x984521));
  }
  batch(group, 'Curled ginger body, tucked head, pointed ears and wrapped tail', fur, orange);
  batch(group, 'Soft white chest and tucked white paws', white, [
    ellipsoid([0.065, 0.033, 0.022], [0.17, 0.092, 0.253]),
    ellipsoid([0.028, 0.035, 0.015], [0.168, 0.114, 0.263]),
    ellipsoid([0.057, 0.029, 0.039], [0.21, 0.029, 0.238]),
    ellipsoid([0.051, 0.027, 0.038], [0.121, 0.027, 0.257]),
    ellipsoid([0.036, 0.037, 0.019], [0.073, 0.097, 0.246]),
  ]);
  const features = [ellipsoid([0.011, 0.008, 0.006], [0.169, 0.107, 0.284])];
  for (const side of [-1, 1]) {
    const x = 0.162 + side * 0.045;
    features.push(curve([[x - 0.02, 0.14, 0.27], [x, 0.133, 0.272], [x + 0.02, 0.14, 0.27]], 0.004));
    for (const dy of [-0.01, 0.01]) {
      features.push(new THREE.BoxGeometry(0.054, 0.0025, 0.003)
        .rotateZ(side * dy * 14).translate(0.166 + side * 0.081, 0.096 + dy, 0.282));
    }
  }
  batch(group, 'Closed eyelids, whiskers and a small nose', shade, features);
  return { group, update(time) { group.scale.y = 1 + Math.sin(time * Math.PI * 2 / 7.8) * 0.012; } };
}

function groundBird() {
  const group = new THREE.Group();
  group.name = 'Small life: solitary bird foraging after rain';
  group.position.set(...LIFE_SPEC.bird.position);
  const feathers = new THREE.MeshStandardMaterial({ color: 0x655f50, roughness: 1, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x353d3c, roughness: 1, flatShading: true });
  const breast = new THREE.MeshStandardMaterial({ color: 0x929084, roughness: 1, flatShading: true });
  const body = new THREE.Group();
  body.name = 'Resting bird body';
  group.add(body);
  batch(body, 'Small sparrow-like body', feathers, [ellipsoid([0.105, 0.107, 0.17], [0, 0.16, 0])]);
  batch(body, 'Folded wings and short tail', dark, [
    ellipsoid([0.1, 0.055, 0.133], [0, 0.185, -0.035]),
    new THREE.BoxGeometry(0.065, 0.022, 0.14).rotateX(-0.25).translate(0, 0.14, -0.17),
  ]);
  batch(body, 'Muted breast', breast, [ellipsoid([0.075, 0.075, 0.04], [0, 0.14, 0.13])]);
  const head = new THREE.Group();
  head.name = 'Bird head with brief pecks';
  head.position.set(0, 0.21, 0.1);
  body.add(head);
  batch(head, 'Bird head', feathers, [ellipsoid([0.075, 0.074, 0.077], [0, 0.022, 0.028])]);
  batch(head, 'Short dark beak and eyes', dark, [
    new THREE.ConeGeometry(0.022, 0.062, 4).rotateX(Math.PI / 2).translate(0, 0.01, 0.12),
    ellipsoid([0.006, 0.006, 0.006], [0.058, 0.035, 0.067]),
    ellipsoid([0.006, 0.006, 0.006], [-0.058, 0.035, 0.067]),
  ]);
  batch(group, 'Two small feet on the pavement', dark, [-0.04, 0.04].flatMap(x => [
    new THREE.CylinderGeometry(0.007, 0.007, 0.063, 4).translate(x, 0.032, 0.015),
    new THREE.BoxGeometry(0.022, 0.009, 0.054).translate(x, 0.0045, 0.034),
  ]));
  const smooth = t => THREE.MathUtils.smoothstep(t, 0, 1);
  function hop(time, start) {
    const phase = THREE.MathUtils.clamp((time - start) / 0.62, 0, 1);
    return { travel: smooth(phase), height: Math.sin(phase * Math.PI) * 0.085 };
  }
  function update(time) {
    const t = time % LIFE_SPEC.bird.cycle;
    const outward = [hop(t, 9), hop(t, 10.6)];
    const homeward = [hop(t, 28), hop(t, 29.6)];
    const travel = outward.reduce((sum, h) => sum + h.travel, 0) - homeward.reduce((sum, h) => sum + h.travel, 0);
    group.position.x = LIFE_SPEC.bird.position[0] - travel * 0.13;
    group.position.z = LIFE_SPEC.bird.position[2] + travel * 0.09;
    group.position.y = LIFE_SPEC.bird.position[1] + [...outward, ...homeward].reduce((sum, h) => sum + h.height, 0);
    // Turns occupy quiet pauses; the return path closes continuously.
    group.rotation.y = -0.96 + Math.PI * (smooth((t - 23) / 1.2) - smooth((t - 33) / 1.2));
    let peck = 0;
    for (const start of [4.4, 6.2, 17.3, 19.8]) {
      const phase = (t - start) / 0.9;
      if (phase > 0 && phase < 1) peck = Math.sin(phase * Math.PI) ** 2;
    }
    body.rotation.x = peck * 0.48;
    head.rotation.x = peck * 0.65;
  }
  update(0);
  return { group, update };
}

function distantFlock() {
  const group = new THREE.Group();
  group.name = 'Small life: five distant birds in clear air';
  const shape = new THREE.BufferGeometry();
  const resting = [-0.26, 0, 0, 0, 0, 0.075, 0, 0, -0.075];
  shape.setAttribute('position', new THREE.Float32BufferAttribute(resting, 3));
  shape.computeVertexNormals();
  const surface = new THREE.MeshBasicMaterial({ color: 0x444d55, side: THREE.DoubleSide });
  const birds = new THREE.InstancedMesh(shape, surface, LIFE_SPEC.flock.count * 2);
  birds.name = 'Five bounded flight silhouettes, ten individually hinged wings';
  birds.frustumCulled = false;
  birds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(birds);
  const helper = new THREE.Object3D();
  const hinge = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  const offsets = [[0, 0, 0], [-0.95, 0.2, -0.4], [-1.8, -0.16, 0.25], [-2.7, 0.09, -0.6], [-3.7, -0.04, 0.12]];
  function update(time) {
    const phase = (time % LIFE_SPEC.flock.cycle - LIFE_SPEC.flock.start) / LIFE_SPEC.flock.duration;
    group.visible = phase >= 0 && phase <= 1;
    if (!group.visible) return;
    offsets.forEach(([x, y, z], i) => {
      // Cross the distant air approximately parallel to the image plane.
      // Both ends are outside the desktop frame; depth testing supplies the
      // natural disappearance behind the canopy and distant roof silhouettes.
      const travel = -32 + phase * 64 + x;
      helper.position.set(-10 + travel * 0.78 + z * 0.625,
        5.7 + y + Math.sin(time * 0.38 + i * 1.7) * 0.18,
        -13 - travel * 0.625 + z * 0.78 + Math.sin(time * 0.2 + i) * 0.12);
      helper.rotation.set(0, 2.246, Math.sin(time * 0.54 + i) * 0.09);
      helper.scale.setScalar(0.84 + i * 0.045);
      helper.updateMatrix();
      const flap = Math.sin(time * (3.4 + i * 0.07) + i * 1.1) * 0.44;
      for (let side = 0; side < 2; side++) {
        hinge.rotation.set(0, side * Math.PI, flap);
        hinge.updateMatrix();
        birds.setMatrixAt(i * 2 + side, matrix.multiplyMatrices(helper.matrix, hinge.matrix));
      }
    });
    birds.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { group, update };
}

export function createSceneLife({ weather }) {
  const life = weather === 'rain' || weather === 'snow' ? sleepingCat(weather === 'snow')
    : weather === 'wet' ? groundBird() : weather === 'clear' ? distantFlock() : null;
  const group = new THREE.Group();
  group.name = 'Weather-specific small lives';
  if (life) group.add(life.group);
  let time = 0;
  function update(delta = 0, reducedMotion = false) {
    if (!life) return;
    if (reducedMotion) {
      if (weather === 'clear') life.group.visible = false;
      return;
    }
    time += Number.isFinite(delta) ? THREE.MathUtils.clamp(delta, 0, 0.05) : 0;
    life.update(time);
  }
  update(0);
  return { group, update, getTelemetry: () => ({ weather, time, active: Boolean(life?.group.visible) }) };
}
