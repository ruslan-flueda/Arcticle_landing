const get = (id) => document.getElementById(id);
const { pages, assets } = JSON.parse(get('data').textContent);
const frame = document.querySelector('iframe');
const page = get('page');
const editor = get('editor');
const text = editor.querySelector('textarea');
const version = '0.7.0';
const key = `arcticle-review-${version}`;
let notes = [];
let commenting = false;
let current;
let saved = true;

try {
  const prior = JSON.parse(localStorage.getItem(key) || '[]');
  if (Array.isArray(prior)) notes = prior;
} catch {
  saved = false;
}

function status() {
  get('list').textContent = 'Правки · ' + notes.length;
  get('export').disabled = !notes.length;
  get('mode').textContent = commenting ? '✓ Комментирую' : 'Комментировать';
  get('mode').setAttribute('aria-pressed', String(commenting));
  const help = commenting
    ? 'Нажимай на элементы, чтобы оставить правку. Для обычных кликов выключи режим.'
    : 'Включи «Комментировать» и нажми на элемент, который нужно изменить.';
  get('hint').textContent = saved
    ? help
    : 'Автосохранение недоступно. Скачай JSON перед закрытием.';
}

function describe(note) {
  return [note.pageName, note.width + ' px', note.section, note.label]
    .filter(Boolean)
    .join(' · ');
}

function edit(note) {
  current = note;
  get('number').textContent = '№' + note.id;
  get('context').textContent = describe(note);
  get('remove').hidden = !notes.some((item) => item.id === note.id);
  text.value = note.comment || '';
  editor.showModal();
  text.focus();
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(notes));
    saved = true;
  } catch {
    saved = false;
  }
  editor.close();
  status();
  pins();
}

editor.querySelector('form').onsubmit = (event) => {
  event.preventDefault();
  if (!text.value.trim()) return text.focus();
  current.comment = text.value.trim();
  if (!notes.includes(current)) notes.push(current);
  save();
};
get('remove').onclick = () => {
  notes = notes.filter((item) => item !== current);
  save();
};
get('cancel').onclick = () => editor.close();

function selector(el) {
  const parts = [];
  while (el && el.tagName !== 'BODY' && el.tagName !== 'HTML') {
    if (el.id) {
      parts.unshift('#' + CSS.escape(el.id));
      break;
    }
    const siblings = [...el.parentElement.children].filter(
      (other) => other.tagName === el.tagName,
    );
    const nth = siblings.length > 1 ? ':nth-of-type(' + (siblings.indexOf(el) + 1) + ')' : '';
    parts.unshift(el.tagName.toLowerCase() + nth);
    el = el.parentElement;
  }
  return parts.join(' > ') || 'body';
}

function clean(s) {
  return (s || '').replace(/\s+/g, ' ').trim().slice(0, 100);
}

function startNote(el, event) {
  const win = frame.contentWindow;
  const r = el.getBoundingClientRect();
  const section = el.closest('dialog,section,article,header,footer') || el;
  const title = section.querySelector('h1,h2');
  const label =
    el.getAttribute('aria-label') ||
    el.getAttribute('alt') ||
    el.getAttribute('placeholder') ||
    el.getAttribute('src') ||
    el.closest('figure')?.querySelector('figcaption')?.textContent ||
    el.textContent;
  edit({
    id: Math.max(0, ...notes.map((n) => n.id)) + 1,
    page: page.value,
    pageName: page.selectedOptions[0].textContent,
    width: win.innerWidth,
    height: win.innerHeight,
    section: clean(title?.textContent || section.className),
    selector: selector(el),
    element: el.tagName.toLowerCase(),
    classes: el.getAttribute('class') || '',
    label: clean(
      label?.startsWith('data:')
        ? el.closest('figure')?.textContent || el.parentElement.className
        : label,
    ),
    x: Math.round(event.clientX + win.scrollX),
    y: Math.round(event.clientY + win.scrollY),
    relativeX: (event.clientX - r.left) / Math.max(r.width, 1),
    relativeY: (event.clientY - r.top) / Math.max(r.height, 1),
  });
}

function pins() {
  const doc = frame.contentDocument;
  if (!doc?.body) return;
  doc.querySelectorAll('[data-review-pin]').forEach((n) => n.remove());
  if (!commenting) return;
  for (const note of notes.filter((n) => n.page === page.value)) {
    const target = doc.querySelector(note.selector);
    if (!target || !target.getClientRects().length) continue;
    const rect = target.getBoundingClientRect();
    const pin = doc.createElement('button');
    pin.setAttribute('data-review-pin', note.id);
    pin.textContent = note.id;
    pin.title = note.comment;
    pin.style.left =
      Math.max(
        15,
        Math.min(doc.documentElement.clientWidth - 15, rect.left + rect.width * note.relativeX),
      ) + 'px';
    pin.style.top =
      rect.top + frame.contentWindow.scrollY + rect.height * note.relativeY + 'px';
    doc.body.append(pin);
  }
}

