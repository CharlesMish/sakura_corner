import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { chromium } from 'playwright';
import { ART_DIRECTION } from '../src/config.js';
import { HOME, VIEWS, createViews, viewFromURL } from '../src/scene/createViews.js';
import { startWeatherReview } from './weather-review-server.mjs';

assert.equal(viewFromURL(new URL('https://example.org/?view=bad')), HOME);
const spec = ART_DIRECTION.camera;
for (const aspect of [390 / 844, 1, 16 / 9, 2560 / 1080]) {
  const camera = new PerspectiveCamera();
  const views = createViews(camera);
  views.resize(aspect);
  for (let i = 0; i <= 400; i++) {
    views.place(i / 100);
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
    assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    assert.ok(camera.position.z >= 1.6 && camera.position.y >= 1.5);
  }
  views.place(HOME);
  const narrow = aspect < spec.narrowBreakpoint;
  assert.deepEqual(camera.position.toArray(), narrow ? spec.narrowPosition : spec.frameCompletionPosition);
  assert.equal(camera.fov, narrow ? spec.narrowFieldOfView
    : aspect > spec.ultrawideBreakpoint ? spec.ultrawideFieldOfView : spec.frameCompletionFieldOfView);
}
console.log('PASS all camera paths stay in front of the set and preserve the original corner framing');

const { server, url } = await startWeatherReview();
const errors = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 840, height: 480 }, hasTouch: true });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
  page.setDefaultTimeout(90000);
  const ready = () => page.waitForFunction(() => document.documentElement.dataset.sceneReady === 'true'
    && getComputedStyle(document.querySelector('#scene-transition')).opacity === '0');
  const view = () => new URL(page.url()).searchParams.get('view');
  const at = id => page.waitForFunction(([x, y, z]) => {
    const p = window.weatherReview.camera.position;
    return Math.hypot(p.x - x, p.y - y, p.z - z) < 1e-8;
  }, VIEWS.find(v => v.id === id).at || spec.frameCompletionPosition);

  await page.goto(url + '/?weather=clear&keep=1#street');
  await ready();
  await at('corner');
  const origin = await page.evaluate(() => {
    const { petalSystem } = window.weatherReview;
    const release = petalSystem.releaseInteractive;
    window.releases = 0;
    petalSystem.releaseInteractive = (...args) => { window.releases++; return release(...args); };
    return performance.timeOrigin;
  });
  const toggle = page.locator('.view-name');
  const back = page.getByRole('button', { name: 'Previous view' });
  await toggle.click();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Corner');
  await page.keyboard.press('Escape');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await page.keyboard.press('ArrowLeft');
  await at('blossoms');
  assert.equal(view(), 'blossoms');
  await page.mouse.click(420, 136);
  assert.equal(await page.evaluate(() => window.releases), 1);
  await page.mouse.move(420, 136);
  await page.mouse.down();
  await page.mouse.move(760, 142, { steps: 3 });
  await page.mouse.up();
  await at('lane');
  assert.equal(await page.evaluate(() => window.releases), 1);
  assert.equal(await back.getAttribute('aria-disabled'), 'true');
  assert.equal(await page.evaluate(() => performance.timeOrigin), origin);
  console.log('PASS menu focus, animated keyboard changes, canopy tap and drag without a second release');

  await page.keyboard.press('Home');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await at('corner');
  assert.equal(view(), null);
  await page.setViewportSize({ width: 390, height: 844 });
  await toggle.tap();
  const panel = await page.locator('#view-panel').boundingBox();
  assert.ok(panel.x >= 0 && panel.y >= 0 && panel.x + panel.width <= 390);
  await page.getByRole('button', { name: 'Shopfront' }).tap();
  await at('shop');
  const session = await page.context().newCDPSession(page);
  for (const [type, x] of [['touchStart', 290], ['touchMove', 160], ['touchMove', 108], ['touchEnd', null]]) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 370 }] : [] });
  }
  await at('window');
  assert.equal(view(), 'window');
  assert.equal(await page.evaluate(() => window.releases), 1);
  assert.equal(new URL(page.url()).hash, '#street');
  console.log('PASS live reduced motion, return home, portrait resize, touch picker and swipe');

  await page.getByRole('button', { name: 'Change weather' }).tap();
  await page.getByRole('button', { name: 'Snow' }).tap();
  await page.waitForURL(location => location.searchParams.get('weather') === 'snow');
  await ready();
  await at('window');
  assert.equal(new URL(page.url()).searchParams.get('keep'), '1');
  assert.equal(new URL(page.url()).hash, '#street');
  assert.equal(await page.evaluate(() => window.weatherReview.snowfall.group.visible), false);
  assert.deepEqual(errors, []);
  console.log('PASS weather navigation preserves camera, query and hash without browser errors');
} finally {
  await browser?.close();
  await server.close();
}
