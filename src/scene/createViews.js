import { MathUtils } from 'three';
import { ART_DIRECTION } from '../config.js';

// Stay in front of the shallow street set. Aim and position are separate so
// a move toward the glass can also turn to face the counter.
export const VIEWS = [
  { id: 'lane', label: 'Side lane', at: [0.2, 2.15, 7.1], look: [-4.85, 1.46, -1.32], fov: 28,
    narrowLook: [-4.38, 1.32, -1.54], narrowFov: 39 },
  { id: 'blossoms', label: 'Blossoms', at: [4.7, 6.98, 7.3], look: [-1.52, 5.78, 0.08], fov: 28,
    narrowLook: [-1.63, 5.55, 0.08], narrowFov: 39 },
  { id: 'corner', label: 'Corner' },
  { id: 'shop', label: 'Shopfront', at: [5.68, 2.43, 7.6], look: [3.13, 1.91, -1.4], fov: 29,
    narrowLook: [3.64, 1.93, -1.4], narrowFov: 53 },
  { id: 'window', label: 'Window', at: [3.42, 1.52, 1.61], look: [2.87, 1.41, -1.46], fov: 16.9,
    narrowLook: [2.875, 1.41, -1.46], narrowFov: 41 },
];

export const HOME = VIEWS.findIndex(view => view.id === 'corner');

export function viewFromURL(url) {
  const id = url.searchParams.get('view');
  const index = VIEWS.findIndex(view => view.id === id);
  return index < 0 ? HOME : index;
}

// Keep the original corner projection, including both historic camera variants.
function corner(narrow, ultrawide) {
  const spec = ART_DIRECTION.camera;
  const completed = spec.useFrameCompletionVariant;
  if (narrow) return { at: spec.narrowPosition, look: spec.narrowTarget, fov: spec.narrowFieldOfView };
  return {
    at: completed ? spec.frameCompletionPosition : spec.desktopPosition,
    look: ultrawide ? spec.ultrawideTarget : completed ? spec.frameCompletionTarget : spec.desktopTarget,
    fov: ultrawide ? spec.ultrawideFieldOfView : completed ? spec.frameCompletionFieldOfView : spec.fieldOfView,
  };
}

// Monotone cubic. A free Catmull-Rom spline can overshoot into the window
// when the user scrubs from the wide view to the close-up.
function slope(a, b) {
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
}

export function createViews(camera) {
  let keys;
  function resize(aspect) {
    const narrow = aspect < ART_DIRECTION.camera.narrowBreakpoint;
    const ultrawide = aspect > ART_DIRECTION.camera.ultrawideBreakpoint;
    camera.aspect = aspect;
    keys = VIEWS.map((view, i) => {
      const { at, look, fov, narrowLook, narrowFov } = i === HOME ? corner(narrow, ultrawide) : view;
      return [...at, ...(narrow && narrowLook ? narrowLook : look), narrow && narrowFov ? narrowFov : fov];
    });
  }
  function place(value) {
    const t = MathUtils.clamp(value, 0, keys.length - 1);
    const i = Math.min(Math.floor(t), keys.length - 2);
    const u = t - i;
    const a = keys[i];
    const b = keys[i + 1];
    function sample(k) {
      const d = b[k] - a[k];
      const left = i === 0 ? d : slope(a[k] - keys[i - 1][k], d);
      const right = i + 2 === keys.length ? d : slope(d, keys[i + 2][k] - b[k]);
      return a[k] + u * u * (3 - 2 * u) * d + u * (1 - u) * ((1 - u) * left - u * right);
    }
    camera.position.set(sample(0), sample(1), sample(2));
    camera.lookAt(sample(3), sample(4), sample(5));
    camera.fov = sample(6);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  return { resize, place };
}