function updateMode() {
  frame.contentDocument?.documentElement.classList.toggle('review-active', commenting);
  pins();
  status();
}

function show(name, anchor = '') {
  if (!Object.hasOwn(pages, name)) return;
  page.value = name;
  frame.onload = () => {
    const doc = frame.contentDocument;
    const style = doc.createElement('style');
    style.textContent = [
      '.review-active body * {cursor:crosshair!important}',
      '.review-active .access > :is(img,h2,p) {pointer-events:auto!important}',
      '.review-active .stickers img {touch-action:auto!important}',
      '.review-active :is(a,button,img,h1,h2,p,figcaption,li,input):hover {outline:2px solid #289dd9;outline-offset:3px}',
      '.review-active [data-review-pin]{position:absolute;z-index:10000;transform:translate(-50%,-50%);display:grid;place-items:center;background:#147db1;color:white;border:2px solid white;box-shadow:0 2px 6px #0004;border-radius:50%;width:29px;height:29px;font:600 13px sans-serif;cursor:pointer!important}',
    ].join('\n');
    doc.head.append(style);
    // Annotating a sticker should never pick it up.
    doc.addEventListener(
      'pointerdown',
      (event) => {
        if (commenting) event.stopImmediatePropagation();
      },
      true,
    );
    doc.addEventListener(
      'click',
      (event) => {
        const pin = event.target.closest('[data-review-pin]');
        if (pin || commenting) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (pin) edit(notes.find((n) => n.id === Number(pin.dataset.reviewPin)));
          else startNote(event.target, event);
          return;
        }
        const link = event.target.closest('a[href]');
        if (!link) return;
        event.preventDefault();
        const [to, id] = link.getAttribute('href').split('#');
        if (to && to !== page.value) show(to, id);
        else doc.getElementById(id || 'top')?.scrollIntoView();
      },
      true,
    );
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && commenting) {
        commenting = false;
        updateMode();
      }
    });
    frame.contentWindow.addEventListener('resize', pins);
    // Keep annotations attached to the sticky logo as the page scrolls.
    if (name === 'about.html') {
      frame.contentWindow.addEventListener(
        'scroll',
        () => {
          if (commenting && notes.some((note) => note.classes === 'about__logo')) pins();
        },
        { passive: true },
      );
    }
    doc.fonts.ready.then(pins);
    doc.addEventListener('transitionend', (event) => {
      if (commenting && event.propertyName === 'grid-template-rows') pins();
    });
    updateMode();
    if (anchor) doc.getElementById(anchor)?.scrollIntoView();
  };
  frame.srcdoc = pages[name].replace(
    /"(assets\/[^"]+)"/g,
    (_, file) => '"' + assets[file] + '"',
  );
}

get('mode').onclick = () => {
  commenting = !commenting;
  updateMode();
};
get('width').onchange = (e) => {
  frame.style.width = Number(e.target.value) ? e.target.value + 'px' : '100%';
};
page.onchange = () => show(page.value);
get('list').onclick = () => {
  const rows = get('rows');
  rows.replaceChildren();
  if (!notes.length) rows.textContent = 'Комментариев пока нет.';
  get('copy').disabled = !notes.length;
  for (const note of notes) {
    const row = document.createElement('button');
    const title = document.createElement('small');
    title.textContent = '№' + note.id + ' · ' + describe(note);
    row.append(title, note.comment);
    row.onclick = () => {
      get('comments').close();
      edit(note);
    };
    rows.append(row);
  }
  get('comments').showModal();
};
get('close').onclick = () => get('comments').close();
get('copy').onclick = async () => {
  const message = notes.map((n) => n.id + '. ' + describe(n) + '\n' + n.comment).join('\n\n');
  try {
    await navigator.clipboard.writeText(message);
    get('comments').close();
    get('hint').textContent = 'Скопировано. Вставь правки в чат.';
  } catch {
    const area = document.createElement('textarea');
    area.readOnly = true;
    area.value = message;
    get('rows').replaceChildren(area);
    area.select();
  }
};
get('export').onclick = () => {
  const data = {
    project: 'Arcticle',
    source: version,
    exportedAt: new Date().toISOString(),
    notes,
  };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  link.download = `Arcticle-comments-${version}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};
status();
show('index.html');
