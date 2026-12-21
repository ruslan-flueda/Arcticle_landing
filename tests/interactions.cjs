// Offline logic checks. No DOM renderer or external modules required.
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const fs = require('node:fs');

class Element extends EventTarget {
  constructor(fields = {}) {
    super();
    Object.assign(this, fields);
    this.classList = {
      add: (key) => (this[key] = true),
      remove: (key) => (this[key] = false),
      toggle: (key, state) => (this[key] = state),
    };
    this.style = {
      setProperty(key, value) {
        this[key] = value;
      },
      removeProperty(key) {
        delete this[key];
      },
    };
  }
  querySelector(name) {
    return this[name];
  }
  querySelectorAll(name) {
    return this[name];
  }
  getAttribute(name) {
    return this[name];
  }
  focus() {
    this.focused = true;
  }
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
    this.fire('close');
  }
  setAttribute(name, value) {
    this[name] = value;
  }
  before(panel) {
    this.panel = panel;
  }
  append() {}
  setPointerCapture() {}
  replaceChildren(child) {
    this.child = child;
  }
  fire(type, props = {}) {
    const event = new Event(type, { cancelable: true });
    for (const [k, v] of Object.entries(props)) Object.defineProperty(event, k, { value: v });
    this.dispatchEvent(event);
  }
}

