import { MathUtils } from 'three';
import { HOME, VIEWS, createViews, viewFromURL } from '../scene/createViews.js';

export function createViewControls({ camera, canvas, reducedMotion, onTap }) {
  const views = createViews(camera);
  const events = new AbortController();
  const { signal } = events;
  const last = VIEWS.length - 1;
  let selected = viewFromURL(new URL(location.href));
  let position = selected;
  let travel = null;
  let press = null;
  let dirty = true;

  const nav = document.createElement('nav');
  nav.className = 'view-controls';
  nav.setAttribute('aria-label', 'Street views');
  nav.innerHTML = `
    <button type="button" aria-label="Previous view" aria-keyshortcuts="ArrowLeft">
      <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m10 3-5 5 5 5"/></svg>
    </button>
    <button type="button" class="view-name" aria-expanded="false" aria-controls="view-panel">
      <span aria-live="polite" aria-atomic="true"></span>
      <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 10 5-5 5 5"/></svg>
    </button>
    <button type="button" aria-label="Next view" aria-keyshortcuts="ArrowRight">
      <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>
    </button>
    <div id="view-panel" class="weather-panel" hidden>
      <h2>View</h2>
      <div class="weather-choices"></div>
      <p>Drag sideways to explore. Tap the blossoms to release petals.</p>
    </div>`;
  const [back, toggle, next] = nav.querySelectorAll('button');
  const panel = nav.querySelector('#view-panel');
  const label = toggle.querySelector('span');
  const choices = VIEWS.map(({ label }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => go(index), { signal });
    panel.querySelector('.weather-choices').append(button);
    return button;
  });
  document.body.append(nav);
  function display() {
    label.textContent = VIEWS[selected].label;
    nav.style.setProperty('--view-index', selected);
    toggle.title = 'Choose a view · Drag sideways to explore';
    back.setAttribute('aria-disabled', String(selected === 0));
    next.setAttribute('aria-disabled', String(selected === last));
    choices.forEach((button, index) => button.setAttribute('aria-pressed', String(index === selected)));
  }
  display();

  function close(focus = true) {
    if (panel.hidden) return;
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    if (focus) toggle.focus({ preventScroll: true });
  }
  function go(index) {
    close();
    selected = MathUtils.clamp(index, 0, last);
    const distance = Math.abs(position - selected);
    travel = { from: position, start: performance.now(), duration: 1050 * Math.sqrt(distance) };
    display();
    const url = new URL(location.href);
    if (selected === HOME) url.searchParams.delete('view');
    else url.searchParams.set('view', VIEWS[selected].id);
    // Frame changes keep the current weather history entry, including its hash.
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  back.addEventListener('click', () => go(selected - 1), { signal });
  next.addEventListener('click', () => go(selected + 1), { signal });
  toggle.addEventListener('click', () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    choices[selected].focus({ preventScroll: true });
  }, { signal });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target)) close(false);
  }, { capture: true, signal });
  document.addEventListener('pointerdown', event => {
    if (panel.hidden || nav.contains(event.target)) return;
    close();
    if (event.target === canvas) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, { capture: true, signal });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || press
      || document.documentElement.dataset.sceneReady !== 'true'
      || !document.querySelector('#weather-panel').hidden) return;
    if (event.key === 'Escape' && !panel.hidden) close();
    else if (event.key === 'ArrowLeft') go(selected - 1);
    else if (event.key === 'ArrowRight') go(selected + 1);
    else if (event.key === 'Home') go(HOME);
    else return;
    event.preventDefault();
  }, { signal });

  // Wait for release before calling the tree picker. A drag can begin anywhere
  // in the canopy, and a canceled or multi-touch gesture must never shake it.
  canvas.addEventListener('pointerdown', event => {
    if (press) { press.canceled = true; return; }
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId || press.canceled) return;
    const dx = press.x - event.clientX;
    const dy = press.y - event.clientY;
    if (!press.dragging) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) < Math.abs(dy)) { press.canceled = true; return; }
      press.dragging = true;
      press.from = position;
      travel = null;
      canvas.classList.add('dragging');
    }
    const span = MathUtils.clamp(canvas.clientWidth * 0.44, 160, 440);
    position = MathUtils.clamp(press.from + dx / span, 0, last);
    dirty = true;
  }, { signal });
  function finish(event) {
    if (press?.id !== event.pointerId) return;
    const { canceled, dragging, x, y } = press;
    press = null;
    canvas.classList.remove('dragging');
    if (dragging) go(Math.round(position));
    else if (!canceled && event.type === 'pointerup' && Math.hypot(x - event.clientX, y - event.clientY) < 8) {
      onTap(event.clientX, event.clientY);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, finish, { signal });
  }

  return {
    resize(aspect) {
      views.resize(aspect);
      dirty = true;
    },
    update(timestamp) {
      if (travel) {
        const t = reducedMotion.matches || !travel.duration ? 1
          : MathUtils.smoothstep(timestamp - travel.start, 0, travel.duration);
        position = MathUtils.lerp(travel.from, selected, t);
        if (t === 1) travel = null;
        dirty = true;
      }
      if (!dirty) return false;
      views.place(position);
      dirty = false;
      return true;
    },
    dispose() {
      events.abort();
      nav.remove();
    },
  };
}
