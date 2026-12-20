// Demo only. Neither form sends or stores an address.
(() => {
  const section = document.querySelector('[data-access]');
  // Static template only. User input stays in form controls.
  section.innerHTML = /* HTML */ `
    <img
      class="access__logo"
      src="assets/icons/app.png"
      width="97"
      height="96"
      loading="lazy"
      alt=""
    />
    <h2 class="section-title" id="access-heading">Куда приведёт ваше любопытство?</h2>
    <p class="lead">
      Arcticle ещё в разработке. Станьте одним из первых, кто получит бесплатный доступ
    </p>
    <form class="signup" novalidate>
      <input
        type="email"
        placeholder="Электронная почта"
        aria-label="Электронная почта"
        autocomplete="email"
        aria-describedby="email-error"
        required
      />
      <button class="button button--primary" type="submit" disabled>Получить доступ</button>
      <span class="error" id="email-error" role="alert"></span>
    </form>

    <div class="stickers" aria-hidden="true">
      <img src="assets/icons/time.png" data-diameter="0.92" alt="" />
      <img src="assets/icons/book.png" data-diameter="0.79" alt="" />
      <img src="assets/icons/idea.png" data-diameter="0.72" alt="" />
      <img src="assets/icons/history.png" data-diameter="0.76" alt="" />
      <img src="assets/icons/read.png" data-diameter="0.93" alt="" />
      <img src="assets/icons/map.png" data-diameter="1" alt="" />
      <img src="assets/icons/document.png" data-diameter="0.72" alt="" />
      <img src="assets/icons/folder.png" data-diameter="0.76" alt="" />
    </div>

    <dialog class="access-dialog" aria-labelledby="dialog-heading">
      <img src="assets/icons/app.png" width="44" height="44" alt="" />
      <h2 id="dialog-heading">Ранний доступ</h2>
      <div data-confirm>
        <p>Проверьте электронную почту. В демоверсии данные не отправляются.</p>
        <form method="dialog" novalidate>
          <input
            type="email"
            autocomplete="off"
            aria-label="Почта для приглашения"
            aria-describedby="confirm-error"
            required
          />
          <span class="error" id="confirm-error" role="alert"></span>
          <button class="button" type="submit">Получить доступ</button>
        </form>
        <button type="button" data-close>Отменить</button>
      </div>
      <div data-result hidden>
        <p>
          Когда Arcticle будет готов, приглашение придёт на почту. Это демо, заявка не
          отправлена.
        </p>
        <button type="button" class="button" data-close>Понятно</button>
      </div>
    </dialog>
  `;

  const signup = section.querySelector('.signup');
  const dialog = section.querySelector('dialog');
  const heading = dialog.querySelector('h2');
  const confirmation = dialog.querySelector('[data-confirm]');
  const result = dialog.querySelector('[data-result]');
  const email = signup.querySelector('input');
  const reviewEmail = confirmation.querySelector('input');
  const submit = signup.querySelector('button');

  function setError(input, message) {
    input.setAttribute('aria-invalid', String(Boolean(message)));
    document.getElementById(input.getAttribute('aria-describedby')).textContent = message;
  }

  function isValid(input) {
    const ok = input.validity.valid && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value);
    const error = input.value
      ? 'Проверьте адрес, например name@mail.ru'
      : 'Введите электронную почту';
    setError(input, ok ? '' : error);
    if (!ok) input.focus();
    return ok;
  }

  for (const input of [email, reviewEmail]) {
    input.addEventListener('input', () => setError(input, ''));
  }

  signup.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!isValid(email)) return;
    confirmation.hidden = false;
    result.hidden = true;
    heading.textContent = 'Ранний доступ';
    reviewEmail.value = email.value;
    setError(reviewEmail, '');
    dialog.showModal();
    reviewEmail.focus();
  });

  confirmation.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!isValid(reviewEmail)) return;
    signup.reset();
    reviewEmail.value = '';
    confirmation.hidden = true;
    result.hidden = false;
    heading.textContent = 'Вы в списке';
    result.querySelector('button').focus();
  });

  dialog.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  dialog.addEventListener('close', () => {
    reviewEmail.value = '';
    submit.focus({ preventScroll: true });
  });
  // An inner page has no signup section in its compact layout.
  matchMedia('(max-width: 700px)').addEventListener('change', () => {
    if (dialog.open && !section.offsetWidth) dialog.close();
  });
  submit.disabled = false;
})();