function environment(width = 1460, height = 777) {
  const document = new Element({ createElement: () => new Element() });
  const reduced = new Element({ matches: false });
  const compact = new Element({ matches: width <= 700 });
  const pointer = new Element({ matches: true });
  const observers = [];
  class Observer {
    constructor(callback) {
      observers.push(callback);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  let frame = null;
  let time = 0;
  const window = new Element({
    IntersectionObserver: Observer,
    ResizeObserver: Observer,
  });
  const globals = {
    window,
    document,
    innerHeight: height,
    ...window,
    matchMedia: (query) =>
      query.includes('reduced-motion') ? reduced : query.includes('hover') ? pointer : compact,
    addEventListener: window.addEventListener.bind(window),
    requestAnimationFrame: (callback) => {
      frame = callback;
      return 1;
    },
  };
  return {
    document,
    observers,
    reduced,
    compact,
    window,
    run(name) {
      const file = path.resolve(__dirname, '../scripts', name + '.js');
      vm.runInNewContext(fs.readFileSync(file, 'utf8'), globals);
    },
    step(limit = 1) {
      let count = 0;
      while (frame && count < limit) {
        const callback = frame;
        frame = null;
        callback((time += 1000 / 60));
        count++;
      }
      return count;
    },
  };
}

function checkSignup() {
  const env = environment();
  const field = (id) =>
    new Element({ 'aria-describedby': id, validity: { valid: true }, value: '' });
  const email = field('email-error');
  const review = field('confirm-error');
  const submit = new Element();
  const signup = new Element({
    input: email,
    button: submit,
    reset() {
      email.value = '';
    },
  });
  const form = new Element();
  const cancel = new Element();
  const done = new Element();
  const result = new Element({ button: done });
  const dialog = new Element({
    h2: new Element(),
    '[data-confirm]': new Element({ form, input: review }),
    '[data-result]': result,
    '[data-close]': [cancel, done],
  });
  const errors = { 'email-error': new Element(), 'confirm-error': new Element() };
  env.document.getElementById = (id) => errors[id];
  env.document['[data-access]'] = new Element({ '.signup': signup, dialog });
  env.run('early-access');
  for (const value of ['', 'bad', 'name@host', 'a b@example.org']) {
    email.value = value;
    signup.fire('submit');
    assert(errors['email-error'].textContent && !dialog.open);
  }
  email.value = 'test@example.org';
  email.fire('input');
  signup.fire('submit');
  assert(dialog.open && review.value === email.value);
  cancel.fire('click');
  assert(!dialog.open && submit.focused);
  signup.fire('submit');
  review.value = 'bad';
  form.fire('submit');
  assert(result.hidden && errors['confirm-error'].textContent);
  review.value = 'edited@example.org';
  form.fire('submit');
  assert(!result.hidden && !email.value && !review.value);
  done.fire('click');
  assert(!dialog.open);
}

function checkFaq() {
  const env = environment();
  const sections = Array.from(
    { length: 6 },
    () => new Element({ h2: new Element(), p: new Element() }),
  );
  env.document['[data-faq] section'] = sections;
  env.run('faq');
  const opened = () => sections.filter((s) => s.p.panel['aria-hidden'] === 'false');
  assert.deepEqual(opened(), []);
  sections[1].h2.child.fire('click');
  assert.deepEqual(opened(), [sections[1]]);
  env.compact.matches = true;
  env.compact.fire('change');
  assert.equal(opened().length, 6);
  env.compact.matches = false;
  env.compact.fire('change');
  assert.deepEqual(opened(), [sections[1]]);
  sections[1].h2.child.fire('click');
  assert.equal(opened().length, 0);
}

async function checkVideo(width = 1460) {
  const env = environment(width);
  const mobile = width <= 700;
  const button = new Element();
  const video = new Element({
    paused: true,
    play() {
      this.paused = false;
      this.fire('play');
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
      this.fire('pause');
    },
  });
  const player = new Element({ video, button });
  env.document['[data-player]'] = player;
  env.run('video');
  const view = (height) =>
    env.observers[0]([
      {
        isIntersecting: height > 0,
        boundingClientRect: { height: 720 },
        intersectionRect: { height },
      },
    ]);
  view(50);
  assert(video.paused);
  view(410);
  assert(!video.paused && video.muted);
  view(0);
  assert(video.paused);
  view(410);
  assert(!video.paused);
  assert(button.hidden);
  video.fire('click');
  player.fire('click');
  assert(!video.paused);
  env.document.hidden = true;
  env.document.fire('visibilitychange');
  assert(video.paused);
  env.document.hidden = false;
  env.document.fire('visibilitychange');
  assert(!video.paused);
  env.reduced.matches = true;
  env.reduced.fire('change');
  view(0);
  view(410);
  assert(video.paused);
  assert.equal(button.hidden, mobile);
  if (!mobile) {
    button.fire('click');
    assert(!video.paused && button.hidden);
  }
  view(0);
  env.reduced.matches = false;
  const play = video.play;
  video.play = () => Promise.reject(new Error('Autoplay blocked'));
  view(410);
  await new Promise((resolve) => setImmediate(resolve));
  assert(video.paused);
  assert.equal(button.hidden, mobile);
  assert.equal(Boolean(player['has-animated-fallback']), mobile);
  if (mobile) {
    view(0);
    assert(!player['has-animated-fallback']);
    view(410);
    await new Promise((resolve) => setImmediate(resolve));
    assert(player['has-animated-fallback']);
    env.reduced.matches = true;
    env.reduced.fire('change');
    assert(!player['has-animated-fallback']);
    env.reduced.matches = false;
    env.reduced.fire('change');
    await new Promise((resolve) => setImmediate(resolve));
    assert(player['has-animated-fallback']);
  }
  video.play = play;
  (mobile ? player : button).fire('click');
  assert(!video.paused && button.hidden);
  await new Promise((resolve) => setImmediate(resolve));
  assert(!player['has-animated-fallback']);
  player.fire('click');
  assert(!video.paused);
  video.fire('error');
  assert(!video.controls && button.hidden);
}

function checkQuotes(width) {
  const env = environment(width);
  let top = 770;
  const quotes = Array.from(
    { length: 6 },
    (_, i) => new Element({ offsetLeft: width * 0.24, offsetTop: 110 + i * 75 }),
  );
  const problems = new Element({
    '.quote': quotes,
    getBoundingClientRect: () => ({ top, width, left: 0, height: 620 }),
  });
  const figures = [new Element(), new Element(), new Element()];
  Object.assign(env.document, {
    '.problems': problems,
    '.hero, .problems': [problems],
    '.features figure': figures,
  });
  env.run('motion');
  env.observers[0]([{ isIntersecting: true }]);
  env.step();
  assert(quotes.every((q) => q.style.opacity === 0));
  top = 0;
  env.window.fire('scroll');
  env.step();
  assert(quotes.every((q) => q.style.opacity === 1 && parseFloat(q.style['--shift-x']) === 0));
  problems.fire('pointermove', { clientX: width * 0.24 + 40, clientY: 110 });
  env.step();
  assert(parseFloat(quotes[0].style['--shift-x']) < 0);
  env.observers[1]([{ isIntersecting: true, target: figures[0] }]);
  assert(figures[0]['is-visible'] && !figures[1]['is-visible']);
}

function checkStickers(width) {
  const env = environment(width);
  const mobile = width <= 700;
  const sizes = mobile
    ? [0.13, 0.152, 0.167, 0, 0.129, 0.12, 0.167, 0.159]
    : [0.0708, 0.0821, 0.0905, 0.0853, 0.0698, 0.0647, 0.0906, 0.0859];
  const lanes = mobile
    ? [0.044, 0.116, 0.19, 0, 0.34, 0.642, 0.76, 0.816]
    : [0.0269, 0.0965, 0.1465, 0.1917, 0.2747, 0.783, 0.8056, 0.8475];
  const template = fs.readFileSync(
    path.resolve(__dirname, '../scripts/early-access.js'),
    'utf8',
  );
  const diameters = [...template.matchAll(/data-diameter="([.0-9]+)"/g)];
  assert.equal(diameters.length, sizes.length);
  const images = sizes.map(
    (size, i) =>
      new Element({
        dataset: { diameter: diameters[i][1] },
        offsetWidth: size * width,
        offsetHeight: size * width,
        offsetLeft: width * lanes[i],
      }),
  );
  const layer = new Element({ img: images });
  const height = 640;
  env.document['.access'] = new Element({
    '.stickers': layer,
    clientWidth: width,
    clientHeight: height,
  });
  env.run('stickers');
  const view = (visible) =>
    env.observers[1]([
      {
        isIntersecting: true,
        intersectionRatio: visible / height,
        boundingClientRect: { height },
        intersectionRect: { height: visible },
      },
    ]);
  view(30);
  assert(!layer['is-moving']);
  view(height * 0.2);
  assert(layer['is-moving']);
  view(500);
  assert(layer['is-moving']);
  const position = () =>
    images[0].style.transform
      .match(/translate3d\(([^p]+)px,([^p]+)px/)
      .slice(1)
      .map(Number);
  assert(position()[1] < 0);
  assert(env.step(750) < 750, 'should sleep at rest');
  const [x, y] = position();
  assert(y > height / 2);
  const drag = {
    target: images[0],
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    timeStamp: 100,
  };
  layer.fire('pointerdown', drag);
  layer.fire('pointermove', { ...drag, clientX: 100, clientY: -150, timeStamp: 130 });
  env.step(3);
  assert(position()[0] > x && position()[1] < y);
  layer.fire('pointerup', { ...drag, timeStamp: 140 });
  assert(env.step(750) < 750, 'should sleep after throw');
  assert(
    images.filter((im) => im.offsetWidth).every((im) => !im.style.transform.includes('NaN')),
  );
  env.reduced.matches = true;
  env.reduced.fire('change');
  assert(!layer['is-moving']);
}

async function main() {
  checkSignup();
  checkFaq();
  await checkVideo();
  await checkVideo(402);
  for (const width of [320, 375, 402, 768, 1024, 1280, 1460, 1502]) {
    checkQuotes(width);
    checkStickers(width);
  }
  console.log(
    'PASS signup, FAQ, video, scroll and pointer, feature reveal, stickers at 8 widths',
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
