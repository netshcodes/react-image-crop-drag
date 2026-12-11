import assert from 'node:assert/strict';
import { test } from 'node:test';

import { JSDOM } from 'jsdom';

// React needs a DOM before react-dom loads, so the globals go in first and
// every React module below is imported dynamically. The component is tested
// through the built bundle, the same artifact consumers install.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });

globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });

// jsdom never decodes an image, so the component gets a controllable stand-in:
// tests fire onload with the natural size they want.
class FakeImage {
  static instances = [];

  constructor() {
    FakeImage.instances.push(this);
  }

  set src(value) {
    this._src = value;
  }

  get src() {
    return this._src;
  }
}

globalThis.Image = FakeImage;

const { act, createElement } = await import('react');
const { createRoot } = await import('react-dom/client');
// dist/index.js is CommonJS, so the namespace default is module.exports,
// which holds the component under its own `default`.
const cjs = (await import('../dist/index.js')).default;
const ImageCropView = cjs.default;

async function render(props) {
  FakeImage.instances.length = 0;

  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  await act(async () => {
    root.render(createElement(ImageCropView, props));
  });

  return {
    container,
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    }
  };
}

async function loadImage(width, height) {
  const image = FakeImage.instances.at(-1);

  await act(async () => {
    image.naturalWidth = width;
    image.naturalHeight = height;
    image.onload();
  });
}

function pointerEvent(type, { clientX, clientY, pointerId = 1 }) {
  const event = new dom.window.MouseEvent(type, { bubbles: true, clientX, clientY });

  Object.defineProperty(event, 'pointerId', { value: pointerId });

  return event;
}

test('renders the frame with editing semantics and the default alt', async () => {
  const { container, unmount } = await render({
    src: 'poster.svg',
    isEditing: true,
    containerWidth: 800,
    containerHeight: 400
  });

  const frame = container.firstElementChild;
  assert.equal(frame.getAttribute('role'), 'application');
  assert.equal(frame.getAttribute('aria-label'), 'Image cropper');
  assert.equal(frame.getAttribute('aria-keyshortcuts'), 'ArrowUp ArrowDown ArrowLeft ArrowRight');
  assert.equal(frame.getAttribute('tabindex'), '0');

  const image = container.querySelector('img');
  assert.equal(image.getAttribute('alt'), 'Croppable image');
  assert.equal(image.getAttribute('draggable'), 'false');

  await unmount();
});

test('a pointer drag pans the image and the clamp stops it at the edge', async () => {
  const { container, unmount } = await render({
    src: 'poster.svg',
    isEditing: true,
    containerWidth: 800,
    containerHeight: 400
  });

  await loadImage(1600, 400);

  const image = container.querySelector('img');
  // 1600x400 covers 800x400, so the initial x is centred at (800 - 1600) / 2.
  assert.match(image.style.transform, /translate3d\(-400px, 0px, 0px\)/);

  await act(async () => {
    image.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
  });
  await act(async () => {
    image.dispatchEvent(pointerEvent('pointermove', { clientX: 180, clientY: 100 }));
  });
  assert.match(image.style.transform, /translate3d\(-320px, 0px, 0px\)/);

  // Dragging far past the edge clamps flush to it.
  await act(async () => {
    image.dispatchEvent(pointerEvent('pointermove', { clientX: -5000, clientY: 100 }));
  });
  assert.match(image.style.transform, /translate3d\(-800px, 0px, 0px\)/);

  await unmount();
});

test('onLoad reports the natural size once the image decodes', async () => {
  const sizes = [];
  const { unmount } = await render({ src: 'poster.svg', onLoad: (size) => sizes.push(size) });

  assert.deepEqual(sizes, []);

  await loadImage(900, 1350);
  assert.deepEqual(sizes, [{ width: 900, height: 1350 }]);

  await unmount();
});

test('onError reports a failed load instead of only logging it', async () => {
  const errors = [];
  const { unmount } = await render({ src: 'missing.svg', onError: (error) => errors.push(error) });

  const failure = new Error('could not decode');
  await act(async () => {
    FakeImage.instances.at(-1).onerror(failure);
  });

  assert.deepEqual(errors, [failure]);

  await unmount();
});

test('onOffsetChange reports the clamped offset on load and after each drag step', async () => {
  const offsets = [];
  const { container, unmount } = await render({
    src: 'poster.svg',
    isEditing: true,
    containerWidth: 800,
    containerHeight: 400,
    onOffsetChange: (offset) => offsets.push(offset)
  });

  // Before the image loads the size is zero, so the offset is the frame centre.
  assert.deepEqual(offsets.at(-1), { x: 400, y: 200 });

  await loadImage(1600, 400);
  assert.deepEqual(offsets.at(-1), { x: -400, y: 0 });

  const image = container.querySelector('img');
  await act(async () => {
    image.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
  });
  await act(async () => {
    image.dispatchEvent(pointerEvent('pointermove', { clientX: 180, clientY: 100 }));
  });
  assert.deepEqual(offsets.at(-1), { x: -320, y: 0 });

  await act(async () => {
    image.dispatchEvent(pointerEvent('pointermove', { clientX: -5000, clientY: 100 }));
  });
  assert.deepEqual(offsets.at(-1), { x: -800, y: 0 });

  await unmount();
});
