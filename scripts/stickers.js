// Decorative stickers have circular collision bounds, gravity, friction and spin.
// The simulation sleeps when settled and while the section is outside the viewport.
(() => {
  const panel = document.querySelector('.access');
  const layer = panel?.querySelector('.stickers');
  if (!layer || !window.IntersectionObserver || !window.ResizeObserver) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const images = [...layer.querySelectorAll('img')];
  let bodies = [];
  let drag = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let idleTime = 0;
  let width = 0;
  let height = 0;

  const gravity = 1900; // px/s²
  const maxThrowSpeed = 1450; // px/s
  const simulationHz = 120;

  function clearDrag() {
    drag?.body.image.classList.remove('is-held');
    drag = null;
  }

  function resize(restart = false) {
    const nextWidth = panel.clientWidth;
    const nextHeight = panel.clientHeight;
    if (!nextWidth || !nextHeight || reduced.matches || !visible) return;
    if (nextWidth === width && nextHeight === height && bodies.length && !restart) return;

    const previousBodies = bodies;
    const previousWidth = width;
    clearDrag();
    layer.classList.remove('is-moving');
    const slots = images.map((image, i) => ({
      image,
      i,
      size: image.offsetWidth,
      imageHeight: image.offsetHeight,
      center: image.offsetLeft + image.offsetWidth / 2,
    }));
    width = nextWidth;
    height = nextHeight;
    bodies = slots
      .filter((slot) => slot.size)
      .map(({ image, i, size, imageHeight, center }) => {
        const previous = !restart && previousBodies.find((body) => body.image === image);
        // Transparent margins differ between the exported images.
        const radius = (size * Number(image.dataset.diameter ?? 1)) / 2;
        return {
          image,
          radius,
          size,
          imageHeight,
          x: previous ? (previous.x * width) / previousWidth : center,
          y: previous ? height - radius : -size * 1.2,
          vx: previous ? 0 : (i % 2 ? 1 : -1) * radius * 0.86,
          vy: 0,
          angle: previous?.angle || 0,
          spin: previous ? 0 : (i % 2 ? -1 : 1) * (1.3 + i * 0.12),
          delay: previous ? 0 : ((i * 3) % images.length) * 0.065,
        };
      });
    layer.classList.add('is-moving');
    draw();
    wake();
  }

  function contain(body) {
    const left = body.radius + Math.max(0, 29 - body.radius) * 0.35;
    if (body.x < left || body.x > width - left) {
      body.x = clamp(body.x, left, width - left);
      body.vx *= -0.56;
    }
    if (body.y > height - body.radius) {
      body.y = height - body.radius;
      body.vy = body.vy > 65 ? -body.vy * 0.43 : 0;
      body.vx *= 0.94;
      body.spin = body.spin * 0.85 + (body.vx / body.radius) * 0.1;
    }
    if (body.y < body.radius && body.vy < 0) {
      body.y = body.radius;
      body.vy *= -0.38;
    }
  }

  function collide(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const overlap = a.radius + b.radius - distance;
    if (overlap <= 0) return;
    const nx = distance ? dx / distance : 1;
    const ny = distance ? dy / distance : 0;
    const weightA = drag?.body === a ? 0 : 1;
    const weightB = drag?.body === b ? 0 : 1;
    const correction = overlap / (weightA + weightB);
    a.x -= nx * correction * weightA;
    a.y -= ny * correction * weightA;
    b.x += nx * correction * weightB;
    b.y += ny * correction * weightB;
    const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (speed >= 0) return;
    const impulse = (-speed * (speed < -60 ? 1.42 : 1)) / (weightA + weightB);
    a.vx -= nx * impulse * weightA;
    a.vy -= ny * impulse * weightA;
    b.vx += nx * impulse * weightB;
    b.vy += ny * impulse * weightB;
    const twist = clamp((nx * (b.vy - a.vy) - ny * (b.vx - a.vx)) * 0.002, -2, 2);
    a.spin -= twist * weightA;
    b.spin += twist * weightB;
  }

  function step(dt) {
    for (const body of bodies) {
      if (body.delay > 0) {
        body.delay -= dt;
        continue;
      }
      if (drag?.body === body) {
        body.x = clamp(drag.x, body.radius, width - body.radius);
        body.y = clamp(drag.y, body.radius, height - body.radius);
        body.vx = body.vy = 0;
        continue;
      }
      body.vy += gravity * dt;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.angle += body.spin * dt;
      body.spin *= 0.984 ** (dt * simulationHz);
      contain(body);
    }
    // Repeated contacts keep stacked stickers from sinking through each other.
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        if (a.delay > 0) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          if (bodies[j].delay <= 0) collide(a, bodies[j]);
        }
        if (a !== drag?.body) contain(a);
      }
    }
  }

  function draw() {
    for (const body of bodies) {
      const left = body.x - body.size / 2;
      const top = body.y - body.imageHeight / 2;
      body.image.style.transform = `translate3d(${left}px,${top}px,0) rotate(${body.angle}rad)`;
    }
  }

  function tick(now) {
    frame = 0;
    if (!visible || reduced.matches || document.hidden) {
      last = 0;
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.04) : 1 / 60;
    last = now;
    const count = Math.max(1, Math.ceil(dt * simulationHz));
    for (let i = 0; i < count; i++) step(dt / count);
    draw();
    const active =
      drag ||
      bodies.some(
        (body) =>
          body.delay > 0 || Math.hypot(body.vx, body.vy) > 18 || Math.abs(body.spin) > 0.14,
      );
    idleTime = active ? 0 : idleTime + dt;
    if (idleTime < 0.45) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  function wake() {
    idleTime = 0;
    if (!frame && visible && !reduced.matches && !document.hidden)
      frame = requestAnimationFrame(tick);
  }

  function startDrag(event) {
    if (event.button !== 0 || drag || reduced.matches) return;
    const body = bodies.find((body) => body.image === event.target);
    if (!body) return;
    event.preventDefault();
    body.image.setPointerCapture(event.pointerId);
    body.image.classList.add('is-held');
    drag = {
      body,
      id: event.pointerId,
      x: body.x,
      y: body.y,
      vx: 0,
      vy: 0,
      travel: 0,
      px: event.clientX,
      py: event.clientY,
      time: event.timeStamp,
    };
    wake();
  }

  function moveDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dt = Math.max(8, event.timeStamp - drag.time);
    const dx = event.clientX - drag.px;
    const dy = event.clientY - drag.py;
    drag.travel += Math.hypot(dx, dy);
    drag.x += dx;
    drag.y += dy;
    drag.vx = drag.vx * 0.35 + (650 * dx) / dt;
    drag.vy = drag.vy * 0.35 + (650 * dy) / dt;
    drag.px = event.clientX;
    drag.py = event.clientY;
    drag.time = event.timeStamp;
  }

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const body = drag.body;
    const throwNow = event.type === 'pointerup' && event.timeStamp - drag.time < 100;
    body.vx = throwNow ? clamp(drag.vx, -maxThrowSpeed, maxThrowSpeed) : 0;
    body.vy = throwNow ? clamp(drag.vy, -maxThrowSpeed, maxThrowSpeed) : 0;
    if (event.type === 'pointerup' && drag.travel < 5) body.vy = -480;
    body.spin = body.vx / 150;
    clearDrag();
    wake();
  }

  // A tap gives the sticker a short bounce. A drag retains the release velocity.
  layer.addEventListener('pointerdown', startDrag);
  layer.addEventListener('dragstart', (e) => e.preventDefault());
  layer.addEventListener('pointermove', moveDrag);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    layer.addEventListener(name, endDrag);
  new ResizeObserver(() => resize()).observe(panel);
  // A fast jump down the page can reveal the section before PNG dimensions are known.
  for (const image of images) {
    image.addEventListener(
      'load',
      () => {
        const body = bodies.find((body) => body.image === image);
        if (body) {
          body.imageHeight = image.offsetHeight;
          wake();
        }
      },
      { once: true },
    );
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.18;
      if (visible) {
        resize();
        wake();
      } else {
        clearDrag();
      }
    },
    { threshold: [0, 0.18, 0.2] },
  ).observe(panel);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', () => {
    if (!reduced.matches) {
      resize(true);
      return;
    }
    clearDrag();
    bodies = [];
    layer.classList.remove('is-moving');
    for (const image of images) {
      image.style.removeProperty('transform');
    }
  });
})();
